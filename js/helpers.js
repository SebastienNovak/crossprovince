/*
This Source Code Form is subject to the terms of the Mozilla Public
License, v. 2.0. If a copy of the MPL was not distributed with this
file, You can obtain one at https://mozilla.org/MPL/2.0/.
*/
/*
 * helpers.js — pure parsing/presentation logic shared by app.js and
 * the Node tests. No DOM. The share-link parser lives here so a test
 * can prove a shared price/fees actually reach the fields (a past bug
 * marked them "dirty" without ever filling them, blanking both).
 */
(function (global) {
  "use strict";

  var MAX_MONEY = 10000000;

  /*
   * Parse a typed money/rate figure.
   * Accepts: 1234 · 1,234 · 1,234.56 · 1 234,56 · 1.234,56 ·
   *          7,99 (comma decimal) · $1,234 · 0 · 0,00
   * Rejects (ok:false): letters, negatives, 1,23,456, 12a, 1..2,
   *          A lone separator is a decimal (7,99); grouping needs the full pattern.
   * Blank is ok with blank:true and value 0 — callers decide whether
   * blank is allowed (price: no; optional fields: yes).
   */
  function parseMoneyInput(raw) {
    var s = String(raw == null ? "" : raw).trim().replace(/[\s$  ]/g, "");
    if (!s) return { ok: true, blank: true, value: 0 };
    var normalized = null;
    if (/^\d+$/.test(s)) normalized = s;
    else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) normalized = s.replace(/,/g, "");
    else if (/^\d{1,3}(\.\d{3}){2,}$/.test(s)) normalized = s.replace(/\./g, "");
    else if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) && s.indexOf(",") !== -1) {
      /* Dot-grouped with comma decimal: 1.234,56 / 1.234.567,89 */
      normalized = s.replace(/\./g, "").replace(",", ".");
    } else if (/^\d+[.,]\d+$/.test(s)) {
      /* Single decimal separator. A comma followed by exactly three
         digits was already handled as grouping above when the head
         is 1-3 digits (1,234); 1234,567 lands here as a decimal. */
      normalized = s.replace(",", ".");
    }
    if (normalized === null) return { ok: false, blank: false, value: 0 };
    var n = Number(normalized);
    if (!isFinite(n) || n < 0) return { ok: false, blank: false, value: 0 };
    return { ok: true, blank: false, value: n };
  }

  /*
   * Parse share-link parameters.
   *   ?origin=AB&destination=ON&price=30000&fees=250
   *   ?route=NS-QC            (legacy, any case)
   * Returns what to put in the fields and where it came from:
   *   destination/origin: valid codes or null (origin dropped if it
   *     equals the destination or is not a known origin)
   *   price/fees: number to fill, or null to use the route example
   *   priceFromLink/feesFromLink: the value came from the link
   *   clamped: ["price"|"fees"] values over MAX_MONEY, capped — the
   *     UI must say so, never silently substitute the example
   *   invalid: ["price"|"fees"] values present but unusable (garbage,
   *     zero/negative price) — the example is shown for that field
   *     and the UI must label it as such
   * fees=0 is a real value and is preserved.
   */
  function parseShareParams(search, destinationCodes, originCodes) {
    var params = new URLSearchParams(String(search || ""));
    var dest = (params.get("destination") || "").trim().toUpperCase();
    var orig = (params.get("origin") || "").trim().toUpperCase();
    if (!orig && !dest) {
      var legacy = /^([a-z]{2})-([a-z]{2})$/i.exec((params.get("route") || "").trim());
      if (legacy) {
        orig = legacy[1].toUpperCase();
        dest = legacy[2].toUpperCase();
      }
    }
    var out = {
      destination: destinationCodes.indexOf(dest) !== -1 ? dest : null,
      origin: null,
      price: null, fees: null,
      priceFromLink: false, feesFromLink: false,
      clamped: [], invalid: [],
    };
    if (originCodes.indexOf(orig) !== -1 && orig !== out.destination) {
      out.origin = orig;
    }
    function moneyParam(name, allowZero) {
      if (!params.has(name)) return;
      var parsed = parseMoneyInput(params.get(name));
      if (!parsed.ok || parsed.blank || (!allowZero && parsed.value <= 0)) {
        out.invalid.push(name);
        return;
      }
      var value = parsed.value;
      if (value > MAX_MONEY) {
        value = MAX_MONEY;
        out.clamped.push(name);
      }
      out[name] = value;
      out[name + "FromLink"] = true;
    }
    moneyParam("price", false);
    moneyParam("fees", true);
    return out;
  }

  /*
   * Example state is about the figures only: the total is an example
   * total while both price and fees are still the untouched example
   * figures, whatever the other answers (fuel, tax, transport…) are.
   * Editing either figure — even back to the same number — ends it.
   * partialExample names the one field still showing an example
   * figure after the other was replaced, so the UI can warn.
   */
  function exampleState(priceFromExample, feesFromExample) {
    return {
      isExample: Boolean(priceFromExample && feesFromExample),
      partialExample: priceFromExample === feesFromExample ? null
        : priceFromExample ? "price" : "fees",
    };
  }

  var api = {
    MAX_MONEY: MAX_MONEY,
    parseMoneyInput: parseMoneyInput,
    parseShareParams: parseShareParams,
    exampleState: exampleState,
  };
  global.CPHelpers = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
