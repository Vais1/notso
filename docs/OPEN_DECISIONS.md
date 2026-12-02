# Open Decisions — Do Not Silently Guess

## 1. Who owns notes? (Blocks final database/API ownership design)

The public assessment app must not accidentally expose one visitor's private notes to another.

Choose one:
- Shared demo workspace (all visitors see the same notes; simplest, not private).
- Per-browser anonymous workspace (opaque visitor identity, notes scoped by owner; no full signup).
- Authenticated accounts (larger scope, not required by assignment).

Recommendation for a public assessment demo: per-browser anonymous workspace if privacy is important; shared demo workspace only if intentionally presenting a common demo. Ask the user before implementation.

## 2. Editor view behavior

Recommended default:
- Notes overview is the main page.
- Selecting a note opens a focused editor route/view.
- Mobile editor occupies the full viewport.
- No permanent sidebar.

If an existing repository or design prototype establishes a different pattern, follow the approved source.

## 3. Optional formatting controls

The toolbar should remain useful but compact. Decide whether text color is essential. Bold, italic, underline, strike, headings, lists, checklist, quote, code, link, highlight, alignment, undo and redo are the proposed scope. Do not add font-size controls, tables, images, embeds or complex slash menus without approval.

## 4. Theme

Light theme is the required baseline. Add dark mode only if it can be implemented and visually tested properly without delaying CRUD/editor quality.
