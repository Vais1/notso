# Project Instructions — Sudu AI Notes Pre-Task

You are working on a full-stack internship assessment for Sudu AI. Build a polished, minimal, reliable note-taking application for text-based notes. Read `docs/PRODUCT_BRIEF.md`, `docs/TECH_STACK.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/EDITOR_SPEC.md`, `docs/DATABASE_AND_API.md`, `docs/QUALITY_AND_TESTING.md`, `docs/ASSESSMENT_SUBMISSION.md`, and `docs/OPEN_DECISIONS.md` before making architectural decisions.

## 1. Product goal

Build a small, production-minded notes app that demonstrates:
- Vue.js frontend proficiency.
- JavaScript/TypeScript fundamentals.
- RESTful CRUD API design.
- Persistent relational storage.
- Thoughtful UI/UX and responsive behavior.
- Testing, deployment and clear documentation.

This is a text-note manager, not a general file-upload product.

## 2. Approved stack

- Frontend: Vue 3, Composition API, `<script setup>`, TypeScript, Vite.
- Styling: Tailwind CSS v4 plus small, intentional CSS where it improves fidelity.
- Icons: `@tabler/icons-vue` only.
- Rich-text editor: TipTap v3 with `@tiptap/vue-3`.
- Backend: Hono on Cloudflare Workers.
- Validation: Zod with `@hono/zod-validator`.
- Database: Cloudflare D1 (SQLite-compatible).
- ORM and migrations: Drizzle ORM + Drizzle Kit, following the current Cloudflare D1 integration guide.
- Tests: Vitest for unit/API tests; Playwright for critical browser flows.
- Deployment: Cloudflare Workers with static assets and Hono API in one deployment where supported by the current Cloudflare Vite/Workers setup.

Do not swap frameworks or introduce a second backend.

## 3. Non-negotiable framework boundary

The application frontend is Vue. `uiarc.dev` Arc UI and PanelUI's web component collection are React-oriented libraries. Use them as visual, interaction, motion and composition references only.

Do not:
- Add React or React DOM.
- Add `.tsx`/`.jsx` UI components.
- Install React-only Arc UI or PanelUI packages into the Vue app.
- Run shadcn component installation commands that generate React components.
- Copy React hooks or JSX into Vue components.

Instead:
- Inspect official reference pages, previews and source where useful.
- Recreate only the relevant patterns as accessible Vue 3 components.
- Keep our own design tokens and component APIs.
- Prefer simple native Vue components over abstraction for abstraction's sake.

## 4. Product and UX guardrails

- No permanent left sidebar. The primary notes experience is a clean, centered workspace.
- Keep the app visually quiet, simple and fast.
- Use a top-level header with app identity, search and a clear New Note action.
- Show pinned notes separately from the main notes collection only if it improves scanning.
- Use a responsive note-card grid; do not make every note look like a dashboard KPI card.
- Selecting a note opens a focused editor view. On small screens, the editor should occupy the full viewport.
- The editor is the primary writing surface, not a modal full of settings.
- Use clear empty, loading, saving, saved, error and delete-confirmation states.
- Use sentence case and concise, human interface copy.
- Do not add a sidebar, folders, workspaces, tags, collaboration, sharing, AI, attachments or file uploads without explicit approval.
- Do not add login/authentication until the data ownership decision in `docs/OPEN_DECISIONS.md` is resolved.

## 5. TipTap requirements

- Build a real TipTap editor, not a contenteditable imitation.
- The toolbar must execute real editor commands and reflect active/disabled states.
- Persist the TipTap JSON document, not only rendered HTML.
- Generate or maintain plain text separately for card previews and search.
- Debounce autosave; show Saving / Saved / Error states.
- Prevent stale saves from overwriting newer edits.
- Handle editor lifecycle correctly and destroy editor instances on unmount.
- Do not install extensions already included in the selected TipTap StarterKit version. Verify current v3 docs before adding extensions.
- Do not build a toolbar control unless its command is implemented and tested.

## 6. Backend and data rules

- All persistent note operations go through the Hono REST API and D1.
- Validate request bodies, query parameters and route parameters.
- Return consistent JSON responses and meaningful HTTP status codes.
- Use Drizzle for schema/query work and tracked migrations.
- Never place D1 credentials, secrets or privileged values in frontend code.
- Keep local D1 development isolated from remote databases.
- Do not apply remote migrations or deploy to production without explicit user approval.
- Do not invent a shared/private data model. Resolve the ownership decision before finalizing the schema or exposing public note data.

## 7. Engineering standards

- TypeScript strict mode; avoid `any`. Use `unknown` and narrow it when needed.
- Use small, cohesive Vue components and composables.
- Keep route handlers thin; isolate validation and database access.
- Avoid unnecessary state-management libraries. Start with Vue composables; add Pinia only if real shared-state complexity justifies it.
- Avoid unnecessary dependencies, microservices, queues, KV, R2, Redis and WebSockets.
- Use semantic HTML, keyboard-accessible controls, visible focus, accessible names and reduced-motion support.
- Never use emoji as UI icons. Use Tabler icons.
- Avoid arbitrary magic numbers; define reusable tokens.
- Do not fake functionality with inert buttons, hardcoded sample data in production paths, or placeholder API responses.
- Do not silently suppress TypeScript, lint, test or build errors.
- Do not delete or weaken tests to make a build pass.

## 8. Working method

For each meaningful task:
1. Inspect the existing repository and current state before editing.
2. Read the relevant docs and current official library documentation. Do not rely on stale remembered APIs.
3. State a short plan and identify any unresolved decision that blocks correctness.
4. Implement the smallest coherent change.
5. Run the relevant tests, type checks, lint and build.
6. Verify the user-facing behavior in a browser for UI work.
7. Report files changed, behavior verified, commands run and remaining issues.

Do not claim a feature works unless you have run a relevant verification.

## 9. Assessment integrity

The assessment explicitly permits AI assistance and requires a `Development Process` section in README.md with 2–3 real examples:
- Prompt used.
- AI output or useful summary of it.
- How the output was modified or verified.
- Why the final decision was made.

Record actual AI use during development. Never fabricate prompts, outputs, tests, screenshots, deployment status or human work.

## 10. First action

Before implementation, inspect the repository and report:
- Existing files and tooling.
- Whether this is an empty repo or an existing app.
- Any conflicting dependencies/configuration.
- The unresolved data-ownership decision.
- A phased implementation plan aligned with `docs/QUALITY_AND_TESTING.md`.

Do not create a new app scaffold until you have checked whether one already exists.
