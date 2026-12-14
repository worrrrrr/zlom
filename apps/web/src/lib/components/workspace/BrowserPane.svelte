<script lang="ts">
	import { ExternalLink, Globe, RefreshCw, ScanSearch, ShieldAlert, ShieldCheck } from '@lucide/svelte';

	let { projectId }: { projectId: string | null } = $props();

	type Capture = { id: number; selector: string; tag: string; classes: string; text: string };

	let url = $state('http://localhost:5173');
	let loadedUrl = $state('http://localhost:5173');
	let nonce = $state(0);
	let frame = $state<HTMLIFrameElement | null>(null);
	let selector = $state('h1');
	let message = $state<string | null>(null);
	let trusted = $state(false);
	let captures = $state<Capture[]>([]);
	let sequence = 0;

	function normalize(target: string): string | null {
		try {
			const parsed = new URL(target);
			if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
			return parsed.toString();
		} catch {
			return null;
		}
	}

	function navigate(event: SubmitEvent) {
		event.preventDefault();
		const target = normalize(url.trim());
		if (!target) {
			message = 'Only http and https URLs can be previewed.';
			return;
		}
		url = target;
		loadedUrl = target;
		message = null;
		captures = [];
		nonce += 1;
	}

	function reload() {
		nonce += 1;
	}

	function toggleTrust() {
		trusted = !trusted;
		captures = [];
		message = trusted
			? 'Trusted: same-origin scripts run with full access to this app. Only preview your own dev server.'
			: null;
		nonce += 1;
	}

	function captureSelector() {
		message = null;
		if (!trusted) {
			message = 'Element capture needs a trusted same-origin preview.';
			return;
		}
		const document_ = frame?.contentDocument;
		if (!document_) {
			message = 'Cross-origin preview — element capture needs a same-origin URL.';
			return;
		}
		const element = document_.querySelector(selector);
		if (!element) {
			message = `No element matches "${selector}"`;
			return;
		}
		sequence += 1;
		captures = [
			{
				id: sequence,
				selector,
				tag: element.tagName.toLowerCase(),
				classes: element.getAttribute('class') ?? '',
				text: (element.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 160)
			},
			...captures
		].slice(0, 6);
	}

	function copyCapture(capture: Capture) {
		const snippet = `<${capture.tag} class="${capture.classes}">${capture.text}</${capture.tag}>`;
		void navigator.clipboard?.writeText(snippet);
	}

	const sandbox = $derived(
		trusted ? 'allow-scripts allow-same-origin allow-forms allow-popups' : 'allow-scripts allow-forms allow-popups'
	);
</script>

<div class="flex h-full min-h-0 flex-col">
	<form
		onsubmit={navigate}
		class="flex h-9 shrink-0 items-center gap-1.5 border-b border-border-subtle bg-bg-panel px-2"
	>
		<Globe class="size-3.5 shrink-0 text-text-muted" />
		<input
			bind:value={url}
			placeholder="http://localhost:5173"
			class="min-w-0 flex-1 bg-transparent font-mono text-[11px] text-text-primary outline-none placeholder:text-text-muted"
		/>
		<button
			type="button"
			onclick={toggleTrust}
			aria-label="Toggle trusted preview"
			title={trusted ? 'Trusted preview: same-origin capture on' : 'Sandboxed preview: click to trust this origin'}
			class="flex size-6 shrink-0 items-center justify-center rounded transition-colors {trusted
				? 'text-status-input hover:bg-bg-elevated'
				: 'text-text-muted hover:bg-bg-elevated hover:text-text-primary'}"
		>
			{#if trusted}
				<ShieldAlert class="size-3" />
			{:else}
				<ShieldCheck class="size-3" />
			{/if}
		</button>
		<button
			type="button"
			onclick={reload}
			aria-label="Reload preview"
			class="flex size-6 shrink-0 items-center justify-center rounded text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			<RefreshCw class="size-3" />
		</button>
		<a
			href={loadedUrl}
			target="_blank"
			rel="noreferrer"
			aria-label="Open in new tab"
			class="flex size-6 shrink-0 items-center justify-center rounded text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
		>
			<ExternalLink class="size-3" />
		</a>
	</form>

	<div class="min-h-0 flex-1 bg-bg-app">
		{#key nonce}
			<iframe
				bind:this={frame}
				src={loadedUrl}
				title="Project preview"
				class="h-full w-full border-0 bg-bg-app"
				sandbox={sandbox}
			></iframe>
		{/key}
	</div>

	<div class="shrink-0 border-t border-border-subtle bg-bg-panel p-2">
		<div class="flex items-center gap-1.5">
			<input
				bind:value={selector}
				placeholder="CSS selector, e.g. header h1"
				class="min-w-0 flex-1 rounded border border-border-subtle bg-bg-app px-2 py-1 font-mono text-[11px] text-text-primary outline-none placeholder:text-text-muted"
			/>
			<button
				type="button"
				onclick={captureSelector}
				disabled={!trusted}
				class="flex h-7 shrink-0 items-center gap-1.5 rounded bg-accent px-2 text-[11px] font-medium text-accent-contrast transition-opacity disabled:opacity-40"
			>
				<ScanSearch class="size-3" />
				Capture
			</button>
		</div>

		{#if message}
			<p class="mt-1.5 text-[11px] text-text-muted">{message}</p>
		{/if}

		{#if captures.length > 0}
			<ul class="mt-1.5 flex max-h-32 flex-col gap-1 overflow-y-auto">
				{#each captures as capture (capture.id)}
					<li>
						<button
							type="button"
							onclick={() => copyCapture(capture)}
							class="w-full rounded border border-border-subtle bg-bg-app px-2 py-1 text-left font-mono text-[10px] text-text-muted transition-colors hover:text-text-primary"
						>
							&lt;{capture.tag}&gt; {capture.classes || '(no class)'} — {capture.text || '(no text)'}
						</button>
					</li>
				{/each}
			</ul>
		{:else if !projectId}
			<p class="mt-1.5 text-[11px] text-text-muted">
				Preview runs sandboxed. Trust the origin only when it is your own dev server.
			</p>
		{/if}
	</div>
</div>
