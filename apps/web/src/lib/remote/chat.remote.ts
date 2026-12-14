import { query, command, form } from '$app/server';
import { error } from '@sveltejs/kit';
import { z } from 'zod';
import {
	db,
	now,
	uid,
	type ChatRow,
	type ChatStatus,
	type MessageRow
} from '#lib/server/database.ts';
import type { UIMessage } from 'ai';

const chatStatus = z.enum(['idle', 'working', 'needs-input', 'done']);

export const listChats = query(async () => {
	return db.query<ChatRow, []>('SELECT * FROM chats ORDER BY updated_at DESC').all();
});

export const listChatsByProject = query(z.string().min(1), async (projectId) => {
	return db
		.query<ChatRow, [string]>('SELECT * FROM chats WHERE project_id = ?1 ORDER BY updated_at DESC')
		.all(projectId);
});

export const getChatWithMessages = query(z.string().min(1), async (chatId) => {
	const chat = db.query<ChatRow, [string]>('SELECT * FROM chats WHERE id = ?1').get(chatId);
	if (!chat) error(404, 'Chat not found');

	const rows = db
		.query<MessageRow, [string]>(
			'SELECT * FROM messages WHERE chat_id = ?1 ORDER BY created_at ASC'
		)
		.all(chatId);

	const messages: UIMessage[] = rows.map((row) => {
		let parts: UIMessage['parts'] = [];
		try {
			parts = JSON.parse(row.parts_json);
		} catch {
			parts = row.content ? [{ type: 'text', text: row.content }] : [];
		}
		return {
			id: row.id,
			role: row.role === 'user' || row.role === 'assistant' ? row.role : 'assistant',
			parts
		};
	});

	return { chat, messages };
});

export type TrajectoryTool = { name: string; state: string };

export type TrajectoryEntry = {
	id: string;
	role: string;
	text: string;
	tools: TrajectoryTool[];
	createdAt: number;
};

type StoredPart = { type: string; text?: string; state?: string; input?: unknown };

export const getTrajectory = query(z.string().min(1), async (chatId) => {
	const rows = db
		.query<MessageRow, [string]>(
			'SELECT * FROM messages WHERE chat_id = ?1 ORDER BY created_at ASC'
		)
		.all(chatId);

	const children = db
		.query<ChatRow, [string]>(
			'SELECT * FROM chats WHERE parent_chat_id = ?1 ORDER BY created_at ASC'
		)
		.all(chatId);

	const entries: TrajectoryEntry[] = rows.map((row) => {
		let parts: StoredPart[] = [];
		try {
			parts = JSON.parse(row.parts_json) as StoredPart[];
		} catch {
			parts = [];
		}
		const text =
			parts
				.filter((part) => part.type === 'text')
				.map((part) => part.text ?? '')
				.join('\n') || row.content;
		const tools = parts
			.filter((part) => part.type.startsWith('tool-'))
			.map((part) => ({ name: part.type.slice(5), state: part.state ?? 'done' }));
		return { id: row.id, role: row.role, text, tools, createdAt: row.created_at };
	});

	return { entries, children };
});

export const createChat = command(
	z.object({
		title: z.string().optional(),
		projectId: z.string().nullable().optional(),
		agentId: z.string().nullable().optional(),
		branch: z.string().optional(),
		parentChatId: z.string().nullable().optional()
	}),
	async ({ title, projectId, agentId, branch, parentChatId }) => {
		const id = uid();
		const ts = now();
		db.run(
			`INSERT INTO chats (id, title, project_id, agent_id, status, parent_chat_id, branch, created_at, updated_at)
			 VALUES (?1, ?2, ?3, ?4, 'idle', ?5, ?6, ?7, ?8)`,
			[
				id,
				title?.trim() || 'New Chat',
				projectId ?? null,
				agentId ?? null,
				parentChatId ?? null,
				branch?.trim() || 'main',
				ts,
				ts
			]
		);
		await listChats().refresh();
		return { id };
	}
);

export const setChatStatus = command(
	z.object({ id: z.string().min(1), status: chatStatus }),
	async ({ id, status }) => {
		db.run('UPDATE chats SET status = ?1, updated_at = ?2 WHERE id = ?3', [status, now(), id]);
		await listChats().refresh();
		return { ok: true };
	}
);

export const renameChat = form(
	z.object({
		id: z.string().min(1),
		title: z.string().min(1)
	}),
	async ({ id, title }) => {
		db.run('UPDATE chats SET title = ?1, updated_at = ?2 WHERE id = ?3', [title.trim(), now(), id]);
		await listChats().refresh();
		return { ok: true };
	}
);

export const deleteChat = command(z.string().min(1), async (id) => {
	db.run('DELETE FROM chats WHERE id = ?1', [id]);
	await listChats().refresh();
	return { ok: true };
});

export type { ChatStatus };
