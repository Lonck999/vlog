<script setup>
// 🔴 2026-12-01 vlog 階段 D：學習文章卡片（圖＋標題＋摘要＋日期）。
//    資料全由 scripts/sync-posts.mjs 寫進 markdown 的屬性 —— 元件不讀檔、不猜，
//    所以「卡片上寫什麼」只有一個來源（sync-posts），測試驗那支就好。
//    封面：文章 frontmatter 有 cover 用自己的，沒有用該區預設圖（Lonck 選 A+C）。
//    href 收 .md（跟 markdown 連結一致），這裡轉 .html 並補 base（/vlog/），
//    原生 <a> 不會經過 VitePress 的連結改寫，漏 base 線上會 404。
import { computed } from "vue";
import { withBase } from "vitepress";

const props = defineProps({
  href: { type: String, required: true },
  title: { type: String, required: true },
  date: { type: String, default: "" },
  summary: { type: String, default: "" },
  cover: { type: String, default: "" },
});
const link = computed(() => withBase(props.href.replace(/\.md$/, ".html")));
const img = computed(() => (props.cover.startsWith("/") ? withBase(props.cover) : props.cover));
</script>

<template>
  <a class="post-card" :href="link">
    <div class="post-card-cover"><img :src="img" :alt="title" loading="lazy" /></div>
    <div class="post-card-body">
      <h3 class="post-card-title">{{ title }}</h3>
      <p v-if="summary" class="post-card-summary">{{ summary }}</p>
      <time v-if="date" class="post-card-date" :datetime="date">{{ date }}</time>
    </div>
  </a>
</template>

<style scoped>
.post-card {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  overflow: hidden;
  background: var(--vp-c-bg-soft);
  color: inherit;
  text-decoration: none !important;
  transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s;
}
.post-card:hover {
  transform: translateY(-3px);
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}
.post-card-cover {
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--vp-c-bg-alt);
}
/* 2026-12-01 封面改成整張場景圖（16:9），鋪滿 */
.post-card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}
.post-card:hover .post-card-cover img {
  transform: scale(1.04);
}
.post-card-body {
  padding: 14px 16px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}
.post-card-title {
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  font-size: 16px;
  line-height: 1.4;
  color: var(--vp-c-text-1);
}
.post-card-summary {
  margin: 0 !important;
  font-size: 14px;
  line-height: 1.6;
  color: var(--vp-c-text-2);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.post-card-date {
  margin-top: auto;
  font-size: 12px;
  color: var(--vp-c-text-3);
}
</style>
