<script lang="ts">
	import { GitCompare, RefreshCw } from '@lucide/svelte';
	import { getGitStatus, getProjectDiff } from '#lib/remote/workspace.remote.ts';

	type DiffLine = { text: string; kind: 'add' | 'remove' | 'hunk' | 'context' };
	type DiffFile = { header: string; lines: DiffLine[] };

	let { projectId }: { projectId: string | null } = $props();

	let scope = $state<'working' | 'staged' | 'head'>('working');
	let revision = $state(0);

	const diff = $derived(projectId ? getProjectDiff({ projectId, scope, revision }) : null);
	const status = $derived(projectId ? getGitStatus({ projectId, revision }) : null);

	const files = $derived.by((): DiffFile[] => {
		const patch = diff?.current?.patch ?? '';
		if (!patch.trim()) return [];

		const groups: DiffFile[] = [];
		let current: DiffFile = { header: '', lines: [] };

		for (const line of patch.split('\n')) {
			if (line.startsWith('diff --git')) {
				if (current.header || current.lines.length > 0) groups.push(current);
				current = { header: line.replace('diff --git ', ''), lines: [] };
				continue;
			}
			if (line.startsWith('index ') || line.startsWith('--- ') || line.startsWith('+++ ')) continue;
			const kind: DiffLine['kind'] = line.startsWith('@@')
				? 'hunk'
				: line.startsWith('+')
					? 'add'
					: line.startsWith('-')
						? 'remove'
						: 'context';
			current.lines.push({ text: line, kind });
		}

		if (current.header || current.lines.length > 0) groups.push(current);
		return groups;
	});

	const scopes: { id: 'working' | 'staged' | 'head'; label: string }[] = [
		{ id: 'working', label: 'Working' },
		{ id: 'staged', label: 'Staged' },
		{ id: 'head', label: 'Last commit' }
	];
</script>

<div class="flex h-full min-h-0 flex-col">
	<header
		class="flex h-9 shrink-0 items-center gap-1 border-b border-border-subtle bg-bg-panel px-2"
	>
		<GitCompare class="size-3.5 shrink-0 text-text-muted" />
		{#each scopes as item (item.id)}
			<button
				type="button"
				onclick={() => (scope = item.id)}
				class="h-6 shrink-0 rounded px-2 text-[11px] transition-colors {scope === item.id
					? 'bg-bg-elevated text-text-primary'
					: 'text-text-muted hover:text-text-primary'}"
			>
				{item.label}
			</button>
		{/each}
		<span class="min-w-0 flex-1 truncate px-1 text-right font-mono text-[10px] text-text-muted">
			{status?.current?.branch ?? ''}
		</span>
		<button
			type="button"
			onclick={() => (revision += 1)}
			aria-label="Refresh diff"
			class="flex size-6 shrink-0 items-center justify-center rounded text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			<RefreshCw class="size-3" />
		</button>
	</header>

	<div class="min-h-0 flex-1 overflow-auto">
		{#if !projectId}
			<p class="p-4 text-xs text-text-muted">Select a project to review its diff.</p>
		{:else if diff?.error}
			<p class="p-4 text-xs text-text-muted">{diff.error.message}</p>
		{:else if !diff?.ready}
			<p class="p-4 text-xs text-text-muted">Reading git diff…</p>
		{:else if files.length === 0}
			<p class="p-4 text-xs text-text-muted">No changes for this scope.</p>
		{:else}
			{#each files as file (file.header)}
				<section class="border-b border-border-subtle last:border-b-0">
					<header
						class="sticky top-0 z-10 flex h-7 items-center gap-1.5 border-b border-border-subtle bg-bg-elevated px-2 font-mono text-[10px] text-text-muted"
					>
						<GitCompare class="size-3 shrink-0" />
						<span class="truncate">{file.header}</span>
					</header>
					<pre class="font-mono text-[11px] leading-relaxed">
{#each file.lines as line, index (index)}<span
								class="block px-2 break-words whitespace-pre-wrap {line.kind === 'add'
									? 'text-diff-add'
									: line.kind === 'remove'
										? 'text-diff-remove'
										: line.kind === 'hunk'
											? 'text-status-working'
											: 'text-text-muted'}">{line.text || ' '}</span
							>{/each}</pre>
				</section>
			{/each}
		{/if}
	</div>
</div>
