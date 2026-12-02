# Claude Code Setup

## 1. Install/use Claude Code

Install Claude Code using the current official guide:
https://code.claude.com/docs/en/overview

Open a terminal at the root of the application repository and run:

```bash
claude
```

Claude Code reads the repository's `CLAUDE.md` as project instructions. Keep the file in the repository root.

## 2. First message to Claude

Paste this as the first task:

```text
Read CLAUDE.md and every document in docs/ before changing files. Inspect the repository and report its current state. Do not scaffold over an existing project. Identify the unresolved data ownership decision in docs/OPEN_DECISIONS.md and ask me to decide it before implementing the D1 ownership schema. Then provide a concise, phased implementation plan. Do not deploy or modify remote Cloudflare resources.
```

## 3. Optional Arc UI MCP server

Arc provides a remote, read-only MCP server for AI coding tools:
https://uiarc.dev/api/mcp

From the project terminal, run:

```bash
claude mcp add --transport http arc https://uiarc.dev/api/mcp
```

Then run `/mcp` in Claude Code and complete any sign-in/approval prompt. A free Arc account may be required by the current Arc setup.

Use Arc MCP to inspect relevant component references, documentation and interaction patterns. Do not use it as permission to add React components to this Vue project.

PanelUI is documented at https://panelui.dev/docs/web. It is a reference library; no PanelUI MCP server is assumed in this kit.

## 4. Verify setup

Inside Claude Code:
- Run `/mcp` and confirm Arc is connected if you chose to add it.
- Ask Claude to summarize the project rules from `CLAUDE.md`.
- Ask Claude to identify the framework compatibility restriction for Arc UI and PanelUI.
- Confirm Claude has not installed dependencies or modified remote resources before the implementation plan is approved.

## 5. Permissions and safety

This kit does not pre-approve shell commands, deployments, database changes or destructive actions. Review Claude Code permission prompts. Keep `.env` files and credentials out of commits and out of AI-generated documentation.
