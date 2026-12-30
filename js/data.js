/*
This Source Code Form is subject to the terms of the Mozilla Public
License, v. 2.0. If a copy of the MPL was not distributed with this
file, You can obtain one at https://mozilla.org/MPL/2.0/.
*/
/*
 * data.js — routes composed from the per-province modules in
 * provinces.js: origin steps (dealer tax, paperwork, transit permit)
 * + destination steps (registration tax, inspection, documents, fees,
 * deadlines, insurance, winter tires, EV notes) + one generic
 * get-it-in-writing step. Adding a province means adding a module in
 * provinces.js, not rewriting pages.
 *
 * Destinations: Quebec, Ontario, British Columbia, Alberta.
 * Origins: Ontario, Quebec, Nova Scotia, British Columbia, Alberta
 * (any origin except the destination itself). Dealer purchases only.
 * General information only — not legal or tax advice.
 */
(function (global) {
  "use strict";

  var P = global.CPProvinces ||
    (typeof require !== "undefined" ? require("./provinces.js") : null);
  if (!P) throw new Error("provinces.js not loaded");

  function exampleFor(originCode, destCode) {
    if (originCode === "NS" && destCode === "QC") {
      return { price: 54977, dealerFees: 699, note: "Example: Dartmouth dealer car at $54,977 + $699 admin." };
    }
    if (originCode === "ON" && destCode === "QC") {
      return { price: 51988, dealerFees: 599, note: "Example: Ontario dealer car at $51,988 + $599 fees (illustrative fees — enter the real ones)." };
    }
    return { price: 40000, dealerFees: 499, note: "Example: $40,000 car + $499 dealer fees. Replace them with your car's." };
  }

  function writingStep(origin, dest) {
    var body = "Ask the dealer to state on the bill of sale: price, every fee itemized, delivery date, and exactly which tax they are charging and why.";
    if (dest.code === "QC") {
      body += " If they charge an amount as “QST”, you still owe QST to the SAAQ and must chase the dealer for the erroneous amount — Revenu Québec and the SAAQ will not refund it.";
    }
    if (origin.code === "QC") {
      body += " If QST is charged on a drive-out purchase, the bill of sale must show it itemized so you can claim the VD-60.R-V rebate.";
    }
    if (origin.code === "BC") {
      body += " If BC PST is exempt under FIN 440, the bill of sale should say so, and you should keep a copy of the signed certificate.";
    }
    /* The Quebec original cited Revenu Québec; keep that. */
    var source = dest.code === "QC" ? P.sources.revenuQst : P.sources.craGi119;
    return P.step("before-pay", "Get the tax treatment in writing from the dealer",
      body, source, "confirm");
  }

  function buildRoute(originCode, destCode) {
    var origin = P.provinces[originCode];
    var dest = P.provinces[destCode];
    if (!origin || !dest || !dest.destination || originCode === destCode) return null;
    var d = dest.destination;
    var steps = origin.origin.steps(dest)
      .concat([writingStep(origin, dest)])
      .concat(d.steps(origin));
    /* Checklist order is phase order; within a phase, origin steps
       first, then the writing step, then destination steps. The
       phase filter in app.js preserves this array order. */
    return {
      id: originCode.toLowerCase() + "-" + destCode.toLowerCase(),
      label: origin.name + " → " + dest.name,
      origin: origin.name,
      destination: dest.name,
      originCode: originCode,
      destinationCode: destCode,
      example: exampleFor(originCode, destCode),
      costs: {
        inspection: d.inspection,
        registration: d.registration,
        permit: origin.origin.permit,
        winterTires: d.winterTires,
      },
      destinationModule: d,
      steps: steps,
    };
  }

  var ROUTES = {};
  P.destinationCodes.forEach(function (destCode) {
    P.originCodes.forEach(function (originCode) {
      var route = buildRoute(originCode, destCode);
      if (route) ROUTES[route.id] = route;
    });
  });

  var PHASES = [
    { id: "before-pay", title: "Before you pay" },
    { id: "before-drive", title: "Before you drive (or ship)" },
    { id: "after-arrive", title: "After you arrive" },
    { id: "registration", title: "Registration" },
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
      body: "You need insurance bound before driving. Compare quotes here. (Placeholder — no affiliate link yet.)",
    },
    {
      id: "shipping", phase: "before-drive",
      title: "Or ship it instead of driving",
      body: "If the permit window is too tight, compare car-shipping quotes for the trip home. (Placeholder — no affiliate link yet.)",
    },
  ];

  var api = {
    verifiedDate: P.verifiedDate,
    routes: ROUTES,
    buildRoute: buildRoute,
    phases: PHASES,
    affiliateSlots: AFFILIATE_SLOTS,
    sources: P.sources,
    destinationCodes: P.destinationCodes,
    originCodes: P.originCodes,
  };
  global.CPData = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
