/*
This Source Code Form is subject to the terms of the Mozilla Public
License, v. 2.0. If a copy of the MPL was not distributed with this
file, You can obtain one at https://mozilla.org/MPL/2.0/.
*/
/* app.js — step-by-step process: questions -> number -> checklist.
   One screen at a time. Math lives in calculator.js, rules in
   provinces.js (per-province modules) composed by data.js. */
(function () {
  "use strict";
  var S = window.CPStrings;
  var D = window.CPData;
  var H = window.CPHelpers;
  var calc = window.CPCalculator.calculateRoute;
  var bcPstBand = window.CPCalculator.bcPstBand;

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
  /* Parse user numbers (helpers.js): grouping commas/spaces/dots and
     comma decimals accepted (1,234.56 · 1.234,56 · 7,99). Garbage is
     detected, never silently read as $0 — fields validate visibly. */
  function parseNum(raw) {
    var parsed = H.parseMoneyInput(raw);
    return parsed.ok ? parsed.value : 0;
  }
  function num(id) { return parseNum(el(id).value); }
  function fieldParse(id) { return H.parseMoneyInput(el(id).value); }
  function rawInvalid(id) { return !fieldParse(id).ok; }
  function setMoney(id, value, showZero) {
    el(id).value = value ? fmtNum.format(value) : showZero ? "0" : "";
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
      "$13.20, 24 hours, one move.",
    "Ontario HST is 13% — the clean path avoids the provincial part":
      "Within 7 days: GST 5% only. Late: full 13% HST.",
    "Ontario dealer paperwork":
      "Bill of sale needs VIN, price, tax and the dealer's HST number.",
    "Ontario Special Permit: $23.50, 10 days":
      "$23.50, 10 days, in person.",
    "Tax: GST 5% at the dealer, QST 9.975% at the SAAQ":
      "No HST timing rule on this route. QST is paid at the SAAQ.",
    "Ontario tax on a dealer purchase: 13% total":
      "13% total. Where you pay it depends on the dealer's province.",
    "Documents and the 6-day deadline":
      "ServiceOntario in person, within 6 days of the sale.",
    "Bind Ontario insurance before driving":
      "Insurance proof is required before plates are issued.",
    "Safety Standards Certificate (DriveON)":
      "DriveON inspection, valid 36 days. Budget $100–$200 (estimate).",
    "Winter tires: no Ontario mandate":
      "No legal requirement; insurers must offer a discount.",
    "Register at ServiceOntario: fees":
      "$59 plate + permit, or $32 permit only. Validation $0.",
    "EV incentives: none from Ontario; federal EVAP may apply":
      "Federal EVAP up to $5,000 / $2,500 for a new EV — not in the total.",
    "If you paid Nova Scotia HST: claim the 1% back from CRA":
      "Claim the 1% difference back with form GST495.",
    "BC PST is due at registration — the rate jumps by price":
      "Cliff rate on price + dealer fees. No credit for tax paid elsewhere. Confirm in writing.",
    "Dealer tax before BC PST":
      "GST 5% on the clean path; full HST if you register late.",
    "Insurance: Basic Autoplan, plus a binder to get home":
      "Basic Autoplan at registration; binder + permit for the drive.",
    "BC safety inspection (used vehicles)":
      "Designated facility inspection. Budget $100–$200 (estimate).",
    "New vehicle: no BC safety inspection":
      "New cars skip it — bring the NVIS instead.",
    "Winter tires on designated BC highways, Oct 1 to Apr 30":
      "M+S or mountain/snowflake, 3.5 mm tread, on designated highways.",
    "Register at an Autoplan broker: documents and fees":
      "Fees $82–$178. BC PST and insurance are paid here too.",
    "Alberta tax: GST 5%, no PST":
      "GST 5% only, plus $200/year if the car is battery-electric.",
    "Bind Alberta insurance before driving":
      "Private insurance, at least $200,000 liability, before registration.",
    "Alberta Out of Province inspection (used vehicles)":
      "Licensed facility; certificate back within 14 days. $100–$200 estimate.",
    "New vehicle: inspection exemption to confirm":
      "Possible exemption within 90 days — confirm with a registry agent.",
    "Winter tires: no Alberta mandate":
      "No legal requirement in Alberta.",
    "Register at a registry agent: documents and fees":
      "$87 + up to $15. Vehicle must be in Alberta.",
    "Battery-electric vehicles: $200/year Alberta EV tax":
      "First year is included in the total. Hybrids are excluded.",
    "Quebec drive-out: QST is charged up front, rebated later":
      "About 10% of the price is tied up until the VD-60.R-V rebate.",
    "Quebec dealer paperwork":
      "Contract, previous registration or NVIS, tax itemized.",
    "SAAQ temporary registration certificate: 4 days":
      "In person at the SAAQ. Price to confirm.",
    "Claim the QST back from Revenu Québec (form VD-60.R-V)":
      "Out of Quebec within 30 days, exclusive use outside Quebec, proof kept.",
    "BC PST exemption: sign FIN 440 before you pay":
      "Non-resident, use outside BC, not registered in BC. Sign before the sale.",
    "BC dealer paperwork":
      "Bill of sale with tax itemized; keep the signed FIN 440.",
    "ICBC Temporary Operation Permit: 1–15 days":
      "Via an Autoplan broker. Price to confirm.",
    "Alberta dealer paperwork":
      "Bill of sale with GST itemized; previous registration or NVIS.",
    "Alberta in-transit permit: up to 7 days out of province":
      "$15 + up to $15, registry agent. ID, insurance, ownership proof.",
  };
  var PHASE_TAB = {
    "before-pay": "Pay",
    "before-drive": "Drive",
    "after-arrive": "Arrive",
    "registration": "Register",
  };

  /* ---------- State ---------- */
  var currentStep = 0;
  var landingStage = 0; /* 0 = destination screen, 1 = origin screen */
  var currentPhase = 0;
  /* Provenance of the two money figures. "Dirty" = typed by the user
     or carried in a shared link; example figures follow the route
     until replaced. Example labelling keys off provenance, not off
     the other answers. */
  var priceDirty = false, feesDirty = false;
  var priceFromExample = false, feesFromExample = false;
  var priceFromLink = false, feesFromLink = false;
  var linkNotes = []; /* [{field, text}] clamped/invalid link values */
  var checkedSteps = {}; /* session only; prints as empty boxes */
  var openDetails = {};
  var checklistSig = "";

  /* Destination and origin are chosen on two landing screens;
     neither is preselected. Until both are chosen, hidden screens
     render against a fallback route but nothing is shown, printed or
     written to the URL as if it were a chosen-route estimate. */
  function destinationCode() { return radio("destination"); }
  function originCode() { return radio("origin"); }
  function routeChosen() {
    var d = destinationCode(), o = originCode();
    return Boolean(d && o && d !== o && D.routes[o.toLowerCase() + "-" + d.toLowerCase()]);
  }
  function routeId() {
    if (!routeChosen()) return "ns-qc";
    return originCode().toLowerCase() + "-" + destinationCode().toLowerCase();
  }
  function financingOn() { return radio("paying") === "financing"; }

  function setExample(id) {
    var ex = D.routes[id].example;
    if (!priceDirty) { setMoney("price", ex.price); priceFromExample = true; }
    if (!feesDirty) { setMoney("dealer-fees", ex.dealerFees); feesFromExample = true; }
  }
  function exampleInfo() {
    return H.exampleState(priceFromExample, feesFromExample);
  }
  function isExample() {
    return routeChosen() && exampleInfo().isExample;
  }
  function linkNoteText() {
    return linkNotes.map(function (n) { return n.text; }).join(" ");
  }
  /* The origin row matching the destination is disabled in place,
     with a visible "Same province" hint. Exactly one row carries the
     hint, so the list height never changes between destinations. */
  function syncOriginDisabled() {
    var dest = destinationCode();
    D.originCodes.forEach(function (code) {
      var input = el("origin-" + code.toLowerCase());
      var row = el("origin-row-" + code.toLowerCase());
      var hint = el("origin-same-" + code.toLowerCase());
      var disabled = code === dest;
      input.disabled = disabled;
      if (disabled && input.checked) input.checked = false;
      row.classList.toggle("is-disabled", disabled);
      hint.hidden = !disabled;
      if (disabled) {
        row.setAttribute("aria-disabled", "true");
        input.setAttribute("aria-describedby", hint.id);
      } else {
        row.removeAttribute("aria-disabled");
        input.removeAttribute("aria-describedby");
      }
    });
  }

  /* Share links carry origin + destination + price + fees; the old
     route=ns-qc form (any case) is still read. Link figures fill the
     fields — including fees=0 — and are marked dirty so route
     examples never overwrite them. Over-cap values are capped and
     unusable values fall back to the labelled example; both are
     noted on screen, never silently substituted. */
  (function () {
    var shared = H.parseShareParams(window.location.search,
      D.destinationCodes, D.originCodes);
    if (shared.destination) setRadio("destination", shared.destination);
    if (shared.origin) setRadio("origin", shared.origin);
    syncOriginDisabled();
    if (shared.priceFromLink) {
      priceDirty = true; priceFromLink = true;
      setMoney("price", shared.price);
    }
    if (shared.feesFromLink) {
      feesDirty = true; feesFromLink = true;
      setMoney("dealer-fees", shared.fees, shared.fees === 0);
    }
    shared.clamped.forEach(function (field) {
      linkNotes.push({ field: field, text: "The " +
        (field === "price" ? "price" : "dealer fees") +
        " in that link was over $10,000,000 and was capped at $10,000,000. Check it before you rely on the total." });
    });
    shared.invalid.forEach(function (field) {
      linkNotes.push({ field: field, text: "The " +
        (field === "price" ? "price" : "dealer fees") +
        " in that link wasn't usable, so the example " +
        (field === "price" ? "price" : "fees") + " is shown. Replace it with your car's." });
    });
    if (shared.destination && !shared.origin) landingStage = 1;
  })();
  setExample(routeId());
  el("rate").value = "7.99";
  el("term").value = "84";
  el("wordmark").textContent = S.brand;

  function currentInput() {
    var route = D.routes[routeId()];
    var destModule = route.destinationModule;
    var condition = radio("condition");
    var transport = radio("transport");
    var taxAnswer = radio("tax-answer") || "unsure";
    var fin = financingOn();
    var inspectionApplies = destModule.inspection &&
      (destModule.inspection.appliesTo === "all" || condition === "used");
    return {
      route: route, condition: condition, fuel: radio("fuel"),
      transport: transport, taxAnswer: taxAnswer,
      calcInput: {
        origin: route.originCode,
        destination: route.destinationCode,
        price: num("price"),
        dealerFees: num("dealer-fees"),
        estimatedValue: route.destinationCode === "QC" && condition === "used"
          ? num("estimated-value") : 0,
        condition: condition,
        fuel: radio("fuel"),
        transport: transport,
        taxAnswer: taxAnswer,
        inspection: inspectionApplies ? route.costs.inspection : null,
        registration: route.costs.registration,
        permit: transport === "drive" ? route.costs.permit : null,
        travelOrShipping: num("travel-cost"),
        winterTires: destModule.winterTires && radio("winter") === "not-included"
          ? route.costs.winterTires : null,
        downPayment: fin ? num("down-payment") : 0,
        annualRatePct: num("rate"),
        termMonths: fin ? num("term") : 0,
      },
    };
  }

  /* ---------- Field validation ----------
     Garbage in any money field is an error the user sees, never a
     silent $0. aria-describedby names the error only while it is
     shown. */
  var FIELDS = {
    "price": { box: "price-box", error: "price-error", hint: "price-hint",
      label: "the advertised price", example: "30000", allowBlank: false, allowZero: false },
    "dealer-fees": { box: "fees-box", error: "fees-error", hint: "fees-hint",
      label: "dealer fees", example: "499", allowBlank: true, allowZero: true },
    "estimated-value": { box: "estimated-box", error: "estimated-error", hint: "estimated-hint",
      label: "the estimated value", example: "24000", allowBlank: true, allowZero: true },
    "travel-cost": { box: "travel-box", error: "travel-error", hint: "travel-cost-hint",
      label: "the travel or delivery cost", example: "400", allowBlank: true, allowZero: true },
    "down-payment": { box: "down-box", error: "down-error", hint: "down-hint",
      label: "the down payment", example: "5000", allowBlank: true, allowZero: true },
    "rate": { box: "rate-box", error: "rate-error", hint: null },
    "term": { box: "term-box", error: "term-error", hint: null },
  };
  function syncDownDescribedby() {
    var parts = ["down-hint"];
    if (el("down-error").classList.contains("is-visible")) parts.push("down-error");
    if (!el("down-warning").hidden) parts.push("down-warning");
    el("down-payment").setAttribute("aria-describedby", parts.join(" "));
  }
  function setFieldError(id, message) {
    var f = FIELDS[id];
    var input = el(id), error = el(f.error);
    if (message) {
      error.textContent = message;
      error.classList.add("is-visible");
      el(f.box).classList.add("invalid");
      input.setAttribute("aria-invalid", "true");
    } else {
      error.classList.remove("is-visible");
      el(f.box).classList.remove("invalid");
      input.removeAttribute("aria-invalid");
    }
    if (id === "down-payment") { syncDownDescribedby(); return; }
    var parts = [];
    if (f.hint) parts.push(f.hint);
    if (message) parts.push(f.error);
    if (parts.length) input.setAttribute("aria-describedby", parts.join(" "));
    else input.removeAttribute("aria-describedby");
  }
  function validateMoneyField(id) {
    var f = FIELDS[id];
    var parsed = fieldParse(id);
    if (!parsed.ok) {
      setFieldError(id, "Enter " + f.label + " as a number, like " + f.example +
        (f.allowBlank ? " — or leave it blank." : "."));
      return false;
    }
    if (parsed.blank && !f.allowBlank) {
      setFieldError(id, "Enter " + f.label + ".");
      return false;
    }
    if (!parsed.blank && parsed.value === 0 && !f.allowZero) {
      setFieldError(id, "Enter " + f.label + " — it cannot be $0.");
      return false;
    }
    if (parsed.value > H.MAX_MONEY) {
      setFieldError(id, "That is over $10,000,000 for " + f.label + " — check the amount.");
      return false;
    }
    setFieldError(id, null);
    return true;
  }
  function softValidate(id) {
    var f = FIELDS[id];
    var parsed = fieldParse(id);
    var looksValid = parsed.ok && parsed.value <= H.MAX_MONEY &&
      (f.allowBlank || !parsed.blank) &&
      (f.allowZero || parsed.blank || parsed.value > 0);
    if (looksValid) setFieldError(id, null);
    else if (el(f.error).classList.contains("is-visible")) validateMoneyField(id);
    return looksValid;
  }
  function estimatedApplies() {
    return routeChosen() && destinationCode() === "QC" && radio("condition") === "used";
  }

  /* ---------- The number ---------- */
  function taxChunkLabel(state, r) {
    if (state.transport === "ship") return "Dealer delivers in " + state.route.destination;
    if (r.mode === "clean") return "Registered within 7 days";
    if (r.mode === "late") return "Registered after 7 days";
    if (r.mode === "qst-drive-out") {
      return state.taxAnswer === "no" ? "QST paid, no rebate" : "QST rebated later";
    }
    if (r.mode === "fin-440") return "FIN 440 exemption";
    if (r.mode === "bc-pst-upfront") return "No FIN 440 exemption";
    if (r.mode === "gst-only") return "GST 5% only";
    return "Tax: not sure";
  }

  function renderResults(state, r) {
    var route = state.route;
    var destModule = route.destinationModule;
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
    r.taxLines.forEach(function (line) {
      var label = line.label;
      if (route.destinationCode === "QC" && line.kind === "registration" &&
          r.qstBase > r.taxableBase) {
        label = "QST 9.975% (at the SAAQ, on estimated value " + money(r.qstBase) + ")";
      }
      row(label, fmtExact.format(line.amount));
    });
    if (r.possibleRebate > 0) {
      row(r.rebateLabel, "−" + money(r.possibleRebate), "sub");
    }
    group("Getting it home");
    if (state.calcInput.inspection) {
      row(destModule.inspection.label, range(r.inspection));
    }
    row(destModule.registration.label, range(r.registration));
    if (r.evFee > 0) row("Alberta battery-electric tax, first year", money(r.evFee));
    if (state.transport === "drive") row(route.costs.permit.label, range(r.permit));
    row(state.transport === "drive" ? "Your travel cost" : "Dealer delivery / shipping cost",
      money(r.travelOrShipping));
    if (state.calcInput.winterTires) row("Winter tires (estimate)", range(r.winterTires));
    row("Estimated total", money(r.allInLow) + " – " + money(r.allInHigh), "total");
    if (showFinancing) {
      group("Financing, on your assumptions" +
        (r.possibleRebate > 0 ? " (low end after rebate)" : ""));
      row("Monthly (assumed " + num("rate") + "% / " + num("term") + " months, " +
        money(num("down-payment")) + " down)",
        money(r.financingLow.monthly) + " – " + money(r.financingHigh.monthly) + " /month");
      row("Total interest (assumption)",
        money(r.financingLow.totalInterest) + " – " + money(r.financingHigh.totalInterest), "sub");
      row("Total paid, down payment included (assumption)",
        money(r.financingLow.totalPaid) + " – " + money(r.financingHigh.totalPaid), "sub");
    }

    el("summary-route").textContent = "○ " + route.originCode +
      " ──── ■ " + route.destinationCode;
    var primaryLabel = "";
    if (r.alternate) {
      primaryLabel = r.mode === "clean" ? " · within 7 days" : " · with FIN 440";
    }
    el("summary-label").textContent =
      (isExample() ? "Example total" : "Estimated all-in total") + primaryLabel;
    el("summary-total").textContent = money(r.allInLow) + " – " + money(r.allInHigh);
    var rangeParts = [];
    if (state.calcInput.inspection &&
        destModule.inspection.low !== destModule.inspection.high) rangeParts.push("inspection");
    if (destModule.registration.low !== destModule.registration.high) rangeParts.push("registration");
    if (state.transport === "drive" &&
        route.costs.permit.low !== route.costs.permit.high) rangeParts.push("permit");
    if (state.calcInput.winterTires) rangeParts.push("winter tires");
    var notIncluded = {
      QC: "insurance, luxury surcharge, EV incentives",
      ON: "insurance, EV incentives",
      BC: "insurance premium, EV incentives",
      AB: "insurance, EV incentives",
    }[route.destinationCode];
    var partial = exampleInfo().partialExample;
    el("range-note").textContent =
      (rangeParts.length
        ? "The range covers " + rangeParts.join(", ") + " estimates"
        : "Fees are fixed on this route") +
      (r.possibleRebate > 0 ? " and the possible rebate (low end only)" : "") +
      ". Not included: " + notIncluded + "." +
      (partial === "price"
        ? " The price is still the example figure — replace it with your car's."
        : partial === "fees"
          ? " Dealer fees are still the example figure — replace them with your car's."
          : "") +
      (linkNoteText() ? " " + linkNoteText() : "");
    var cashText;
    if (route.destinationCode === "QC") {
      cashText = "Cash needed at the SAAQ: about " +
        money(r.cashAtRegistrationLow) + "–" + money(r.cashAtRegistrationHigh) +
        " for QST and registration.";
    } else if (r.registrationTax > 0) {
      cashText = "Cash needed at " + destModule.officeWithArticle + ": about " +
        money(r.cashAtRegistrationLow) + "–" + money(r.cashAtRegistrationHigh) +
        " for registration tax and fees" +
        (route.destinationCode === "BC" ? ", plus your insurance premium" : "") + ".";
    } else {
      cashText = "Cash needed at " + destModule.officeWithArticle + ": about " +
        money(r.cashAtRegistrationLow) + "–" + money(r.cashAtRegistrationHigh) +
        " for registration fees" +
        (r.evFee > 0
          ? " and the $200 first-year battery-electric tax. No purchase tax is due at registration on this route."
          : ". No tax is due at registration on this route.");
    }
    if (r.possibleRebate > 0) {
      cashText += " Up front you also pay the " + money(r.possibleRebate) +
        " that the rebate would later return, if you qualify.";
    }
    el("cash-line").textContent = cashText;
    var downWarning = el("down-warning");
    var down = num("down-payment");
    if (financingOn() && down > r.allInHigh) {
      downWarning.textContent = "Down payment is more than the estimated total (" +
        money(r.allInLow) + " – " + money(r.allInHigh) +
        "), so the monthly payment shows $0. Check the amount.";
      downWarning.hidden = false;
    } else if (financingOn() && down > r.allInLow) {
      downWarning.textContent = "Down payment is more than the low end of the estimated total (" +
        money(r.allInLow) + "), so the low-end monthly payment shows $0.";
      downWarning.hidden = false;
    } else {
      downWarning.hidden = true;
      downWarning.textContent = "";
    }
    syncDownDescribedby();
    el("summary-monthly").textContent = showFinancing
      ? money(r.financingLow.monthly) +
        (r.possibleRebate > 0 ? " (after rebate)" : "") +
        " – " + money(r.financingHigh.monthly) +
        " /month · assumed " + num("rate") + "% over " + num("term") +
        " months · " + money(num("down-payment")) + " down"
      : radio("paying") === "skip"
        ? "Financing not included."
        : "Paying in full — no financing cost added.";
    el("results").innerHTML = '<table class="costs"><tbody>' + rows + "</tbody></table>";
    var note = "Tax is calculated on price + dealer fees" +
      (route.destinationCode === "QC" && r.qstBase > r.taxableBase
        ? " (QST on the higher estimated value)" : "") + ". ";
    if (route.destinationCode === "QC") {
      note += "Inspection, registration and winter tires are estimates. " +
        "Insurance, the luxury surcharge and EV incentives are not included" +
        (state.fuel === "bev" || state.fuel === "phev"
          ? " — EVs are currently exempt from the surcharge on the $40,000–$75,000 portion (changes Jan 1, 2027)."
          : " — see the surcharge step if the car is worth over $40,000.");
    } else if (route.destinationCode === "BC") {
      note += "The BC PST rate is a cliff rate on the whole amount, and the rate band is set from price + dealer fees — confirm that amount in writing" +
        (state.fuel === "bev" || state.fuel === "phev"
          ? ", at the zero-emission thresholds in effect until Feb 22, 2027" : "") +
        ". Inspection and winter tires are estimates; insurance premium and EV incentives are not included.";
    } else if (route.destinationCode === "ON") {
      note += "The inspection is an estimate. Insurance and EV incentives are not included.";
    } else {
      note += "The inspection is an estimate. Insurance and EV incentives are not included" +
        (r.evFee > 0 ? "; the $200/year battery-electric tax is included for the first year." : ".");
    }
    /* BC PST near-cliff warning wherever BC PST is in either total. */
    var bcPstInTotal = route.destinationCode === "BC" ||
      (route.originCode === "BC" &&
        (r.mode === "bc-pst-upfront" || (r.alternate && r.alternate.mode === "bc-pst-upfront")));
    if (bcPstInTotal) {
      var band = bcPstBand(num("price"), num("dealer-fees"),
        state.fuel === "bev" || state.fuel === "phev");
      if (band.feesCrossedThreshold !== null) {
        note += " Dealer fees push price + fees over the " +
          money(band.feesCrossedThreshold) + " BC PST threshold, so the higher " +
          Math.round(band.rate * 100) + "% rate applies to the whole amount.";
      } else if (band.amountToNextThreshold !== null &&
          band.amountToNextThreshold <= 1000) {
        note += " Price + fees is " + money(band.amountToNextThreshold) +
          " below the " + money(band.nextThreshold) + " BC PST threshold — " +
          "that much more in fees would raise the rate on the whole amount.";
      }
      if (route.originCode === "BC" && route.destinationCode !== "BC") {
        note += " The BC PST rate band is set from price + dealer fees — confirm in writing.";
      }
    }
    el("results-note").textContent = note;
    el("disclaimer-confirm").textContent = "Confirm with the dealer, " +
      destModule.officeWithArticle + ", and CRA" +
      (route.destinationCode === "QC" || route.originCode === "QC"
        ? "/Revenu Québec." : ".");

    /* Assumptions strip: check-answers, compressed. Tap to edit. */
    var chunks = [
      [route.label, 0],
      ["Price " + money(num("price")), 1],
      [state.condition === "used" ? "Used" : "New", 2],
      [state.fuel === "bev" ? "Battery electric" :
       state.fuel === "phev" ? "Plug-in hybrid" : "Gas / diesel / hybrid", 2],
      [state.transport === "drive" ? "Driving" : "Dealer ships it", 3],
      [(state.transport === "drive" ? "Travel " : "Delivery ") + money(num("travel-cost")), 3],
    ];
    if (destModule.winterTires) {
      chunks.push([radio("winter") === "included"
        ? "Winter tires included" : "Winter tires to buy", 3]);
    }
    chunks.push([state.taxAnswer === "unsure" && r.alternate
      ? taxChunkLabel(state, r) + " / not sure"
      : taxChunkLabel(state, r), 4]);
    chunks.push([showFinancing ? "Financing" :
      radio("paying") === "skip" ? "Financing skipped" : "Paying in full", 5]);
    el("assumptions").innerHTML = chunks.map(function (c) {
      return '<button type="button" data-go="' + c[1] + '" aria-label="' +
        esc(c[0]) + ' — change">' + esc(c[0]) + "</button>";
    }).join("");
    el("print-assumptions").textContent =
      (isExample() ? "Example total. " : "Estimated total. ") +
      "Assumptions: " + chunks.map(function (c) { return c[0]; }).join(" · ") +
      (showFinancing
        ? " · Assumed " + num("rate") + "% over " + num("term") + " months, " +
          money(num("down-payment")) + " down (example rate, not a quote)"
        : "") +
      (partial === "price" ? " · Price is still the example figure" : "") +
      (partial === "fees" ? " · Dealer fees are still the example figure" : "") +
      (linkNoteText() ? " · " + linkNoteText() : "") + ".";

    /* "Not sure" gets both totals at equal rank, where the answer
       changes up-front tax. */
    var unsureBlock = el("unsure-block");
    if (r.alternate) {
      el("summary-total-late-label").textContent = r.alternate.label;
      el("summary-total-late").textContent =
        money(r.alternate.allInLow) + " – " + money(r.alternate.allInHigh);
      el("summary-monthly-late").textContent = showFinancing &&
          r.alternate.financingLow
        ? money(r.alternate.financingLow.monthly) +
          (r.alternate.possibleRebate > 0 ? " (after rebate)" : "") +
          " – " + money(r.alternate.financingHigh.monthly) + " /month on the same assumptions"
        : "";
      el("summary-late-note").textContent = route.originCode === "BC"
        ? "BC PST charged by the dealer on top of " + route.destination +
          " tax. Sign FIN 440 before you pay to avoid it."
        : route.destinationCode === "QC"
          ? "Full HST charged by the dealer, QST still due. Low end assumes the CRA rebate is approved."
          : "Full " + route.origin + " HST charged by the dealer" +
            (r.registrationTax > 0 || route.destinationCode === "BC"
              ? ", " + route.destination + " tax still due" : "") +
            ". Low end assumes the CRA rebate is approved.";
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
      /* Insurance is needed before registration/first drive whether
         you drive home or the dealer delivers — explicit tag, no
         title matching. Permits ("drive") are driving only. */
      if (tag === "insurance") return true;
      if (tag === "drive") return state.transport === "drive";
      if (tag === "late-tax") {
        /* HST origin, driving: late answer, or not sure (both totals). */
        return state.transport === "drive" && state.taxAnswer !== "yes";
      }
      if (tag === "qst-rebate") {
        return state.route.originCode === "QC" && state.transport === "drive" &&
          state.taxAnswer !== "no";
      }
      if (tag === "bev") return state.fuel === "bev";
      if (tag === "zev") return state.fuel === "bev" || state.fuel === "phev";
      return true;
    });
  }
  function phaseTitle(phase, route) {
    if (phase.id === "after-arrive") return "After you arrive in " + route.destination;
    if (phase.id === "registration") return route.destinationModule.registrationPhaseTitle;
    return phase.title;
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
        phase: { id: phase.id, title: phaseTitle(phase, state.route) },
        steps: state.route.steps.filter(function (s) {
          return s.phase === phase.id && stepVisible(s, state);
        }),
      };
    }).filter(function (p) { return p.steps.length; });
  }

  /* One-line summary per step, destination-aware where the rule is:
     permit recognition names the destination province and its office
     (SAAQ / ServiceOntario / ICBC Autoplan broker / Alberta registry
     agent), and dealer-delivery answers replace drive-out lines when
     the dealer ships the car. */
  var PERMIT_TITLES = [
    "Nova Scotia In-Transit Permit: $13.20, 24 hours, one move",
    "Ontario Special Permit: $23.50, 10 days",
    "SAAQ temporary registration certificate: 4 days",
    "ICBC Temporary Operation Permit: 1–15 days",
    "Alberta in-transit permit: up to 7 days out of province",
  ];
  function shortLine(step, state) {
    var route = state.route;
    var office = route.destinationModule.officeWithArticle;
    if (PERMIT_TITLES.indexOf(step.title) !== -1) {
      return (SHORT[step.title] || "") + " " + route.destination +
        " validity not confirmed — ask " + office + ".";
    }
    if (state.transport === "ship") {
      if (step.title === "Understand the two tax paths before you sign" ||
          step.title === "Nova Scotia HST is 14% — the clean path avoids the provincial part" ||
          step.title === "Ontario HST is 13% — the clean path avoids the provincial part" ||
          step.title === "Dealer tax before BC PST") {
        return "Dealer delivers in " + route.destination +
          " — no 7-day deadline. Get the tax treatment in writing.";
      }
      if (step.title === "Quebec drive-out: QST is charged up front, rebated later") {
        return "Dealer delivers outside Quebec: QST does not apply.";
      }
      if (step.title === "BC PST exemption: sign FIN 440 before you pay") {
        return "Seller ships out of BC: BC PST exempt. Keep the paperwork.";
      }
      if (step.when && step.when.indexOf("insurance") !== -1) {
        return "Bind insurance before registration and your first drive.";
      }
    }
    return SHORT[step.title] || step.body.split(". ")[0] + ".";
  }

  function renderChecklist(state) {
    var sig = [state.route.id, state.condition, state.fuel, state.transport,
      state.taxAnswer, currentPhase].join("|");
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
          '<p class="step-short">' + esc(shortLine(s, state)) + "</p>" +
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
    /* Only what the user actually chose/typed is written: provinces
       once picked, price/fees once typed or shared (example figures
       are written only with a complete route, as the share link).
       Nothing here preselects a route the user has not chosen. */
    var p = new URLSearchParams();
    if (originCode()) p.set("origin", originCode());
    if (destinationCode()) p.set("destination", destinationCode());
    if ((routeChosen() || priceDirty) && fieldParse("price").ok && num("price") > 0) {
      p.set("price", String(num("price")));
    }
    if ((routeChosen() || feesDirty) && fieldParse("dealer-fees").ok) {
      p.set("fees", String(num("dealer-fees")));
    }
    var q = p.toString();
    return window.location.pathname + (q ? "?" + q : "") + "#step-" + currentStep;
  }
  function updateShareUrl(push) {
    try {
      var state = { step: currentStep, stage: landingStage };
      if (push) window.history.pushState(state, "", shareUrl());
      else window.history.replaceState(state, "", shareUrl());
    } catch (e) { /* file:// in some browsers: sharing params are optional */ }
  }

  /* The tax screen asks only the question that changes tax on this
     route; otherwise it is a short cash-flow warning with no options. */
  function renderTaxScreen(state, r) {
    var route = state.route;
    var dest = route.destination;
    var title = el("step4-title"), lede = el("tax-lede");
    var options = el("tax-options");
    function setOptions(yesTitle, yesSub, noTitle, noSub, unsureSub) {
      options.hidden = false;
      el("tax-legend").textContent = title.textContent;
      el("tax-yes-title").textContent = yesTitle;
      el("tax-yes-sub").textContent = yesSub;
      el("tax-no-title").textContent = noTitle;
      el("tax-no-sub").textContent = noSub;
      el("tax-unsure-sub").textContent = unsureSub;
    }
    var base = num("price") + num("dealer-fees");
    if (state.transport === "ship") {
      title.textContent = "The dealer delivers the car in " + dest + ".";
      lede.textContent = {
        QC: "Delivered in Quebec, the dealer charges GST 5% only. You pay QST 9.975% at the SAAQ. No 7-day deadline applies.",
        ON: "Delivered in Ontario, the dealer collects Ontario HST 13%. Nothing more is due at ServiceOntario.",
        BC: "Delivered in BC, the dealer charges GST 5% only. You pay BC PST at the Autoplan broker. No 7-day deadline applies.",
        AB: "Delivered in Alberta, the dealer charges GST 5% only. Alberta charges no tax at registration" +
          (state.fuel === "bev" ? ", except the $200/year battery-electric tax." : "."),
      }[route.destinationCode];
      options.hidden = true;
      return;
    }
    if (route.originCode === "ON" || route.originCode === "NS") {
      var hst = route.originCode === "ON" ? "13%" : "14%";
      title.textContent = "Will you register the car in " + dest +
        " within 7 days after delivery?";
      lede.textContent = "The dealer needs dated proof of your " + dest +
        " registration. Your answer decides the dealer tax.";
      var yesSub = {
        QC: "Dealer charges 5% GST. You pay 9.975% QST at the SAAQ.",
        ON: "Dealer charges 13% Ontario HST. Nothing more at ServiceOntario.",
        BC: "Dealer charges 5% GST. You pay BC PST at the Autoplan broker.",
        AB: "Dealer charges 5% GST. No tax at registration in Alberta" +
          (state.fuel === "bev" ? ", except the $200/year battery-electric tax." : "."),
      }[route.destinationCode];
      var noSub = {
        QC: "Dealer charges " + hst + " HST, and QST is still due at the SAAQ.",
        ON: "Dealer charges 14% Nova Scotia HST. Claim the 1% difference back later (GST495) if you qualify.",
        BC: "Dealer charges " + hst + " HST, and BC PST is still due in full.",
        AB: "Dealer charges " + hst + " HST. Claim the provincial part back later (GST495) if you qualify.",
      }[route.destinationCode];
      var delta = r.alternate
        ? Math.round(r.alternate.taxUpfront - r.taxUpfront)
        : Math.round(base * (route.originCode === "ON" ? 0.08 : 0.09) *
            (route.destinationCode === "ON" ? 1 / 9 : 1));
      if (delta > 0) noSub += " About " + money(delta) + " more to pay up front.";
      setOptions("Yes — within 7 days", yesSub, "No — after 7 days", noSub,
        "Both totals are shown" +
        (delta > 0 ? ". The difference is about " + money(delta) +
          " up front, so do not guess." : ". Do not guess."));
      return;
    }
    if (route.originCode === "QC") {
      var qst = Math.round(base * 0.09975);
      title.textContent = "Driving out of Quebec? QST is charged up front.";
      lede.textContent = "The dealer charges GST 5% plus QST 9.975%" +
        (qst > 0 ? " (about " + money(qst) + ")" : "") + ", and " +
        (route.destinationCode === "AB"
          ? (state.fuel === "bev"
              ? "Alberta's $200/year battery-electric tax is still due"
              : "Alberta charges no tax at registration")
          : dest + " tax is still due") + ". The QST can be rebated (form VD-60.R-V) if the car " +
        "leaves Quebec within 30 days and is used exclusively outside Quebec.";
      setOptions(
        "Yes — out of Quebec within 30 days",
        "Low end of the total assumes the QST rebate is approved. Cash up front includes the QST.",
        "No — I will not claim the rebate",
        "The QST stays paid. The total includes it in full.",
        "The range covers it: low end with the rebate, high end without. Do not guess.");
      return;
    }
    if (route.originCode === "BC") {
      title.textContent = "Sign the BC PST exemption (FIN 440).";
      lede.textContent = "Non-resident, car for use outside BC, not registered in BC: " +
        "sign FIN 440 before you pay and BC PST is exempt. Without it, BC PST is " +
        "charged up front and " +
        (route.destinationCode === "AB"
          ? (state.fuel === "bev"
              ? "Alberta's $200/year battery-electric tax is still due."
              : "Alberta charges no tax at registration.")
          : dest + " tax is still due.");
      var pst = r.alternate
        ? Math.round(r.alternate.taxUpfront - r.taxUpfront) : 0;
      setOptions(
        "Yes — I will sign FIN 440",
        "Dealer charges GST 5% only" +
        (route.destinationCode === "AB"
          ? (state.fuel === "bev"
              ? ", plus Alberta's $200/year battery-electric tax at registration."
              : ". No tax at registration in Alberta.")
          : ", plus " + dest + " tax at registration."),
        "No — no exemption",
        "Dealer charges GST plus BC PST" +
        (pst > 0 ? " (about " + money(pst) + " more up front)" : "") + ".",
        "Both totals are shown" +
        (pst > 0 ? ". The difference is about " + money(pst) +
          " up front, so do not guess." : ". Do not guess."));
      return;
    }
    /* Alberta origin: nothing to ask. */
    title.textContent = "Alberta dealer: GST 5% only.";
    lede.textContent = {
      QC: "Alberta has no provincial sales tax and no timing rule. You pay QST 9.975% at the SAAQ.",
      ON: "Alberta has no provincial sales tax and no timing rule. ServiceOntario collects the 8% Ontario part at registration: 13% total.",
      BC: "Alberta has no provincial sales tax and no timing rule. You pay BC PST at the Autoplan broker.",
    }[route.destinationCode] || "";
    options.hidden = true;
  }

  function render() {
    var state = currentInput();
    var routeText = el("route-text");
    routeText.textContent = state.route.originCode + " → " + state.route.destinationCode;
    routeText.classList.toggle("is-visible", currentStep > 0 && routeChosen());
    el("landing-destination").hidden = landingStage !== 0;
    el("landing-origin").hidden = landingStage !== 1;
    var DEST_NAMES = { QC: "Quebec", ON: "Ontario", BC: "British Columbia", AB: "Alberta" };
    el("origin-lede").textContent = destinationCode()
      ? "Registering in " + DEST_NAMES[destinationCode()] +
        ". The dealer must be in a different province."
      : "";
    var chip = el("example-chip");
    var chipNotes = [];
    if (linkNoteText()) chipNotes.push(linkNoteText());
    var partialChip = exampleInfo().partialExample;
    if (isExample() && !linkNotes.length) {
      chipNotes.push(state.route.example.note);
    } else if (partialChip === "price" &&
        !linkNotes.some(function (n) { return n.field === "price"; })) {
      chipNotes.push("The price is still the example figure. Replace it with your car's.");
    } else if (partialChip === "fees" &&
        !linkNotes.some(function (n) { return n.field === "fees"; })) {
      chipNotes.push("Dealer fees are still the example figure. Replace them with your car's.");
    }
    if ((priceFromLink || feesFromLink) && !linkNotes.length && !partialChip) {
      chipNotes.push("Numbers from a shared link. Check them before you rely on the total.");
    }
    chip.classList.toggle("is-visible", chipNotes.length > 0);
    chip.textContent = chipNotes.join(" ");
    el("estimated-details").hidden =
      state.condition !== "used" || state.route.destinationCode !== "QC";
    el("step3-title").textContent = "Getting the car to " + state.route.destination;
    el("transport-legend").textContent =
      "How will the car get to " + state.route.destination + "?";
    var winterFieldset = el("winter-fieldset");
    winterFieldset.hidden = !state.route.destinationModule.winterTires;
    if (state.route.destinationModule.winterHint) {
      el("winter-hint").textContent = state.route.destinationModule.winterHint;
    }
    var ship = state.transport === "ship";
    el("transport-ship-label").textContent =
      "Dealer ships it to " + state.route.destination;
    el("transport-hint").textContent =
      "“Dealer ships it” means the dealer delivers the car into " +
      state.route.destination + ". If you take possession in " +
      state.route.origin + " and arrange shipping yourself, that is " +
      "drive-out treatment — the tax answers differ, so model it as “Drive it”.";
    el("travel-cost-label").textContent = ship ? "Delivery / shipping cost (optional)" : "Travel cost (optional)";
    el("travel-cost-hint").textContent = ship
      ? "What the dealer charges to deliver it. Blank counts as $0."
      : "Flight, fuel, hotel — your best guess. Blank counts as $0.";
    el("financing-fields").hidden = !financingOn();
    var cashNote = el("cash-note");
    cashNote.hidden = financingOn();
    cashNote.textContent = radio("paying") === "skip"
      ? "The total is shown without a monthly payment."
      : "No financing cost is added to the total.";
    var r = calc(state.calcInput);
    renderTaxScreen(state, r);
    renderResults(state, r);
    renderChecklist(state);
    /* Print handout exists only for a chosen route with a real total
       on screen; printing earlier yields the guard note, not a
       fallback-route estimate. */
    document.body.classList.toggle("print-ready",
      routeChosen() && num("price") > 0 && currentStep >= 6);
  }

  function validTerm() {
    var parsed = fieldParse("term");
    return parsed.ok && Number.isInteger(parsed.value) &&
      parsed.value >= 1 && parsed.value <= 120;
  }
  function validRate() {
    var parsed = fieldParse("rate");
    return parsed.ok && !parsed.blank && parsed.value <= 100;
  }

  /* Deep-link / jump guard: no screen past the landing exists until
     both provinces are chosen, and no total exists while an earlier
     field is garbage. A fallback route is never presented as real. */
  function guardStep(n) {
    if (n >= 1 && !routeChosen()) {
      return { step: 0, stage: destinationCode() ? 1 : 0 };
    }
    if (n >= 2 && (!validateMoneyField("price") || !validateMoneyField("dealer-fees"))) {
      return { step: 1, stage: landingStage };
    }
    if (n >= 3 && estimatedApplies() && !validateMoneyField("estimated-value")) {
      el("estimated-details").open = true;
      return { step: 2, stage: landingStage };
    }
    if (n >= 4 && !validateMoneyField("travel-cost")) {
      return { step: 3, stage: landingStage };
    }
    if (n >= 6 && financingOn() &&
        (!validateMoneyField("down-payment") || !validRate() || !validTerm())) {
      return { step: 5, stage: landingStage };
    }
    return { step: n, stage: landingStage };
  }

  function showStep(n, opts) {
    opts = opts || {};
    n = Math.max(0, Math.min(7, n));
    if (typeof opts.stage === "number") landingStage = opts.stage;
    var guarded = guardStep(n);
    n = guarded.step;
    if (n === 0) landingStage = guarded.stage;
    currentStep = n;
    sections.forEach(function (sec) {
      sec.hidden = Number(sec.getAttribute("data-step")) !== currentStep;
    });
    /* Progress chrome is always present at the same height — the
       header never grows or shrinks between screens. The two landing
       screens count as Start 1/2 and 2/2; questions stay 1–5. */
    if (currentStep === 0) {
      el("progress-label").textContent = "Start · " + (landingStage + 1) + " of 2";
      el("progress-name").textContent =
        landingStage === 0 ? "Register where" : "Dealer province";
      el("progress-fill").className =
        "progress-fill fill-" + (landingStage === 0 ? "0" : "0b");
    } else if (currentStep <= QUESTION_STEPS) {
      el("progress-label").textContent =
        "Question " + currentStep + " of " + QUESTION_STEPS;
      el("progress-name").textContent = S.stepNames[currentStep];
      el("progress-fill").className = "progress-fill fill-" + currentStep;
    } else {
      el("progress-label").textContent = "Done";
      el("progress-name").textContent = S.stepNames[currentStep];
      el("progress-fill").className = "progress-fill fill-5";
    }
    el("header-back").hidden = currentStep === 0 && landingStage === 0;
    el("colophon").hidden = currentStep !== 7;
    render();
    if (opts.push) updateShareUrl(true);
    else if (!opts.fromHistory) updateShareUrl(false);
    if (opts.focus !== false) {
      window.scrollTo(0, 0);
      var headingId = currentStep === 0
        ? (landingStage === 0 ? "step0-title" : "step0b-title")
        : "step" + currentStep + "-title";
      el(headingId).focus({ preventScroll: true });
    }
  }

  function go(n, stage) {
    showStep(n, { push: true, stage: stage });
  }

  document.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-go]");
    if (!btn) return;
    var target = Number(btn.getAttribute("data-go"));
    /* Forward Continue buttons validate their screen first. */
    if (currentStep === 2 && target === 3 && estimatedApplies() &&
        !validateMoneyField("estimated-value")) {
      el("estimated-details").open = true;
      el("estimated-value").focus({ preventScroll: true });
      el("estimated-box").scrollIntoView({ block: "center" });
      return;
    }
    if (currentStep === 3 && target === 4 &&
        !validateMoneyField("travel-cost")) {
      el("travel-cost").focus({ preventScroll: true });
      el("travel-box").scrollIntoView({ block: "center" });
      return;
    }
    /* Route chip on the total goes back to the destination screen. */
    go(target, target === 0 ? 0 : undefined);
  });

  el("landing-continue").addEventListener("click", function () {
    if (landingStage === 0) {
      if (!destinationCode()) {
        var dSummary = el("destination-error-summary");
        dSummary.hidden = false;
        dSummary.focus({ preventScroll: true });
        dSummary.scrollIntoView({ block: "center" });
        return;
      }
      el("destination-error-summary").hidden = true;
      go(0, 1);
      return;
    }
    if (!originCode()) {
      /* Error link targets the first enabled origin — never the
         disabled same-province row. */
      var firstEnabled = D.originCodes.filter(function (code) {
        return code !== destinationCode();
      })[0];
      var oSummary = el("origin-error-summary");
      el("origin-error-link").setAttribute("href",
        "#origin-" + firstEnabled.toLowerCase());
      oSummary.hidden = false;
      oSummary.focus({ preventScroll: true });
      oSummary.scrollIntoView({ block: "center" });
      return;
    }
    el("origin-error-summary").hidden = true;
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
    if (currentStep === 0 && landingStage === 1) { go(0, 0); return; }
    if (currentStep === 1) { go(0, 1); return; }
    go(Math.max(0, currentStep - 1));
  });

  el("to-kind").addEventListener("click", function () {
    var priceOk = validateMoneyField("price");
    var feesOk = validateMoneyField("dealer-fees");
    if (!priceOk) {
      el("price-error-summary").hidden = false;
      el("price-error-summary").focus({ preventScroll: true });
      el("price-error-summary").scrollIntoView({ block: "center" });
      return;
    }
    el("price-error-summary").hidden = true;
    if (!feesOk) {
      el("dealer-fees").focus({ preventScroll: true });
      el("fees-box").scrollIntoView({ block: "center" });
      return;
    }
    go(2);
  });

  el("to-number").addEventListener("click", function () {
    if (financingOn()) {
      if (!validateMoneyField("down-payment")) {
        el("down-payment").focus({ preventScroll: true });
        el("down-box").scrollIntoView({ block: "center" });
        return;
      }
      if (!validRate()) {
        setFieldError("rate", "Enter a rate, like 7.99.");
        el("rate").focus({ preventScroll: true });
        el("rate-box").scrollIntoView({ block: "center" });
        return;
      }
      setFieldError("rate", null);
      if (!validTerm()) {
        setFieldError("term", "Whole months, 1–120.");
        el("term").focus({ preventScroll: true });
        el("term-box").scrollIntoView({ block: "center" });
        return;
      }
      setFieldError("term", null);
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

  /* Province switch never destroys typed numbers. Example figures
     follow the route only while the user has not typed their own. */
  document.querySelectorAll('input[name="destination"], input[name="origin"]')
    .forEach(function (input) {
      input.addEventListener("change", function () {
        el("destination-error-summary").hidden = true;
        el("origin-error-summary").hidden = true;
        syncOriginDisabled();
        /* The tax question means different things per origin (7-day
           rule vs FIN 440 vs QST rebate): never carry an answer over. */
        setRadio("tax-answer", "unsure");
        currentPhase = 0;
        checklistSig = "";
        if (routeChosen()) setExample(routeId());
        render();
        updateShareUrl(false);
      });
    });
  el("price").addEventListener("input", function () {
    priceDirty = true; priceFromExample = false; priceFromLink = false;
    linkNotes = linkNotes.filter(function (n) { return n.field !== "price"; });
    if (softValidate("price")) el("price-error-summary").hidden = true;
  });
  el("dealer-fees").addEventListener("input", function () {
    feesDirty = true; feesFromExample = false; feesFromLink = false;
    linkNotes = linkNotes.filter(function (n) { return n.field !== "fees"; });
    softValidate("dealer-fees");
  });
  ["estimated-value", "travel-cost", "down-payment"].forEach(function (id) {
    el(id).addEventListener("input", function () { softValidate(id); });
  });

  /* Money inputs: select-all on focus (tap = replace), group on blur. */
  document.querySelectorAll(".money input").forEach(function (input) {
    input.addEventListener("focus", function () {
      var parsed = fieldParse(input.id);
      if (parsed.ok && !parsed.blank) input.value = String(parsed.value);
      input.select();
    });
    input.addEventListener("blur", function () {
      var parsed = fieldParse(input.id);
      if (parsed.ok) {
        setMoney(input.id, parsed.value, !parsed.blank && parsed.value === 0);
      }
      /* Garbage stays in the field, with its error, until fixed. */
      if (FIELDS[input.id]) validateMoneyField(input.id);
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
    var stage = e.state && typeof e.state.stage === "number" ? e.state.stage : undefined;
    if (step === null) {
      var m = /^#step-(\d)$/.exec(window.location.hash);
      step = m ? Number(m[1]) : 0;
    }
    if (step !== currentStep || (step === 0 && stage !== landingStage)) {
      showStep(step, { fromHistory: true, stage: stage });
    }
  });
  window.addEventListener("beforeprint", function () { render(); });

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
