# Coles Search 500 Fix

Fix the persistent **`"Sorry, we ran into an issue"` (`HTTP 500`)** error on **Coles Online (`www.coles.com.au`)** product search & browse pages when using a **non-English OS or browser** (Chinese, Japanese, Korean, European languages with non-ASCII characters, etc.).

修复在**非英文系统或浏览器**（简体中文、繁体中文、日文、韩文等）下访问 **Coles 澳洲官网 (`www.coles.com.au`)** 搜索商品时，长期报错 **`"Sorry, we ran into an issue"`（`HTTP 500`）** 的问题。

---

## Symptoms / 症状对照

- Searching any product on `www.coles.com.au` shows **"Sorry, we ran into an issue"** (`GET /search/products?q=...` returns **`HTTP 500`**).
- Clearing cookies or opening Incognito **only works for the very first load** — reloading or searching a second time immediately breaks again.
- Happens across **Chrome, Edge, Firefox**, **Wi-Fi and 5G**, **logged-in and guest sessions**, and across different store locations.
- **Coles Mobile App** works fine the entire time.

---

## Root Cause / 根本原因

1. On the first visit (no cookies), `coles.com.au` search returns `HTTP 200` normally.
2. Once the page loads, Coles's **OneTrust** cookie banner executes `new Date().toString()` and writes the timestamp into the **`OptanonConsent`** cookie.
3. On non-English systems/browsers, `Date.prototype.toString()` includes a localized non-ASCII timezone name — for example on Simplified Chinese Windows/Chrome in Perth:
   ```text
   Sun Dec 06 2026 23:13:21 GMT+0800 (澳大利亚西部标准时间)
   ```
   OneTrust URL-encodes this straight into `OptanonConsent`:
   ```text
   datestamp=Sun+Dec+06+2026+23%3A13%3A21+GMT%2B0800+(%E6%BE%B3%E5%A4%A7%E5%88%A9%E4%BA%9A%E8%A5%BF%E9%83%A8%E6%A0%87%E5%87%86%E6%97%B6%E9%97%B4)
   ```
4. On every subsequent request, the browser sends this non-ASCII `OptanonConsent` cookie back to `www.coles.com.au`, causing Coles's Next.js SSR / backend search service to fail with **`HTTP 500 Internal Server Error`**.

> **中文总结**：中文系统下 `new Date().toString()` 会输出中文时区名（如 `(澳大利亚西部标准时间)`），Coles 的隐私弹窗组件 OneTrust 把它写进 `OptanonConsent` Cookie 后，后续每次搜索都会把 Coles 后端搞崩返回 `500`（因此清 Cookie 只能好一次，换网络/无痕依然报错，唯独不加载 OneTrust 的手机 App 正常）。

---

## How This Fix Works / 修复原理

- Runs **only on `*://*.coles.com.au/*`** at `document_start`.
- Replaces any non-ASCII timezone name inside `Date.prototype.toString()` with pure ASCII `(Local Standard Time)` so OneTrust never writes non-ASCII characters into `OptanonConsent`.
- Automatically sanitizes any pre-existing broken `OptanonConsent` cookie on first load and reloads once if you were currently on the error page (guarded by `sessionStorage` to prevent reload loops).
- Keeps your browser UI and OS language **100% untouched** (you do NOT need to switch Chrome or Windows to English).

---

## Installation / 安装方法（任选其一）

### Option 1: Chrome / Edge Extension（浏览器原生扩展，推荐）

1. Download this repository as a ZIP: **[Download ZIP](https://github.com/prestonZ211/Coles-search-500-fix/archive/refs/heads/main.zip)** and extract it to a permanent folder.
2. Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge).
3. Turn on **Developer mode (开发者模式)** in the top-right corner.
4. Click **Load unpacked (加载已解压的扩展程序)** and select the **`extension`** folder inside the extracted directory.
5. Open or refresh `https://www.coles.com.au/` — search will now work indefinitely!

### Option 2: Userscript — Chrome / Edge / Firefox / Safari（油猴脚本）

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Click to install directly:
   👉 **[Install `coles-search-500-fix.user.js`](https://raw.githubusercontent.com/prestonZ211/Coles-search-500-fix/main/userscript/coles-search-500-fix.user.js)**
3. Refresh `https://www.coles.com.au/`.

### Option 3: No-Install Workaround (Firefox only / 零安装临时方案)

If you use **Firefox** and don't mind English websites, go to **Settings → Language → Choose your preferred language for displaying pages**, move **English (United States) `en-US`** to the top, and refresh Coles. Firefox immediately updates `Date.prototype.toString()` to output an ASCII timezone name.

---

## Repository Structure / 目录结构

```text
Coles-search-500-fix/
├── extension/
│   ├── manifest.json                 # Chrome/Edge Manifest V3 (zero special permissions)
│   └── fix.js                        # ~35-line timezone sanitizer
├── userscript/
│   └── coles-search-500-fix.user.js  # Tampermonkey / Violentmonkey version
├── LICENSE                           # MIT License
└── README.md
```

---

## Privacy & Security / 隐私与安全声明

- **Zero permissions**: `manifest.json` requests no browser permissions beyond running a content script on `*://*.coles.com.au/*`.
- **Zero network requests / tracking**: Does not communicate with any server or touch any authentication/security cookies.
- **Fully auditable**: The entire fix is ~35 lines of plain JavaScript — inspect [`extension/fix.js`](extension/fix.js) or [`userscript/coles-search-500-fix.user.js`](userscript/coles-search-500-fix.user.js) directly before installing.

---

## License

[MIT](LICENSE)
