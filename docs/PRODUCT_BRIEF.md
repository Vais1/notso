# Product Brief

## Assessment context

The task is a Sudu AI internship pre-task titled **Simple File Management System**. Despite the title, the required data is text-based notes (title and content), not arbitrary uploaded files.

The assessment requires:
- Vue.js frontend.
- RESTful backend using Node.js/Express or Java Spring Boot in the supplied brief. The agreed project choice is Hono on Cloudflare Workers.
- Persistent database. The brief prefers SQLite/MySQL and allows other listed options. The agreed choice is Cloudflare D1, which is SQLite-compatible.
- Public deployment URL.
- Optional Dockerfile/docker-compose bonus.
- README `Development Process` section describing 2–3 actual examples of AI use.

The user-selected stack is Vue + Hono + D1 + TipTap, with Drizzle ORM added. The application should still meet the assignment's intent and be honestly documented.

## Product positioning

A lightweight, calm note-taking app inspired by the simplicity of Google Keep and the clarity of Notion. Arc UI and PanelUI provide additional component, motion and interaction references. The app must have its own coherent identity and must not imitate a brand pixel-for-pixel.

## Primary user journey

1. Open the app.
2. See a clean notes overview with search and a New Note action.
3. Create a note.
4. Write and format content in the TipTap editor.
5. Changes autosave and the UI confirms the save state.
6. Return to the notes overview and find the note through search or pinned status.
7. Edit or delete a note.

## MVP features

Required:
- Create note with title and rich-text content.
- List all notes.
- Open and read a note.
- Update title and content.
- Delete a note after confirmation.
- Persist data in D1.
- Search notes by title and plain-text content.
- Responsive interface.
- Real rich-text formatting toolbar.
- Visible autosave state.

Small, useful addition:
- Pin/unpin notes.

Pinning is optional for the assessment and must not delay reliable CRUD.

## Explicit exclusions unless approved

- Arbitrary file upload/download.
- User accounts, OAuth, authentication or authorization.
- Shared editing or collaboration.
- AI writing features.
- Attachments, images or file storage.
- Nested folders, workspaces and complex tagging.
- Offline-first sync.
- Realtime updates or WebSockets.
- Complex trash/recovery workflows.
- Analytics dashboards or admin panels.

## Layout direction

- No permanent left sidebar.
- Header with product identity, search and New Note.
- Notes overview with a clear pinned group (if useful) and all-notes grid.
- Selecting a note opens a focused editor view.
- Editor uses a readable content width and a compact formatting toolbar.
- Mobile editor uses the available viewport without cramped split panes.

## Product quality principle

Keep the interface simple, but do not confuse simplicity with missing states. Loading, empty, saving, saved, failed-save, validation, and delete-confirmation states are part of a complete product.
