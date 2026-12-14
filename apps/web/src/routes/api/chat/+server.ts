import { error } from '@sveltejs/kit';
import { ollama } from 'ai-sdk-ollama';
import {
	streamText,
	convertToModelMessages,
	toUIMessageStream,
	createUIMessageStreamResponse,
	stepCountIs,
	type UIMessage
} from 'ai';
import type { RequestHandler } from './$types';
import { db, now, uid, type AgentRow, type ProjectRow } from '#lib/server/database.ts';

const DEFAULT_MODEL = 'lfm3:1.7b';
const DEFAULT_SYSTEM_PROMPT = 'You are a helpful assistant.';

export const POST: RequestHandler = async ({ request }) => {
	const {
		messages,
		chatId,
		agentId,
		projectId
	}: {
		messages: UIMessage[];
		chatId: string;
		agentId?: string | null;
		projectId?: string | null;
	} = await request.json();

	if (!chatId) {
		error(400, 'chatId is required');
	}

	let systemPrompt = DEFAULT_SYSTEM_PROMPT;
	let modelName = DEFAULT_MODEL;
	let temperature = 0.7;
	let topP = 0.9;

	if (projectId) {
		const project = db
			.query<ProjectRow, [string]>('SELECT * FROM projects WHERE id = ?1')
			.get(projectId);
		if (project?.system_prompt) {
			systemPrompt = project.system_prompt;
		}
	}

	if (agentId) {
		const agent = db.query<AgentRow, [string]>('SELECT * FROM agents WHERE id = ?1').get(agentId);
		if (agent) {
			systemPrompt =
				[projectId ? systemPrompt : null, agent.system_prompt].filter(Boolean).join('\n\n') ||
				DEFAULT_SYSTEM_PROMPT;
			modelName = agent.model || modelName;
			temperature = agent.temperature ?? temperature;
			topP = agent.top_p ?? topP;
		}
	}

	const lastUserMsg = messages.findLast((m) => m.role === 'user');
	if (lastUserMsg) {
		const userText = lastUserMsg.parts
			.filter((p): p is { type: 'text'; text: string } => p.type === 'text')
			.map((p) => p.text)
			.join('');

		const ts = now();
		db.run(
			`INSERT INTO chats (id, title, project_id, agent_id, created_at, updated_at)
			 VALUES (?1, ?2, ?3, ?4, ?5, ?6)
			 ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at`,
			[chatId, userText.slice(0, 60) || 'New Chat', projectId ?? null, agentId ?? null, ts, ts]
		);
		db.run("UPDATE chats SET status = 'working' WHERE id = ?1", [chatId]);

		db.run(
			`INSERT INTO messages (id, chat_id, role, content, parts_json, metadata_json, created_at)
			 VALUES (?1, ?2, 'user', ?3, ?4, '{}', ?5)
			 ON CONFLICT(id) DO UPDATE SET content = excluded.content, parts_json = excluded.parts_json`,
			[lastUserMsg.id || uid(), chatId, userText, JSON.stringify(lastUserMsg.parts), ts]
		);
	}

	let usageMeta: Record<string, unknown> = { agentId };

	const result = streamText({
		model: ollama(modelName),
		system: systemPrompt,
		messages: await convertToModelMessages(messages),
		abortSignal: request.signal,
		temperature,
		topP,
		stopWhen: stepCountIs(5),
		onEnd: ({ finishReason, usage }) => {
			usageMeta = { finishReason, usage, agentId };
		}
	});

	return createUIMessageStreamResponse({
		stream: toUIMessageStream({
			stream: result.stream,
			originalMessages: messages,
			onError: (cause) => {
				db.run("UPDATE chats SET status = 'idle' WHERE id = ?1", [chatId]);
				return cause instanceof Error ? cause.message : 'Stream failed';
			},
			onEnd: ({ responseMessage }) => {
				if (!responseMessage.parts.length) return;

				const text = responseMessage.parts
					.filter((p): p is { type: 'text'; text: string } => p.type === 'text')
					.map((p) => p.text)
					.join('');

				const ts = now();
				db.run(
					`INSERT INTO messages (id, chat_id, role, content, parts_json, metadata_json, created_at)
					 VALUES (?1, ?2, 'assistant', ?3, ?4, ?5, ?6)`,
					[
						responseMessage.id || uid(),
						chatId,
						text,
						JSON.stringify(responseMessage.parts),
						JSON.stringify(usageMeta),
						ts
					]
				);
				db.run('UPDATE chats SET updated_at = ?1, status = ?2 WHERE id = ?3', [ts, 'idle', chatId]);
			}
		})
	});
};
