<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { Chat } from '@ai-sdk/svelte';
	import { DefaultChatTransport } from 'ai';
	import {
		ArrowUp,
		Bot,
		CornerDownLeft,
		FileCode,
		LoaderCircle,
		Paperclip,
		Plus,
		Square,
		X
	} from '@lucide/svelte';
	import { listAgents } from '#lib/remote/agent.remote.ts';
	import { createChat, getChatWithMessages, listChats } from '#lib/remote/chat.remote.ts';
	import { readProjectFile, searchProjectFiles } from '#lib/remote/workspace.remote.ts';
	import { workspace } from '#lib/workspace/registry.svelte.ts';

	const chatId = $derived(page.params.id ?? '');
	const initialData = $derived(await getChatWithMessages(chatId));

	const agentsQuery = listAgents();
	const agents = $derived(await agentsQuery);

	const projectId = $derived(initialData.chat.project_id);

	let input = $state('');
	let chat = $state<Chat | null>(null);
	let activeId = '';
	let agentId = $state<string | null>(null);
	let attachments = $state<string[]>([]);
	let mention = $state<string | null>(null);
	let command = $state<string | null>(null);
	let composer = $state<HTMLTextAreaElement | null>(null);
	let sending = $state(false);
	let spawning = $state(false);

	const files = $derived(
		projectId && mention !== null ? searchProjectFiles({ projectId, query: mention }) : null
	);
	const fileMatches = $derived((files?.current ?? []).slice(0, 6));

	const commands = [
		{ name: 'new', hint: 'Start a new session' },
		{ name: 'stop', hint: 'Stop the current stream' },
		{ name: 'files', hint: 'Open the files pane' },
		{ name: 'diff', hint: 'Open the diff pane' },
		{ name: 'terminal', hint: 'Open the terminal pane' },
		{ name: 'settings', hint: 'Open settings' }
	];
	const commandMatches = $derived.by(() => {
		if (command === null) return [];
		const term = command.trim().toLowerCase();
		return commands.filter((entry) => entry.name.startsWith(term));
	});

	function createChatInstance(selectedAgentId: string | null, messages = initialData.messages) {
		return new Chat({
			id: chatId,
			messages,
			transport: new DefaultChatTransport({
				api: '/api/chat',
				body: { chatId, projectId, agentId: selectedAgentId }
			}),
			onFinish: () => {
				void listChats().refresh();
				workspace.bump();
			}
		});
	}

	$effect.pre(() => {
		if (activeId === chatId && chat) return;
		activeId = chatId;
		agentId = initialData.chat.agent_id;
		const instance = createChatInstance(initialData.chat.agent_id);
		chat = instance;

		const pendingKey = `pending_prompt:${chatId}`;
		const pending = sessionStorage.getItem(pendingKey);
		if (pending) {
			sessionStorage.removeItem(pendingKey);
			void instance.sendMessage({ text: pending });
		}
	});

	$effect(() => {
		workspace.chatId = chatId;
		workspace.projectId = projectId;
		return () => {
			chat?.stop();
			workspace.chatId = null;
			workspace.projectId = null;
		};
	});

	const isStreaming = $derived(chat?.status === 'streaming' || chat?.status === 'submitted');

	function selectAgent(value: string) {
		chat?.stop();
		agentId = value || null;
		chat = createChatInstance(agentId, chat?.messages ?? initialData.messages);
	}

	function syncSuggestions() {
		const token = input.slice(input.lastIndexOf(' ') + 1);
		if (token.startsWith('@')) {
			mention = token.slice(1);
			command = null;
		} else if (token.startsWith('/')) {
			command = token.slice(1);
			mention = null;
		} else {
			mention = null;
			command = null;
		}
	}

	function applyMention(path: string) {
		const index = input.lastIndexOf('@');
		input = `${input.slice(0, index)}@${path} `;
		mention = null;
		composer?.focus();
	}

	function runCommand(name: string) {
		const index = input.lastIndexOf('/');
		input = index === -1 ? '' : input.slice(0, index);
		command = null;
		if (name === 'new') void goto('/chat');
		else if (name === 'stop') chat?.stop();
		else if (name === 'files') workspace.open('files');
		else if (name === 'diff') workspace.open('diff');
		else if (name === 'terminal') workspace.open('terminal');
		else if (name === 'settings') void goto('/settings');
	}

	function attach(name: string) {
		if (!name) return;
		attachments = [...new Set([...attachments, name])].slice(0, 8);
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		const dropped = [...(event.dataTransfer?.files ?? [])].map((file) => file.name);
		for (const name of dropped) attach(name);
	}

	async function attachmentContext(): Promise<string> {
		if (attachments.length === 0) return '';
		if (!projectId) return `\n\nAttached files (no project root): ${attachments.join(', ')}`;

		const chunks: string[] = [];
		for (const file of attachments) {
			try {
				const result = await readProjectFile({ projectId, path: file });
				chunks.push(`--- ${file} ---\n${result.content.slice(0, 4000)}`);
			} catch {
				chunks.push(`--- ${file} --- (could not be read)`);
			}
		}
		return `\n\nAttached files:\n\n${chunks.join('\n\n')}`;
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		const text = input.trim();
		if (!text || !chat || isStreaming || sending) return;

		sending = true;
		try {
			const context = await attachmentContext();
			input = '';
			attachments = [];
			mention = null;
			command = null;
			void chat.sendMessage({ text: text + context });
		} finally {
			sending = false;
		}
	}

	async function spawnWorker() {
		if (spawning) return;
		spawning = true;
		try {
			const created = await createChat({
				title: `${initialData.chat.branch} worker`,
				projectId,
				agentId,
				branch: initialData.chat.branch,
				parentChatId: chatId
			});
			workspace.bump();
			await goto(`/chat/${created.id}`);
		} finally {
			spawning = false;
		}
	}
</script>

<div class="flex min-h-0 flex-1 flex-col">
	<header class="flex h-12 shrink-0 items-center gap-2 border-b border-border-subtle px-4">
		<h1 class="min-w-0 flex-1 truncate text-sm font-medium text-text-primary">
			{initialData.chat.title}
		</h1>

		<label
			class="flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-border-subtle bg-bg-panel px-2 text-[11px] text-text-muted"
		>
			<Bot class="size-3" />
			<select
				value={agentId ?? ''}
				onchange={(event) => selectAgent(event.currentTarget.value)}
				class="max-w-32 bg-transparent text-text-primary outline-none"
			>
				<option value="">Default agent</option>
				{#each agents as agent (agent.id)}
					<option value={agent.id}>{agent.name}</option>
				{/each}
			</select>
		</label>

		<button
			type="button"
			onclick={spawnWorker}
			disabled={spawning}
			aria-label="Spawn worker session"
			title="Spawn a delegated worker session"
			class="flex h-7 shrink-0 items-center gap-1 rounded-md border border-border-subtle bg-bg-panel px-2 text-[11px] text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary disabled:opacity-40"
		>
			{#if spawning}
				<LoaderCircle class="size-3 animate-spin" />
			{:else}
				<Plus class="size-3" />
			{/if}
			Worker
		</button>

		{#if isStreaming}
			<span class="flex shrink-0 items-center gap-1 text-[10px] text-status-working">
				<LoaderCircle class="size-3 animate-spin" />
				streaming
			</span>
		{/if}
	</header>

	<div
		class="min-h-0 flex-1 overflow-y-auto p-4"
		role="log"
		ondragover={(event) => event.preventDefault()}
		ondrop={handleDrop}
	>
		<div class="mx-auto flex max-w-3xl flex-col gap-3">
			{#if (chat?.messages ?? []).length === 0}
				<p class="py-10 text-center text-xs text-text-muted">
					Ask anything. Drop files here or type @ to reference a project file.
				</p>
			{/if}

			{#each chat?.messages ?? [] as message (message.id)}
				<div
					class="flex flex-col gap-1 rounded-xl p-3 text-sm {message.role === 'user'
						? 'ml-auto max-w-[80%] bg-bg-elevated text-text-primary'
						: 'w-full text-text-primary'}"
				>
					{#each message.parts as part, index (index)}
						{#if part.type === 'text'}
							<p class="whitespace-pre-wrap">{part.text}</p>
						{:else if part.type.startsWith('tool-')}
							<p class="font-mono text-[10px] text-text-muted">
								tool · {part.type.slice(5)}
							</p>
						{/if}
					{/each}
				</div>
			{/each}
		</div>
	</div>

	<div class="shrink-0 border-t border-border-subtle p-3">
		<div class="mx-auto flex max-w-3xl flex-col gap-1.5">
			{#if attachments.length > 0}
				<ul class="flex flex-wrap gap-1">
					{#each attachments as file (file)}
						<li
							class="flex items-center gap-1 rounded border border-border-subtle bg-bg-panel px-1.5 py-0.5 font-mono text-[10px] text-text-muted"
						>
							<Paperclip class="size-2.5" />
							{file}
							<button
								type="button"
								onclick={() => (attachments = attachments.filter((entry) => entry !== file))}
								aria-label="Remove attachment"
								class="flex size-3 items-center justify-center hover:text-text-primary"
							>
								<X class="size-2.5" />
							</button>
						</li>
					{/each}
				</ul>
			{/if}

			{#if mention !== null && fileMatches.length > 0}
				<ul class="max-h-40 overflow-y-auto rounded-lg border border-border-subtle bg-bg-panel p-1">
					{#each fileMatches as entry (entry.path)}
						<li>
							<button
								type="button"
								onclick={() => applyMention(entry.path)}
								class="flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left font-mono text-[11px] text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
							>
								<FileCode class="size-3 shrink-0" />
								<span class="truncate">{entry.path}</span>
							</button>
						</li>
					{/each}
				</ul>
			{/if}

			{#if command !== null && commandMatches.length > 0}
				<ul class="max-h-40 overflow-y-auto rounded-lg border border-border-subtle bg-bg-panel p-1">
					{#each commandMatches as entry (entry.name)}
						<li>
							<button
								type="button"
								onclick={() => runCommand(entry.name)}
								class="flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-[11px] text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
							>
								<CornerDownLeft class="size-3 shrink-0" />
								<span class="font-mono">/{entry.name}</span>
								<span class="truncate opacity-70">{entry.hint}</span>
							</button>
						</li>
					{/each}
				</ul>
			{/if}

			<form
				onsubmit={handleSubmit}
				ondragover={(event) => event.preventDefault()}
				ondrop={handleDrop}
				class="flex items-end gap-2 rounded-xl border border-border-subtle bg-bg-panel p-2.5"
			>
				<textarea
					bind:this={composer}
					bind:value={input}
					oninput={syncSuggestions}
					rows={1}
					placeholder="Message… (@ files, / commands)"
					onkeydown={(event) => {
						if (event.key === 'Enter' && !event.shiftKey) {
							event.preventDefault();
							event.currentTarget.form?.requestSubmit();
						}
					}}
					class="max-h-40 min-h-8 flex-1 resize-none bg-transparent px-1 text-sm text-text-primary outline-none placeholder:text-text-muted"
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
						class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-contrast transition-opacity disabled:opacity-40"
					>
						<ArrowUp class="size-4" />
					</button>
				{/if}
			</form>
		</div>
	</div>
</div>
