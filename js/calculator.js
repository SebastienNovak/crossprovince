/*
This Source Code Form is subject to the terms of the Mozilla Public
License, v. 2.0. If a copy of the MPL was not distributed with this
file, You can obtain one at https://mozilla.org/MPL/2.0/.
*/
/*
 * calculator.js — pure all-in cost + financing math.
 * No DOM, no dependencies. Works in the browser (window.CPCalculator)
 * and in Node for tests (module.exports). calculateRoute() reads the
 * per-province rates from provinces.js (window.CPProvinces, or
 * require() in Node); calculate() is the original Quebec-only math.
 *
 * Tax assumptions (stated in the UI):
 * - Dealer tax (GST 5% on the clean path, or origin-province HST on the
 *   late-registration path) is calculated on (vehicle price + dealer fees).
 * - QST 9.975% is calculated on the greater of (price + dealer fees) and
 *   the optional SAAQ estimated value, because for a used vehicle QST
 *   applies to the greater of the agreed price or the estimated value.
 *   QST is NOT calculated on top of GST/HST.
 * - A possible CRA rebate of the provincial part of HST (late path) is
 *   conditional and delayed: the low end of the all-in range assumes it
 *   is received, the high end assumes it is not.
 * - Inspection/registration/permit/travel/winter tires are after-tax
 *   one-time costs.
 */
(function (global) {
  "use strict";

  function round2(n) {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  function monthlyPayment(principal, annualRatePct, termMonths) {
    if (principal <= 0 || termMonths <= 0) return 0;
    var r = annualRatePct / 100 / 12;
    if (r === 0) return principal / termMonths;
    return (principal * r) / (1 - Math.pow(1 + r, -termMonths));
  }

  /*
   * input: {
   *   price, dealerFees,
   *   dealerTaxRate,                 // 0.05 clean path; 0.13 ON / 0.14 NS late path
   *   qstRate,                       // 0.09975
   *   estimatedValue,                // optional SAAQ estimated value (used)
   *   rebateRate,                    // possible CRA provincial-part rebate, e.g. 0.08 / 0.09
   *   inspection: {low, high} | null,
   *   registration: {low, high},
   *   permit: {low, high} | null,
   *   travelOrShipping,              // user-entered
   *   winterTires: {low, high} | null,
   *   downPayment, annualRatePct, termMonths
   * }
   */
  function calculate(input) {
    var price = Math.max(0, Number(input.price) || 0);
    var dealerFees = Math.max(0, Number(input.dealerFees) || 0);
    var taxableBase = price + dealerFees;
    var dealerTax = taxableBase * (Number(input.dealerTaxRate) || 0);
    var estimatedValue = Math.max(0, Number(input.estimatedValue) || 0);
    var qstBase = Math.max(taxableBase, estimatedValue);
    var qst = qstBase * (Number(input.qstRate) || 0);
    var possibleRebate = taxableBase * (Number(input.rebateRate) || 0);
    var taxTotal = dealerTax + qst;

    function rangeOf(r) {
      if (!r) return { low: 0, high: 0 };
      return { low: Math.max(0, Number(r.low) || 0), high: Math.max(0, Number(r.high) || 0) };
    }
    var inspection = rangeOf(input.inspection);
    var registration = rangeOf(input.registration);
    var winterTires = rangeOf(input.winterTires);
    var permit = rangeOf(input.permit);
    var travel = Math.max(0, Number(input.travelOrShipping) || 0);

    var extrasLow = inspection.low + registration.low + winterTires.low + permit.low + travel;
    var extrasHigh = inspection.high + registration.high + winterTires.high + permit.high + travel;

    // Low end assumes the conditional rebate is received; high end does not.
    var allInLow = taxableBase + taxTotal + extrasLow - possibleRebate;
    var allInHigh = taxableBase + taxTotal + extrasHigh;

    var down = Math.max(0, Number(input.downPayment) || 0);
    var rate = Math.max(0, Number(input.annualRatePct) || 0);
    var term = Math.max(0, Math.round(Number(input.termMonths) || 0));

    function financing(allIn) {
      var principal = Math.max(0, allIn - down);
      var monthly = monthlyPayment(principal, rate, term);
      return {
        principal: round2(principal),
        monthly: round2(monthly),
        totalInterest: round2(Math.max(0, monthly * term - principal)),
        totalPaid: round2(down + monthly * term),
      };
    }

    return {
      price: round2(price),
      dealerFees: round2(dealerFees),
      taxableBase: round2(taxableBase),
      dealerTax: round2(dealerTax),
      qstBase: round2(qstBase),
      qst: round2(qst),
      taxTotal: round2(taxTotal),
      possibleRebate: round2(possibleRebate),
      inspection: inspection,
      registration: registration,
      winterTires: winterTires,
      permit: permit,
      travelOrShipping: round2(travel),
      extrasLow: round2(extrasLow),
      extrasHigh: round2(extrasHigh),
      allInLow: round2(allInLow),
      allInHigh: round2(allInHigh),
      financingLow: financing(allInLow),
      financingHigh: financing(allInHigh),
    };
  }

  /* ---------- Generalized route tax engine ----------
   * calculateRoute() covers every origin/destination pair in
   * provinces.js. calculate() above is the original Quebec-only math,
   * kept unchanged; calculateRoute() must reproduce it exactly for
   * Ontario/Nova Scotia -> Quebec (tests pin the Dartmouth example).
   *
   * Tax is modelled as labelled lines, never netted silently:
   *   dealer lines       collected by the dealer (GST / HST / QST
   *                      drive-out / BC PST without FIN 440)
   *   registration line  collected where you register (QST at the SAAQ,
   *                      Ontario 8% at ServiceOntario, BC PST at ICBC)
   *   rebate             a later, conditional claim (CRA GST495 or
   *                      Revenu Québec VD-60.R-V). The low end of the
   *                      all-in range assumes it is approved; the high
   *                      end assumes it is not. Up-front cash is the
   *                      high-end tax, and is reported separately.
   * "Not sure" on a question that changes up-front tax (the 7-day HST
   * rule, or the BC FIN 440 exemption) returns an alternate total at
   * equal rank instead of guessing.
   *
   * input: {
   *   origin, destination,           // province codes, e.g. "NS", "QC"
   *   price, dealerFees, estimatedValue (Quebec used-car QST base),
   *   condition: "used"|"new", fuel: "bev"|"phev"|"gas",
   *   transport: "drive"|"ship",
   *   taxAnswer: "yes"|"no"|"unsure", // 7-day / FIN 440 / QST-rebate
   *   inspection, registration, permit, winterTires: {low,high}|null,
   *   travelOrShipping, downPayment, annualRatePct, termMonths
   * }
   */
  function provincesData() {
    if (global.CPProvinces) return global.CPProvinces;
    if (typeof require !== "undefined") return require("./provinces.js");
    throw new Error("provinces.js not loaded");
  }

  function pct(rate) {
    var s = (rate * 100).toFixed(3).replace(/\.?0+$/, "");
    return s + "%";
  }

  /* BC PST cliff rate on the whole amount, by price band. */
  function bcPstRate(amount, isZev) {
    var tiers = provincesData().provinces.BC.pstTiers[isZev ? "zev" : "standard"];
    for (var i = 0; i < tiers.length; i++) {
      if (amount < tiers[i][0]) return tiers[i][1];
    }
    return tiers[tiers.length - 1][1];
  }

  /*
   * Where price + dealer fees sits in the BC PST cliff bands. The
   * band amount is the purchase price including dealer charges, so
   * fees alone can push a car into the next rate — on the whole
   * amount. feesCrossedThreshold: price alone was under a threshold
   * that price + fees reaches. amountToNextThreshold: headroom
   * before the next rate (null in the top band).
   */
  function bcPstBand(price, dealerFees, isZev) {
    var tiers = provincesData().provinces.BC.pstTiers[isZev ? "zev" : "standard"];
    var base = Math.max(0, Number(price) || 0) + Math.max(0, Number(dealerFees) || 0);
    var priceOnly = Math.max(0, Number(price) || 0);
    var nextThreshold = null;
    for (var i = 0; i < tiers.length; i++) {
      if (base < tiers[i][0] && isFinite(tiers[i][0])) {
        nextThreshold = tiers[i][0]; break;
      }
    }
    var crossed = null;
    for (var j = 0; j < tiers.length; j++) {
      if (priceOnly < tiers[j][0] && base >= tiers[j][0]) crossed = tiers[j][0];
    }
    return {
      base: round2(base),
      rate: bcPstRate(base, isZev),
      nextThreshold: nextThreshold,
      amountToNextThreshold: nextThreshold === null ? null : round2(nextThreshold - base),
      feesCrossedThreshold: crossed,
    };
  }

  function calculateRoute(input) {
    var P = provincesData().provinces;
    var origin = P[input.origin];
    var dest = P[input.destination];
    if (!origin || !dest || !dest.destination || origin.code === dest.code) {
      throw new Error("unsupported route: " + input.origin + " -> " + input.destination);
    }
    var price = Math.max(0, Number(input.price) || 0);
    var dealerFees = Math.max(0, Number(input.dealerFees) || 0);
    var base = price + dealerFees;
    var estimatedValue = Math.max(0, Number(input.estimatedValue) || 0);
    var qstBase = Math.max(base, estimatedValue);
    var isZev = input.fuel === "bev" || input.fuel === "phev";
    var ship = input.transport === "ship";
    var answer = input.taxAnswer || "unsure";

    function rangeOf(r) {
      if (!r) return { low: 0, high: 0 };
      return { low: Math.max(0, Number(r.low) || 0), high: Math.max(0, Number(r.high) || 0) };
    }
    var inspection = rangeOf(input.inspection);
    var registration = rangeOf(input.registration);
    var winterTires = rangeOf(input.winterTires);
    var permit = rangeOf(input.permit);
    var travel = Math.max(0, Number(input.travelOrShipping) || 0);
    /* Alberta's $200/year battery-electric tax: first year, in the
       all-in total, but not part of the purchase-tax total. */
    var evFee = dest.code === "AB" && input.fuel === "bev" ? P.AB.bevAnnualTax : 0;

    var extrasLow = inspection.low + registration.low + winterTires.low +
      permit.low + travel + evFee;
    var extrasHigh = inspection.high + registration.high + winterTires.high +
      permit.high + travel + evFee;

    /* One tax scenario. variant: "primary" | "alternate" (the
       miss-the-window / no-exemption total shown for "not sure"). */
    function scenario(variant) {
      var lines = []; /* {label, amount, kind: dealer|registration} */
      var rebate = 0;
      var rebateLabel = null;
      var mode;
      function dealer(label, amount) {
        lines.push({ label: label, amount: amount, kind: "dealer" });
      }
      function atRegistration(label, amount) {
        lines.push({ label: label, amount: amount, kind: "registration" });
      }
      var gst = base * 0.05;
      var bcPst = base * bcPstRate(base, isZev);
      var bcPstLabel = "BC PST " + pct(bcPstRate(base, isZev)) +
        (isZev ? " (zero-emission rate)" : "");

      if (ship) {
        /* Dealer delivers into the destination province: destination
           tax treatment applies at the dealer / registration. */
        mode = "delivered";
        if (dest.code === "ON") {
          dealer("Ontario HST 13% (dealer delivers in Ontario)", base * 0.13);
        } else if (dest.code === "QC") {
          dealer("GST 5% (dealer)", gst);
          atRegistration("QST 9.975% (at the SAAQ" +
            (qstBase > base ? ", on estimated value" : "") + ")", qstBase * P.QC.qstRate);
        } else if (dest.code === "BC") {
          dealer("GST 5% (dealer)", gst);
          atRegistration(bcPstLabel + " (at the Autoplan broker)", bcPst);
        } else { /* AB */
          dealer("GST 5% (dealer delivers in Alberta)", gst);
        }
      } else if (origin.taxSystem === "hst") {
        var late = variant === "alternate" || answer === "no";
        mode = late ? "late" : "clean";
        if (!late) {
          if (dest.code === "ON") {
            /* Only Nova Scotia -> Ontario reaches here. */
            dealer("Ontario HST 13% (dealer, registered within 7 days)", base * 0.13);
          } else {
            dealer("GST 5% (dealer)", gst);
            if (dest.code === "QC") {
              atRegistration("QST 9.975% (at the SAAQ" +
                (qstBase > base ? ", on estimated value" : "") + ")", qstBase * P.QC.qstRate);
            } else if (dest.code === "BC") {
              atRegistration(bcPstLabel + " (at the Autoplan broker)", bcPst);
            }
          }
        } else {
          dealer(origin.name + " HST " + pct(origin.hstRate) + " (dealer, late)",
            base * origin.hstRate);
          if (dest.code === "QC") {
            atRegistration("QST 9.975% (at the SAAQ" +
              (qstBase > base ? ", on estimated value" : "") + ")", qstBase * P.QC.qstRate);
            rebate = base * origin.provincialPartRate;
          } else if (dest.code === "BC") {
            atRegistration(bcPstLabel + " (at the Autoplan broker)", bcPst);
            rebate = base * origin.provincialPartRate;
          } else if (dest.code === "ON") {
            rebate = base * (origin.hstRate - 0.13); /* NS 14% -> ON 13% */
          } else { /* AB */
            rebate = base * origin.provincialPartRate;
          }
          rebateLabel = "Possible CRA rebate, form GST495 (later, if you qualify — low end only)";
        }
      } else if (origin.code === "QC") {
        /* Drive-out: QST up front, VD-60.R-V rebate later. */
        mode = "qst-drive-out";
        dealer("GST 5% (dealer)", gst);
        dealer("QST 9.975% (dealer, drive-out — rebated later if you qualify)",
          base * P.QC.qstRate);
        if (dest.code === "ON") {
          atRegistration("Ontario part of HST 8% (at ServiceOntario)", base * 0.08);
        } else if (dest.code === "BC") {
          atRegistration(bcPstLabel + " (at the Autoplan broker)", bcPst);
        }
        if (answer !== "no") {
          rebate = base * P.QC.qstRate;
          rebateLabel = "Possible QST rebate, form VD-60.R-V (later, if you qualify — low end only)";
        }
      } else if (origin.code === "BC") {
        var exempt = variant !== "alternate" && answer !== "no";
        mode = exempt ? "fin-440" : "bc-pst-upfront";
        dealer("GST 5% (dealer)", gst);
        if (!exempt) {
          dealer(bcPstLabel + " (dealer, no FIN 440 exemption)", bcPst);
        }
        if (dest.code === "QC") {
          atRegistration("QST 9.975% (at the SAAQ" +
            (qstBase > base ? ", on estimated value" : "") + ")", qstBase * P.QC.qstRate);
        } else if (dest.code === "ON") {
          atRegistration("Ontario part of HST 8% (at ServiceOntario)", base * 0.08);
        }
        /* dest AB: no registration tax */
      } else { /* Alberta origin: GST only, timing irrelevant */
        mode = "gst-only";
        dealer("GST 5% (dealer)", gst);
        if (dest.code === "QC") {
          atRegistration("QST 9.975% (at the SAAQ" +
            (qstBase > base ? ", on estimated value" : "") + ")", qstBase * P.QC.qstRate);
        } else if (dest.code === "ON") {
          atRegistration("Ontario part of HST 8% (at ServiceOntario)", base * 0.08);
        } else if (dest.code === "BC") {
          atRegistration(bcPstLabel + " (at the Autoplan broker)", bcPst);
        }
      }

      var taxUpfront = lines.reduce(function (sum, l) { return sum + l.amount; }, 0);
      var registrationTax = lines.reduce(function (sum, l) {
        return sum + (l.kind === "registration" ? l.amount : 0);
      }, 0);
      var dealerTax = taxUpfront - registrationTax;
      return {
        mode: mode,
        lines: lines.map(function (l) {
          return { label: l.label, amount: round2(l.amount), kind: l.kind };
        }),
        dealerTax: round2(dealerTax),
        registrationTax: round2(registrationTax),
        taxUpfront: round2(taxUpfront),
        possibleRebate: round2(rebate),
        rebateLabel: rebateLabel,
        taxNetLow: round2(taxUpfront - rebate),
        allInLow: round2(base + taxUpfront + extrasLow - rebate),
        allInHigh: round2(base + taxUpfront + extrasHigh),
      };
    }

    var primary = scenario("primary");

    /* "Not sure" gets both totals where the answer changes up-front
       tax: the 7-day HST rule and the FIN 440 exemption. */
    var alternate = null;
    if (!ship && answer === "unsure" &&
        (origin.taxSystem === "hst" || origin.code === "BC")) {
      var alt = scenario("alternate");
      alternate = {
        label: origin.taxSystem === "hst"
          ? "Registered after 7 days"
          : "Without the FIN 440 exemption",
        mode: alt.mode,
        taxUpfront: alt.taxUpfront,
        possibleRebate: alt.possibleRebate,
        allInLow: alt.allInLow,
        allInHigh: alt.allInHigh,
      };
    }

    var down = Math.max(0, Number(input.downPayment) || 0);
    var rate = Math.max(0, Number(input.annualRatePct) || 0);
    var term = Math.max(0, Math.round(Number(input.termMonths) || 0));
    function financing(allIn) {
      var principal = Math.max(0, allIn - down);
      var monthly = monthlyPayment(principal, rate, term);
      return {
        principal: round2(principal),
        monthly: round2(monthly),
        totalInterest: round2(Math.max(0, monthly * term - principal)),
        totalPaid: round2(down + monthly * term),
      };
    }

    if (alternate) {
      alternate.financingLow = financing(alternate.allInLow);
      alternate.financingHigh = financing(alternate.allInHigh);
    }

    return {
      origin: origin.code,
      destination: dest.code,
      price: round2(price),
      dealerFees: round2(dealerFees),
      taxableBase: round2(base),
      qstBase: round2(qstBase),
      mode: primary.mode,
      taxLines: primary.lines,
      dealerTax: primary.dealerTax,
      registrationTax: primary.registrationTax,
      taxUpfront: primary.taxUpfront,
      taxTotal: primary.taxUpfront,
      possibleRebate: primary.possibleRebate,
      rebateLabel: primary.rebateLabel,
      taxNetLow: primary.taxNetLow,
      bcPstRate: dest.code === "BC" || origin.code === "BC"
        ? bcPstRate(base, isZev) : null,
      evFee: round2(evFee),
      inspection: inspection,
      registration: registration,
      winterTires: winterTires,
      permit: permit,
      travelOrShipping: round2(travel),
      extrasLow: round2(extrasLow),
      extrasHigh: round2(extrasHigh),
      allInLow: primary.allInLow,
      allInHigh: primary.allInHigh,
      alternate: alternate,
      /* Cash due where you register: registration tax + fees (+ the
         Alberta BEV tax). Dealer tax is paid at purchase. */
      cashAtRegistrationLow: round2(primary.registrationTax + registration.low + evFee),
      cashAtRegistrationHigh: round2(primary.registrationTax + registration.high + evFee),
      financingLow: financing(primary.allInLow),
      financingHigh: financing(primary.allInHigh),
    };
  }

  var api = {
    calculate: calculate,
    calculateRoute: calculateRoute,
    bcPstRate: bcPstRate,
    bcPstBand: bcPstBand,
    monthlyPayment: monthlyPayment,
    round2: round2,
  };
  global.CPCalculator = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
