/* app.js — step-by-step process: form -> calculator -> number -> checklist.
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
  function radio(name) {
    var checked = document.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : null;
  }
  function setRadio(name, value) {
    var input = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (input) input.checked = true;
  }
  function num(id) { return Number(el(id).value) || 0; }

  /* One plain sentence per checklist step. Full text stays in data.js,
     behind "Source & details". Presentation only — rules unchanged. */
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
      "Mandatory Dec 1 – Mar 15 in Quebec.",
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
      "$13.20, 24 hours, one move. Tight for Montreal.",
    "Ontario HST is 13% — the clean path avoids the provincial part":
      "Within 7 days: GST 5% only. Late: full 13% HST.",
    "Ontario dealer paperwork":
      "Bill of sale needs VIN, price, tax and the dealer's HST number.",
    "Ontario Special Permit: $23.50, 10 days":
      "$23.50, 10 days, in person at ServiceOntario.",
  };
  var PHASE_SHORT = {
    "before-pay": "Before you pay",
    "before-drive": "Before you drive",
    "after-arrive": "After you arrive",
    "registration": "Registration",
  };

  /* ---------- State ---------- */
  var params = new URLSearchParams(window.location.search);
  var financingOn = true;
  var currentStep = 0;
  var currentPhase = 0;

  function routeId() { return radio("route") || "ns-qc"; }

  function setExample(id) {
    var ex = D.routes[id].example;
    el("price").value = params.get("price") || ex.price;
    el("dealer-fees").value = params.get("fees") || ex.dealerFees;
  }

  if (D.routes[params.get("route")]) setRadio("route", params.get("route"));
  setExample(routeId());
  el("travel-cost").value = 0;
  el("down-payment").value = 0;
  el("rate").value = 7.99;
  el("term").value = 84;
  el("wordmark").textContent = S.brand;

  function currentInput() {
    var route = D.routes[routeId()];
    var condition = radio("condition");
    var transport = radio("transport");
    var taxAnswer = radio("tax-answer") || "yes";
    /* yes / not sure -> clean path math; "not sure" also shows the late
       number on the result screen. no -> late path. */
    var taxPath = taxAnswer === "no" ? "late" : "clean";
    var clean = taxPath === "clean";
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
        downPayment: financingOn ? num("down-payment") : 0,
        annualRatePct: num("rate"),
        termMonths: financingOn ? num("term") : 0,
      },
    };
  }

  /* ---------- The number ---------- */
  function renderResults(state, r) {
    var route = state.route;
    var clean = state.taxPath === "clean";
    var showFinancing = financingOn && num("term") > 0;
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
    row("All-in total", money(r.allInLow) + " – " + money(r.allInHigh), "total");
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
    el("summary-total").textContent = money(r.allInLow) + " – " + money(r.allInHigh);
    el("summary-monthly").textContent = showFinancing
      ? money(r.financingLow.monthly) + " – " + money(r.financingHigh.monthly) +
        " /month · assumed " + num("rate") + "% over " + num("term") +
        " months · " + money(num("down-payment")) + " down"
      : "Paying cash.";
    el("summary-route").textContent = route.label + " · " +
      (state.taxAnswer === "yes" ? "registered within 7 days" :
       state.taxAnswer === "no" ? "registered after 7 days" : "assuming within 7 days");
    el("print-total").textContent = "All-in: " + money(r.allInLow) + " – " + money(r.allInHigh) +
      " · " + route.label;
    el("results").innerHTML = '<table class="costs"><tbody>' + rows + "</tbody></table>";
    el("results-note").textContent =
      "Tax is calculated on price + dealer fees" +
      (r.qstBase > r.taxableBase ? " (QST on the higher estimated value)" : "") +
      ". Inspection, registration and winter tires are estimates. " +
      "Luxury surcharge and EV incentives are not included" +
      (state.fuel === "ev"
        ? " — EVs are currently exempt from the surcharge on the $40,000–$75,000 portion (changes Jan 1, 2027)."
        : " — see the surcharge step if the car is worth over $40,000.");

    /* "Not sure" gets both numbers, plainly. */
    var note = el("unsure-note");
    if (state.taxAnswer === "unsure") {
      var lateInput = Object.assign({}, state.calcInput, {
        dealerTaxRate: route.tax.hstRate,
        rebateRate: route.tax.provincialPartRate,
      });
      var late = calc(lateInput);
      note.textContent = "That number assumes you register within 7 days. " +
        "Miss the window and it's " + money(late.allInLow) + " – " + money(late.allInHigh) +
        " (full " + Math.round(route.tax.hstRate * 100) +
        "% HST, QST still due; low end assumes the CRA rebate).";
      note.hidden = false;
    } else {
      note.hidden = true;
    }
  }

  /* ---------- The checklist ---------- */
  function stepVisible(step, state) {
    if (!step.when) return true;
    return step.when.every(function (tag) {
      if (tag === "used" || tag === "new") return state.condition === tag;
      if (tag === "drive") return state.transport === "drive";
      if (tag === "late-tax") return state.taxPath === "late" || state.taxAnswer === "unsure";
      return true;
    });
  }
  function confidenceText(c) {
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
    var phases = visiblePhases(state);
    if (currentPhase >= phases.length) currentPhase = phases.length - 1;
    if (currentPhase < 0) currentPhase = 0;

    el("phase-tabs").innerHTML = phases.map(function (p, i) {
      return '<button type="button" role="tab" class="phase-tab' +
        (i === currentPhase ? " is-active" : "") + '" data-phase="' + i + '"' +
        ' aria-selected="' + (i === currentPhase) + '">' +
        esc(PHASE_SHORT[p.phase.id] || p.phase.title) + "</button>";
    }).join("");

    el("checklist").innerHTML = phases.map(function (p, i) {
      var steps = p.steps.map(function (s, j) {
        var detailId = "step-detail-" + i + "-" + j;
        return "<li>" +
          '<div class="step-title">' + esc(s.title) + "</div>" +
          '<p class="step-short">' + esc(SHORT[s.title] || s.body.split(". ")[0] + ".") + "</p>" +
          '<button type="button" class="detail-toggle" aria-expanded="false" aria-controls="' +
            detailId + '">Source &amp; details</button>' +
          '<div class="step-detail" id="' + detailId + '" hidden>' +
            '<p class="step-body">' + esc(s.body) + "</p>" +
            '<p class="step-meta"><span class="confidence' +
              (s.confidence === "confirm" ? " confirm" : "") + '">' +
              esc(confidenceText(s.confidence)) + '</span> · Source: <a href="' +
              esc(s.source.url) + '" rel="noopener">' + esc(s.source.label) +
              "</a> · verified " + esc(s.verifiedDate) + "</p>" +
          "</div></li>";
      }).join("");
      return '<section class="phase' + (i === currentPhase ? " is-active" : "") +
        '" aria-label="' + esc(p.phase.title) + '">' +
        '<p class="phase-no">Phase ' + (i + 1) + " of " + phases.length + "</p>" +
        "<h3>" + esc(p.phase.title) + "</h3>" +
        '<ol class="steps">' + steps + "</ol></section>";
      /* Affiliate slots (D.affiliateSlots) are not rendered until real,
         disclosed referral links exist. Empty placeholders help no one. */
    }).join("");

    var next = el("next-phase");
    next.textContent = currentPhase >= phases.length - 1 ? "Back to start" : "Next phase";
  }

  /* ---------- Steps / navigation ---------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll(".step"));

  function updateShareUrl(state) {
    try {
      var p = new URLSearchParams();
      p.set("route", state.route.id);
      p.set("price", String(num("price")));
      p.set("fees", String(num("dealer-fees")));
      window.history.replaceState(null, "",
        window.location.pathname + "?" + p.toString() + "#step-" + currentStep);
    } catch (e) { /* file:// in some browsers: sharing params are optional */ }
  }

  function render() {
    var state = currentInput();
    var codes = state.route.id.split("-");
    el("route-from").textContent = codes[0].toUpperCase();
    el("route-to").textContent = codes[1].toUpperCase();
    el("tax-hst").textContent = Math.round(state.route.tax.hstRate * 100) + "%";
    var ship = state.transport === "ship";
    el("travel-cost-label").textContent = ship ? "Shipping cost" : "Your travel cost";
    el("travel-cost-hint").textContent = ship
      ? "Your shipping quote." : "Flight or train, fuel, hotel. Your real number.";
    renderResults(state, calc(state.calcInput));
    renderChecklist(state);
    updateShareUrl(state);
  }

  function showStep(n, focus) {
    currentStep = Math.max(0, Math.min(5, n));
    sections.forEach(function (s) {
      s.hidden = Number(s.getAttribute("data-step")) !== currentStep;
    });
    var progress = el("progress");
    if (currentStep === 0) {
      progress.hidden = true;
    } else {
      progress.hidden = false;
      el("progress-label").textContent =
        "Step " + currentStep + " of 5 · " + S.stepNames[currentStep];
      el("progress-bar").setAttribute("aria-valuenow", String(currentStep));
      el("progress-fill").style.width = (currentStep / 5 * 100) + "%";
    }
    render();
    if (focus !== false) {
      window.scrollTo(0, 0);
      var heading = sections[currentStep].querySelector("h1, h2");
      if (heading) heading.focus({ preventScroll: true });
    }
  }

  document.querySelectorAll("[data-go]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      showStep(Number(btn.getAttribute("data-go")));
    });
  });
  el("use-financing").addEventListener("click", function () {
    financingOn = true;
    showStep(4);
  });
  el("skip-financing").addEventListener("click", function () {
    financingOn = false;
    showStep(4);
  });
  el("next-phase").addEventListener("click", function () {
    var count = visiblePhases(currentInput()).length;
    if (currentPhase >= count - 1) { currentPhase = 0; showStep(0); return; }
    currentPhase += 1;
    render();
    window.scrollTo(0, 0);
    var active = document.querySelector(".phase.is-active h3");
    if (active) { active.setAttribute("tabindex", "-1"); active.focus({ preventScroll: true }); }
  });
  el("phase-tabs").addEventListener("click", function (e) {
    var tab = e.target.closest("[data-phase]");
    if (!tab) return;
    currentPhase = Number(tab.getAttribute("data-phase"));
    render();
  });
  el("checklist").addEventListener("click", function (e) {
    var toggle = e.target.closest(".detail-toggle");
    if (!toggle) return;
    var detail = el(toggle.getAttribute("aria-controls"));
    var open = detail.hidden;
    detail.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "Hide details" : "Source & details";
  });
  el("breakdown-toggle").addEventListener("click", function () {
    var box = el("breakdown");
    var open = box.hidden;
    box.hidden = !open;
    this.setAttribute("aria-expanded", String(open));
    this.textContent = open ? "Hide the breakdown" : "See the breakdown";
  });
  el("print-button").addEventListener("click", function () { window.print(); });

  /* Route switch resets to that route's example, as before. */
  document.querySelectorAll('input[name="route"]').forEach(function (input) {
    input.addEventListener("change", function () {
      params = new URLSearchParams();
      currentPhase = 0;
      setExample(routeId());
      render();
    });
  });
  el("calc-form").addEventListener("input", render);
  el("calc-form").addEventListener("change", render);
  el("calc-form").addEventListener("submit", function (e) { e.preventDefault(); });

  window.addEventListener("hashchange", function () {
    var m = /^#step-(\d)$/.exec(window.location.hash);
    if (m && Number(m[1]) !== currentStep) showStep(Number(m[1]));
  });

  var start = /^#step-(\d)$/.exec(window.location.hash);
  showStep(start ? Number(start[1]) : 0, false);
})();
