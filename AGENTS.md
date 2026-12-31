# Proper Form — operating contract

Operating contract for AI work in this repo; the global `~/AGENTS.md` still applies. Work here follows the CONVERGE cycle and delivery discipline in `FLEET.md` (windwardline/windwardline) — find → refute → verify yourself → fix → re-rank → test → update → report; enumerate the gates rather than counting them, stage explicit paths, validate before mutating, preserve standing claims, derive populations rather than curating them, and never let a harness failure read as the subject refusing. `FLEET.md` governs where it and this summary differ. Proper Form is a judgment-free guide for a man with a date coming up and nobody to ask: interview, first week home, court, wedding, funeral. It is a website only. Live at proper-form.windwardline.com. Its working part is the fit check: up to five questions, a keep / alter / return verdict, and a tailor's ticket. Static, zero runtime dependencies, Tailwind compiled ahead of time.

## Commands

Serve statically (`python3 -m http.server`). Rebuild CSS after adding utility classes: `npx tailwindcss@3.4.19 -c tailwind.config.js -i input.css -o tailwind.css --minify` — `input.css` is the three `@tailwind` directives and is not committed; recreate it if absent. CI-equivalent: the `gate:` lines under Declared gates.

## Gates

CI is html-validate, syntax checks on the four scripts, and the fit-rule tests in `test/` — nothing validates CSS, other pages, links, or the interface `script.js` draws. That is `ci.yml`: one `verify` job on Node 24 running the `gate:` lines below, on pushes and pull requests to `main`, with `contents: read` and nothing else. `security.yml` alone carries `workflow_dispatch`; `ci.yml`, `claude-review.yml`, and `dependabot-auto-merge.yml` do not, so a `ci.yml` check suite that was never created cannot be re-run from the Actions tab. Push to main deploys production. A parallel `security.yml` (PRs, pushes, weekly cron; a daily cron runs only the production headers probe) gates Semgrep and secret scan; a post-deploy job asserts the production security headers. The required `Secret scan` job also runs the pinned `actions/verify-action-pins` step; a mutable third-party `uses:` reference or a full-SHA/immutable-tag comment mismatch fails that required check. An advisory Claude review runs on every eligible same-repo pull-request event via `claude-review.yml` when `github.event.pull_request.user.login` — the PR author, stable across reruns — is not `dependabot[bot]` and the base equals the repository's dynamic default branch; forks and events without the `CLAUDE_CODE_OAUTH_TOKEN` secret skip by design. Its `Review finished` job always reports and is a required check, so a merge waits for the review to end; read the review before arming auto-merge. The caller deliberately uses the fleet reusable at `@main`, so one merge updates every repo; reviews bill the owner's Claude subscription, not Console credits.

`dependabot-auto-merge.yml` merges nothing itself. On a Dependabot pull request against `main` raised from this repo (owner `windwardline`, never a fork) it mints a GitHub App token from the `FLEET_AUTOMERGE_APP_ID` and `FLEET_AUTOMERGE_PRIVATE_KEY` **Dependabot** secrets — Actions secrets resolve to empty in a Dependabot run — and absent those it degrades to `GITHUB_TOKEN`, whose pushes create no workflow run at all, so an auto-merged commit fires nothing downstream. It then arms GitHub's native auto-merge (`gh pr merge --squash --auto --delete-branch`), leaving the branch ruleset the only thing that decides whether a merge happens; it asserts a gate is actually there first, because `--auto` degrades to an immediate merge where none is. It holds for a human — withdrawing an auto-merge armed on an earlier run — on a missing gate, the `no-automerge` label, a release that changed maintainers, pre-1.0 packages, majors, empty or unverifiable metadata, or an unrecognised update type. Empty or unverifiable metadata and an unrecognised update type are distinct holds. `.github/dependabot.yml` groups this repo's GitHub Actions updates into one PR; `fetch-metadata` reports the highest semver change across the whole grouped PR, so one held member holds the group and the arm-or-hold decision applies to that grouped PR. Majors that reach classification are labelled `deferred-major`. Its job id carries no `name:` so the check renders exactly `dependabot-auto-merge`, the string the fleet conformance audit excludes: it must never become a required check.

## Laws

- `tailwind.css` is generated — never hand-edit it. `tailwind.config.js` scans only `index.html` and `script.js`; a class used anywhere else is invisible to the build.
- `fit-logic.js` holds the fit rules, prices, and ticket wording, with no DOM and no Tailwind classes; `script.js` draws them. `notesFor` orders the advice, date first; `ticketParts` is the one source for the drawn, printed, and copied ticket. A rule change starts with a failing test in `test/fit-logic.test.js`. An unsure or missing answer never reads as a good fit, and letting cloth out is never priced. Work on a piece waits for any doubt that decides whether the piece is worth it (shoulders, collar, cloth to let out); a suit counts as one piece, separates as two. Borrowed clothes are never cut without the owner, a borrowed shirt gets no paid work, a shirt he owns is priced against a new one in the headline, a lot of work on anything he cannot return is weighed against replacing it, the ticket never shows the tailor a price, and clothes that can go back try another size first, in the headline, and carry a warning before paid work. Wrong jacket shoulders, and a wrong shirt collar, tight shirt body, or short shirt sleeves, end the matter: no work is offered.
- `fit-pictures.js` holds one drawing per answer, plus the outfits, the tie steps, the numbered shirt, and the beard line, as path data; a test fails if an answer or a `data-fit-picture` on the page has none. Its classes live in `style.css`, because Tailwind does not scan it.
- The layout is editorial: a third-and-two-thirds column, left-aligned, with a different composition for each subject. Headings are upright Playfair in one weight and one color, never with a word picked out. Gold means "look here" and nothing else: the seam to check, the chosen answer, the main button, a link. No rounded cards, no all-caps labels, no gradients or veils over photos, no hover movement, and numerals only where order matters. The pieces are the `pf-` classes in `style.css`; space flex items with margins, because iOS 12 has no flex `gap`. In a `pf-spread` the left column sticks, so an `id` that is linked to goes on the `pf-spread` itself.
- The check never assumes whether the clothes can go back: the advice turns on it, so he must say.
- Guides and occasions are native `<details>`, readable without JavaScript. A link to one opens it.
- The footer promises no tracking and that answers never leave the page. Adding analytics, storage, or a network call means changing that line in the same PR.
- Gold as text on a flipping surface is `var(--pf-gold-ink)`, as `pf-link` has it, not `text-gold`: `#c5a059` on the light page is 2.35:1. On gold fills, text is `text-slate-900`.
- Many readers are on old phones. The scripts must run on iOS 12, and a test refuses newer features.
- Many readers are on prepaid data. Keep a first visit on a phone under 250 KB, which a test enforces, and add no video.
- Theming has two classes of surface: flipping surfaces use semantic classes (`pf-band`, `pf-ink-muted`) reading `--pf-surface`/`--pf-ink`; the hero, fit guide, tie section, and footer hold dark in both themes with literal utilities. Do not unify them — the split is the design.
- `theme.js` runs blocking in `<head>` to set `html.theme-dark` before first paint. Deferring it causes a flash.
- Scripts and styles are served `max-age=0, must-revalidate` in `vercel.json`: `index.html` depends on matching versions of them, and their names carry no hash. A longer life leaves returning visitors with a new page and an old script. Images and fonts keep an hour.
- `.vercelignore` keeps everything but the page off the live site. A new file the page does not load goes in it.
- CSP is fully self-hosted (`style`/`font`/`script` all `'self'`, `connect-src 'none'`, so the browser itself enforces the footer's promise) — stricter than the portfolio's. Any external reference is blocked at runtime and CI will not catch it.

## Declared gates

The machine-readable gate set. `scripts/fleet-conformance.sh` requires this block
and the workspace done-gate hook runs every `gate:` line before a session may
finish, so what runs is what is written here rather than what a hook guessed from
`package.json`. Each key states its own boundary: `gate:` runs at session end and
must be local and quick; `release:` runs before a pull request and may be slow;
`cadence:` is scheduled or needs the live machine and is run by neither.

```fleet-gates
gate: npx --yes html-validate@9 index.html
gate: node --check script.js
gate: node --check fit-logic.js
gate: node --check fit-pictures.js
gate: node --check theme.js
gate: node --test test/fit-logic.test.js
```
