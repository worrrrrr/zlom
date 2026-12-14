import { query, form, command } from '$app/server';
import { error } from '@sveltejs/kit';
import { z } from 'zod';
import { db, now, uid, type AgentRow } from '#lib/server/database.ts';

export const listAgents = query(async () => {
	return db.query<AgentRow, []>('SELECT * FROM agents ORDER BY updated_at DESC').all();
});

export const getAgent = query(z.string().min(1), async (id) => {
	const agent = db.query<AgentRow, [string]>('SELECT * FROM agents WHERE id = ?1').get(id);
	if (!agent) error(404, 'Agent not found');
	return agent;
});

export const saveAgent = form(
	z.object({
		id: z.string().optional(),
		name: z.string().min(1),
		model: z.string().min(1),
		system_prompt: z.string(),
		temperature: z.string(),
		top_p: z.string(),
		tools_json: z.string()
	}),
	async ({ id, name, model, system_prompt, temperature, top_p, tools_json }) => {
		const ts = now();
		const targetId = id?.trim() || uid();
		const parsedTemp = Number.parseFloat(temperature);
		const parsedTopP = Number.parseFloat(top_p);
		const safeTemp = Number.isFinite(parsedTemp) ? parsedTemp : 0.7;
		const safeTopP = Number.isFinite(parsedTopP) ? parsedTopP : 0.9;

		if (id?.trim()) {
			db.run(
				'UPDATE agents SET name = ?1, model = ?2, system_prompt = ?3, temperature = ?4, top_p = ?5, tools_json = ?6, updated_at = ?7 WHERE id = ?8',
				[name.trim(), model.trim(), system_prompt, safeTemp, safeTopP, tools_json, ts, targetId]
			);
		} else {
			db.run(
				'INSERT INTO agents (id, name, model, system_prompt, temperature, top_p, tools_json, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)',
				[targetId, name.trim(), model.trim(), system_prompt, safeTemp, safeTopP, tools_json, ts, ts]
			);
		}
		await listAgents().refresh();
		return { id: targetId };
	}
);

export const deleteAgent = command(z.string().min(1), async (id) => {
	db.run('DELETE FROM agents WHERE id = ?1', [id]);
	await listAgents().refresh();
	return { ok: true };
});
