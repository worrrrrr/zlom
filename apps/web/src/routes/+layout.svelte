<script lang="ts">
	import './layout.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Rails from '#lib/components/layout/Rails.svelte';
	import SidebarLeft from '#lib/components/layout/SidebarLeft.svelte';
	import SidebarRight from '#lib/components/layout/SidebarRight.svelte';
	import JumpAnywhere from '#lib/components/workspace/JumpAnywhere.svelte';
	import { theme } from '#lib/ui/theme.svelte.ts';
	import { ensureWorkspace } from '#lib/workspace/builtin-plugins.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	let { children } = $props();

	ensureWorkspace();

	let leftOpen = $state(true);
	let rightOpen = $state(true);

	onMount(() => theme.init());

	$effect(() => {
		if (page.url.pathname.startsWith('/project/') && page.params.id) {
			workspace.projectId = page.params.id;
		}
	});

	function handleKeydown(event: KeyboardEvent) {
		const modifier = event.ctrlKey || event.metaKey;
		const key = event.key.toLowerCase();

		if (modifier && (key === 'k' || key === 'p')) {
			event.preventDefault();
			if (workspace.launcherOpen) workspace.closeLauncher();
			else workspace.openLauncher();
			return;
		}

		if (modifier && key === 'b' && !event.shiftKey) {
			event.preventDefault();
			leftOpen = !leftOpen;
			return;
		}

		if (modifier && event.shiftKey && key === 's') {
			event.preventDefault();
			workspace.split();
			return;
		}

		if (modifier && event.shiftKey && key === 'o') {
			event.preventDefault();
			workspace.toggleDirection();
			return;
		}

		if (event.key === 'Escape' && workspace.launcherOpen) {
			workspace.closeLauncher();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="flex h-dvh w-screen overflow-hidden bg-bg-app text-text-primary">
	<Rails bind:leftOpen />
	<SidebarLeft open={leftOpen} />

	<main class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
		{@render children()}
	</main>

	<SidebarRight bind:open={rightOpen} />
	<JumpAnywhere />
</div>
