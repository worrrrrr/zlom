<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { Plus, Search, Trash2 } from '@lucide/svelte';
	import { listChats, deleteChat } from '#lib/remote/chat.remote.ts';
	import { listProjects, deleteProject } from '#lib/remote/project.remote.ts';
	import { listAgents, deleteAgent } from '#lib/remote/agent.remote.ts';

	let { open }: { open: boolean } = $props();
	let searchQuery = $state('');

	const chatsQuery = listChats();
	const projectsQuery = listProjects();
	const agentsQuery = listAgents();

	const mode = $derived.by(() => {
		const path = page.url.pathname;
		if (path.startsWith('/project')) return 'project' as const;
		if (path.startsWith('/agent')) return 'agent' as const;
		if (path.startsWith('/settings')) return 'settings' as const;
		return 'chat' as const;
	});

	const meta = $derived.by(() => {
		if (mode === 'project') return { title: 'Projects', newHref: '/project' };
		if (mode === 'agent') return { title: 'Agents', newHref: '/agent' };
		if (mode === 'settings') return { title: 'Settings', newHref: '' };
		return { title: 'Chats', newHref: '/chat' };
	});

	const chats = $derived(await chatsQuery);
	const projects = $derived(await projectsQuery);
	const agents = $derived(await agentsQuery);

	const items = $derived.by(() => {
		const list =
			mode === 'project'
				? projects.map((r) => ({ id: r.id, label: r.name, href: `/project/${r.id}` }))
				: mode === 'agent'
					? agents.map((r) => ({ id: r.id, label: r.name, href: `/agent/${r.id}` }))
					: mode === 'chat'
						? chats.map((r) => ({ id: r.id, label: r.title, href: `/chat/${r.id}` }))
						: [];

		const q = searchQuery.trim().toLowerCase();
		if (!q) return list;
		return list.filter((item) => item.label.toLowerCase().includes(q));
	});

	async function handleDelete(e: MouseEvent, id: string, href: string) {
		e.preventDefault();
		e.stopPropagation();
		if (mode === 'project') await deleteProject(id);
		else if (mode === 'agent') await deleteAgent(id);
		else if (mode === 'chat') await deleteChat(id);

		if (page.url.pathname === href) {
			await goto(`/${mode}`);
		}
	}
</script>

<aside
	class="h-full shrink-0 overflow-hidden border-r border-border-subtle bg-bg-panel transition-[width] duration-150 ease-out {open
		? 'w-64'
		: 'w-0 border-r-0'}"
>
	<div class="flex h-full w-64 flex-col">
		<header class="flex h-12 shrink-0 items-center justify-between border-b border-border-subtle px-3">
			<span class="text-sm font-medium text-text-primary">{meta.title}</span>
			{#if meta.newHref}
				<a
					href={meta.newHref}
					aria-label="New {meta.title}"
					class="flex size-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
				>
					<Plus class="size-4" />
				</a>
			{/if}
		</header>

		{#if mode !== 'settings'}
			<div class="shrink-0 p-2">
				<label
					class="flex h-8 items-center gap-2 rounded-md border border-border-subtle bg-bg-app px-2 text-xs text-text-muted focus-within:border-accent"
				>
					<Search class="size-3.5 shrink-0" />
					<input
						type="search"
						bind:value={searchQuery}
						placeholder="Filter {meta.title.toLowerCase()}..."
						class="w-full bg-transparent text-text-primary outline-none placeholder:text-text-muted"
					/>
				</label>
			</div>
		{/if}

		<div class="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
			{#if items.length === 0}
				<p class="px-2 py-4 text-center text-xs text-text-muted">No items yet</p>
			{:else}
				<nav class="flex flex-col gap-0.5">
					{#each items as item (item.id)}
						{@const active = page.url.pathname === item.href}
						<a
							href={item.href}
							class="group flex h-8 items-center justify-between gap-2 rounded-md px-2 text-xs transition-colors {active
								? 'bg-bg-elevated text-text-primary'
								: 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'}"
						>
							<span class="truncate">{item.label}</span>
							<button
								type="button"
								onclick={(e) => handleDelete(e, item.id, item.href)}
								aria-label="Delete {item.label}"
								class="flex size-5 shrink-0 items-center justify-center rounded opacity-0 transition-opacity group-hover:opacity-100 hover:text-text-primary"
							>
								<Trash2 class="size-3" />
							</button>
						</a>
					{/each}
				</nav>
			{/if}
		</div>
	</div>
</aside>