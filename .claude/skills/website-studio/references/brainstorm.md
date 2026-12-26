# Brainstorming design directions (added 20 Dec 2026)

Use before Phase 2 art direction on any new site, redesign or flagship section, and whenever the user says
"ideas", "brainstorm", "directions", "concepts", "make it different" or "what could we do".
Goal: real range first, then one committed direction. Three variations of one idea count as one idea.

## 1. Load the raw material (5 minutes)
- The brief: business goal, the ONE action, audience, what the client is proud of, what they hate.
- The subject's world: materials, tools, places, rituals, jargon, era, sounds of the industry. Write 15-20 nouns.
- Past work: `node ~/.claude/skills/website-studio/scripts/repeat-check.mjs --list`. What the last five sites used is off limits (`variety.md`).
- Constraints: brand rules or brand skill (these win), budget level (L1/L2/L3), assets that exist, deadline.

## 2. Diverge: concept cards (not mock-ups)
Write 5 cards. Each card:
- **Title** - a name you could say in a meeting ("Night shift at the bakery").
- **Idea** - one sentence: what the visitor feels and why it fits this client.
- **Borrowed from** - a distant field the idea comes from (museum signage, tide tables, airline safety cards,
  seed catalogues, a darkroom, a scoreboard...). Pull at least two cards from fields far from the client's industry.
- **First screen** - its code from the menu in `variety.md`; no two cards share one.
- **Hero** - what fills the first screen (type, an object, a live demo, a tool, a sound, a 3D world).
- **Type / colour / motion** - three short phrases, no defaults (check `design-direction.md` ban list and "needs a reason" fonts).
- **Signature moment** - the one interaction people will remember.
- **Risk** - what could go wrong (cost, performance, taste, accessibility).

Rules for range: cards must differ in kind, not degree. Mix at least: one type/grid-led, one object/material-led,
one interactive or playful, one quiet/restrained, one wild card (deadpan, surreal, or a format borrowed from elsewhere).
If two cards share a hero type and palette family, merge them and write a new one.

## 3. Converge
- For each card write "what this gets right that the others don't". Drop cards with nothing unique.
- Score the rest 1-5 on: fit to brief, distinctiveness, conversion clarity, feasibility at the budget level, accessibility/perf risk.
- Recommend one, with a runner-up. For a new site keep the cards as working notes: the user chooses from the three pictures (step 4), not from
  the cards. Show the cards themselves only when the user asked for ideas or a brainstorm.
- Name parameters for refining the chosen card (e.g. "warmth", "density", "motion intensity") so feedback maps to changes.

## 4. Make it visible quickly
- Only when a brand needs its look settled before any page exists, a style tile per finalist: palette swatches in OKLCH, the two type styles at real sizes, one button, one image treatment,
  one motion note. Build as a single HTML page (`playground` plugin works well: sliders for type scale, colour, easing).
- For full sites, build the first screen of the best three, check each against the log, show the user the pictures and wait (`variety.md` step 4).
- Real copy from the start (no lorem). A strong concept with plain styling beats ornament on a weak one.

## 5. Record
- Write the winner into the project CLAUDE.md direction recipe (`design-direction.md`) and DESIGN.md once approved.
- Keep the losing cards in BRIEF.md under "Directions not taken" - they are useful when the client asks for "something bolder".
- Save the accepted design to the shared log with `repeat-check.mjs --add` so the next project does not repeat it.

## Prompts that help (to yourself or an image model)
- "Give three directions that solve this differently, not three variations of one."
- "What would a [museum curator / pit-crew chief / perfumer] make the first screen of this site?"
- "Remove the most obvious choice in each card and replace it with something only this client could own."
- Negative list for image moodboards: no cream + terracotta, no purple gradients, no glowing blobs, no generic people at laptops,
  no AI faces (owner rule).
