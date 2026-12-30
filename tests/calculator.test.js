/* Run: node tests/calculator.test.js  (no dependencies) */
"use strict";
const assert = require("node:assert");
const { calculate, calculateRoute, bcPstRate, bcPstBand, monthlyPayment } = require("../js/calculator.js");
const { parseMoneyInput, parseShareParams, exampleState } = require("../js/helpers.js");
const CPData = require("../js/data.js");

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
/* ---------- Expansion stage 1: Ontario / BC / Alberta destinations ----------
   Worked examples from the official-source research sheets verified
   2026-12-29. Dealer purchase, drive-out unless stated, fees $0 so the
   tax figures match the sheets exactly. */
function route(origin, destination, price, extra) {
  return calculateRoute(Object.assign({
    origin, destination, price, dealerFees: 0,
    condition: "used", fuel: "gas", transport: "drive", taxAnswer: "yes",
  }, extra || {}));
}

check("Dartmouth NS->QC unchanged: $64,357-$64,627, $1,003-$1,007/mo at 7.99%/84", () => {
  const r = route("NS", "QC", 54977, {
    dealerFees: 699, fuel: "bev", taxAnswer: "unsure",
    inspection: { low: 100, high: 150 },
    registration: { low: 230, high: 450 },
    permit: { low: 13.20, high: 13.20 },
    annualRatePct: 7.99, termMonths: 84,
  });
  near(r.taxUpfront, 8337.48, 0.01, "GST+QST");
  near(r.allInLow, 64356.68, 0.01, "allInLow");
  near(r.allInHigh, 64626.68, 0.01, "allInHigh");
  assert.strictEqual(Math.round(r.allInLow), 64357);
  assert.strictEqual(Math.round(r.allInHigh), 64627);
  assert.strictEqual(Math.round(r.financingLow.monthly), 1003);
  assert.strictEqual(Math.round(r.financingHigh.monthly), 1007);
  assert.ok(r.alternate, "not sure shows both totals");
  near(r.alternate.allInHigh, 69637.52, 0.01, "late total high (no rebate)");
});

check("AB->ON $40,000: GST 5% + Ontario 8% = $5,200 tax", () => {
  const r = route("AB", "ON", 40000);
  near(r.dealerTax, 2000, 0.01, "GST");
  near(r.registrationTax, 3200, 0.01, "Ontario 8%");
  near(r.taxUpfront, 5200, 0.01, "tax total");
  assert.strictEqual(r.alternate, null, "no timing question for Alberta origin");
});

check("NS->ON $40,000 late: $5,600 upfront, $400 GST495, net $5,200", () => {
  const late = route("NS", "ON", 40000, { taxAnswer: "no" });
  near(late.taxUpfront, 5600, 0.01, "NS HST 14%");
  near(late.possibleRebate, 400, 0.01, "1% rebate");
  near(late.taxNetLow, 5200, 0.01, "net tax");
  near(late.registrationTax, 0, 0.01, "nothing at ServiceOntario");
  const clean = route("NS", "ON", 40000, { taxAnswer: "yes" });
  near(clean.taxUpfront, 5200, 0.01, "Ontario HST 13% clean");
  const unsure = route("NS", "ON", 40000, { taxAnswer: "unsure" });
  near(unsure.alternate.taxUpfront, 5600, 0.01, "alternate is late total");
});

check("QC->ON $40,000 drive-out: cash tax $9,190 (22.975%), net $5,200 after QST rebate", () => {
  const r = route("QC", "ON", 40000, { taxAnswer: "yes" });
  near(r.taxUpfront, 9190, 0.01, "GST+QST+Ontario 8% upfront");
  near(r.possibleRebate, 3990, 0.01, "QST rebate VD-60.R-V");
  near(r.taxNetLow, 5200, 0.01, "net tax 13%");
  const noRebate = route("QC", "ON", 40000, { taxAnswer: "no" });
  near(noRebate.possibleRebate, 0, 0.01, "no rebate when not eligible");
  near(noRebate.allInLow, 49190, 0.01, "all-in keeps QST");
  const shipped = route("QC", "ON", 40000, { transport: "ship" });
  near(shipped.taxUpfront, 5200, 0.01, "shipped: Ontario HST 13%, no QST");
});

check("BC->ON $40,000: FIN 440 exempt $5,200; without, BC PST on top", () => {
  near(route("BC", "ON", 40000).taxUpfront, 5200, 0.01, "GST + Ontario 8%");
  near(route("BC", "ON", 40000, { taxAnswer: "no" }).taxUpfront,
    2000 + 2800 + 3200, 0.01, "GST + BC PST 7% + Ontario 8%");
  const unsure = route("BC", "ON", 40000, { taxAnswer: "unsure" });
  assert.ok(unsure.alternate, "not sure shows both FIN 440 totals");
  near(unsure.alternate.taxUpfront, 8000, 0.01, "alternate without exemption");
});

check("AB->BC $40,000 non-ZEV: GST $2,000 + BC PST 7% $2,800 = $4,800", () => {
  const r = route("AB", "BC", 40000);
  near(r.dealerTax, 2000, 0.01, "GST");
  near(r.registrationTax, 2800, 0.01, "BC PST at ICBC");
  near(r.taxUpfront, 4800, 0.01, "tax total");
});

check("ON->BC $70,000 non-ZEV on time: GST $3,500 + PST 10% $7,000 = $10,500", () => {
  const r = route("ON", "BC", 70000);
  near(r.dealerTax, 3500, 0.01, "GST");
  near(r.registrationTax, 7000, 0.01, "BC PST 10% cliff");
  near(r.taxUpfront, 10500, 0.01, "tax total");
});

check("ON->BC $70,000 late: $16,100 upfront, -$5,600 rebate, net $10,500", () => {
  const r = route("ON", "BC", 70000, { taxAnswer: "no" });
  near(r.taxUpfront, 16100, 0.01, "Ontario HST 13% + BC PST 10%");
  near(r.possibleRebate, 5600, 0.01, "8% GST495 rebate");
  near(r.taxNetLow, 10500, 0.01, "net tax");
});

check("ON->BC $70,000 ZEV: PST 7% = $4,900 (75k threshold)", () => {
  const r = route("ON", "BC", 70000, { fuel: "bev" });
  near(r.registrationTax, 4900, 0.01, "ZEV PST 7%");
  near(r.taxUpfront, 8400, 0.01, "GST + ZEV PST");
  near(route("ON", "BC", 70000, { fuel: "phev" }).registrationTax, 4900, 0.01,
    "plug-in hybrid is a ZEV for BC PST");
});

check("BC PST cliff tiers (standard and ZEV)", () => {
  const std = [[54999, .07], [55000, .08], [55999, .08], [56000, .09],
    [57000, .10], [124999, .10], [125000, .15], [149999, .15], [150000, .20]];
  for (const [amount, rate] of std) near(bcPstRate(amount, false), rate, 0.0001, "std " + amount);
  const zev = [[74999, .07], [75000, .08], [76000, .09], [77000, .10],
    [125000, .15], [150000, .20]];
  for (const [amount, rate] of zev) near(bcPstRate(amount, true), rate, 0.0001, "zev " + amount);
});

check("ON->AB $40,000 on time $2,000; late $5,200 upfront -$3,200 rebate", () => {
  near(route("ON", "AB", 40000).taxUpfront, 2000, 0.01, "GST only");
  const late = route("ON", "AB", 40000, { taxAnswer: "no" });
  near(late.taxUpfront, 5200, 0.01, "Ontario HST 13%");
  near(late.possibleRebate, 3200, 0.01, "8% rebate");
  near(late.taxNetLow, 2000, 0.01, "net GST only");
});

check("NS->AB $40,000 late: 14% upfront, 9% rebate", () => {
  const late = route("NS", "AB", 40000, { taxAnswer: "no" });
  near(late.taxUpfront, 5600, 0.01, "NS HST 14%");
  near(late.possibleRebate, 3600, 0.01, "9% rebate");
  near(late.taxNetLow, 2000, 0.01, "net GST only");
});

check("BC->AB $40,000 FIN 440 tax $2,000; no exemption $4,800", () => {
  near(route("BC", "AB", 40000).taxUpfront, 2000, 0.01, "GST only, PST exempt");
  near(route("BC", "AB", 40000, { taxAnswer: "no" }).taxUpfront, 4800, 0.01,
    "GST + BC PST 7% before any refund");
  near(route("BC", "AB", 40000, { transport: "ship" }).taxUpfront, 2000, 0.01,
    "seller ships: PST exempt");
});

check("QC->AB / QC->BC drive-out QST upfront, rebated; shipped GST only (+BC PST)", () => {
  const ab = route("QC", "AB", 40000);
  near(ab.taxUpfront, 2000 + 3990, 0.01, "GST + QST upfront");
  near(ab.taxNetLow, 2000, 0.01, "net after VD-60.R-V");
  near(route("QC", "AB", 40000, { transport: "ship" }).taxUpfront, 2000, 0.01, "shipped GST only");
  const bc = route("QC", "BC", 40000);
  near(bc.taxUpfront, 2000 + 3990 + 2800, 0.01, "GST + QST + BC PST, no QST credit");
  near(bc.taxNetLow, 4800, 0.01, "net GST + BC PST");
});

check("AB/BC -> QC: GST 5% + QST 9.975%, no 7-day question", () => {
  const ab = route("AB", "QC", 40000, { taxAnswer: "unsure" });
  near(ab.taxUpfront, 2000 + 3990, 0.01, "GST + QST");
  assert.strictEqual(ab.alternate, null, "Alberta origin: single total");
  near(route("BC", "QC", 40000).taxUpfront, 5990, 0.01, "BC FIN 440: GST + QST");
  near(route("BC", "QC", 40000, { taxAnswer: "no" }).taxUpfront,
    2000 + 2800 + 3990, 0.01, "no FIN 440: BC PST on top, no QST credit");
});

check("shipped into destination: destination tax, no timing question", () => {
  near(route("ON", "QC", 40000, { transport: "ship" }).taxUpfront, 5990, 0.01, "GST + QST");
  near(route("NS", "BC", 70000, { transport: "ship" }).taxUpfront, 10500, 0.01, "GST + BC PST");
  near(route("ON", "AB", 40000, { transport: "ship" }).taxUpfront, 2000, 0.01, "GST only");
  assert.strictEqual(route("ON", "BC", 70000,
    { transport: "ship", taxAnswer: "unsure" }).alternate, null);
});

check("Alberta BEV tax $200 first year; PHEV and gas excluded", () => {
  const bev = route("ON", "AB", 40000, { fuel: "bev" });
  near(bev.evFee, 200, 0.01, "BEV tax");
  near(bev.taxUpfront, 2000, 0.01, "purchase tax unchanged");
  near(bev.allInLow, 42200, 0.01, "all-in includes first year");
  near(route("ON", "AB", 40000, { fuel: "phev" }).evFee, 0, 0.01, "PHEV excluded");
  near(route("ON", "AB", 40000, { fuel: "gas" }).evFee, 0, 0.01, "gas excluded");
});

check("cash at registration: registration tax + fees, dealer tax excluded", () => {
  const r = route("AB", "ON", 40000, { registration: { low: 32, high: 59 } });
  near(r.cashAtRegistrationLow, 3200 + 32, 0.01, "Ontario 8% + permit-only fee");
  near(r.cashAtRegistrationHigh, 3200 + 59, 0.01, "Ontario 8% + plate fee");
  const ab = route("ON", "AB", 40000, { registration: { low: 87, high: 102 } });
  near(ab.cashAtRegistrationLow, 87, 0.01, "Alberta fees only");
});

check("16 routes composed; every step sourced, dated, confidence-labelled", () => {
  const ids = Object.keys(CPData.routes);
  assert.strictEqual(ids.length, 16, "4 destinations x 4 origins: " + ids.join(","));
  for (const id of ids) {
    const r = CPData.routes[id];
    assert.notStrictEqual(r.originCode, r.destinationCode, id + " same province");
    assert.ok(r.example.price > 0 && r.example.note, id + " example");
    assert.ok(r.steps.length >= 8, id + " checklist steps");
    for (const step of r.steps) {
      assert.ok(step.source && /^https:\/\//.test(step.source.url),
        id + " step source: " + step.title);
      assert.ok(["verified", "estimate", "confirm"].includes(step.confidence),
        id + " step confidence: " + step.title);
      assert.strictEqual(step.verifiedDate, "2026-12-29", id + " verified date");
    }
  }
  assert.strictEqual(CPData.routes["ns-qc"].example.price, 54977, "Dartmouth example kept");
  assert.strictEqual(CPData.routes["ab-on"].example.price, 40000, "generic example");
});

check("unsupported routes throw instead of guessing", () => {
  assert.throws(() => route("ON", "ON", 40000));
  assert.throws(() => route("ON", "NS", 40000), "Nova Scotia is not a destination yet");
});

/* ---------- QA fixes: share links, money parsing, example state ---------- */
const DEST = ["QC", "ON", "BC", "AB"];
const ORIG = ["ON", "QC", "NS", "BC", "AB"];

check("share link figures reach the fields (regression: dirty-but-blank)", () => {
  const shared = parseShareParams("?origin=AB&destination=ON&price=30000&fees=250", DEST, ORIG);
  assert.strictEqual(shared.origin, "AB");
  assert.strictEqual(shared.destination, "ON");
  assert.strictEqual(shared.price, 30000);
  assert.strictEqual(shared.fees, 250);
  assert.ok(shared.priceFromLink && shared.feesFromLink);
  assert.deepStrictEqual(shared.clamped, []);
  assert.deepStrictEqual(shared.invalid, []);
});

check("share link fees=0 is preserved, not replaced by the example", () => {
  const shared = parseShareParams("?origin=AB&destination=ON&price=30000&fees=0", DEST, ORIG);
  assert.strictEqual(shared.fees, 0);
  assert.strictEqual(shared.feesFromLink, true);
});

check("legacy route= works in any case", () => {
  for (const q of ["?route=ns-qc", "?route=NS-QC", "?route=Ns-Qc"]) {
    const shared = parseShareParams(q, DEST, ORIG);
    assert.strictEqual(shared.origin, "NS", q);
    assert.strictEqual(shared.destination, "QC", q);
  }
});

check("over-cap link values clamp with a flag; garbage is invalid, not example-substituted silently", () => {
  const clamped = parseShareParams("?origin=ON&destination=QC&price=99999999&fees=250", DEST, ORIG);
  assert.strictEqual(clamped.price, 10000000);
  assert.deepStrictEqual(clamped.clamped, ["price"]);
  const garbage = parseShareParams("?origin=ON&destination=QC&price=abc&fees=-5", DEST, ORIG);
  assert.strictEqual(garbage.price, null);
  assert.strictEqual(garbage.fees, null);
  assert.deepStrictEqual(garbage.invalid.sort(), ["fees", "price"]);
  const zeroPrice = parseShareParams("?price=0", DEST, ORIG);
  assert.deepStrictEqual(zeroPrice.invalid, ["price"]);
  const sameProvince = parseShareParams("?origin=ON&destination=ON&price=30000", DEST, ORIG);
  assert.strictEqual(sameProvince.destination, "ON");
  assert.strictEqual(sameProvince.origin, null, "same-province origin dropped");
  assert.strictEqual(sameProvince.price, 30000, "figures kept without a route");
});

check("money parsing: grouping and comma decimals; garbage rejected", () => {
  const good = [["1234", 1234], ["1,234", 1234], ["1,234.56", 1234.56],
    ["1.234,56", 1234.56], ["1.234.567,89", 1234567.89], ["1 234,56", 1234.56],
    ["7,99", 7.99], ["$1,234", 1234], ["0", 0], ["0,00", 0]];
  for (const [raw, value] of good) {
    const parsed = parseMoneyInput(raw);
    assert.ok(parsed.ok, raw + " should parse");
    near(parsed.value, value, 0.001, raw);
  }
  assert.ok(parseMoneyInput("").blank, "blank is blank, not zero-typed");
  for (const raw of ["abc", "12a", "-5", "1,23,456", "1..2", "1.2.3,4,5"]) {
    assert.strictEqual(parseMoneyInput(raw).ok, false, raw + " rejected");
  }
});

check("example state keys off price/fees provenance only", () => {
  assert.deepStrictEqual(exampleState(true, true),
    { isExample: true, partialExample: null });
  assert.deepStrictEqual(exampleState(false, true),
    { isExample: false, partialExample: "fees" });
  assert.deepStrictEqual(exampleState(true, false),
    { isExample: false, partialExample: "price" });
  assert.deepStrictEqual(exampleState(false, false),
    { isExample: false, partialExample: null });
});

check("BC PST band: fees can cross the cliff; headroom reported", () => {
  const crossed = bcPstBand(54900, 200, false);
  assert.strictEqual(crossed.feesCrossedThreshold, 55000);
  near(crossed.rate, 0.08, 0.0001, "higher rate on whole amount");
  const nearCliff = bcPstBand(54500, 200, false);
  assert.strictEqual(nearCliff.feesCrossedThreshold, null);
  assert.strictEqual(nearCliff.nextThreshold, 55000);
  near(nearCliff.amountToNextThreshold, 300, 0.01, "headroom");
  const zev = bcPstBand(74900, 200, true);
  assert.strictEqual(zev.feesCrossedThreshold, 75000);
  const top = bcPstBand(200000, 0, false);
  assert.strictEqual(top.nextThreshold, null);
});

check("alternate total carries its own financing (rebate-netted low end)", () => {
  const r = route("NS", "QC", 54977, {
    dealerFees: 699, fuel: "bev", taxAnswer: "unsure",
    annualRatePct: 7.99, termMonths: 84,
  });
  assert.ok(r.alternate.financingLow && r.alternate.financingHigh);
  assert.ok(r.alternate.financingLow.monthly < r.alternate.financingHigh.monthly,
    "low monthly nets the possible rebate");
  near(r.alternate.financingHigh.principal, r.alternate.allInHigh, 0.01,
    "high principal is the up-front total");
});

check("insurance steps are tagged for shipping too (BC step not dropped)", () => {
  for (const id of Object.keys(CPData.routes)) {
    const insurance = CPData.routes[id].steps.filter(
      (st) => st.when && st.when.includes("insurance"));
    assert.strictEqual(insurance.length, 1, id + " has one insurance step");
  }
  const bcInsurance = CPData.routes["ab-bc"].steps.find(
    (st) => st.title.startsWith("Insurance:"));
  assert.ok(bcInsurance.when.includes("insurance"), "BC insurance survives shipping");
});


console.log(`\n${passed} tests passed`);
