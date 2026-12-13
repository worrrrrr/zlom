<script lang="ts">
	import { goto } from '$app/navigation';
	import { createChat } from '#lib/remote/chat.remote.ts';
	import { ArrowUp } from '@lucide/svelte';

	let prompt = $state('');
	let submitting = $state(false);

	async function handleStart(e: SubmitEvent) {
		e.preventDefault();
		const text = prompt.trim();
		if (!text || submitting) return;
		submitting = true;
		try {
			const { id } = await createChat({ title: text.slice(0, 60) });
			sessionStorage.setItem(`pending_prompt:${id}`, text);
			await goto(`/chat/${id}`);
		} finally {
			submitting = false;
		}
	}
</script>

<div class="flex min-h-0 flex-1 flex-col items-center justify-center p-6">
	<form onsubmit={handleStart} class="flex w-full max-w-2xl flex-col gap-3">
		<div class="flex items-end gap-2 rounded-xl border border-border-subtle bg-bg-panel p-3">
			<textarea
				bind:value={prompt}
				rows={2}
				placeholder="Message..."
				onkeydown={(e) => {
					if (e.key === 'Enter' && !e.shiftKey) {
						e.preventDefault();
						e.currentTarget.form?.requestSubmit();
					}
				}}
				class="min-h-10 max-h-40 flex-1 resize-none bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
			></textarea>
			<button
				type="submit"
				disabled={!prompt.trim() || submitting}
				aria-label="Send message"
				class="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-bg-app transition-opacity disabled:opacity-40"
			>
				<ArrowUp class="size-4" />
			</button>
		</div>
	</form>
</div>