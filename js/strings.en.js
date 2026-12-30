/*
 * strings.en.js — user-facing strings, English.
 * Kept in one place so a strings.fr.js can be added later (see ROADMAP).
 * Short on purpose: one screen, one thing.
 */
(function (global) {
  "use strict";
  global.CPStrings = {
    locale: "en-CA",
    brand: "CrossProvince",
    stepNames: ["Start", "The car", "Getting it home", "Financing", "The number", "The checklist"],
    affiliateDisclosure:
      "Disclosure: this link may earn a referral fee at no extra cost to you.",
  };
})(typeof window !== "undefined" ? window : globalThis);
