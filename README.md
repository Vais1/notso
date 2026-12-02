# notso

A calm, private notes app. Write in a real rich-text editor, label notes with icons and colours, and switch between six layouts. No sign-up: each browser gets its own private workspace.

**Live:** https://notso.awasmaan.workers.dev

<p align="center"><img src="screenshots/split-light.png" alt="Split layout in the light theme: the notes list beside an open checklist note" width="900"></p>

<table>
  <tr>
    <td><img src="screenshots/split-dark.png" alt="Split layout in the dark theme" width="440"></td>
    <td><img src="screenshots/bento.png" alt="Bento layout with colour-coded notes" width="440"></td>
  </tr>
</table>

<p align="center"><img src="screenshots/mobile.png" alt="Phone layout" width="260"></p>

A one-minute walkthrough is in [demo/notso-demo.mp4](demo/notso-demo.mp4).

## Features

- **Six layouts, one switch.** Split (list left, writing right), Cards, Bento, Board, Table and List. Notes morph from one layout into the next.
- **Capture in place.** "Take a note…" expands into the editor on the same card, and nothing is created until you type. Press `N` to start, `Esc` to save and close.
- **TipTap editor.** Headings, lists, checklists, quotes, code, links, highlight, colour, alignment, undo and redo. A toolbar appears on selected text, and `/` opens a block menu.
- **Open a note** as a sheet or beside the list, go full screen, or slide the list away.
- **Search** matches every word in any order, highlights hits, shows how many notes matched, and `Enter` opens the top result. `/` or `Ctrl K` focuses it.
- **Icons, colours, pins, sorting, duplicate**, light/dark/system themes, and keyboard shortcuts (`?`).
- **Reliable saving.** Debounced autosave, retry on failure, and protection against stale writes (see below).

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | Vue 3 (Composition API), TypeScript, Vite, Tailwind CSS v4, shadcn-vue on Reka UI, Tabler icons |
| Editor | TipTap v3 (JSON documents) |
| Backend | Hono on Cloudflare Workers, Zod validation |
| Database | Cloudflare D1 (SQLite), Drizzle ORM and Drizzle Kit migrations |
| Testing | Vitest (Workers runtime), Playwright, axe-core |
| Delivery | Wrangler, GitHub Actions |

## Project structure

```
.
├── src/                      Vue app
│   ├── app/                  root component, router
│   ├── pages/                NotesPage, NotFoundPage
│   ├── components/
│   │   ├── editor/           TipTap surface, toolbars, slash menu, save status
│   │   ├── notes/            composer, cards, rows, sheet, panel, dialogs
│   │   ├── views/            split, cards, bento, board, table, list
│   │   ├── layout/           app header
│   │   └── ui/               shared primitives (shadcn-vue)
│   ├── composables/          note session, notes list, layout, theme, toasts
│   ├── lib/                  autosave, API client, editor config, icons
│   └── styles/               design tokens and global CSS
├── server/                   Hono API
│   ├── routes/               HTTP handlers
│   ├── services/             note queries (the only code that touches D1)
│   ├── schemas/              Zod request schemas
│   ├── middleware/           workspace cookie, same-origin check
│   └── db/                   Drizzle schema
├── shared/                   types and the document allowlist used by client and server
├── drizzle/migrations/       SQL migrations
├── public/                   static assets, security headers
├── tests/                    api/, unit/, e2e/
├── demo/                     walkthrough video and the scripts that record it
├── screenshots/              images used in this README
├── .github/workflows/        CI and deploy
└── wrangler.jsonc            Worker and D1 configuration
```

## Run it

```bash
npm install
npm run dev          # applies local D1 migrations, then starts the app and API on one origin
npm run check        # typecheck, lint, unit and API tests, production build
npm run test:e2e     # browser tests (starts a dev server)
```

Against a deployment: `E2E_BASE_URL=https://… npm run test:e2e`. That also enables the security checks, which need a production build.

## Deploy

```bash
npx wrangler d1 create notso     # once; put the id in wrangler.jsonc
npm run db:migrate:remote        # apply migrations to D1
npm run deploy                   # build and deploy the Worker
```

`.github/workflows/ci.yml` runs every check on each push. `deploy.yml` migrates D1 and deploys on demand, or on push to `main` when the repository variable `DEPLOY_ON_PUSH` is `true`; it needs the secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Alternatively connect the repository under the Worker's Settings, Builds in the Cloudflare dashboard.

## How it works

- **Privacy.** A random token in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie (`__Host-` prefixed over HTTPS) identifies the browser's workspace. The database stores only its SHA-256, and every query is scoped to it.
- **Stale writes.** The client keeps one save in flight per note. Each save carries the note's `version`, and the server updates only if it still matches, otherwise it returns 409 with the current note. Edits made in another tab are never overwritten.
- **Validation.** Zod checks every request. TipTap JSON is checked against an allowlist of nodes, marks and attributes, and the plain text used for search is derived on the server.
- **Hardening.** Strict CSP and security headers (`public/_headers`), same-origin writes only, size and note-count limits, no secrets in the repo. `npm audit --omit=dev` is clean.

## Tests

Unit and API tests run in the real Workers runtime against D1. The browser suite covers every layout, capture, search, editing, privacy, failed saves, cross-tab conflicts, scrolling on desktop and phone, the CSP, and an axe accessibility audit of every layout in both themes.
