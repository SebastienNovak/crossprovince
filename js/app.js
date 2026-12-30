/*
This Source Code Form is subject to the terms of the Mozilla Public
License, v. 2.0. If a copy of the MPL was not distributed with this
file, You can obtain one at https://mozilla.org/MPL/2.0/.
*/
/* app.js — step-by-step process: questions -> number -> checklist.
   One screen at a time. Math lives in calculator.js, rules in data.js. */
(function () {
  "use strict";
  var S = window.CPStrings;
  var D = window.CPData;
  var calc = window.CPCalculator.calculate;

  var fmt = new Intl.NumberFormat(S.locale, {
    style: "currency", currency: "CAD", maximumFractionDigits: 0,
  });
  var fmtExact = new Intl.NumberFormat(S.locale, {
    style: "currency", currency: "CAD", minimumFractionDigits: 2, maximumFractionDigits: 2,
  });
  var fmtNum = new Intl.NumberFormat(S.locale, { maximumFractionDigits: 0 });
  function money(n) { return fmt.format(n); }
  function range(r) {
    if (r.low === r.high) {
      return Number.isInteger(r.low) ? money(r.low) : fmtExact.format(r.low);
    }
    return money(r.low) + " – " + money(r.high);
  }
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function safeUrl(u) { return /^https:\/\//.test(u) ? u : "#"; }
  function radio(name) {
    var checked = document.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : null;
  }
  function setRadio(name, value) {
    var input = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (input) input.checked = true;
  }
  /* Parse user numbers: grouping commas/spaces stripped, comma decimal
     accepted (francophone rate entry). Blank/garbage -> 0; the price
     field is validated separately so blank never becomes a $0 total. */
  function parseNum(raw) {
    raw = String(raw || "").trim().replace(/[\s$]/g, "");
    if (!raw) return 0;
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw)) raw = raw.replace(/,/g, "");
    else if (/^\d+,\d{1,2}$/.test(raw)) raw = raw.replace(",", ".");
    else raw = raw.replace(/,/g, "");
    var n = Number(raw);
    return isFinite(n) && n > 0 ? n : 0;
  }
  function num(id) { return parseNum(el(id).value); }
  function rawInvalid(id) {
    var raw = String(el(id).value || "").trim();
    return raw !== "" && parseNum(raw) === 0 && !/^0([.,]0+)?$/.test(raw.replace(/[\s$]/g, ""));
  }
  function setMoney(id, value) {
    el(id).value = value ? fmtNum.format(value) : "";
  }

  /* One plain sentence per checklist step. Full text stays in data.js,
     behind "Details". Presentation only — rules unchanged. */
  var SHORT = {
    "Understand the two tax paths before you sign":
      "Register in Quebec within 7 days, or the tax bill jumps.",
    "Get the tax treatment in writing from the dealer":
      "Price, fees, delivery date and tax charged — in writing.",
    "Used car: QST may be charged on more than you paid":
      "QST can be charged on the SAAQ value, not just your price.",
    "Call the SAAQ and confirm your document list":
      "Confirm your exact document list before you pay.",
    "Bind Quebec civil-liability insurance before driving":
      "Insurance must be active before you drive.",
    "SAAQ mechanical inspection (used vehicles)":
      "Used cars need a SAAQ inspection before registration.",
    "New vehicle: no mechanical inspection":
      "New cars skip the inspection — bring the NVIS instead.",
    "Winter tires in Quebec, Dec 1 to Mar 15":
      "Budget $800–$1,500 if they aren't included.",
    "Register at the SAAQ and pay QST there":
      "Bring your documents. QST is paid at the SAAQ.",
    "Registration fees: budget a range, not a single number":
      "Budget $230–$450.",
    "Possible luxury-vehicle surcharge":
      "Over $40,000? A 1% surcharge may apply.",
    "If you paid full HST: claim the provincial part back from CRA":
      "Claim the provincial HST part back with form GST495.",
    "Nova Scotia HST is 14% — the clean path avoids the provincial part":
      "Within 7 days: GST 5% only. Late: full 14% HST.",
    "Get the Nova Scotia title paperwork":
      "Get the signed registration / title-transfer form.",
    "Nova Scotia In-Transit Permit: $13.20, 24 hours, one move":
      "$13.20, 24 hours, one move. Quebec validity not confirmed — ask the SAAQ.",
    "Ontario HST is 13% — the clean path avoids the provincial part":
      "Within 7 days: GST 5% only. Late: full 13% HST.",
    "Ontario dealer paperwork":
      "Bill of sale needs VIN, price, tax and the dealer's HST number.",
    "Ontario Special Permit: $23.50, 10 days":
      "$23.50, 10 days, in person. Quebec validity not confirmed — ask the SAAQ.",
  };
  var PHASE_TAB = {
    "before-pay": "Pay",
    "before-drive": "Drive",
    "after-arrive": "Arrive",
    "registration": "Register",
  };

  /* ---------- State ---------- */
  var params = new URLSearchParams(window.location.search);
  var currentStep = 0;
  var currentPhase = 0;
  var priceDirty = false, feesDirty = false, fromSharedLink = false;
  var checkedSteps = {}; /* session only; prints as empty boxes */
  var openDetails = {};
  var checklistSig = "";

  function routeId() { return radio("route") || "ns-qc"; }
  function financingOn() { return radio("paying") === "financing"; }

  function saneParam(name, fallback) {
    var n = Number(params.get(name));
    return isFinite(n) && n > 0 && n <= 10000000 ? n : fallback;
  }
  function setExample(id) {
    var ex = D.routes[id].example;
    if (!priceDirty) setMoney("price", saneParam("price", ex.price));
    if (!feesDirty) setMoney("dealer-fees", saneParam("fees", ex.dealerFees));
  }
  function isExample() {
    var ex = D.routes[routeId()].example;
    return num("price") === ex.price && num("dealer-fees") === ex.dealerFees &&
      radio("condition") === "used" && radio("fuel") === "ev" &&
      radio("transport") === "drive" && num("travel-cost") === 0 &&
      radio("winter") === "included" && radio("tax-answer") === "unsure" &&
      financingOn() && num("down-payment") === 0 &&
      num("rate") === 7.99 && num("term") === 84;
  }

  var routeParam = params.get("route");
  if (routeParam === "ns-qc" || routeParam === "on-qc") setRadio("route", routeParam);
  (function () {
    var ex = D.routes[routeId()].example;
    var pp = saneParam("price", ex.price), pf = saneParam("fees", ex.dealerFees);
    if (pp !== ex.price) { priceDirty = true; fromSharedLink = true; }
    if (pf !== ex.dealerFees) { feesDirty = true; fromSharedLink = true; }
  })();
  setExample(routeId());
  el("rate").value = "7.99";
  el("term").value = "84";
  el("wordmark").textContent = S.brand;

  function currentInput() {
    var route = D.routes[routeId()];
    var condition = radio("condition");
    var transport = radio("transport");
    var taxAnswer = radio("tax-answer") || "unsure";
    var taxPath = taxAnswer === "no" ? "late" : "clean";
    var clean = taxPath === "clean";
    var fin = financingOn();
    return {
      route: route, condition: condition, fuel: radio("fuel"),
      transport: transport, taxAnswer: taxAnswer, taxPath: taxPath,
      calcInput: {
        price: num("price"),
        dealerFees: num("dealer-fees"),
        dealerTaxRate: clean ? route.tax.gstRate : route.tax.hstRate,
        qstRate: route.tax.qstRate,
        estimatedValue: condition === "used" ? num("estimated-value") : 0,
        rebateRate: clean ? 0 : route.tax.provincialPartRate,
        inspection: condition === "used" ? route.costs.inspection : null,
        registration: route.costs.registration,
        permit: transport === "drive" ? route.costs.permit : null,
        travelOrShipping: num("travel-cost"),
        winterTires: radio("winter") === "not-included" ? route.costs.winterTires : null,
        downPayment: fin ? num("down-payment") : 0,
        annualRatePct: num("rate"),
        termMonths: fin ? num("term") : 0,
      },
    };
  }

  /* ---------- The number ---------- */
  function renderResults(state, r) {
    var route = state.route;
    var clean = state.taxPath === "clean";
    var showFinancing = financingOn() && num("term") > 0;
    var rows = "";
    function row(label, amount, cls) {
      rows += '<tr class="' + (cls || "") + '"><td>' + esc(label) +
        '</td><td class="amount">' + esc(amount) + "</td></tr>";
    }
    function group(label) { rows += '<tr class="group"><td colspan="2">' + esc(label) + "</td></tr>"; }
    group("The car");
    row("Price", money(r.price));
    row("Dealer fees", money(r.dealerFees));
    group("Tax");
    row(clean ? "GST 5% (dealer)" :
      route.origin + " HST " + Math.round(route.tax.hstRate * 100) + "% (dealer, late)",
      fmtExact.format(r.dealerTax));
    row("QST 9.975% (at the SAAQ" +
      (r.qstBase > r.taxableBase ? ", on estimated value " + money(r.qstBase) : "") + ")",
      fmtExact.format(r.qst));
    if (r.possibleRebate > 0) {
      row("Possible CRA rebate (later, if you qualify — low end only)",
        "−" + money(r.possibleRebate), "sub");
    }
    group("Getting it home");
    if (state.condition === "used") row("SAAQ inspection (estimate)", range(r.inspection));
    row("Quebec registration + plate (estimate)", range(r.registration));
    if (state.transport === "drive") row(route.costs.permit.label, range(r.permit));
    row(state.transport === "drive" ? "Your travel cost" : "Your shipping cost",
      money(r.travelOrShipping));
    if (radio("winter") === "not-included") row("Winter tires (estimate)", range(r.winterTires));
    row("Estimated total", money(r.allInLow) + " – " + money(r.allInHigh), "total");
    if (showFinancing) {
      group("Financing, on your assumptions");
      row("Monthly (assumed " + num("rate") + "% / " + num("term") + " months, " +
        money(num("down-payment")) + " down)",
        money(r.financingLow.monthly) + " – " + money(r.financingHigh.monthly) + " /month");
      row("Total interest (assumption)",
        money(r.financingLow.totalInterest) + " – " + money(r.financingHigh.totalInterest), "sub");
      row("Total paid, down payment included (assumption)",
        money(r.financingLow.totalPaid) + " – " + money(r.financingHigh.totalPaid), "sub");
    }

    var codes = state.route.id.split("-");
    el("summary-route").textContent = "○ " + codes[0].toUpperCase() +
      " ──── ■ " + codes[1].toUpperCase();
    el("summary-label").textContent =
      (isExample() ? "Example total" : "Estimated all-in total") +
      (state.taxAnswer === "unsure" ? " · within 7 days" : "");
    el("summary-total").textContent = money(r.allInLow) + " – " + money(r.allInHigh);
    var rangeParts = [];
    if (state.condition === "used") rangeParts.push("inspection");
    rangeParts.push("registration");
    if (radio("winter") === "not-included") rangeParts.push("winter tires");
    el("range-note").textContent =
      "The range covers " + rangeParts.join(", ") + " estimates" +
      (state.taxPath === "late" ? " and the possible CRA rebate (low end only)" : "") +
      ". Not included: insurance, luxury surcharge, EV incentives.";
    el("cash-line").textContent =
      "Cash needed at the SAAQ: about " +
      money(r.qst + r.registration.low) + "–" + money(r.qst + r.registration.high) +
      " for QST and registration.";
    el("summary-monthly").textContent = showFinancing
      ? money(r.financingLow.monthly) + " – " + money(r.financingHigh.monthly) +
        " /month · assumed " + num("rate") + "% over " + num("term") +
        " months · " + money(num("down-payment")) + " down"
      : radio("paying") === "skip"
        ? "Financing not included."
        : "Paying in full — no financing cost added.";
    el("print-total").textContent = (isExample() ? "Example total: " : "Estimated total: ") +
      money(r.allInLow) + " – " + money(r.allInHigh) + " · " + route.label;
    el("results").innerHTML = '<table class="costs"><tbody>' + rows + "</tbody></table>";
    el("results-note").textContent =
      "Tax is calculated on price + dealer fees" +
      (r.qstBase > r.taxableBase ? " (QST on the higher estimated value)" : "") +
      ". Inspection, registration and winter tires are estimates. " +
      "Insurance, the luxury surcharge and EV incentives are not included" +
      (state.fuel === "ev"
        ? " — EVs are currently exempt from the surcharge on the $40,000–$75,000 portion (changes Jan 1, 2027)."
        : " — see the surcharge step if the car is worth over $40,000.");

    /* Assumptions strip: check-answers, compressed. Tap to edit. */
    var chunks = [
      [route.label, 0],
      ["Price " + money(num("price")), 1],
      [state.condition === "used" ? "Used" : "New", 2],
      [state.fuel === "ev" ? "Electric / plug-in" : "Gas / diesel", 2],
      [state.transport === "drive" ? "Driving" : "Shipping", 3],
      [(state.transport === "drive" ? "Travel " : "Shipping ") + money(num("travel-cost")), 3],
      [radio("winter") === "included" ? "Winter tires included" : "Winter tires to buy", 3],
      [state.taxAnswer === "yes" ? "Registered within 7 days" :
       state.taxAnswer === "no" ? "Registered after 7 days" : "7 days: not sure", 4],
      [showFinancing ? "Financing" : radio("paying") === "skip" ? "Financing skipped" : "Paying in full", 5],
    ];
    el("assumptions").innerHTML = chunks.map(function (c) {
      return '<button type="button" data-go="' + c[1] + '" aria-label="' +
        esc(c[0]) + ' — change">' + esc(c[0]) + "</button>";
    }).join("");

    /* "Not sure" gets both totals at equal rank. */
    var unsureBlock = el("unsure-block");
    if (state.taxAnswer === "unsure") {
      var lateInput = Object.assign({}, state.calcInput, {
        dealerTaxRate: route.tax.hstRate,
        rebateRate: route.tax.provincialPartRate,
      });
      var late = calc(lateInput);
      el("summary-total-late").textContent =
        money(late.allInLow) + " – " + money(late.allInHigh);
      unsureBlock.hidden = false;
    } else {
      unsureBlock.hidden = true;
    }
  }

  /* ---------- The checklist ---------- */
  function stepVisible(step, state) {
    if (!step.when) return true;
    return step.when.every(function (tag) {
      if (tag === "used" || tag === "new") return state.condition === tag;
      if (tag === "drive") return state.transport === "drive" ||
        step.title.indexOf("insurance") !== -1;
      if (tag === "late-tax") return state.taxPath === "late" || state.taxAnswer === "unsure";
      return true;
    });
  }
  function confidenceText(c, title) {
    if (c === "verified" && /inspection|Winter tires/.test(title)) {
      return "Verified rule · estimate price";
    }
    return c === "confirm" ? "Confirm in writing" :
      c.charAt(0).toUpperCase() + c.slice(1);
  }
  function visiblePhases(state) {
    return D.phases.map(function (phase) {
      return {
        phase: phase,
        steps: state.route.steps.filter(function (s) {
          return s.phase === phase.id && stepVisible(s, state);
        }),
      };
    }).filter(function (p) { return p.steps.length; });
  }

  function renderChecklist(state) {
    var sig = [state.route.id, state.condition, state.transport,
      state.taxPath, state.taxAnswer, currentPhase].join("|");
    if (sig === checklistSig) return;
    checklistSig = sig;
    var phases = visiblePhases(state);
    el("phase-count").textContent =
      phases.length === 4 ? "Four phases" : phases.length + " phases";
    if (currentPhase >= phases.length) currentPhase = phases.length - 1;
    if (currentPhase < 0) currentPhase = 0;

    el("phase-bar").innerHTML = phases.map(function (p, i) {
      return '<button type="button" data-phase="' + i + '"' +
        (i === currentPhase ? ' aria-current="step"' : "") +
        ' aria-label="' + esc(PHASE_TAB[p.phase.id] || p.phase.title) +
        " — " + esc(p.phase.title) + '">' +
        esc(PHASE_TAB[p.phase.id] || p.phase.title) + "</button>";
    }).join("");

    el("checklist").innerHTML = phases.map(function (p, i) {
      var steps = p.steps.map(function (s, j) {
        var key = p.phase.id + ":" + s.title;
        var detailId = "step-detail-" + i + "-" + j;
        var checkId = "step-check-" + i + "-" + j;
        var done = Boolean(checkedSteps[key]);
        return '<li class="' + (done ? "is-done" : "") + '">' +
          '<div class="step-head">' +
            '<input type="checkbox" class="step-check" id="' + checkId +
              '" data-check="' + esc(key) + '"' + (done ? " checked" : "") + ">" +
            '<label class="step-title" for="' + checkId + '">' + esc(s.title) + "</label>" +
          "</div>" +
          '<p class="step-short">' + esc(SHORT[s.title] || s.body.split(". ")[0] + ".") + "</p>" +
          '<p class="step-meta"><span class="confidence' +
            (s.confidence === "confirm" ? " confirm" : "") + '">' +
            esc(confidenceText(s.confidence, s.title)) + '</span> · <a href="' +
            esc(safeUrl(s.source.url)) + '" rel="noopener noreferrer">' + esc(s.source.label) +
            "</a> · verified " + esc(s.verifiedDate) + "</p>" +
          '<button type="button" class="detail-toggle" aria-expanded="' +
            Boolean(openDetails[key]) + '" aria-controls="' + detailId +
            '" data-detail="' + esc(key) + '" aria-label="' +
            (openDetails[key] ? "Hide details: " : "Show details: ") + esc(s.title) + '">' +
            (openDetails[key] ? "Hide details" : "Show details") + "</button>" +
          '<div class="step-detail" id="' + detailId + '"' +
            (openDetails[key] ? "" : " hidden") + ">" +
            '<p class="step-detail-body">' + esc(s.body) + "</p>" +
          "</div></li>";
      }).join("");
      return '<section class="phase' + (i === currentPhase ? " is-active" : "") +
        '" aria-label="' + esc(p.phase.title) + '">' +
        "<h3 tabindex=\"-1\">" + esc(p.phase.title) + "</h3>" +
        '<ol class="steps">' + steps + "</ol></section>";
      /* Affiliate slots (D.affiliateSlots) are not rendered until real,
         disclosed referral links exist. Empty placeholders help no one. */
    }).join("");

    var next = el("next-phase");
    if (currentPhase >= phases.length - 1) {
      next.textContent = "Back to estimated total";
      next.setAttribute("aria-label", "Back to estimated total");
    } else {
      next.textContent = "Next phase";
      next.setAttribute("aria-label", "Next phase: " + phases[currentPhase + 1].phase.title);
    }
  }

  /* ---------- Steps / navigation ---------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll(".step"));
  var QUESTION_STEPS = 5; /* steps 1..5 are questions; 6 number, 7 checklist */

  function shareUrl() {
    /* Nothing is written to the URL until a route is actually chosen —
       otherwise a refresh would preselect the fallback route. */
    if (!radio("route")) return window.location.pathname + "#step-" + currentStep;
    var p = new URLSearchParams();
    p.set("route", routeId());
    p.set("price", String(num("price")));
    p.set("fees", String(num("dealer-fees")));
    return window.location.pathname + "?" + p.toString() + "#step-" + currentStep;
  }
  function updateShareUrl(push) {
    try {
      if (push) window.history.pushState({ step: currentStep }, "", shareUrl());
      else window.history.replaceState({ step: currentStep }, "", shareUrl());
    } catch (e) { /* file:// in some browsers: sharing params are optional */ }
  }

  function render() {
    var state = currentInput();
    var codes = state.route.id.split("-");
    var routeText = el("route-text");
    routeText.textContent = codes[0].toUpperCase() + " → " + codes[1].toUpperCase();
    routeText.classList.toggle("is-visible", currentStep > 0 && Boolean(radio("route")));
    var chip = el("example-chip");
    if (fromSharedLink && !isExample()) {
      chip.classList.add("is-visible");
      chip.textContent = "Numbers from a shared link. Check them before you rely on the total.";
    } else {
      chip.classList.toggle("is-visible", isExample());
      chip.textContent = "Example figures are filled in. Replace them with your car's.";
    }
    el("estimated-details").hidden = state.condition !== "used";
    var ship = state.transport === "ship";
    el("travel-cost-label").textContent = ship ? "Shipping cost (optional)" : "Travel cost (optional)";
    el("travel-cost-hint").textContent = ship
      ? "Your shipping quote. Blank counts as $0."
      : "Flight, fuel, hotel — your best guess. Blank counts as $0.";
    var base = num("price") + num("dealer-fees");
    var delta = Math.round(base * state.route.tax.provincialPartRate);
    el("tax-no-sub").textContent = "Dealer charges " +
      Math.round(state.route.tax.hstRate * 100) + "% HST, and QST is still due at the SAAQ" +
      (delta > 0 ? ". About " + money(delta) + " more to pay up front." : ".");
    el("tax-unsure-sub").textContent = "Both totals are shown" +
      (delta > 0 ? ". The difference is about " + money(delta) + " up front, so do not guess." : ". Do not guess.");
    el("financing-fields").hidden = !financingOn();
    var cashNote = el("cash-note");
    cashNote.hidden = financingOn();
    cashNote.textContent = radio("paying") === "skip"
      ? "The total is shown without a monthly payment."
      : "No financing cost is added to the total.";
    renderResults(state, calc(state.calcInput));
    renderChecklist(state);
  }

  function showStep(n, opts) {
    opts = opts || {};
    n = Math.max(0, Math.min(7, n));
    if (n >= 6 && num("price") <= 0) n = 1;
    if (n >= 6 && financingOn() && !validTerm()) n = 5;
    currentStep = n;
    sections.forEach(function (s) {
      s.hidden = Number(s.getAttribute("data-step")) !== currentStep;
    });
    /* Progress chrome is always present at the same height — the
       header never grows or shrinks between steps. */
    if (currentStep >= 1 && currentStep <= QUESTION_STEPS) {
      el("progress-label").textContent =
        "Question " + currentStep + " of " + QUESTION_STEPS;
      el("progress-fill").className = "progress-fill fill-" + currentStep;
    } else {
      el("progress-label").textContent = currentStep === 0 ? "Start" : "Done";
      el("progress-fill").className = "progress-fill fill-" + (currentStep === 0 ? 0 : 5);
    }
    el("progress-name").textContent = S.stepNames[currentStep];
    el("header-back").hidden = currentStep === 0;
    el("colophon").hidden = currentStep !== 7;
    render();
    if (opts.push) updateShareUrl(true);
    else if (!opts.fromHistory) updateShareUrl(false);
    if (opts.focus !== false) {
      window.scrollTo(0, 0);
      var heading = sections[currentStep].querySelector("h1, h2");
      if (heading) heading.focus({ preventScroll: true });
    }
  }

  function validTerm() {
    var term = num("term");
    return Number.isInteger(term) && term >= 1 && term <= 120;
  }
  function go(n) { showStep(n, { push: true }); }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-go]");
    if (btn) go(Number(btn.getAttribute("data-go")));
  });

  el("start-button").addEventListener("click", function () {
    if (!radio("route")) {
      var summary = el("route-error-summary");
      summary.hidden = false;
      summary.focus({ preventScroll: true });
      summary.scrollIntoView({ block: "center" });
      return;
    }
    el("route-error-summary").hidden = true;
    go(1);
  });

  el("header-back").addEventListener("click", function () {
    if (currentStep === 7 && currentPhase > 0) {
      currentPhase -= 1;
      render();
      window.scrollTo(0, 0);
      var active = document.querySelector(".phase.is-active h3");
      if (active) active.focus({ preventScroll: true });
      return;
    }
    go(Math.max(0, currentStep - 1));
  });

  el("to-kind").addEventListener("click", function () {
    if (num("price") <= 0) {
      el("price-error-summary").hidden = false;
      el("price-error").classList.add("is-visible");
      el("price-box").classList.add("invalid");
      el("price").setAttribute("aria-invalid", "true");
      el("price-error-summary").focus({ preventScroll: true });
      el("price-error-summary").scrollIntoView({ block: "center" });
      return;
    }
    go(2);
  });
  el("price").addEventListener("input", function () {
    if (num("price") > 0) {
      el("price-error-summary").hidden = true;
      el("price-error").classList.remove("is-visible");
      el("price-box").classList.remove("invalid");
      el("price").removeAttribute("aria-invalid");
    }
  });

  el("to-number").addEventListener("click", function () {
    if (financingOn()) {
      var rateRaw = String(el("rate").value || "").trim();
      if (rateRaw === "" || rawInvalid("rate") || num("rate") > 100) {
        el("rate-error").classList.add("is-visible");
        el("rate-box").classList.add("invalid");
        el("rate").setAttribute("aria-invalid", "true");
        el("rate").focus({ preventScroll: true });
        el("rate-box").scrollIntoView({ block: "center" });
        return;
      }
      el("rate-error").classList.remove("is-visible");
      el("rate-box").classList.remove("invalid");
      el("rate").removeAttribute("aria-invalid");
      if (!validTerm()) {
        el("term-error").classList.add("is-visible");
        el("term-box").classList.add("invalid");
        el("term").setAttribute("aria-invalid", "true");
        el("term").focus({ preventScroll: true });
        el("term-box").scrollIntoView({ block: "center" });
        return;
      }
      el("term-error").classList.remove("is-visible");
      el("term-box").classList.remove("invalid");
      el("term").removeAttribute("aria-invalid");
    }
    go(6);
  });

  el("next-phase").addEventListener("click", function () {
    var count = visiblePhases(currentInput()).length;
    if (currentPhase >= count - 1) { go(6); return; }
    currentPhase += 1;
    render();
    window.scrollTo(0, 0);
    var active = document.querySelector(".phase.is-active h3");
    if (active) active.focus({ preventScroll: true });
  });
  el("phase-bar").addEventListener("click", function (e) {
    var tab = e.target.closest("[data-phase]");
    if (!tab) return;
    currentPhase = Number(tab.getAttribute("data-phase"));
    render();
    window.scrollTo(0, 0);
    var current = el("phase-bar").querySelector('[aria-current="step"]');
    if (current) current.focus({ preventScroll: true });
  });
  el("checklist").addEventListener("click", function (e) {
    var toggle = e.target.closest(".detail-toggle");
    if (!toggle) return;
    var detail = el(toggle.getAttribute("aria-controls"));
    var open = detail.hidden;
    detail.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    openDetails[toggle.getAttribute("data-detail")] = open;
    toggle.firstChild.textContent = open ? "Hide details" : "Show details";
    toggle.setAttribute("aria-label",
      (open ? "Hide details: " : "Show details: ") +
      toggle.getAttribute("aria-label").replace(/^(Show|Hide) details: /, ""));
  });
  el("checklist").addEventListener("change", function (e) {
    var box = e.target.closest("[data-check]");
    if (!box) return;
    checkedSteps[box.getAttribute("data-check")] = box.checked;
    var li = box.closest("li");
    if (li) li.classList.toggle("is-done", box.checked);
  });
  el("print-button").addEventListener("click", function () { window.print(); });
  el("print-button-2").addEventListener("click", function () { window.print(); });

  /* Route switch never destroys typed numbers. */
  document.querySelectorAll('input[name="route"]').forEach(function (input) {
    input.addEventListener("change", function () {
      el("route-error-summary").hidden = true;
      currentPhase = 0;
      checklistSig = "";
      if (!priceDirty || !feesDirty) {
        var ex = D.routes[routeId()].example;
        if (!priceDirty) setMoney("price", ex.price);
        if (!feesDirty) setMoney("dealer-fees", ex.dealerFees);
      }
      render();
      updateShareUrl(false);
    });
  });
  el("price").addEventListener("input", function () { priceDirty = true; fromSharedLink = false; });
  el("dealer-fees").addEventListener("input", function () { feesDirty = true; fromSharedLink = false; });

  /* Money inputs: select-all on focus (tap = replace), group on blur. */
  document.querySelectorAll(".money input").forEach(function (input) {
    input.addEventListener("focus", function () {
      var raw = num(input.id);
      input.value = raw ? String(raw) : "";
      input.select();
    });
    input.addEventListener("blur", function () {
      setMoney(input.id, num(input.id));
      render();
    });
  });
  document.querySelectorAll(".plain-input input").forEach(function (input) {
    input.addEventListener("focus", function () {
      input.select();
    });
    input.addEventListener("blur", function () {
    });
  });

  el("calc-form").addEventListener("input", function (e) {
    if (!e.target.closest("[data-check]")) render();
  });
  el("calc-form").addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || e.target.tagName !== "INPUT" || e.target.type === "checkbox") return;
    e.preventDefault();
    var next = { price: "dealer-fees", "down-payment": "rate", rate: "term" }[e.target.id];
    if (next) { el(next).focus(); return; }
    var primary = sections[currentStep].querySelector(".btn-primary");
    if (primary) primary.click();
  });
  el("calc-form").addEventListener("submit", function (e) { e.preventDefault(); });

  window.addEventListener("popstate", function (e) {
    var step = e.state && typeof e.state.step === "number" ? e.state.step : null;
    if (step === null) {
      var m = /^#step-(\d)$/.exec(window.location.hash);
      step = m ? Number(m[1]) : 0;
    }
    if (step !== currentStep) showStep(step, { fromHistory: true });
  });

  (function () {
    var checked = new Date(D.verifiedDate + "T12:00:00");
    var label = checked.toLocaleDateString("en-CA",
      { day: "numeric", month: "short", year: "numeric" });
    document.querySelectorAll(".verified-date").forEach(function (s) {
      s.textContent = label;
    });
    if ((Date.now() - checked.getTime()) / 86400000 > 100) {
      var banner = el("stale-banner");
      banner.textContent = "These rules were last checked on " + label +
        ". Confirm tax and fees before you pay.";
      banner.hidden = false;
    }
  })();

  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }
  var start = /^#step-(\d)$/.exec(window.location.hash);
  showStep(start ? Number(start[1]) : 0, { focus: false });
  window.scrollTo(0, 0);
})();
