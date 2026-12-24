import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'
import { pathToFileURL } from 'node:url'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const evidence = '../evidence/'
for (const folder of ['desktop', 'mobile', 'materials', 'lighting'])
  mkdirSync(evidence + folder, { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
const report = { browser: browser.version(), runs: [] }
const errors = []
const remote = []
const difference = (a, b, fraction = 0) => {
  const start = Math.floor(a.height * fraction) * a.width * 4
  let count = 0
  for (let i = start; i < a.data.length; i += 4) {
    const delta =
      Math.abs(a.data[i] - b.data[i]) +
      Math.abs(a.data[i + 1] - b.data[i + 1]) +
      Math.abs(a.data[i + 2] - b.data[i + 2])
    if (delta > 30) count++
  }
  return count
}
async function test(width, height, touch) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
  const session = await page.context().newCDPSession(page)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) remote.push(r.url())
  })
  page.setDefaultTimeout(8000)
  await page.goto(pathToFileURL('dist/index.html').href)
  await page.waitForFunction(() => typeof window.arcReport === 'function')
  const info = () => page.evaluate(() => window.arcReport())
  const wait = () =>
    page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
    )
  const click = async (sel) => {
    const item = page.locator(sel)
    if (touch) await item.tap()
    else await item.click()
    await wait()
  }
  const choose = async (id, i) => click('#' + id + ' button:nth-child(' + (i + 1) + ')')
  const slider = async (id, key) => {
    await page.locator('#' + id).press(key)
    await wait()
  }
  const snap = async (path) => {
    await wait()
    await page.screenshot({ path: evidence + path + '.png', fullPage: true })
  }
  const canvas = page.locator('canvas')
  const pixels = async () => PNG.sync.read(await canvas.screenshot())
  const baseline = await info()
  const results = { width, height, touch, triangles: baseline.triangles, webgl: baseline.webgl }
  const layout = async () =>
    page.evaluate(() => {
      const controls = [...document.querySelectorAll('button,input')].filter((b) => b.offsetWidth)
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        controls.every((b) => {
          const r = b.getBoundingClientRect()
          return r.left >= 0 && r.right <= innerWidth + 1
        })
      )
    })
  assert.ok(await layout(), 'layout overflow')
  assert.ok(baseline.triangles > 1000 && baseline.triangles < 100000)
  await snap(width === 1440 ? 'desktop/front' : 'mobile/front-' + width)
  const original = await pixels()
  await choose('materials', 1)
  const metallic = await pixels()
  if (width === 1440) await snap('materials/brushed')
  await choose('materials', 2)
  const glazed = await pixels()
  if (width === 1440) await snap('materials/ceramic')
  results.materialPixels = [
    difference(original, metallic),
    difference(original, glazed),
    difference(glazed, metallic),
  ]
  assert.ok(
    results.materialPixels.every((n) => n > 500),
    'material did not change',
  )
  for (const i of [1, 2, 3, 0]) {
    await choose('paints', i)
    assert.equal((await info()).paint, i)
    if (width === 1440 && i === 3) await snap('materials/sage')
  }
  await choose('materials', 0)
  await click('#night')
  await choose('presets', 0)
  const warm = await pixels()
  if (width === 1440) await snap('lighting/warm')
  await click('#power')
  assert.equal((await info()).intensity, 0)
  const off = await pixels()
  results.litPixels = difference(warm, off, 0.72)
  assert.ok(results.litPixels > 300, 'no desk light')
  if (width === 1440) await snap('lighting/off')
  for (const [index, [kelvin, brightness]] of [
    [2700, 35],
    [4000, 70],
    [5500, 90],
    [6500, 100],
  ].entries()) {
    await choose('presets', index)
    const s = await info()
    assert.deepEqual([s.on, s.kelvin, s.brightness], [true, kelvin, brightness])
  }
  if (width === 1440) await snap('lighting/cool')
  await slider('brightness', 'Home')
  assert.equal((await info()).intensity, 0)
  await slider('brightness', 'End')
  await slider('kelvin', 'Home')
  assert.equal((await info()).kelvin, 2700)
  await slider('kelvin', 'End')
  assert.equal((await info()).kelvin, 6500)
  await click('#poseTab')
  assert.ok(await layout())
  for (const [name, low, high] of [
    ['lower', 14, 38],
    ['upper', 57, 80],
    ['head', 5, 38],
  ]) {
    await slider(name, 'Home')
    const min = await info()
    assert.equal(min[name], low)
    await slider(name, 'End')
    const max = await info()
    assert.equal(max[name], high)
    // An arm can shift the head outward and downward at once.
    // Intersect its optical axis with the desk instead of assuming a minimum displacement.
    for (const endpoint of [min, max]) {
      const rad = Math.PI / 180
      const x = -0.75 - 2.8 * Math.sin(endpoint.lower * rad) + 2.4 * Math.sin(endpoint.upper * rad)
      const y = 0.48 + 2.8 * Math.cos(endpoint.lower * rad) + 2.4 * Math.cos(endpoint.upper * rad)
      assert.ok(
        Math.abs(endpoint.spot[0] - (x + y * Math.tan(endpoint.head * rad))) < 1e-6,
        name + ' spot',
      )
    }
    assert.notEqual(max.spot[0], min.spot[0])
  }
  if (width === 1440) await snap('desktop/folded')
  await click('#reset')
  await page.evaluate(() => scrollTo(0, 0))
  for (const [index, name] of ['front', 'side', 'top', 'detail'].entries()) {
    await choose('views', index)
    assert.equal((await info()).view, name)
    if (index !== 0 && width === 1440) await snap('desktop/' + name)
  }
  await click('#expand')
  assert.ok(!(await page.locator('aside').isVisible()))
  await click('#expand')
  await choose('views', 0)
  await wait()
  const r = await canvas.boundingBox()
  const x = Math.round(r.width * 0.46),
    y = Math.round(r.height * 0.48)
  if (touch) {
    const fingers = async (type, points) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: points })
    await fingers('touchStart', [{ x, y, id: 1 }])
    for (let i = 1; i <= 6; i++) await fingers('touchMove', [{ x: x + 12 * i, y, id: 1 }])
    await fingers('touchEnd', [])
    await wait()
    const turned = await info()
    assert.ok(Math.abs(turned.eye[0] - baseline.eye[0]) > 0.1, 'touch rotation')
    const gap = (n) => [
      { x: x - n, y, id: 1 },
      { x: x + n, y, id: 2 },
    ]
    await fingers('touchStart', gap(30))
    for (let i = 1; i <= 5; i++) await fingers('touchMove', gap(30 + 7 * i))
    await fingers('touchEnd', [])
    await wait()
    const zoom = await info()
    assert.ok(Math.abs(zoom.eye[2] - turned.eye[2]) > 0.05, 'pinch zoom')
  } else {
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 120, y + 32, { steps: 8 })
    await page.mouse.up()
    const turned = await info()
    assert.notDeepEqual(turned.eye, baseline.eye)
    await page.mouse.wheel(0, -200)
    await page.waitForFunction((old) => window.arcReport().eye[2] !== old, turned.eye[2])
  }
  await click('#spin')
  const start = await page.evaluate(() => performance.now())
  await page.waitForTimeout(3200)
  const spinning = await info()
  assert.ok(spinning.spinning)
  const times = spinning.frames.filter((t) => t >= start + 450)
  results.samples = times.length
  results.meanFPS = Number((((times.length - 1) * 1000) / (times.at(-1) - times[0])).toFixed(2))
  assert.ok(times.length > 1)
  await click('#reset')
  const reset = await info()
  for (const key of Object.keys(baseline))
    if (key !== 'frames') assert.deepEqual(reset[key], baseline[key], key)
  results.reset = true
  results.gestures = touch ? 'one-finger rotation + pinch' : 'drag + wheel'
  report.runs.push(results)
  console.log(JSON.stringify(results))
  await page.close()
}
try {
  console.log('Chrome', browser.version())
  for (const size of [
    [1440, 900, false],
    [1024, 768, true],
    [390, 844, true],
  ])
    await test(...size)
  console.log('page errors', errors.length, 'external requests', remote.length)
  assert.deepEqual(errors, [])
  assert.deepEqual(remote, [])
  writeFileSync(evidence + 'performance.json', JSON.stringify(report, null, 2) + '\n')
  assert.ok(
    report.runs.every((s) => s.meanFPS >= 30),
    'FPS below target',
  )
} finally {
  await browser.close()
}
