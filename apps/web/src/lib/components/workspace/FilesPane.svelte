<script lang="ts">
	import { ChevronRight, File, Folder, RefreshCw } from '@lucide/svelte';
	import { listProjectTree, readProjectFile } from '#lib/remote/workspace.remote.ts';
	import { formatBytes } from '#lib/ui/format.ts';

	let { projectId }: { projectId: string | null } = $props();

	let currentPath = $state('');
	let selectedFile = $state<string | null>(null);
	let revision = $state(0);

	const listing = $derived(
		projectId ? listProjectTree({ projectId, path: currentPath, revision }) : null
	);
	const file = $derived(
		projectId && selectedFile !== null ? readProjectFile({ projectId, path: selectedFile }) : null
	);

	const segments = $derived(currentPath ? currentPath.split('/').filter(Boolean) : []);
	const entries = $derived(listing?.current?.entries ?? []);

	function openDirectory(target: string) {
		currentPath = target;
		selectedFile = null;
	}

	function goToSegment(index: number) {
		openDirectory(segments.slice(0, index + 1).join('/'));
	}
</script>

<div class="flex h-full min-h-0">
	<aside class="flex w-60 shrink-0 flex-col border-r border-border-subtle bg-bg-panel">
		<header class="flex h-9 shrink-0 items-center gap-1 border-b border-border-subtle px-2">
			<button
				type="button"
				onclick={() => openDirectory('')}
				class="shrink-0 rounded px-1 text-[11px] text-text-muted transition-colors hover:text-text-primary"
			>
				root
			</button>
			{#each segments as segment, index (segment + index)}
				<ChevronRight class="size-3 shrink-0 text-text-muted" />
				<button
					type="button"
					onclick={() => goToSegment(index)}
					class="max-w-20 shrink-0 truncate rounded px-1 text-[11px] text-text-muted transition-colors hover:text-text-primary"
				>
					{segment}
				</button>
			{/each}
			<span class="flex-1"></span>
			<button
				type="button"
				onclick={() => (revision += 1)}
				aria-label="Refresh files"
				class="flex size-6 shrink-0 items-center justify-center rounded text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
			>
				<RefreshCw class="size-3" />
			</button>
		</header>

		<div class="min-h-0 flex-1 overflow-y-auto p-1">
			{#if !projectId}
				<p class="px-2 py-6 text-center text-xs text-text-muted">Select a project first</p>
			{:else if listing?.error}
				<p class="px-2 py-6 text-xs text-text-muted">{listing.error.message}</p>
			{:else if !listing?.ready}
				<p class="px-2 py-6 text-center text-xs text-text-muted">Reading directory…</p>
			{:else if entries.length === 0}
				<p class="px-2 py-6 text-center text-xs text-text-muted">Empty directory</p>
			{:else}
				<ul class="flex flex-col gap-0.5">
					{#each entries as entry (entry.path)}
						{@const active = selectedFile === entry.path}
						<li>
							<button
								type="button"
								onclick={() =>
									entry.kind === 'dir' ? openDirectory(entry.path) : (selectedFile = entry.path)}
								class="flex h-7 w-full items-center gap-1.5 rounded px-1.5 text-left text-xs transition-colors {active
									? 'bg-bg-elevated text-text-primary'
									: 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'}"
							>
								{#if entry.kind === 'dir'}
									<Folder class="size-3.5 shrink-0" />
								{:else}
									<File class="size-3.5 shrink-0" />
								{/if}
								<span class="truncate">{entry.name}</span>
								{#if entry.kind === 'file'}
									<span class="ml-auto shrink-0 font-mono text-[10px] opacity-60">
										{formatBytes(entry.size)}
									</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</aside>

	<section class="flex min-h-0 min-w-0 flex-1 flex-col">
		{#if !projectId}
			<div class="flex h-full items-center justify-center p-6 text-center text-xs text-text-muted">
				Files are sandboxed to the project root path.
			</div>
		{:else if !selectedFile}
			<div class="flex h-full items-center justify-center p-6 text-center text-xs text-text-muted">
				Pick a file to read it here.
			</div>
		{:else if file?.error}
			<p class="p-4 text-xs text-text-muted">{file.error.message}</p>
		{:else if !file?.ready}
			<p class="p-4 text-xs text-text-muted">Reading file…</p>
		{:else if file?.current !== undefined}
			<header
				class="flex h-9 shrink-0 items-center justify-between gap-2 border-b border-border-subtle bg-bg-panel px-3"
			>
				<span class="truncate font-mono text-[11px] text-text-muted">{file.current.path}</span>
				<span class="shrink-0 font-mono text-[10px] text-text-muted">
					{formatBytes(file.current.size)}
				</span>
			</header>
			<div class="min-h-0 flex-1 overflow-auto">
				<pre class="p-3 font-mono text-xs leading-relaxed text-text-primary">{file.current
						.content}</pre>
			</div>
		{/if}
	</section>
</div>
