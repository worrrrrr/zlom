<script lang="ts">
	import './layout.css';
	import Rails from '#lib/components/layout/Rails.svelte';
	import SidebarLeft from '#lib/components/layout/SidebarLeft.svelte';
	import SidebarRight from '#lib/components/layout/SidebarRight.svelte';

	let { children } = $props();

	let leftOpen = $state(true);
	let rightOpen = $state(false);
</script>

<div class="flex h-dvh w-screen overflow-hidden bg-bg-app text-text-primary">
	<Rails bind:leftOpen />
	<SidebarLeft open={leftOpen} />

	<main class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
		{@render children()}
	</main>

	<SidebarRight bind:open={rightOpen} />
</div>