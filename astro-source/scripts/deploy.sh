#!/usr/bin/env bash
# Publishes the built site (dist/) to GitHub Pages: https://somesh2566.github.io
# Usage (from the project folder):  pnpm build && bash scripts/deploy.sh "what changed"
# Only the built files are published; source, notes and asset originals stay on this computer.
set -euo pipefail
# SAFETY GUARD (added 19 Dec 2026): on 18 Dec the live site was edited directly on GitHub (the
# "Astra 6.3" pass: prism, Work, The Alder lounge, enquiry form). Those edits are NOT in this Astro
# source. Running this script now would wipe them from the live site. Port them into src/ first
# (see HANDOVER.md, "Bringing the two lines together"), then run with ALLOW_ASTRO_DEPLOY=1.
if [ "${ALLOW_ASTRO_DEPLOY:-}" != "1" ]; then
  echo "Blocked: the live site has newer edits that this source does not have. Read HANDOVER.md first."
  exit 1
fi
ROOT=$(cd "$(dirname "$0")/.." && pwd)
SITE="${SITE_DIR:-$ROOT/../studio-showcase-site}"  # set SITE_DIR to a checkout of main outside this repo
REMOTE=https://github.com/somesh2566/somesh2566.github.io.git
MSG=${1:-"Update site"}

[ -f "$ROOT/dist/index.html" ] || { echo "No build found. Run: pnpm build"; exit 1; }
if [ ! -d "$SITE/.git" ]; then
  mkdir -p "$SITE"
  git -C "$SITE" init -q -b main
  git -C "$SITE" remote add origin "$REMOTE"
  # Commit as the GitHub account's private no-reply address, so no personal email goes into the public history
  git -C "$SITE" config user.name "somesh2566"
  git -C "$SITE" config user.email "80612485+somesh2566@users.noreply.github.com"
fi
# Replace the published files with the new build (keep .git)
find "$SITE" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R "$ROOT/dist/." "$SITE/"
git -C "$SITE" add -A
if git -C "$SITE" diff --cached --quiet; then echo "Nothing changed."; exit 0; fi
git -C "$SITE" commit -q -m "$MSG"
git -C "$SITE" push -u origin main
echo "Published: https://somesh2566.github.io"
