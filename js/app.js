/* app.js — DOM wiring: form -> calculator -> results + checklist. */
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

  /* Static text */
  el("wordmark").textContent = S.brand;
  el("page-title").innerHTML = S.titleHtml || S.title;
  el("page-subtitle").textContent = S.subtitle;
  el("page-disclaimer").textContent = S.disclaimer;
  el("form-title").textContent = S.formTitle;
  el("results-title").textContent = S.resultsTitle;
  el("checklist-title").textContent = S.checklistTitle;
  el("print-button").textContent = S.printButton;
  el("print-button").addEventListener("click", function () { window.print(); });

  /* Route select */
  var routeSelect = el("route");
  Object.keys(D.routes).forEach(function (id) {
    var opt = document.createElement("option");
    opt.value = id;
    opt.textContent = D.routes[id].label + " (dealer purchase)";
    routeSelect.appendChild(opt);
  });

  /* Defaults: Dartmouth NS -> Quebec example; URL params override route/price/fees. */
  var params = new URLSearchParams(window.location.search);
  var defaultRoute = D.routes[params.get("route")] ? params.get("route") : "ns-qc";
  routeSelect.value = defaultRoute;
  function setExample(routeId) {
    var ex = D.routes[routeId].example;
    el("price").value = params.get("price") || ex.price;
    el("dealer-fees").value = params.get("fees") || ex.dealerFees;
    el("route-example").textContent = ex.note;
  }
  setExample(defaultRoute);
  el("travel-cost").value = 0;
  el("down-payment").value = 0;
  el("rate").value = 7.99;
  el("term").value = 84;

  function radio(name) {
    var checked = document.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : null;
  }
  function num(id) { return Number(el(id).value) || 0; }

  function currentInput() {
    var route = D.routes[routeSelect.value];
    var condition = radio("condition");
    var transport = radio("transport");
    var taxPath = el("tax-path").value;
    var clean = taxPath === "clean";
    return {
      route: route, condition: condition, fuel: radio("fuel"),
      transport: transport, taxPath: taxPath,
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
        winterTires: el("winter-tires").checked ? route.costs.winterTires : null,
        downPayment: num("down-payment"),
        annualRatePct: num("rate"),
        termMonths: num("term"),
      },
    };
  }

  function renderResults(state, r) {
    var route = state.route;
    var clean = state.taxPath === "clean";
    var dealerTaxLabel = clean
      ? "GST 5% (collected by dealer)"
      : route.origin + " HST " + Math.round(route.tax.hstRate * 100) + "% (collected by dealer, late path)";
    var rows = "";
    function row(label, amount, cls) {
      rows += '<tr class="' + (cls || "") + '"><td>' + esc(label) +
        '</td><td class="amount">' + esc(amount) + "</td></tr>";
    }
    function group(label) { rows += '<tr class="group"><td colspan="2">' + esc(label) + "</td></tr>"; }
    group("The car");
    row("Vehicle price", money(r.price));
    row("Dealer fees / admin", money(r.dealerFees));
    group("Tax");
    row(dealerTaxLabel, fmtExact.format(r.dealerTax));
    row("QST 9.975% (payable at the SAAQ" +
      (r.qstBase > r.taxableBase ? ", on estimated value " + money(r.qstBase) : "") + ")",
      fmtExact.format(r.qst));
    if (r.possibleRebate > 0) {
      row("Possible CRA rebate of provincial HST part (conditional, delayed — counted only in the low end)",
        "−" + money(r.possibleRebate), "sub");
    }
    group("Getting it home and registered");
    if (state.condition === "used") row("SAAQ mechanical inspection (estimate)", range(r.inspection));
    row("Quebec registration + plate (estimate range)", range(r.registration));
    if (state.transport === "drive") row(route.costs.permit.label, range(r.permit));
    row(state.transport === "drive" ? "Your travel cost (entered)" : "Your shipping cost (entered)",
      money(r.travelOrShipping));
    if (el("winter-tires").checked) row("Winter tires (estimate)", range(r.winterTires));
    row("All-in total", money(r.allInLow) + " – " + money(r.allInHigh), "total");
    if (num("term") > 0) {
      group("Financing, on your assumptions");
      row("Financed monthly (assumed " + num("rate") + "% / " + num("term") + " months, " +
        money(num("down-payment")) + " down)",
        money(r.financingLow.monthly) + " – " + money(r.financingHigh.monthly) + " /month");
      row("Total interest over the term (assumption)",
        money(r.financingLow.totalInterest) + " – " + money(r.financingHigh.totalInterest), "sub");
      row("Total paid including down payment (assumption)",
        money(r.financingLow.totalPaid) + " – " + money(r.financingHigh.totalPaid), "sub");
    }
    el("summary-total").textContent = money(r.allInLow) + " – " + money(r.allInHigh);
    el("summary-monthly").textContent = num("term") > 0
      ? money(r.financingLow.monthly) + " – " + money(r.financingHigh.monthly) +
        " /month, financed at an assumed " + num("rate") + "% over " + num("term") +
        " months with " + money(num("down-payment")) + " down"
      : "";
    el("summary-route").textContent = route.label + " · dealer purchase · " +
      (clean ? "clean tax path" : "late tax path");
    el("results").innerHTML = '<table class="costs"><tbody>' + rows + "</tbody></table>";
    el("results-note").textContent =
      "Assumptions: dealer tax and QST are each calculated on price + dealer fees" +
      (r.qstBase > r.taxableBase ? " (QST on the higher estimated value you entered)" : "") +
      "; QST is not charged on top of GST/HST. Inspection, registration and winter-tire figures are labelled estimates; " +
      "the luxury-vehicle surcharge and EV incentives are not included. " +
      (state.fuel === "ev"
        ? "Electric/plug-in: currently exempt from the luxury surcharge on the $40,000–$75,000 portion (changes Jan 1, 2027)."
        : "Gas/diesel/hybrid: check the luxury-vehicle surcharge step in the checklist if the car is worth over $40,000.");
  }

  function stepVisible(step, state) {
    if (!step.when) return true;
    return step.when.every(function (tag) {
      if (tag === "used" || tag === "new") return state.condition === tag;
      if (tag === "drive") return state.transport === "drive";
      if (tag === "late-tax") return state.taxPath === "late";
      return true;
    });
  }

  function confidenceText(confidence) {
    return confidence === "confirm" ? "Confirm in writing" :
      confidence.charAt(0).toUpperCase() + confidence.slice(1);
  }

  function renderChecklist(state) {
    var html = "";
    D.phases.forEach(function (phase, phaseIndex) {
      var steps = state.route.steps.filter(function (s) {
        return s.phase === phase.id && stepVisible(s, state);
      });
      if (!steps.length) return;
      html += '<section class="phase"><div class="phase-head">' +
        '<span class="phase-no">Phase ' + (phaseIndex + 1) + " of " + D.phases.length + "</span>" +
        "<h3>" + esc(phase.title) + '</h3><p class="phase-count">' + steps.length +
        (steps.length === 1 ? " step" : " steps") + '</p></div><ol class="steps">';
      steps.forEach(function (s) {
        html += '<li><div class="step-title">' + esc(s.title) + "</div>" +
          '<div class="step-body">' + esc(s.body) + "</div>" +
          '<div class="step-meta"><span class="confidence' + (s.confidence === "confirm" ? " confirm" : "") + '">' + esc(confidenceText(s.confidence)) +
          '</span> · Source: <a href="' + esc(s.source.url) + '" rel="noopener">' +
          esc(s.source.label) + "</a> · last verified " + esc(s.verifiedDate) + "</div></li>";
      });
      html += "</ol></section>";
      /* Affiliate slots (D.affiliateSlots) are not rendered until real,
         disclosed referral links exist. Empty placeholders help no one. */
    });
    el("checklist").innerHTML = html;
  }

  function updateShareUrl(state) {
    try {
      var p = new URLSearchParams();
      p.set("route", state.route.id);
      p.set("price", String(num("price")));
      p.set("fees", String(num("dealer-fees")));
      window.history.replaceState(null, "", window.location.pathname + "?" + p.toString());
    } catch (e) { /* file:// in some browsers: sharing params are optional */ }
  }

  function render() {
    var state = currentInput();
    var codes = state.route.id.split("-");
    el("route-from").textContent = codes[0].toUpperCase();
    el("route-to").textContent = codes[1].toUpperCase();
    el("route-words").textContent = state.route.label;
    el("seven-day-hst").textContent = Math.round(state.route.tax.hstRate * 100) + "%";
    renderResults(state, calc(state.calcInput));
    renderChecklist(state);
    updateShareUrl(state);
  }

  routeSelect.addEventListener("change", function () {
    params = new URLSearchParams(); /* route switch resets to that route's example */
    setExample(routeSelect.value);
    render();
  });
  el("calc-form").addEventListener("input", render);
  el("calc-form").addEventListener("change", render);
  render();
})();
