#!/usr/bin/env node
/**
 * sync-posts.mjs 的回歸測試（2026-10-20 改版：文章依 category 放進學習文章各區）。
 *
 * 🔴 這支在防什麼
 *    sync-posts 會**刪掉各分類 posts/ 再重建**（vault 取消 publish 時站上那篇也要消失），
 *    同一個動作弄錯的代價是**刪掉手寫的檔案，而且沒有任何輸出**（AGENTS.md §5）。
 *    ⇒ 最重要的是「手寫檔案不可被刪」：一個「什麼都刪」的版本會讓其他組全綠。
 *
 * 🔴 全部在暫存的 docs 副本上跑（VLOG_DOCS_DIR），不碰真的站。
 *    舊版直接寫 repo 的 docs/pages/posts/ 再還原 —— 測到一半被砍就會留下垃圾。
 *
 * 用法：node scripts/test-sync-posts.mjs
 */
import { mkdtemp, writeFile, readFile, readdir, rm, mkdir, cp } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'

const run_ = promisify(execFile)
const REPO = resolve(fileURLToPath(new URL('../', import.meta.url)))
const SCRIPT = join(REPO, 'scripts', 'sync-posts.mjs')

const results = []
function ck(name, ok, detail = '') {
  results.push({ ok, name, detail })
  console.log(`  ${ok ? '✅' : '❌ FAIL'}  ${name}`)
  if (!ok && detail) console.log(`        ${detail}`)
}

const TMP = await mkdtemp(join(tmpdir(), 'syncposts-'))
const SRC = join(TMP, 'vault'); await mkdir(SRC)
const DOCS = join(TMP, 'docs')
await mkdir(join(DOCS, 'pages', 'studyNotes'), { recursive: true })
await cp(join(REPO, 'docs', 'pages', 'studyNotes'), join(DOCS, 'pages', 'studyNotes'), { recursive: true })
const INDEX = join(DOCS, 'pages', 'studyNotes', 'index.md')
const C = join(DOCS, 'pages', 'studyNotes', 'contents')

async function sync(src, ...args) {
  try {
    const { stdout, stderr } = await run_('node', [SCRIPT, ...args], {
      env: { ...process.env, BLOG_SOURCE_DIR: src, VLOG_DOCS_DIR: DOCS } })
    return { code: 0, out: stdout + stderr }
  } catch (e) { return { code: e.code ?? 1, out: (e.stdout ?? '') + (e.stderr ?? '') } }
}
const post = (name, fm, body = '內文段落。\n') => writeFile(join(SRC, name), `---\n${fm}\n---\n\n${body}`, 'utf8')
const ls = async (dir) => existsSync(join(C, dir, 'posts')) ? (await readdir(join(C, dir, 'posts'))).sort() : []
const section = (idx, dir) => idx.match(new RegExp(`<!-- posts:${dir} BEGIN -->([\\s\\S]*?)<!-- posts:${dir} END -->`))?.[1] ?? null

try {
  console.log('\n【①】正常：有 slug／title／date／category')
  await post('好文.md', 'publish: true\ntitle: 測試文章\ndate: 2026-09-22\nslug: hello-world\ncategory: Vue\ntags: [a, b]')
  let r = await sync(SRC, '--dry-run')
  ck('① rc=0', r.code === 0, r.out.slice(-200))
  ck('① 點名了那篇與分類', r.out.includes('hello-world') && r.out.includes('Vue'))
  ck('① 🔴 --dry-run 不可寫檔', (await ls('vue')).length === 0)

  console.log('\n【②】缺 slug／title／date → 必須失敗')
  await post('沒slug.md', 'publish: true\ntitle: 沒有 slug\ndate: 2026-09-22\ncategory: Vue')
  r = await sync(SRC, '--dry-run'); ck('② 缺 slug rc=1', r.code === 1); ck('② 訊息說得出怎麼修', r.out.includes('slug:'))
  await rm(join(SRC, '沒slug.md'))
  await post('沒title.md', 'publish: true\ndate: 2026-09-22\nslug: no-title\ncategory: Vue')
  r = await sync(SRC, '--dry-run'); ck('② 缺 title rc=1', r.code === 1); await rm(join(SRC, '沒title.md'))

  console.log('\n【③】🔴 category 缺／錯 → 必須失敗（不知道放哪比失敗糟）')
  await post('沒分類.md', 'publish: true\ntitle: 沒分類\ndate: 2026-09-22\nslug: no-cat')
  r = await sync(SRC, '--dry-run'); ck('③ 缺 category rc=1', r.code === 1)
  ck('③ 訊息列出可用分類', r.out.includes('TailwindCSS') && r.out.includes('股票'), r.out.slice(0, 120))
  await rm(join(SRC, '沒分類.md'))
  await post('錯分類.md', 'publish: true\ntitle: 錯分類\ndate: 2026-09-22\nslug: bad-cat\ncategory: vue')
  r = await sync(SRC, '--dry-run'); ck('③ 大小寫錯（vue）也擋', r.code === 1); await rm(join(SRC, '錯分類.md'))

  console.log('\n【④】slug 撞名（不同分類也擋）')
  await post('撞名A.md', 'publish: true\ntitle: A\ndate: 2026-09-21\nslug: hello-world\ncategory: AI')
  r = await sync(SRC, '--dry-run'); ck('④ rc=1', r.code === 1); ck('④ 兩個來源都點名', r.out.includes('好文.md') && r.out.includes('撞名A.md'))
  await rm(join(SRC, '撞名A.md'))

  console.log('\n【⑤】來源目錄不存在 → 必須失敗')
  r = await sync(join(TMP, '絕對不存在'), '--dry-run'); ck('⑤ rc=1', r.code === 1); ck('⑤ 明講來源不存在', r.out.includes('來源目錄不存在'))

  console.log('\n【⑥】真的寫檔：依分類放、清單依日期新到舊')
  await post('乙.md', 'publish: true\ntitle: 第二篇\ndate: 2026-09-23\nslug: second-post\ncategory: Vue')
  await post('丙.md', 'publish: true\ntitle: AI 第一篇\ndate: 2026-09-20\nslug: ai-first\ncategory: AI')
  r = await sync(SRC); ck('⑥ rc=0', r.code === 0, r.out.slice(-200))
  ck('⑥ 🔴 Vue 兩篇真的產出在 vue/posts/', JSON.stringify(await ls('vue')) === '["hello-world.md","second-post.md"]', (await ls('vue')).join(','))
  ck('⑥ 🔴 AI 那篇在 ai/posts/（不是 vue）', JSON.stringify(await ls('ai')) === '["ai-first.md"]')
  let idx = await readFile(INDEX, 'utf8')
  const vue = section(idx, 'vue')
  ck('⑥ 學習文章頁 Vue 區列出兩篇且新到舊', vue && vue.indexOf('second-post') >= 0 && vue.indexOf('second-post') < vue.indexOf('hello-world'), vue)
  ck('⑥ 🔴 AI 區「還沒寫」換成文章連結', !section(idx, 'ai').includes('還沒寫') && section(idx, 'ai').includes('ai-first'))
  ck('⑥ 🔴 沒文章的 Python 區仍是「還沒寫」', section(idx, 'python').includes('還沒寫'))
  ck('⑥ 🔴 有既有筆記的 JavaScript 區不可被寫「還沒寫」', !section(idx, 'javaScript').includes('還沒寫'))
  const one = await readFile(join(C, 'vue', 'posts', 'second-post.md'), 'utf8')
  ck('⑥ 產出含 generated 標記與 H1', one.includes('generated: true') && one.includes('# 第二篇'))
  const before = idx; r = await sync(SRC)
  ck('⑥ 重跑一次結果相同（idempotent）', (await readFile(INDEX, 'utf8')) === before)

  console.log('\n【⑥b】🔴 只有同步文章的區要有目錄頁（導覽列連到 <區>/index.md，2026-11-04 Python 404）')
  const aiIdx = join(C, 'ai', 'index.md')
  ck('⑥b AI 區產生了 index.md', existsSync(aiIdx))
  const aiIdxText = existsSync(aiIdx) ? await readFile(aiIdx, 'utf8') : ''
  ck('⑥b 標 generated 且列出那篇', aiIdxText.includes('generated: true') && aiIdxText.includes('/ai/posts/ai-first.md'), aiIdxText.slice(0, 160))
  const jsIdx = join(REPO, 'docs', 'pages', 'studyNotes', 'contents', 'javaScript', 'index.md')
  ck('⑥b 🔴 手寫的 JavaScript index.md 原封不動', (await readFile(join(C, 'javaScript', 'index.md'), 'utf8')) === (await readFile(jsIdx, 'utf8')))

  console.log('\n【⑥c】🔴 卡片（2026-12-01 階段 D）：圖＋標題＋摘要＋日期')
  const card = (sec, slug) => (sec.match(new RegExp(`<PostCard href="[^"]*/${slug}\\.md"[^>]*/>`)) ?? [''])[0]
  const vueSec = section(idx, 'vue')
  const c1 = card(vueSec, 'hello-world')
  ck('⑥c 每篇一張 <PostCard>', (vueSec.match(/<PostCard /g) ?? []).length === 2, vueSec)
  ck('⑥c 沒指定 cover ⇒ 用該區預設圖', c1.includes('cover="/img/covers/vue.jpg"'), c1)
  ck('⑥c 日期在卡片上', c1.includes('date="2026-09-22"'), c1)
  ck('⑥c 🔴 摘要＝正文第一段', c1.includes('summary="內文段落。"'), c1)
  ck('⑥c 🔴 卡片區塊內沒有空行（markdown-it 遇空行會把後面的卡片當成文字）',
    !/<div class="post-cards">[\s\S]*?\n\s*\n[\s\S]*?<\/div>/.test(vueSec.match(/<div class="post-cards">[\s\S]*?<\/div>/)?.[0] ?? 'x\n\nx'))
  // 🔴 每個預設封面檔都要真的存在（漏一張線上就是破圖，而且不會報錯）
  const { DEFAULT_COVERS_CHECK } = { DEFAULT_COVERS_CHECK: ['ai','python','javascript','typescript','vue','stock','scss','tailwind'] }
  ck('⑥c 🔴 8 張預設封面檔都在 docs/public/img/covers/', DEFAULT_COVERS_CHECK.every(n => existsSync(join(REPO, 'docs', 'public', 'img', 'covers', `${n}.jpg`))))
  ck('⑥c AI 區用 AI 預設圖', card(section(idx, 'ai'), 'ai-first').includes('cover="/img/covers/ai.jpg"'))
  ck('⑥c 區目錄頁也是卡片', aiIdxText.includes('<PostCard ') && aiIdxText.includes('ai-first.md'))
  // 自訂封面、跳過標題／清單／程式碼抓第一段、超長截斷、引號跳脫
  await post('丁.md', 'publish: true\ntitle: 有 "引號" 的標題\ndate: 2026-09-24\nslug: custom-cover\ncategory: Vue\ncover: /img/my.png',
    '## 小標\n\n- 清單不算\n\n```js\nconst x = 1\n```\n\n這是 **真正** 的第一段，有 [連結](https://x.y) 和 `code`。' + '很長'.repeat(60) + '\n\n第二段不要。\n')
  r = await sync(SRC); ck('⑥c rc=0', r.code === 0, r.out.slice(-200))
  idx = await readFile(INDEX, 'utf8')
  const c4 = card(section(idx, 'vue'), 'custom-cover')
  ck('⑥c 🔴 frontmatter 的 cover 優先於預設圖', c4.includes('cover="/img/my.png"'), c4)
  ck('⑥c 摘要跳過標題／清單／程式碼、拿掉 markdown 符號', /summary="這是 真正 的第一段，有 連結 和 code。/.test(c4), c4)
  ck('⑥c 🔴 超長摘要截斷在 80 字＋…', /summary="[^"]{80}…"/.test(c4) && !c4.includes('第二段'), c4)
  ck('⑥c 🔴 標題的雙引號有跳脫（不然屬性會斷掉）', c4.includes('title="有 &quot;引號&quot; 的標題"'), c4)
  await post('戊.md', 'publish: true\ntitle: 有摘要\ndate: 2026-09-19\nslug: has-desc\ncategory: Vue\ndescription: 我自己寫的摘要')
  r = await sync(SRC); idx = await readFile(INDEX, 'utf8')
  ck('⑥c vault 有 description 就用 description', card(section(idx, 'vue'), 'has-desc').includes('summary="我自己寫的摘要"'))
  await rm(join(SRC, '丁.md')); await rm(join(SRC, '戊.md')); r = await sync(SRC); idx = await readFile(INDEX, 'utf8')

  console.log('\n【⑦】取消發布 → 那篇消失、區塊回到「還沒寫」、空目錄拿掉')
  await rm(join(SRC, '丙.md')); r = await sync(SRC)
  ck('⑦ 🔴 ai/posts/ 整個目錄拿掉', !existsSync(join(C, 'ai', 'posts')))
  ck('⑦ 🔴 產生的 ai/index.md 也收掉（不留指向空區的目錄頁）', !existsSync(join(C, 'ai', 'index.md')))
  idx = await readFile(INDEX, 'utf8')
  ck('⑦ AI 區回到「還沒寫」', section(idx, 'ai').includes('還沒寫'))
  ck('⑦ Vue 兩篇還在', (await ls('vue')).length === 2)

  console.log('\n【⑧】🔴 手寫檔案不可被刪（最重要的一組）')
  const hand = join(C, 'vue', 'posts', '我手寫的.md')
  await writeFile(hand, '---\ntitle: 手寫\n---\n\n這是我自己寫的。\n', 'utf8')
  r = await sync(SRC)
  ck('⑧ rc=1（停手）', r.code === 1); ck('⑧ 🔴 手寫檔還在', existsSync(hand))
  ck('⑧ 🔴 同批其他檔也沒被先刪掉（整批不刪）', (await ls('vue')).length === 3, (await ls('vue')).join(','))
  ck('⑧ 訊息說得出為什麼', r.out.includes('generated: true'))
  await rm(hand)

  console.log('\n【⑨】學習文章頁少了區塊標記 → 失敗（不可靜默略過那一區）')
  const saved = await readFile(INDEX, 'utf8')
  await writeFile(INDEX, saved.replace('<!-- posts:stock END -->', ''), 'utf8')
  r = await sync(SRC, '--dry-run'); ck('⑨ rc=1', r.code === 1); ck('⑨ 點名是哪一區', r.out.includes('股票'), r.out.slice(0, 120))
  await writeFile(INDEX, saved, 'utf8')

  console.log('\n【⑩】真實 vault ＋ 真實學習文章頁（不寫檔）')
  try {
    const { stdout } = await run_('node', [SCRIPT, '--dry-run'], { env: { ...process.env, BLOG_SOURCE_DIR: '', VLOG_DOCS_DIR: '' } })
    ck('⑩ rc=0 且掃得到文章', /掃到 \d+ 篇/.test(stdout), stdout.slice(0, 80))
  } catch (e) { ck('⑩ rc=0', false, (e.stdout ?? '') + (e.stderr ?? '')) }
} finally {
  await rm(TMP, { recursive: true, force: true })
}

const passed = results.filter(r => r.ok).length
console.log(`\n${'='.repeat(60)}\n${passed}/${results.length} 通過`)
if (passed !== results.length) { for (const r of results) if (!r.ok) console.log(`  ❌ ${r.name}  ${r.detail}`); process.exit(1) }
