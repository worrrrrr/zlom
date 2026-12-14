<script lang="ts">
	import { goto } from '$app/navigation';
	import { ArrowRight, FolderKanban, GitBranch, Plus, Trash2 } from '@lucide/svelte';
	import { deleteProject, listProjects, saveProject } from '#lib/remote/project.remote.ts';
	import { formatRelative } from '#lib/ui/format.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	const projectsQuery = listProjects();
	const projects = $derived(await projectsQuery);

	const fieldClass =
		'w-full rounded-md border border-border-subtle bg-bg-app px-2.5 py-1.5 text-xs text-text-primary outline-none placeholder:text-text-muted focus:border-accent';
	const labelClass = 'flex flex-col gap-1 text-[11px] font-medium text-text-muted';

	const createForm = saveProject;
	const createProps = createForm.enhance(async (instance) => {
		await instance.submit();
		const created = instance.result;
		if (!created?.id) return;
		workspace.bump();
		await projectsQuery.refresh();
		await goto(`/project/${created.id}`);
	});

	async function remove(id: string) {
		await deleteProject(id);
		workspace.bump();
		await projectsQuery.refresh();
	}

	function openWorkspace(id: string) {
		workspace.projectId = id;
		workspace.open('files');
	}
</script>

<div class="min-h-0 flex-1 overflow-y-auto">
	<div class="mx-auto flex max-w-3xl flex-col gap-5 p-6">
		<header class="flex flex-col gap-1">
			<h1 class="text-lg font-semibold text-text-primary">Projects</h1>
			<p class="text-xs text-text-muted">
				A project points at a real directory. Files, terminal and diff tools are sandboxed to its
				root path.
			</p>
		</header>

		<form
			{...createProps}
			class="flex flex-col gap-2.5 rounded-lg border border-border-subtle bg-bg-panel p-3"
		>
			<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
				<label class={labelClass}>
					Name
					<input {...createForm.fields.name.as('text')} placeholder="zlom" class={fieldClass} />
				</label>
				<label class={labelClass}>
					Branch
					<input {...createForm.fields.branch.as('text', 'main')} class={fieldClass} />
				</label>
			</div>

			<label class={labelClass}>
				Root path
				<input
					{...createForm.fields.root_path.as('text')}
					placeholder="C:\\Users\\you\\Documents\\zlom"
					class="{fieldClass} font-mono"
				/>
			</label>

			<label class={labelClass}>
				Project system prompt
				<textarea {...createForm.fields.system_prompt.as('text')} rows={2} class={fieldClass}
				></textarea>
			</label>

			<div class="flex items-center gap-2">
				<button
					type="submit"
					disabled={createForm.pending > 0}
					class="flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-contrast transition-opacity disabled:opacity-40"
				>
					<Plus class="size-3.5" />
					Create project
				</button>
				{#if createForm.fields.name.issues()}
					<span class="text-[11px] text-diff-remove">Name is required.</span>
				{:else if createForm.fields.root_path.issues()}
					<span class="text-[11px] text-diff-remove">Root path is required.</span>
				{/if}
			</div>
		</form>

		<section class="flex flex-col gap-1.5">
			{#if projects.length === 0}
				<p
					class="rounded-lg border border-dashed border-border-subtle px-3 py-8 text-center text-xs text-text-muted"
				>
					No projects yet.
				</p>
			{:else}
				{#each projects as project (project.id)}
					<article
						class="group flex items-center gap-2.5 rounded-lg border border-border-subtle bg-bg-panel px-3 py-2"
					>
						<FolderKanban class="size-4 shrink-0 text-text-muted" />
						<div class="flex min-w-0 flex-1 flex-col">
							<a href="/project/{project.id}" class="truncate text-sm text-text-primary">
								{project.name}
							</a>
							<span class="truncate font-mono text-[10px] text-text-muted">
								{project.root_path || 'no root path'}
							</span>
						</div>
						<span class="flex shrink-0 items-center gap-1 font-mono text-[10px] text-text-muted">
							<GitBranch class="size-3" />
							{project.branch}
						</span>
						<span class="shrink-0 text-[10px] text-text-muted">
							{formatRelative(project.updated_at)}
						</span>
						<button
							type="button"
							onclick={() => openWorkspace(project.id)}
							aria-label="Open in workspace"
							class="flex size-6 shrink-0 items-center justify-center rounded text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
						>
							<ArrowRight class="size-3.5" />
						</button>
						<button
							type="button"
							onclick={() => remove(project.id)}
							aria-label="Delete project"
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
