# Architecture

## Runtime shape

Preferred deployment:
- Vue/Vite builds static frontend assets.
- Hono handles `/api/*` routes in a Cloudflare Worker.
- Worker accesses D1 through its environment binding.
- Drizzle provides typed schema/query access.
- Frontend calls same-origin `/api` endpoints.

Use the current Cloudflare Vite plugin / Workers static assets approach recommended by Cloudflare at implementation time. Do not copy an outdated Wrangler configuration without checking the current docs.

## Request flow

Browser (Vue + TipTap)
    -> same-origin `/api/notes...`
    -> Hono route
    -> Zod validation
    -> service/repository function
    -> Drizzle
    -> Cloudflare D1

## Suggested source layout

Adapt to existing repository conventions. Do not force this structure if a clean existing structure already exists.

```text
src/
  app/
    App.vue
    router.ts
  components/
    layout/
      AppHeader.vue
    notes/
      NoteCard.vue
      NoteGrid.vue
      PinnedNotes.vue
      DeleteNoteDialog.vue
    editor/
      NoteEditor.vue
      EditorToolbar.vue
      EditorSaveStatus.vue
    ui/
      AppButton.vue
      AppInput.vue
      AppDialog.vue
      AppDropdown.vue
      AppToast.vue
  composables/
    useNotes.ts
    useAutosave.ts
    useDebouncedValue.ts
  lib/
    api-client.ts
    date.ts
    editor/
      extensions.ts
      extract-plain-text.ts
  pages/
    NotesPage.vue
    NotePage.vue
  types/
    note.ts
  styles/
    main.css

server/
  index.ts
  routes/
    notes.ts
  schemas/
    note.schema.ts
  services/
    notes.service.ts
  db/
    schema.ts
    client.ts
  middleware/
    error-handler.ts

drizzle/
  migrations/

tests/
  unit/
  api/
  e2e/

wrangler.jsonc
drizzle.config.ts
vite.config.ts
```

The final source layout may differ if Cloudflare's current starter template expects another structure.

## Frontend responsibilities

- Render notes overview and editor.
- Keep transient UI state locally.
- Call API client functions.
- Never access D1 directly.
- Never embed secrets.
- Handle optimistic UI carefully; do not show Saved until the API confirms persistence.

## Backend responsibilities

- Validate request data.
- Enforce note ownership once the ownership model is decided.
- Apply CRUD operations.
- Return consistent JSON and status codes.
- Normalize unexpected errors without leaking internal details.

## Database responsibilities

- Store canonical TipTap JSON.
- Store derived plain text for previews and search.
- Store timestamps and pin state.
- Use migrations for every schema change.

## Deployment environments

Use separate local and remote D1 targets. Never run a remote migration or deployment command without confirming the target environment and receiving user approval. Do not create or modify production resources without explicit approval.
