# Coles Search 500 Fix

[简体中文](README.md) | **English**

Fix the persistent **`"Sorry, we ran into an issue"` (`HTTP 500`)** error on **Coles Online (`www.coles.com.au`)** product search and browse pages when using a **non-English OS or browser** (Chinese, Japanese, Korean, European languages with non-ASCII characters, etc.).

---

## Quick Setup with AI

Don't want to set it up manually? Copy the prompt below and send it to any AI coding assistant (e.g. Antigravity, Claude Code, Codex, Cursor, or Gemini CLI):

```text
Please help me deploy the "Coles Search 500 Fix" browser extension from https://github.com/PrestonZ2000/Coles-search-500-fix on my computer:
1. Clone (or download and extract) the repository into a permanent, clean folder in my home directory (e.g. ~/coles-search-500-fix on macOS/Linux or %USERPROFILE%\coles-search-500-fix on Windows) so I won't accidentally delete it.
2. Verify that `extension/manifest.json` and `extension/fix.js` exist and are valid.
3. Detect which browsers I have installed (Chrome, Edge, or Firefox) and give me the exact shortest steps (including the exact absolute path to the `extension` folder) to load the extension or install the Tampermonkey userscript, then verify that Coles search works.
Do not modify my existing browser profiles or system language settings.
```

---

## Symptoms

- Searching any product on `www.coles.com.au` displays **"Sorry, we ran into an issue"** (`GET /search/products?q=...` returns **`HTTP 500`**).
- Clearing cookies or opening Incognito **only works for the very first load** — reloading or searching a second time immediately fails again.
- Reproduces across **Chrome, Edge, Firefox**, **Wi-Fi and 5G**, **logged-in and guest sessions**, and across different store locations.
- The **Coles Mobile App** works normally the entire time.

---

## Root Cause

1. On the very first visit (no cookies), `www.coles.com.au` search returns `HTTP 200` normally.
2. Once the page loads, Coles's **OneTrust** cookie banner executes `new Date().toString()` and writes the timestamp into the **`OptanonConsent`** cookie.
3. On non-English operating systems or browsers, `Date.prototype.toString()` includes a localized non-ASCII timezone name — for example on Simplified Chinese Windows/Chrome in Perth:
   ```text
   Sun Dec 06 2026 23:13:21 GMT+0800 (澳大利亚西部标准时间)
   ```
   OneTrust URL-encodes this straight into `OptanonConsent`:
   ```text
   datestamp=Sun+Dec+06+2026+23%3A13%3A21+GMT%2B0800+(%E6%BE%B3%E5%A4%A7%E5%88%A9%E4%BA%9A%E8%A5%BF%E9%83%A8%E6%A0%87%E5%87%86%E6%97%B6%E9%97%B4)
   ```
4. On every subsequent request, the browser sends this non-ASCII `OptanonConsent` cookie back to `www.coles.com.au`, causing Coles's Next.js SSR / backend search service to crash with **`HTTP 500 Internal Server Error`**.

---

## How This Fix Works

- Runs **only on `*://*.coles.com.au/*`** at `document_start`.
- Replaces any non-ASCII timezone name returned by `Date.prototype.toString()` with pure ASCII `(Local Standard Time)`, preventing OneTrust from writing a broken cookie.
- Automatically sanitizes any pre-existing broken `OptanonConsent` cookie on first load and reloads once if you were stuck on the error page (guarded by `sessionStorage` to prevent any reload loop).
- Keeps your browser UI and OS language **100% untouched**.

---

## Manual Installation

### Option 1: Chrome / Edge Extension (Recommended)

1. Download this repository as a ZIP: **[Download ZIP](https://github.com/PrestonZ2000/Coles-search-500-fix/archive/refs/heads/main.zip)** and extract it to a permanent folder.
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the **`extension`** folder inside the extracted directory.
5. Open or refresh `https://www.coles.com.au/` — search will now work reliably.

> **Fallback tip (usually not needed)**: The fix automatically cleans any existing dirty `OptanonConsent` cookie. If a cached error still appears on the first reload, open `chrome://settings/content/all?searchSubpage=coles` and delete site data for `coles.com.au` only (other websites will not be affected), then refresh.

### Option 2: Userscript (Chrome / Edge / Firefox / Safari)

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Click to install directly:
   👉 **[Install `coles-search-500-fix.user.js`](https://raw.githubusercontent.com/PrestonZ2000/Coles-search-500-fix/main/userscript/coles-search-500-fix.user.js)**
3. Refresh `https://www.coles.com.au/`.

### Option 3: No-Install Workaround (Firefox Only)

If you use **Firefox** and don't mind English websites, open **Settings → Language → Choose your preferred language for displaying pages**, move **English (United States) `en-US`** to the top, and refresh Coles. Firefox immediately updates `Date.prototype.toString()` to output an ASCII timezone name.

---

## Repository Structure

```text
Coles-search-500-fix/
├── extension/
│   ├── manifest.json                 # Chrome/Edge Manifest V3 (zero special permissions)
│   └── fix.js                        # ~35-line timezone sanitizer
├── userscript/
│   └── coles-search-500-fix.user.js  # Tampermonkey / Violentmonkey version
├── LICENSE                           # MIT License
├── README.md                         # Simplified Chinese README (default)
└── README.en.md                      # English README
```

---

## Privacy & Security

- **Zero special permissions**: `manifest.json` only injects a content script on `*://*.coles.com.au/*`.
- **Zero network requests / tracking**: Does not contact any external server or touch authentication/security cookies.
- **Fully auditable**: The entire fix is ~35 lines of plain JavaScript — inspect [`extension/fix.js`](extension/fix.js) or [`userscript/coles-search-500-fix.user.js`](userscript/coles-search-500-fix.user.js) directly before installing.

---

## License

[MIT](LICENSE)
