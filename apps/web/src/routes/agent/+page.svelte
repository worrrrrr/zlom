<script lang="ts">
	import { goto } from '$app/navigation';
	import { Bot, Plus, Trash2 } from '@lucide/svelte';
	import { deleteAgent, listAgents, saveAgent } from '#lib/remote/agent.remote.ts';
	import { formatRelative } from '#lib/ui/format.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	const agentsQuery = listAgents();
	const agents = $derived(await agentsQuery);

	const fieldClass =
		'w-full rounded-md border border-border-subtle bg-bg-app px-2.5 py-1.5 font-mono text-xs text-text-primary outline-none placeholder:text-text-muted focus:border-accent';
	const labelClass = 'flex flex-col gap-1 text-[11px] font-medium text-text-muted';

	const createForm = saveAgent;
	const createProps = createForm.enhance(async (instance) => {
		await instance.submit();
		const created = instance.result;
		if (!created?.id) return;
		await agentsQuery.refresh();
		await goto(`/agent/${created.id}`);
	});

	async function remove(id: string) {
		await deleteAgent(id);
		workspace.bump();
		await agentsQuery.refresh();
	}
</script>

<div class="min-h-0 flex-1 overflow-y-auto">
	<div class="mx-auto flex max-w-3xl flex-col gap-5 p-6">
		<header class="flex flex-col gap-1">
			<h1 class="text-lg font-semibold text-text-primary">Agents</h1>
			<p class="text-xs text-text-muted">
				An agent binds a local Ollama model with sampling defaults and a system prompt.
			</p>
		</header>

		<form
			{...createProps}
			class="flex flex-col gap-2.5 rounded-lg border border-border-subtle bg-bg-panel p-3"
		>
			<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
				<label class={labelClass}>
					Name
					<input {...createForm.fields.name.as('text')} placeholder="Planner" class={fieldClass} />
				</label>
				<label class={labelClass}>
					Model
					<input
						{...createForm.fields.model.as('text', 'lfm3:1.7b')}
						placeholder="lfm3:1.7b"
						class={fieldClass}
					/>
				</label>
				<label class={labelClass}>
					Temperature
					<input {...createForm.fields.temperature.as('text', '0.7')} class={fieldClass} />
				</label>
				<label class={labelClass}>
					Top P
					<input {...createForm.fields.top_p.as('text', '0.9')} class={fieldClass} />
				</label>
			</div>

			<label class={labelClass}>
				System prompt
				<textarea
					{...createForm.fields.system_prompt.as('text')}
					rows={2}
					placeholder="You are a precise coding agent."
					class={fieldClass}></textarea>
			</label>

			<input {...createForm.fields.tools_json.as('hidden', '[]')} />

			<div>
				<button
					type="submit"
					disabled={createForm.pending > 0}
					class="flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-contrast transition-opacity disabled:opacity-40"
				>
					<Plus class="size-3.5" />
					Create agent
				</button>
			</div>
		</form>

		<section class="flex flex-col gap-1.5">
			{#if agents.length === 0}
				<p
					class="rounded-lg border border-dashed border-border-subtle px-3 py-8 text-center text-xs text-text-muted"
				>
					No agents yet.
				</p>
			{:else}
				{#each agents as agent (agent.id)}
					<article
						class="group flex items-center gap-2.5 rounded-lg border border-border-subtle bg-bg-panel px-3 py-2"
					>
						<Bot class="size-4 shrink-0 text-text-muted" />
						<div class="flex min-w-0 flex-1 flex-col">
							<a href="/agent/{agent.id}" class="truncate text-sm text-text-primary">
								{agent.name}
							</a>
							<span class="truncate font-mono text-[10px] text-text-muted">{agent.model}</span>
						</div>
						<span class="shrink-0 font-mono text-[10px] text-text-muted">
							t={agent.temperature} · p={agent.top_p}
						</span>
						<span class="shrink-0 text-[10px] text-text-muted">
							{formatRelative(agent.updated_at)}
						</span>
						<button
							type="button"
							onclick={() => remove(agent.id)}
							aria-label="Delete agent"
							class="flex size-6 shrink-0 items-center justify-center rounded text-text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-text-primary"
						>
							<Trash2 class="size-3.5" />
						</button>
					</article>
				{/each}
			{/if}
		</section>
	</div>
</div>
