import { query, form, command } from '$app/server';
import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { db, now, uid, type ChatStatus, type ProjectRow } from '#lib/server/database.ts';

export const listProjects = query(async () => {
	return db.query<ProjectRow, []>('SELECT * FROM projects ORDER BY updated_at DESC').all();
});

export const getProject = query(z.string().min(1), async (id) => {
	const project = db.query<ProjectRow, [string]>('SELECT * FROM projects WHERE id = ?1').get(id);
	if (!project) error(404, 'Project not found');
	return project;
});

export const saveProject = form(
	z.object({
		id: z.string().optional(),
		name: z.string().min(1),
		root_path: z.string().min(1),
		branch: z.string(),
		system_prompt: z.string()
	}),
	async ({ id, name, root_path, branch, system_prompt }) => {
		const ts = now();
		const targetId = id?.trim() || uid();
		const rootPath = root_path.trim();
		const branchName = branch.trim() || 'main';

		if (id?.trim()) {
			db.run(
				'UPDATE projects SET name = ?1, root_path = ?2, branch = ?3, system_prompt = ?4, updated_at = ?5 WHERE id = ?6',
				[name.trim(), rootPath, branchName, system_prompt, ts, targetId]
			);
		} else {
			db.run(
				'INSERT INTO projects (id, name, root_path, branch, system_prompt, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)',
				[targetId, name.trim(), rootPath, branchName, system_prompt, ts, ts]
			);
		}
		await listProjects().refresh();
		return { id: targetId };
	}
);

export const deleteProject = command(z.string().min(1), async (id) => {
	db.run('DELETE FROM projects WHERE id = ?1', [id]);
	await listProjects().refresh();
	return { ok: true };
});

export type ChatSummary = {
	id: string;
	title: string;
	status: ChatStatus;
	branch: string;
	model: string | null;
	agentName: string | null;
	updatedAt: number;
};

export type BranchGroup = {
	branch: string;
	chats: ChatSummary[];
};

export type ProjectNode = ProjectRow & {
	branches: BranchGroup[];
};

type ChatJoinRow = {
	id: string;
	title: string;
	status: ChatStatus;
	branch: string | null;
	project_id: string | null;
	updated_at: number;
	model: string | null;
	agent_name: string | null;
};

export const getWorkspaceTree = query(async () => {
	const projects = db
		.query<ProjectRow, []>('SELECT * FROM projects ORDER BY updated_at DESC')
		.all();
	const rows = db
		.query<ChatJoinRow, []>(
			`SELECT c.id, c.title, c.status, c.branch, c.project_id, c.updated_at, a.model AS model, a.name AS agent_name
			 FROM chats c LEFT JOIN agents a ON a.id = c.agent_id
			 ORDER BY c.updated_at DESC`
		)
		.all();

	const nodes: ProjectNode[] = projects.map((project) => {
		const owned = rows.filter((row) => row.project_id === project.id);
		const groups = new Map<string, ChatSummary[]>();

		for (const row of owned) {
			const branch = row.branch?.trim() || project.branch || 'main';
			const chats = groups.get(branch) ?? [];
			chats.push({
				id: row.id,
				title: row.title,
				status: row.status,
				branch,
				model: row.model,
				agentName: row.agent_name,
				updatedAt: row.updated_at
			});
			groups.set(branch, chats);
		}

		return {
			...project,
			branches: [...groups.entries()].map(([branch, chats]) => ({ branch, chats }))
		};
	});

	return { projects: nodes, looseSessions: rows.filter((row) => !row.project_id).length };
});
