# Instructions for AI coding agents (Codex, Claude, others)

Start with [HANDOVER.md](HANDOVER.md), then follow [CLAUDE.md](CLAUDE.md): it is the rulebook for every agent, not only Claude.

In short:
- `main` is the live static site. Change it on a branch and merge.
- `astro-source/` is out of date compared with `main`. Never build it and deploy it over the live site.
- The repository is public. No secrets, and no personal email in commits.
- Reusable skills and reviewer prompts are in `.claude/skills` and `.claude/agents`. They are plain Markdown, so any agent can read and follow them.
