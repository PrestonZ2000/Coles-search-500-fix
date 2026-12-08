# Coles Search 500 Fix

**简体中文** | [English](README.en.md)

专门修复在**中文或其他非英文系统/浏览器**下访问 **Coles 澳洲官网（`www.coles.com.au`）** 搜索商品时，长期报错 **`"Sorry, we ran into an issue"`（`HTTP 500`）** 的问题。

---

## AI 一键自动部署提示词

如果你不熟悉 Git 或浏览器扩展安装，直接复制下面这段提示词发给任意 AI 编程助手（如 Antigravity、Claude Code、Codex、Cursor、Gemini CLI 等），让 AI 自动帮你部署：

```text
请帮我在本机部署 GitHub 仓库 https://github.com/PrestonZ2000/Coles-search-500-fix 的 Coles 搜索 500 修复扩展：
1. 将该仓库克隆（或下载解压）到我用户目录下的一个长期固定文件夹中（例如 Windows 下放到 %USERPROFILE%\coles-search-500-fix，macOS/Linux 下放到 ~/coles-search-500-fix），避免放在临时目录被误删。
2. 检查并确认 `extension/manifest.json` 和 `extension/fix.js` 文件完整有效。
3. 检测我电脑上安装了哪些浏览器（Chrome、Edge 或 Firefox），给出最简短的加载步骤（直接附上 `extension` 文件夹的完整绝对路径，或提供油猴脚本一键安装链接），并提示我不要删除该文件夹。
注意：不要修改我现有的浏览器用户配置文件，也不要修改我的系统或浏览器语言设置。
```

---

## 问题现象

- 在 `www.coles.com.au` 搜索任意商品都会显示 **"Sorry, we ran into an issue"**（`GET /search/products?q=...` 返回 **`HTTP 500`**）。
- 清空浏览器 Cookie 或开无痕模式**只能成功访问第 1 次**，一刷新或搜第 2 个词立刻再次报错。
- 无论换 **Chrome / Edge / Firefox**、换 **Wi-Fi / 5G**、登录或游客状态、切换澳洲不同门店，全部复现。
- 唯独 **Coles 手机 App** 一直可以正常搜索。

---

## 根本原因

1. 首次访问（无 Cookie）时，Coles 搜索页正常返回 `HTTP 200` 和商品列表。
2. 页面加载完成后，Coles 使用的隐私弹窗组件 **OneTrust** 会调用浏览器的 `new Date().toString()` 记录时间戳，并写入 **`OptanonConsent`** Cookie。
3. 在中文系统或中文浏览器下，`Date.prototype.toString()` 会输出带中文的时区名称（例如西澳珀斯）：
   ```text
   Sun Dec 06 2026 23:13:21 GMT+0800 (澳大利亚西部标准时间)
   ```
   OneTrust 会把这串中文直接 URL 编码写进 `OptanonConsent` Cookie：
   ```text
   datestamp=Sun+Dec+06+2026+23%3A13%3A21+GMT%2B0800+(%E6%BE%B3%E5%A4%A7%E5%88%A9%E4%BA%9A%E8%A5%BF%E9%83%A8%E6%A0%87%E5%87%86%E6%97%B6%E9%97%B4)
   ```
4. 从第 2 次请求开始，浏览器自动带上这颗含中文字符的 `OptanonConsent` Cookie，导致 Coles 的 Next.js 服务端渲染（SSR）/ 搜索后端解析失败，直接抛出 **`HTTP 500 Internal Server Error`**（而 Coles 手机 App 不加载网页端 OneTrust，所以不受影响）。

---

## 修复原理

- **仅在 `*://*.coles.com.au/*`** 的 `document_start` 阶段运行，完全不影响其他任何网站。
- 将 `Date.prototype.toString()` 返回的中文（或任意非 ASCII）时区名替换为纯英文 `(Local Standard Time)`，从源头防止 OneTrust 再写入带中文的 Cookie。
- 首次加载时自动检测并清洗已存在的脏 `OptanonConsent` Cookie；如果当前正好停留在报错页，会自动安全刷新一次（带 `sessionStorage` 防循环锁），**无需手动开 F12 删 Cookie**。
- **完全保留你的中文系统和中文浏览器界面**，不需要把 Chrome 或系统改成英文。

---

## 手动安装方法（任选其一）

### 方法 1：Chrome / Edge 原生扩展（推荐，无需装油猴）

1. 点击下载仓库压缩包：**[下载 ZIP](https://github.com/PrestonZ2000/Coles-search-500-fix/archive/refs/heads/main.zip)**，解压到一个不会误删的固定文件夹。
2. 在浏览器地址栏打开 `chrome://extensions`（Chrome）或 `edge://extensions`（Edge）。
3. 打开右上角的 **「开发者模式」** 开关。
4. 点击左上角 **「加载已解压的扩展程序」**，选中解压目录里的 **`extension`** 文件夹。
5. 回到 `https://www.coles.com.au/` 刷新页面即可永久恢复正常搜索。

> **兜底提示（一般无需操作）**：插件已内置自动清洗旧 `OptanonConsent` Cookie 的逻辑；如果极少数情况下首次刷新仍因缓存报错，在 Chrome 地址栏打开 `chrome://settings/content/all?searchSubpage=coles` 单独删除一次 `coles.com.au` 的网站数据（不影响其他网站），再刷新即可。

### 方法 2：油猴脚本（支持 Chrome / Edge / Firefox / Safari）

1. 先安装 [Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)。
2. 点击下方链接一键安装脚本：
   👉 **[一键安装 `coles-search-500-fix.user.js`](https://raw.githubusercontent.com/PrestonZ2000/Coles-search-500-fix/main/userscript/coles-search-500-fix.user.js)**
3. 刷新 `https://www.coles.com.au/` 即可生效。

### 方法 3：零安装临时方案（仅限 Firefox）

如果你平时用 **Firefox（火狐）** 且不介意网页显示英文：打开 **设置 → 语言 → 选择您偏好的网页显示语言**，把 **英语（美国）`en-US`** 移到最顶部后刷新 Coles 即可（Firefox 会实时把 `Date.prototype.toString()` 的时区名切换为英文）。

---

## 仓库目录结构

```text
Coles-search-500-fix/
├── extension/
│   ├── manifest.json                 # Chrome/Edge Manifest V3 扩展清单（零敏感权限）
│   └── fix.js                        # 约 35 行纯 JS 时区清洗修复脚本
├── userscript/
│   └── coles-search-500-fix.user.js  # 油猴脚本版（Tampermonkey / Violentmonkey）
├── LICENSE                           # MIT 开源协议
├── README.md                         # 简体中文说明文档（主页默认）
└── README.en.md                      # English README
```

---

## 隐私与安全声明

- **零额外权限**：`manifest.json` 不申请任何多余浏览器权限，仅限定在 `*://*.coles.com.au/*` 生效。
- **零联网请求**：不向任何第三方服务器发请求，不收集任何数据，也不碰登录态或安全防护 Cookie。
- **源码完全透明**：核心代码仅约 35 行纯 JavaScript，安装前可直接审阅 [`extension/fix.js`](extension/fix.js) 或 [`userscript/coles-search-500-fix.user.js`](userscript/coles-search-500-fix.user.js)。

---

## 开源协议

[MIT](LICENSE)
