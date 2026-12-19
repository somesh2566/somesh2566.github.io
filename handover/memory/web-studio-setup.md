---
name: web-studio-setup
description: Global website-building toolkit (Dec 2026): website-studio skill, plugins, MCPs, reviewer agents, and deliberate exclusions
metadata:
  type: project
---

The owner's Claude setup for websites is:
- the master skill `website-studio`, which routes every website request
- four reviewer agents: design-critic, perf-auditor, a11y-auditor and conversion-reviewer
- a routing rule in `~/.claude/CLAUDE.md`
- plugins from claude-plugins-official, ui-ux-pro-max, taste-skill and wshobson/agents
- the shadcn and Vercel MCP servers

The full list and install commands are in handover/03-claude-setup.md. `handover/setup/install-claude-kit.*` reinstalls it.

Deliberate exclusions. **Why:** they add global hooks or telemetry to every prompt, or run a downloaded binary on every edit. **How to apply:** don't re-enable them silently; ask the owner.
- The Impeccable plugin is not installed; only its marketplace is registered.
- The stripe and vercel plugins are installed but disabled. Enable them per project.
- `OPT_OUT_INSTRUMENTATION=true` is set in settings `env` so the Shopify toolkit doesn't send prompts to shopify.dev.
