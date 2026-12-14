<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		Bot,
		ChevronDown,
		ChevronRight,
		FolderKanban,
		GitBranch,
		ListTodo,
		Plus,
		Search,
		Settings,
		Workflow
	} from '@lucide/svelte';
	import { createChat } from '#lib/remote/chat.remote.ts';
	import { getWorkspaceTree } from '#lib/remote/project.remote.ts';
	import type { ChatStatus } from '#lib/server/database.ts';
	import { formatRelative } from '#lib/ui/format.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	let { open }: { open: boolean } = $props();

	const treeQuery = getWorkspaceTree();
	const tree = $derived(await treeQuery);

	let filter = $state('');
	let collapsed = $state<Record<string, boolean>>({});
	let spawning = $state(false);

	$effect(() => {
		page.url.pathname;
		workspace.revision;
		void treeQuery.refresh();
	});

	const projects = $derived.by(() => {
		const needle = filter.trim().toLowerCase();
		if (!needle) return tree.projects;
		return tree.projects
			.map((project) => ({
				...project,
				branches: project.branches
					.map((branch) => ({
						branch: branch.branch,
						chats: branch.chats.filter((chat) => chat.title.toLowerCase().includes(needle))
					}))
					.filter(
						(branch) => branch.chats.length > 0 || branch.branch.toLowerCase().includes(needle)
					)
			}))
			.filter(
				(project) =>
					project.name.toLowerCase().includes(needle) ||
					project.root_path.toLowerCase().includes(needle) ||
					project.branches.length > 0
			);
	});

	function isCollapsed(projectId: string) {
		return collapsed[projectId] === true;
	}

	function toggleProject(projectId: string) {
		collapsed[projectId] = !isCollapsed(projectId);
	}

	function statusClass(status: ChatStatus) {
		if (status === 'working') return 'bg-status-working';
		if (status === 'needs-input') return 'bg-status-input';
		if (status === 'done') return 'bg-status-done';
		return 'bg-status-idle';
	}

	async function spawnSession(projectId: string, branch: string) {
		if (spawning) return;
		spawning = true;
		try {
			const created = await createChat({
				title: `${branch} worker`,
				projectId,
				branch
			});
			workspace.bump();
			await treeQuery.refresh();
			await goto(`/chat/${created.id}`);
		} finally {
			spawning = false;
		}
	}

	const quickActions = [
		{ id: 'search', label: 'Search', icon: Search },
		{ id: 'tasks', label: 'Tasks', icon: ListTodo },
		{ id: 'automations', label: 'Automations', icon: Workflow },
		{ id: 'agents', label: 'Agents', icon: Bot },
		{ id: 'settings', label: 'Settings', icon: Settings }
	];

	function runQuickAction(id: string) {
		if (id === 'search') workspace.openLauncher();
		else if (id === 'tasks' || id === 'automations') workspace.open('tasks');
		else if (id === 'agents') void goto('/agent');
		else if (id === 'settings') void goto('/settings');
	}
</script>

<aside
	class="h-full shrink-0 overflow-hidden border-r border-border-subtle bg-bg-panel transition-[width] duration-150 ease-out {open
		? 'w-64 border-r'
		: 'w-0 border-r-0'}"
>
	<div class="flex h-full w-64 flex-col">
		<header class="flex h-12 shrink-0 items-center gap-2 border-b border-border-subtle px-3">
			<span class="flex min-w-0 flex-col">
				<span class="text-sm font-semibold text-text-primary">zlom</span>
				<span class="truncate text-[10px] text-text-muted">Agent development environment</span>
			</span>
			<span class="ml-auto"></span>
			<button
				type="button"
				onclick={() => spawnSession(tree.projects[0]?.id ?? '', tree.projects[0]?.branch ?? 'main')}
				disabled={tree.projects.length === 0}
				aria-label="New session"
				class="flex size-6 items-center justify-center rounded text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary disabled:opacity-40"
			>
				<Plus class="size-3.5" />
			</button>
		</header>

		<div class="flex shrink-0 items-center gap-0.5 border-b border-border-subtle px-2 py-1.5">
			{#each quickActions as action (action.id)}
				{@const Icon = action.icon}
				<button
					type="button"
					onclick={() => runQuickAction(action.id)}
					title={action.id === 'automations' ? 'Automations (task queue)' : action.label}
					aria-label={action.label}
					class="flex size-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
				>
					<Icon class="size-3.5" />
				</button>
			{/each}
		</div>

		<div class="shrink-0 p-2">
			<label
				class="flex h-8 items-center gap-2 rounded-md border border-border-subtle bg-bg-app px-2 text-xs text-text-muted focus-within:border-accent"
			>
				<Search class="size-3.5 shrink-0" />
				<input
					type="search"
					bind:value={filter}
					placeholder="Filter projects & sessions…"
					class="w-full bg-transparent text-text-primary outline-none placeholder:text-text-muted"
				/>
			</label>
		</div>

		<div class="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
			{#if projects.length === 0}
				<p class="px-2 py-6 text-center text-xs text-text-muted">
					{tree.projects.length === 0 ? 'Create a project to start.' : 'No matches.'}
				</p>
			{:else}
				<nav class="flex flex-col gap-1">
					{#each projects as project (project.id)}
						<div class="flex flex-col">
							<div class="group flex h-8 items-center gap-1 rounded-md px-1 hover:bg-bg-elevated">
								<button
									type="button"
									onclick={() => toggleProject(project.id)}
									aria-label="Toggle project"
									class="flex size-5 shrink-0 items-center justify-center rounded text-text-muted hover:text-text-primary"
								>
									{#if isCollapsed(project.id)}
										<ChevronRight class="size-3" />
									{:else}
										<ChevronDown class="size-3" />
									{/if}
								</button>
								<a
									href="/project/{project.id}"
									class="flex min-w-0 flex-1 items-center gap-1.5 text-xs text-text-primary"
								>
									<FolderKanban class="size-3.5 shrink-0 text-text-muted" />
									<span class="truncate">{project.name}</span>
								</a>
								<button
									type="button"
									onclick={() => spawnSession(project.id, project.branch)}
									aria-label="Spawn worker session on {project.branch}"
									title="Spawn worker session"
									class="flex size-5 shrink-0 items-center justify-center rounded text-text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-text-primary"
								>
									<Plus class="size-3" />
								</button>
							</div>

							{#if !isCollapsed(project.id)}
								<div class="ml-3 flex flex-col gap-0.5 border-l border-border-subtle pl-1.5">
									{#each project.branches as group (group.branch)}
										<div
											class="group flex h-7 items-center gap-1.5 rounded px-1 text-[11px] text-text-muted"
										>
											<GitBranch class="size-3 shrink-0" />
											<span class="truncate font-mono">{group.branch}</span>
											<span class="ml-auto shrink-0 text-[10px] opacity-70">
												{group.chats.length}
											</span>
											<button
												type="button"
												onclick={() => spawnSession(project.id, group.branch)}
												aria-label="Spawn worker on {group.branch}"
												class="flex size-5 shrink-0 items-center justify-center rounded opacity-0 transition-opacity group-hover:opacity-100 hover:text-text-primary"
											>
												<Plus class="size-3" />
											</button>
										</div>

										{#each group.chats as chat (chat.id)}
											<a
												href="/chat/{chat.id}"
												class="flex h-7 items-center gap-1.5 rounded px-1 text-[11px] transition-colors {page
													.url.pathname === `/chat/${chat.id}`
													? 'bg-bg-elevated text-text-primary'
													: 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'}"
											>
												<span class="size-1.5 shrink-0 rounded-full {statusClass(chat.status)}"
												></span>
												<span class="truncate">{chat.title}</span>
												{#if chat.model}
													<span
														class="ml-auto shrink-0 rounded border border-border-subtle px-1 font-mono text-[9px]"
													>
														{chat.model}
													</span>
												{/if}
												<span class="shrink-0 text-[9px] opacity-70">
													{formatRelative(chat.updatedAt)}
												</span>
											</a>
										{/each}
									{/each}

									{#if project.branches.length === 0}
										<p class="px-1 py-1 text-[10px] text-text-muted">No sessions yet</p>
									{/if}
								</div>
							{/if}
						</div>
					{/each}
				</nav>
			{/if}
		</div>

		{#if tree.looseSessions > 0}
			<footer class="shrink-0 border-t border-border-subtle px-3 py-2 text-[10px] text-text-muted">
				{tree.looseSessions} unattached session{tree.looseSessions === 1 ? '' : 's'}
			</footer>
		{/if}
	</div>
</aside>
