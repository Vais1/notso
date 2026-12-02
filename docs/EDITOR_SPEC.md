# TipTap Editor Specification

## Objective

Build a genuinely functional rich-text editor using TipTap v3 and its Vue 3 integration. The toolbar must not be decorative.

## Editor data model

- Canonical content: TipTap JSON document.
- Derived content: plain text extracted from the document for previews and search.
- Title: separate plain-text field.
- Never use HTML as the only canonical persisted representation.
- Sanitize/validate any HTML if HTML import/export is ever introduced. HTML import/export is not part of MVP.

## Core toolbar

Only include controls whose commands are implemented and tested.

Recommended controls:
- Block style dropdown: Paragraph, Heading 1, Heading 2, Heading 3.
- Bold, Italic, Underline, Strikethrough.
- Text color only if the UX remains simple.
- Highlight with a small restrained palette.
- Bullet list, ordered list, checklist.
- Blockquote.
- Inline code and code block.
- Link add/edit/remove.
- Text alignment: left, center, right (justify optional).
- Undo and redo.

Keep toolbar compact and group related controls with separators. Avoid a giant ribbon that dominates the writing area.

## TipTap extensions

Start with current TipTap v3 StarterKit. Check its current included extensions before adding more packages. In v3, StarterKit includes many common marks/nodes including Link and Underline, plus undo/redo.

Likely additional extensions:
- `@tiptap/extension-highlight`
- `@tiptap/extension-text-align`
- TaskList and TaskItem if not covered by the selected installed package/version.
- Current TipTap TextStyle/Color extension package(s) only if text colour is retained.

Do not register duplicate extension names. Verify the current official documentation before implementation.

## Toolbar behavior

- Buttons invoke TipTap commands, not local fake state.
- Active controls reflect `editor.isActive(...)`.
- Disabled controls reflect `editor.can().chain()...`.
- Preserve text selection when interacting with dropdowns and color pickers.
- Use accessible button labels and tooltips.
- Support common keyboard shortcuts.
- Provide a clear way to remove formatting.
- Toolbar should remain usable at smaller widths; overflow into a compact menu rather than wrap chaotically.

## Autosave behavior

Recommended behavior:
1. On editor update, mark the note as unsaved.
2. Debounce save for approximately 600–800 ms after the last change.
3. Send title, JSON document and derived plain text to the API.
4. Show `Saving…` while request is pending.
5. Show `Saved` only after the server confirms success.
6. On failure, show an error state and retain the latest local editor content.
7. Provide retry behavior.
8. Prevent out-of-order responses from replacing newer content.

Implementation notes:
- Track a monotonically increasing local edit revision or request sequence.
- Abort superseded requests where practical, but do not assume aborting a request means the server did not process it.
- Avoid infinite save loops when loading server content into the editor.
- Do not create a new note on every keystroke.
- Create the note once, then PATCH subsequent edits.

## Editor lifecycle

- Create the editor once per note view.
- Load persisted JSON when the note opens.
- Avoid reinitializing the editor on every reactive update.
- Destroy the editor on unmount.
- Handle switching between notes without leaking state or writing content to the wrong note.

## Acceptance checks

- Formatting commands visibly work.
- Toolbar active state follows cursor/selection.
- Undo/redo work.
- Lists and checklists persist after reload.
- Links persist and are safe to open.
- Highlight and alignment persist.
- Autosave persists title and content.
- Failed save is visible and recoverable.
- Switching notes does not cross-contaminate content.
