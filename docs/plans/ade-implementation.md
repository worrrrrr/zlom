# Zlom ADE — Implementation Plan (apps/web)

Status: awaiting review · Size: L · Owner: agent · Reviewers: user + reviewer agent (Phase 5)
Source of truth: `AGENTS.md` (root, 52 lines) + `apps/web/AGENTS.md` (32 lines)

## 1. Goals

G1. `apps/web` ทำงานเป็น Agent Development Environment (Orca-style) ที่มี shell แบบ zero-layout-shift, plugin pane system, และ session/orchestration จริง
G2. ทุก tool (files / terminal / browser / diff / trajectory / tasks) ผูกกับ server จริง: อ่านไฟล์ใต้ project root แบบ sandbox, รันคำสั่งจริง, `git diff` จริง, อ่าน SQLite จริง
G3. Theme เป็น semantic tokens ล้วน (ไม่มี `bg-zinc-*` / `text-white`) และสลับ light/dark/accent ได้โดยไม่กระพริบ
G4. `bun run check` ผ่าน 0 error 0 warning **ทุกจุดสิ้นสุด phase** และ dev server ตอบ 200 ทุก route หลัก

## 2. Non-goals (รอบนี้)

- ไม่ทำ auth / multi-user / sync
- ไม่ทำ streaming terminal (เก็บ output ทั้งก้อนตาม contract)
- ไม่ทำ syntax highlighting / virtualized tree
- ไม่แตะ dependency ใหม่ (ทุกอย่างใช้ของที่ติดตั้งแล้ว: Kit 3, Svelte 5, Tailwind 4, AI SDK 7, lucide)

## 3. Verified baseline (ณ วันที่ร่างแผน)

| หลักฐาน | ผล |
|---|---|
| `bun run check` (HEAD) | 0 errors, 0 warnings |
| `bun run check` (working tree ปัจจุบัน) | 0 errors, 0 warnings |
| dev server smoke | **500 ทุก route** — `SQLiteError: no such column: branch` (CREATE INDEX วิ่งก่อน ADD COLUMN) |
| DB schema เดิม | `chats` ไม่มี `status/parent_chat_id/branch`, `projects` ไม่มี `root_path/branch`, ไม่มี `tasks` |
| ไฟล์ที่ยังว่างที่ HEAD | `project/+page`, `project/[id]`, `agent/+page`, `agent/[id]`, `settings/+page` |
| ไฟล์ที่ยังไม่มีที่ HEAD | `lib/workspace/*`, `lib/components/workspace/*` (9 ไฟล์), `remote/task`, `remote/workspace` |

> หมายเหตุความโปร่งใส: working tree ปัจจุบันมีโค้ดที่ผมเขียนไปก่อนคำสั่งให้วางแผน (Phase 1–4 ฉบับร่าง) และมี hotfix ของ bug 500 ข้างบนแล้ว ยังไม่ commit

## 4. Definition of Done (ทั้งงาน)

D1. ทุกไฟล์ใน Deliverables ของ root `AGENTS.md` มีอยู่จริงและไม่ใช่ placeholder
D2. `bun run check` = 0 error / 0 warning
D3. dev smoke: `/`, `/chat`, `/project`, `/agent`, `/settings`, `/chat/:id`, `/project/:id`, `/agent/:id` = 200
D4. กดใช้งานจริงได้: สร้าง project → ตั้ง root_path → Files อ่านไฟล์ได้ / Terminal รันคำสั่งได้ / Diff เห็น patch
D5. reviewer agent ตรวจ diff แล้วไม่มี blocking finding
D6. ไม่มี hardcoded palette + ไม่มี inline comment ในโค้ด

## 5. Phases

### Phase 1 — Foundation: tokens, DB, shell
Goal: ฐานรากที่ทุก phase อื่นอ้างอิงได้ — token/ธีม, schema ที่รองรับ tree/status/worker, shell ที่ไม่ shift

Files
- `src/routes/layout.css` — semantic tokens (`--color-bg-*`, `--color-text-*`, `--color-accent*`, `--color-status-*`, `--color-diff-*`, `--color-bg-overlay`), `light-dark()`, `data-theme` + `data-accent`
- `src/lib/server/database.ts` — tables + `ensureColumn` migration + index หลัง migration
- `src/lib/ui/theme.svelte.ts` — mode/accent store + persistence
- `src/lib/ui/format.ts` — relative time / bytes
- `src/routes/+layout.svelte` — `h-dvh w-screen overflow-hidden`, keyboard map, theme init
- `src/lib/components/layout/Rails.svelte` — w-11 rail, ปุ่ม toggle ตำแหน่งคงที่

Tasks
1. นิยาม token ครบ + ตรวจว่าไม่มี palette class ตรง ๆ ใน `src`
2. เขียน schema ใหม่ + `ensureColumn` + สร้าง index **หลัง** migration
3. shell + keyboard (Ctrl+K/P/B, Ctrl+Shift+S/O, Esc)
4. theme store + ปุ่มสลับในหน้า settings (hook ไว้ก่อน)

Exit criteria
- `bun run check` 0/0
- `sqlite3`/`bun -e` พิสูจน์ `PRAGMA table_info` มี `root_path, branch, status, parent_chat_id` + ตาราง `tasks`
- dev: `GET /` = 200
- `Select-String` ยืนยันไม่มี `bg-zinc-|bg-neutral-|text-white` ใน `src`

### Phase 2 — Server contracts: remote functions + chat API
Goal: UI ทุก pane/pages มีสัญญาข้อมูลจริงให้เรียก

Files
- `src/lib/remote/project.remote.ts` — CRUD + `getWorkspaceTree`
- `src/lib/remote/agent.remote.ts` — CRUD
- `src/lib/remote/chat.remote.ts` — list/get/create/setStatus/rename/delete + `getTrajectory`
- `src/lib/remote/task.remote.ts` — CRUD งาน/คิว
- `src/lib/remote/workspace.remote.ts` — `listProjectTree` / `readProjectFile` / `searchProjectFiles` / `getProjectDiff` / `getGitStatus` / `runProjectCommand`
- `src/routes/api/chat/+server.ts` — streamText + persist + status `working`→`idle`

Tasks
1. บังคับ sandbox: `safePath` กัน `..`/absolute, บังคับขนาดไฟล์, กันไบนารี
2. ใช้ `form()` ตาม API จริงของ Kit 3 (instance ไม่ใช่ factory) และห้าม `.default()`/`z.coerce`
3. terminal: cwd = project root, timeout 120s, คืน `{stdout,stderr,exitCode,durationMs}`
4. git: `diff` (working/staged/head) + `status --porcelain`
5. chat API: `convertToModelMessages`, `stepCountIs(5)`, `toUIMessageStream` + `createUIMessageStreamResponse`

Exit criteria
- `bun run check` 0/0
- dev: สร้าง project ผ่าน remote command แล้ว `GET /project` เห็นข้อมูล (DB write path พิสูจน์แล้ว)
- dev: `POST /api/chat` ตอบไม่ใช่ 500 โดยไม่มี Ollama (ตรวจ error shape) — หรือ mark ว่า depends on local ollama

### Phase 3 — Plugin workspace
Goal: "Everything is a plugin" + split panes + launcher

Files
- `src/lib/workspace/registry.svelte.ts` — `{id,title,icon,component,shortcut,singleton,showInLauncher}`, tabs/panes/split/maximize/close
- `src/lib/workspace/builtin-plugins.ts` — ลงทะเบียน 7 plugin
- `src/lib/components/workspace/SplitWorkspace.svelte` — multi-tab dock + horizontal/vertical + maximize/close + project selector
- `.../StartPane.svelte`, `FilesPane`, `TerminalPane`, `BrowserPane`, `DiffPane`, `TrajectoryPane`, `TasksPane`
- `.../JumpAnywhere.svelte` — Ctrl+K/Ctrl+P, ค้น project/session/agent/file/plugin, คีย์บอร์ดนำทาง
- `src/routes/+page.svelte` — mount workspace

Exit criteria
- `bun run check` 0/0
- dev: `GET /` = 200 และ SSR มีชื่อ plugin ครบ 7
- ตรวจด้วยตา/สคริปต์: toggle sidebar, split, maximize, close tab ไม่ทำให้ toolbar/pane header ขยับ (วัดตำแหน่งก่อน/หลัง)

### Phase 4 — Sessions, orchestration, CRUD pages
Goal: ใช้งาน end-to-end: tree → session → chat → worker → task

Files
- `src/lib/components/layout/SidebarLeft.svelte` — Projects → branch → sessions, status badge, model tag, relative time, inline `+` spawn worker, quick actions 5 ปุ่ม
- `src/lib/components/layout/SidebarRight.svelte` — Trajectory / Artifacts dock
- `src/routes/chat/+page.svelte` — composer เริ่ม session + project/agent select
- `src/routes/chat/[id]/+page.svelte` — Chat instance per id (`$state`+`$effect.pre`), @ mention, / command, agent switch, drop chips, tool parts
- `src/routes/project/+page.svelte`, `src/routes/project/[id]/+page.svelte`
- `src/routes/agent/+page.svelte`, `src/routes/agent/[id]/+page.svelte`

Exit criteria
- `bun run check` 0/0
- dev: `/chat`, `/project`, `/agent` = 200; `/project/:id`, `/agent/:id` = 200 กับแถวที่มีจริงใน DB
- spawn worker: กด `+` ที่ branch → ได้ chat ใหม่ที่มี `parent_chat_id`/`branch` ถูกต้อง (ตรวจด้วย SQL)

### Phase 5 — Settings, polish, verification
Goal: ปิดงานด้วยหลักฐาน ไม่ใช่ความมั่นใจ

Files
- `src/routes/settings/+page.svelte` — mode/accent + stack info
- `src/routes/layout.css` (audit), `prettier --write`, `apps/web/AGENTS.md` ไม่แตะ

Tasks
1. `bun run format` แล้ว `bun run lint` ต้องผ่าน
2. a11y: ทุก interactive เป็น `button`/`a`/`label`, ไม่มี click บน non-interactive (แก้ warning ถ้าโผล่)
3. CLS audit: toggle sidebar / split / switch tab แล้ววัด `getBoundingClientRect()` ของปุ่ม toggle และ header
4. dev smoke ครบ 8 route + เก็บ status code
5. reviewer agent อ่าน diff ทั้งหมด → แก้ blocking issues
6. knowledge: บันทึก trap ที่เจอ (Kit 3 `form()` เป็น instance, `readdir` typing, CREATE INDEX ก่อน ADD COLUMN)

Exit criteria
- `bun run check` 0/0 · `bun run lint` ผ่าน · `bun run build` ผ่าน
- smoke table 8/8 = 200
- reviewer: no blocking findings

## 6. กติกาเดินงาน

- ทุก phase จบที่: `bun run check` (0/0) + หลักฐาน smoke ของ phase นั้น ในเทิร์นเดียวกัน
- ถ้า phase ใดแตะ schema/contract: อัปเดต plan ก่อนเขียนโค้ด
- เจอ error ที่วนแก้ 2 รอบไม่ผ่าน → หยุด รายงาน error + สิ่งที่ลอง

## 7. ความเสี่ยงที่รู้ตัว

R1. `experimental.remoteFunctions` ยังเป็น API ใหม่ — ใช้ signature จาก `node_modules/@sveltejs/kit/types` เป็นหลัก ไม่เดา
R2. terminal รันคำสั่งอะไรก็ได้ใน project root → เป็น by design แต่ต้องบอกผู้ใช้ และจำกัด timeout/output
R3. หน้า panes ใช้ `.current/.error` ของ RemoteQuery แทน `await` เพื่อไม่ให้ query error ทำให้ SSR 500
R4. DB มีข้อมูลเดิม → migration ต้อง idempotent (`ensureColumn`) และ index ต้องสร้างหลัง migration

---

## 8. Progress log (หลักฐานต่อ Phase)

### Phase 1 — Foundation — DONE
- `bun run check` → 0 errors / 0 warnings
- migration บน DB เดิม: `projects{root_path,branch}`, `chats{status,parent_chat_id,branch}`, `tasks`, index 5 ตัว (ยืนยันด้วย PRAGMA table_info)
- `GET /` → 200 (SSR 52,500 bytes)
- grep `bg-(zinc|neutral|slate|gray|white|black)|text-(white|black)` ใน `src` → 0 hit

### Phase 2 — Server contracts — DONE
พิสูจน์ผ่าน HTTP ที่ `/_app/remote/<id>` (payload = devalue + base64url):
| contract | ผล |
|---|---|
| `listProjectTree` | 200, entries `dir:apps … file:AGENTS.md`, root ถูกต้อง |
| `readProjectFile` | 200, AGENTS.md 6,054 bytes; ไดเรกทอรี → "Path is a directory"; ไฟล์ไม่มี → "File not found" |
| `searchProjectFiles` | 200, hit `apps/web/tsconfig.json` |
| sandbox `..` | error "Path escapes the project root" |
| sandbox absolute | error "Absolute paths are not allowed" |
| `runProjectCommand` | stdout `zlom-ok`, exit 0, 25ms; คำสั่งพัง → exit 1 + stderr |
| `createChat` | 200 + DB row (branch=proof, status=idle) |
| `setChatStatus` | DB → working |
| `getProjectDiff` | 200, patch 80,897 chars |
| `getGitStatus` | branch `main...origin/main`, 27 changed |
| `getWorkspaceTree` | group branch `proof` → 1 chat |
- แก้บั๊กที่เจอ: stream ล้มแล้ว status ค้าง `working` (`toUIMessageStream.onError`), ENOENT → "File not found"

### Phase 3 — Plugin workspace — DONE
- launcher แสดง 7 plugin (Launcher/Files/Terminal/Browser/Diff/Trajectory/Tasks)
- วัด rect จริง: ปุ่ม toggle `{x:6,y:8,w:32,h:32}` เท่ากันก่อน/หลัง toggle sidebar
- split → 2 pane กว้าง 326/325, y=44 เท่ากัน; toolbar y/h ไม่เปลี่ยน
- launcher overlay `position: fixed`, toolbar/main rect ไม่ขยับขณะเปิด, Esc ปิดได้
- 404 favicon → เพิ่ม `static/favicon.svg` + `<link rel="icon">`

### Phase 4 — Sessions/orchestration/CRUD — DONE (เหลือ reviewer)
- สร้าง project ผ่าน form จริง → DB row + navigate `/project/:id`
- สร้าง agent ผ่าน form จริง → DB row (Coordinator)
- spawn session → chat row (project_id, branch=main) + sidebar แสดง project → branch → session
- composer: `@tsconfig` → suggestion `apps/web/tsconfig.json`; `/fil` → `/files`
- Terminal pane: `$ echo zlom-ui` → `zlom-ui` → `exit 0 · 49ms`
- Diff pane: 22 file sections จาก git จริง
- Tasks pane: เพิ่มงานแล้วเห็นในลิสต์
- JumpAnywhere: query `tsconfig` → group FILES
- Browser pane: capture element จาก same-origin frame ได้ (`<a class="flex size-8 …">`)
- Trajectory pane: แสดง chatId `a75a7702` + "No steps recorded"
- Settings: Dark→`data-theme=dark`, Violet→`data-accent=violet`, System/Mono→reset

### Phase 5 — Settings/polish/verification — กำลังปิด
- `bun run format` + `bun run lint` → "All matched files use Prettier code style!"
- `bun run check` → 0/0 · `bun run build` → built + adapter-bun done
- smoke 8 route → `SMOKE 8/8` = 200
- reviewer agent: กำลังตรวจ (ผลจะถูกบันทึกในรอบถัดไป)
