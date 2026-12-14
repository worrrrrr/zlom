<script lang="ts">
	import { page } from '$app/state';
	import {
		Bot,
		FolderKanban,
		LayoutGrid,
		MessageSquare,
		Search,
		Settings,
		SquarePaddingLeft
	} from '@lucide/svelte';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	let { leftOpen = $bindable(true) }: { leftOpen: boolean } = $props();

	const navItems = [
		{ href: '/', label: 'Workspace', icon: LayoutGrid },
		{ href: '/chat', label: 'Chats', icon: MessageSquare },
		{ href: '/project', label: 'Projects', icon: FolderKanban },
		{ href: '/agent', label: 'Agents', icon: Bot }
	];

	function isActive(href: string) {
		if (href === '/') return page.url.pathname === '/';
		return page.url.pathname.startsWith(href);
	}
</script>

<aside
	class="flex h-full w-11 shrink-0 flex-col items-center justify-between border-r border-border-subtle bg-bg-panel py-2 select-none"
>
	<div class="flex flex-col items-center gap-1">
		<button
			type="button"
			onclick={() => (leftOpen = !leftOpen)}
			aria-label="Toggle left sidebar"
			title="Toggle left sidebar (Ctrl+B)"
			class="flex size-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			<SquarePaddingLeft class="size-4" />
		</button>

		<div class="my-1 h-px w-6 bg-border-subtle"></div>

		<button
			type="button"
			onclick={() => workspace.openLauncher()}
			aria-label="Jump anywhere"
			title="Jump anywhere (Ctrl+K)"
			class="flex size-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			<Search class="size-4" />
		</button>

		<nav class="mt-1 flex flex-col items-center gap-1">
			{#each navItems as item (item.href)}
				{@const Icon = item.icon}
				{@const active = isActive(item.href)}
				<a
					href={item.href}
					title={item.label}
					aria-label={item.label}
					class="flex size-8 items-center justify-center rounded-lg transition-colors {active
						? 'bg-bg-elevated text-text-primary'
						: 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'}"
				>
					<Icon class="size-4" />
				</a>
			{/each}
		</nav>
	</div>

	<a
		href="/settings"
		title="Settings"
		aria-label="Settings"
		class="flex size-8 items-center justify-center rounded-lg transition-colors {isActive(
			'/settings'
		)
			? 'bg-bg-elevated text-text-primary'
			: 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'}"
	>
		<Settings class="size-4" />
	</a>
</aside>
