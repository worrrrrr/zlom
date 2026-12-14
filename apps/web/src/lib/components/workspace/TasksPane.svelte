<script lang="ts">
	import { CircleCheck, CircleDashed, ListTodo, Play, Plus, Trash2 } from '@lucide/svelte';
	import { createTask, deleteTask, listTasks, setTaskStatus } from '#lib/remote/task.remote.ts';
	import type { TaskStatus } from '#lib/server/database.ts';
	import { formatRelative } from '#lib/ui/format.ts';

	let { projectId }: { projectId: string | null } = $props();

	let draft = $state('');
	let busy = $state(false);

	const tasksQuery = $derived(listTasks({ projectId }));
	const tasks = $derived(await tasksQuery);

	const order: TaskStatus[] = ['queued', 'running', 'done', 'blocked'];

	function nextStatus(status: TaskStatus): TaskStatus {
		const index = order.indexOf(status);
		return order[(index + 1) % order.length];
	}

	async function addTask(event: SubmitEvent) {
		event.preventDefault();
		const title = draft.trim();
		if (!title || busy) return;
		busy = true;
		try {
			await createTask({ title, projectId, chatId: null });
			draft = '';
		} finally {
			busy = false;
		}
	}

	async function cycle(id: string, status: TaskStatus) {
		await setTaskStatus({ id, status: nextStatus(status), projectId });
	}

	async function remove(id: string) {
		await deleteTask({ id, projectId });
	}

	function statusColor(status: TaskStatus): string {
		if (status === 'running') return 'text-status-working';
		if (status === 'done') return 'text-status-done';
		if (status === 'blocked') return 'text-diff-remove';
		return 'text-status-idle';
	}
</script>

<div class="flex h-full min-h-0 flex-col">
	<header
		class="flex h-9 shrink-0 items-center gap-1.5 border-b border-border-subtle bg-bg-panel px-3 text-[11px] text-text-muted"
	>
		<ListTodo class="size-3.5" />
		<span class="font-medium text-text-primary">Tasks</span>
		<span class="ml-auto font-mono text-[10px]">{tasks.length}</span>
	</header>

	<div class="min-h-0 flex-1 overflow-y-auto p-2">
		{#if tasks.length === 0}
			<p class="px-1 py-4 text-center text-xs text-text-muted">No tasks queued.</p>
		{:else}
			<ul class="flex flex-col gap-1">
				{#each tasks as task (task.id)}
					<li
						class="group flex items-center gap-2 rounded border border-border-subtle bg-bg-panel px-2 py-1.5"
					>
						<button
							type="button"
							onclick={() => cycle(task.id, task.status)}
							aria-label="Advance status"
							class="flex size-5 shrink-0 items-center justify-center"
						>
							{#if task.status === 'done'}
								<CircleCheck class="size-3.5 text-status-done" />
							{:else if task.status === 'running'}
								<Play class="size-3.5 text-status-working" />
							{:else}
								<CircleDashed class="size-3.5 {statusColor(task.status)}" />
							{/if}
						</button>
						<span class="min-w-0 flex-1 truncate text-xs text-text-primary">{task.title}</span>
						<span class="shrink-0 font-mono text-[10px] text-text-muted">
							{formatRelative(task.updated_at)}
						</span>
						<button
							type="button"
							onclick={() => remove(task.id)}
							aria-label="Delete task"
							class="flex size-5 shrink-0 items-center justify-center rounded text-text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-text-primary"
						>
							<Trash2 class="size-3" />
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	<form
		onsubmit={addTask}
		class="flex h-10 shrink-0 items-center gap-1.5 border-t border-border-subtle px-2"
	>
		<input
			bind:value={draft}
			placeholder="Add a task…"
			class="min-w-0 flex-1 bg-transparent text-xs text-text-primary outline-none placeholder:text-text-muted"
		/>
		<button
			type="submit"
			disabled={busy || !draft.trim()}
			aria-label="Add task"
			class="flex size-6 shrink-0 items-center justify-center rounded bg-accent text-accent-contrast transition-opacity disabled:opacity-40"
		>
			<Plus class="size-3.5" />
		</button>
	</form>
</div>
