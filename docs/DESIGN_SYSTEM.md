# Design System — Arc UI + PanelUI References

## Reference intent

The user selected:
- Arc UI: https://uiarc.dev/
- PanelUI: https://panelui.dev/

Use these as references for interaction quality, component composition, surface treatment, motion, spacing, feedback and visual hierarchy.

## Critical framework compatibility

Arc UI is a React component/block library. Its source is TSX and CSS Modules, and its CLI workflow is designed around shadcn-style React projects.

PanelUI's **web** collection is a React component collection built on shadcn and Tailwind CSS 4. PanelUI also has a separate React Native / Expo collection; that is not the web target.

This project is Vue 3. Therefore:
- Do not install Arc React components.
- Do not install PanelUI web React components.
- Do not add React, React DOM, JSX or TSX.
- Do not use shadcn CLI to generate React components in this project.
- Do not paste React source and attempt to wrap it in Vue.
- Study the reference behavior and recreate the necessary patterns as Vue SFCs.

PanelUI may contain animated/data-heavy components that are irrelevant to this app. Do not add them merely because they exist.

## Visual direction

Product character:
- Minimal, calm, warm, precise and friendly.
- Inspired by the simplicity of Google Keep and the information clarity of Notion, without copying either product.
- Arc UI informs refined interaction details, polished primitives and motion.
- PanelUI informs considered surfaces and small moments of interaction, not dashboard density.

Layout:
- No permanent left sidebar.
- Header: product name/mark, search, New Note action.
- Main area: optional pinned section and responsive notes grid.
- Editor: focused writing surface with title, compact toolbar, content and save status.
- Desktop can use a centered content canvas; mobile uses a full-screen editor.
- Do not add a permanent right inspector panel.

Surfaces:
- Prefer a small number of surface levels.
- Use subtle borders and restrained shadows.
- Avoid excessive glassmorphism, gradients, neumorphism and glowing borders.
- Use a consistent radius scale; avoid rounding every element excessively.
- Note-card tints should be restrained and optional; readability is more important than decoration.

Typography:
- Establish a compact type scale.
- Clear distinction between page title, note title, editor heading, body and metadata.
- Avoid oversized dashboard typography.
- Use sentence case.
- Avoid AI-sounding marketing copy and vague headings.

Color:
- Define semantic CSS variables for background, foreground, surface, muted, border, primary, accent, destructive, focus and editor selection.
- Provide light and dark themes.
- Check contrast in both themes.
- Do not hardcode color values repeatedly in components.

Motion:
- Short, purposeful transitions for menus, dialogs, card hover and editor transitions.
- Respect `prefers-reduced-motion`.
- Do not animate every card or every content change.
- Motion must never delay core interactions.

Icons:
- Use `@tabler/icons-vue` only.
- Prefer outline icons with consistent size/stroke.
- Icons must have labels or accessible names when the action is not obvious.
- Do not use emoji as interface icons.
- Do not mix icon families.

Interaction:
- All visible controls must work.
- Menus must support keyboard navigation and escape-to-close.
- Dialogs must trap focus appropriately and restore focus on close.
- Use clear hover, focus-visible, pressed, disabled and loading states.
- Do not rely on color alone to communicate state.

## Components to implement natively in Vue

Build only the components needed by the actual user flows:
- Button
- IconButton
- TextInput / SearchInput
- DropdownMenu
- Dialog / ConfirmDialog
- Toast or inline feedback
- NoteCard
- EditorToolbar
- SaveStatus
- EmptyState

Do not create a large generic component library before the product flows exist.

## Design review questions

Before declaring UI complete, check:
1. Is the most important action obvious?
2. Is there unnecessary navigation or chrome?
3. Can a user create and edit a note without instructions?
4. Does the editor feel like a writing surface?
5. Are spacing, typography, icon weight and radii consistent?
6. Are empty, loading, error and success states designed?
7. Does the interface work at narrow widths and with keyboard only?
