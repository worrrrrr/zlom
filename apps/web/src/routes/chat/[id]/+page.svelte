<script lang="ts">
	import { page } from '$app/state';
	import { Chat } from '@ai-sdk/svelte';
	import { DefaultChatTransport } from 'ai';
	import { getChatWithMessages, listChats } from '#lib/remote/chat.remote.ts';
	import { ArrowUp, Square } from '@lucide/svelte';

	const chatId = $derived(page.params.id!);
	const initialData = $derived(await getChatWithMessages(chatId));

	let input = $state('');
	let chat = $state<Chat | null>(null);
	let activeId = '';

	$effect.pre(() => {
		if (activeId === chatId && chat) return;
		activeId = chatId;

		const instance = new Chat({
			id: chatId,
			messages: initialData.messages,
			transport: new DefaultChatTransport({
				api: '/api/chat',
				body: {
					chatId,
					projectId: initialData.chat.project_id,
					agentId: initialData.chat.agent_id
				}
			}),
			onFinish: () => {
				listChats().refresh();
			}
		});
		chat = instance;

		const pendingKey = `pending_prompt:${chatId}`;
		const pending = sessionStorage.getItem(pendingKey);
		if (pending) {
			sessionStorage.removeItem(pendingKey);
			instance.sendMessage({ text: pending });
		}
	});

	const isStreaming = $derived(chat?.status === 'streaming' || chat?.status === 'submitted');

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		const text = input.trim();
		if (!text || !chat || isStreaming) return;
		input = '';
		chat.sendMessage({ text });
	}
</script>

<div class="flex min-h-0 flex-1 flex-col">
	<header class="flex h-12 shrink-0 items-center border-b border-border-subtle px-4">
		<h1 class="truncate text-sm font-medium text-text-primary">{initialData.chat.title}</h1>
	</header>

	<div class="min-h-0 flex-1 overflow-y-auto p-4">
		<div class="mx-auto flex max-w-3xl flex-col gap-4">
			{#each chat?.messages ?? [] as message (message.id)}
				<div
					class="flex flex-col gap-1 rounded-xl p-3 text-sm {message.role === 'user'
						? 'ml-auto max-w-[80%] bg-bg-elevated text-text-primary'
						: 'w-full text-text-primary'}"
				>
					{#each message.parts as part, idx (idx)}
						{#if part.type === 'text'}
							<p class="whitespace-pre-wrap">{part.text}</p>
						{/if}
					{/each}
				</div>
			{/each}
		</div>
	</div>

	<div class="shrink-0 border-t border-border-subtle p-4">
		<form
			onsubmit={handleSubmit}
			class="mx-auto flex max-w-3xl items-end gap-2 rounded-xl border border-border-subtle bg-bg-panel p-2.5"
		>
			<textarea
				bind:value={input}
				rows={1}
				placeholder="Message..."
				onkeydown={(e) => {
					if (e.key === 'Enter' && !e.shiftKey) {
						e.preventDefault();
						e.currentTarget.form?.requestSubmit();
					}
				}}
				class="min-h-8 max-h-40 flex-1 resize-none bg-transparent px-1 text-sm text-text-primary outline-none placeholder:text-text-muted"
			></textarea>

			{#if isStreaming}
				<button
					type="button"
					onclick={() => chat?.stop()}
					aria-label="Stop generating"
					class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-bg-elevated text-text-primary"
				>
					<Square class="size-3.5" />
				</button>
			{:else}
				<button
					type="submit"
					disabled={!input.trim()}
					aria-label="Send message"
					class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-bg-app transition-opacity disabled:opacity-40"
				>
					<ArrowUp class="size-4" />
				</button>
			{/if}
		</form>
	</div>
</div>