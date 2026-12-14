<script lang="ts">
	import { Columns2, LayoutGrid, Maximize2, Minimize2, Plus, Rows2, X } from '@lucide/svelte';
	import { listProjects } from '#lib/remote/project.remote.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	const projectsQuery = listProjects();
	const projects = $derived(await projectsQuery);

	const visiblePanes = $derived(
		workspace.maximized
			? workspace.panes.filter((pane) => pane.id === workspace.maximized)
			: workspace.panes
	);

	const hasProject = $derived(workspace.projectId !== null);
</script>

<div class="flex h-full min-h-0 flex-col">
	<header
		class="flex h-11 shrink-0 items-center gap-2 border-b border-border-subtle bg-bg-app px-3"
	>
		<label class="flex max-w-56 min-w-0 items-center gap-1.5">
			<span class="sr-only">Project</span>
			<select
				value={workspace.projectId ?? ''}
				onchange={(event) => (workspace.projectId = event.currentTarget.value || null)}
				class="h-7 min-w-0 flex-1 truncate rounded-md border border-border-subtle bg-bg-panel px-2 text-xs text-text-primary outline-none focus:border-accent"
			>
				<option value="">No project</option>
				{#each projects as project (project.id)}
					<option value={project.id}>{project.name}</option>
				{/each}
			</select>
		</label>

		{#if hasProject}
			<span class="hidden truncate font-mono text-[10px] text-text-muted sm:block">
				tools are rooted per project
			</span>
		{/if}

		<span class="ml-auto"></span>

		<button
			type="button"
			onclick={() => workspace.toggleDirection()}
			aria-label="Toggle split direction"
			title="Toggle split direction"
			class="flex size-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			{#if workspace.direction === 'horizontal'}
				<Columns2 class="size-4" />
			{:else}
				<Rows2 class="size-4" />
			{/if}
		</button>

		<button
			type="button"
			onclick={() => workspace.split()}
			aria-label="Split pane"
			title="Split pane"
			class="flex size-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			<Plus class="size-4" />
		</button>

		<button
			type="button"
			onclick={() => workspace.openLauncher()}
			aria-label="Open launcher"
			title="Open launcher"
			class="flex size-7 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			<LayoutGrid class="size-4" />
		</button>
	</header>

	<div
		class="flex min-h-0 flex-1 divide-border-subtle {workspace.direction === 'horizontal'
			? 'flex-row divide-x'
			: 'flex-col divide-y'}"
	>
		{#each visiblePanes as pane (pane.id)}
			<section
				class="flex min-h-0 min-w-0 flex-1 flex-col bg-bg-app {workspace.activePaneId === pane.id
					? ''
					: ''}"
			>
				<header
					class="flex h-9 shrink-0 items-center gap-0.5 border-b border-border-subtle bg-bg-panel px-1"
				>
					<div class="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto">
						{#each pane.tabs as tab (tab.id)}
							{@const plugin = workspace.find(tab.pluginId)}
							{@const active = pane.activeTabId === tab.id}
							<div
								class="group flex h-7 shrink-0 items-center gap-1 rounded-md pr-1 pl-2 text-[11px] transition-colors {active
									? 'bg-bg-elevated text-text-primary'
									: 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'}"
							>
								<button
									type="button"
									onclick={() => workspace.activateTab(pane.id, tab.id)}
									class="flex items-center gap-1"
								>
									{#if plugin}
										{@const Icon = plugin.icon}
										<Icon class="size-3.5" />
										<span class="max-w-32 truncate">{plugin.title}</span>
									{:else}
										<span class="max-w-32 truncate">{tab.pluginId}</span>
									{/if}
								</button>
								<button
									type="button"
									onclick={() => workspace.closeTab(pane.id, tab.id)}
									aria-label="Close tab"
									class="flex size-4 items-center justify-center rounded opacity-0 transition-opacity group-hover:opacity-100 hover:bg-bg-app"
								>
									<X class="size-2.5" />
								</button>
							</div>
						{/each}
					</div>

					<button
						type="button"
						onclick={() => workspace.toggleMaximize(pane.id)}
						aria-label="Toggle maximize"
						class="flex size-6 shrink-0 items-center justify-center rounded text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
					>
						{#if workspace.maximized === pane.id}
							<Minimize2 class="size-3.5" />
						{:else}
							<Maximize2 class="size-3.5" />
						{/if}
					</button>
					<button
						type="button"
						onclick={() => workspace.closePane(pane.id)}
						aria-label="Close pane"
						class="flex size-6 shrink-0 items-center justify-center rounded text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
					>
						<X class="size-3.5" />
					</button>
				</header>

				<div class="min-h-0 flex-1 overflow-hidden">
					{#each pane.tabs as tab (tab.id)}
						{#if tab.id === pane.activeTabId}
							{@const plugin = workspace.find(tab.pluginId)}
							{#if plugin}
								{@const Pane = plugin.component}
								<div class="h-full min-h-0">
									<Pane projectId={workspace.projectId} />
								</div>
							{/if}
						{/if}
					{/each}
				</div>
			</section>
		{/each}
	</div>
</div>
