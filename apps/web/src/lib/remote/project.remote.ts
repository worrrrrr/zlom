import { query, form, command } from '$app/server';
import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { db, now, uid, type ProjectRow } from '#lib/server/database.ts';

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
		system_prompt: z.string()
	}),
	async ({ id, name, system_prompt }) => {
		const ts = now();
		const targetId = id?.trim() || uid();
		if (id?.trim()) {
			db.run(
				'UPDATE projects SET name = ?1, system_prompt = ?2, updated_at = ?3 WHERE id = ?4',
				[name.trim(), system_prompt, ts, targetId]
			);
		} else {
			db.run(
				'INSERT INTO projects (id, name, system_prompt, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5)',
				[targetId, name.trim(), system_prompt, ts, ts]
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