<script lang="ts">
	import { Activity, FileCode2, PanelRight, SquarePaddingRight } from '@lucide/svelte';
	import TrajectoryPane from '#lib/components/workspace/TrajectoryPane.svelte';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	let { open = $bindable(false) }: { open: boolean } = $props();

	let activeTab = $state<'trajectory' | 'artifacts'>('trajectory');

	const openTabs = $derived(workspace.panes.flatMap((pane) => pane.tabs));
</script>

<div class="flex h-full shrink-0 border-l border-border-subtle bg-bg-panel">
	<aside
		class="h-full overflow-hidden transition-[width] duration-150 ease-out {open ? 'w-80' : 'w-0'}"
	>
		<div class="flex h-full w-80 flex-col">
			<header class="flex h-12 shrink-0 items-center gap-1 border-b border-border-subtle px-2">
				<button
					type="button"
					onclick={() => (activeTab = 'trajectory')}
					class="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors {activeTab ===
					'trajectory'
						? 'bg-bg-elevated text-text-primary'
						: 'text-text-muted hover:text-text-primary'}"
				>
					<Activity class="size-3.5" />
					<span>Trajectory</span>
				</button>
				<button
					type="button"
					onclick={() => (activeTab = 'artifacts')}
					class="flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors {activeTab ===
					'artifacts'
						? 'bg-bg-elevated text-text-primary'
						: 'text-text-muted hover:text-text-primary'}"
				>
					<FileCode2 class="size-3.5" />
					<span>Artifacts</span>
				</button>
			</header>

			<div class="min-h-0 flex-1">
				{#if activeTab === 'trajectory'}
					<TrajectoryPane projectId={workspace.projectId} />
				{:else}
					<div class="h-full min-h-0 overflow-y-auto p-3">
						<h2 class="mb-2 text-[10px] font-medium tracking-wide text-text-muted uppercase">
							Open panes
						</h2>
						{#if openTabs.length === 0}
							<p class="text-xs text-text-muted">No panes open.</p>
						{:else}
							<ul class="flex flex-col gap-1">
								{#each openTabs as tab (tab.id)}
									{@const plugin = workspace.find(tab.pluginId)}
									<li class="flex items-center gap-1.5 text-xs text-text-muted">
										{#if plugin}
											{@const Icon = plugin.icon}
											<Icon class="size-3.5 shrink-0" />
											<span class="truncate">{plugin.title}</span>
										{:else}
											<span class="truncate">{tab.pluginId}</span>
										{/if}
									</li>
								{/each}
							</ul>
						{/if}
					</div>
				{/if}
			</div>
		</div>
	</aside>

	<div class="flex h-full w-10 shrink-0 flex-col items-center py-2">
		<button
			type="button"
			onclick={() => (open = !open)}
			aria-label="Toggle right panel"
			class="flex size-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			{#if open}
				<PanelRight class="size-4" />
			{:else}
				<SquarePaddingRight class="size-4" />
			{/if}
		</button>
	</div>
</div>
