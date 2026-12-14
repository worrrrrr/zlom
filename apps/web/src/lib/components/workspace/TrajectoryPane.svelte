<script lang="ts">
	import { Activity, Bot, CornerDownRight, User } from '@lucide/svelte';
	import { getTrajectory } from '#lib/remote/chat.remote.ts';
	import { formatRelative } from '#lib/ui/format.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	let { projectId }: { projectId: string | null } = $props();

	const chatId = $derived(workspace.chatId);
	const trajectory = $derived(chatId ? await getTrajectory(chatId) : null);

	$effect(() => {
		workspace.revision;
		if (chatId) void getTrajectory(chatId).refresh();
	});
	const entries = $derived(trajectory?.entries ?? []);
</script>

<div class="flex h-full min-h-0 flex-col">
	<header
		class="flex h-9 shrink-0 items-center gap-1.5 border-b border-border-subtle bg-bg-panel px-3 text-[11px] text-text-muted"
	>
		<Activity class="size-3.5" />
		<span class="font-medium text-text-primary">Trajectory</span>
		<span class="ml-auto truncate font-mono">{chatId ? chatId.slice(0, 8) : 'no session'}</span>
	</header>

	<div class="min-h-0 flex-1 overflow-y-auto p-3">
		{#if !chatId}
			<p class="text-xs text-text-muted">
				Open a session to stream reasoning steps, tool calls and delegated workers here.
			</p>
		{:else if entries.length === 0}
			<p class="text-xs text-text-muted">No steps recorded yet for this session.</p>
		{:else}
			<ol class="flex flex-col gap-2.5">
				{#each entries as entry (entry.id)}
					<li class="flex gap-2">
						<span
							class="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border border-border-subtle bg-bg-app text-text-muted"
						>
							{#if entry.role === 'assistant'}
								<Bot class="size-3" />
							{:else}
								<User class="size-3" />
							{/if}
						</span>
						<div class="flex min-w-0 flex-1 flex-col gap-1">
							<div class="flex items-center gap-1.5 text-[10px] text-text-muted">
								<span class="font-medium text-text-primary">{entry.role}</span>
								<span>{formatRelative(entry.createdAt)}</span>
							</div>
							{#if entry.text}
								<p class="line-clamp-4 text-xs text-text-muted">{entry.text}</p>
							{/if}
							{#if entry.tools.length > 0}
								<ul class="flex flex-wrap gap-1">
									{#each entry.tools as tool, index (tool.name + index)}
										<li
											class="rounded border border-border-subtle bg-bg-panel px-1.5 py-0.5 font-mono text-[10px] text-text-muted"
										>
											{tool.name} · {tool.state}
										</li>
									{/each}
								</ul>
							{/if}
						</div>
					</li>
				{/each}
			</ol>
		{/if}

		{#if trajectory && trajectory.children.length > 0}
			<section class="mt-3 border-t border-border-subtle pt-2">
				<h3
					class="mb-1.5 flex items-center gap-1.5 text-[10px] font-medium text-text-muted uppercase"
				>
					<CornerDownRight class="size-3" />
					Delegated workers
				</h3>
				<ul class="flex flex-col gap-1">
					{#each trajectory.children as child (child.id)}
						<li class="flex items-center gap-1.5 text-[11px] text-text-muted">
							<span class="truncate">{child.title}</span>
							<span class="ml-auto shrink-0 font-mono text-[10px]">{child.status}</span>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
</div>
