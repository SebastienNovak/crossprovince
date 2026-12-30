# Roadmap

CrossProvince. Early public MVP; no affiliate accounts exist yet.

## Done (MVP, 2026-12-29)

- [x] Routes: Nova Scotia → Quebec, Ontario → Quebec (dealer purchase)
- [x] Rules as data with official source + last-verified date + confidence
      label (verified / estimate / confirm in writing)
- [x] Two tax paths: clean (GST 5% + QST at SAAQ) and late registration
      (full HST + QST, conditional CRA GST495 rebate in low end only)
- [x] All-in range calculator + financing assumptions (rate/term/down,
      total interest and total paid shown)
- [x] Checklist in real order, printable, shareable route/price/fees URL
- [x] Affiliate slots as disclosed placeholders (history, insurance,
      shipping) — no live links
- [x] Calculator tests (`node tests/calculator.test.js`)

## Next decisions (owner)

- [x] Name chosen: CrossProvince (crossprovince.ca/.com checked
      unregistered via RDAP 2026-12-29; not trademark clearance, and
      domains bought 2026-12-29, expiring 2027-12-29)
- [x] Public repository: https://github.com/SebastienNovak/crossprovince
      (personally owned, MPL-2.0)
- [x] Live on GitHub Pages: https://crossprovince.ca/
- [ ] Decide hosting (GitHub Pages / Cloudflare Pages) and analytics
      (privacy-friendly, e.g. Cloudflare Web Analytics)
- [ ] Affiliate accounts only after the site is live and traffic is
      measured (history reports, insurance leads, shipping)

## Done (expansion stage 1, 2026-12-29)

- [x] Per-province rule modules (`js/provinces.js`): destination side
      (registration tax, inspection, documents, fees, deadlines,
      insurance minimum, winter tires, EV notes) and origin side
      (dealer tax, transit permit), each rule sourced, dated and
      confidence-labelled
- [x] Destinations Quebec, Ontario, British Columbia, Alberta;
      origins Ontario, Quebec, Nova Scotia, British Columbia, Alberta
      (16 dealer-purchase routes; see the coverage table in README.md)
- [x] Generalized tax engine: dealer tax vs registration tax vs later
      conditional rebate (GST495 / VD-60.R-V) as separate labelled
      lines; BC PST cliff tiers incl. zero-emission thresholds;
      Alberta $200/year battery-electric tax; "not sure" shows both
      totals for the 7-day rule and the FIN 440 exemption
- [x] Landing asks destination, then dealer province, neither
      preselected; tax screen asks only the question that changes tax
      on that route; share links carry origin/destination/price/fees;
      print handout per route
- [x] Worked-example tests for every new route family
      (`node tests/calculator.test.js`)

## Planned work (the honest 20+ hours)

- [ ] Remaining provinces, one verified route at a time (registering
      in Nova Scotia, New Brunswick, Prince Edward Island, Manitoba,
      Saskatchewan, territories; more dealer origins)
- [ ] Private-sale purchases (different tax/UVIP/paperwork rules)
- [ ] French version (`strings.fr.js` + translated rule bodies, reviewed)
- [ ] EV incentive eligibility notes by province of registration
- [ ] Luxury-surcharge calculation; registration-fee proration and
      municipal tax by city, once verified
- [ ] Rule re-verification cadence: 30-minute re-checks Dec 15 and
      Mar 15 (ahead of Jan 1 fee/threshold and Apr 1 tax changes) +
      quarterly pass; click every source URL, confirm rates/fees/permits,
      bump verifiedDate only for rules actually re-checked, changelog
      every change. Site auto-banners when rules are >100 days unchecked.
- [ ] Accessibility pass and route landing pages for search
- [ ] Issue templates for rule corrections with source links
- [ ] Appointment planner (no personal data): "book by" deadline from
      delivery date, deep links to official booking pages (SAAQ,
      ServiceOntario, inspection centres), what-to-have-ready list, and a
      locally generated calendar (.ics) reminder. Actual booking on a
      user's behalf is out of scope for the open-source tool: registries
      and inspection shops have no shared booking API, booking needs
      personal data (name, licence, VIN), and that would break the
      no-personal-data design and BYOP eligibility. Partner/affiliate
      booking, if it ever exists, belongs to a later monetized service,
      kept separate from this project.

## BYOP history plan (Labelbox)

Build genuinely, in public once the owner approves a repository: real
incremental commits as routes/features land, tagged releases, open
issues from this roadmap, and actual use. Submit only after there is
real commit history and use to show — never backdated, padded, or faked.
Keep the project personally owned (no company ownership) while BYOP
eligibility matters, and disclose monetization intent if asked.
