# Refract studio showcase: handover

Read this first. It holds everything needed to carry on the Refract website from any computer, with any Claude account (or another AI coding tool) connected to this repository.

Written 19 December 2026. Tools and playbook refreshed 26 December 2026.

> **The live site has moved on since this was written.** Commit b722148 on `main` (21 Dec) refreshed the home page, all ten project sites, the Lab and the packages. For what the site is now, read `README.md` on `main`. Everything here about how to work, the tools and the rules still applies.

## In one minute

- **What it is.** Refract is a web studio's portfolio site. It proves range with ten fictional client brands, each a full demo site, plus an interaction Lab.
- **Where it's live.** https://somesh2566.github.io (GitHub Pages, served from the `main` branch of `somesh2566/somesh2566.github.io`; the repository is **public**).
- **Two layers of work.**
  1. **Astro build (15 to 17 Dec, Claude).** Written in Astro source and published as built files. The source was never in git until now. It is in [`astro-source/`](astro-source/) on this branch.
  2. **Astra 6.3 pass (18 Dec).** Made directly on the built files on `main`: the new prism, Work section, ten logos, The Alder 3D lounge, the enquiry form, Lab filters and more. It was done in a Codex workspace on another computer. Details are in [handover/01-project-state.md](handover/01-project-state.md).
- **The one rule that matters right now.** The live site (`main`) is the source of truth. The Astro source does **not** contain the Astra 6.3 work. Building and deploying from `astro-source/` would wipe that work. `astro-source/scripts/deploy.sh` now refuses to run for this reason.

## Branches in this repository

| Branch | What it holds | Served publicly? |
| --- | --- | --- |
| `main` | The live static site, including the Astra 6.3 work. Any push here republishes the site within about a minute. | Yes, it is the website |
| `refract-production` | `main` plus `production/`: Blender scenes, generator scripts, QA scripts, review images and a git bundle of the four Astra 6.3 development commits | No (Pages serves only `main`) |
| `handover` (this one) | `refract-production` plus the Astro source, this document, the Claude skills, agents, plugin list and the knowledge notes | No |

## Start on a new computer or a new Claude account

1. **Connect the repository.** In Claude Code (desktop, web or CLI), open `somesh2566/somesh2566.github.io` and switch to the `handover` branch. From a terminal:
   ```
   git clone https://github.com/somesh2566/somesh2566.github.io.git refract
   cd refract
   git checkout handover
   ```
2. **Trust the folder when Claude Code asks.** It will then load:
   - [`CLAUDE.md`](CLAUDE.md): the project rules, read at the start of every session.
   - [`.claude/skills/website-studio`](.claude/skills/website-studio/SKILL.md): the master website playbook.
   - [`.claude/agents/`](.claude/agents/): the four reviewers (design-critic, perf-auditor, a11y-auditor, conversion-reviewer).
   - [`.claude/settings.json`](.claude/settings.json): offers to install the same plugin marketplaces and plugins.
   - [`.mcp.json`](.mcp.json): the shadcn and Vercel MCP servers, which you approve on first use.
3. **Install the kit for every project (optional).** Run [`handover/setup/install-claude-kit.ps1`](handover/setup/install-claude-kit.ps1) on Windows, or [`install-claude-kit.sh`](handover/setup/install-claude-kit.sh) on Mac/Linux. It copies the skill and the agents into `~/.claude` and adds the website routing rule to `~/.claude/CLAUDE.md`. The full list is in [handover/03-claude-setup.md](handover/03-claude-setup.md).
4. **Sign in to the services the plugins use**, but only if the work needs them (Figma, Supabase, Vercel and so on), with `/mcp`. Nothing on the live site needs any of them.
5. **Tell Claude what to do next**, for example: "Read HANDOVER.md and continue with the open work". The open work is in [handover/06-open-work.md](handover/06-open-work.md).

## What's in this branch

```
HANDOVER.md                  this file
CLAUDE.md                    rules Claude Code reads automatically
AGENTS.md                    the same pointer for Codex and other agents
.claude/                     skills, reviewer agents, plugin settings (project scope)
.mcp.json                    MCP servers (shadcn, Vercel)
handover/
  01-project-state.md        what is live, page by page; the Astra 6.3 changes in detail
  02-astro-source-guide.md   how the Astro source is organised, commands, scripts, Lab wiring
  03-claude-setup.md         every skill, plugin, MCP server and agent, and how to recreate them
  04-working-rules.md        the owner's standing preferences and hard rules
  05-lessons-and-gotchas.md  technical knowledge learned the hard way
  06-open-work.md            what is left to do, in priority order
  memory/                    Claude's memory notes for this project
  setup/                     install scripts for the Claude kit
astro-source/                the Astro 7 project (without node_modules, dist, .env, big originals)
production/                  Astra 6.3 production archive (scenes, tools, review images, bundle)
index.html, lab/, work/ ...  the static site exactly as on main
```

## How to change the live site today

**Option A: edit the static files (fastest; how the Astra 6.3 pass worked).**
1. Work on a branch made from `main`.
2. Edit the HTML/CSS/JS under the site root. Most hand-written code lives in `studio/`, `work/` and `lab/`.
3. Preview locally: `python -m http.server 4173 --bind 127.0.0.1` at the repository root.
4. Merge into `main` and push. GitHub Pages republishes.
5. Don't commit `handover/`, `astro-source/` or `production/` to `main`: they would be served publicly as part of the website.

**Option B: bring everything back into Astro (better for the long run).** Port the Astra 6.3 changes into `astro-source/src`, check the build matches the live site, then deploy from Astro again. The steps are in [handover/02-astro-source-guide.md](handover/02-astro-source-guide.md#bringing-the-two-lines-together). Until that is done, use Option A.

## Things that must never happen

- No secrets in git. The Gemini API key lives only in `.env` on the original PC and is git-ignored. This repository is public.
- Don't put the owner's personal email in commits or pages. Commit as `somesh2566 <80612485+somesh2566@users.noreply.github.com>`.
- Never approve a GitHub secret-scanning bypass on the owner's account. If a push is blocked, find the flagged line and fix it.
- No AI-generated faces. Never present anyone as staff or a customer. The ten brands are fictional, and the footer says so.
- Keep the credits page complete whenever an asset is added or replaced.

The rest is in [handover/04-working-rules.md](handover/04-working-rules.md).
