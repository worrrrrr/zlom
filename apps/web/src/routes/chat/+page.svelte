<script lang="ts">
	import { goto } from '$app/navigation';
	import { ArrowUp, Bot, FolderKanban, LoaderCircle } from '@lucide/svelte';
	import { listAgents } from '#lib/remote/agent.remote.ts';
	import { createChat } from '#lib/remote/chat.remote.ts';
	import { listProjects } from '#lib/remote/project.remote.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	let prompt = $state('');
	let submitting = $state(false);
	let projectId = $state<string>('');
	let agentId = $state<string>('');

	const projectsQuery = listProjects();
	const agentsQuery = listAgents();
	const projects = $derived(await projectsQuery);
	const agents = $derived(await agentsQuery);

	async function handleStart(event: SubmitEvent) {
		event.preventDefault();
		const text = prompt.trim();
		if (!text || submitting) return;
		submitting = true;
		try {
			const project = projects.find((entry) => entry.id === projectId);
			const created = await createChat({
				title: text.slice(0, 60),
				projectId: projectId || null,
				agentId: agentId || null,
				branch: project?.branch ?? 'main'
			});
			sessionStorage.setItem(`pending_prompt:${created.id}`, text);
			await goto(`/chat/${created.id}`);
		} finally {
			submitting = false;
		}
	}
</script>

<div class="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 p-6">
	<form onsubmit={handleStart} class="flex w-full max-w-2xl flex-col gap-2">
		<div class="flex items-end gap-2 rounded-xl border border-border-subtle bg-bg-panel p-3">
			<textarea
				bind:value={prompt}
				rows={2}
				placeholder="Start a session — describe the task…"
				onkeydown={(event) => {
					if (event.key === 'Enter' && !event.shiftKey) {
						event.preventDefault();
						event.currentTarget.form?.requestSubmit();
					}
				}}
				class="max-h-40 min-h-10 flex-1 resize-none bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
			></textarea>
			<button
				type="submit"
				disabled={!prompt.trim() || submitting}
				aria-label="Send message"
				class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-contrast transition-opacity disabled:opacity-40"
			>
				{#if submitting}
					<LoaderCircle class="size-4 animate-spin" />
				{:else}
					<ArrowUp class="size-4" />
				{/if}
			</button>
		</div>

		<div class="flex flex-wrap items-center gap-1.5">
			<label
				class="flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-bg-panel px-2 text-[11px] text-text-muted"
			>
				<FolderKanban class="size-3.5" />
				<select bind:value={projectId} class="bg-transparent text-text-primary outline-none">
					<option value="">No project</option>
					{#each projects as project (project.id)}
						<option value={project.id}>{project.name}</option>
					{/each}
				</select>
			</label>

			<label
				class="flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-bg-panel px-2 text-[11px] text-text-muted"
			>
				<Bot class="size-3.5" />
				<select bind:value={agentId} class="bg-transparent text-text-primary outline-none">
					<option value="">Default agent</option>
					{#each agents as agent (agent.id)}
						<option value={agent.id}>{agent.name}</option>
					{/each}
				</select>
			</label>

			<button
				type="button"
				onclick={() => workspace.openLauncher()}
				class="flex h-8 items-center rounded-md border border-border-subtle bg-bg-panel px-2 text-[11px] text-text-muted transition-colors hover:text-text-primary"
			>
				Jump anywhere
			</button>
		</div>
	</form>
</div>
