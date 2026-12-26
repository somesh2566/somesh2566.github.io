# Variety: do not repeat our own past work (added 26 Dec 2026)

Read before art direction on every new site, landing page or redesign. The owner noticed that recent sites looked alike. A check of 15 of
them found why: 9 opened with a headline on one side and one object on the other, 12 paired a solid button with a plain link, and several
shared a headline font and a yellow accent. Avoiding "AI clichés" is not enough: our own habits had become the cliché.

Past work lives in the shared design log, `~/.claude/design-log/` (`log.json` plus small pictures in `heroes/`). It is private: it names
clients. Never copy it into a repository or a client's folder. If it does not exist on this computer, the script starts a new one.

## 1. Look at the history
```bash
node ~/.claude/skills/website-studio/scripts/repeat-check.mjs --list
```
Open the pictures of the last five sites too. Those fonts, accent colours, coloured backgrounds and first-screen layouts are off limits.

## 2. Pick a different starting point
Do not begin every project from the same skill. Choose the first that fits, and not the one that led the last project:
1. **real-material** - best whenever the business exists: signboard, logo lettering, shop photos, packaging, tools, uniform, menu, invoices.
   Ask for them, or look at their public pages. Take the type and colour from there.
2. **brand-guide** or **figma** - when one exists, it decides.
3. **motionsites** - a camera move or scroll mechanism is the idea (`cinematic.md`).
4. **ui-ux-pro-max** - search its database by industry, then reject its first result.
5. **taste-skill**, **theme-factory** or **frontend-design** - fine as a lead sometimes; otherwise use them only to critique.

## 3. Choose a first screen on purpose
| Code | What fills it |
| --- | --- |
| `split` | Text one side, object the other. **Overused: needs a written reason.** |
| `full-photo` | One real photograph or render, words placed where the picture is quiet |
| `full-scene` | A live 3D or drawn world; the words live inside it |
| `film` | Scrolling plays footage (`cinematic.md`) |
| `type-only` | Words are the picture; no image at all |
| `centred-object` | One object large in the middle, facts arranged around it like a specimen |
| `working-tool` | The product, calculator, search or booking itself, usable at once |
| `catalogue` | Many real things straight away: rooms, dishes, products, projects |
| `index-list` | A plain, confident list: services with prices, timetable, works |
| `editorial-page` | A magazine or newspaper page with several stories of different weight |
| `poster` | One flat composition with cropped shapes and type locked together |
| `map-or-plan` | A place, route or floor plan you can read and touch |
| `conversation` | Opens with a question; the answer changes the page |
| `timeline` | The day, season or process laid out by the hour or step |

Buttons vary too: `single-button`, `inline-form`, `object-is-the-button`, `phone-or-chat`, `bar`, `text-link`. The solid button with an
underlined link beside it (`button-plus-link`) is our reflex, not a rule. The page still needs one obvious action.
The order of sections comes from what this buyer asks first, not from a standard list.

## 4. Show three real directions, as pictures
For a new site or full redesign, before building anything:
1. Choose three concept cards (`brainstorm.md`) with **three different first-screen codes, three kinds of type (for example lettering, serif,
   condensed sans) and three different colour families**. At least one starts from the client's real material.
2. Run the check on each (below). Replace any that repeats.
3. Build only the first screen of each as a quick HTML page with real words. Screenshot at 1440 and 390 px.
4. Look at the three beside the last five sites. Cover the logos: if two could swap names, redo one.
5. Show the owner the three pictures with one line each and a recommendation. **Wait for the choice.** If they said to go ahead without
   asking, choose, say why, and include the other two pictures in the report.
Match the tone of the business. Different does not mean childish or loud: a respected clinic, gym or law firm needs three serious directions.
Skip this step for a single section, a fix, or a page inside a site that already has a design.

```bash
node ~/.claude/skills/website-studio/scripts/repeat-check.mjs --name "Client" --display "Font" --body "Font" \
  --ground "#ffffff" --accent "#123456" --hero catalogue --cta phone-or-chat --lead real-material
```
`REPEAT` means change it. If the client's own brand forces it, give the reason: `--brand "accent=yellow is their shopfront colour"`.
"It looks good" is not a reason.

## 5. Check the built site, then log it
In the QA phase run the same command with the final values and `--scan <site folder>`. When the owner accepts the design, add
`--add --kind client --signature "..." --shot <first-screen picture>`. Log it even if the site is only a demo.
Sites made as one deliberate collection carry `"set"` in the log. They count towards overuse but not the last five.
