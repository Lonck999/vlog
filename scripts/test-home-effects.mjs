#!/usr/bin/env node
/**
 * test-home-effects.mjs —— 首頁兩個特效每天要真的「動得起來」（2026-11-30）
 *
 * 🔴 這支在防什麼
 *
 * 首頁兩個特效：
 *   ① 粒子標題（components/ParticleTitle.vue，`5dd1ca4`）
 *   ② 卡片邊框聚光（components/FeatureSpotlight.vue ＋ theme/style.css，`b9e5526`）
 *   ③ 首頁整頁顆粒漸層背景（theme/style.css 純 CSS，2026-11-30 加，G 組）
 *
 * 它們壞掉時 **build 照樣成功、其他測試照樣全綠、頁面照樣 200** ——
 * 只是畫面上少了效果（畫布空白、聚光不跟著游標）。只有打開首頁看才知道。
 * Lonck 2026-11-30 選 A：補進每日回歸（run_all_regressions 用 glob 撿 test-*.mjs）。
 *
 * ── 怎麼驗（全部是「行為」，不是「檔案在不在」）──────────────
 *
 * 粒子標題
 *   P1 畫布存在且有尺寸
 *   P2 🔴 進場動畫跑完後畫布上真的有點（數不透明像素）
 *   P3 🔴 游標移到畫布中央 ⇒ 畫面要改變（粒子被推開）
 *   P4 h1 仍在 DOM 裡且有字（SEO／螢幕閱讀器），只是視覺隱藏、不是 display:none
 *
 * 卡片聚光
 *   S1 JS 有接上（.VPFeatures 有 has-spotlight）
 *   S2 🔴 游標移到第一張卡 ⇒ 每張卡都寫入 --x/--y，且第一張的光圈圓心在卡片內
 *   S3 🔴 ::before 的計算後背景真的是跟著游標的 radial-gradient（不是 -999px 預設值）
 *   S4 游標離開區塊 ⇒ 座標清掉（光不會卡在最後的位置）
 *
 * 🔴 跟 test-theme.mjs 同一條規矩：現場 build，不拿磁碟上的舊 dist 充當本次產出。
 * ⚠️ 找不到 Chrome ⇒ FAIL，不是跳過 —— 這支除了行為層什麼都沒有，跳過＝沒測。
 *
 * 跑法：node scripts/test-home-effects.mjs
 */
import { existsSync } from "node:fs";
import { spawn, execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0;
const ck = (name, ok, hint = "") => {
  if (ok) { pass++; console.log(`  ✅ ${name}`); }
  else { fail++; console.log(`  🔴 FAIL ${name}${hint ? "  " + hint : ""}`); }
};
const done = () => {
  console.log(`\n${pass}/${pass + fail} 通過`);
  process.exit(fail ? 1 : 0);
};

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
if (!existsSync(CHROME)) {
  ck("找得到 Chrome（這支只有行為層，沒有 Chrome＝沒測）", false);
  done();
}

try {
  execFileSync("npx", ["vitepress", "build", "docs"],
               { cwd: ROOT, stdio: "ignore", timeout: 300000 });
  ck("現場 build 成功（量的是本次產出）", true);
} catch (e) {
  ck("現場 build", false, (e.message || "").slice(0, 100));
  done();
}

const PORT = 4600 + (process.pid % 300);
const CPORT = PORT + 1000;
const preview = spawn("npx", ["vitepress", "preview", "docs", "--port", String(PORT)],
                      { cwd: ROOT, stdio: "ignore", detached: true });
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-sandbox",
  `--remote-debugging-port=${CPORT}`, `--user-data-dir=/tmp/cdp-effects-${process.pid}`,
  "--no-first-run", "--disable-extensions", "--disable-sync", "--hide-scrollbars",
  "--mute-audio", "--window-size=1440,900", "about:blank"], { stdio: "ignore", detached: true });
// 🔴 任何離開路徑都要收掉 preview 與 Chrome（scripts/LESSONS.md：無 exit handler ⇒ 永生瀏覽器）
const cleanup = () => {
  try { process.kill(-preview.pid); } catch {}
  try { process.kill(-chrome.pid); } catch {}
};
process.on("exit", cleanup);
process.on("SIGINT", () => process.exit(130));
process.on("SIGTERM", () => process.exit(143));

try {
  await sleep(6000);
  await run(`http://127.0.0.1:${PORT}/vlog/`);
} catch (e) {
  ck("瀏覽器操作沒有中途出錯", false, String(e.message || e).slice(0, 160));
}
cleanup();
done();

// ────────────────────────────────────────────────────────────
async function run(url) {
  const ver = await (await fetch(`http://127.0.0.1:${CPORT}/json/version`)).json();
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  let id = 0; const waiting = new Map();
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
  });
  await new Promise((r) => ws.addEventListener("open", r));
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
    const i = ++id;
    waiting.set(i, (m) => (m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result)));
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
    setTimeout(() => rej(new Error("timeout " + method)), 45000);
  });
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  const S = (m, p) => send(m, p, sessionId);
  const EVAL = (e) => S("Runtime.evaluate", { expression: e, returnByValue: true })
                        .then((r) => r.result.value);
  const mouse = (x, y) => S("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });

  await S("Page.enable"); await S("Runtime.enable");
  await S("Emulation.setDeviceMetricsOverride",
          { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await S("Page.navigate", { url });
  await sleep(4500); // 進場動畫（粒子飛來聚合）要跑完

  // ── 粒子標題 ─────────────────────────────────────────
  console.log("【粒子標題】");
  const cvBox = await EVAL(`(() => {
    const c = document.querySelector('.particle-title canvas');
    if (!c) return null;
    const r = c.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, pw: c.width, ph: c.height };
  })()`);
  ck(`P1 畫布存在且有尺寸（${cvBox ? `${Math.round(cvBox.w)}×${Math.round(cvBox.h)}` : "無"}）`,
     !!cvBox && cvBox.w > 100 && cvBox.h > 30);

  // 數不透明像素 ＋ 取一份指紋（每 97 個像素取 alpha）來比前後差異
  const SNAP = `(() => {
    const c = document.querySelector('.particle-title canvas');
    if (!c || !c.width || !c.height) return null;
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let ink = 0; const fp = [];
    for (let i = 3; i < d.length; i += 4) {
      if (d[i] > 40) ink++;
      if (((i - 3) >> 2) % 97 === 0) fp.push(d[i] > 40 ? 1 : 0);
    }
    return { ink, fp };
  })()`;
  const fpDiff = (a, b) => {
    let n = 0;
    for (let i = 0; i < Math.min(a.fp.length, b.fp.length); i++) if (a.fp[i] !== b.fp[i]) n++;
    return n;
  };
  // ⚠️ 最多等 40 輪（約 10 秒）：2026-11-30 實測 6 次要 1～18 輪才停（只給 12 輪時 3 次有 1 次誤報）。
  // 🔴 先量「沒碰它」時畫面自己會變多少（2026-11-30 植入「拔掉 pointermove」時
  //    P3 照樣綠 —— 進場動畫還沒完全停，前後兩張本來就不一樣）。
  //    ⇒ 等到靜止，再拿「靜止時的變動」當基準，游標造成的變動必須明顯大於它。
  let before = null, idle = 0;
  if (cvBox) {
    for (let t = 0; t < 40; t++) {
      const a = await EVAL(SNAP);
      await sleep(250);
      const b = await EVAL(SNAP);
      before = b; idle = a && b ? fpDiff(a, b) : 0;
      if (idle <= 2) break;
      if (process.env.EFFECTS_DEBUG) console.log(`    （第 ${t + 1} 輪 靜止量測 ${idle}）`);
    }
  }
  ck(`P2 畫布上真的有點（不透明像素 ${before ? before.ink : 0}）`,
     !!before && before.ink > 2000,
     "🔴 畫布空白 ⇒ 取樣／繪製壞了，但 build 與頁面都會是正常的");
  ck(`P2b 進場動畫會停下來（靜止時 250ms 內變動 ${idle} 個取樣點）`, idle <= 2,
     "🔴 一直在動 ⇒ 阻尼／回位壞了，或 rAF 停不下來");

  if (cvBox && before) {
    // 游標從左到右掃過畫布中線，最後停在中央
    const cy = cvBox.y + cvBox.h / 2;
    for (let k = 1; k <= 10; k++) {
      await mouse(cvBox.x + (cvBox.w * k) / 11, cy);
      await sleep(40);
    }
    await mouse(cvBox.x + cvBox.w / 2, cy);
    await sleep(250);
    const after = await EVAL(SNAP);
    const diff = fpDiff(before, after);
    ck(`P3 游標靠近時粒子被推開（取樣點變動 ${diff} 個，靜止基準 ${idle}）`,
       diff >= 15 && diff > idle * 5,
       "🔴 畫面沒反應 ⇒ pointer 監聽或物理迴圈沒在跑");
    await mouse(5, 5); // 移走，讓後面的測試不受影響
  }

  const h1 = await EVAL(`(() => {
    const n = document.querySelector('.VPHero .name');
    if (!n) return null;
    const cs = getComputedStyle(n);
    return { txt: (n.textContent || '').trim(), display: cs.display };
  })()`);
  ck(`P4 h1 仍在 DOM 且有字（「${h1 ? h1.txt.slice(0, 20) : ""}」）、不是 display:none`,
     !!h1 && h1.txt.length > 0 && h1.display !== "none");

  // ── 卡片聚光 ─────────────────────────────────────────
  console.log("\n【卡片聚光】");
  const hasSpot = await EVAL(`!!document.querySelector('.VPFeatures.has-spotlight')`);
  ck("S1 JS 有接上（.VPFeatures.has-spotlight）", hasSpot,
     "🔴 沒接上時卡片會退回原本樣子 —— 看起來正常，其實特效沒了");

  await EVAL(`document.querySelector('.VPFeatures')?.scrollIntoView({block:'center'})`);
  await sleep(400);
  const card = await EVAL(`(() => {
    const cs = [...document.querySelectorAll('.VPFeatures .VPFeature')];
    if (!cs.length) return null;
    const r = cs[0].getBoundingClientRect();
    return { n: cs.length, x: r.left, y: r.top, w: r.width, h: r.height };
  })()`);
  ck(`找得到卡片（${card ? card.n : 0} 張）`, !!card && card.n > 0);

  if (card) {
    const tx = card.x + card.w * 0.3, ty = card.y + card.h * 0.4;
    await mouse(tx - 20, ty - 10);
    await sleep(80);
    await mouse(tx, ty);
    await sleep(250);
    const st = await EVAL(`(() => {
      const cs = [...document.querySelectorAll('.VPFeatures .VPFeature')];
      const set = cs.filter(c => c.style.getPropertyValue('--x')).length;
      const c0 = cs[0];
      return {
        set, n: cs.length,
        x: parseFloat(c0.style.getPropertyValue('--x')),
        y: parseFloat(c0.style.getPropertyValue('--y')),
        bg: getComputedStyle(c0, '::before').backgroundImage,
      };
    })()`);
    const ex = card.w * 0.3, ey = card.h * 0.4;
    ck(`S2 每張卡都寫入座標（${st.set}/${st.n}），第一張圓心≈游標（${Math.round(st.x)},${Math.round(st.y)}；預期≈${Math.round(ex)},${Math.round(ey)}）`,
       st.set === st.n && Math.abs(st.x - ex) < 6 && Math.abs(st.y - ey) < 6);
    ck("S3 ::before 是跟著游標的 radial-gradient（不是 -999px 預設值）",
       /radial-gradient/.test(st.bg) && !/-999px/.test(st.bg),
       `實際：${String(st.bg).slice(0, 90)}`);

    await mouse(5, 5);
    await sleep(250);
    // pointerleave 只在游標離開 .VPFeatures 時觸發；(5,5) 在導覽列上，確定在區塊外
    const left = await EVAL(`[...document.querySelectorAll('.VPFeatures .VPFeature')]
      .filter(c => c.style.getPropertyValue('--x')).length`);
    ck(`S4 游標離開後座標清掉（還留著 ${left} 張）`, left === 0);
  }

  // ── 顆粒漸層背景（2026-11-30）───────────────────────────
  console.log("\n【首頁整頁顆粒漸層背景】");
  const GR = `(() => {
    const h = document.querySelector('.VPHome');
    if (!h) return null;
    const hs = getComputedStyle(h), b = getComputedStyle(h, '::before'), a = getComputedStyle(h, '::after');
    return { iso: hs.isolation,
      bAnim: b.animationName, bPlay: b.animationPlayState, bPos: b.backgroundPosition, bZ: b.zIndex,
      bImg: b.backgroundImage, aAnim: a.animationName, aBlend: a.mixBlendMode, aOp: +a.opacity,
      aZ: a.zIndex, aImg: a.backgroundImage, aPos: a.backgroundPosition,
      bFix: b.position, aFix: a.position, bW: parseFloat(b.width), bH: parseFloat(b.height),
      vw: innerWidth, vh: innerHeight,
      foot: getComputedStyle(document.querySelector('.VPFooter') || document.body).backgroundColor };
  })()`;
  const g1 = await EVAL(GR);
  ck("G0 找得到 .VPHome", !!g1);
  if (g1) {
    const blobs = (g1.bImg.match(/radial-gradient/g) || []).length;
    ck(`G1 光暈層是三團 radial-gradient（${blobs} 團）且在跑 grain-drift`,
       blobs === 3 && g1.bAnim === "grain-drift" && g1.bPlay === "running");
    await sleep(1500);
    const g2 = await EVAL(GR);
    ck("G2 🔴 光暈真的在移動（1.5 秒前後 background-position 不同）", g2.bPos !== g1.bPos,
       `前 ${g1.bPos}｜後 ${g2.bPos}`);
    ck(`G3 顆粒層：feTurbulence 雜訊＋overlay＋低透明度（${g1.aOp}）＋grain-jitter`,
       /feTurbulence/.test(decodeURIComponent(g1.aImg)) && g1.aBlend === "overlay" &&
       g1.aOp > 0 && g1.aOp <= 0.35 && g1.aAnim === "grain-jitter");
    // 顆粒每秒跳 8 次：連取幾次位置，至少要變過
    const seen = new Set();
    for (let k = 0; k < 6; k++) { seen.add((await EVAL(GR)).aPos); await sleep(170); }
    ck(`G4 🔴 顆粒真的在跳（1 秒內看到 ${seen.size} 個不同位置）`, seen.size >= 3);
    ck(`G5 🔴 兩層都在前景後面（z-index ${g1.bZ}／${g1.aZ}，VPHome isolation=${g1.iso}）`,
       g1.bZ === "-1" && g1.aZ === "-1" && g1.iso === "isolate",
       "🔴 疊到前景上面的話，標題與按鈕會被蓋上一層雜訊");
    ck(`G6 🔴 是整頁背景不是一小塊：兩層 fixed 且鋪滿視窗（${g1.bFix}/${g1.aFix}，${Math.round(g1.bW)}×${Math.round(g1.bH)} vs 視窗 ${g1.vw}×${g1.vh}）`,
       g1.bFix === "fixed" && g1.aFix === "fixed" && Math.abs(g1.bW - g1.vw) < 2 && Math.abs(g1.bH - g1.vh) < 2,
       "🔴 2026-11-30 第一版只做在 .VPHero，Lonck：「為甚麼不是整個背景而只是再一個小區塊?」");
    ck(`G6b 首頁頁尾透明（${g1.foot}），背景一路到底`, /rgba\(0, 0, 0, 0\)|transparent/.test(g1.foot));

    await S("Emulation.setEmulatedMedia",
            { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await sleep(300);
    const g3 = await EVAL(GR);
    ck(`G7 減少動態時兩層都停（${g3.bAnim}／${g3.aAnim}）`, g3.bAnim === "none" && g3.aAnim === "none");
    await S("Emulation.setEmulatedMedia", { features: [] });
  }

  ws.close();
}
