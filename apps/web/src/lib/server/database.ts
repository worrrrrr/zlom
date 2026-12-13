import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const DB_PATH = process.env.DATABASE_PATH ?? 'data/zlom.sqlite';
mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH, { create: true });
db.run('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

db.run(`
	CREATE TABLE IF NOT EXISTS projects (
		id TEXT PRIMARY KEY,
		name TEXT NOT NULL,
		system_prompt TEXT NOT NULL DEFAULT '',
		created_at INTEGER NOT NULL,
		updated_at INTEGER NOT NULL
	);

	CREATE TABLE IF NOT EXISTS agents (
		id TEXT PRIMARY KEY,
		name TEXT NOT NULL,
		model TEXT NOT NULL DEFAULT 'lfm3:1.7b',
		system_prompt TEXT NOT NULL DEFAULT '',
		temperature REAL NOT NULL DEFAULT 0.7,
		top_p REAL NOT NULL DEFAULT 0.9,
		tools_json TEXT NOT NULL DEFAULT '[]',
		created_at INTEGER NOT NULL,
		updated_at INTEGER NOT NULL
	);

	CREATE TABLE IF NOT EXISTS chats (
		id TEXT PRIMARY KEY,
		title TEXT NOT NULL DEFAULT 'New Chat',
		project_id TEXT REFERENCES projects(id) ON DELETE SET NULL,
		agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL,
		created_at INTEGER NOT NULL,
		updated_at INTEGER NOT NULL
	);

	CREATE TABLE IF NOT EXISTS messages (
		id TEXT PRIMARY KEY,
		chat_id TEXT NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
		role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system', 'tool')),
		content TEXT NOT NULL DEFAULT '',
		parts_json TEXT NOT NULL DEFAULT '[]',
		metadata_json TEXT NOT NULL DEFAULT '{}',
		created_at INTEGER NOT NULL
	);

	CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id, created_at);
	CREATE INDEX IF NOT EXISTS idx_chats_updated_at ON chats(updated_at DESC);
`);

export type ProjectRow = {
	id: string;
	name: string;
	system_prompt: string;
	created_at: number;
	updated_at: number;
};

export type AgentRow = {
	id: string;
	name: string;
	model: string;
	system_prompt: string;
	temperature: number;
	top_p: number;
	tools_json: string;
	created_at: number;
	updated_at: number;
};

export type ChatRow = {
	id: string;
	title: string;
	project_id: string | null;
	agent_id: string | null;
	created_at: number;
	updated_at: number;
};

export type MessageRow = {
	id: string;
	chat_id: string;
	role: 'user' | 'assistant' | 'system' | 'tool';
	content: string;
	parts_json: string;
	metadata_json: string;
	created_at: number;
};

export const now = () => Date.now();
export const uid = () => crypto.randomUUID();