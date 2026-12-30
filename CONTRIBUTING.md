# Contributing / workflow

CrossProvince is a static site with no build step and no dependencies.
GitHub Pages serves the **`prod`** branch root at https://crossprovince.ca/
(custom domain in `CNAME` — never delete or rename that file).

## Branches

- **`prod`** — live site. Nothing lands here directly.
- **`staging`** — integration branch. All work is pushed here first.

## Flow

1. Push changes to `staging`.
2. CI (`.github/workflows/ci.yml`) runs the calculator tests and
   self-containment checks on every push to `staging`/`prod` and on
   pull requests into `prod`.
3. Open a pull request `staging → prod`. Review the diff; CI must be green.
4. Merge. GitHub Pages redeploys from `prod` automatically.
5. Verify https://crossprovince.ca/ serves the new version.

There is no separate staging URL: GitHub Pages serves one site per repo.
Preview staging locally instead:

```sh
python3 -m http.server 8000
# open http://localhost:8000
node tests/calculator.test.js
node tests/ui.test.js
```

## Rules for changes

- Calculator math (`js/calculator.js`) and rules data (`js/data.js`)
  change only with a verified official source, a new verified date,
  and passing tests.
- No external fonts, analytics, trackers, CDNs, or dependencies.
  Everything the page loads ships in this repo.
- No accounts, no personal data, nothing typed leaves the browser.
- Affiliate links, if ever added, must be clearly disclosed next to
  the link (see `affiliateDisclosure` in `js/strings.en.js`).

By contributing, you agree your contribution is licensed under MPL-2.0.

## Corrections

Found a wrong rule or number? Open an issue with the official source
that contradicts it. Accuracy fixes jump the queue.
