<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		FileCode,
		FolderKanban,
		MessageSquare,
		Bot,
		Search,
		CornerDownLeft
	} from '@lucide/svelte';
	import { listProjects } from '#lib/remote/project.remote.ts';
	import { listChats } from '#lib/remote/chat.remote.ts';
	import { listAgents } from '#lib/remote/agent.remote.ts';
	import { searchProjectFiles } from '#lib/remote/workspace.remote.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	type JumpItem = {
		id: string;
		title: string;
		subtitle: string;
		group: string;
		run: () => void;
	};

	let rawQuery = $state('');
	let query = $state('');
	let activeIndex = $state(0);
	let field = $state<HTMLInputElement | null>(null);

	$effect(() => {
		const value = rawQuery;
		const timer = setTimeout(() => (query = value), 200);
		return () => clearTimeout(timer);
	});

	const projectsQuery = listProjects();
	const chatsQuery = listChats();
	const agentsQuery = listAgents();
	const projects = $derived(await projectsQuery);
	const chats = $derived(await chatsQuery);
	const agents = $derived(await agentsQuery);

	const fileResults = $derived(
		workspace.projectId ? searchProjectFiles({ projectId: workspace.projectId, query }) : null
	);

	const items = $derived.by((): JumpItem[] => {
		const needle = query.trim().toLowerCase();
		const match = (value: string) => !needle || value.toLowerCase().includes(needle);

		const pluginItems: JumpItem[] = workspace.plugins
			.filter((plugin) => match(plugin.title))
			.map((plugin) => ({
				id: `plugin:${plugin.id}`,
				title: plugin.title,
				subtitle: plugin.shortcut ? `Open plugin · ${plugin.shortcut}` : 'Open plugin',
				group: 'Plugins',
				run: () => workspace.open(plugin.id)
			}));

		const projectItems: JumpItem[] = projects
			.filter((project) => match(project.name) || match(project.root_path))
			.map((project) => ({
				id: `project:${project.id}`,
				title: project.name,
				subtitle: project.root_path || 'No root path',
				group: 'Projects',
				run: () => {
					workspace.projectId = project.id;
					void goto(`/project/${project.id}`);
				}
			}));

		const sessionItems: JumpItem[] = chats
			.filter((chat) => match(chat.title))
			.map((chat) => ({
				id: `chat:${chat.id}`,
				title: chat.title,
				subtitle: `${chat.branch} · ${chat.status}`,
				group: 'Sessions',
				run: () => void goto(`/chat/${chat.id}`)
			}));

		const agentItems: JumpItem[] = agents
			.filter((agent) => match(agent.name) || match(agent.model))
			.map((agent) => ({
				id: `agent:${agent.id}`,
				title: agent.name,
				subtitle: agent.model,
				group: 'Agents',
				run: () => void goto(`/agent/${agent.id}`)
			}));

		const fileItems: JumpItem[] = (fileResults?.current ?? [])
			.filter((entry) => match(entry.path))
			.map((entry) => ({
				id: `file:${entry.path}`,
				title: entry.name,
				subtitle: entry.path,
				group: 'Files',
				run: () => {
					workspace.open('files');
				}
			}));

		return [...pluginItems, ...projectItems, ...sessionItems, ...agentItems, ...fileItems].slice(
			0,
			40
		);
	});

	function close() {
		workspace.closeLauncher();
	}

	function runItem(item: JumpItem | undefined) {
		if (!item) return;
		item.run();
		close();
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			activeIndex = items.length === 0 ? 0 : (activeIndex + 1) % items.length;
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			activeIndex = items.length === 0 ? 0 : (activeIndex - 1 + items.length) % items.length;
		} else if (event.key === 'Enter') {
			event.preventDefault();
			runItem(items[activeIndex]);
		}
	}

	$effect(() => {
		if (workspace.launcherOpen) {
			activeIndex = 0;
			queueMicrotask(() => field?.focus());
		}
	});

	$effect(() => {
		items.length;
		if (activeIndex >= items.length) activeIndex = 0;
	});

	function groupIcon(group: string) {
		if (group === 'Projects') return FolderKanban;
		if (group === 'Sessions') return MessageSquare;
		if (group === 'Agents') return Bot;
		if (group === 'Files') return FileCode;
		return Search;
	}
</script>

{#if workspace.launcherOpen}
	<div
		class="fixed inset-0 z-50 flex items-start justify-center bg-bg-overlay px-4 pt-[12vh]"
		role="presentation"
		onclick={(event) => {
			if (event.target === event.currentTarget) close();
		}}
	>
		<div
			class="flex max-h-[68vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-border-subtle bg-bg-app shadow-2xl"
			role="dialog"
			aria-modal="true"
			aria-label="Jump anywhere"
		>
			<div class="flex h-11 shrink-0 items-center gap-2 border-b border-border-subtle px-3">
				<Search class="size-4 shrink-0 text-text-muted" />
				<input
					bind:this={field}
					bind:value={rawQuery}
					onkeydown={onKeydown}
					placeholder="Jump to project, session, agent, file or plugin…"
					class="min-w-0 flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
				/>
				<kbd
					class="shrink-0 rounded border border-border-subtle bg-bg-panel px-1.5 py-0.5 font-mono text-[10px] text-text-muted"
				>
					Esc
				</kbd>
			</div>

			<div class="min-h-0 flex-1 overflow-y-auto p-1.5">
				{#if items.length === 0}
					<p class="px-2 py-6 text-center text-xs text-text-muted">No matches.</p>
				{:else}
					{#each items as item, index (item.id)}
						{@const Icon = groupIcon(item.group)}
						{#if index === 0 || items[index - 1].group !== item.group}
							<p class="px-2 pt-2 pb-1 text-[10px] font-medium text-text-muted uppercase">
								{item.group}
							</p>
						{/if}
						<button
							type="button"
							onclick={() => runItem(item)}
							onmouseenter={() => (activeIndex = index)}
							class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors {activeIndex ===
							index
								? 'bg-bg-elevated text-text-primary'
								: 'text-text-muted hover:bg-bg-elevated'}"
						>
							<Icon class="size-3.5 shrink-0" />
							<span class="min-w-0 flex-1">
								<span class="block truncate text-xs text-text-primary">{item.title}</span>
								<span class="block truncate font-mono text-[10px] text-text-muted">
									{item.subtitle}
								</span>
							</span>
							{#if activeIndex === index}
								<CornerDownLeft class="size-3 shrink-0 text-text-muted" />
							{/if}
						</button>
					{/each}
				{/if}
			</div>
		</div>
	</div>
{/if}
