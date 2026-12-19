# 06: Open work (priority order, 19 Dec 2026)

1. **Re-check the live site after Astra 6.3.**
   - Run Lighthouse on mobile for home, Lab, credits and one work page; it hasn't been run since 17 Dec.
   - The new clips and posters are 1.5 to 3 times bigger. Check LCP and total weight against the budgets.
   - Run the four reviewer agents on the live pages.
2. **Decide the future of the code.** Either keep editing the static `main`, or port Astra 6.3 into `astro-source/` and build from Astro again (steps in [02-astro-source-guide.md](02-astro-source-guide.md#bringing-the-two-lines-together)). Until that's decided, edit `main` only.
3. **Contact path.** Choose the studio email or booking URL. Connect the enquiry form to a service that can receive it (GitHub Pages can't), for example Formspree, Netlify Forms or a Cloudflare Worker. Send a real test before promising replies. The settings are in `studio/enquiry.js` on `main` and `site.ts` in Astro.
4. **Real-device testing**, which no one has done yet:
   - iPhone and Android AR ("Will it fit on my shelf?")
   - scanning the QR code with a real phone
   - hand tracking with a real webcam
   - tilt on the depth photo
   - the lounge on a phone
   - Safari and Firefox
   - screen readers (NVDA, VoiceOver)
5. **The owner's AI images.** 75 images are listed in `astro-source/AI-PROMPTS.md`, with a folder for each under `astro-source/asset-src/ai/`. None have been delivered yet. Once they arrive, process them (`scripts/process-ai.mjs`) and place them on the live site; while `main` is static, that means into the static pages.
6. **Square perfume bottle:** done by Astra 6.3 (`models/perfume-bottle-square.glb`). Remove it from the owner's to-do list.
7. **Clean-up on `main`:** `lab/splat/` (the old splat room) may no longer be used now that The Alder replaced it. Check that no page references it, then remove it to save about 5 MB of repository weight. It never loaded unless clicked.
8. **Accessibility items deferred on 17 Dec** (minor):
   - The cloth fabric toggles stay hidden until the cloth is live.
   - The splat room has no live region.
   - The deck's index jump buttons don't move focus to the card.
   Re-check them against the new Astra 6.3 versions.
9. **Design-critic ideas deferred on 17 Dec:**
   - a live teaser in the Lab hero
   - particles forming a different object
   - a mobile chip index in the Lab
   - stronger brand background colours
   - cloth relighting
   - stage before copy on mobile
10. **Brand and launch.** "Refract" is a placeholder name. Later: a real name, a custom domain (update `site` in `astro.config.mjs` and `site.ts`), analytics (GA4 or Plausible), Search Console with the sitemap.
