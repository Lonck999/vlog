#!/usr/bin/env node
/**
 * test-home-effects.mjs —— 首頁兩個特效每天要真的「動得起來」（2026-11-30）
 *
 * 🔴 這支在防什麼
 *
 * 首頁兩個特效：
 *   ① 粒子標題（components/ParticleTitle.vue，`5dd1ca4`）
 *   ② 卡片邊框聚光（components/FeatureSpotlight.vue ＋ theme/style.css，`b9e5526`）
 *   ③ 全站背景粒子連線（components/ParticleNetwork.vue，2026-11-30，N 組；取代同日的顆粒漸層）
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

  // ── 整頁背景粒子連線（2026-11-30，取代同日的顆粒漸層）──────
  console.log("\n【全站背景：粒子連線】");
  await EVAL("window.scrollTo(0, 0)");
  await mouse(5, 5);
  await sleep(600);
  const NET = `(() => {
    const c = document.querySelector('.particle-network');
    if (!c) return null;
    const cs = getComputedStyle(c), r = c.getBoundingClientRect();
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let ink = 0; const fp = [];
    for (let i = 3; i < d.length; i += 4) { if (d[i] > 20) ink++; if (((i - 3) >> 2) % 211 === 0) fp.push(d[i] > 20 ? 1 : 0); }
    return { ink, fp, pos: cs.position, z: cs.zIndex, pe: cs.pointerEvents, w: c.width, h: c.height,
      cw: r.width, ch: r.height, vw: innerWidth, vh: innerHeight, dpr: devicePixelRatio,
      iso: getComputedStyle(document.querySelector('.Layout')).isolation,
      foot: getComputedStyle(document.querySelector('.VPFooter') || document.body).backgroundColor };
  })()`;
  // 游標附近一圈（半徑 R）的不透明像素數 —— 游標連線會在這裡匯聚
  const HUB = (x, y, R) => `(() => {
    const c = document.querySelector('.particle-network'); if (!c) return -1;
    const k = c.width / innerWidth, d = c.getContext('2d').getImageData(
      Math.round((${x} - ${R}) * k), Math.round((${y} - ${R}) * k), Math.round(${R} * 2 * k), Math.round(${R} * 2 * k)).data;
    let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n;
  })()`;
  const n1 = await EVAL(NET);
  ck("N0 找得到背景畫布（canvas.particle-network）", !!n1);
  if (n1) {
    ck(`N1 🔴 是整頁背景：fixed 鋪滿視窗（${n1.pos}，${Math.round(n1.cw)}×${Math.round(n1.ch)} vs ${n1.vw}×${n1.vh}）`,
       n1.pos === "fixed" && Math.abs(n1.cw - n1.vw) < 2 && Math.abs(n1.ch - n1.vh) < 2,
       "🔴 2026-11-30 背景第一版只做在主視覺那塊，Lonck：「為甚麼不是整個背景而只是再一個小區塊?」");
    const ed = Math.min(n1.dpr, 2);
    ck(`N2 畫布像素依 devicePixelRatio（${n1.w}×${n1.h}＝${n1.vw}×${n1.vh}×${ed}）`,
       n1.w === Math.round(n1.vw * ed) && n1.h === Math.round(n1.vh * ed));
    ck(`N3 🔴 在前景後面且不吃點擊（z-index ${n1.z}、pointer-events ${n1.pe}、Layout isolation ${n1.iso}）`,
       n1.z === "-1" && n1.pe === "none" && n1.iso === "isolate",
       "🔴 少了 isolation 畫布會掉到頁面底色後面整個看不見；少了 pointer-events:none 整頁點不到");
    ck(`N4 🔴 畫布上真的有粒子和線（不透明像素 ${n1.ink}）`, n1.ink > 300);
    await sleep(800);
    const n2 = await EVAL(NET);
    let mv = 0; for (let i = 0; i < Math.min(n1.fp.length, n2.fp.length); i++) if (n1.fp[i] !== n2.fp[i]) mv++;
    ck(`N5 🔴 粒子在漂浮（0.8 秒前後取樣點變動 ${mv} 個）`, mv >= 3);
    ck(`N6 頁尾透明（${n1.foot}），背景一路到底`, /rgba\(0, 0, 0, 0\)|transparent/.test(n1.foot));

    // 游標：找一個前景沒有東西擋的位置（features 下方空白處）
    // 🔴 不比「移入前 vs 移入後」—— 粒子是隨機的，剛好有一顆漂到那裡時移入前就很多，
    //    植入「拔掉游標」也曾因此 289→247 亂跳（2026-11-30）。改比「游標還在」vs
    //    「游標剛移走的下一刻」：粒子位置幾乎沒變，差的就只有連到游標的那些線。
    const hx = Math.round(n1.vw * 0.5), hy = Math.round(n1.vh - 40), R = 30;
    await mouse(hx - 30, hy); await sleep(60); await mouse(hx, hy);
    await sleep(1500);
    const on = await EVAL(HUB(hx, hy, R));
    await mouse(5, 5);
    await sleep(60);
    const off = await EVAL(HUB(hx, hy, R));
    ck(`N7 🔴 游標附近粒子連到游標（游標周圍 ${R}px：游標在 ${on}、剛移走 ${off}）`, on - off >= 20,
       "🔴 沒有匯聚 ⇒ pointermove 沒接上或游標連線沒畫");
    await mouse(5, 5);
  }

  // DPR：用 2 倍像素密度重新載入，畫布像素必須跟著翻倍（上面那項在 dpr=1 下驗不出來）
  await S("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 2, mobile: false });
  await S("Page.reload");
  await sleep(2500);
  const d2 = await EVAL(NET);
  ck(`N2b 2 倍密度螢幕畫布像素翻倍（${d2 ? d2.w + "×" + d2.h : "無"}，應為 ${1440 * 2}×${900 * 2}）`,
     !!d2 && d2.w === 2880 && d2.h === 1800, "🔴 沒乘 devicePixelRatio ⇒ Retina／手機上線條糊掉");
  await S("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  // reduced-motion：要在元件掛載「之前」就生效 ⇒ 開著設定重新載入
  await S("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await S("Page.reload");
  await sleep(3000);
  const r1 = await EVAL(NET);
  await sleep(800);
  const r2 = await EVAL(NET);
  const same = r1 && r2 && r1.fp.join("") === r2.fp.join("");
  ck(`N8 減少動態時畫一張靜態網路（有畫 ${r1 ? r1.ink : 0}、0.8 秒前後${same ? "相同" : "不同"}）`,
     !!r1 && r1.ink > 300 && same);
  await S("Emulation.setEmulatedMedia", { features: [] });

  // 🔴 全站套用（2026-11-30 Lonck「讓所有背景都套用」）：換到別頁背景要還在、只有一張、還在動
  await S("Page.reload");
  await sleep(2500);
  await EVAL(`document.querySelector('a[href*="aboutMe"]')?.click()`);
  await sleep(2000);
  const a1 = await EVAL(`({ url: location.pathname, n: document.querySelectorAll('.particle-network').length })`);
  const p1 = await EVAL(NET);
  await sleep(800);
  const p2 = await EVAL(NET);
  let mv2 = 0; if (p1 && p2) for (let i = 0; i < p1.fp.length; i++) if (p1.fp[i] !== p2.fp[i]) mv2++;
  ck(`N9 🔴 換到別頁（${a1.url}）背景還在、只有一張（${a1.n}）、還在漂（變動 ${mv2}）`,
     a1.n === 1 && !/\/vlog\/$/.test(a1.url) && mv2 >= 3,
     "🔴 0 張＝只有首頁有；2 張以上＝換頁疊了一張新的");
  // 直接打開一篇文章（不是從首頁點進去）也要有
  await S("Page.navigate", { url: url.replace(/\/$/, "") + "/pages/studyNotes/" });
  await sleep(3000);
  const art = await EVAL(NET);
  ck(`N10 直接開「學習文章」頁也有背景（不透明像素 ${art ? art.ink : 0}）`, !!art && art.ink > 300);
  // 回首頁再數一次，避免來回之後疊加
  await EVAL(`document.querySelector('.VPNavBarTitle a, a[href="/vlog/"]')?.click()`);
  await sleep(2000);
  const back = await EVAL(`document.querySelectorAll('.particle-network').length`);
  ck(`N11 來回換頁後仍只有一張背景（${back}）`, back === 1);

  ws.close();
}
