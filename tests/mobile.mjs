import { metre } from '../src/sceneScale.js'
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(12000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  // Read Three's actual camera transform. Lens shifts may change, but closing a
  // sheet must leave rotation, camera position and focal length intact.
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const names = new WeakMap()
    const portraits = new WeakSet()
    const draw = gl.drawElements
    window.portraitDraws = 0
    gl.drawElements = function (...args) {
      if (this.canvas.matches('#fact canvas')) portraits.add(this.canvas)
      if (portraits.has(this.canvas)) window.portraitDraws++
      return draw.apply(this, args)
    }
    const { getUniformLocation, uniformMatrix4fv } = gl
    gl.getUniformLocation = function (program, name) {
      const loc = getUniformLocation.call(this, program, name)
      if (loc) names.set(loc, name)
      return loc
    }
    gl.uniformMatrix4fv = function (loc, flip, values, ...rest) {
      const name = names.get(loc)
      if (this.canvas.id !== 'world') return uniformMatrix4fv.call(this, loc, flip, values, ...rest)
      if (name === 'projectionMatrix' && values[11] === -1) window.lens = Array.from(values)
      if (name === 'viewMatrix') window.camera = Array.from(values)
      return uniformMatrix4fv.call(this, loc, flip, values, ...rest)
    }
  })
  const tap = (a) =>
    page
      .locator('[data-a="' + a + '"]:visible')
      .first()
      .tap()
  const shot = async (label) => {
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + label + '.png' })
  }
  const camera = async () => {
    await page.waitForTimeout(1700)
    return page.evaluate(() => [...window.camera, window.lens[0], window.lens[5]])
  }
  const unchanged = (a, b) =>
    assert.ok(
      a.every((n, i) => Math.abs(n - b[i]) < 0.03),
      JSON.stringify({ a, b }),
    )
  const check = async (folded, name) => {
    const data = await page.evaluate(() => {
      const box = (s) => document.querySelector(s).getBoundingClientRect()
      const panel = box('#panel'),
        tools = box('#tools'),
        dock = box('#playback')
      return {
        folded: document.querySelector('#panel').classList.contains('folded'),
        width: innerWidth,
        height: innerHeight,
        panel,
        tools,
        dock,
        x: ((1 - window.lens[8]) * innerWidth) / 2,
        y: ((1 + window.lens[9]) * innerHeight) / 2,
        top: Math.max(box('header').bottom, box('#calendar').bottom),
        scroll:
          document.querySelector('#panel').scrollWidth -
          document.querySelector('#panel').clientWidth,
      }
    })
    await shot(name)
    const { panel, tools, dock, width, height, x, y, top } = data
    const info = name + ' ' + JSON.stringify(data)
    assert.equal(data.folded, folded, info)
    assert.ok(panel.bottom < dock.top && tools.bottom < dock.top, info)
    assert.ok(tools.left >= panel.right || tools.right <= panel.left, info)
    assert.ok(data.scroll <= 1, info)
    assert.ok(panel.height * panel.width < width * height * (folded ? 0.18 : 0.4), info)
    assert.ok(y > top && y < dock.top && (x < panel.left || y < panel.top), info)
    console.log(
      name,
      width,
      height,
      'panel',
      panel.width,
      panel.height,
      'target',
      x.toFixed(),
      y.toFixed(),
    )
  }
  await page.goto(new URL('../Genesis.html?intro=off', import.meta.url).href)
  await page.locator('#wizard [data-step="quick"]').tap()
  await tap('pause')
  // Choose the same portrait subject regardless of the opening activity.
  await tap('home')
  await tap('camp:0')
  await tap('toggleDetails')
  await tap('person:6')
  await tap('close')
  assert.match(await page.locator('#follow').innerText(), /Shamar/)
  const before = await camera()
  const time = await page.locator('#calendar b').innerText()
  const checkStopped = async () => {
    const draws = await page.evaluate(() => window.portraitDraws)
    await page.evaluate(() => new Promise(resolve => {
      const start = performance.now()
      const next = t => t - start > 170 ? resolve() : requestAnimationFrame(next)
      requestAnimationFrame(next)
    }))
    assert.equal(await page.evaluate(() => window.portraitDraws), draws)
  }
  for (const [lang, word] of [['ru','Портрет'],['ko','초상화'],['zh','肖像'],['en','Portrait']]) {
    await page.locator('nav [data-language]').selectOption(lang)
    const button = page.locator('#portrait')
    assert.equal(await button.innerText(),word)
    await button.tap()
    const bust = page.locator('#fact canvas')
    await bust.focus()
    assert.match(await page.locator('#fact cite').innerText(),/Skhūl V/)
    if (lang === 'ru') {
      const start = await page.evaluate(() => window.portraitDraws)
      await page.waitForFunction((n) => window.portraitDraws > n + 1, start)
      await page.emulateMedia({ reducedMotion: 'reduce' })
    }
    const first = await bust.screenshot()
    await checkStopped()
    await page.keyboard.press('ArrowRight')
    assert.notDeepEqual(await bust.screenshot(),first)
    if (lang === 'en') {
      const count = await page.evaluate(() => window.portraitDraws)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await page.waitForFunction((n) => window.portraitDraws > n + 1, count)
    }
    await page.locator('#fact button').tap()
    await bust.waitFor({state:'detached'})
  }
  await checkStopped()
  unchanged(before, await camera())
  assert.equal(await page.locator('#calendar b').innerText(),time)
  // A distant follow keeps its bearing through high-speed playback.
  for(let n=0;n<5;n++)await tap('minus')
  const bearing=()=>page.locator('#compass').evaluate(e=>e.style.transform)
  const yaw=await bearing()
  await tap('speed:1200000')
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>32)
  await tap('pause')
  assert.equal(await bearing(),yaw)
  assert.ok(await page.locator('#follow').isVisible())
  const wide=await camera()
  await page.mouse.move(160,280)
  await page.mouse.down()
  await page.mouse.move(220,310,{steps:5})
  await page.mouse.up()
  assert.ok(await page.locator('#follow').isHidden())
  const panned=await camera()
  assert.equal(await bearing(),yaw)
  // At portrait scale a drag moves a few metres, well under one map cell.
  const panMetres=Math.hypot(...panned.slice(12,15).map((v,i)=>v-wide[i+12]))/metre
  assert.ok(panMetres>1, 'Expected visible pan, got '+panMetres+' m')
  await tap('home')
  await tap('camp:1')
  const camp = await camera()
  await check(true, 'camp')
  await tap('close')
  unchanged(camp, await camera())
  await tap('reopen')
  await check(false, 'camp-expanded')
  await tap('person:18')
  await tap('plus')
  await page.mouse.move(160, 280)
  const beforeOrbit = await bearing()
  await page.mouse.down({ button:'right' })
  await page.mouse.move(238, 320, { steps: 5 })
  await page.mouse.up({ button:'right' })
  const person = await camera()
  assert.notEqual(await bearing(),beforeOrbit)
  await check(true, 'person')
  await tap('toggleDetails')
  await check(false, 'person-expanded')
  await tap('toggleDetails')
  await tap('close')
  unchanged(person, await camera())
  await shot('person-closed')
  await tap('book')
  await tap('close')
  await tap('ecology')
  await tap('close')
  unchanged(person, await camera())
  await tap('reopen')
  assert.match(await page.locator('.profile').innerText(), /Sonar/)
  for (const [width, height] of [
    [320, 568],
    [390, 460],
    [568, 320],
    [844, 390],
    [932, 430],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(600)
    await check(false, 'large-' + width)
    await tap('toggleDetails')
    await check(true, 'small-' + width)
    await tap('toggleDetails')
  }
  await tap('close')
  const still = await camera()
  await tap('release')
  assert.ok(await page.locator('#follow').isHidden())
  const free = await camera()
  unchanged(still.slice(0, 12), free.slice(0, 12))
  await tap('ecology')
  await tap('eco:0')
  await tap('species:9')
  const animal = await camera()
  await check(true, 'animal')
  await tap('close')
  unchanged(animal, await camera())
  await tap('reopen')
  await check(false, 'animal-expanded')
  await tap('close')
  await page.locator('#tools [data-a="home"]').tap()
  assert.ok(await page.locator('#follow').isHidden())
  assert.ok(
    await page
      .locator('.marker:visible')
      .first()
      .waitFor()
      .then(() => true),
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
