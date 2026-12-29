/* Run: node tests/calculator.test.js  (no dependencies) */
"use strict";
const assert = require("node:assert");
const { calculate, monthlyPayment } = require("../js/calculator.js");

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log("ok - " + name);
}
function near(actual, expected, tol, label) {
  assert.ok(
    Math.abs(actual - expected) <= (tol || 0.01),
    `${label}: expected ${expected}, got ${actual}`
  );
}

// Dartmouth example: $54,977 + $699 admin, QC tax GST 5% + QST 9.975%
// on price+fees = $55,676. GST = 2,783.80; QST = 5,553.68 (55,676*0.09975
// = 5,553.681); tax total = 8,337.48. Before extras: 64,013.48.
check("Dartmouth tax math", () => {
  const r = calculate({
    price: 54977, dealerFees: 699, dealerTaxRate: 0.05, qstRate: 0.09975,
    inspection: { low: 100, high: 150 },
    registration: { low: 100, high: 300 },
    travelOrShipping: 0, winterTires: null, permit: null,
    downPayment: 0, annualRatePct: 0, termMonths: 0,
  });
  near(r.taxableBase, 55676, 0.01, "taxableBase");
  near(r.dealerTax, 2783.80, 0.01, "dealerTax (GST)");
  near(r.qst, 5553.68, 0.01, "qst");
  near(r.taxTotal, 8337.48, 0.01, "taxTotal");
  near(r.allInLow, 64013.48 + 200, 0.01, "allInLow");
  near(r.allInHigh, 64013.48 + 450, 0.01, "allInHigh");
});

check("QST is not charged on GST (combined 14.975%, not compounded)", () => {
  const r = calculate({
    price: 10000, dealerFees: 0, dealerTaxRate: 0.05, qstRate: 0.09975,
    travelOrShipping: 0, downPayment: 0, annualRatePct: 0, termMonths: 0,
  });
  near(r.taxTotal, 1497.50, 0.01, "taxTotal");
  near(r.allInLow, 11497.50, 0.01, "allIn");
});

check("range extras: winter tires + travel widen low-high", () => {
  const r = calculate({
    price: 20000, dealerFees: 500, dealerTaxRate: 0.05, qstRate: 0.09975,
    inspection: { low: 100, high: 150 },
    registration: { low: 100, high: 300 },
    travelOrShipping: 400,
    winterTires: { low: 800, high: 1500 },
    permit: { low: 0, high: 50 },
    downPayment: 0, annualRatePct: 0, termMonths: 0,
  });
  // base 20,500 + tax 3,069.875 = 23,569.88; extras low 1,400 high 2,400
  near(r.allInLow, 23569.88 + 1400, 0.02, "allInLow");
  near(r.allInHigh, 23569.88 + 2400, 0.02, "allInHigh");
});

check("monthly payment: $10,000 at 12% over 12 months = $888.49", () => {
  near(monthlyPayment(10000, 12, 12), 888.49, 0.01, "monthly");
});

check("monthly payment: 0% is principal/term", () => {
  near(monthlyPayment(12000, 0, 12), 1000, 0.01, "monthly0");
});

check("financing totals: interest + total paid consistent", () => {
  const r = calculate({
    price: 54977, dealerFees: 699, dealerTaxRate: 0.05, qstRate: 0.09975,
    inspection: { low: 100, high: 150 },
    registration: { low: 100, high: 300 },
    travelOrShipping: 600, winterTires: null, permit: null,
    downPayment: 0, annualRatePct: 7.99, termMonths: 84,
  });
  const f = r.financingLow;
  near(f.principal, r.allInLow, 0.01, "principal");
  near(f.totalPaid, f.monthly * 84, 1.0, "totalPaid vs monthly*term");
  near(f.totalInterest, f.totalPaid - f.principal, 1.0, "interest");
  assert.ok(f.monthly > 900 && f.monthly < 1150, "monthly in sane range: " + f.monthly);
  assert.ok(r.financingHigh.monthly >= f.monthly, "high monthly >= low monthly");
});

check("down payment reduces principal, not tax", () => {
  const base = {
    price: 30000, dealerFees: 0, dealerTaxRate: 0.05, qstRate: 0.09975,
    travelOrShipping: 0, annualRatePct: 5, termMonths: 60,
  };
  const a = calculate({ ...base, downPayment: 0 });
  const b = calculate({ ...base, downPayment: 5000 });
  near(a.taxTotal, b.taxTotal, 0.01, "tax unchanged");
  near(a.financingLow.principal - b.financingLow.principal, 5000, 0.01, "principal diff");
});

check("garbage / empty inputs do not produce NaN", () => {
  const r = calculate({});
  for (const [k, v] of Object.entries(r)) {
    if (typeof v === "number") assert.ok(Number.isFinite(v), k + " finite");
  }
  near(r.allInLow, 0, 0.01, "empty allIn");
});


check("late path ON: 13% HST + QST, low end assumes 8% rebate", () => {
  const r = calculate({
    price: 30000, dealerFees: 0, dealerTaxRate: 0.13, qstRate: 0.09975,
    rebateRate: 0.08, travelOrShipping: 0,
    downPayment: 0, annualRatePct: 0, termMonths: 0,
  });
  near(r.dealerTax, 3900, 0.01, "HST 13%");
  near(r.qst, 2992.50, 0.01, "QST");
  near(r.possibleRebate, 2400, 0.01, "rebate 8%");
  near(r.allInHigh, 30000 + 3900 + 2992.50, 0.01, "allInHigh no rebate");
  near(r.allInLow, 30000 + 3900 + 2992.50 - 2400, 0.01, "allInLow with rebate");
});

check("used QST base: estimated value above price wins", () => {
  const r = calculate({
    price: 20000, dealerFees: 0, dealerTaxRate: 0.05, qstRate: 0.09975,
    estimatedValue: 24000, travelOrShipping: 0,
    downPayment: 0, annualRatePct: 0, termMonths: 0,
  });
  near(r.dealerTax, 1000, 0.01, "GST on price");
  near(r.qstBase, 24000, 0.01, "qstBase");
  near(r.qst, 2394, 0.01, "QST on estimated value");
});
console.log(`\n${passed} tests passed`);
