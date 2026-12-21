# Refract production archive

This branch adds production material to the published snapshot. Keep this directory off the deployed branch. The deployable site lives on [main](https://github.com/somesh2566/somesh2566.github.io). For project status, limitations and a change log, see [the handoff](../README.md).

## Current Refract release

The site at the root matches the published static export. The [Refract vectors](design/Refract) and [ten project logos](design/Projects) are the approved artwork. The [review directory](review/refresh) contains the downloadable Review.html gallery, updated visuals, [pricing research](review/refresh/Pricing.md) and [image credits](review/refresh/Image-credits.md).

To refresh the portfolio clips, serve the root on port 4173. From production/tools on Windows, run `npm ci`, then `node selected.cjs --all` or pass individual project slugs. Review the videos and posters in `refreshed/` before copying the chosen files into the matching site folders. Run `node qa-selected.cjs` to test the deck in Chrome.

The earlier tools and scenes below are preserved for reference. They predate this release and may generate earlier designs.

## Previous archive contents

- scenes contains the packed Blender 5.2 scenes for The Alder and Pop Fizz. Open them directly in Blender. The final book bindings and runtime lighting are added separately in tools/bindings.cjs and studio/alder.js. The square Vessel bottle can be regenerated with tools/square.py.
- tools contains the scene generators, logo outlines and can label recipes, local room asset inputs, HTML inputs for the logo pass, preview generation scripts, browser checks and dependency manifests. Room assets are from Poly Haven. Attribution links are on the [credits page](https://somesh2566.github.io/credits/).
- review contains final homepage, transition, Work, Lab, lounge and mobile screenshots plus the sheet of demo logos.
- development.bundle preserves the four pre-publication development commits, based on a1b37a0. In a full clone that contains that base commit, run `git -c 'safe.directory=C:/Users/MS User 59/Documents/Codex/2026-12-18/co/work/somesh2566.github.io' bundle verify production/development.bundle` and inspect the contents with `git -c 'safe.directory=C:/Users/MS User 59/Documents/Codex/2026-12-18/co/work/somesh2566.github.io' bundle list-heads production/development.bundle`. To restore the old line of work separately, run `git -c 'safe.directory=C:/Users/MS User 59/Documents/Codex/2026-12-18/co/work/somesh2566.github.io' fetch production/development.bundle refs/heads/refract-history:refs/heads/refract-history` from the repository root. The snapshot on main also includes the written handoff.

## Optional production workflow

Use a fresh checkout of this branch on Windows with Node 24, npm, Chrome and Blender 5.2.2. The public site does not require these tools. From production/tools run `npm ci`, then `node prepare.cjs`. This creates a disposable copy of the static site at production/tools/somesh2566.github.io, prepares the local fonts and creates production/outputs. Run the remaining commands inside that disposable site directory.

- Start a loopback preview with `node ../server.cjs`. In another terminal in the same directory run `node ../verify-canvas.cjs` for interactions, `node ../walk.cjs` for the lounge, `node ../exercise.cjs` for cloth and prism checks, or `node ../final-marks.cjs` for logos and screenshots. The checks use Chrome and port 4173. Some also refresh poster images and screenshots in the disposable copy.
- Run `node ../marks.cjs` to rebuild the concept logos, favicon PNGs and review sheet from the saved HTML inputs. Edit those inputs first if you have changed a demo since this snapshot. The generator rewrites the ten demo HTML files.
- Run `node ../labels.cjs`, then `blender -b -P ../cans.py`, then `node ../package-cans.cjs` to render and convert all six cans. Run `blender -b -P ../square.py` to export the square perfume bottle. Use the full path to blender.exe if it is not on PATH.
- Run `blender -b -P ../room.py`, then `node ../package-room.cjs`, then `node ../bindings.cjs` to assemble the lounge GLB. The scene generator expects room-assets beside the script and the coastal photo in the static site's media folder.
- With the server running, `node ../glide.cjs` remakes the ten poster pairs and MP4 clips. Pass a single demo slug to refresh only that project. The video script uses the Windows x64 ffmpeg package from the lockfile.

Review changes in the disposable copy before porting selected files back to main. Original Astro sources were not available. Keep production inputs, review captures and installed dependencies out of the published site. The source material is sufficient to continue from this snapshot without the original local checkout or chat.

