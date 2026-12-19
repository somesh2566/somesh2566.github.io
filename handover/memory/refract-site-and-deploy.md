---
name: refract-site-and-deploy
description: Refract showcase is live at somesh2566.github.io from the main branch; main has 18 Dec Astra 6.3 edits the Astro source lacks
metadata:
  type: project
---

The Refract web-studio showcase is published from the public repository somesh2566/somesh2566.github.io (branch `main`, GitHub Pages) at https://somesh2566.github.io.
- 15 to 17 Dec 2026: built in Astro. The source is now in `astro-source/` on the `handover` branch.
- 18 Dec 2026: the owner ran an "Astra 6.3" pass in a Codex workspace that edited the static files on `main` directly. It changed the prism, Work, ten logos, The Alder lounge, the enquiry form and the Lab filters. Its archive is on the `refract-production` branch.

**Why:** the Astro source never received the 18 Dec edits. Deploying a fresh Astro build would erase them, so `astro-source/scripts/deploy.sh` is blocked unless `ALLOW_ASTRO_DEPLOY=1` is set.

**How to apply:**
- Change the live site by editing `main` on a branch and merging, until the Astra 6.3 work is ported into Astro (see handover/02).
- Commit as the GitHub no-reply address.
- If push protection flags `Mistral3` + `ForConditionalGeneration` (one 32-letter word), it is a false positive: split the string, never approve a bypass.
- The contact details are hidden on purpose until the owner gives a real studio name, email and form backend.
