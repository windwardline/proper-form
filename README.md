# Proper Form

Live: **[proper-form.windwardline.com](https://proper-form.windwardline.com)**

![Proper Form's hero: Master the Details. Elevate Your Presence.](assets/readme-hero.jpg)

A judgment-free guide for a man with a date coming up and nobody to ask: a job
interview, the first week home after incarceration, court, a wedding, a funeral.

The fit check covers suits, jackets, trousers, and dress shirts. It asks up to five
questions at a mirror, with a drawing for each answer, says whether to keep, alter,
or return the garment, and writes a ticket to hand a tailor. It is a self-check,
not a measurement. Answers stay in the page.

Most of the work is in the advice. The rules weigh repair against replacement, try
an exchange before a tailor, never price work a tailor might refuse, and say how to
get through the day when the date is too close. They are plain functions with no
DOM, and the tests hold them to it.

The guides cover what to wear to each occasion, with the outfit drawn, finding a size, tying a tie,
preparing a new suit, ironing a shirt, grooming, and clothes care. The page prints
as a handout with every section open.

## Structure

```
index.html          structure and content
404.html, robots.txt
style.css           fonts, theme tokens, semantic classes, custom rules
tailwind.css        compiled utilities — generated, do not edit by hand
tailwind.config.js  theme tokens (slate scale, sand, gold) and content paths
theme.js            lamp state (light / dark / system), runs blocking in head
fit-logic.js        fit check rules, typical prices, ticket text (no DOM)
fit-pictures.js     drawings for the fit check, outfits, and guides, as path data (no DOM)
script.js           menu, fit check interface, drawings
test/               tests for the fit rules (node --test test/fit-logic.test.js)
assets/             photos, share image, fonts
```

Every asset is self-hosted, so the page depends on no other host. A first visit on
a phone downloads under 250 KB, which a test enforces, and the scripts run on iOS 12.

## Theming

Surfaces that flip between light and dark read custom properties declared in
`style.css` (`--pf-surface`, `--pf-ink`, …) through semantic classes
(`pf-band`, `pf-ink-muted`, …). `theme.js` sets `html.theme-dark` before first
paint; the dark palette swaps in one place. Panels that hold dark in both
themes (the hero, the fit guide, the tie, the footer) keep literal utilities and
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
