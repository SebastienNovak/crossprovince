# CrossProvince

Buy in one province. Register in another.

**Live:** https://crossprovince.ca/

A checklist and all-in cost calculator for buying a car from a dealer in
another province and registering it at home (dealer purchase only).

## Coverage

Destinations (where you register) and origins (where the dealer is).
Any origin except the destination itself:

| Register in ↓ \ Dealer in → | Ontario | Quebec | Nova Scotia | British Columbia | Alberta |
|---|---|---|---|---|---|
| **Quebec** | ✓ | — | ✓ | ✓ | ✓ |
| **Ontario** | — | ✓ | ✓ | ✓ | ✓ |
| **British Columbia** | ✓ | ✓ | ✓ | — | ✓ |
| **Alberta** | ✓ | ✓ | ✓ | ✓ | — |

Not yet covered: registering in Nova Scotia, New Brunswick, Prince
Edward Island, Manitoba, Saskatchewan, or the territories; dealers in
those provinces (except Nova Scotia as an origin); and private sales.
The tool says so rather than guessing.

Every rule in the checklist links to its official source (SAAQ, Revenu
Québec, CRA, Ontario.ca, novascotia.ca, Québec.ca, BC government /
ICBC, Alberta.ca), shows a last-verified date, and carries a confidence
label: **verified**, **estimate**, or **confirm in writing**. Rules that
depend on your situation — permit recognition across provinces, some
inspection exemptions and deadlines, the FIN 440 and QST-rebate routes —
are labelled confirm-in-writing in the checklist itself.

General information only — not legal or tax advice, for any route.
Confirm tax treatment with the dealer in writing and your document list
with the registry where you will register (SAAQ, ServiceOntario, an
ICBC Autoplan broker, or an Alberta registry agent) before paying. No
account, no VIN, no personal data: everything runs in your browser and
nothing you type is sent anywhere.

## Run it locally

No build step, no dependencies. Either:

- Open `index.html` directly in a browser (double-click works), or
- Serve the folder: `python3 -m http.server 8000` then open
  <http://localhost:8000>

Shareable links carry only origin/destination/price/fees, e.g.
`index.html?origin=NS&destination=QC&price=54977&fees=699`
(the older `route=ns-qc` form is still read).

## Tests

```sh
node tests/calculator.test.js
node tests/ui.test.js
```

## How it works

- `js/provinces.js` — one module per province. Each carries a
  destination side (registration tax, inspection, documents, fees,
  deadlines, insurance minimum, winter tires, EV notes) and an origin
  side (dealer tax behaviour, transit permit). Every rule has an
  official source URL, a last-verified date, and a confidence label.
  Adding a province means adding a verified module, not rewriting pages.
- `js/data.js` — composes the 16 routes from those modules
  (origin steps + destination steps + example figures).
- `js/calculator.js` — pure cost/financing math, tested in Node.
- `js/helpers.js` — pure share-link/money parsing, tested in Node.
  Tax is modelled as labelled lines, never netted silently:
  dealer-collected tax, registration tax, and a later conditional
  rebate (CRA GST495 for late HST registration, Revenu Québec
  VD-60.R-V for a Quebec drive-out) counted only in the low end of the
  range, with up-front cash reported separately. "Not sure" on the
  7-day HST rule or the BC FIN 440 exemption shows both totals. BC PST
  uses the cliff-rate tiers (zero-emission thresholds until
  2027-02-22); Alberta's $200/year battery-electric tax is included
  for the first year. Used-car QST uses the greater of price or SAAQ
  estimated value when provided.
- `js/strings.en.js` — user-facing strings, kept separate so French can
  be added.
- `js/app.js`, `index.html`, `css/styles.css` — the static UI, with
  print styles for a paper handout (total, breakdown, checklist) per
  route.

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
