import {
	Activity,
	Box,
	FileCode,
	Globe,
	LayoutGrid,
	GitCompare,
	Terminal,
	ListTodo
} from '@lucide/svelte';
import type { PluginDefinition } from '#lib/workspace/registry.svelte.ts';
import { workspace } from '#lib/workspace/registry.svelte.ts';
import StartPane from '#lib/components/workspace/StartPane.svelte';
import FilesPane from '#lib/components/workspace/FilesPane.svelte';
import TerminalPane from '#lib/components/workspace/TerminalPane.svelte';
import BrowserPane from '#lib/components/workspace/BrowserPane.svelte';
import DiffPane from '#lib/components/workspace/DiffPane.svelte';
import TrajectoryPane from '#lib/components/workspace/TrajectoryPane.svelte';
import TasksPane from '#lib/components/workspace/TasksPane.svelte';

export const builtinPlugins: PluginDefinition[] = [
	{
		id: 'start',
		title: 'Launcher',
		icon: LayoutGrid,
		component: StartPane,
		shortcut: 'Ctrl+Shift+L',
		singleton: true,
		showInLauncher: true
	},
	{
		id: 'files',
		title: 'Files',
		icon: FileCode,
		component: FilesPane,
		shortcut: 'Ctrl+Shift+E',
		singleton: true,
		showInLauncher: true
	},
	{
		id: 'terminal',
		title: 'Terminal',
		icon: Terminal,
		component: TerminalPane,
		shortcut: 'Ctrl+\`',
		singleton: true,
		showInLauncher: true
	},
	{
		id: 'browser',
		title: 'Browser',
		icon: Globe,
		component: BrowserPane,
		shortcut: 'Ctrl+Shift+B',
		singleton: true,
		showInLauncher: true
	},
	{
		id: 'diff',
		title: 'Diff',
		icon: GitCompare,
		component: DiffPane,
		shortcut: 'Ctrl+Shift+D',
		singleton: true,
		showInLauncher: true
	},
	{
		id: 'trajectory',
		title: 'Trajectory',
		icon: Activity,
		component: TrajectoryPane,
		shortcut: 'Ctrl+Shift+T',
		singleton: true,
		showInLauncher: true
	},
	{
		id: 'tasks',
		title: 'Tasks',
		icon: ListTodo,
		component: TasksPane,
		shortcut: 'Ctrl+Shift+A',
		singleton: true,
		showInLauncher: true
	}
];

export function ensureWorkspace() {
	workspace.registerAll(builtinPlugins);
	if (workspace.panes.length > 0) return;
	workspace.open('start');
	workspace.open('files');
	workspace.open('trajectory');
}

export const workspaceBrandIcon = Box;
