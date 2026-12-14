<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Bot, Save, Trash2 } from '@lucide/svelte';
	import { deleteAgent, getAgent, listAgents, saveAgent } from '#lib/remote/agent.remote.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	const agentId = $derived(page.params.id ?? '');
	const agent = $derived(await getAgent(agentId));

	const fieldClass =
		'w-full rounded-md border border-border-subtle bg-bg-app px-2.5 py-1.5 font-mono text-xs text-text-primary outline-none placeholder:text-text-muted focus:border-accent';
	const labelClass = 'flex flex-col gap-1 text-[11px] font-medium text-text-muted';

	const editForm = saveAgent;
	const editProps = editForm.enhance(async (instance) => {
		await instance.submit();
		await listAgents().refresh();
		workspace.bump();
		await goto(`/agent/${agentId}`);
	});

	async function remove() {
		await deleteAgent(agentId);
		workspace.bump();
		await goto('/agent');
	}
</script>

<div class="min-h-0 flex-1 overflow-y-auto">
	<div class="mx-auto flex max-w-2xl flex-col gap-5 p-6">
		<header class="flex items-center gap-3">
			<span
				class="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-panel text-text-muted"
			>
				<Bot class="size-4" />
			</span>
			<div class="flex min-w-0 flex-1 flex-col">
				<h1 class="truncate text-lg font-semibold text-text-primary">{agent.name}</h1>
				<span class="font-mono text-[11px] text-text-muted">{agent.model}</span>
			</div>
			<button
				type="button"
				onclick={remove}
				class="flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-bg-panel px-2.5 text-xs text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
			>
				<Trash2 class="size-3.5" />
				Delete
			</button>
		</header>

		<form
			{...editProps}
			class="flex flex-col gap-2.5 rounded-lg border border-border-subtle bg-bg-panel p-3"
		>
			<input {...editForm.fields.id.as('hidden', agent.id)} />

			<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
				<label class={labelClass}>
					Name
					<input {...editForm.fields.name.as('text', agent.name)} class={fieldClass} />
				</label>
				<label class={labelClass}>
					Model
					<input {...editForm.fields.model.as('text', agent.model)} class={fieldClass} />
				</label>
				<label class={labelClass}>
					Temperature
					<input
						{...editForm.fields.temperature.as('text', String(agent.temperature))}
						class={fieldClass}
					/>
				</label>
				<label class={labelClass}>
					Top P
					<input {...editForm.fields.top_p.as('text', String(agent.top_p))} class={fieldClass} />
				</label>
			</div>

			<label class={labelClass}>
				System prompt
				<textarea
					{...editForm.fields.system_prompt.as('text', agent.system_prompt)}
					rows={5}
					class={fieldClass}></textarea>
			</label>

			<label class={labelClass}>
				Tools JSON
				<textarea
					{...editForm.fields.tools_json.as('text', agent.tools_json)}
					rows={2}
					class={fieldClass}></textarea>
			</label>

			<div>
				<button
					type="submit"
					disabled={editForm.pending > 0}
					class="flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-contrast transition-opacity disabled:opacity-40"
				>
					<Save class="size-3.5" />
					Save agent
				</button>
			</div>
		</form>
	</div>
</div>
