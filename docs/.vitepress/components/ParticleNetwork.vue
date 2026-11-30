<script setup>
/**
 * ParticleNetwork.vue —— 全站背景的粒子連線（Particle Network，2026-11-30）
 *
 * 數十顆小粒子緩慢漂浮、碰邊反彈；兩顆距離夠近就連線（越近越清楚、越遠越淡）；
 * 游標移入時附近粒子被輕輕吸過去，並跟游標連線 —— 像星座網路。
 * 取代同日稍早的「顆粒漸層」（純 CSS 版，Lonck 改要這個）。
 *
 * 🔴 零新依賴：Canvas 2D ＋ requestAnimationFrame。
 *
 * ── 幾個刻意的決定（改之前先看完）────────────────────────────
 *
 * ① 範圍是「每一頁的整個背景」：canvas `position: fixed; inset: 0`，捲動時背景不動。
 *    掛在 `layout-top` slot（同日先只做首頁，Lonck 隨後說「讓所有背景都套用」）。
 *    ⚠️ layout-top 在 .Layout 裡、不隨 SPA 換頁卸載 ⇒ 換頁時粒子接著漂，不會重來。
 *    🔴 z-index: -1 ＋ .Layout 的 `isolation: isolate`（theme/style.css）
 *       ⇒ 永遠畫在標題、按鈕、卡片下面，前景字不會被線蓋到。
 *    ⚠️ canvas 是 `pointer-events: none`（不然它會吃掉整頁的點擊）
 *       ⇒ 游標位置改聽 window 的 pointermove。
 *
 * ② 顏色一律從主題讀，**不指定任何新顏色**（CLAUDE.md §6）：
 *    粒子＝hero 名稱漸層（`--vp-home-hero-name-background` 的兩個色，依 x 內插，
 *          跟粒子標題同一組）；連線＝`--vp-c-brand-1`（canvas 的 CSS color 設成它，
 *          讓瀏覽器解析 var() 後讀回來）。深淺模式切換時 MutationObserver 重讀。
 *
 * ③ 畫布尺寸依 devicePixelRatio（上限 2，再高只是燒 GPU）：
 *    canvas.width ＝ CSS 寬 × dpr，再 setTransform(dpr…) ⇒ 之後一律用 CSS px 計算。
 *
 * ④ 粒子數依面積：約每 16000 px² 一顆，夾在 28～90（「數十顆」）。
 *    連線距離桌機 140px／手機 110px。兩兩比距離是 O(n²)，90 顆＝每幀約 4000 對，很輕。
 *
 * ⑤ 所有 canvas／window 操作都在 onMounted 之後（VitePress build 是 SSR）。
 *    🔴 onBeforeUnmount 一定要收乾淨：SPA 換頁時元件卸載，rAF 不會自己停。
 *
 * ⑥ 頁面不可見（document.hidden）就停 rAF。
 * ⑦ `prefers-reduced-motion: reduce` ⇒ 只畫一張靜態網路，不動、不吸游標。
 * ⑧ 游標只收滑鼠／觸控筆；手機手指一碰就是點擊或捲動，硬做吸附只會讓粒子卡在最後點的位置。
 */
import { onBeforeUnmount, onMounted, ref } from "vue";

const cv = ref(null);

/* ── 可調參數（單位都是 CSS px）────────────────────────────── */
const AREA_PER = 16000; // 每顆粒子分到的面積
const MIN_N = 28;
const MAX_N = 90;
const SPEED = 0.25; // 漂浮速度上限（px／幀）
const LINK_DESK = 140; // 連線距離
const LINK_MOBILE = 110;
const LINE_ALPHA = 0.32; // 最近時的線透明度（再高會跟前景搶）
const DOT_ALPHA = 0.75;
const MOUSE_R = 180; // 游標吸引半徑
const PULL = 0.012; // 吸引力（輕輕吸）
const MOUSE_ALPHA = 0.45; // 粒子—游標連線最清楚時的透明度
const DAMP = 0.96; // 被吸過去之後慢慢回到漂浮速度

let ctx = null;
let W = 0;
let H = 0;
let dpr = 1;
let link = LINK_DESK;
let parts = [];
let raf = 0;
let still = false;
let alive = false;
let c0 = [189, 52, 254];
let c1 = [65, 209, 255];
let line = [100, 108, 255];
const ptr = { x: 0, y: 0, on: false };
let mo = null;

const reduced = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── 顏色 ──────────────────────────────────────────────────── */
function toRGB(str) {
  const s = (str || "").trim();
  const hex = s.match(/^#([0-9a-f]{3,8})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3 || h.length === 4)
      h = h.slice(0, 3).split("").map((c) => c + c).join("");
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  const n = s.match(/-?[\d.]+/g);
  return n && n.length >= 3 ? [+n[0], +n[1], +n[2]] : null;
}
function readColors() {
  line = toRGB(getComputedStyle(cv.value).color) || line;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(
    "--vp-home-hero-name-background"
  );
  const found = raw.match(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi) || [];
  // 讀不到才用備援值（＝style.css 現在那兩個色），不是另外指定新顏色
  if (found.length >= 2) {
    c0 = toRGB(found[0]) || c0;
    c1 = toRGB(found[found.length - 1]) || c1;
  }
}
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const dotColor = (x) => {
  const t = Math.min(1, Math.max(0, x / (W || 1)));
  return [0, 1, 2].map((i) => Math.round(c0[i] + (c1[i] - c0[i]) * t));
};

/* ── 尺寸與粒子 ───────────────────────────────────────────── */
function resize() {
  const c = cv.value;
  if (!c) return;
  W = window.innerWidth;
  H = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  // 🔴 改 canvas 尺寸會重置 context 狀態 ⇒ setTransform 一定要在改尺寸之後
  c.width = Math.round(W * dpr);
  c.height = Math.round(H * dpr);
  c.style.width = W + "px";
  c.style.height = H + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  link = W < 768 ? LINK_MOBILE : LINK_DESK;

  const n = Math.max(MIN_N, Math.min(MAX_N, Math.round((W * H) / AREA_PER)));
  // 縮放時保留舊粒子（拉回畫面內），只補或砍數量 ⇒ 不會整片重新洗牌
  for (const p of parts) {
    p.x = Math.min(p.x, W);
    p.y = Math.min(p.y, H);
  }
  while (parts.length < n) parts.push(spawn());
  parts.length = n;
  if (still) draw();
}
function spawn() {
  const a = Math.random() * Math.PI * 2;
  const v = SPEED * (0.3 + Math.random() * 0.7);
  return {
    x: Math.random() * W,
    y: Math.random() * H,
    vx: Math.cos(a) * v,
    vy: Math.sin(a) * v,
    bx: Math.cos(a) * v, // 漂浮的基本速度（被吸過去後會慢慢回到它）
    by: Math.sin(a) * v,
    r: 1.2 + Math.random() * 1.3,
  };
}

/* ── 每幀 ─────────────────────────────────────────────────── */
function step() {
  for (const p of parts) {
    if (ptr.on) {
      const dx = ptr.x - p.x;
      const dy = ptr.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < MOUSE_R && d > 1) {
        const f = (1 - d / MOUSE_R) * PULL;
        p.vx += dx * f * 0.1;
        p.vy += dy * f * 0.1;
      }
    }
    // 慢慢回到原本的漂浮速度（不然被吸過一次就永遠很快）
    p.vx = p.bx + (p.vx - p.bx) * DAMP;
    p.vy = p.by + (p.vy - p.by) * DAMP;
    p.x += p.vx;
    p.y += p.vy;
    // 碰邊反彈（基本速度一起反向，不然 DAMP 會把它拉回去撞牆）
    if (p.x < 0 || p.x > W) {
      p.vx = -p.vx;
      p.bx = -p.bx;
      p.x = Math.max(0, Math.min(W, p.x));
    }
    if (p.y < 0 || p.y > H) {
      p.vy = -p.vy;
      p.by = -p.by;
      p.y = Math.max(0, Math.min(H, p.y));
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  const n = parts.length;
  ctx.lineWidth = 1;
  // 粒子兩兩連線：越近越清楚
  for (let i = 0; i < n; i++) {
    const a = parts[i];
    for (let j = i + 1; j < n; j++) {
      const b = parts[j];
      const dx = a.x - b.x;
      if (dx > link || dx < -link) continue;
      const dy = a.y - b.y;
      if (dy > link || dy < -link) continue;
      const d = Math.hypot(dx, dy);
      if (d >= link) continue;
      ctx.strokeStyle = rgba(line, (1 - d / link) * LINE_ALPHA);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }
  // 粒子—游標連線
  if (ptr.on) {
    for (const p of parts) {
      const d = Math.hypot(ptr.x - p.x, ptr.y - p.y);
      if (d >= MOUSE_R) continue;
      ctx.strokeStyle = rgba(line, (1 - d / MOUSE_R) * MOUSE_ALPHA);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(ptr.x, ptr.y);
      ctx.stroke();
    }
  }
  for (const p of parts) {
    ctx.fillStyle = rgba(dotColor(p.x), DOT_ALPHA);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function frame() {
  raf = 0;
  if (!alive || still || document.hidden) return;
  step();
  draw();
  raf = requestAnimationFrame(frame);
}
function play() {
  if (!raf && alive && !still && !document.hidden) raf = requestAnimationFrame(frame);
}

/* ── 事件 ─────────────────────────────────────────────────── */
function onMove(e) {
  if (e.pointerType === "touch") return;
  ptr.x = e.clientX;
  ptr.y = e.clientY;
  ptr.on = true;
}
function onOut(e) {
  // relatedTarget 為 null ＝ 游標離開了整個視窗
  if (!e.relatedTarget) ptr.on = false;
}
function onVis() {
  if (document.hidden) {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  } else play();
}
let tResize = 0;
function onResize() {
  clearTimeout(tResize);
  tResize = setTimeout(resize, 120);
}

onMounted(() => {
  const c = cv.value;
  if (!c) return;
  ctx = c.getContext("2d");
  if (!ctx) return;
  alive = true;
  still = reduced();
  readColors();
  resize();
  mo = new MutationObserver(() => {
    readColors();
    if (still) draw();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("resize", onResize, { passive: true });
  if (still) {
    draw(); // reduced-motion：畫一張靜態網路就結束
    return;
  }
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerout", onOut, { passive: true });
  document.addEventListener("visibilitychange", onVis);
  play();
});

onBeforeUnmount(() => {
  alive = false;
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  clearTimeout(tResize);
  mo?.disconnect();
  mo = null;
  window.removeEventListener("resize", onResize);
  window.removeEventListener("pointermove", onMove);
  document.removeEventListener("pointerout", onOut);
  document.removeEventListener("visibilitychange", onVis);
  parts = [];
  ptr.on = false;
});
</script>

<template>
  <canvas ref="cv" class="particle-network" aria-hidden="true"></canvas>
</template>

<style scoped>
.particle-network {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  /* 連線顏色：讓瀏覽器解析主題變數後由 JS 讀回來（不寫死） */
  color: var(--vp-c-brand-1);
}
</style>
