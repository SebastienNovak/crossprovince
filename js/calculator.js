/*
This Source Code Form is subject to the terms of the Mozilla Public
License, v. 2.0. If a copy of the MPL was not distributed with this
file, You can obtain one at https://mozilla.org/MPL/2.0/.
*/
/*
 * calculator.js — pure all-in cost + financing math.
 * No DOM, no dependencies. Works in the browser (window.CPCalculator)
 * and in Node for tests (module.exports).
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

  var api = { calculate: calculate, monthlyPayment: monthlyPayment, round2: round2 };
  global.CPCalculator = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
