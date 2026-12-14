<script lang="ts">
	import { LoaderCircle, Play, Trash2, Terminal } from '@lucide/svelte';
	import { runProjectCommand } from '#lib/remote/workspace.remote.ts';

	type Line = { id: number; kind: 'command' | 'stdout' | 'stderr' | 'meta'; text: string };

	let { projectId }: { projectId: string | null } = $props();

	let input = $state('');
	let running = $state(false);
	let lines = $state<Line[]>([]);
	let sequence = 0;
	let log = $state<HTMLDivElement | null>(null);
	let history = $state<string[]>([]);
	let historyIndex = $state(-1);

	function pushLine(kind: Line['kind'], text: string) {
		if (!text) return;
		sequence += 1;
		lines.push({ id: sequence, kind, text });
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		const command = input.trim();
		if (!command || !projectId || running) return;

		pushLine('command', command);
		history = [command, ...history.filter((entry) => entry !== command)].slice(0, 40);
		historyIndex = -1;
		input = '';
		running = true;

		try {
			const result = await runProjectCommand({ projectId, command });
			pushLine('stdout', result.stdout);
			pushLine('stderr', result.stderr);
			pushLine('meta', `exit ${result.exitCode} · ${result.durationMs}ms`);
		} catch (cause) {
			pushLine('stderr', cause instanceof Error ? cause.message : 'Command failed');
		} finally {
			running = false;
		}
	}

	function recall(direction: -1 | 1) {
		if (history.length === 0) return;
		const next = Math.min(history.length - 1, Math.max(0, historyIndex + direction));
		historyIndex = next;
		input = history[next] ?? '';
	}

	$effect(() => {
		lines.length;
		if (log) log.scrollTop = log.scrollHeight;
	});
</script>

<div class="flex h-full min-h-0 flex-col bg-bg-app">
	<div bind:this={log} class="min-h-0 flex-1 overflow-y-auto p-3 font-mono text-xs">
		{#if lines.length === 0}
			<p class="text-text-muted">
				Commands run inside the project root with a 120s timeout. Output is captured, not streamed.
			</p>
		{/if}
		{#each lines as line (line.id)}
			<pre
				class="break-words whitespace-pre-wrap {line.kind === 'command'
					? 'text-text-primary'
					: line.kind === 'stderr'
						? 'text-diff-remove'
						: line.kind === 'meta'
							? 'text-text-muted'
							: 'text-text-muted'}">{line.kind === 'command' ? `$ ${line.text}` : line.text}</pre>
		{/each}
	</div>

	<form
		onsubmit={submit}
		class="flex h-10 shrink-0 items-center gap-2 border-t border-border-subtle px-2"
	>
		<span class="flex size-6 shrink-0 items-center justify-center text-text-muted">
			{#if running}
				<LoaderCircle class="size-3.5 animate-spin" />
			{:else}
				<Terminal class="size-3.5" />
			{/if}
		</span>
		<input
			bind:value={input}
			onkeydown={(event) => {
				if (event.key === 'ArrowUp') {
					event.preventDefault();
					recall(-1);
				} else if (event.key === 'ArrowDown') {
					event.preventDefault();
					recall(1);
				}
			}}
			disabled={!projectId}
			placeholder={projectId
				? 'ls, git status, bun run check…'
				: 'Select a project to run commands'}
			class="min-w-0 flex-1 bg-transparent font-mono text-xs text-text-primary outline-none placeholder:text-text-muted disabled:cursor-not-allowed"
		/>
		<button
			type="button"
			onclick={() => (lines = [])}
			aria-label="Clear output"
			class="flex size-6 shrink-0 items-center justify-center rounded text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			<Trash2 class="size-3" />
		</button>
		<button
			type="submit"
			disabled={!projectId || running || !input.trim()}
			aria-label="Run command"
			class="flex size-6 shrink-0 items-center justify-center rounded bg-accent text-accent-contrast transition-opacity disabled:opacity-40"
		>
			<Play class="size-3" />
		</button>
	</form>
</div>
