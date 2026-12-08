// ==UserScript==
// @name         Coles Search 500 Fix
// @namespace    https://github.com/PrestonZ2000/Coles-search-500-fix
// @version      1.0.1
// @description  Fix HTTP 500 ("Sorry, we ran into an issue") on Coles Online (coles.com.au) caused by non-ASCII timezone names in OptanonConsent cookie.
// @author       PrestonZ2000
// @match        *://*.coles.com.au/*
// @run-at       document-start
// @grant        none
// @license      MIT
// @homepageURL  https://github.com/PrestonZ2000/Coles-search-500-fix
// @supportURL   https://github.com/PrestonZ2000/Coles-search-500-fix/issues
// @downloadURL  https://raw.githubusercontent.com/PrestonZ2000/Coles-search-500-fix/main/userscript/coles-search-500-fix.user.js
// @updateURL    https://raw.githubusercontent.com/PrestonZ2000/Coles-search-500-fix/main/userscript/coles-search-500-fix.user.js
// ==/UserScript==

(() => {
  "use strict";

  // 1. Replace any non-ASCII timezone name in Date.prototype.toString() with pure ASCII
  //    so OneTrust writes an ASCII-safe OptanonConsent cookie on coles.com.au.
  const origToString = Date.prototype.toString;
  Date.prototype.toString = function () {
    const s = origToString.call(this);
    return s.replace(/\([^)]*[^\x00-\x7F][^)]*\)/, "(Local Standard Time)");
  };

  // 2. Sanitize an existing OptanonConsent cookie if it already contains percent-encoded UTF-8.
  let didSanitize = false;
  try {
    const m = document.cookie.match(/(?:^|;\s*)OptanonConsent=([^;]*)/);
    if (m && /%[89A-F][0-9A-F]/i.test(m[1])) {
      const fixed = m[1].replace(
        /(?:\(|%28)[^)&]*%[89A-F][0-9A-F][^)&]*(?:\)|%29)/gi,
        "(Local+Standard+Time)"
      );
      if (fixed !== m[1]) {
        document.cookie = `OptanonConsent=${fixed}; path=/; domain=.coles.com.au; max-age=31536000; SameSite=Lax`;
        didSanitize = true;
      }
    }
  } catch (_) {}

  // 3. If the user just installed this fix while viewing the HTTP 500 error page,
  //    automatically reload once (guarded by sessionStorage to prevent any reload loop).
  if (didSanitize) {
    window.addEventListener(
      "DOMContentLoaded",
      () => {
        try {
          const text = document.body ? document.body.innerText : "";
          if (
            text.includes("Sorry, we ran into an issue") &&
            !sessionStorage.getItem("__coles_tz_fix_reloaded")
          ) {
            sessionStorage.setItem("__coles_tz_fix_reloaded", "1");
            location.reload();
          }
        } catch (_) {}
      },
      { once: true }
    );
  }
})();
