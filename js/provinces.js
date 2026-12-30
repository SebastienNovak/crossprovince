/*
This Source Code Form is subject to the terms of the Mozilla Public
License, v. 2.0. If a copy of the MPL was not distributed with this
file, You can obtain one at https://mozilla.org/MPL/2.0/.
*/
/*
 * provinces.js — one module per province. Each province carries:
 *   destination: registration tax, inspection, documents, fees,
 *                deadlines, insurance minimum, winter tires, EV notes
 *   origin:      dealer tax behaviour and the transit permit
 * Every rule carries an official source URL, a last-verified date and
 * a confidence label:
 *   "verified"  = stated by the official source linked
 *   "estimate"  = a range we use for costing; no official price found
 *   "confirm"   = depends on your situation; confirm in writing
 *
 * Verified 2026-12-29 against SAAQ, Revenu Québec, CRA, Ontario.ca,
 * novascotia.ca, Québec.ca, BC government / ICBC and Alberta.ca.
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
    evap: {
      label: "Transport Canada — Electric Vehicle Affordability Program",
      url: "https://tc.canada.ca/en/road-transportation/innovative-technologies/electric-vehicles/electric-vehicle-affordability-program/overview",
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
    qcWinterTires: {
      label: "Québec.ca — winter tire requirements (Dec 1 to Mar 15)",
      url: "https://www.quebec.ca/en/transports/traffic-road-safety/winter-road-safety/requirements-for-winter-tires",
    },
    onRegister: {
      label: "Ontario.ca — register an out-of-province vehicle in Ontario",
      url: "https://www.ontario.ca/page/register-out-province-vehicle-ontario",
    },
    onSafety: {
      label: "Ontario.ca — Safety Standards Certificate",
      url: "https://www.ontario.ca/page/safety-standards-certificate",
    },
    onRst: {
      label: "Ontario.ca — Retail Sales Tax (private sales)",
      url: "https://www.ontario.ca/document/retail-sales-tax",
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
    bcPst308: {
      label: "BC Bulletin PST 308 — PST on vehicles",
      url: "https://www2.gov.bc.ca/assets/gov/taxes/sales-taxes/publications/pst-308-vehicles.pdf",
    },
    bcPst309: {
      label: "BC Bulletin PST 309 — PST and non-residents (FIN 440)",
      url: "https://www2.gov.bc.ca/assets/gov/taxes/sales-taxes/publications/pst-309-non-residents.pdf",
    },
    icbcImporting: {
      label: "ICBC — importing a vehicle into B.C.",
      url: "https://www.icbc.com/vehicle-registration/buy-vehicle/Importing-a-vehicle-into-B-C",
    },
    icbcTop: {
      label: "ICBC — buying insurance / Temporary Operation Permit",
      url: "https://www.icbc.com/insurance/buy-renew-cancel/buy-or-renew",
    },
    bcWinterTires: {
      label: "BC government — winter tire and chain-up routes",
      url: "https://www2.gov.bc.ca/gov/content/transportation/driving-and-cycling/traveller-information/seasonal/winter-driving/winter-tire-and-chain-up-routes",
    },
    abRegister: {
      label: "Alberta.ca — register a vehicle",
      url: "https://www.alberta.ca/register-vehicle",
    },
    abInspection: {
      label: "Alberta.ca — out-of-province vehicle inspections",
      url: "https://www.alberta.ca/out-of-province-vehicle-inspections",
    },
    abTaxes: {
      label: "Alberta.ca — taxes and levies overview (no PST; EV tax)",
      url: "https://www.alberta.ca/taxes-levies-overview",
    },
    abPlates: {
      label: "Alberta.ca — licence plates and in-transit permits",
      url: "https://www.alberta.ca/licence-plates",
    },
  };

  function step(phase, title, body, source, confidence, when) {
    return {
      phase: phase, title: title, body: body, source: source,
      confidence: confidence, verifiedDate: VERIFIED, when: when || null,
    };
  }

  /* ---------------- Quebec destination (original MVP text) ---------------- */
  function quebecDestinationSteps(origin) {
    var originName = origin.name;
    var hstOrigin = origin.taxSystem === "hst";
    var steps = [];
    if (hstOrigin) {
      steps.push(step("before-pay", "Understand the two tax paths before you sign",
        "Clean path: if the car is delivered to you in Quebec, or you register it in Quebec on or before 7 days after taking delivery in " + originName + " and the dealer keeps evidence (dated copy of your Quebec registration + bill of sale showing the delivery date), the dealer collects GST 5% only. QST 9.975% is then payable at the SAAQ when you register — retail dealers do not collect QST. " +
        "Late path: if you register in Quebec more than 7 days after delivery, or the dealer has no registration evidence, the dealer must collect the full " + originName + " HST, and QST is still due at the SAAQ. There is no general credit against QST for tax paid in another province; you may recover the provincial part of the HST later through a CRA rebate (form GST495) if conditions are met (removed within 30 days, used exclusively outside " + originName + ", Quebec tax paid). That is a cash-flow hit, not instant relief.",
        SRC.craGi119, "verified"));
    } else if (origin.code === "BC") {
      steps.push(step("before-pay", "Tax: GST 5% at the dealer, QST 9.975% at the SAAQ",
        "A BC dealer charges GST 5%. BC PST is exempt if you sign the FIN 440 certificate (non-resident, vehicle for use outside BC, not registered in BC) or the dealer ships the car out of BC; without the exemption, BC PST is charged up front and Quebec gives no credit for it against QST. QST 9.975% is payable at the SAAQ when you register. The 7-day HST timing rule does not apply to a BC purchase — there is no HST to avoid.",
        SRC.bcPst309, "confirm"));
    } else {
      steps.push(step("before-pay", "Tax: GST 5% at the dealer, QST 9.975% at the SAAQ",
        "Alberta has no provincial sales tax, so an Alberta dealer charges GST 5% only. QST 9.975% is then payable at the SAAQ when you register — retail dealers do not collect QST. The 7-day HST timing rule does not apply to an Alberta purchase — there is no HST to avoid.",
        SRC.revenuQst, "verified"));
    }
    steps.push(step("before-pay", "Used car: QST may be charged on more than you paid",
      "For a used vehicle, QST is 9.975% on the greater of the agreed price or the SAAQ estimated value (average wholesale price minus $500). If the estimated value is higher than your price, budget QST on that higher amount. The calculator has an optional estimated-value field for this.",
      SRC.revenuQst, "verified", ["used"]));
    steps.push(step("before-pay", "Call the SAAQ and confirm your document list",
      "SAAQ lists: Quebec driver's licence or official photo ID, sales contract/invoice, mechanical inspection certificate and the other province's registration certificate (used), or New Vehicle Information Statement / Certificate of Origin (new), and a weight certificate only if net weight is missing from the other documents. SAAQ advises calling 1-800-361-7620 first to confirm the list for your situation. Credit cards are not accepted at service outlets.",
      SRC.saaqOutside, "confirm"));
    steps.push(step("before-drive", "Bind Quebec civil-liability insurance before driving",
      "Quebec law requires every vehicle owner to hold civil-liability insurance of at least $50,000 from a private insurer. Have the policy in place before the drive home or the inspection trip — or, if the dealer delivers the car, before registration and your first drive — and carry the insurance certificate, your licence and the registration/permit documents.",
      SRC.saaqInsurance, "verified", ["insurance"]));
    steps.push(step("after-arrive", "SAAQ mechanical inspection (used vehicles)",
      "Used vehicles from outside Quebec must undergo a mechanical inspection at a SAAQ-authorized inspection centre before being put into operation, and you present the certificate at registration. Buying from a dealer does not remove this. New vehicles do not need the inspection. SAAQ does not publish the inspection price — the calculator uses a $100–$150 estimate; get the centre's price when you book.",
      SRC.saaqInspection, "verified", ["used"]));
    steps.push(step("after-arrive", "New vehicle: no mechanical inspection",
      "New vehicles are not required to undergo a mechanical inspection. Bring the New Vehicle Information Statement (Description du véhicule neuf) or Certificate of Origin to registration instead.",
      SRC.saaqInspection, "verified", ["new"]));
    steps.push(step("after-arrive", "Winter tires in Quebec, Dec 1 to Mar 15",
      "Winter tires (mountain/snowflake pictogram, or studded) are mandatory on vehicles registered in Quebec from December 1 to March 15; the fine is $200–$300. Grace found in the official rules: 7 days from acquisition from a dealer (carry the bill of sale) and the validity of a temporary registration certificate up to 7 days. If the car does not come with winter tires, budget roughly $800–$1,500 for a set (estimate).",
      SRC.qcWinterTires, "verified"));
    steps.push(step("registration", "Register at the SAAQ and pay QST there",
      "Bring the documents above. QST 9.975% is generally collected by the SAAQ at registration. There is no general grace period for an existing Quebec resident buying out of province: register before operating the vehicle in Quebec (the 90-day rule is for people establishing residence in Quebec)." +
      (hstOrigin
        ? " If you used the clean tax path, send the dealer a dated copy of your Quebec registration within the 7-day window so they can keep their evidence."
        : ""),
      SRC.saaqOutside, "verified"));
    steps.push(step("registration", "Registration fees: budget a range, not a single number",
      "Verified 2026 components for a passenger vehicle: base annual total $217.41, registration administrative fee $10.60, new standard plate $2.70, plus a $30 public-transit contribution in served regions and a municipal vehicle-registration tax that varies (Montréal's published 2027 amount is $158.21). Whether the first registration is prorated was not confirmed. The calculator therefore uses a $230–$450 estimate range.",
      SRC.saaqFees, "estimate"));
    steps.push(step("registration", "Possible luxury-vehicle surcharge",
      "A vehicle worth over $40,000, 7 years old or less, can attract an additional registration fee of 1% of the value over $40,000 at first registration and each renewal. Electric and plug-in hybrid vehicles are currently exempt on the $40,000–$75,000 portion; the threshold and EV exemption change on January 1, 2027. The calculator does not include this — check whether it applies to your car.",
      SRC.saaqLuxury, "confirm"));
    if (hstOrigin) {
      steps.push(step("registration", "If you paid full HST: claim the provincial part back from CRA",
        "If the dealer charged full HST because of the late path, the provincial part may be recoverable with CRA form GST495 if the conditions are met (including removing the vehicle within 30 days and paying Quebec tax). Keep the bill of sale showing tax itemized, proof of QST paid, and your Quebec registration.",
        SRC.craRebate, "confirm", ["late-tax"]));
    }
    return steps;
  }

  /* ---------------- Ontario destination ---------------- */
  function ontarioDestinationSteps(origin) {
    var steps = [];
    var taxBody;
    if (origin.code === "NS") {
      taxBody = "Nova Scotia is an HST province, so timing decides the dealer tax. If the car is delivered to you in Ontario, or you register it in Ontario on or before 7 days after taking delivery in Nova Scotia and the dealer keeps evidence (dated copy of your Ontario registration + bill of sale showing the delivery date), the dealer collects Ontario HST 13% and nothing more is due at ServiceOntario. If you register after 7 days, the dealer collects Nova Scotia HST 14%, nothing is due at registration, and the 1% difference may be recoverable later with CRA form GST495 if conditions are met (including removing the vehicle within 30 days). Net tax is 13% either way if the rebate is approved — the late path is a cash-flow hit, not a saving.";
    } else if (origin.code === "QC") {
      taxBody = "If the Quebec dealer ships or delivers the car into Ontario, QST does not apply and the dealer collects Ontario HST 13%. If you drive it out of Quebec yourself, the dealer charges GST 5% plus QST 9.975% up front, ServiceOntario then collects the 8% Ontario part at registration, and the QST may be rebated by Revenu Québec (form VD-60.R-V) if the car leaves Quebec within 30 days, is used exclusively outside Quebec, and you keep proof. Net tax is 13% after the rebate, but cash out the door before the rebate is 22.975% of the price. Confirm the route in writing before you pay.";
    } else if (origin.code === "BC") {
      taxBody = "A BC dealer charges GST 5%. BC PST is exempt if you sign the FIN 440 certificate (non-resident, vehicle for use outside BC, not registered in BC) or the dealer ships the car out of BC. ServiceOntario then collects the 8% Ontario part of HST at registration, for 13% total. Without the FIN 440 exemption, BC PST is charged up front on top — Ontario gives no credit for it. Timing does not change the GST on a BC purchase.";
    } else {
      taxBody = "Alberta has no provincial sales tax, so the dealer charges GST 5% and ServiceOntario collects the 8% Ontario part of HST at registration: 13% total, whenever you register. Timing does not change the tax on an Alberta purchase.";
    }
    steps.push(step("before-pay", "Ontario tax on a dealer purchase: 13% total",
      taxBody +
      " Dealer purchases do not attract Ontario Retail Sales Tax (the 13% RST and the wholesale-value rule are private-sale rules), and the tax base is the taxable amount on the bill of sale. If any dealer ships or delivers the car into Ontario, that dealer collects Ontario HST 13% and nothing more is due at registration.",
      SRC.onRegister, origin.code === "QC" || origin.code === "BC" ? "confirm" : "verified"));
    steps.push(step("before-pay", "Documents and the 6-day deadline",
      "Register in person at ServiceOntario, within 6 days of the sale. Bring: ID, the bill of sale showing the seller's GST/HST number, proof of Ontario insurance (required before plates are issued), the previous registration, the Safety Standards Certificate, and the New Vehicle Information Statement if the car is new (ServiceOntario confirms the sale with the dealer). Confirm the exact list for your case before you travel.",
      SRC.onRegister, "confirm"));
    steps.push(step("before-drive", "Bind Ontario insurance before driving",
      "You need Ontario insurance in place before ServiceOntario will issue plates, and bound before you drive the car home. If the dealer delivers the car, bind it before registration and your first drive. Carry the insurance proof (pink slip), your licence and the permit/bill-of-sale documents on the trip.",
      SRC.onRegister, "verified", ["insurance"]));
    steps.push(step("after-arrive", "Safety Standards Certificate (DriveON)",
      "Registering an out-of-province vehicle in Ontario requires a Safety Standards Certificate from a DriveON inspection centre; it is valid for 36 days. The inspection price is not regulated — the calculator uses a $100–$200 estimate, so get the centre's price when you book. Whether a brand-new vehicle is exempt was not confirmed in the official pages checked: the cost is included above, so confirm in writing whether your new car needs one before paying for it.",
      SRC.onSafety, "confirm"));
    steps.push(step("after-arrive", "Winter tires: no Ontario mandate",
      "Ontario does not require winter tires by law, but insurers must offer a winter-tire discount. Ask your insurer about it; the calculator does not add a tire purchase for Ontario.",
      SRC.onRegister, "verified"));
    steps.push(step("registration", "Register at ServiceOntario: fees",
      "Plate plus permit is $59; permit only (transferring your own plates) is $32; validation is $0. The calculator uses the $32–$59 range. A green plate for an EV or plug-in hybrid costs the same. Any Ontario tax still owing (the 8% part, when the dealer collected GST only) is paid here.",
      SRC.onRegister, "verified"));
    steps.push(step("registration", "EV incentives: none from Ontario; federal EVAP may apply",
      "Ontario has no provincial EV incentive. The federal Electric Vehicle Affordability Program (from February 16, 2026) pays up to $5,000 for a new battery-electric vehicle and $2,500 for a new plug-in hybrid, generally only at a final transaction value of $50,000 or less unless the vehicle is Canadian-made. It is not included in the total — confirm eligibility and whether the dealer applies it at the point of sale.",
      SRC.evap, "confirm", ["zev"]));
    if (origin.code === "NS") {
      steps.push(step("registration", "If you paid Nova Scotia HST: claim the 1% back from CRA",
        "If the dealer charged 14% Nova Scotia HST on the late path, the 1% difference from Ontario's 13% may be recoverable with CRA form GST495 if the conditions are met (including removing the vehicle within 30 days). Keep the bill of sale showing tax itemized and your Ontario registration.",
        SRC.craRebate, "confirm", ["late-tax"]));
    }
    return steps;
  }

  /* ---------------- BC destination ---------------- */
  function bcDestinationSteps(origin) {
    var steps = [];
    steps.push(step("before-pay", "BC PST is due at registration — the rate jumps by price",
      "BC charges PST when you register at an Autoplan broker, at a cliff rate on the whole amount, set by the purchase price including dealer charges — in this calculator, price + dealer fees, so fees alone can push the car into the next rate band: under $55,000 → 7%; $55,000–$56,000 → 8%; $56,000–$57,000 → 9%; $57,000–$125,000 → 10%; $125,000–$150,000 → 15%; $150,000 and up → 20%. For a zero-emission vehicle (battery-electric, plug-in hybrid or hydrogen — not a regular hybrid) the first thresholds are higher until February 22, 2027: 7% under $75,000, then 8% and 9% in the next two $1,000 bands. The tax base is the depreciated purchase price — registering right after buying means the full price + dealer fees; the calculator does not depreciate by vehicle age. Confirm in writing, before you pay, the exact amount the rate band is set from and the rate applied. There is no used-EV PST exemption (it ended April 30, 2025), and BC gives no credit for HST or QST paid in another province — only BC tax previously paid counts.",
      SRC.bcPst308, "confirm"));
    var taxBody;
    if (origin.taxSystem === "hst") {
      taxBody = origin.name + " is an HST province, so timing decides the dealer tax. If the car is delivered to you in BC, or you register it in BC on or before 7 days after taking delivery in " + origin.name + " and the dealer keeps evidence (dated copy of your BC registration + bill of sale showing the delivery date), the dealer collects GST 5% only and BC PST is due at the Autoplan broker. If you register after 7 days, the dealer collects full " + origin.name + " HST and BC PST is still due in full — no credit. The provincial part of that HST may be recoverable later with CRA form GST495 if conditions are met (including removing the vehicle within 30 days and paying BC PST). That is a large cash-flow hit: on a $70,000 car from Ontario, registering late means about $5,600 more up front.";
    } else if (origin.code === "QC") {
      taxBody = "A Quebec dealer charges GST 5%. If you drive the car out of Quebec yourself, QST 9.975% is also charged up front and BC gives no credit for it against BC PST; the QST may be rebated by Revenu Québec (form VD-60.R-V) if the car leaves Quebec within 30 days, is used exclusively outside Quebec, and you keep proof. If the dealer ships the car to BC, QST does not apply. BC PST is due at the Autoplan broker either way. Confirm the route in writing before you pay.";
    } else {
      taxBody = "Alberta has no provincial sales tax, so the dealer charges GST 5% only, whenever you register. BC PST is then due at the Autoplan broker. The 7-day HST timing rule does not apply to an Alberta purchase.";
    }
    steps.push(step("before-pay", "Dealer tax before BC PST",
      taxBody, SRC.craGi119, origin.code === "QC" ? "confirm" : "verified"));
    steps.push(step("before-drive", "Insurance: Basic Autoplan, plus a binder to get home",
      "Basic Autoplan insurance (including $200,000 third-party liability) is mandatory in BC and is bought through the Autoplan broker at registration; the premium is quoted for you and your car, so it is not in the total. Before driving home, arrange an ICBC Binder for Owner's Interim Certificate (or equivalent interim coverage) together with the origin province's in-transit permit, and carry both. If the dealer delivers the car, you still buy Basic Autoplan at registration, before your first drive.",
      SRC.icbcImporting, "confirm", ["insurance"]));
    steps.push(step("after-arrive", "BC safety inspection (used vehicles)",
      "A used vehicle previously registered outside BC needs a safety inspection at a BC designated inspection facility before registration; bring the inspection report (form CVSE0013/14). New vehicles are exempt (bring the New Vehicle Information Statement) — the exact new/used boundary is worth confirming with the broker. The Alberta New West Partnership inspection exemption does not cover a BC resident buying from an Alberta dealer (it is a same-owner / new-resident rule), so budget for the inspection. The price is set by the facility — the calculator uses a $100–$200 estimate; get a quote when you book.",
      SRC.icbcImporting, "confirm", ["used"]));
    steps.push(step("after-arrive", "New vehicle: no BC safety inspection",
      "New vehicles are exempt from the BC safety inspection. Bring the New Vehicle Information Statement instead, and confirm the new/used boundary with the Autoplan broker if the car has been registered or driven as a demonstrator.",
      SRC.icbcImporting, "confirm", ["new"]));
    steps.push(step("after-arrive", "Winter tires on designated BC highways, Oct 1 to Apr 30",
      "Winter tires (M+S or three-peak mountain/snowflake marking, at least 3.5 mm of tread) are required on designated BC highways from October 1 to April 30. If the car does not come with suitable tires and you drive those routes, budget roughly $800–$1,500 for a set (estimate).",
      SRC.bcWinterTires, "verified"));
    steps.push(step("registration", "Register at an Autoplan broker: documents and fees",
      "Bring the vehicle and any plates, plus: previous registration (or the New Vehicle Information Statement if new), the original bill of sale, the inspection report for a used vehicle, and ID. The broker checks the VIN and odometer. Fees: registration $18 + plate $18 + annual licence $46–$142 by net weight — the calculator uses the $82–$178 range. BC PST and your Basic Autoplan premium are also paid here. Deadline: the 10-day newly-purchased rule and the 30-day moving-to-BC rule are both published — confirm which applies to you, and in any case meet the 7-day tax deadline if you bought in an HST province.",
      SRC.icbcImporting, "confirm"));
    if (origin.taxSystem === "hst") {
      steps.push(step("registration", "If you paid full HST: claim the provincial part back from CRA",
        "If the dealer charged full HST because of the late path, the provincial part may be recoverable with CRA form GST495 if the conditions are met (including removing the vehicle within 30 days and paying BC PST). Keep the bill of sale showing tax itemized, proof of BC PST paid, and your BC registration.",
        SRC.craRebate, "confirm", ["late-tax"]));
    }
    return steps;
  }

  /* ---------------- Alberta destination ---------------- */
  function albertaDestinationSteps(origin) {
    var steps = [];
    var taxBody;
    if (origin.taxSystem === "hst") {
      taxBody = origin.name + " is an HST province, so timing decides the dealer tax. If the car is delivered to you in Alberta, or you register it in Alberta on or before 7 days after taking delivery in " + origin.name + " and the dealer keeps evidence (dated copy of your Alberta registration + bill of sale showing the delivery date), the dealer collects GST 5% only. If you register after 7 days, the dealer collects full " + origin.name + " HST, and the provincial part may be recoverable later with CRA form GST495 if conditions are met (including removing the vehicle within 30 days and using it exclusively outside " + origin.name + "). Alberta itself charges no tax at registration, except the $200/year tax on battery-electric vehicles.";
    } else if (origin.code === "QC") {
      taxBody = "If the Quebec dealer ships the car to Alberta, the dealer charges GST 5% and QST does not apply. If you drive it out of Quebec yourself, GST 5% plus QST 9.975% are charged up front; the QST may be rebated by Revenu Québec (form VD-60.R-V) if the car leaves Quebec within 30 days, is used exclusively outside Quebec, and you keep proof. Alberta charges no tax at registration, except the $200/year tax on battery-electric vehicles. Confirm the route in writing before you pay.";
    } else if (origin.code === "BC") {
      taxBody = "A BC dealer charges GST 5%. BC PST is exempt if you sign the FIN 440 certificate (non-resident, vehicle for use outside BC, not registered in BC) or the seller ships the car out of BC. Without the exemption, BC PST is charged up front at the tiered vehicle rate and any refund is a separate claim — confirm in writing before you pay. Alberta charges no tax at registration, except the $200/year tax on battery-electric vehicles.";
    } else {
      taxBody = "The dealer charges GST 5%. Alberta has no provincial sales tax and charges no tax at registration, except the $200/year tax on battery-electric vehicles.";
    }
    steps.push(step("before-pay", "Alberta tax: GST 5%, no PST",
      taxBody, SRC.abTaxes, origin.code === "QC" || origin.code === "BC" ? "confirm" : "verified"));
    steps.push(step("before-drive", "Bind Alberta insurance before driving",
      "Alberta insurance is private: you need a policy with at least $200,000 third-party liability, in place before registration and bound before you drive the car home. If the dealer delivers the car, bind it before registration and your first drive. Carry the pink slip, your licence and the permit/bill-of-sale documents.",
      SRC.abRegister, "verified", ["insurance"]));
    steps.push(step("after-arrive", "Alberta Out of Province inspection (used vehicles)",
      "A used vehicle from outside Alberta needs an Out of Province inspection at a licensed facility: get the request form from a registry agent first, and return the certificate to the registry within 14 days (repairs, if any, within 10 days). A used car from a BC dealer is not exempt under the New West Partnership (that exemption is a same-owner rule). The price is set by the facility — the calculator uses a $100–$200 estimate; get a quote when you book.",
      SRC.abInspection, "confirm", ["used"]));
    steps.push(step("after-arrive", "New vehicle: inspection exemption to confirm",
      "A new vehicle bought within 90 days from a factory-authorized dealer, with the bill of sale, may be exempt from the Out of Province inspection; how mileage affects the exemption was not clear in the official pages checked. Confirm with a registry agent before assuming you can skip it. The calculator does not add an inspection cost for a new car.",
      SRC.abInspection, "confirm", ["new"]));
    steps.push(step("after-arrive", "Winter tires: no Alberta mandate",
      "Alberta does not require winter tires by law. The calculator does not add a tire purchase for Alberta.",
      SRC.abRegister, "verified"));
    steps.push(step("registration", "Register at a registry agent: documents and fees",
      "Register in person at a registry agent, with the vehicle in Alberta. Bring: bill of sale, proof of insurance (required before registration), ID, and the inspection certificate for a used vehicle. Fees for a passenger vehicle: $87 for one year plus a registry service charge of up to $15 — up to $102; the calculator uses the $87–$102 range. The registration deadline for an existing Alberta resident buying out of province was not confirmed in the official pages checked (90 days is the new-resident rule) — confirm with the registry agent, and meet the 7-day tax deadline if you bought in an HST province.",
      SRC.abRegister, "confirm"));
    steps.push(step("registration", "Battery-electric vehicles: $200/year Alberta EV tax",
      "Alberta charges a $200/year tax on battery-electric vehicles (hybrids and plug-in hybrids are excluded). The calculator includes the first year when the car is battery-electric. No Alberta EV purchase incentive was verified — confirm before counting on one; the federal EVAP incentive for new EVs may apply (see the federal program page).",
      SRC.abTaxes, "confirm", ["bev"]));
    if (origin.taxSystem === "hst") {
      steps.push(step("registration", "If you paid full HST: claim the provincial part back from CRA",
        "If the dealer charged full HST because of the late path, the provincial part may be recoverable with CRA form GST495 if the conditions are met (including removing the vehicle within 30 days). Keep the bill of sale showing tax itemized and your Alberta registration.",
        SRC.craRebate, "confirm", ["late-tax"]));
    }
    return steps;
  }

  /* ---------------- Origin steps ---------------- */
  function ontarioOriginSteps(destination) {
    var steps = [];
    if (destination.code === "QC") {
      steps.push(step("before-pay", "Ontario HST is 13% — the clean path avoids the provincial part",
        "On the clean path the Ontario dealer collects GST 5% only and QST is paid at the SAAQ. CRA's own example is this exact case (Ontario dealer, Quebec resident, registered in Quebec before/within 7 days of delivery). On the late path the dealer collects 13% HST and the 8% Ontario part is only recoverable later via CRA form GST495 if conditions are met.",
        SRC.craGi119, "verified"));
    }
    steps.push(step("before-pay", "Ontario dealer paperwork",
      "The bill of sale must include the VIN, make/year/power source, purchase price with taxes collected and the dealer's HST/GST number, dealer name/address/signature, your name/address, and the sale date, on dealer letterhead. A registered Ontario dealer is not required to provide a Used Vehicle Information Package (UVIP) — that is a private-sale requirement — but the history/lien information in it can still be worth asking about.",
      SRC.onBillOfSale, "verified"));
    steps.push(step("before-drive", "Ontario Special Permit: $23.50, 10 days",
      "Ontario's Special Permit covers driving a newly purchased passenger vehicle through Ontario intending to register it in another jurisdiction: $23.50, valid 10 calendar days. Out-of-province residents must get it in person at a ServiceOntario centre, with ID, insurance company name and policy number, and the vehicle permit/ownership documents. Warning: the Ontario page authorizes driving in Ontario; it does not confirm " + destination.name + " recognizes it for the " + destination.name + " leg. Confirm with " + destination.destination.officeWithArticle + ", and confirm the exact document set with ServiceOntario/the dealer before pickup.",
      SRC.onPermit, "confirm", ["drive"]));
    return steps;
  }

  function novaScotiaOriginSteps(destination) {
    var steps = [];
    if (destination.code === "QC") {
      steps.push(step("before-pay", "Nova Scotia HST is 14% — the clean path avoids the provincial part",
        "Nova Scotia HST has been 14% (5% federal + 9% provincial) since April 1, 2025. On the clean path the NS dealer collects GST 5% only and QST is paid at the SAAQ. On the late path the dealer collects 14% HST and the 9% provincial part is only recoverable later via CRA form GST495 (rebate = HST paid × 9/14) if conditions are met.",
        SRC.craGi119, "verified"));
    }
    steps.push(step("before-pay", "Get the Nova Scotia title paperwork",
      "For a used car from a licensed NS dealer: the signed Nova Scotia Certificate of Registration and/or the yellow Motor Vehicle Dealer Title Transfer (8E) form. For a new car: the New Vehicle Information Statement. The bill of sale should show the seller's HST number and the tax collected, itemized.",
      SRC.nsInTransit, "confirm"));
    steps.push(step("before-drive", "Nova Scotia In-Transit Permit: $13.20, 24 hours, one move",
      "A non-resident moving a vehicle out of Nova Scotia to register it elsewhere can get an In-Transit Permit for $13.20 (no tax): valid 24 hours, one move only, not renewable, insurance information required, proof of purchase and destination required. A 30-day Temporary Permit also exists ($13.20) but requires a valid NS safety-inspection sticker. Warning: official pages describe use on Nova Scotia roads and do not confirm validity in the provinces you cross or in " + destination.name + ", and 24 hours is tight for a long drive. Confirm with Access Nova Scotia and " + destination.destination.officeWithArticle + " before relying on it — or ship the car.",
      SRC.nsInTransit, "confirm", ["drive"]));
    return steps;
  }

  function quebecOriginSteps(destination) {
    return [
      step("before-pay", "Quebec drive-out: QST is charged up front, rebated later",
        "If you take delivery in Quebec and drive out, the dealer charges GST 5% plus QST 9.975% up front, and " + destination.name + " tax is still due on top. The QST may be rebated by Revenu Québec (form VD-60.R-V) if the car is taken out of Quebec within 30 days, is used exclusively outside Quebec, and you keep proof. If the dealer ships or delivers the car into " + destination.name + ", QST does not apply. Get which route applies, and the exact tax charged, in writing before you pay — this is a cash-flow difference of about 10% of the price.",
        SRC.revenuQst, "confirm"),
      step("before-pay", "Quebec dealer paperwork",
        "Get the sales contract/invoice showing price, every fee, delivery date and the tax charged itemized, plus the previous registration certificate for a used car or the New Vehicle Information Statement for a new car. You will need these for the temporary registration certificate and for registration in " + destination.name + ".",
        SRC.saaqOutside, "confirm"),
      step("before-drive", "SAAQ temporary registration certificate: 4 days",
        "A non-resident who acquires a vehicle in Quebec can get a temporary registration certificate valid 4 days, in person at an SAAQ service outlet, with ID and the sales contract, previous registration or New Vehicle Information Statement. The retail price was not confirmed in the official pages checked (a dealer booklet price of about $10.98 per certificate was found; the calculator uses that figure — confirm the price, whether a 10-day dealer certificate is available, and whether " + destination.name + " and the provinces you cross recognize the certificate, before relying on it). Insurance must be bound before driving.",
        SRC.saaqTransit, "confirm", ["drive"]),
      step("registration", "Claim the QST back from Revenu Québec (form VD-60.R-V)",
        "If you paid QST on a drive-out purchase, claim the rebate with form VD-60.R-V if the car left Quebec within 30 days, is used exclusively outside Quebec, and you can prove it. Keep the bill of sale showing QST itemized, proof of when the car left Quebec, and your " + destination.name + " registration. The low end of the total assumes this rebate is approved; the high end assumes it is not.",
        SRC.revenuQst, "confirm", ["qst-rebate"]),
    ];
  }

  function bcOriginSteps(destination) {
    return [
      step("before-pay", "BC PST exemption: sign FIN 440 before you pay",
        "A BC dealer charges GST 5%. BC PST is exempt if you are not a BC resident, the car is for use primarily outside BC, it will not be used in BC for a business purpose and will not be registered in BC — and you give the dealer a completed FIN 440 certificate of exemption before the sale. The exemption also applies if the seller ships the car out of BC and you make no use of it in BC. Without the exemption, BC PST is charged up front at the tiered vehicle rate (7% when price + dealer fees is under $55,000, higher above — confirm the band amount in writing), " + destination.name + " tax is still due, and any refund is a separate claim. Do not sign the bill of sale until the exemption is on it.",
        SRC.bcPst309, "confirm"),
      step("before-pay", "BC dealer paperwork",
        "Get the bill of sale showing price, every fee, delivery date and the tax charged itemized (GST, and PST exempt under FIN 440 if that is the route), plus the previous registration for a used car or the New Vehicle Information Statement for a new car. Keep a copy of the signed FIN 440.",
        SRC.bcPst308, "confirm"),
      step("before-drive", "ICBC Temporary Operation Permit: 1–15 days",
        "A Temporary Operation Permit (TOP), bought through an Autoplan broker, temporarily licenses and insures a vehicle for 1 to 15 days. The price, whether a non-resident buyer can be issued one for a drive out of BC, and whether " + destination.name + " and the provinces you cross recognize it were not confirmed in the official pages checked — the calculator uses a $25–$75 estimate. Confirm all three with an Autoplan broker and " + destination.destination.officeWithArticle + " before relying on it, and make sure insurance is bound for the whole trip.",
        SRC.icbcTop, "confirm", ["drive"]),
    ];
  }

  function albertaOriginSteps(destination) {
    return [
      step("before-pay", "Alberta dealer paperwork",
        "Get the bill of sale showing price, every fee, delivery date and GST 5% itemized (Alberta has no provincial sales tax), plus the previous registration for a used car or the New Vehicle Information Statement for a new car. You will need proof of ownership and insurance for the in-transit permit.",
        SRC.abRegister, "confirm"),
      step("before-drive", "Alberta in-transit permit: up to 7 days out of province",
        "An in-transit permit from a registry agent (or online with a verified Alberta.ca account) lets you move an unregistered vehicle: maximum 3 days within Alberta and 7 days out of province, $15 plus a registry service charge of up to $15 (up to $30 total). You need ID, proof of insurance and proof of ownership. Whether a non-resident can complete the online request, and whether " + destination.name + " and the provinces you cross recognize the permit, were not confirmed — confirm before relying on it. Insurance must be bound before driving.",
        SRC.abPlates, "confirm", ["drive"]),
    ];
  }

  /* ---------------- Province modules ---------------- */
  var PROVINCES = {
    QC: {
      code: "QC", name: "Quebec", taxSystem: "gst-qst",
      gstRate: 0.05, qstRate: 0.09975,
      destination: {
        office: "SAAQ", officeWithArticle: "the SAAQ",
        registrationPhaseTitle: "Registration at the SAAQ",
        registrationTaxLabel: "QST 9.975% (at the SAAQ)",
        inspection: { low: 100, high: 150, confidence: "estimate", appliesTo: "used", label: "SAAQ inspection (estimate)" },
        registration: { low: 230, high: 450, confidence: "estimate", label: "Quebec registration + plate (estimate)" },
        winterTires: { low: 800, high: 1500, confidence: "estimate" },
        winterHint: "Quebec requires winter tires from 1 December to 15 March. If you need to buy a set, $800 to $1,500 is added.",
        insuranceMin: "$50,000 civil liability",
        deadline: "Register before operating the vehicle in Quebec (no general grace period for an existing resident).",
        documents: ["Quebec licence or photo ID", "Sales contract/invoice", "Inspection certificate + other province's registration (used) or NVIS (new)"],
        evNotes: "Luxury surcharge exemption for EV/PHEV on the $40,000–$75,000 portion (changes Jan 1, 2027).",
        steps: quebecDestinationSteps,
      },
      origin: {
        permit: { low: 10.98, high: 10.98, confidence: "confirm", label: "SAAQ temporary registration, 4 days (price to confirm)" },
        steps: quebecOriginSteps,
      },
    },
    ON: {
      code: "ON", name: "Ontario", taxSystem: "hst",
      gstRate: 0.05, hstRate: 0.13, provincialPartRate: 0.08,
      destination: {
        office: "ServiceOntario", officeWithArticle: "ServiceOntario",
        registrationPhaseTitle: "Registration at ServiceOntario",
        registrationTaxLabel: "Ontario part of HST 8% (at ServiceOntario)",
        inspection: { low: 100, high: 200, confidence: "estimate", appliesTo: "all", label: "Safety Standards Certificate, DriveON (estimate)" },
        registration: { low: 32, high: 59, confidence: "verified", label: "Ontario plate + permit ($59; permit only $32)" },
        winterTires: null,
        winterHint: null,
        insuranceMin: "Ontario insurance proof required before plates",
        deadline: "Register within 6 days of the sale.",
        documents: ["ID", "Bill of sale (seller GST/HST number)", "Ontario insurance proof", "Previous registration", "Safety Standards Certificate", "NVIS if new"],
        evNotes: "No Ontario EV incentive; federal EVAP may apply to a new EV (not in total). Green plate same cost.",
        steps: ontarioDestinationSteps,
      },
      origin: {
        permit: { low: 23.50, high: 23.50, confidence: "verified", label: "Ontario Special Permit (10 days)" },
        steps: ontarioOriginSteps,
      },
    },
    NS: {
      code: "NS", name: "Nova Scotia", taxSystem: "hst",
      gstRate: 0.05, hstRate: 0.14, provincialPartRate: 0.09,
      destination: null, /* not a destination in this stage */
      origin: {
        permit: { low: 13.20, high: 13.20, confidence: "verified", label: "NS In-Transit Permit (1 day)" },
        steps: novaScotiaOriginSteps,
      },
    },
    BC: {
      code: "BC", name: "British Columbia", taxSystem: "gst-pst",
      gstRate: 0.05,
      /* Cliff rate on the whole amount, by price band [under, rate]. */
      pstTiers: {
        standard: [[55000, 0.07], [56000, 0.08], [57000, 0.09], [125000, 0.10], [150000, 0.15], [Infinity, 0.20]],
        zev: [[75000, 0.07], [76000, 0.08], [77000, 0.09], [125000, 0.10], [150000, 0.15], [Infinity, 0.20]],
        zevThresholdsUntil: "2027-02-22",
        source: SRC.bcPst308, confidence: "verified", verifiedDate: VERIFIED,
      },
      destination: {
        office: "ICBC Autoplan broker", officeWithArticle: "an ICBC Autoplan broker",
        registrationPhaseTitle: "Registration at an Autoplan broker",
        registrationTaxLabel: "BC PST (at the Autoplan broker)",
        inspection: { low: 100, high: 200, confidence: "estimate", appliesTo: "used", label: "BC safety inspection (estimate)" },
        registration: { low: 82, high: 178, confidence: "verified", label: "BC registration + plate + annual licence ($18 + $18 + $46–$142)" },
        winterTires: { low: 800, high: 1500, confidence: "estimate" },
        winterHint: "BC requires winter tires on designated highways from 1 October to 30 April. If you need to buy a set, $800 to $1,500 is added.",
        insuranceMin: "Basic Autoplan incl. $200,000 third-party liability (premium quoted, not in total)",
        deadline: "10-day newly-purchased vs 30-day moving-to-BC rule: confirm which applies; meet the 7-day tax deadline from an HST province.",
        documents: ["Vehicle + any plates", "Previous registration or NVIS", "Original bill of sale", "Inspection report CVSE0013/14 (used)", "ID"],
        evNotes: "ZEV PST thresholds 75/76/77k until 2027-02-22; no used-EV PST exemption (ended 2025-04-30).",
        steps: bcDestinationSteps,
      },
      origin: {
        permit: { low: 25, high: 75, confidence: "estimate", label: "ICBC Temporary Operation Permit, 1–15 days (estimate)" },
        steps: bcOriginSteps,
      },
    },
    AB: {
      code: "AB", name: "Alberta", taxSystem: "gst-only",
      gstRate: 0.05, bevAnnualTax: 200,
      destination: {
        office: "Alberta registry agent", officeWithArticle: "an Alberta registry agent",
        registrationPhaseTitle: "Registration at a registry agent",
        registrationTaxLabel: null,
        inspection: { low: 100, high: 200, confidence: "estimate", appliesTo: "used", label: "Alberta Out of Province inspection (estimate)" },
        registration: { low: 87, high: 102, confidence: "verified", label: "Alberta registration, 1 year ($87 + up to $15)" },
        winterTires: null,
        winterHint: null,
        insuranceMin: "Private insurance, at least $200,000 third-party liability, before registration",
        deadline: "Existing-resident deadline to confirm in writing (90 days is the new-resident rule).",
        documents: ["Bill of sale", "Insurance proof", "ID", "Inspection certificate (used)"],
        evNotes: "BEV tax $200/year (hybrids excluded); no Alberta EV incentive verified.",
        steps: albertaDestinationSteps,
      },
      origin: {
        permit: { low: 15, high: 30, confidence: "verified", label: "Alberta in-transit permit (up to $30)" },
        steps: albertaOriginSteps,
      },
    },
  };

  var api = {
    verifiedDate: VERIFIED,
    sources: SRC,
    provinces: PROVINCES,
    destinationCodes: ["QC", "ON", "BC", "AB"],
    originCodes: ["ON", "QC", "NS", "BC", "AB"],
    step: step,
  };
  global.CPProvinces = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
