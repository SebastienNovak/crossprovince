# CrossProvince

Buy a car in another province, register it at home.

**Live:** https://crossprovince.ca/

A checklist and all-in cost calculator for buying a car from a dealer in
another province and registering it at home. First routes: **Nova Scotia →
Quebec** and **Ontario → Quebec** (dealer purchase).

Every rule in the checklist links to its official source (SAAQ, Revenu
Québec, CRA, Ontario.ca, novascotia.ca, Québec.ca), shows a last-verified
date, and carries a confidence label: **verified**, **estimate**, or
**confirm in writing**.

General information only — not legal or tax advice. Confirm tax treatment
with the dealer in writing and your document list with the SAAQ before
paying. No account, no VIN, no personal data: everything runs in your
browser and nothing you type is sent anywhere.

## Run it locally

No build step, no dependencies. Either:

- Open `index.html` directly in a browser (double-click works), or
- Serve the folder: `python3 -m http.server 8000` then open
  <http://localhost:8000>

Shareable links carry only route/price/fees, e.g.
`index.html?route=ns-qc&price=54977&fees=699`.

## Tests

```sh
node tests/calculator.test.js
```

## How it works

- `js/data.js` — rules as data. Each route/step has an official source
  URL, a last-verified date, and a confidence label. Adding a province
  means adding verified data, not rewriting pages.
- `js/calculator.js` — pure cost/financing math, tested in Node.
  Models the two tax paths: clean (GST 5% at the dealer + QST 9.975% at
  the SAAQ) and late registration (full origin HST + QST, with the
  conditional CRA provincial-part rebate counted only in the low end of
  the range). Used-car QST uses the greater of price or SAAQ estimated
  value when provided.
- `js/strings.en.js` — user-facing strings, kept separate so French can
  be added.
- `js/app.js`, `index.html`, `css/styles.css` — the static UI, with
  print styles for a paper checklist.

No affiliate links or accounts exist yet, and no placeholder boxes are
rendered. If disclosed referral links are ever added, the disclosure
text lives in `js/strings.en.js`.

## Workflow

`prod` is the live site (GitHub Pages, custom domain in `CNAME`).
Work lands on `staging`, CI runs the tests, and a pull request
`staging → prod` ships it. See `CONTRIBUTING.md`.

## Status

Early public MVP. No affiliate accounts or live referral links yet.
See `ROADMAP.md`.

## License

MPL-2.0 (Mozilla Public License 2.0). See `LICENSE`.
