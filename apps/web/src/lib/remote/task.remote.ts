import { query, command } from '$app/server';
import { z } from 'zod';
import { db, now, uid, type TaskRow, type TaskStatus } from '#lib/server/database.ts';

export const listTasks = query(
	z.object({ projectId: z.string().nullable() }),
	async ({ projectId }) => {
		if (projectId) {
			return db
				.query<TaskRow, [string]>(
					'SELECT * FROM tasks WHERE project_id = ?1 ORDER BY updated_at DESC'
				)
				.all(projectId);
		}
		return db.query<TaskRow, []>('SELECT * FROM tasks ORDER BY updated_at DESC').all();
	}
);

export const createTask = command(
	z.object({
		title: z.string().min(1),
		projectId: z.string().nullable().optional(),
		chatId: z.string().nullable().optional()
	}),
	async ({ title, projectId, chatId }) => {
		const id = uid();
		const ts = now();
		db.run(
			'INSERT INTO tasks (id, project_id, chat_id, title, status, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)',
			[id, projectId ?? null, chatId ?? null, title.trim(), 'queued', ts, ts]
		);
		await listTasks({ projectId: projectId ?? null }).refresh();
		return { id };
	}
);

export const setTaskStatus = command(
	z.object({
		id: z.string().min(1),
		status: z.enum(['queued', 'running', 'done', 'blocked']),
		projectId: z.string().nullable().optional()
	}),
	async ({ id, status, projectId }) => {
		db.run('UPDATE tasks SET status = ?1, updated_at = ?2 WHERE id = ?3', [status, now(), id]);
		await listTasks({ projectId: projectId ?? null }).refresh();
		return { ok: true };
	}
);

export const deleteTask = command(
	z.object({ id: z.string().min(1), projectId: z.string().nullable().optional() }),
	async ({ id, projectId }) => {
		db.run('DELETE FROM tasks WHERE id = ?1', [id]);
		await listTasks({ projectId: projectId ?? null }).refresh();
		return { ok: true };
	}
);

export type { TaskStatus };
