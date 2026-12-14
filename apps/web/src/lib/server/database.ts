import { Database } from 'bun:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const DB_PATH = process.env.DATABASE_PATH ?? 'data/zlom.sqlite';
mkdirSync(dirname(DB_PATH), { recursive: true });

export const db = new Database(DB_PATH, { create: true });
db.query('PRAGMA journal_mode = WAL').get();
db.run('PRAGMA foreign_keys = ON');

db.run(`
	CREATE TABLE IF NOT EXISTS projects (
		id TEXT PRIMARY KEY,
		name TEXT NOT NULL,
		root_path TEXT NOT NULL DEFAULT '',
		branch TEXT NOT NULL DEFAULT 'main',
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
		status TEXT NOT NULL DEFAULT 'idle',
		parent_chat_id TEXT REFERENCES chats(id) ON DELETE CASCADE,
		branch TEXT NOT NULL DEFAULT 'main',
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

	CREATE TABLE IF NOT EXISTS tasks (
		id TEXT PRIMARY KEY,
		project_id TEXT REFERENCES projects(id) ON DELETE CASCADE,
		chat_id TEXT REFERENCES chats(id) ON DELETE SET NULL,
		title TEXT NOT NULL,
		status TEXT NOT NULL DEFAULT 'queued',
		created_at INTEGER NOT NULL,
		updated_at INTEGER NOT NULL
	);

`);

function ensureColumn(table: string, column: string, definition: string) {
	const columns = db.query<{ name: string }, []>(`PRAGMA table_info(${table})`).all();
	if (columns.some((entry) => entry.name === column)) return;
	db.run(`ALTER TABLE ${table} ADD COLUMN ${definition}`);
}

ensureColumn('projects', 'root_path', "root_path TEXT NOT NULL DEFAULT ''");
ensureColumn('projects', 'branch', "branch TEXT NOT NULL DEFAULT 'main'");
ensureColumn('chats', 'status', "status TEXT NOT NULL DEFAULT 'idle'");
ensureColumn(
	'chats',
	'parent_chat_id',
	'parent_chat_id TEXT REFERENCES chats(id) ON DELETE CASCADE'
);
ensureColumn('chats', 'branch', "branch TEXT NOT NULL DEFAULT 'main'");

db.run(`
	CREATE INDEX IF NOT EXISTS idx_messages_chat_id ON messages(chat_id, created_at);
	CREATE INDEX IF NOT EXISTS idx_chats_updated_at ON chats(updated_at DESC);
	CREATE INDEX IF NOT EXISTS idx_chats_project_id ON chats(project_id, branch);
	CREATE INDEX IF NOT EXISTS idx_chats_parent ON chats(parent_chat_id);
	CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_id, status);
`);

export type ChatStatus = 'idle' | 'working' | 'needs-input' | 'done';
export type TaskStatus = 'queued' | 'running' | 'done' | 'blocked';

export type ProjectRow = {
	id: string;
	name: string;
	root_path: string;
	branch: string;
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
	status: ChatStatus;
	parent_chat_id: string | null;
	branch: string;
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

export type TaskRow = {
	id: string;
	project_id: string | null;
	chat_id: string | null;
	title: string;
	status: TaskStatus;
	created_at: number;
	updated_at: number;
};

export const now = () => Date.now();
export const uid = () => crypto.randomUUID();
