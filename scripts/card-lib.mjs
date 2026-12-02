// 學習文章卡片的共用邏輯：sync-posts.mjs（vault 同步的新文章）與 note-cards.mjs（repo 裡的舊筆記）都用這份，
// 🔴 卡片長相、摘要規則、封面對應只能有一份 —— 兩邊各寫一套，改一邊另一邊會靜默分岔。

// 封面：文章有自己的 cover 用自己的，沒有用該區預設圖（Lonck 2026-12-01 選 A+C）。
// 🔴 2026-12-01 改用地瓜球學習場景（像素風）＋筆電貼紙換各區圖示；產生方式 design/character/make_covers.py
export const DEFAULT_COVER = {
  ai: '/img/covers/ai.jpg', python: '/img/covers/python.jpg', javaScript: '/img/covers/javascript.jpg',
  typeScript: '/img/covers/typescript.jpg', vue: '/img/covers/vue.jpg', stock: '/img/covers/stock.jpg',
  SCSS: '/img/covers/scss.jpg', tailwindCSS: '/img/covers/tailwind.jpg',
}

// 摘要：自動抓正文第一段（Lonck 選 A），超過 80 字截斷
export const SUMMARY_MAX = 80
export function autoSummary(body) {
  // 跳過標題、程式碼區塊、清單、表格、引用、圖片、HTML；取第一個「一般文字段落」
  const lines = body.replace(/```[\s\S]*?```/g, '\n\n').split(/\r?\n/)
  let para = []
  for (const line of lines) {
    const t = line.trim()
    if (!t) { if (para.length) break; continue }
    if (/^(#|[-*+] |\d+\. |\||>|!\[|<|---)/.test(t)) { if (para.length) break; continue }
    para.push(t)
  }
  let txt = para.join(' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|==|\*|_|`)/g, '')   // == 是螢光標記語法（舊筆記有用）
    .replace(/\s+/g, ' ').trim()
  if ([...txt].length > SUMMARY_MAX) txt = [...txt].slice(0, SUMMARY_MAX).join('') + '…'
  return txt
}

export const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const unattr = s => String(s).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

export const cardTag = c =>
  `<PostCard href="${attr(c.href)}" title="${attr(c.title)}" date="${attr(c.date ?? '')}" summary="${attr(c.summary ?? '')}" cover="${attr(c.cover)}" />`

// 🔴 整塊不能有空行：markdown-it 的 HTML 區塊遇到空行就結束，後面的 <PostCard> 會被當成段落文字
export const cardsBlock = cards => ['<div class="post-cards">', ...cards.map(cardTag), '</div>'].join('\n')
