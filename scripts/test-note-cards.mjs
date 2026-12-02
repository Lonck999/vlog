#!/usr/bin/env node
/**
 * 舊筆記卡片（scripts/note-cards.mjs）的回歸測試 —— vlog 階段 D 第二步，2026-12-02。
 *
 * 為什麼要有：清單換成 <PostCard> 之後，原本 markdown 連結的死連結檢查（test-links）看不到這些 href 了，
 * 而且卡片摘要是「產生時」抓的 —— 筆記改了第一段沒重跑，卡片就靜靜停在舊內容。
 *
 *   ① note-cards --check 必須 rc=0（卡片跟筆記同步）
 *   ② 全站每一個 <PostCard href> 都指到存在的 .md；每一個 cover 都是存在的檔
 *   ③ 卡片區塊內沒有空行（markdown-it 會把後面的卡片當成文字）
 *   ④ 舊筆記卡片數 ≥ 56（清單裡的筆記一篇都不能少）、日期格式 YYYY-MM-DD
 *   ⑤「06-v-memo」這種沒連結的項目留在頁面上，不會被吞掉
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const REPO = resolve(fileURLToPath(new URL('../', import.meta.url)))
const DOCS = join(REPO, 'docs')
const results = []
const ck = (name, ok, detail = '') => { results.push(ok); console.log(`  ${ok ? '✅' : '❌ FAIL'}  ${name}`); if (!ok && detail) console.log(`        ${detail}`) }

const walk = d => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? (n === '.vitepress' ? [] : walk(p)) : p.endsWith('.md') ? [p] : [] })
const pages = walk(join(DOCS, 'pages'))

console.log('【①】卡片跟筆記同步')
let rc = 0
try { execFileSync('node', [join(REPO, 'scripts/note-cards.mjs'), '--check'], { stdio: 'pipe' }) } catch (e) { rc = e.status }
ck('① note-cards --check rc=0', rc === 0, '筆記改了卻沒重跑 node scripts/note-cards.mjs')

console.log('\n【②】href 與封面都存在')
const cards = pages.flatMap(p => [...readFileSync(p, 'utf8').matchAll(/<PostCard href="([^"]*)" title="([^"]*)" date="([^"]*)" summary="[^"]*" cover="([^"]*)" \/>/g)].map(m => ({ page: p, href: m[1], title: m[2], date: m[3], cover: m[4] })))
const deadHref = cards.filter(c => !existsSync(join(DOCS, decodeURI(c.href.replace(/&amp;/g, '&')))))
ck(`② 全站 ${cards.length} 張卡的 href 都存在`, cards.length > 0 && deadHref.length === 0, deadHref.map(c => c.href).join(', '))
const deadCover = cards.filter(c => !existsSync(join(DOCS, 'public', c.cover)))
ck('② 每張卡的封面檔都存在', deadCover.length === 0, deadCover.map(c => c.cover).join(', '))

console.log('\n【③】卡片區塊內沒有空行')
const blocks = pages.flatMap(p => [...readFileSync(p, 'utf8').matchAll(/<div class="post-cards">[\s\S]*?<\/div>/g)].map(m => m[0]))
ck(`③ ${blocks.length} 個區塊都沒有空行`, blocks.length > 0 && blocks.every(b => !/\n\s*\n/.test(b)))

console.log('\n【④】舊筆記一篇都不少')
const old = cards.filter(c => !c.href.includes('/posts/'))
ck(`④ 舊筆記卡片 ${old.length} 張（應 ≥ 56）`, old.length >= 56)
ck('④ 日期都是 YYYY-MM-DD', old.every(c => /^\d{4}-\d{2}-\d{2}$/.test(c.date)), old.filter(c => !/^\d{4}-\d{2}-\d{2}$/.test(c.date)).map(c => c.title).join(', '))

console.log('\n【⑤】沒連結的項目沒被吞掉')
const vueIdx = readFileSync(join(DOCS, 'pages/studyNotes/contents/vue/Vue/index.md'), 'utf8')
ck('⑤ Vue 目錄頁仍寫著「還沒寫：06-v-memo」', vueIdx.includes('還沒寫：06-v-memo'))

const bad = results.filter(r => !r).length
console.log(bad ? `\n🔴 ${bad}/${results.length} 項失敗` : `\n${results.length}/${results.length} 通過`)
if (bad) process.exit(1)
