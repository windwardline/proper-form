# Proper Form

Live: **[proper-form.windwardline.com](https://proper-form.windwardline.com)**

![Proper Form's hero: Master the Details. Elevate Your Presence.](assets/readme-hero.png)

A judgment-free guide for a man with a date coming up and nobody to ask: a job
interview, the first week home after incarceration, court, a wedding, a funeral.

The fit check covers suits, jackets, trousers, and dress shirts. It asks up to five
questions at a mirror, with a drawing for each answer, says whether to keep, alter,
or return the garment, and writes a ticket to hand a tailor. It is a self-check,
not a measurement. Answers stay in the page.

## Structure

```
index.html          structure and content
style.css           fonts, theme tokens, semantic classes, custom rules
tailwind.css        compiled utilities — generated, do not edit by hand
tailwind.config.js  theme tokens (slate scale, sand, gold) and content paths
theme.js            lamp state (light / dark / system), runs blocking in head
fit-logic.js        fit check rules, typical prices, ticket text (no DOM)
fit-pictures.js     line drawings for the fit check, as path data (no DOM)
script.js           menu, fit check interface, drawings, video control
test/               tests for the fit rules (node --test test/fit-logic.test.js)
assets/             grooming tutorial video, poster frame, hero photo, fonts
```

Every asset is self-hosted — fonts (latin woff2 subsets), the hero photo, and
the video poster (extracted from the tutorial video itself) — so the page has
no runtime dependency on any third-party host.

## Theming

Surfaces that flip between light and dark read custom properties declared in
`style.css` (`--pf-surface`, `--pf-ink`, …) through semantic classes
(`pf-card`, `pf-ink-muted`, …). `theme.js` sets `html.theme-dark` before first
paint; the dark palette swaps in one place. Panels that hold dark in both
themes — the hero, the fit guide, the footer — keep literal utilities and
never flip.

Static deployment on Vercel; no build step at deploy time and no runtime
dependencies. Tailwind is compiled ahead of time rather than loaded from the
Play CDN:

```bash
npx tailwindcss@3.4.19 -c tailwind.config.js -i input.css -o tailwind.css --minify
```

where `input.css` is the three `@tailwind` directives. Re-run after adding
utility classes to `index.html` or `script.js`.

## Continuous integration

Every push and pull request validates the markup (`html-validate`), checks that
the scripts parse, and runs the fit-rule tests.

One rule is relaxed in `.htmlvalidate.json`: **`no-autoplay`**. The grooming
video is decorative and carries `muted` alongside `autoplay`, with a pause button. That rule exists to
prevent unexpected audio, which a muted background loop cannot produce —
disabling it preserves the design rather than working around a real defect.
