---
description: Perform a critical code and functionality review of the notes application.
---

Review the current changes against `CLAUDE.md`, `docs/PRODUCT_BRIEF.md`, `docs/TECH_STACK.md`, `docs/DESIGN_SYSTEM.md`, `docs/EDITOR_SPEC.md`, `docs/DATABASE_AND_API.md` and `docs/QUALITY_AND_TESTING.md`.

Be critical. Do not assume code is correct because it compiles.

Check:
- Vue-only frontend; no accidental React/TSX/shadcn React dependencies.
- API validation, status codes, error handling and database query safety.
- D1 ownership isolation if applicable.
- TipTap JSON persistence, toolbar command wiring and autosave race conditions.
- Accessibility, responsive layout and design consistency.
- Tests and missing coverage.
- Unnecessary dependencies and scope creep.

Report findings by severity with file paths and concrete fixes. Do not modify files unless explicitly asked.
