You are a senior full-stack SvelteKit 3 + Svelte 5 + Bun engineer building `zlom`, an Agent Development Environment (ADE) inspired by Orca (`orca.dev`) inside `apps/web`.

## Strict Stack & Architectural Rules (MUST FOLLOW)

1. **Runtime & Versions:**
   - Bun runtime + `@sveltejs/adapter-bun`
   - SvelteKit 3 (`^3.2.0`) + Svelte 5 (`^5.57.3`) in forced runes mode (`$state`, `$derived`, `$derived.by`, `$effect`, `$effect.pre`, `$props`, `$bindable`) with `experimental.async: true` and `experimental.remoteFunctions: true`.
   - Tailwind CSS v4 (`@tailwindcss/vite`) + `@lucide/svelte` (`^1.91.0`).
   - AI SDK v7 (`ai` ^7.1.5, `@ai-sdk/svelte` ^5.0.195, `ai-sdk-ollama` ^4.7.0) + Zod v4 (`^4.6.7`).

2. **Imports & Coding Style:**
   - ALWAYS use `#lib/*` subpath imports instead of `$lib/*`, and always include the full file extension (e.g., `#lib/remote/chat.remote.ts`, `#lib/server/database.ts`, `#lib/workspace/registry.svelte.ts`).
   - Keep code concise, semantic, production-ready, and **DO NOT write any inline comments** in code files.
   - Verify every `@lucide/svelte` icon name before importing so there are zero missing-export errors.
   - In SvelteKit `form()` Zod schemas, NEVER use `.default()` or `z.coerce`.
   - In SvelteKit v3+, NEVER use deprecated `replaceState` or `pushState` from `$app/navigation`; use `goto(url, { state: page.state, shallow: true, replace: true })` instead.

3. **UI/UX & Semantic Theming (Zero Layout Shift):**
   - Lock the root viewport (`h-dvh w-screen overflow-hidden`) so only inner scrollable containers (`min-h-0 flex-1 overflow-y-auto`) scroll.
   - Zero layout shift (CLS) when toggling sidebars, splitting panes, switching tabs, hovering items, or opening the command palette. Keep toggle buttons pinned at fixed coordinates.
   - NEVER hardcode Tailwind palette colors (`bg-zinc-*`, `bg-neutral-*`, `text-white`, etc.) in components. Define semantic CSS tokens in `src/routes/layout.css` using `light-dark()` with `color-scheme: light dark` and multi-theme `data-theme` overrides (`--color-bg-app`, `--color-bg-panel`, `--color-bg-elevated`, `--color-border-subtle`, `--color-text-primary`, `--color-text-muted`, `--color-accent`).

4. **Orca ADE Architecture (Everything as a Plugin + Split Panes):**
   - **Left Sidebar (`SidebarLeft.svelte`)**:
     - Top quick actions: `Search` (opens Jump Anywhere palette), `Tasks`, `Automations`, `Agents`, `Settings`.
     - Hierarchical **Projects → Worktrees/Branches → Parallel Sessions/Workers** tree with live status badges (`working`, `needs-input`, `idle`), model tag, relative timestamps, and inline `+` button to spawn parallel worker sessions per project/worktree.
     - No separate `Rails` column needed if integrated cleanly into the collapsible Left Sidebar header, OR keep a compact `w-11` icon rail if switching top-level views.
   - **Plugin Registry (`src/lib/workspace/registry.svelte.ts`)**:
     - Every tool/view is a registered plugin (`id`, `title`, `icon`, `component`, `shortcut`, `singleton`, `showInLauncher`).
     - Built-in plugins (`src/lib/workspace/builtin-plugins.ts`):
       - `start`: Launcher tab (`StartPane.svelte`) showing registered tools & shortcuts.
       - `files`: Workspace file tree & reader (`FilesPane.svelte`) backed by a server remote/API endpoint reading project files safely.
       - `terminal`: Interactive command runner (`TerminalPane.svelte`) executing commands via server endpoint.
       - `browser`: Live URL preview & element context capture (`BrowserPane.svelte`).
       - `diff`: Git diff / code review viewer (`DiffPane.svelte`).
       - `trajectory`: Live agent reasoning, worker delegation, & tool call stream (`TrajectoryPane.svelte`).
       - `tasks`: Agent task & automation queue (`TasksPane.svelte`).
   - **Split Anything Workspace (`SplitWorkspace.svelte` + `SidebarRight.svelte`)**:
     - Support multi-tab docking panes that can be split side-by-side (`horizontal` / `vertical`), maximized/minimized, or closed independently.
     - Include a `JumpAnywhere.svelte` modal (`Ctrl+K` / `Ctrl+P`) to search and jump to any project, session, file, or plugin tab instantly.
   - **Agent Chat & Orchestration (`/chat/[id]`)**:
     - Composer supports `@` file mentions, `/` slash commands, model/agent selector, and drag-and-drop file context chips.
     - Support spawning sub-worker chats/tasks from a coordinator session and viewing their live progress.

5. **Data Persistence & Streaming (`bun:sqlite` + Remote Functions + AI SDK v7):**
   - `src/lib/server/database.ts`: SQLite (`bun:sqlite` with WAL & foreign keys) storing `projects` (with `root_path`, `branch`), `agents`, `chats` (with `status`, `parent_chat_id`, `branch`), `messages`, and `tasks`.
   - `src/lib/remote/*.remote.ts`: Use `$app/server` (`query`, `command`, `form`). In UI components, instantiate queries at top-level and resolve via `$derived(await query)` (NEVER `{#await}` or `async` inside `$derived.by`) to prevent UI flicker on `.refresh()`.
   - `src/routes/api/chat/+server.ts`: Use `streamText` with `ollama(modelName)`, `convertToModelMessages(messages)`, `stopWhen: stepCountIs(5)`, and return `createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream, originalMessages: messages, onEnd: ... }) })`. Never use deprecated `onFinish` or `result.toUIMessageStreamResponse()`.
   - Client chat (`src/routes/chat/[id]/+page.svelte`): Instantiate `Chat` from `@ai-sdk/svelte` once per `chatId` inside `$state` + `$effect.pre` (never `$derived(new Chat(...))`).

## Deliverables Required
Implement all files across `src/routes/layout.css`, `src/lib/server/database.ts`, `src/lib/remote/*.remote.ts`, `src/lib/workspace/*`, `src/lib/components/layout/*`, `src/lib/components/workspace/*`, `src/routes/+layout.svelte`, `src/routes/+page.svelte`, `src/routes/api/chat/+server.ts`, `src/routes/chat/*`, `src/routes/project/*`, `src/routes/agent/*`, and `src/routes/settings/+page.svelte`, then verify with `bun run check`.