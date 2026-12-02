# Official Documentation and Design References

Use these official pages as the starting point. Check the current docs and version notes at implementation time; do not rely on old blog posts or copied snippets.

## Product and design references

- Arc UI home: https://uiarc.dev/
- Arc UI docs: https://uiarc.dev/docs
- Arc UI AI/MCP docs: https://uiarc.dev/docs/ai
- Arc UI installation guide: https://uiarc.dev/docs/installation
- Arc UI MCP endpoint: https://uiarc.dev/api/mcp
- PanelUI web docs: https://panelui.dev/docs/web
- PanelUI web components: https://panelui.dev/docs/web/components
- PanelUI web installation: https://panelui.dev/docs/web/installation

Important: Arc UI and PanelUI web are React-oriented. Treat as design references only in this Vue app.

## Vue and Vite

- Vue documentation: https://vuejs.org/guide/introduction.html
- Vue TypeScript with Composition API: https://vuejs.org/guide/typescript/composition-api.html
- Vite guide: https://vite.dev/guide/
- Tailwind CSS v4 with Vite: https://tailwindcss.com/docs/installation/using-vite

## Icons

- Tabler Icons for Vue package README: https://github.com/tabler/tabler-icons/tree/main/packages/icons-vue
- Tabler icon catalogue: https://tabler.io/icons

Use `@tabler/icons-vue`. Import only icons actually used.

## TipTap

- TipTap Vue 3 integration: https://tiptap.dev/docs/editor/getting-started/install/vue3
- TipTap StarterKit: https://tiptap.dev/docs/editor/extensions/functionality/starterkit
- TipTap Highlight: https://tiptap.dev/docs/editor/extensions/marks/highlight
- TipTap TextAlign: https://tiptap.dev/docs/editor/extensions/functionality/textalign
- TipTap text styling: https://tiptap.dev/docs/editor/extensions/text-styling
- TipTap JSON persistence: https://tiptap.dev/docs/editor/core-concepts/persistence
- TipTap v3 upgrade notes: https://tiptap.dev/docs/guides/upgrade-tiptap-v2

## Hono and validation

- Hono docs: https://hono.dev/docs/
- Hono on Cloudflare Workers: https://hono.dev/docs/getting-started/cloudflare-workers
- Hono validation: https://hono.dev/docs/guides/validation
- Hono Zod Validator: https://github.com/honojs/middleware/tree/main/packages/zod-validator

## Cloudflare Workers and D1

- Workers docs: https://developers.cloudflare.com/workers/
- Workers static assets: https://developers.cloudflare.com/workers/static-assets/
- Workers SPA routing: https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/
- D1 getting started: https://developers.cloudflare.com/d1/get-started/
- D1 local development: https://developers.cloudflare.com/d1/best-practices/local-development/
- D1 migrations: https://developers.cloudflare.com/d1/reference/migrations/
- D1 best practices: https://developers.cloudflare.com/d1/best-practices/

## Drizzle

- Drizzle ORM docs: https://orm.drizzle.team/docs/overview
- Drizzle + Cloudflare D1: https://orm.drizzle.team/docs/sqlite/connect-cloudflare-d1
- Drizzle Kit migrations: https://orm.drizzle.team/docs/kit-overview

## Testing

- Vitest guide: https://vitest.dev/guide/
- Playwright introduction: https://playwright.dev/docs/intro

## Claude Code

- Claude Code overview: https://code.claude.com/docs/en/overview
- Claude Code how it works: https://code.claude.com/docs/en/how-claude-code-works
- Claude Code settings: https://code.claude.com/docs/en/settings
- Claude Code MCP: https://code.claude.com/docs/en/mcp

## Research notes captured for this handoff

- Arc UI docs describe it as a React component/block library with TSX/CSS Modules and an MCP server for AI agents.
- PanelUI web docs describe a React collection built on shadcn and Tailwind CSS 4.
- TipTap v3 StarterKit includes Link and Underline as well as common editor functionality; avoid duplicate extensions.
- Cloudflare D1 supports local development and migrations through Wrangler.
- Drizzle officially documents a Cloudflare D1 integration.
