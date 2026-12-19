# Refract studio showcase: instructions for Claude

Read [HANDOVER.md](HANDOVER.md) at the start of any new piece of work. These rules apply to every change in this repository.

## Websites
For any request to build, design, redesign, improve, audit or speed up a page or section, load the `website-studio` skill (`.claude/skills/website-studio`) and follow its phases. It routes to the companion skills (frontend-design, ui-ux-pro-max, taste-skill, theme-factory and others), the MCP servers (Playwright, Chrome DevTools, Context7, shadcn) and the reviewer subagents in `.claude/agents` (design-critic, perf-auditor, a11y-auditor, conversion-reviewer).
The Refract design direction in [astro-source/CLAUDE.md](astro-source/CLAUDE.md) overrides the skill's generic defaults. Each of the ten concept brands follows [astro-source/DEMO-GUIDE.md](astro-source/DEMO-GUIDE.md).

## Where the truth is
- The live site is the `main` branch: static files. It includes the 18 Dec "Astra 6.3" edits that the Astro source does not have.
- `astro-source/` is the Astro 7 project as of 17 Dec. **Do not build it and deploy over `main`.** Its `scripts/deploy.sh` is blocked on purpose. To get back to an Astro-based build, port the 18 Dec changes first ([handover/02-astro-source-guide.md](handover/02-astro-source-guide.md)).
- To change the live site, edit the static files on a branch made from `main`, preview with `python -m http.server 4173`, then merge to `main`. Never merge `handover/`, `astro-source/` or `production/` into `main`: they would be published.

## Hard rules
- The repository is public. No secrets (API keys stay in a git-ignored `.env`) and no personal email. Commit as `somesh2566 <80612485+somesh2566@users.noreply.github.com>`.
- Never approve a GitHub secret-scanning bypass. Fix the flagged string instead (one happened before: see [handover/05-lessons-and-gotchas.md](handover/05-lessons-and-gotchas.md)).
- No AI faces, and no one presented as staff or customers. Concept brands are fictional and say so. No invented reviews presented as real.
- Every third-party asset is credited on /credits, with the changes we made. Keep credit text small.
- The owner makes AI images by hand from the prompts in `astro-source/AI-PROMPTS.md`. Don't pay for image generation.
- Don't delete files to get around a safety check. Move unused files into an `unused/` folder.
- Stop only programs you started.
- Budgets: LCP <= 2.5 s on mobile, CLS <= 0.1, INP <= 200 ms, WCAG 2.2 AA, `prefers-reduced-motion` honoured, a static fallback for every WebGL scene, and heavy downloads only after a click.
- Before saying "done": build or preview, check in a real browser at 390 px and 1440 px, run the relevant tests, and report what was *not* verified.

## Owner preferences
- Plain, simple English in reports. Do the work fully, review it, and don't stop for approval at the end of a build the owner has already asked for.
- Deploying is pre-approved for this site. Anything touching other repositories, accounts, payments or public posts needs a yes first.
- More in [handover/04-working-rules.md](handover/04-working-rules.md).
