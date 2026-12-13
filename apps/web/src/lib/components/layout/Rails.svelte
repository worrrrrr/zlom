<script lang="ts">
	import { page } from '$app/state';
	import {
		MessageSquare,
		FolderKanban,
		Bot,
		Settings,
		PanelLeftClose,
		PanelLeftOpen,

		SquarePaddingLeft

	} from '@lucide/svelte';

	let {
		leftOpen = $bindable(true)
	}: {
		leftOpen: boolean;
	} = $props();

	const navItems = [
		{ href: '/chat', label: 'Chats', icon: MessageSquare },
		{ href: '/project', label: 'Projects', icon: FolderKanban },
		{ href: '/agent', label: 'Agents', icon: Bot }
	];

	function isActive(href: string) {
		return page.url.pathname.startsWith(href);
	}
</script>

<aside
	class="flex h-full w-12 shrink-0 flex-col items-center justify-between border-r border-border-subtle bg-bg-panel py-2 select-none"
>
	<div class="flex flex-col items-center gap-1">
		<button
			type="button"
			onclick={() => (leftOpen = !leftOpen)}
			aria-label="Toggle Left Sidebar"
			class="flex size-9 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			<SquarePaddingLeft></SquarePaddingLeft>
		</button>

		<div class="my-1 h-px w-6 bg-border-subtle"></div>

		<nav class="flex flex-col items-center gap-1">
			{#each navItems as item (item.href)}
				{@const Icon = item.icon}
				{@const active = isActive(item.href)}
				<a
					href={item.href}
					title={item.label}
					class="flex size-9 items-center justify-center rounded-lg transition-colors {active
						? 'bg-bg-elevated text-text-primary'
						: 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'}"
				>
					<Icon class="size-4" />
				</a>
			{/each}
		</nav>
	</div>

	<div class="flex flex-col items-center gap-1">
		<a
			href="/settings"
			title="Settings"
			class="flex size-9 items-center justify-center rounded-lg transition-colors {isActive(
				'/settings'
			)
				? 'bg-bg-elevated text-text-primary'
				: 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'}"
		>
			<Settings class="size-4" />
		</a>
	</div>
</aside>