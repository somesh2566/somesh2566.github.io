# 03: The Claude setup (skills, plugins, MCP servers, agents)

This is the toolkit that built Refract, and how to get it back on any computer or Claude account.

## Already in this repository (loads automatically when Claude Code trusts the folder)
| What | Where | Purpose |
| --- | --- | --- |
| Project rules | `CLAUDE.md` | Read at the start of every session |
| `website-studio` skill | `.claude/skills/website-studio/` | The master playbook for any website work. Phases: classify → brief → art direction → build → performance/accessibility/SEO → QA gate → ship. References: brainstorm (concept cards), stack, design direction (anti-AI-look list incl. 2026 tells, "needs a reason" fonts), modern CSS (what is Baseline now), 3D/WebGL, motion, cinematic (scroll films and walk-in sites), performance, SEO (Google, AI search, local, shops, redesigns), conversion, variety (no repeating past designs; three pictured directions first), QA checklist, a repeat checker script, and a project CLAUDE.md template. The design log it reads (`~/.claude/design-log/`) is private and not included here; a new computer starts an empty one. Last refreshed 26 Dec 2026 |
| `impeccable` skill | `.claude/skills/impeccable/` | Impeccable 4.13.16 (Apache 2.0), skills-only: 24 design commands (`/impeccable critique`, `audit`, `bolder`, `quieter`, `typeset`, `polish`...). Hooks and the native-engine launcher are left out on purpose; see its `README-STUDIO.md` |
| Reviewer agents | `.claude/agents/` | `design-critic` (art direction from screenshots), `perf-auditor` (Lighthouse, bundles, Core Web Vitals), `a11y-auditor` (WCAG 2.2 AA), `conversion-reviewer` (CRO and copy). They are read-only and return prioritised fixes. Run them in parallel at QA time |
| Plugins and marketplaces | `.claude/settings.json` | Claude Code offers to add the marketplaces and install the plugins listed there |
| MCP servers | `.mcp.json` | `shadcn` (`npx -y shadcn@latest mcp`), `vercel` (https://mcp.vercel.com) and `spline` (https://mcp.spline.design/mcp, builds 3D scenes and exports three.js code). Sign in to the HTTP ones with `/mcp` |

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
| motionsites | Motionsites-AI/claude-skill |
| impeccable | pbakaus/impeccable (registered only; the plugin is deliberately **not** installed because it adds hooks on every edit and downloads a native engine. A skills-only copy lives in `.claude/skills/impeccable`) |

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
- playground (one-file HTML explorers with sliders, for tuning type, colour and easing with the owner; added 20 Dec 2026)
- hyperframes (HeyGen: HTML + GSAP to MP4 for launch reels; needs FFmpeg on PATH: `winget install Gyan.FFmpeg`; added 20 Dec 2026)
- liquid-skills: Shopify theme rules. Enable per project for Shopify work only, not needed for Refract
- vercel and stripe: installed but **disabled** on purpose. Enable them per project only when needed: their hooks run on every prompt.

From **ui-ux-pro-max-skill**: ui-ux-pro-max. From **taste-skill**: taste-skill **2.6** (skills `design-taste-frontend` and `taste-copywriting`; update with `claude plugin update taste-skill@taste-skill`).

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

From **motionsites** (added 26 Dec 2026): motionsites-web-builder 3.1 (skills `cinematic-scroll-websites`, `walk-in`, `motionsites-web-builder`). No hooks,
no telemetry. Read `references/cinematic.md` in website-studio before using it. Install it from its own repository: its `examples/` and `media/`
folders may not be republished, so they are not copied here.

## Reviewed and skipped (20 Dec 2026)
superpowers (SessionStart hook in every session, overlaps website-studio), superdesign (cloud account, copies UI to its servers),
21st.dev Magic (React components with a generic look), browser-use (duplicates Playwright and Chrome DevTools), Lovable / Wix / WordPress
(platform lock-in). Google Stitch, Motion AI Kit and Rive MCP: optional, not installed.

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
