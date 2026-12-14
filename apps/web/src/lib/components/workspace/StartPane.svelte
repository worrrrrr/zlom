<script lang="ts">
	import { ArrowUpRight, Keyboard, Sparkles } from '@lucide/svelte';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	let { projectId }: { projectId: string | null } = $props();

	const tools = $derived(workspace.launcherPlugins());
</script>

<div class="h-full min-h-0 overflow-y-auto">
	<div class="mx-auto flex max-w-3xl flex-col gap-5 p-6">
		<header class="flex flex-col gap-1">
			<p
				class="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-text-muted uppercase"
			>
				<Sparkles class="size-3" />
				zlom workspace
			</p>
			<h1 class="text-xl font-semibold text-text-primary">Everything is a plugin</h1>
			<p class="text-sm text-text-muted">
				{projectId
					? 'Tools below operate inside the selected project root.'
					: 'Select a project in the toolbar to unlock file, terminal and diff tools.'}
			</p>
		</header>

		<section class="grid grid-cols-1 gap-2 sm:grid-cols-2">
			{#each tools as tool (tool.id)}
				{@const Icon = tool.icon}
				<button
					type="button"
					onclick={() => workspace.open(tool.id)}
					class="group flex items-center gap-3 rounded-lg border border-border-subtle bg-bg-panel p-2.5 text-left transition-colors hover:bg-bg-elevated"
				>
					<span
						class="flex size-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-bg-app text-text-muted transition-colors group-hover:text-text-primary"
					>
						<Icon class="size-4" />
					</span>
					<span class="flex min-w-0 flex-1 flex-col">
						<span class="truncate text-sm font-medium text-text-primary">{tool.title}</span>
						<span class="truncate text-xs text-text-muted">Open in active pane</span>
					</span>
					{#if tool.shortcut}
						<kbd
							class="shrink-0 rounded border border-border-subtle bg-bg-app px-1.5 py-0.5 font-mono text-[10px] text-text-muted"
						>
							{tool.shortcut}
						</kbd>
					{:else}
						<ArrowUpRight
							class="size-3.5 shrink-0 text-text-muted opacity-0 transition-opacity group-hover:opacity-100"
						/>
					{/if}
				</button>
			{/each}
		</section>

		<section class="rounded-lg border border-border-subtle bg-bg-panel p-4">
			<h2 class="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-text-muted">
				<Keyboard class="size-3.5" />
				Keyboard
			</h2>
			<ul class="grid grid-cols-1 gap-1.5 font-mono text-[11px] text-text-muted sm:grid-cols-2">
				<li>Ctrl+K — Jump anywhere</li>
				<li>Ctrl+P — Jump anywhere</li>
				<li>Ctrl+B — Toggle sidebar</li>
				<li>Ctrl+Shift+S — Split pane</li>
				<li>Ctrl+Shift+O — Toggle split direction</li>
				<li>Esc — Close overlay</li>
			</ul>
		</section>
	</div>
</div>
