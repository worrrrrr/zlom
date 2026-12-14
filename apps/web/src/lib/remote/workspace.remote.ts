import { query, command } from '$app/server';
import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { db, type ProjectRow } from '#lib/server/database.ts';

const execAsync = promisify(exec);

const IGNORED_DIRECTORIES = new Set([
	'node_modules',
	'.git',
	'.svelte-kit',
	'.cache',
	'.turbo',
	'dist',
	'build',
	'.vercel'
]);

const MAX_FILE_BYTES = 400_000;
const MAX_OUTPUT = 120_000;
const SEARCH_LIMIT = 400;
const MAX_SEARCH_DEPTH = 8;

const projectIdSchema = z.string().min(1);

function clip(text: string, limit = MAX_OUTPUT): string {
	if (text.length <= limit) return text;
	return `${text.slice(0, limit)}\n… output truncated (${text.length - limit} chars)`;
}

function projectRoot(projectId: string): string {
	const project = db
		.query<ProjectRow, [string]>('SELECT * FROM projects WHERE id = ?1')
		.get(projectId);
	if (!project) error(404, 'Project not found');
	if (!project.root_path) error(400, 'Project has no root path configured');
	const root = resolve(project.root_path);
	if (!existsSync(root)) error(400, `Project root does not exist: ${root}`);
	return root;
}

function toPosix(path: string): string {
	return path.split(sep).join('/');
}

async function safePath(root: string, target: string): Promise<string> {
	if (isAbsolute(target)) error(400, 'Absolute paths are not allowed');
	const resolved = resolve(root, target);
	const rel = relative(root, resolved);
	if (rel.startsWith('..') || isAbsolute(rel)) error(400, 'Path escapes the project root');

	const realRoot = await realpath(root).catch(() => root);
	const realTarget = await realpath(resolved).catch(() => null);
	if (realTarget) {
		const realRel = relative(realRoot, realTarget);
		if (realRel.startsWith('..') || isAbsolute(realRel)) error(400, 'Path escapes the project root');
	}
	return resolved;
}

async function statOrNotFound(target: string, label: string) {
	try {
		return await stat(target);
	} catch {
		error(404, `${label} not found`);
	}
}

function displayPath(root: string, absolute: string): string {
	return toPosix(relative(root, absolute));
}

export type TreeEntry = {
	name: string;
	path: string;
	kind: 'file' | 'dir';
	size: number;
};

export const listProjectTree = query(
	z.object({
		projectId: projectIdSchema,
		path: z.string(),
		revision: z.number().optional()
	}),
	async ({ projectId, path }) => {
		const root = projectRoot(projectId);
		const target = await safePath(root, path);
		const info = await statOrNotFound(target, 'Directory');
		if (!info.isDirectory()) error(400, 'Not a directory');

		const items = await readdir(target, { withFileTypes: true });
		const entries: TreeEntry[] = [];

		for (const item of items) {
			if (item.name.startsWith('.') && item.name !== '.github') continue;
			const absolute = join(target, item.name);
			if (item.isDirectory()) {
				entries.push({ name: item.name, path: displayPath(root, absolute), kind: 'dir', size: 0 });
			} else if (item.isFile()) {
				const fileInfo = await stat(absolute);
				entries.push({
					name: item.name,
					path: displayPath(root, absolute),
					kind: 'file',
					size: fileInfo.size
				});
			}
		}

		entries.sort((left, right) => {
			if (left.kind !== right.kind) return left.kind === 'dir' ? -1 : 1;
			return left.name.localeCompare(right.name);
		});

		return { entries };
	}
);

export const readProjectFile = query(
	z.object({ projectId: projectIdSchema, path: z.string().min(1) }),
	async ({ projectId, path }) => {
		const root = projectRoot(projectId);
		const target = await safePath(root, path);
		const info = await statOrNotFound(target, 'File');
		if (info.isDirectory()) error(400, 'Path is a directory');
		if (info.size > MAX_FILE_BYTES) error(400, `File is larger than ${MAX_FILE_BYTES} bytes`);

		let buffer: Buffer;
		try {
			buffer = await readFile(target);
		} catch {
			error(400, 'Unable to read file');
		}
		if (buffer.includes(0)) error(400, 'Binary file cannot be displayed');
		const content = buffer.toString('utf8');

		return { path, content, size: info.size, truncated: false };
	}
);

export const searchProjectFiles = query(
	z.object({ projectId: projectIdSchema, query: z.string() }),
	async ({ projectId, query: term }) => {
		const root = projectRoot(projectId);
		const needle = term.trim().toLowerCase();
		const results: TreeEntry[] = [];
		const queue: string[] = [''];
		let cursor = 0;

		while (cursor < queue.length && results.length < SEARCH_LIMIT) {
			const current = queue[cursor];
			cursor += 1;
			if (current.split('/').filter(Boolean).length > MAX_SEARCH_DEPTH) continue;
			let items;
			try {
				items = await readdir(join(root, current), { withFileTypes: true, encoding: 'utf8' });
			} catch {
				continue;
			}
			for (const item of items) {
				if (item.name === '.git' || IGNORED_DIRECTORIES.has(item.name)) continue;
				const next = current ? `${current}/${item.name}` : item.name;
				if (item.isDirectory()) {
					queue.push(next);
					continue;
				}
				if (!needle || next.toLowerCase().includes(needle)) {
					results.push({ name: item.name, path: next, kind: 'file', size: 0 });
				}
				if (results.length >= SEARCH_LIMIT) break;
			}
		}

		return results;
	}
);

async function gitExec(
	root: string,
	args: string
): Promise<{ ok: true; stdout: string } | { ok: false; message: string }> {
	try {
		const { stdout } = await execAsync(`git ${args}`, {
			cwd: root,
			timeout: 60_000,
			maxBuffer: 8 * 1024 * 1024,
			windowsHide: true,
			shell: process.env.ComSpec ?? undefined
		});
		return { ok: true, stdout };
	} catch (cause) {
		const failure = cause as { stdout?: string; stderr?: string; message?: string };
		return { ok: false, message: failure.stderr?.trim() || failure.message || 'git command failed' };
	}
}

async function runGit(root: string, args: string): Promise<string> {
	const result = await gitExec(root, args);
	if (!result.ok) error(400, result.message);
	return result.stdout;
}

export type DiffScope = 'working' | 'staged' | 'head';

export const getProjectDiff = query(
	z.object({
		projectId: projectIdSchema,
		scope: z.enum(['working', 'staged', 'head']),
		revision: z.number().optional()
	}),
	async ({ projectId, scope }) => {
		const root = projectRoot(projectId);
		const args =
			scope === 'staged'
				? 'diff --staged --no-color'
				: scope === 'head'
					? 'diff HEAD~1 --no-color'
					: 'diff --no-color';

		const primary = await gitExec(root, args);

		if (!primary.ok) {
			if (scope === 'head') {
				const fallback = await gitExec(root, 'diff --no-color');
				if (fallback.ok) return { patch: clip(fallback.stdout, 400_000), scope };
			}
			error(400, primary.message);
		}

		return { patch: clip(primary.stdout, 400_000), scope };
	}
);

export type GitStatusEntry = { status: string; path: string };

export const getGitStatus = query(
	z.object({ projectId: projectIdSchema, revision: z.number().optional() }),
	async ({ projectId }) => {
		const root = projectRoot(projectId);
		const stdout = await runGit(root, 'status --porcelain=v1 --branch');
		const lines = stdout.split('\n').filter(Boolean);
		const branchLine = lines.find((line) => line.startsWith('## ')) ?? '## unknown';
		const entries: GitStatusEntry[] = lines
			.filter((line) => !line.startsWith('## '))
			.map((line) => ({ status: line.slice(0, 2).trim(), path: line.slice(3) }));
		return { branch: branchLine.replace('## ', ''), entries };
	}
);

export type CommandResult = {
	stdout: string;
	stderr: string;
	exitCode: number;
	durationMs: number;
};

export const runProjectCommand = command(
	z.object({ projectId: projectIdSchema, command: z.string().min(1).max(4000) }),
	async ({ projectId, command: commandLine }): Promise<CommandResult> => {
		const root = projectRoot(projectId);
		const startedAt = Date.now();

		try {
			const { stdout, stderr } = await execAsync(commandLine, {
				cwd: root,
				timeout: 120_000,
				maxBuffer: 8 * 1024 * 1024,
				windowsHide: true,
				shell: process.env.ComSpec ?? undefined
			});
			return {
				stdout: clip(stdout),
				stderr: clip(stderr),
				exitCode: 0,
				durationMs: Date.now() - startedAt
			};
		} catch (cause) {
			const failure = cause as {
				code?: number;
				stdout?: string;
				stderr?: string;
				message?: string;
			};
			return {
				stdout: clip(failure.stdout ?? ''),
				stderr: clip(failure.stderr ?? failure.message ?? 'Command failed'),
				exitCode: typeof failure.code === 'number' ? failure.code : 1,
				durationMs: Date.now() - startedAt
			};
		}
	}
);
