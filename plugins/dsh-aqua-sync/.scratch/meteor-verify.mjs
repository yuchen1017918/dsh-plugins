/**
 * meteor-verify.mjs — headless verification of the meteor trail module.
 *
 * Serves .scratch/ on :8899, loads meteor-harness.html, then asserts:
 *  1. canvas[data-dsh-aqua-meteor] exists and is displayed on the chat page;
 *  2. mouse moving over the CHAT area paints particles (non-transparent px > 0);
 *  3. after moving only over SIDEBAR / INPUT BAR, particles fade to zero;
 *  4. leaving the chat page (data-phase removed) hides the canvas;
 *  5. localStorage dsh.ui-aqua.meteor === "0" disables it;
 *  6. no page errors.
 *
 * Run: NODE_PATH=~/.npm/_npx/e41f203b7505f1fb/node_modules \
 *      node .scratch/meteor-verify.mjs
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const BASE = 'http://127.0.0.1:8899/meteor-harness.html'

// counts canvas pixels with alpha > 0
const paintCount = () => `(() => {
  const c = document.querySelector('canvas[data-dsh-aqua-meteor]')
  if (!c) return -1
  const ctx = c.getContext('2d')
  const d = ctx.getImageData(0, 0, c.width, c.height).data
  let n = 0
  for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++
  return n
})()`

let failed = 0
function check(name, ok, extra = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  | ' + extra : ''}`)
  if (!ok) failed++
}

async function wiggle(page, points, steps = 8) {
  for (let i = 0; i <= steps; i++) {
    const [x1, y1] = points[0]
    const [x2, y2] = points[1]
    await page.mouse.move(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps, { steps: 2 })
  }
}

const browser = await chromium.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage']
})
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
const errors = []
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 160)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 160))
})

await page.goto(BASE, { waitUntil: 'load' })
await page.waitForTimeout(700)

// 1. canvas mounted + displayed
const canvasInfo = await page.evaluate(() => {
  const c = document.querySelector('canvas[data-dsh-aqua-meteor]')
  return c ? { display: getComputedStyle(c).display, z: getComputedStyle(c).zIndex, pe: getComputedStyle(c).pointerEvents } : null
})
check('canvas mounted on chat page', canvasInfo !== null, JSON.stringify(canvasInfo))
check('canvas displayed', canvasInfo?.display === 'block', canvasInfo?.display)
check('canvas above content, click-through', canvasInfo?.z === '6' && canvasInfo?.pe === 'none')

// 2. wiggle over chat area → particles painted
await wiggle(page, [[600, 300], [900, 460]])
await page.waitForTimeout(150)
const n1 = await page.evaluate(paintCount())
check('particles painted over chat area', n1 > 0, `painted px=${n1}`)

// 3a. mouse over sidebar only → nothing new; old ones die out
await wiggle(page, [[60, 200], [180, 500]])
await page.waitForTimeout(900) // max particle life ~800ms
const n2 = await page.evaluate(paintCount())
check('canvas fully transparent after sidebar-only movement', n2 === 0, `painted px=${n2}`)

// 3b. mouse over input bar only → nothing new
await wiggle(page, [[640, 700], [1100, 760]])
await page.waitForTimeout(900)
const n3 = await page.evaluate(paintCount())
check('canvas fully transparent after input-bar-only movement', n3 === 0, `painted px=${n3}`)

// 3c. mouse over header → nothing
await wiggle(page, [[400, 26], [900, 26]])
await page.waitForTimeout(700)
const n4 = await page.evaluate(paintCount())
check('canvas transparent after header-only movement', n4 === 0, `painted px=${n4}`)

// 4. leave chat page (simulate settings view)
await page.evaluate(() => document.querySelector('[data-phase]').removeAttribute('data-phase'))
await page.waitForTimeout(400)
const offPage = await page.evaluate(() => getComputedStyle(document.querySelector('canvas[data-dsh-aqua-meteor]')).display)
check('canvas hidden off chat page', offPage === 'none', `display=${offPage}`)

// back on chat page → displayed again
await page.evaluate(() => document.querySelector('.conversation').setAttribute('data-phase', 'active'))
await page.waitForTimeout(400)
const backOn = await page.evaluate(() => getComputedStyle(document.querySelector('canvas[data-dsh-aqua-meteor]')).display)
check('canvas redisplayed back on chat page', backOn === 'block', `display=${backOn}`)

// 5. meteor toggle off via localStorage
await page.evaluate(() => localStorage.setItem('dsh.ui-aqua.meteor', '0'))
await page.waitForTimeout(400)
const toggledOff = await page.evaluate(() => getComputedStyle(document.querySelector('canvas[data-dsh-aqua-meteor]')).display)
check('meteor toggle "0" hides canvas', toggledOff === 'none', `display=${toggledOff}`)
await page.evaluate(() => localStorage.removeItem('dsh.ui-aqua.meteor'))
await page.waitForTimeout(400)

// 6. aqua theme off (data-dsh-aqua removed) → hidden
await page.evaluate(() => document.documentElement.removeAttribute('data-dsh-aqua'))
await page.waitForTimeout(400)
const aquaOff = await page.evaluate(() => getComputedStyle(document.querySelector('canvas[data-dsh-aqua-meteor]')).display)
check('canvas hidden when aqua theme off', aquaOff === 'none', `display=${aquaOff}`)
await page.evaluate(() => document.documentElement.setAttribute('data-dsh-aqua', ''))

// screenshots for visual review
await page.evaluate(() => {
  document.querySelectorAll('.bubble').forEach((b) => b.remove())
  document.querySelector('[data-conversation-scroll]').innerHTML = ''
})
await page.waitForTimeout(300)
await wiggle(page, [[560, 260], [920, 460]])
await page.waitForTimeout(80)

// pixel-distribution assertions: particles must live in the chat area,
// never inside sidebar (x<260) or input bar (y>680) rects
const dist = await page.evaluate(`(() => {
  const c = document.querySelector('canvas[data-dsh-aqua-meteor]')
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
  let total = 0, inSidebar = 0, inInput = 0, r = 0, g = 0, b = 0
  const W = c.width
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue
    total++
    const px = (i / 4) % W
    const py = Math.floor(i / 4 / W)
    if (px < 260) inSidebar++
    if (py > 680) inInput++
    r += d[i]; g += d[i + 1]; b += d[i + 2]
  }
  return { total, inSidebar, inInput,
    avg: total ? [Math.round(r / total), Math.round(g / total), Math.round(b / total)] : null }
})()`)
check('particles visible for screenshot', dist.total > 0, `total px=${dist.total}`)
check('no particles inside sidebar rect', dist.inSidebar === 0, `inSidebar=${dist.inSidebar}`)
check('no particles inside input bar rect', dist.inInput === 0, `inInput=${dist.inInput}`)
console.log(`       particle avg RGB=${JSON.stringify(dist.avg)} (expect blue-white)`)
await page.screenshot({ path: 'meteor-dark.png' })

await page.evaluate(() => {
  document.body.removeAttribute('data-ds-dark-theme')
})
await page.waitForTimeout(120)
await wiggle(page, [[560, 240], [940, 480]])
await page.waitForTimeout(80)
await page.screenshot({ path: 'meteor-light.png' })

// 7. no page errors (ignore the expected /aqua-sync fetch failures)
const realErrors = errors.filter((e) => !e.includes('/aqua-sync') && !e.includes('Failed to load resource'))
check('no unexpected page errors', realErrors.length === 0, realErrors.join(' ;; ') || 'clean')

await browser.close()
console.log(failed === 0 ? '\nALL CHECKS PASSED' : `\n${failed} CHECK(S) FAILED`)
process.exit(failed === 0 ? 0 : 1)
