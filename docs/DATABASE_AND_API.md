# Database and REST API Contract

## Important decision gate: note ownership

The assignment does not require authentication. However, a publicly deployed app with no ownership model can expose one shared set of notes to every visitor.

Before finalizing schema or enabling public note access, decide one of:
1. Shared assessment demo workspace: all visitors see and edit the same demo notes. This is simplest but is not private.
2. Per-browser anonymous workspace: each browser receives a stable opaque owner token (prefer secure HttpOnly cookie) and queries are scoped to that owner. This is more private but adds session/ownership logic.
3. Authenticated accounts: out of MVP scope unless explicitly approved.

Do not silently choose shared public data. Ask the user to confirm. Do not implement authentication just because the app is deployed publicly.

## Proposed `notes` table

Final schema depends on the ownership decision.

| Column | Type | Rules |
|---|---|---|
| id | TEXT | Primary key; UUID generated server-side |
| owner_id | TEXT | Required only for a per-user ownership model |
| title | TEXT | Not null; trim whitespace; sensible max length |
| content_json | TEXT | Not null; valid TipTap JSON serialized as text |
| content_text | TEXT | Not null; derived plain text for previews/search |
| is_pinned | INTEGER | Not null; default 0; constrain to 0/1 |
| created_at | INTEGER | Not null; Unix epoch milliseconds |
| updated_at | INTEGER | Not null; Unix epoch milliseconds |

Use indexes appropriate to the final query pattern, including owner scope if ownership is enabled. Use a deterministic sort such as pinned first, then updated_at descending.

Do not add archive/trash/folder/tag columns unless those features are approved.

## Search

MVP search can use parameterized `LIKE` queries over title and content_text. Escape wildcard characters correctly if treating user input literally. Do not concatenate raw user input into SQL.

Do not introduce FTS5 until ordinary search is demonstrably insufficient.

## REST endpoints

Base path: `/api`.

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | `/api/notes` | List notes; optional `q` search query | 200 |
| GET | `/api/notes/:id` | Get one note | 200 |
| POST | `/api/notes` | Create note | 201 |
| PATCH | `/api/notes/:id` | Update title/content/pin state | 200 |
| DELETE | `/api/notes/:id` | Delete after client confirmation | 204 |

Recommended response shape for JSON endpoints:

```json
{
  "data": {
    "id": "uuid",
    "title": "Example",
    "content": {
      "type": "doc",
      "content": [{ "type": "paragraph" }]
    },
    "contentText": "",
    "isPinned": false,
    "createdAt": 1790000000000,
    "updatedAt": 1790000000000
  }
}
```

Recommended error shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The note title is too long.",
    "fields": {
      "title": "Maximum length exceeded."
    }
  }
}
```

## Status codes

- 200: successful read/update.
- 201: created.
- 204: successfully deleted.
- 400: malformed request.
- 404: note not found or not owned by the current visitor.
- 422: validation error if chosen consistently.
- 429: rate limited, if a rate limit is configured.
- 500: unexpected server error with generic client message.

Choose 400 or 422 for validation and use it consistently.

## Validation

- Validate JSON body with Zod.
- Trim title.
- Set a sensible maximum title length (for example 120 characters).
- Enforce a reasonable maximum content payload size.
- Validate `content` as a TipTap document shape; do not accept arbitrary unbounded JSON.
- Validate boolean pin state.
- Validate search query length.
- Never trust `contentText` sent by the browser as authoritative if it can be derived server-side; either derive it in a shared safe utility or verify it.

## Data integrity and safety

- Use parameterized Drizzle queries.
- Scope every query by owner when ownership is enabled.
- Never expose raw D1 errors to the browser.
- Keep D1 bindings server-side.
- Do not store secrets in frontend environment variables.
- Use same-origin requests where possible; avoid broad CORS.
- Add basic request-size limits and sensible input bounds.
- Do not run remote D1 migrations without user approval.
