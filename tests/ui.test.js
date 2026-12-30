/* Run: node tests/ui.test.js  (no dependencies)
 * DOM-stub walkthrough of the real index.html + js/app.js: share
 * links, landing split, deep-link/print guards, example labelling,
 * permit lines, validation. The stub implements only the DOM surface
 * app.js uses; elements/inputs are parsed from index.html so a
 * missing id or renamed field fails here. */
"use strict";
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const HTML = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const SCRIPTS = ["js/strings.en.js", "js/provinces.js", "js/data.js",
  "js/calculator.js", "js/helpers.js", "js/app.js"]
  .map((f) => fs.readFileSync(path.join(ROOT, f), "utf8"));

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log("ok - " + name);
}

class El {
  constructor(tag, attrs) {
    this.tagName = tag.toUpperCase();
    this.id = attrs.id || "";
    this.type = attrs.type || "";
    this.name = attrs.name || "";
    this.value = attrs.value || "";
    this.checked = Boolean(attrs.checked);
    this.disabled = false;
    this.hidden = Boolean(attrs.hidden);
    this.open = false;
    this.textContent = "";
    this.innerHTML = "";
    this.className = attrs.class || "";
    this._classes = new Set(this.className.split(/\s+/).filter(Boolean));
    this._attrs = new Map(Object.entries(attrs));
    this._listeners = {};
    this.firstChild = { textContent: "" };
    const classes = this._classes;
    this.classList = {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      contains: (c) => classes.has(c),
      toggle: (c, force) => {
        if (force === undefined) force = !classes.has(c);
        if (force) classes.add(c); else classes.delete(c);
        return force;
      },
    };
  }
  setAttribute(k, v) { this._attrs.set(k, String(v)); }
  getAttribute(k) { return this._attrs.has(k) ? this._attrs.get(k) : null; }
  removeAttribute(k) { this._attrs.delete(k); }
  addEventListener(type, fn) {
    (this._listeners[type] = this._listeners[type] || []).push(fn);
  }
  dispatch(type, event) {
    const e = Object.assign({ target: this, preventDefault() {} }, event || {});
    (this._listeners[type] || []).forEach((fn) => fn(e));
  }
  focus() {}
  scrollIntoView() {}
  select() {}
  click() { this.dispatch("click"); }
  closest() { return null; }
  querySelector(sel) {
    if (sel === '[aria-current="step"]' && this.innerHTML.includes("aria-current")) {
      return new El("button", {});
    }
    if (sel === ".btn-primary") return new El("button", {});
    return null;
  }
  querySelectorAll() { return []; }
}

function parseAttrs(text) {
  const attrs = {};
  const re = /([a-zA-Z-]+)(?:="([^"]*)")?/g;
  let m;
  while ((m = re.exec(text))) attrs[m[1]] = m[2] === undefined ? true : m[2];
  return attrs;
}

function load(search, hash) {
  const byId = new Map();
  const inputs = [];
  const sections = [];
  const tagRe = /<([a-z0-9]+)((?:\s+[a-zA-Z-]+(?:="[^"]*")?)*)\s*\/?>/gi;
  let m;
  while ((m = tagRe.exec(HTML))) {
    const attrs = parseAttrs(m[2]);
    if (m[1] === "input") {
      const input = new El("input", attrs);
      inputs.push(input);
      if (input.id) byId.set(input.id, input);
    } else if (attrs.id || (attrs.class || "").split(/\s+/).includes("step")) {
      const el = new El(m[1], attrs);
      if (el.id) byId.set(el.id, el);
      if ((attrs.class || "").split(/\s+/).includes("step")) sections.push(el);
    }
  }
  const verifiedDates = Array.from(
    HTML.matchAll(/class="verified-date"/g), () => new El("span", {}));
  const moneyIds = ["price", "dealer-fees", "estimated-value", "travel-cost", "down-payment"];
  const docListeners = {};
  const phaseHeading = new El("h3", {});
  const document = {
    body: new El("body", {}),
    getElementById: (id) => byId.get(id) || null,
    querySelector(sel) {
      let mm = /^input\[name="([^"]+)"\]:checked$/.exec(sel);
      if (mm) return inputs.find((i) => i.name === mm[1] && i.checked) || null;
      mm = /^input\[name="([^"]+)"\]\[value="([^"]+)"\]$/.exec(sel);
      if (mm) return inputs.find((i) => i.name === mm[1] && i.value === mm[2]) || null;
      if (sel === ".phase.is-active h3") return phaseHeading;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === ".step") return sections;
      if (sel === 'input[name="destination"], input[name="origin"]') {
        return inputs.filter((i) => i.name === "destination" || i.name === "origin");
      }
      if (sel === ".money input") return moneyIds.map((id) => byId.get(id));
      if (sel === ".plain-input input") return [byId.get("rate"), byId.get("term")];
      if (sel === ".verified-date") return verifiedDates;
      return [];
    },
    addEventListener(type, fn) {
      (docListeners[type] = docListeners[type] || []).push(fn);
    },
  };
  const location = { pathname: "/", search: search || "", hash: hash || "" };
  const historyLog = [];
  function applyUrl(url) {
    const q = url.indexOf("?");
    const h = url.indexOf("#");
    location.search = q === -1 ? "" : url.slice(q, h === -1 ? undefined : h);
    location.hash = h === -1 ? "" : url.slice(h);
  }
  const sandbox = {
    console, URLSearchParams, Intl, Date, document, location,
    history: {
      pushState(state, _t, url) { historyLog.push({ state, url }); applyUrl(url); },
      replaceState(state, _t, url) { historyLog.push({ state, url }); applyUrl(url); },
    },
    addEventListener() {},
    scrollTo() {},
    print() {},
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  for (const src of SCRIPTS) vm.runInContext(src, sandbox);

  const env = {
    el: (id) => byId.get(id),
    text: (id) => byId.get(id).textContent,
    value: (id) => byId.get(id).value,
    body: document.body,
    location,
    visibleStep() {
      const sec = sections.find((s) => !s.hidden);
      return sec ? Number(sec.getAttribute("data-step")) : null;
    },
    click(id) { byId.get(id).click(); },
    choose(name, value) {
      const input = inputs.find((i) => i.name === name && i.value === value);
      assert.ok(input, `radio ${name}=${value} exists`);
      inputs.filter((i) => i.name === name).forEach((i) => { i.checked = i === input; });
      input.dispatch("change");
      byId.get("calc-form").dispatch("input", { target: input });
    },
    type(id, value) {
      const input = byId.get(id);
      input.value = value;
      input.dispatch("input");
      byId.get("calc-form").dispatch("input", { target: input });
    },
    blur(id) { byId.get(id).dispatch("blur"); },
    goData(n) {
      const btn = { getAttribute: () => String(n) };
      const target = { closest: (sel) => (sel === "[data-go]" ? btn : null) };
      (docListeners.click || []).forEach((fn) => fn({ target }));
    },
  };
  return env;
}

/* ---------- B1: share links ---------- */
check("share link AB->ON fills price and fees (not blank, not example)", () => {
  const env = load("?origin=AB&destination=ON&price=30000&fees=250", "#step-6");
  assert.strictEqual(env.visibleStep(), 6);
  assert.strictEqual(env.value("price"), "30,000");
  assert.strictEqual(env.value("dealer-fees"), "250");
  assert.strictEqual(env.text("summary-label"), "Estimated all-in total");
  assert.ok(env.text("example-chip").includes("shared link"));
});

check("share link fees=0 preserved as 0", () => {
  const env = load("?origin=AB&destination=ON&price=30000&fees=0", "#step-1");
  assert.strictEqual(env.value("price"), "30,000");
  assert.strictEqual(env.value("dealer-fees"), "0");
});

check("legacy route=NS-QC uppercase: Dartmouth example, exact totals", () => {
  const env = load("?route=NS-QC", "#step-6");
  assert.strictEqual(env.value("price"), "54,977");
  assert.strictEqual(env.value("dealer-fees"), "699");
  assert.strictEqual(env.text("summary-label"), "Example total · within 7 days");
  assert.strictEqual(env.text("summary-total"), "$64,357 – $64,627");
  assert.ok(env.text("summary-monthly").startsWith("$1,003 – $1,007 /month"),
    env.text("summary-monthly"));
});

check("clamped + invalid link values are labelled, example shown for invalid", () => {
  const env = load("?origin=AB&destination=ON&price=99999999&fees=abc", "#step-1");
  assert.strictEqual(env.value("price"), "10,000,000");
  assert.strictEqual(env.value("dealer-fees"), "499", "generic example fees");
  const chip = env.text("example-chip");
  assert.ok(chip.includes("capped at $10,000,000"), chip);
  assert.ok(chip.includes("wasn't usable"), chip);
});

/* ---------- B4: deep-link + print guards ---------- */
check("deep link #step-6/#step-7 with no route goes to landing, no print handout", () => {
  for (const hash of ["#step-6", "#step-7", "#step-3"]) {
    const env = load("", hash);
    assert.strictEqual(env.visibleStep(), 0, hash);
    assert.strictEqual(env.el("landing-destination").hidden, false, hash);
    assert.strictEqual(env.body.classList.contains("print-ready"), false, hash);
  }
  const ready = load("?origin=NS&destination=QC", "#step-6");
  assert.strictEqual(ready.body.classList.contains("print-ready"), true);
  assert.ok(ready.text("print-assumptions").includes("Example total. Assumptions:"));
});

/* ---------- M1/M5: landing split ---------- */
check("landing: destination screen, then origin screen, back works, no preselection", () => {
  const env = load("", "");
  assert.strictEqual(env.el("landing-destination").hidden, false);
  assert.strictEqual(env.el("landing-origin").hidden, true);
  assert.strictEqual(env.text("progress-label"), "Start · 1 of 2");
  assert.strictEqual(env.el("header-back").hidden, true);
  env.click("landing-continue");
  assert.strictEqual(env.el("destination-error-summary").hidden, false);
  env.choose("destination", "ON");
  env.click("landing-continue");
  assert.strictEqual(env.el("landing-destination").hidden, true);
  assert.strictEqual(env.el("landing-origin").hidden, false);
  assert.strictEqual(env.text("progress-label"), "Start · 2 of 2");
  assert.ok(env.text("origin-lede").includes("Registering in Ontario"));
  assert.strictEqual(env.el("origin-on").disabled, true);
  assert.strictEqual(env.el("origin-same-on").hidden, false, "Same province hint visible");
  env.click("landing-continue");
  assert.strictEqual(env.el("origin-error-summary").hidden, false);
  assert.strictEqual(env.el("origin-error-link").getAttribute("href"), "#origin-qc",
    "error link targets first enabled origin, not the disabled row");
  env.choose("origin", "AB");
  env.click("landing-continue");
  assert.strictEqual(env.visibleStep(), 1);
  assert.strictEqual(env.text("progress-label"), "Question 1 of 5");
  assert.strictEqual(env.value("price"), "40,000", "generic example after route chosen");
  env.click("header-back");
  assert.strictEqual(env.visibleStep(), 0);
  assert.strictEqual(env.el("landing-origin").hidden, false, "back to origin screen");
  env.click("header-back");
  assert.strictEqual(env.el("landing-destination").hidden, false, "back to destination screen");
});

/* ---------- B3: example labelling ---------- */
check("example label survives fuel/tax changes; editing price ends it with partial warning", () => {
  const env = load("?origin=NS&destination=QC", "#step-2");
  env.choose("fuel", "gas");
  env.choose("condition", "new");
  env.goData(6);
  assert.strictEqual(env.visibleStep(), 6);
  assert.ok(env.text("summary-label").startsWith("Example total"),
    env.text("summary-label"));
  env.type("price", "30000");
  assert.ok(env.text("summary-label").startsWith("Estimated"),
    env.text("summary-label"));
  assert.ok(env.text("range-note").includes("Dealer fees are still the example figure"));
});

/* ---------- B2: permit lines + ship checklist ---------- */
check("permit short lines name destination province and office", () => {
  const nsOn = load("?origin=NS&destination=ON&price=40000&fees=0", "#step-7");
  const html = nsOn.el("checklist").innerHTML;
  assert.ok(html.includes("Ontario validity not confirmed — ask ServiceOntario"), html.slice(0, 400));
  assert.ok(!html.includes("Quebec validity"));
  const onAb = load("?origin=ON&destination=AB&price=40000&fees=0", "#step-7");
  assert.ok(onAb.el("checklist").innerHTML.includes(
    "Alberta validity not confirmed — ask an Alberta registry agent"));
  const abBc = load("?origin=AB&destination=BC&price=40000&fees=0", "#step-7");
  assert.ok(abBc.el("checklist").innerHTML.includes(
    "British Columbia validity not confirmed — ask an ICBC Autoplan broker"));
  const qcOn = load("?origin=QC&destination=ON&price=40000&fees=0", "#step-7");
  assert.ok(qcOn.el("checklist").innerHTML.includes(
    "Ontario validity not confirmed — ask ServiceOntario"));
});

check("dealer-delivered checklist: no 7-day line, BC insurance step kept", () => {
  const env = load("?origin=NS&destination=QC&price=40000&fees=0", "#step-3");
  env.choose("transport", "ship");
  env.goData(7);
  const html = env.el("checklist").innerHTML;
  assert.ok(html.includes("no 7-day deadline"), "ship short line");
  assert.ok(!html.includes("Register in Quebec within 7 days"));
  const bc = load("?origin=AB&destination=BC&price=40000&fees=0", "#step-3");
  bc.choose("transport", "ship");
  bc.goData(7);
  const bcHtml = bc.el("checklist").innerHTML;
  assert.ok(bcHtml.includes("Insurance: Basic Autoplan"), "BC insurance not dropped");
  assert.ok(bcHtml.includes("Bind insurance before registration"));
});

/* ---------- M3/M2/M4 + lows ---------- */
check("transport option says dealer ships it to destination, drive-out warning", () => {
  const env = load("?origin=AB&destination=ON&price=40000&fees=0", "#step-3");
  assert.strictEqual(env.text("transport-ship-label"), "Dealer ships it to Ontario");
  assert.ok(env.text("transport-hint").includes("drive-out treatment"));
});

check("monthly low end tagged after rebate; alternate total has monthly", () => {
  const env = load("?origin=NS&destination=QC", "#step-6");
  assert.ok(env.text("summary-monthly-late").includes("(after rebate)"),
    env.text("summary-monthly-late"));
  const qcOn = load("?origin=QC&destination=ON&price=40000&fees=0", "#step-6");
  assert.ok(qcOn.text("summary-monthly").includes("(after rebate)"),
    qcOn.text("summary-monthly"));
});

check("BC PST near-cliff note when fees cross the threshold", () => {
  const env = load("?origin=AB&destination=BC&price=74900&fees=200", "#step-6");
  const note = env.text("results-note");
  assert.ok(note.includes("price + dealer fees"), note);
  assert.ok(note.includes("over the $75,000 BC PST threshold"), note);
});

check("garbage fees/travel/down/estimated validate visibly, describedby only on error", () => {
  const env = load("?origin=AB&destination=ON&price=30000&fees=250", "#step-1");
  env.type("dealer-fees", "abc");
  env.click("to-kind");
  assert.strictEqual(env.visibleStep(), 1, "blocked on garbage fees");
  assert.ok(env.el("fees-error").classList.contains("is-visible"));
  assert.ok(env.el("dealer-fees").getAttribute("aria-describedby").includes("fees-error"));
  env.type("dealer-fees", "1.234,56");
  env.blur("dealer-fees");
  assert.strictEqual(env.value("dealer-fees"), "1,235", "dot-grouped comma-decimal parsed");
  assert.strictEqual(env.el("dealer-fees").getAttribute("aria-describedby"), "fees-hint");
  env.click("to-kind");
  assert.strictEqual(env.visibleStep(), 2);
  env.goData(3);
  env.type("travel-cost", "xyz");
  env.goData(4);
  assert.strictEqual(env.visibleStep(), 3, "blocked on garbage travel cost");
  assert.ok(env.el("travel-error").classList.contains("is-visible"));
});

check("down payment over total warns instead of silent $0 monthly", () => {
  const env = load("?origin=AB&destination=ON&price=10000&fees=0", "#step-5");
  env.type("down-payment", "99999");
  assert.strictEqual(env.el("down-warning").hidden, false);
  assert.ok(env.text("down-warning").includes("more than the estimated total"));
});

check("HST->Alberta BEV: $200 tax named, no false no-tax claim", () => {
  const env = load("?origin=ON&destination=AB&price=40000&fees=0", "#step-4");
  assert.ok(env.text("tax-yes-sub").includes("$200/year battery-electric tax"),
    env.text("tax-yes-sub"));
  assert.strictEqual(env.text("tax-legend"), env.text("step4-title"),
    "legend matches visible question");
  env.goData(6);
  assert.ok(env.text("cash-line").includes("battery-electric tax"), env.text("cash-line"));
  assert.ok(!env.text("cash-line").includes("No tax is due"));
});

check("all 16 routes render a total and checklist", () => {
  const dests = ["QC", "ON", "BC", "AB"];
  const origins = ["ON", "QC", "NS", "BC", "AB"];
  let count = 0;
  for (const dest of dests) {
    for (const origin of origins) {
      if (origin === dest) continue;
      count += 1;
      const env = load(`?origin=${origin}&destination=${dest}&price=40000&fees=499`, "#step-6");
      assert.strictEqual(env.visibleStep(), 6, `${origin}->${dest}`);
      assert.ok(env.text("summary-total").includes("$"), `${origin}->${dest} total`);
      env.goData(7);
      assert.ok(env.el("checklist").innerHTML.includes("step-short"),
        `${origin}->${dest} checklist`);
    }
  }
  assert.strictEqual(count, 16);
});


check("share link with figures but no route keeps figures through landing", () => {
  const env = load("?price=30000&fees=0", "");
  assert.strictEqual(env.el("landing-destination").hidden, false);
  env.choose("destination", "ON");
  env.click("landing-continue");
  env.choose("origin", "AB");
  env.click("landing-continue");
  assert.strictEqual(env.visibleStep(), 1);
  assert.strictEqual(env.value("price"), "30,000", "link price not overwritten by example");
  assert.strictEqual(env.value("dealer-fees"), "0", "link fees=0 kept");
});

check("BC PST near-cliff headroom note; garbage estimated/down blocked", () => {
  const env = load("?origin=AB&destination=BC&price=74500&fees=200", "#step-6");
  assert.ok(env.text("results-note").includes("below the $75,000 BC PST threshold"),
    env.text("results-note"));
  const qc = load("?origin=NS&destination=QC", "#step-2");
  qc.type("estimated-value", "garbage");
  qc.goData(3);
  assert.strictEqual(qc.visibleStep(), 2, "blocked on garbage estimated value");
  assert.ok(qc.el("estimated-error").classList.contains("is-visible"));
  const down = load("?origin=AB&destination=ON&price=30000&fees=0", "#step-5");
  down.type("down-payment", "lots");
  down.click("to-number");
  assert.strictEqual(down.visibleStep(), 5, "blocked on garbage down payment");
  assert.ok(down.el("down-error").classList.contains("is-visible"));
});

check("static: phase bar role=group, solid focus ring, print guard present", () => {
  assert.ok(HTML.includes('id="phase-bar" role="group"'));
  assert.ok(HTML.includes('class="print-guard"'));
  const css = fs.readFileSync(path.join(ROOT, "css/styles.css"), "utf8");
  assert.ok(css.includes("--focus-ring: #175c40"));
  assert.ok(css.includes("--focus-ring: #4caf83"));
  assert.ok(css.includes("body:not(.print-ready) .print-guard"));
});

console.log(`\n${passed} UI tests passed`);
