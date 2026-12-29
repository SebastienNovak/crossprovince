/*
 * strings.en.js — user-facing strings, English.
 * Kept in one place so a strings.fr.js can be added later (see ROADMAP).
 */
(function (global) {
  "use strict";
  global.CPStrings = {
    locale: "en-CA",
    brand: "CrossProvince",
    title: "Buy a car in another province, register it at home",
    subtitle:
      "A worksheet and checklist for buying from a dealer in Ontario or Nova Scotia and registering the car in Quebec: what the tax actually is, what you pay at the SAAQ, and what to do in what order. Every rule links to its official source and shows when it was last checked.",
    disclaimer:
      "General information, not legal or tax advice. Rules change and your case may differ. Get the tax treatment from the dealer in writing and confirm your document list with the SAAQ before you pay. Nothing you type leaves your browser.",
    formTitle: "Your numbers",
    resultsTitle: "What it adds up to",
    checklistTitle: "The checklist, in order",
    affiliateDisclosure:
      "Disclosure: this link may earn a referral fee at no extra cost to you.",
    printButton: "Print the checklist",
    footer:
      "CrossProvince is an open-source project (MPL-2.0), personally owned. Rules last verified 2026-12-29 against SAAQ, Revenu Québec, CRA, Ontario.ca, novascotia.ca and Québec.ca. Found an error? The source link on each step is the place to check it.",
  };
})(typeof window !== "undefined" ? window : globalThis);
