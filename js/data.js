/*
This Source Code Form is subject to the terms of the Mozilla Public
License, v. 2.0. If a copy of the MPL was not distributed with this
file, You can obtain one at https://mozilla.org/MPL/2.0/.
*/
/*
 * data.js — rules as data. Every rule carries an official source URL,
 * a last-verified date, and a confidence label:
 *   "verified"  = stated by the official source linked
 *   "estimate"  = a range we use for costing; no official price found
 *   "confirm"   = depends on your situation; confirm in writing
 *
 * Verified 2026-12-29 against SAAQ, Revenu Québec, CRA, ServiceOntario
 * (Ontario.ca), Access Nova Scotia (novascotia.ca) and Québec.ca.
 * General information only — not legal or tax advice.
 */
(function (global) {
  "use strict";

  var VERIFIED = "2026-12-29";

  var SRC = {
    craGi119: {
      label: "CRA GI-119 — place-of-supply rule for motor vehicles",
      url: "https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/gi-119/harmonized-sales-tax-new-place-supply-rule-sales-specified-motor-vehicles.html",
    },
    craRebate: {
      label: "CRA — rebate of the provincial part of HST (form GST495)",
      url: "https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/gst-hst-rebates/provincial-part-hst/eligibility.html",
    },
    revenuQst: {
      label: "Revenu Québec IN-624-V — GST/QST on road vehicles",
      url: "https://www.revenuquebec.ca/documents/en/publications/in/IN-624-V(2024-12).pdf",
    },
    saaqOutside: {
      label: "SAAQ — registering a vehicle from outside Québec",
      url: "https://saaq.gouv.qc.ca/en/vehicle-registration/vehicle-from-outside-quebec",
    },
    saaqInspection: {
      label: "SAAQ — vehicles required to undergo mechanical inspection",
      url: "https://saaq.gouv.qc.ca/en/vehicle-registration/vehicle-mechanical-inspection/vehicles-required-to-undergo-mechanical-inspections",
    },
    saaqFees: {
      label: "SAAQ — passenger vehicle registration cost (2026)",
      url: "https://saaq.gouv.qc.ca/en/saaq/rates-fines/vehicle-registration/cost-renewal/passenger-vehicles",
    },
    saaqInsurance: {
      label: "SAAQ — automobile insurance plan in brief ($50,000 minimum)",
      url: "https://saaq.gouv.qc.ca/en/traffic-accident/public-automobile-insurance-plan/in-brief",
    },
    saaqTransit: {
      label: "SAAQ — temporary registration certificate (transit)",
      url: "https://saaq.gouv.qc.ca/en/vehicle-registration/temporary-registration",
    },
    saaqLuxury: {
      label: "SAAQ — additional registration fee for luxury vehicles",
      url: "https://saaq.gouv.qc.ca/en/vehicle-registration/additional-registration-fee-luxury-vehicles",
    },
    winterTires: {
      label: "Québec.ca — winter tire requirements (Dec 1 to Mar 15)",
      url: "https://www.quebec.ca/en/transports/traffic-road-safety/winter-road-safety/requirements-for-winter-tires",
    },
    onPermit: {
      label: "Ontario.ca — Special Permit",
      url: "https://www.ontario.ca/page/special-permit",
    },
    onBillOfSale: {
      label: "Ontario.ca — buy or sell a used vehicle in Ontario",
      url: "https://www.ontario.ca/page/buy-or-sell-used-vehicle-ontario",
    },
    nsInTransit: {
      label: "Nova Scotia — In Transit Permit (1 day)",
      url: "https://novascotia.ca/sns/paal/rmv/paal274.asp",
    },
    nsTemporary: {
      label: "Nova Scotia — Temporary Permit (30 days)",
      url: "https://novascotia.ca/sns/paal/rmv/paal273.asp",
    },
  };

  function step(phase, title, body, source, confidence, when) {
    return {
      phase: phase, title: title, body: body, source: source,
      confidence: confidence, verifiedDate: VERIFIED, when: when || null,
    };
  }

  /* Quebec-side steps shared by every route into Quebec. */
  function quebecSteps(originName) {
    return [
      step("before-pay", "Understand the two tax paths before you sign",
        "Clean path: if the car is delivered to you in Quebec, or you register it in Quebec on or before 7 days after taking delivery in " + originName + " and the dealer keeps evidence (dated copy of your Quebec registration + bill of sale showing the delivery date), the dealer collects GST 5% only. QST 9.975% is then payable at the SAAQ when you register — retail dealers do not collect QST. " +
        "Late path: if you register in Quebec more than 7 days after delivery, or the dealer has no registration evidence, the dealer must collect the full " + originName + " HST, and QST is still due at the SAAQ. There is no general credit against QST for tax paid in another province; you may recover the provincial part of the HST later through a CRA rebate (form GST495) if conditions are met (removed within 30 days, used exclusively outside " + originName + ", Quebec tax paid). That is a cash-flow hit, not instant relief.",
        SRC.craGi119, "verified"),
      step("before-pay", "Get the tax treatment in writing from the dealer",
        "Ask the dealer to state on the bill of sale: price, every fee itemized, delivery date, and exactly which tax they are charging (GST 5% vs full HST) and why. If they charge an amount as “QST”, you still owe QST to the SAAQ and must chase the dealer for the erroneous amount — Revenu Québec and the SAAQ will not refund it.",
        SRC.revenuQst, "confirm"),
      step("before-pay", "Used car: QST may be charged on more than you paid",
        "For a used vehicle, QST is 9.975% on the greater of the agreed price or the SAAQ estimated value (average wholesale price minus $500). If the estimated value is higher than your price, budget QST on that higher amount. The calculator has an optional estimated-value field for this.",
        SRC.revenuQst, "verified", ["used"]),
      step("before-pay", "Call the SAAQ and confirm your document list",
        "SAAQ lists: Quebec driver's licence or official photo ID, sales contract/invoice, mechanical inspection certificate and the other province's registration certificate (used), or New Vehicle Information Statement / Certificate of Origin (new), and a weight certificate only if net weight is missing from the other documents. SAAQ advises calling 1-800-361-7620 first to confirm the list for your situation. Credit cards are not accepted at service outlets.",
        SRC.saaqOutside, "confirm"),
      step("before-drive", "Bind Quebec civil-liability insurance before driving",
        "Quebec law requires every vehicle owner to hold civil-liability insurance of at least $50,000 from a private insurer. Have the policy in place before the drive home or the inspection trip, and carry the insurance certificate, your licence and the registration/permit documents.",
        SRC.saaqInsurance, "verified", ["drive"]),
      step("after-arrive", "SAAQ mechanical inspection (used vehicles)",
        "Used vehicles from outside Quebec must undergo a mechanical inspection at a SAAQ-authorized inspection centre before being put into operation, and you present the certificate at registration. Buying from a dealer does not remove this. New vehicles do not need the inspection. SAAQ does not publish the inspection price — the calculator uses a $100–$150 estimate; get the centre's price when you book.",
        SRC.saaqInspection, "verified", ["used"]),
      step("after-arrive", "New vehicle: no mechanical inspection",
        "New vehicles are not required to undergo a mechanical inspection. Bring the New Vehicle Information Statement (Description du véhicule neuf) or Certificate of Origin to registration instead.",
        SRC.saaqInspection, "verified", ["new"]),
      step("after-arrive", "Winter tires in Quebec, Dec 1 to Mar 15",
        "Winter tires (mountain/snowflake pictogram, or studded) are mandatory on vehicles registered in Quebec from December 1 to March 15; the fine is $200–$300. Grace found in the official rules: 7 days from acquisition from a dealer (carry the bill of sale) and the validity of a temporary registration certificate up to 7 days. If the car does not come with winter tires, budget roughly $800–$1,500 for a set (estimate).",
        SRC.winterTires, "verified"),
      step("registration", "Register at the SAAQ and pay QST there",
        "Bring the documents above. QST 9.975% is generally collected by the SAAQ at registration. There is no general grace period for an existing Quebec resident buying out of province: register before operating the vehicle in Quebec (the 90-day rule is for people establishing residence in Quebec). If you used the clean tax path, send the dealer a dated copy of your Quebec registration within the 7-day window so they can keep their evidence.",
        SRC.saaqOutside, "verified"),
      step("registration", "Registration fees: budget a range, not a single number",
        "Verified 2026 components for a passenger vehicle: base annual total $217.41, registration administrative fee $10.60, new standard plate $2.70, plus a $30 public-transit contribution in served regions and a municipal vehicle-registration tax that varies (Montréal's published 2027 amount is $158.21). Whether the first registration is prorated was not confirmed. The calculator therefore uses a $230–$450 estimate range.",
        SRC.saaqFees, "estimate"),
      step("registration", "Possible luxury-vehicle surcharge",
        "A vehicle worth over $40,000, 7 years old or less, can attract an additional registration fee of 1% of the value over $40,000 at first registration and each renewal. Electric and plug-in hybrid vehicles are currently exempt on the $40,000–$75,000 portion; the threshold and EV exemption change on January 1, 2027. The calculator does not include this — check whether it applies to your car.",
        SRC.saaqLuxury, "confirm"),
      step("registration", "If you paid full HST: claim the provincial part back from CRA",
        "If the dealer charged full HST because of the late path, the provincial part may be recoverable with CRA form GST495 if the conditions are met (including removing the vehicle within 30 days and paying Quebec tax). Keep the bill of sale showing tax itemized, proof of QST paid, and your Quebec registration.",
        SRC.craRebate, "confirm", ["late-tax"]),
    ];
  }

  var ROUTES = {
    "ns-qc": {
      id: "ns-qc",
      label: "Nova Scotia → Quebec",
      origin: "Nova Scotia",
      destination: "Quebec",
      example: { price: 54977, dealerFees: 699, note: "Example: Dartmouth dealer car at $54,977 + $699 admin." },
      tax: { gstRate: 0.05, hstRate: 0.14, provincialPartRate: 0.09, qstRate: 0.09975 },
      costs: {
        inspection: { low: 100, high: 150, confidence: "estimate" },
        registration: { low: 230, high: 450, confidence: "estimate" },
        permit: { low: 13.20, high: 13.20, confidence: "verified", label: "NS In-Transit Permit (1 day)" },
        winterTires: { low: 800, high: 1500, confidence: "estimate" },
      },
      steps: [
        step("before-pay", "Nova Scotia HST is 14% — the clean path avoids the provincial part",
          "Nova Scotia HST has been 14% (5% federal + 9% provincial) since April 1, 2025. On the clean path the NS dealer collects GST 5% only and QST is paid at the SAAQ. On the late path the dealer collects 14% HST and the 9% provincial part is only recoverable later via CRA form GST495 (rebate = HST paid × 9/14) if conditions are met.",
          SRC.craGi119, "verified"),
        step("before-pay", "Get the Nova Scotia title paperwork",
          "For a used car from a licensed NS dealer: the signed Nova Scotia Certificate of Registration and/or the yellow Motor Vehicle Dealer Title Transfer (8E) form. For a new car: the New Vehicle Information Statement. The bill of sale should show the seller's HST number and the tax collected, itemized.",
          SRC.nsInTransit, "confirm"),
        step("before-drive", "Nova Scotia In-Transit Permit: $13.20, 24 hours, one move",
          "A non-resident moving a vehicle out of Nova Scotia to register it elsewhere can get an In-Transit Permit for $13.20 (no tax): valid 24 hours, one move only, not renewable, insurance information required, proof of purchase and destination required. A 30-day Temporary Permit also exists ($13.20) but requires a valid NS safety-inspection sticker. Warning: official pages describe use on Nova Scotia roads and do not confirm validity in New Brunswick or Quebec, and 24 hours is tight for Dartmouth to Montreal. Confirm with Access Nova Scotia and the SAAQ before relying on it — or ship the car.",
          SRC.nsInTransit, "confirm", ["drive"]),
      ].concat(quebecSteps("Nova Scotia")),
    },
    "on-qc": {
      id: "on-qc",
      label: "Ontario → Quebec",
      origin: "Ontario",
      destination: "Quebec",
      example: { price: 51988, dealerFees: 599, note: "Example: Ontario dealer car at $51,988 + $599 fees (illustrative fees — enter the real ones)." },
      tax: { gstRate: 0.05, hstRate: 0.13, provincialPartRate: 0.08, qstRate: 0.09975 },
      costs: {
        inspection: { low: 100, high: 150, confidence: "estimate" },
        registration: { low: 230, high: 450, confidence: "estimate" },
        permit: { low: 23.50, high: 23.50, confidence: "verified", label: "Ontario Special Permit (10 days)" },
        winterTires: { low: 800, high: 1500, confidence: "estimate" },
      },
      steps: [
        step("before-pay", "Ontario HST is 13% — the clean path avoids the provincial part",
          "On the clean path the Ontario dealer collects GST 5% only and QST is paid at the SAAQ. CRA's own example is this exact case (Ontario dealer, Quebec resident, registered in Quebec before/within 7 days of delivery). On the late path the dealer collects 13% HST and the 8% Ontario part is only recoverable later via CRA form GST495 if conditions are met.",
          SRC.craGi119, "verified"),
        step("before-pay", "Ontario dealer paperwork",
          "The bill of sale must include the VIN, make/year/power source, purchase price with taxes collected and the dealer's HST/GST number, dealer name/address/signature, your name/address, and the sale date, on dealer letterhead. A registered Ontario dealer is not required to provide a Used Vehicle Information Package (UVIP) — that is a private-sale requirement — but the history/lien information in it can still be worth asking about.",
          SRC.onBillOfSale, "verified"),
        step("before-drive", "Ontario Special Permit: $23.50, 10 days",
          "Ontario's Special Permit covers driving a newly purchased passenger vehicle through Ontario intending to register it in another jurisdiction: $23.50, valid 10 calendar days. Out-of-province residents must get it in person at a ServiceOntario centre, with ID, insurance company name and policy number, and the vehicle permit/ownership documents. Warning: the Ontario page authorizes driving in Ontario; it does not confirm Quebec recognizes it for the Quebec leg. Confirm with the SAAQ, and confirm the exact document set with ServiceOntario/the dealer before pickup.",
          SRC.onPermit, "confirm", ["drive"]),
      ].concat(quebecSteps("Ontario")),
    },
  };

  var PHASES = [
    { id: "before-pay", title: "Before you pay" },
    { id: "before-drive", title: "Before you drive (or ship)" },
    { id: "after-arrive", title: "After you arrive in Quebec" },
    { id: "registration", title: "Registration at the SAAQ" },
  ];

  /* Affiliate slots are placeholders only: no real URLs, no accounts. */
  var AFFILIATE_SLOTS = [
    {
      id: "history", phase: "before-pay",
      title: "Check the car's history before you commit",
      body: "A vehicle-history / lien report is the step to do before paying a deposit. (Placeholder — no affiliate link yet.)",
    },
    {
      id: "insurance", phase: "before-drive",
      title: "Get insurance quotes before you drive",
      body: "You need civil-liability insurance bound before driving. Compare quotes here. (Placeholder — no affiliate link yet.)",
    },
    {
      id: "shipping", phase: "before-drive",
      title: "Or ship it instead of driving",
      body: "If the permit window is too tight, compare car-shipping quotes for the trip home. (Placeholder — no affiliate link yet.)",
    },
  ];

  global.CPData = {
    verifiedDate: VERIFIED,
    routes: ROUTES,
    phases: PHASES,
    affiliateSlots: AFFILIATE_SLOTS,
    sources: SRC,
  };
})(typeof window !== "undefined" ? window : globalThis);
