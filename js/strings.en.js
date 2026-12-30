/*
This Source Code Form is subject to the terms of the Mozilla Public
License, v. 2.0. If a copy of the MPL was not distributed with this
file, You can obtain one at https://mozilla.org/MPL/2.0/.
*/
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
    stepNames: ["Start", "The car", "What kind of car", "Getting it home",
      "The 7-day tax rule", "Paying for it", "The number", "The checklist"],
    affiliateDisclosure:
      "Disclosure: this link may earn a referral fee at no extra cost to you.",
  };
})(typeof window !== "undefined" ? window : globalThis);
