# vlog —— 地瓜球小攤（VitePress）

> 個人主站。2026-09-22 起 **blog（Nuxt）併入此站，以後只維護這一個**。
> 線上：https://lonck999.github.io/vlog/

## 這是什麼

VitePress 1.5.0 靜態站，GitHub Actions 自動部署到 GitHub Pages。

🔴 **資料夾結構與每個目錄的用途，看 [`STRUCTURE.md`](./STRUCTURE.md)。**

⚠️ **這裡刻意不再列篇數** —— 原本寫著「studyNotes 75 篇、task 239 篇」，
實際是 **94 / 203**。兩個數字都在這份文件裡躺著過期，
而**過期的數字跟正確的數字長得一模一樣**，讀到的人會拿它當事實。

🔴 **篇數只能有一個來源**：`STRUCTURE.md`，
並由 `scripts/test-structure.mjs`（每日回歸）比對實際檔案。
兩個地方各寫一份必然漂移 —— 上面那兩個數字就是證據。

## 🔴 紅線

### 1. `/pages/legal/` 兩頁不可刪、不可改網址

`privacy.html` 與 `terms.html` 的網址填在 **Google OAuth 的同意畫面**。
它們是 OAuth app 維持「In production」狀態的必要條件。

⚠️ **拿掉會讓 publish 狀態失效，症狀是 7 天後 16 支吃 Google API 的腳本
一起停** —— 延遲發作，幾乎不可能聯想到原因。

同理 `config.mjs` 的 footer 那兩個連結也不能拿掉：
Google 要求「隱私權政策必須從首頁連得到」。

### 2. 學習文章各區的 `posts/` 與文章區塊是產生出來的，不要手寫

🔴 **2026-10-20 改版**：導覽列「文章」拿掉，`docs/pages/posts/` 已刪。
發布的文章依 frontmatter `category`（AI／Python／JavaScript／TypeScript／Vue／股票／SCSS／TailwindCSS）
寫進 `docs/pages/studyNotes/contents/<區>/posts/<slug>.md`，
並改寫 `studyNotes/index.md` 裡的 `<!-- posts:<區> BEGIN/END -->` 區塊。

來源是 vault `~/Obsidian/05-心得/` 裡標了 `publish: true` 的檔案（還要有 `slug`、`category`）。

```bash
npm run sync:dry   # 看會同步哪些，不寫檔
npm run sync       # 實際寫入
npm run publish    # sync → commit → push → 等 Actions → 驗線上
```

🔴 `sync` 會**清空重建**各區 `posts/`（讓 vault 取消發布時站上也消失）。
它會先逐檔檢查 `generated: true` 標記，遇到手寫檔案／子目錄／非 `.md` 就**整批停手不刪**。
⚠️ 想在那裡放手寫內容 → 放該區的其他目錄，不要放 `posts/`。
⚠️ `category` 沒標或拼錯（大小寫也算）直接失敗 —— 放錯區比失敗糟。

🔴 **產物必須進版控**：Actions 的建置機器上沒有 vault，
不進版控的話雲端會建出**零篇文章而且不報錯**。

### 3. 發布文章一定要有 `slug`

frontmatter 缺 `slug`（小寫英數與連字號）會直接失敗。

⚠️ **理由不是「會壞」** —— VitePress 吃得下中文檔名（站上 233 個中文路徑頁面
正常運作）。理由是**網址要能貼給別人**，中文網址複製貼上會變成一長串
percent-encoding。

⚠️ blog（Nuxt Content）那邊的理由才是「會壞」（slug 被整段吃掉、多篇互相覆蓋
且建置不報錯）。**兩邊理由不同，不要把 Nuxt 的說法搬過來** ——
那會變成一句假話，而讀到的人會拿它當事實。

### 4. `node_modules` 與 `dist` 不進版控

2026-09-22 清掉 3,608 ＋ 305 個檔（總追蹤檔 4,291 → 379）。

⚠️ `.gitignore` 早就寫了兩者，但檔案已被追蹤 ——
**gitignore 對已追蹤的檔案完全無效**。要用 `git rm --cached`。

⚠️ 清中文檔名時要用 `git ls-files -z`：
預設輸出會做**八進位跳脫**，拿那個字串回頭餵 `git rm` 會
`did not match any files`。

### 5. 🔴 站內連結只有一種寫法：`/pages/....md`

```bash
node scripts/normalize-links.mjs --dry-run   # 看會改什麼
node scripts/normalize-links.mjs             # 統一寫法 ＋ 拿掉死連結
node scripts/normalize-links.mjs --check     # 只檢查（CI 用，有問題 exit 1）
```

🔴 **`ignoreDeadLinks` 不可改回 `true`。**

它從 first commit（2024-12-30）就開著 ⇒ VitePress 內建的死連結檢查整整兩年
沒作用，首頁一顆主按鈕 404 掛了 8 個多月。2026-10-01 關掉它時有 **152 個死連結**。

⚠️ **build 因死連結失敗時，最快的「修法」就是把它改回 `true`** ——
那會讓整批工作一次歸零，而且**不會有任何錯誤訊息**。
`scripts/test-links.mjs` 有一條斷言專門擋這件事。

⚠️ **`rewrites: {"/pages/(.*)": "/(.*)"}` 是 no-op**（實測：dist 仍是
`dist/pages/...`、線上 `/vlog/occult/` 回 404 而 `/vlog/pages/occult/` 回 200）
—— 所以連結**一定要帶 `/pages`**，少了就是真的連不到。

⚠️ 相對路徑（`./x.md`）**檔案一搬家就全死且不報錯** ——
統一用絕對路徑的主因就是這個（C-2 要搬 stock 目錄）。

### 6. 🔴 自訂元件不可寫死文字顏色

```bash
node scripts/test-theme.mjs      # 亮/暗兩種模式各量一次真實對比度
```

**踩雷（2026-10-01）**：`Resume.vue`（關於我）在**亮色模式**下
姓名「蕭鼎澄」是**白字白底，對比度 1.0** —— 整個左欄＋工作經歷全部隱形。

根因：那份元件有 38 處寫死顏色、**0 處 CSS 變數、0 個 `.dark` 樣式**，
等於假設「背景永遠是深色」。而 VitePress 預設是亮色。

⚠️ **為什麼拖著沒被發現：作者自己開暗色模式，暗色下它完全正常。**
🔴 **預設狀態（第一次來的訪客看到的）才是要驗的那個。**

⚠️ **為什麼 build 綠、連結檢查也綠**：那些只檢查「連得到嗎」，
不檢查「看得見嗎」。頁面 200 ＋ 文字在 DOM 裡 ＋ build 零錯誤，
**而人類什麼都看不到**。

規則：
- 文字 → `var(--vp-c-text-1)`、分隔線 → `var(--vp-c-divider)`、
  強調 → `var(--vp-c-brand-1)`
- 品牌識別色（Vue 綠、JS 黃）**保持原色**，但要加
  `var(--vp-c-bg-soft)` 襯底 —— 它們單靠自己撐不住兩種模式
  （JS 亮底 1.35、Vite 暗底 1.95，門檻 3.0，**兩個方向都會壞**）

🔴 **「用了 CSS 變數」不等於「看得見」** —— 把顏色改成
`var(--vp-c-bg)` 時靜態檢查照樣說「✅ 沒寫死」，只有量運算後的
對比度才抓得到。所以 `test-theme.mjs` 一定要有行為層那一節。

### 7. 🔴 `- [ ]` 要變 checkbox 必須裝插件（VitePress 沒內建）

```bash
node scripts/test-links.mjs   # 第⑧節守這件事（49 項裡 5 項）
```

VitePress 1.5.0 內建的 markdown-it 插件只有
**anchor / attrs / container / emoji / mathjax** —— **沒有 task-list**。

⚠️ 沒裝插件時 `- [ ] 未勾` 會原樣輸出 `<li>[ ] 未勾</li>` ——
**build 綠、不報錯**，看起來只像「markdown 寫壞了」。
🔴 拿掉 `config.mjs` 那段 `md.use(taskLists)` 或移除依賴，
既有測試原本**全部仍綠**而站上的清單全變成字面文字。

用 `@hackmd/markdown-it-task-lists`（ISC、零依賴、2024-03 仍有維護；
`markdown-it-task-lists` 本尊停在 2018）。

🔴 **checkbox 刻意 `disabled`**（不傳 `enabled`）：這是靜態站，
勾選狀態沒有地方存 ⇒ 可點會變成「點了重新整理就復原」的假互動。

🔴 **CSS 要把 task-list 的 bullet 拿掉，但選擇器只能收 `.task-list-item`**
—— 插件只產生 `<input>`，**完全不動列表樣式**，
不加 CSS 會顯示成「• ☑ 未勾」（一個項目兩個符號）；
而收整個 `ul` 會讓**一般項目**失去 bullet。

**踩雷（2026-10-08）**：我傳了 `disabled: true` —— **那個選項不存在**，
是我自己編的參數名，**被完全忽略**（輸出仍是可點的 `class="enabled"`）。
🔴 **傳一個不存在的選項不會報錯，只是沒效果。**

### 8. 🔴 sitemap 的 `hostname` 必須含 `/vlog/`（2026-10-20 加 sitemap）

VitePress 產 sitemap 是「hostname ＋ 相對路徑」，**不會自動補 `base`**。
寫成 `https://lonck999.github.io/` ⇒ build 成功、檔案產生，但 322 個網址**全部 404**，沒有任何錯誤訊息。
守門：`scripts/test-sitemap.mjs`（網址前綴、數量＝頁數、每個對得上檔案；植入少 `/vlog/` 會紅）。
⚠️ `<loc>` 是 XML，`&` 會寫成 `&amp;` —— 拿網址回頭找檔案前要先還原（測試第一版就栽在這）。

### 9. 麵包屑（2026-11-08，Lonck 選 A）

`components/Breadcrumb.vue` 掛在 `doc-before`（只有 doc 版型渲染；首頁 home、關於我 page 沒有）。
各層名稱來自 `config.mjs` 的 `breadcrumbTitles()`：掃 `docs/pages` 底下**有 `index.md` 的資料夾**，取第一個 `# 標題`。
🔴 **沒有 `index.md` 的資料夾（`contents/`、`posts/`、`course/`）刻意跳過** —— 給連結就是 404，而 build 不會報錯。
⚠️ 新增一層資料夾時要嘛放 `index.md`（才會出現在麵包屑），要嘛不放（直接被跳過），兩種都不會壞。
守門：`scripts/test-breadcrumb.mjs`（植入「拿掉 slot」「沒目錄頁也給連結」「漏 base」三種都會紅）。

### 10. 🔴 標題結尾的 `{ }` 會被吃掉（markdown-it-attrs）

VitePress 內建 attrs 插件：**行尾的 `{...}` 會被當成屬性語法拿掉**，不報錯。
2026-11-08 實例：Python-Day-03 標題「Python 沒有 ( ) 和 { }」線上只剩「沒有 ( ) 和」。
⇒ 文中要顯示大括號一律包在 `` ` ` `` 裡（行內 code 不會被解析）。

### 11. 首頁 hero 的粒子標題（2026-11-27，兩行同一張畫布）

`components/ParticleTitle.vue`（Canvas 2D，零新依賴）掛在預設主題的
`home-hero-info-before` slot，**一張 canvas 畫 hero 的兩行標題**。

#### 🔴 字在哪裡改

| 行 | 顯示 | 來源（各只有一份） |
|---|---|---|
| 第一行（小字） | `歡迎來到 (,,・ω・,,)` | `docs/index.md` 的 **`hero.name`** |
| 第二行（大字） | `地瓜球小攤` | `docs/index.md` 的 frontmatter **`particleTitle`** |

🔴 **第一行刻意「讀 `hero.name`」而不是另外抄一份。** 那個 `<h1 class="name">`
必須留著（SEO ／讀屏），兩邊各寫一份必然漂移 ——
而漂移後「**畫面上的字**」跟「**爬蟲讀到的字**」不一樣，且沒有任何錯誤訊息。
🔴 **`hero.name` 不可刪**：它是 h1 的來源，也是元件讀字型／基準字級的對象。
⚠️ 不要把 `hero.text` 加回來 —— 那是多出來的第三份標題，而 build 不報錯。

#### 無障礙：h1 視覺上隱藏，但留在 DOM

`theme/style.css` 用 **`.VPHero .main:has(> .particle-title) > .name`**
把 h1 收成 1px ＋ `clip-path: inset(50%)`。
🔴 **不可用 `display: none`** —— 那會讓輔助技術也讀不到，整頁就沒有 h1 了。
🔴 **`:has()` 那個條件是刻意的**：無條件隱藏的話，哪天 `particleTitle` 被拿掉
（元件 `v-if` 不渲染）首頁會**一個標題都看不到**，而 build 綠、連結綠、h1 還在 DOM 裡
—— 跟 §6 白字白底同一個形狀。加了條件，降級方向就是「h1 顯示出來」，壞在看得見的那一邊。
🔴 **`pt-label` 只放第二行**：第一行已經在 h1 裡，兩邊都放會被讀屏唸兩次。

#### 排版順序

h1 是 `position: absolute`（脫離流排），流排裡的 order 是
**粒子標題 1 → `.text` 2 → tagline 3 → actions 4**
⇒ 實際視覺順序＝**粒子標題 → tagline → actions**。
🔴 不改用 `home-hero-info` 自己渲染整組的理由：`.name`／`.clip`／`.tagline` 是 **VPHero 的 scoped style**，
slot 內容帶的是父元件的 scope ⇒ 那些樣式不會套上去，而 build 一樣綠。

#### 字級怎麼算（`sample()`）

兩行都先用 100px 量 `measureText` 寬，再換算成「剛好塞滿容器寬」的字級：

- **第二行（主標）**＝ `min(hero 名稱字級 × 2, 塞滿容器寬的字級)`
  🔴 **撐滿容器寬，不是照 hero 名稱字級。** 第一版（2026-11-27 上午）照 56px 畫，
  「攤」這種筆畫多的字每字只取得到 ~14 點寬，整排糊成一片 ——
  **build、測試、粒子數全部正常，只有截圖看得出來**。
- **第一行（副標）**＝ `min(主標 × 0.6, 塞滿容器寬的字級)`
  ⚠️ 字數多的那行通常是「0.6 倍」這條先生效 ⇒ 它**不會真的貼齊兩側**，這是刻意的。
- 行高 `字級 × 1.1`、行距 `主標 × 0.12`、上下留白 `主標 × 0.28`（給排斥位移的空間）
  ⇒ 畫布高度約 手機 156／平板 235／桌機 267px（`.particle-title` 的
  `min-height` 就是照這組寫的，只為了少一次版面跳動）。

🔴 **兩行是同一批粒子**（同一張 canvas、同一個 rAF 迴圈）——
游標推開時兩行會連成一片一起散，這就是不拆成兩個元件的理由。
粒子上限 **桌機 3200／平板 1800／手機 1800**（手機原本 1100，2026-11-27 等粒子完全靜止後截圖比對：1100 時顏文字 ω 與括號糊掉，1800 才讀得出來。⚠️ 比對截圖一定要等畫面靜止 —— 進場中途截圖每次結果都不同，第一次比較就因此得出相反結論）（兩行的墨量約一行的 1.5 倍；
上限不跟著調的話取樣間距會被迫跳到 4～5px，**字級小的第一行先糊掉**）。
取樣間距規則不變：2px 往上試到 9px，第一個落在上限內的就用它。

🔴 **顏色全部從主題讀，不可指定新顏色**：一般點＝`--vp-home-hero-name-background` 的兩個色依 x 內插、
被推離原位的點＝`--vp-c-brand-1`（canvas 的 CSS `color` 設成那個 var，再用 `getComputedStyle` 讀回來 ⇒ 深／亮色模式都正確）。
⚠️ 漸層段號只看 **x**（不看行）⇒ 兩行上下對齊的位置顏色一致。

⚠️ **這支還沒有自動化回歸。** 它會壞在「build 綠、連結綠、而畫面上什麼都沒有」那個形狀
（canvas 全透明 ＝ 頁面 200 ＋ 文字在 DOM 裡 ＋ 零錯誤），跟 §6 白字白底同一類 ——
要驗就得在真瀏覽器裡量 canvas 的非透明像素數，不是看 build 有沒有過。
🔴 兩行版多一個同形狀的坑：**h1 隱藏了而 canvas 沒畫出來 ⇒ 首頁完全沒有標題**，
靜態檢查同樣全綠。要驗的是「canvas 的非透明像素數 > 0」。

### 12. 首頁 features 卡片的邊框聚光（2026-11-27）

`components/FeatureSpotlight.vue`（掛 `home-features-before`）只負責在 `.VPFeatures` 上監聽 `pointermove`，
把游標相對於**每一張**卡的座標寫進 `--x`／`--y`；光暈全在 `theme/style.css`（`::before` 邊框環、`::after` 內部光暈）。

🔴 **每張卡都要算，不是只算游標底下那張** —— 光要能跨過兩張卡之間的縫。
🔴 **CSS 全掛在 `.has-spotlight` 底下**，那個 class 是 JS 接上監聽才加的 ⇒ JS 沒跑時卡片維持 VitePress 原樣。
⚠️ 要壓過 VitePress 原本的 `.VPFeature.link:hover`（整圈變色），不然看不出聚光。
⚠️ 只處理 `pointerType === 'mouse'`；手機沒效果是設計，不是壞掉。鍵盤 Tab 到卡片時整圈亮（`:focus-visible`）。
✅ 2026-11-27 驗過：淺／深色跨縫截圖、Tab 整圈亮、離開區塊座標清空、SPA 來回後一次移動只寫 3 次（沒有疊監聽）。

### 13. 全站背景的粒子連線（Particle Network，2026-11-30）

`components/ParticleNetwork.vue`（Canvas 2D，零新依賴）掛在 `layout-top` slot ⇒ **每一頁都有**（他先要首頁，隨後「讓所有背景都套用」）。
⚠️ layout-top 在 `.Layout` 裡、不隨 SPA 換頁卸載 ⇒ 換頁時粒子接著漂、不重來，也不會疊出第二張。數十顆粒子漂浮、碰邊反彈，
距離 < 140px（手機 110）兩兩連線、越近越清楚；游標 180px 內的粒子被輕輕吸過去並連到游標。

🔴 **範圍是每一頁的整個背景**：canvas `position: fixed; inset: 0; z-index: -1; pointer-events: none`，捲動時背景不動。
🔴 **`.Layout` 的 `isolation: isolate`（theme/style.css）不可拿掉** —— 少了它 z-index:-1 的畫布會掉到頁面底色後面，整個看不見，而 build 綠、畫布照畫。
🔴 頁尾改透明（`.Layout .VPFooter`；只寫 `.VPFooter` 會輸給 VitePress 的 scoped 樣式，照樣實色），不然最下面切掉一塊背景。
⚠️ 導覽列、側邊欄、手機頁內導覽列維持實色：它們固定在畫面上，透明的話捲動時文章字會從底下透出來。
⚠️ 畫布不吃點擊 ⇒ 游標位置聽 `window` 的 `pointermove`；只收滑鼠／觸控筆（手機手指不吸）。
🔴 **顏色不指定新色**：粒子＝`--vp-home-hero-name-background` 的兩個 hex 依 x 內插（同粒子標題），連線＝`--vp-c-brand-1`；`html.dark` 切換時重讀。
⚠️ 畫布像素 ＝ CSS 尺寸 × devicePixelRatio（上限 2）；粒子數依面積 28～90 顆。
⚠️ `prefers-reduced-motion` ⇒ 只畫一張靜態網路；`document.hidden` 停 rAF；`onBeforeUnmount` 收掉 rAF 與所有監聽。
📜 同日稍早做過兩版純 CSS 的「顆粒漸層」：第一版只做在主視覺那塊（他回「為甚麼不是整個背景而只是再一個小區塊?」——需求句寫「首頁的背景」、規格寫「Hero 背景」，我挑了後者沒先問），第二版改整頁，之後他改要粒子連線，CSS 已整段移除。
✅ 回歸：`test-home-effects.mjs` N 組 12 項（整頁 fixed、DPR 1 與 2 倍、前景後面且不吃點擊、有畫、在漂、頁尾透明、游標匯聚、減少動態靜態、換到別頁還在且只有一張、直接開文章頁也有、來回換頁不疊）。
   植入 8 種都會紅（拔游標、不動、拿 isolation、不乘 DPR、不顧減少動態、卸載不收…）。
   ⚠️ 游標那項不比「移入前 vs 移入後」（粒子隨機，剛好漂到會亂跳），改比「游標在」vs「剛移走的下一刻」。

### 🔴 兩個假綠燈（寫測試時最該記的部分）

第⑧節的斷言我連錯兩次，兩次都是**雙向驗證才抓到**：

1. 原本在 **HTML** 裡驗 `<li>一般項目</li>` 還在 —— 但 **CSS 不會改 HTML**
   ⇒ 把選擇器放寬成 `.vp-doc ul li` 時 bullet 真的消失，而測試 **48/48 全綠**。
   🔴 **斷言測的層級必須跟它要防的東西同一層。**
2. 改成檢查選擇器後**仍然全綠**：`([^{}]*)\{…\}` 會把規則上方
   **整段 `/* */` 註解**當成選擇器，而那段註解裡正好寫著
   「只收 `.task-list-item`」⇒ **自己的註解騙過自己的斷言**。
   🔴 **掃原始碼的斷言必須先剝註解** —— `test-theme.mjs` 已經記過這個坑，
   CSS 這邊又踩一次。

⚠️ 驗這件事要**三層**（依賴在 / config 真的 `use` / **build 產物真的有 `<input>`**）
—— 只驗前兩層的話「裝了但沒生效」會通過，上面那個 `disabled: true`
就是那個形狀。行為層用臨時探針檔驗完就刪，**不可依賴站上既有頁面**
（目前一個 checkbox 都還沒用，依賴既有頁面會讓斷言「因為沒人用」而永遠綠）。

## 測試

```bash
npm test          # test-sync-posts.mjs，26 項
```

已納入每日回歸（`~/.hermes/scripts/run_all_regressions.py`）。
⚠️ **支數不寫死** —— 它用 glob 自動發現，寫死的數字每次新增測試就過期。
vlog 組目前三支：`test-sync-posts.mjs`（26 項）、`test-links.mjs`（49 項）、
`test-theme.mjs`（4 項，含 headless Chrome 行為層）。

🔴 改 `sync-posts.mjs` 之後**要植入反向案例確認測試真的會紅** ——
全綠本身沒有意義。特別是第 ⑧ 組「手寫檔案不可被刪」：
一個「什麼都刪」的版本會讓其他 25 項全綠。

## 部署

push 到 `main` → Actions 自動 build＋部署。

🔴 **Actions 說 success 不等於站上更新了。**
`npm run publish` 會等 Actions 跑完再打線上網址驗證；
手動 push 的話自己 `curl` 確認。

🔴 **2026-11-01 踩雷：publish 自己印了假成功。** 發 Python-Day-01 時印「✓ 線上已更新」，實際文章 404。兩個洞疊在一起：
① 用 `gh run list --limit 1` 拿「最新的 run」—— push 當下新 run 還沒註冊，拿到的是 16 分鐘前每日學習日誌那個（早已 success）
② 最後只驗學習文章頁 200 —— 那頁舊版本來就在，**驗不出任何東西**
✅ 修（`027f1dc`）：依 `headSha` 等「這次 commit」的 run（2 分鐘內等不到就失敗，不可退而求其次）；改驗**本次新增／修改的每篇文章網址**。
回歸 `test-publish-lib.mjs` 5 項（雙向：改回拿第一個 run ⇒ ①② 紅）。
⚠️ **23:20 每日學習日誌 cron 之後幾分鐘內發文最容易中**（它剛產生一個 success 的 run）。

## 相關

- 合併計畫與待辦：`~/Obsidian/02-Projects/vlog合併計畫-2026-09.md`
- 🔴 Step 3（OAuth 網址切換）與 Step 5（關 Vercel）**順序不可顛倒**
