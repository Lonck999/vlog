# vlog 資料夾結構導覽

> 📅 盤點於 2026-10-01，**2026-10-20 導覽列改版後重盤**（2026-11-08 加麵包屑、Python-Day-03 後更新；2026-11-12 Python-Day-04 後更新；2026-11-24 Python-Day-06 後更新）。**107 篇 markdown。**
>
> 🔴 **這份是「每個資料夾在幹嘛」的唯一說明。** 動任何目錄之前先讀它。
> ⚠️ 數字會變，但**每個目錄的「用途」不該變** —— 用途要改就改這份文件。

---

## 一句話總覽

```
VitePress 靜態網站 → GitHub Actions → GitHub Pages
線上位置：https://lonck999.github.io/vlog/
🔴 網址一律帶 /pages 前綴（rewrites 實測是 no-op，見 CLAUDE.md 第 5 條）
```

---

## 根目錄

| 項目 | 在幹嘛 | 🔴 注意 |
|---|---|---|
| `docs/` | **整個網站的內容** | VitePress 的 root |
| `scripts/` | 15 支 `.mjs`：同步、卡片、發布、正規化、測試 | 詳見下方 |
| `.vitepress/` | ⬜ **未追蹤的建置快取** | 不是設定檔！設定在 `docs/.vitepress/` |
| `.github/workflows/deploy.yml` | push 到 main 就 build＋部署 Pages | |
| `.claude/` | 7 份 hookify 規則（本機紅線，給 Claude Code 讀）| 有進版控 |
| `.vscode/settings.json` | 編輯器設定 | |
| `CLAUDE.md` | **專案紅線**（6 條）| 🔴 動手前必讀 |
| `package.json` | 唯一依賴：`vitepress` | |

⚠️ **根目錄的 `.vitepress/` 與 `docs/.vitepress/` 是兩個不同的東西。**
前者是 vite 的暫存快取（已進 `.gitignore`），後者才是網站設定。
我 2026-10-01 一度把前者當成設定目錄。

---

## `docs/` ── 網站內容

```
docs/
├── index.md                首頁（hero 2 顆按鈕 ＋ 3 張 features 卡；粒子標題兩行的字＝hero.name ＋ frontmatter particleTitle，不是 hero.text）
├── .vitepress/
│   ├── config.mjs          導覽列、側邊欄、ignoreDeadLinks、rewrites
│   ├── components/
│   │   ├── Resume.vue          「關於我」整頁就是這支元件（約 800 行）
│   │   ├── Breadcrumb.vue      麵包屑（2026-11-08），掛在 doc-before，各層名稱由 config 的 breadcrumbTitles 掃檔產生
│   │   ├── ParticleTitle.vue   首頁 hero 的文字粒子化（2026-11-27），Canvas 2D、零新依賴，掛在 home-hero-info-before
│   │                           一張畫布兩行：hero.name（小字）＋ particleTitle（大字），同一批粒子
│   │   ├── FeatureSpotlight.vue 首頁 features 卡片的邊框聚光（2026-11-27），只寫 --x/--y，光暈在 theme/style.css，掛在 home-features-before
│   │   └── ParticleNetwork.vue  全站背景的粒子連線（2026-11-30），Canvas 2D、fixed 鋪滿視窗，掛在 layout-top（每頁都有）
│   ├── theme/              index.js（註冊 Resume、掛 Breadcrumb、ParticleTitle、FeatureSpotlight、ParticleNetwork）
│   │                       ＋ style.css（含把 hero 的 <h1 class="name"> 視覺上隱藏那段，見 CLAUDE.md §11）
│   │                       ＋ .Layout 的 isolation 與頁尾透明（背景粒子連線用，見 CLAUDE.md §13）
│   └── dist/ cache/        ⬜ 建置產物，不進版控
├── public/
│   ├── img/                36 張圖（頭像、技術 logo、專案截圖）
│   └── logo.png
└── pages/                  所有頁面都在這層底下
```

🔴 **`public/` 的檔案在網址上沒有 `public` 這一段** ——
`public/img/goImg.png` → `/vlog/img/goImg.png`。
寫圖片路徑時用 `/img/...`，不要寫 `/public/img/...`。

---

## `docs/pages/` ── 六個區塊

🔴 **2026-10-20 導覽列改版**（Lonck 逐題決定，紀錄在 vault `02-Projects/vlog導覽列改版-2026-10-20.md`）：
導覽列＝**首頁／學習文章／網站／關於我**。`posts/` 拿掉（文章改依分類放進學習文章各區）；
股票 19 篇入門筆記、2024–2025 日誌 202 篇刪除（內容在 git 歷史）。

| 目錄 | 篇數 | 用途 | 導覽列 | 真實最後更新 |
|---|---|---|---|---|
| `studyNotes/` | 82 | **學習文章**（八區）| ✅「學習文章」＋首頁按鈕 | 2026-10-20 |
| `websites/` | 1 | 做過、想放的網站（Lonck 指定才放，目前 0 個）| ✅「網站」| 2026-10-20 |
| `life/` | 18 | 生活技能＋每日學習日誌 | 🔴 **無入口** | 2026-10-20 |
| `occult/` | 2 | 玄學術數 | ✅ 首頁卡片 | 2026-10-01 |
| `aboutMe/` | 2 | 履歷＋作品 | ✅ | 2025-01-18 |
| `legal/` | 2 | 隱私權＋服務條款 | 刻意不露出 | 2026-09-22 |

⚠️ **「真實最後更新」已排除 2026-10-01 那 6 個批次改連結的 commit** ——
不排除的話全部會顯示 2026-10-01，看起來像天天在更新。
🔴 判斷活躍度時務必排除批次操作的 commit，否則數字會騙人。

---

### `studyNotes/` ── 學習文章｜八區

`studyNotes/index.md` 依序列出 **AI／Python／JavaScript／TypeScript／Vue／股票／SCSS／TailwindCSS**。
0 篇的區只顯示名稱＋「⬜ 還沒寫」、不給連結（有第一篇才變連結）。

🔴 **發布的文章**：vault `~/Obsidian/05-心得/` 標 `publish: true` ＋ `category: <八區之一>` ＋ `slug`，
由 `scripts/sync-posts.mjs` 寫進 `studyNotes/contents/<區>/posts/<slug>.md`，
並改寫 `index.md` 裡 `<!-- posts:<區> BEGIN/END -->` 區塊。**區塊內與 `posts/` 不要手寫。**

| 子目錄 | 篇數 | 空殼 | 真實最後更新 |
|---|---|---|---|
| `vue/` | 62 | 4 | 2025-04-10 |
| `typeScript/` | 6 | 0 | 2025-04-02 |
| `javaScript/` | 3 | 1 | 2025-01-10 |
| `SCSS/` | 2 | 0 | 2026-10-20（目錄頁補上）|
| `tailwindCSS/` | 1 | **1** | 2024-12-30 |
| `python/` | 7 | 0 | 2026-11-24（index＋Day-01～06）|
| `ai/` `stock/` | — | — | 還沒建（第一篇發布時由 sync 建）|

🔴 `tailwindCSS/` 唯一那一篇就是空的 ⇒ 學習文章頁把它標成「還沒寫」、不給連結。
🔴 `stock/` 2026-10-20 刪掉舊的 19 篇入門筆記，**以後只放交易日誌**（Lonck）。

`vue/` 的內部分層（62 篇裡最大的一塊）：

```
vue/
├── Vue/          38 篇  ├── course/ 31（v-bind…watch、lifecycle、props、emit）
│                        ├── interview/ 5
│                        └── method/ 1
├── VueRouter/    12 篇  course/01-base … 11-props-params
├── Pinia/         4
├── VeeValidate/   2
└── Nuxt/ Vite/ Vitest/ VueQuery/ Vuex/   各 1
```

### `life/` ── 18 篇｜沒有導覽入口

| 子目錄 | 篇數 | 用途 | 空殼 |
|---|---|---|---|
| `life/task/` | 1 | **每日學習日誌**（2026-10-20 起重新記錄；不含每天自動新增的 `<年>/` 日誌，那部分由 test-structure ②-b 驗）| 0 |
| `專案/` | 9 | 專案發想（想做還沒做的）| **6** |
| `讀物清單/` | 4 | 書／影片／網路文章 | 3 |
| `cooking/` | 2 | 食譜 | 1 |
| `language/Cantonese/` | 1 | 粵語 | 0 |

🔴 **2026-10-20 重新開始**（Lonck）：2024-12～2025-06 的 202 篇舊日誌已刪（git 歷史可回復）。
新日誌由 `~/.hermes/scripts` 的產生器從 Obsidian 任務清單「每日習慣」**白名單**產生 ——
生活、工作兩區一律不收（有財務、家人、公司等不可公開的內容）。

### `occult/` ── 2 篇｜2026-10-01 已整理

```
index.md                  真正的目錄頁（說明小六壬有什麼、還沒寫的是哪些）
小六壬/道傳小六壬.md      5,696 字  ← 唯一寫完的，是真貨
```

🔴 **2026-10-01 之前的狀態**：`index.md` 只有一行連結（100 字），
而首頁 features 用一整張卡片推薦它 —— 點進去等於什麼都沒有。
同目錄還有一個 `紫微斗數/欽天四化紫微斗數.md` 是 **0 bytes**，
線上 200 但完全空白（已 `git rm`，歷史在 `cedb20c`）。

⚠️ 判準：**不存在的東西不留連結，只留文字。**
`index.md` 現在把「紫微斗數、六爻」寫成純文字清單 ——
列出一個點進去是空白頁的連結，對來看的人是假承諾。

### `aboutMe/` ── 2 篇｜履歷

`index.md` 只有 `<Resume />` 一行，**真正的內容在 `components/Resume.vue`**。
⚠️ 這份文件刻意不寫它的精確行數 —— 改一次註解就過期，而「它是整頁的來源」才是要知道的事。
🔴 找「關於我」的文字要去那支 `.vue`，不是 markdown。

### `legal/` ── 2 篇｜🔴 不可刪、不可改網址

`privacy.md`、`terms.md` 填在 **Google OAuth 同意畫面**上。
拿掉＝publish 失效＝**7 天後 16 支 Google API 腳本一起停**（延遲發作）。
footer 連結同理（Google 要求從首頁連得到）。

---

## `scripts/` ── 15 支

| 檔案 | 在幹嘛 | 怎麼跑 |
|---|---|---|
| `sync-posts.mjs` | vault `05-心得/` → 學習文章各區 `contents/<區>/posts/`（依 `category`），列表是卡片 | `npm run sync` |
| `note-cards.mjs` | 🔴 2026-12-02：repo 裡舊筆記的目錄清單 → 卡片（標題＝原連結文字、摘要＝第一段、日期＝git 第一次加入、封面＝該區預設）；`--check` 只檢查不寫 | `npm run cards` |
| `card-lib.mjs` | 卡片共用邏輯（預設封面、摘要規則、`<PostCard>` 產生），上面兩支都 import，只能有一份 | 被 import |
| `publish.mjs` | 同步→commit→push→**等 Actions 部署完並驗線上** | `npm run publish` |
| `publish-lib.mjs` | publish 用的純函式（挑「這次 commit」的 run、算文章線上網址），拆出來才測得到 | 被 `publish.mjs` import |
| `normalize-links.mjs` | 統一站內連結寫法；含 `MOVED` 搬家對應表 | `node scripts/normalize-links.mjs` |
| `test-sync-posts.mjs` | 同步的回歸（在暫存副本上跑）| `npm test` |
| `test-note-cards.mjs` | 舊筆記卡片：跟筆記同步（`--check`）、href／封面都存在、區塊無空行、56 篇一篇不少 | `npm test` |
| `test-publish-lib.mjs` | publish 不可等錯 run、要驗到文章頁本身（2026-11-01 假成功踩雷）| 每日回歸 |
| `test-links.mjs` | 死連結＋導覽列＋MOVED| 每日回歸 |
| `test-theme.mjs` | 亮/暗模式對比度（含 headless Chrome）| 每日回歸 |
| `test-sitemap.mjs` | sitemap 網址都帶 `/vlog/`、數量＝頁數、每個都對得上檔案（會先 build）| 每日回歸 |
| `test-breadcrumb.mjs` | 麵包屑：指定頁文字、doc 頁都有／home 與 page 沒有、連結帶 `/vlog/` 且對得上檔案（會先 build）| 每日回歸 |
| `test-home-effects.mjs` | 首頁兩個特效真的動得起來：粒子標題有點、游標會推開、會停下來；卡片聚光跟著游標、離開會清掉；全站背景粒子連線鋪滿視窗、依 DPR、在漂、游標匯聚、減少動態靜態、別頁也有且不疊（headless Chrome，會先 build）| 每日回歸 |
| `test-structure.mjs` | 🔴 **這份文件的數字**對不對| 每日回歸 |

🔴 **`npm test` 只跑 `test-sync-posts.mjs`、`test-publish-lib.mjs`、`test-note-cards.mjs`。**
其他幾支只有 `~/.hermes/scripts/run_all_regressions.py`（glob `test-*.mjs`）會撿到。
⚠️ 所以**本機手動 `npm test` 綠不代表全部測過** —— 要全驗就跑每日回歸。

---

## 🔴 四個「現在就壞著」的地方

這些是 2026-10-01 盤點查到的，不是推測：

1. ~~首頁「玄學術數」卡片指向空目錄頁~~ ✅ **2026-10-01 已修**（補成真目錄頁、刪掉 0 字空白頁、首頁文案對上實際內容）
2. **`life/` 無任何導覽入口** —— 包含有內容的粵語、做菜、讀物清單
3. **空殼篇**：`life/專案` 6/9 空（兩篇 0 字）、`vue` 4 篇（`06-v-memo.md` 完全空白**而它在導覽列上**）、`occult` 1 篇 0 字、`tailwindCSS` 唯一那篇就是空的
4. **`studyNotes/index.md` 文案**：「目前先隨便寫寫」、JavaScript 那節寫「一個字都還沒動」而它有 3 篇

---

## 判斷「一個目錄還活著嗎」的方法

```bash
# 🔴 排除批次操作的 commit，否則全部看起來像今天更新的
TODAY=$(git log --since="2026-10-01 00:00" --format=%H)
git log --format="%H %ad" --date=short -- <路徑> | grep -vF "$TODAY" | head -1
```

⚠️ 搬過家的目錄要加 `--follow`，否則只看得到搬家後的歷史
（例：2026-10-01 從 life 搬到 studyNotes 的目錄，不加 `--follow` 只會顯示搬家那天）。
