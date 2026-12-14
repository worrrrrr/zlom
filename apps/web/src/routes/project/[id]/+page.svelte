<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		FileCode,
		FolderKanban,
		GitBranch,
		LoaderCircle,
		Plus,
		Save,
		Terminal,
		Trash2
	} from '@lucide/svelte';
	import { createChat, listChatsByProject } from '#lib/remote/chat.remote.ts';
	import { deleteProject, getProject, saveProject } from '#lib/remote/project.remote.ts';
	import type { ChatStatus } from '#lib/server/database.ts';
	import { formatRelative } from '#lib/ui/format.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	const projectId = $derived(page.params.id ?? '');
	const project = $derived(await getProject(projectId));
	const sessionsQuery = $derived(listChatsByProject(projectId));
	const sessions = $derived(await sessionsQuery);

	let spawning = $state(false);

	const fieldClass =
		'w-full rounded-md border border-border-subtle bg-bg-app px-2.5 py-1.5 text-xs text-text-primary outline-none placeholder:text-text-muted focus:border-accent';
	const labelClass = 'flex flex-col gap-1 text-[11px] font-medium text-text-muted';

	const editForm = saveProject;
	const editProps = editForm.enhance(async (instance) => {
		await instance.submit();
		workspace.bump();
		await sessionsQuery.refresh();
		await goto(`/project/${projectId}`);
	});

	function statusClass(status: ChatStatus) {
		if (status === 'working') return 'bg-status-working';
		if (status === 'needs-input') return 'bg-status-input';
		if (status === 'done') return 'bg-status-done';
		return 'bg-status-idle';
	}

	function openTool(pluginId: string) {
		workspace.projectId = projectId;
		workspace.open(pluginId);
	}

	async function spawnSession() {
		if (spawning) return;
		spawning = true;
		try {
			const created = await createChat({
				title: `${project.branch} worker`,
				projectId,
				branch: project.branch
			});
			workspace.bump();
			await sessionsQuery.refresh();
			await goto(`/chat/${created.id}`);
		} finally {
			spawning = false;
		}
	}

	async function remove() {
		await deleteProject(projectId);
		workspace.bump();
		await goto('/project');
	}
</script>

<div class="min-h-0 flex-1 overflow-y-auto">
	<div class="mx-auto flex max-w-3xl flex-col gap-5 p-6">
		<header class="flex items-start gap-3">
			<span
				class="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border-subtle bg-bg-panel text-text-muted"
			>
				<FolderKanban class="size-4" />
			</span>
			<div class="flex min-w-0 flex-1 flex-col">
				<h1 class="truncate text-lg font-semibold text-text-primary">{project.name}</h1>
				<p class="truncate font-mono text-[11px] text-text-muted">
					{project.root_path || 'no root path configured'}
				</p>
			</div>
			<span class="flex shrink-0 items-center gap-1 font-mono text-[10px] text-text-muted">
				<GitBranch class="size-3" />
				{project.branch}
			</span>
		</header>

		<section class="flex flex-wrap items-center gap-1.5">
			<button
				type="button"
				onclick={() => openTool('files')}
				class="flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-bg-panel px-2.5 text-xs text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
			>
				<FileCode class="size-3.5" />
				Files
			</button>
			<button
				type="button"
				onclick={() => openTool('terminal')}
				class="flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-bg-panel px-2.5 text-xs text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
			>
				<Terminal class="size-3.5" />
				Terminal
			</button>
			<button
				type="button"
				onclick={spawnSession}
				disabled={spawning}
				class="flex h-8 items-center gap-1.5 rounded-md bg-accent px-2.5 text-xs font-medium text-accent-contrast transition-opacity disabled:opacity-40"
			>
				{#if spawning}
					<LoaderCircle class="size-3.5 animate-spin" />
				{:else}
					<Plus class="size-3.5" />
				{/if}
				New session
			</button>
			<button
				type="button"
				onclick={remove}
				class="ml-auto flex h-8 items-center gap-1.5 rounded-md border border-border-subtle bg-bg-panel px-2.5 text-xs text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
			>
				<Trash2 class="size-3.5" />
				Delete
			</button>
		</section>

		<form
			{...editProps}
			class="flex flex-col gap-2.5 rounded-lg border border-border-subtle bg-bg-panel p-3"
		>
			<input {...editForm.fields.id.as('hidden', project.id)} />

			<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
				<label class={labelClass}>
					Name
					<input {...editForm.fields.name.as('text', project.name)} class={fieldClass} />
				</label>
				<label class={labelClass}>
					Branch
					<input {...editForm.fields.branch.as('text', project.branch)} class={fieldClass} />
				</label>
			</div>

			<label class={labelClass}>
				Root path
				<input
					{...editForm.fields.root_path.as('text', project.root_path)}
					class="{fieldClass} font-mono"
				/>
			</label>

			<label class={labelClass}>
				Project system prompt
				<textarea
					{...editForm.fields.system_prompt.as('text', project.system_prompt)}
					rows={4}
					class={fieldClass}></textarea>
			</label>

			<div>
				<button
					type="submit"
					disabled={editForm.pending > 0}
					class="flex h-8 items-center gap-1.5 rounded-md bg-accent px-3 text-xs font-medium text-accent-contrast transition-opacity disabled:opacity-40"
				>
					<Save class="size-3.5" />
					Save project
				</button>
			</div>
		</form>

		<section class="flex flex-col gap-1.5">
			<h2 class="text-xs font-medium text-text-muted">Sessions</h2>
			{#if sessions.length === 0}
				<p
					class="rounded-lg border border-dashed border-border-subtle px-3 py-6 text-center text-xs text-text-muted"
				>
					No sessions yet.
				</p>
			{:else}
				{#each sessions as session (session.id)}
					<a
						href="/chat/{session.id}"
						class="flex items-center gap-2 rounded-lg border border-border-subtle bg-bg-panel px-3 py-2 text-xs transition-colors hover:bg-bg-elevated"
					>
						<span class="size-1.5 shrink-0 rounded-full {statusClass(session.status)}"></span>
						<span class="min-w-0 flex-1 truncate text-text-primary">{session.title}</span>
						<span class="shrink-0 font-mono text-[10px] text-text-muted">{session.branch}</span>
						<span class="shrink-0 text-[10px] text-text-muted">
							{formatRelative(session.updated_at)}
						</span>
					</a>
				{/each}
			{/if}
		</section>
	</div>
</div>
