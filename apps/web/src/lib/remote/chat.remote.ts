import { query, command, form } from '$app/server';
import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { db, now, uid, type ChatRow, type MessageRow } from '#lib/server/database.ts';
import type { UIMessage } from 'ai';

export const listChats = query(async () => {
	return db.query<ChatRow, []>('SELECT * FROM chats ORDER BY updated_at DESC').all();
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

export const createChat = command(
	z.object({
		title: z.string().optional(),
		projectId: z.string().nullable().optional(),
		agentId: z.string().nullable().optional()
	}),
	async ({ title, projectId, agentId }) => {
		const id = uid();
		const ts = now();
		db.run(
			'INSERT INTO chats (id, title, project_id, agent_id, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)',
			[id, title?.trim() || 'New Chat', projectId ?? null, agentId ?? null, ts, ts]
		);
		await listChats().refresh();
		return { id };
	}
);

export const renameChat = form(
	z.object({
		id: z.string().min(1),
		title: z.string().min(1)
	}),
	async ({ id, title }) => {
		db.run('UPDATE chats SET title = ?1, updated_at = ?2 WHERE id = ?3', [
			title.trim(),
			now(),
			id
		]);
		await listChats().refresh();
		return { ok: true };
	}
);

export const deleteChat = command(z.string().min(1), async (id) => {
	db.run('DELETE FROM chats WHERE id = ?1', [id]);
	await listChats().refresh();
	return { ok: true };
});