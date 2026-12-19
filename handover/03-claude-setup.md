# 03: The Claude setup (skills, plugins, MCP servers, agents)

This is the toolkit that built Refract, and how to get it back on any computer or Claude account.

## Already in this repository (loads automatically when Claude Code trusts the folder)
| What | Where | Purpose |
| --- | --- | --- |
| Project rules | `CLAUDE.md` | Read at the start of every session |
| `website-studio` skill | `.claude/skills/website-studio/` | The master playbook for any website work. Phases: classify → brief → art direction → build → performance/accessibility/SEO → QA gate → ship. References: stack, design direction (with the anti-AI-look list), 3D/WebGL, motion, performance, conversion, QA checklist, and a project CLAUDE.md template |
| Reviewer agents | `.claude/agents/` | `design-critic` (art direction from screenshots), `perf-auditor` (Lighthouse, bundles, Core Web Vitals), `a11y-auditor` (WCAG 2.2 AA), `conversion-reviewer` (CRO and copy). They are read-only and return prioritised fixes. Run them in parallel at QA time |
| Plugins and marketplaces | `.claude/settings.json` | Claude Code offers to add the marketplaces and install the plugins listed there |
| MCP servers | `.mcp.json` | `shadcn` (`npx -y shadcn@latest mcp`) and `vercel` (https://mcp.vercel.com, sign in with `/mcp`) |

To have the skill, the agents and the routing rule in **every** project on a machine, run `handover/setup/install-claude-kit.ps1` (Windows) or `install-claude-kit.sh` (Mac/Linux). They copy the files into `~/.claude/` and add this rule to `~/.claude/CLAUDE.md`:

> For ANY request to build, design, redesign, prototype, improve, audit or speed up a website, landing page, web page or web section (in any project or folder), first load the `website-studio` skill and follow its phases. A project-specific brand skill or brand guide always overrides the generic design defaults.

## Plugin marketplaces
| Name | GitHub repo |
| --- | --- |
| claude-plugins-official | anthropics/claude-plugins-official |
| anthropic-agent-skills | anthropics/skills |
| ui-ux-pro-max-skill | nextlevelbuilder/ui-ux-pro-max-skill |
| taste-skill | Leonxlnx/taste-skill |
| claude-code-workflows | wshobson/agents |
| impeccable | pbakaus/impeccable (registered only; the plugin is deliberately **not** installed) |

## Plugins (enabled unless marked)
From **claude-plugins-official**:
- frontend-design
- playwright
- chrome-devtools-mcp
- context7
- figma
- netlify-skills
- sanity
- supabase
- shopify-ai-toolkit
- modern-web-guidance
- typescript-lsp
- cloudflare
- vercel and stripe: installed but **disabled** on purpose. Enable them per project only when needed: their hooks run on every prompt.

From **ui-ux-pro-max-skill**: ui-ux-pro-max. From **taste-skill**: taste-skill.

From **claude-code-workflows**:
- ui-design
- brand-landingpage
- accessibility-compliance
- seo-technical-optimization
- seo-content-creation
- application-performance
- javascript-typescript

Install by hand if the prompt doesn't appear, either inside Claude Code or with the `claude` CLI:
```
/plugin marketplace add anthropics/claude-plugins-official
/plugin install frontend-design@claude-plugins-official
```
(Repeat for each marketplace and plugin above. `install-claude-kit` prints the complete list of commands.)

Setting kept on purpose: `env.OPT_OUT_INSTRUMENTATION = "true"` stops the Shopify toolkit from sending prompts to shopify.dev.

## Loose skills (copied into `~/.claude/skills` on the original PC)
- `website-studio`: included here.
- `canvas-design`, `theme-factory`, `web-artifacts-builder`, `webapp-testing`: Anthropic's public skills. Get them from github.com/anthropics/skills (or the `anthropic-agent-skills` marketplace).
- A brand-style skill for a different business: not part of Refract, so not included.

## Tools on the original PC (Windows 11)
- Node 22.24, pnpm 12, Python 3, Git Bash. GitHub CLI is at `C:\Program Files\GitHub CLI\gh.exe` (not on the Bash PATH: `export PATH="/c/Program Files/GitHub CLI:$PATH"`).
- The Lighthouse CLI is installed globally. Playwright Chromium is installed through the project.
- Blender 5.2.2 and ffmpeg were used by the Astra 6.3 production tools (`production/README.md`).
- Claude desktop app (Code tab): built-in browser pane, preview servers from `.claude/launch.json`, artifacts. Account connectors (Canva, Shopify, WeTransfer, Claude Docs) are tied to the Claude account. Refract doesn't need them.

## Reviewer workflow that produced the 17 Dec quality bar
1. Build and run `pnpm preview`.
2. Run the four reviewer agents in parallel against the running pages.
3. Apply the must-fix items. Re-screenshot at 390 and 1440 px.
4. Run Lighthouse on mobile (`lh-all.sh`). The result was 100/100/100/100 on home, Lab and credits.
5. Report what was verified and what was not.
