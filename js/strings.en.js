/*
 * strings.en.js — user-facing strings, English.
 * Kept in one place so a strings.fr.js can be added later (see ROADMAP).
 */
(function (global) {
  "use strict";
  global.CPStrings = {
    locale: "en-CA",
    workingTitleBadge: "CrossProvince",
    title: "Buy a car in another province, register it at home",
    subtitle:
      "A checklist and all-in cost calculator for buying from a dealer in Ontario or Nova Scotia and registering the car in Quebec. Every rule links to its official source and shows when it was last verified.",
    disclaimer:
      "General information only — not legal or tax advice. Rules change and your situation may differ: confirm tax treatment with the dealer in writing and your document list with the SAAQ before you pay. No account, no VIN, nothing you type leaves your browser.",
    formTitle: "Your route and numbers",
    resultsTitle: "All-in cost (range)",
    checklistTitle: "Checklist, in the order you need it",
    affiliateDisclosure:
      "Disclosure: when live, links in boxes like this may earn a referral fee at no extra cost to you. They are placeholders in this version.",
    printButton: "Print checklist",
    footer:
      "Open-source project (MPL-2.0), personally owned. Rules last verified 2026-12-29 against SAAQ, Revenu Québec, CRA, Ontario.ca, novascotia.ca and Québec.ca.",
  };
})(typeof window !== "undefined" ? window : globalThis);
