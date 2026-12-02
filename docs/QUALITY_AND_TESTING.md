# Quality, Testing and Acceptance Criteria

## Definition of done

A feature is not done because the code compiles. It is done when behavior is implemented, verified and documented.

## Functional acceptance

### Create
- User can create a note from the New Note action.
- New note has a usable default title or focused title field.
- New note persists to D1.
- Empty title/content behavior is deliberate and consistent.

### Read
- Notes list loads from the API, not a hardcoded production array.
- User can open a note.
- Note title and rich-text content render correctly after reload.
- Empty state appears when no notes exist.

### Update
- Title edits persist.
- Rich-text formatting persists as TipTap JSON.
- Search preview text stays in sync with content.
- Autosave state is truthful.
- Failed saves are recoverable.
- Fast successive edits cannot be overwritten by stale requests.

### Delete
- Delete action asks for confirmation.
- Cancel leaves the note unchanged.
- Confirm deletes the correct note.
- UI updates after successful API response.
- API returns a clear not-found result for missing notes.

### Search and pin
- Search filters by title and content.
- Clearing search restores the list.
- Pin/unpin persists.
- Pinned sorting is stable and predictable.

## UI acceptance

- No permanent sidebar.
- Responsive layout at mobile, tablet and desktop widths.
- Keyboard focus is visible.
- Buttons and menus have hover, focus, active, disabled and loading states.
- Dialogs are keyboard accessible.
- Empty, loading, error, saving and saved states exist.
- Tabler icons are consistent.
- No horizontal overflow at common viewport widths.
- Dark mode only if it can be completed and tested properly; do not add an incomplete theme toggle.
- Reduced-motion preference is respected.

## Test plan

### Unit tests (Vitest)
- Note schema validation.
- TipTap JSON to plain-text extraction.
- Date formatting.
- Search query normalization/escaping.
- Autosave sequencing/debounce behavior.

### API tests
- List notes.
- Get existing note.
- Get missing note.
- Create valid note.
- Reject invalid title/content.
- Update title/content/pin state.
- Delete existing note.
- Delete missing note.
- Search notes.
- Ownership isolation if per-browser/account ownership is selected.

### Browser tests (Playwright)
1. Open app and see empty state or seeded demo state.
2. Create a note.
3. Type rich text and use toolbar formatting.
4. Wait for Saved status.
5. Reload and verify content persists.
6. Search for the note.
7. Pin/unpin the note.
8. Edit title and content.
9. Delete note and confirm.
10. Verify the note is absent from the list/search.

## Required checks before completion

Run the actual scripts configured in the repository:
- Type check (`vue-tsc` or project equivalent).
- Lint.
- Unit/API tests.
- Production build.
- Playwright critical-flow tests.

Do not invent script names. Inspect `package.json`.

## Visual verification

For UI work, run the app and inspect it in a browser at:
- Desktop: approximately 1440 × 900.
- Tablet: approximately 768 × 1024.
- Mobile: approximately 390 × 844.

Check the actual interface, not only the source code. Fix overflow, clipping, focus, spacing, editor toolbar behavior and modal layering.
