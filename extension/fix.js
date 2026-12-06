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
