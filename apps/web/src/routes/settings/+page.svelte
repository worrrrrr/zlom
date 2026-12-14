<script lang="ts">
	import { Check, Database, Moon, Palette, Sun, Terminal } from '@lucide/svelte';
	import { theme, type AccentTheme, type ThemeMode } from '#lib/ui/theme.svelte.ts';

	const modes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
		{ id: 'system', label: 'System', icon: Terminal },
		{ id: 'light', label: 'Light', icon: Sun },
		{ id: 'dark', label: 'Dark', icon: Moon }
	];

	const accents: { id: AccentTheme; label: string }[] = [
		{ id: 'mono', label: 'Mono' },
		{ id: 'violet', label: 'Violet' },
		{ id: 'emerald', label: 'Emerald' }
	];

	const stack = [
		{ label: 'Runtime', value: 'Bun + @sveltejs/adapter-bun' },
		{ label: 'Framework', value: 'SvelteKit 3 · Svelte 5 (runes)' },
		{ label: 'Styling', value: 'Tailwind CSS v4 · semantic tokens' },
		{ label: 'Streaming', value: 'AI SDK v7 · ai-sdk-ollama' },
		{ label: 'Database', value: 'bun:sqlite · data/zlom.sqlite (WAL)' }
	];
</script>

<div class="min-h-0 flex-1 overflow-y-auto">
	<div class="mx-auto flex max-w-2xl flex-col gap-5 p-6">
		<header class="flex flex-col gap-1">
			<h1 class="text-lg font-semibold text-text-primary">Settings</h1>
			<p class="text-xs text-text-muted">Theme and runtime details for this workspace.</p>
		</header>

		<section class="flex flex-col gap-2.5 rounded-lg border border-border-subtle bg-bg-panel p-3">
			<h2 class="flex items-center gap-1.5 text-xs font-medium text-text-muted">
				<Palette class="size-3.5" />
				Appearance
			</h2>

			<div class="flex flex-wrap gap-1.5">
				{#each modes as mode (mode.id)}
					{@const Icon = mode.icon}
					<button
						type="button"
						onclick={() => theme.setMode(mode.id)}
						class="flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors {theme.mode ===
						mode.id
							? 'border-accent bg-bg-elevated text-text-primary'
							: 'border-border-subtle text-text-muted hover:text-text-primary'}"
					>
						<Icon class="size-3.5" />
						{mode.label}
						{#if theme.mode === mode.id}
							<Check class="size-3" />
						{/if}
					</button>
				{/each}
			</div>

			<div class="flex flex-wrap gap-1.5">
				{#each accents as accent (accent.id)}
					<button
						type="button"
						onclick={() => theme.setAccent(accent.id)}
						class="flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors {theme.accent ===
						accent.id
							? 'border-accent bg-bg-elevated text-text-primary'
							: 'border-border-subtle text-text-muted hover:text-text-primary'}"
					>
						{accent.label}
						{#if theme.accent === accent.id}
							<Check class="size-3" />
						{/if}
					</button>
				{/each}
			</div>
		</section>

		<section class="flex flex-col gap-1.5 rounded-lg border border-border-subtle bg-bg-panel p-3">
			<h2 class="flex items-center gap-1.5 text-xs font-medium text-text-muted">
				<Database class="size-3.5" />
				Stack
			</h2>
			<ul class="flex flex-col divide-y divide-border-subtle">
				{#each stack as item (item.label)}
					<li class="flex items-center gap-2 py-1.5 text-xs">
						<span class="w-24 shrink-0 text-text-muted">{item.label}</span>
						<span class="min-w-0 flex-1 truncate font-mono text-[11px] text-text-primary">
							{item.value}
						</span>
					</li>
				{/each}
			</ul>
		</section>

		<section class="flex flex-wrap gap-1.5">
			<a
				href="/project"
				class="flex h-8 items-center rounded-md border border-border-subtle bg-bg-panel px-2.5 text-xs text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
			>
				Manage projects
			</a>
			<a
				href="/agent"
				class="flex h-8 items-center rounded-md border border-border-subtle bg-bg-panel px-2.5 text-xs text-text-muted transition-colors hover:bg-bg-elevated hover:text-text-primary"
			>
				Manage agents
			</a>
		</section>
	</div>
</div>
