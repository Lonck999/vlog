#!/usr/bin/env node
/**
 * 把 repo 裡「舊筆記」的目錄清單改成卡片（vlog 階段 D 第二步，Lonck 2026-12-02 定）。
 *
 * 範圍：docs/pages/studyNotes/contents/ 底下所有手寫的 .md（不含 sync-posts 產生的 posts/ 與 generated 頁）。
 * 做法：找出「每一項都連到某篇筆記（非 index.md）」的連續清單，換成卡片區塊：
 *
 *   <!-- note-cards BEGIN（scripts/note-cards.mjs 產生，不要手改區塊內） -->
 *   <div class="post-cards"> <PostCard …/> … </div>
 *   <!-- note-cards END -->
 *
 * 清單裡沒有連結的項目（例：「06-v-memo（還沒寫）」）放到區塊後面一行「還沒寫：…」，不會消失。
 * 只要清單裡有任何一項連到目錄頁（index.md）或站外，整個清單不動 —— 那是導覽，不是文章列表。
 *
 * 卡片內容：
 *   - 標題：原本清單的連結文字（手寫的，不改）
 *   - 摘要：該篇正文第一段（card-lib 的 autoSummary，與新文章同一套）
 *   - 日期：git 第一次加入該檔的日期（Lonck 2026-12-02 選 A；已知 30 篇是 2024-12-30 整批搬入日）
 *   - 封面：該篇 frontmatter 的 cover，沒有就用該區預設圖
 *
 * 重跑是冪等的：已經是卡片區塊的，從區塊裡的 href／title 讀回來重算摘要、日期、封面。
 *
 * 用法：node scripts/note-cards.mjs [--dry-run] [--check]
 *   --check：不寫檔，有任何頁面會變動就 exit 1（每日回歸用：筆記改了第一段卻沒重跑 ⇒ 紅）
 */
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { DEFAULT_COVER, autoSummary, cardsBlock, unattr } from './card-lib.mjs'

const REPO = resolve(fileURLToPath(new URL('../', import.meta.url)))
const DOCS = process.env.VLOG_DOCS_DIR || join(REPO, 'docs')
const CONTENTS = join(DOCS, 'pages', 'studyNotes', 'contents')
const DRY = process.argv.includes('--dry-run')
const CHECK = process.argv.includes('--check')
const PREFIX = '/pages/studyNotes/contents/'
const BEGIN = '<!-- note-cards BEGIN（scripts/note-cards.mjs 產生，不要手改區塊內） -->'
const END = '<!-- note-cards END -->'

function fail(msg) { console.error(`✖ ${msg}`); process.exit(1) }
if (!existsSync(CONTENTS)) fail(`找不到 ${CONTENTS}`)

async function walk(dir) {
  const out = []
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) { if (e.name !== 'posts') out.push(...await walk(p)) }
    else if (e.name.endsWith('.md')) out.push(p)
  }
  return out
}

const fileOf = href => join(DOCS, decodeURI(href).replace(/^\//, ''))
const areaOf = href => href.slice(PREFIX.length).split('/')[0]
const isLeafNote = href => href.startsWith(PREFIX) && href.endsWith('.md') && !href.endsWith('/index.md')

const dateCache = new Map()
function gitAddedDate(abs) {
  if (dateCache.has(abs)) return dateCache.get(abs)
  let d = ''
  try {
    const out = execFileSync('git', ['log', '--follow', '--diff-filter=A', '--format=%cs', '--', relative(REPO, abs)],
      { cwd: REPO, encoding: 'utf8' }).trim().split('\n')
    d = out[out.length - 1] || ''
  } catch { d = '' }
  dateCache.set(abs, d)
  return d
}

async function cardFor(href, title) {
  const abs = fileOf(href)
  if (!existsSync(abs)) fail(`卡片連到的檔案不存在：${href}`)
  const raw = await readFile(abs, 'utf8')
  const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  const body = fm ? raw.slice(fm[0].length) : raw
  const cover = fm?.[1].match(/^cover:\s*["']?([^"'\n]+)["']?\s*$/m)?.[1]?.trim()
  const area = areaOf(href)
  if (!cover && !DEFAULT_COVER[area]) fail(`${href}：區「${area}」沒有預設封面（card-lib DEFAULT_COVER）`)
  return { href, title, summary: autoSummary(body), date: gitAddedDate(abs), cover: cover || DEFAULT_COVER[area] }
}

const LINK_ITEM = /^\s*[-*]\s+\[([^\]]+)\]\(([^)\s]+)\)\s*$/
const ANY_ITEM = /^\s*[-*]\s+/

async function transform(text) {
  const lines = text.split('\n')
  const out = []
  let i = 0, blocks = 0
  while (i < lines.length) {
    // ① 既有卡片區塊：讀回 href／title 重算
    if (lines[i].trim() === BEGIN) {
      const j = lines.indexOf(END, i)
      if (j < 0) fail('note-cards BEGIN 沒有對應的 END')
      const items = [...lines.slice(i, j).join('\n').matchAll(/<PostCard href="([^"]*)" title="([^"]*)"/g)]
        .map(m => [unattr(m[1]), unattr(m[2])])
      const cards = []
      for (const [href, title] of items) cards.push(await cardFor(href, title))
      out.push(BEGIN, cardsBlock(cards), END)
      blocks++; i = j + 1; continue
    }
    // ② 連續清單
    if (ANY_ITEM.test(lines[i])) {
      let j = i
      while (j < lines.length && ANY_ITEM.test(lines[j])) j++
      const list = lines.slice(i, j)
      const links = list.map(l => l.match(LINK_ITEM)).filter(Boolean)
      const allLeaf = links.length > 0 && links.every(m => isLeafNote(m[2]))
      const nested = list.some(l => /^\s{2,}[-*]/.test(l))
      if (allLeaf && !nested) {
        const cards = []
        for (const m of links) cards.push(await cardFor(m[2], m[1]))
        out.push(BEGIN, cardsBlock(cards), END)
        const rest = list.filter(l => !LINK_ITEM.test(l)).map(l => l.replace(ANY_ITEM, '').replace(/（還沒寫）$/, '').trim())
        if (rest.length) out.push('', `還沒寫：${rest.join('、')}`)
        blocks++
      } else out.push(...list)
      i = j; continue
    }
    out.push(lines[i]); i++
  }
  return { text: out.join('\n'), blocks }
}

const pages = (await walk(CONTENTS)).filter(p => !p.split(sep).includes('posts'))
let changed = 0, totalBlocks = 0
for (const p of pages) {
  const raw = await readFile(p, 'utf8')
  if (/^---[\s\S]*?generated: true[\s\S]*?---/.test(raw)) continue   // sync-posts 產生的頁面不碰
  const { text, blocks } = await transform(raw)
  totalBlocks += blocks
  if (text !== raw) {
    changed++
    console.log(`  ${CHECK || DRY ? '會改' : '改'}：${relative(DOCS, p)}（卡片區塊 ${blocks}）`)
    if (!DRY && !CHECK) await writeFile(p, text, 'utf8')
  }
}
console.log(`掃 ${pages.length} 頁，卡片區塊共 ${totalBlocks} 個，${changed} 頁${CHECK || DRY ? '會' : '已'}變動`)
if (CHECK && changed) { console.error('✖ 卡片跟筆記內容不同步 —— 跑 node scripts/note-cards.mjs'); process.exit(1) }
