# Technology Stack

## Approved stack

| Layer | Choice | Notes |
|---|---|---|
| Frontend | Vue 3 | Composition API, `<script setup>` |
| Language | TypeScript | Strict mode |
| Build tooling | Vite | Vue plugin |
| CSS | Tailwind CSS v4 | Vite plugin; CSS variables for design tokens |
| Icons | `@tabler/icons-vue` | Import individual icons; consistent stroke |
| Rich text | TipTap v3 | `@tiptap/vue-3` |
| API | Hono | Runs on Cloudflare Workers |
| Validation | Zod + `@hono/zod-validator` | Validate at API boundary |
| Database | Cloudflare D1 | SQLite-compatible |
| ORM | Drizzle ORM | Use D1 driver and Drizzle Kit migrations |
| Unit/API tests | Vitest | Include Hono route tests |
| Browser tests | Playwright | Test critical user journeys |
| Hosting | Cloudflare Workers | Serve assets and API from one origin where possible |

## Package guidance

Use current compatible stable versions at implementation time. Do not pin versions copied from old tutorials. Check peer dependencies and current official setup guides.

Expected frontend packages (verify exact current names and versions):
- `vue`
- `vue-router` (only if a route-based editor is chosen)
- `@vitejs/plugin-vue`
- `vite`
- `typescript`
- `vue-tsc`
- `tailwindcss`
- `@tailwindcss/vite`
- `@tabler/icons-vue`
- `@tiptap/vue-3`
- `@tiptap/starter-kit`
- `@tiptap/extension-highlight`
- `@tiptap/extension-text-align`
- TipTap text-style/color extension packages only if text colour is retained in the final toolbar.
- `zod`
- `vitest`
- `@playwright/test`

Expected Worker/backend packages:
- `hono`
- `@hono/zod-validator`
- `drizzle-orm`
- `drizzle-kit`
- `wrangler`
- `@cloudflare/workers-types` only if required by the selected tooling/type setup.

Do not blindly install every package in this list. Confirm the final toolbar and framework setup first, then install only what is needed.

## Important TipTap v3 note

The current StarterKit includes common functionality such as bold, italic, strike, underline, link, headings, lists, blockquote, code block and undo/redo. Verify the current StarterKit docs before adding separate packages to avoid duplicate extension names.

Likely add-ons:
- Highlight: `@tiptap/extension-highlight`.
- Text alignment: `@tiptap/extension-text-align`.
- Text colour: use the current TipTap TextStyle/Color extension guidance if colour formatting is actually included.

## State management

Start with Vue refs, computed values and composables. Do not add Pinia unless the app grows enough to justify a central store.

## Why not more infrastructure?

This app does not need Redis, KV, R2, Durable Objects, queues, WebSockets, microservices or a separate Node server for its current requirements. Add infrastructure only when a verified requirement calls for it.

## Package manager

Choose one package manager based on the existing repository. If the repository is new, ask the user or use the package manager already preferred in their environment. Do not mix npm, pnpm, yarn and Bun lockfiles.
