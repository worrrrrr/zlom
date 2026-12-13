<script lang="ts">
	import {
		PanelRightClose,
		PanelRightOpen,
		Terminal,
		FileCode2,
		PanelRight,
		SquarePaddingRight
	} from '@lucide/svelte';

	let {
		open = $bindable(false)
	}: {
		open: boolean;
	} = $props();

	let activeTab = $state<'trajectory' | 'artifacts'>('trajectory');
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
					<Terminal class="size-3.5" />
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

			<div class="min-h-0 flex-1 overflow-y-auto p-3 text-xs text-text-muted">
				{#if activeTab === 'trajectory'}
					<p>Tool execution & reasoning steps appear here.</p>
				{:else}
					<p>Generated files & previews appear here.</p>
				{/if}
			</div>
		</div>
	</aside>

	<div class="flex h-full w-10 shrink-0 flex-col items-center py-2">
		<button
			type="button"
			onclick={() => (open = !open)}
			aria-label="Toggle Right Panel"
			class="flex size-8 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			<SquarePaddingRight></SquarePaddingRight>
		</button>
	</div>
</div>
