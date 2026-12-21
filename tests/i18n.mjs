import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { messages } from '../src/messages.js'

const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'ko-KR' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(7500)
  const wizard = page.locator('#wizard')
  const lang = page.locator('nav [data-language]')
  const click = (a) =>
    page
      .locator('[data-a="' + a + '"]:visible')
      .first()
      .click()
  const step = (name) => wizard.locator('[data-step="' + name + '"]').click()
  const compact = () =>
    page.evaluate(() =>
      Array.from(
        document.querySelectorAll('header,nav,dialog[open],#timeline,#panel,.tabs,.zoomRow'),
      )
        .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
        .map((el) => [el.id || el.className, el.scrollWidth, el.clientWidth]),
    )
  await page.goto(new URL('../Genesis.html?intro=off', import.meta.url).href)
  assert.equal(await lang.inputValue(), 'en')
  const picker = wizard.locator('[data-language]')
  for (const [i, code] of ['ru', 'zh', 'ko'].entries()) {
    await picker.selectOption(code)
    assert.equal(await page.locator('#stepTitle').innerText(), messages['Shape the island'][i])
    assert.equal(await lang.inputValue(), code)
    assert.deepEqual(await compact(), [])
  }
  await step('next')
  const input = wizard.locator('[data-name="0"]')
  await input.fill('Food')
  await picker.selectOption('ru')
  assert.equal(await input.inputValue(), 'Food')
  assert.equal(await page.locator('#pinName').innerText(), 'Food')
  await step('next')
  await step('next')
  await click('pause')
  await click('step')
  const time = await page.locator('#calendar b').innerText()
  await page.keyboard.press('e')
  for (const [i, code] of ['ru', 'zh', 'ko', 'en'].entries()) {
    const translated = (key) => (i === 3 ? key : messages[key][i])
    await lang.selectOption(code)
    assert.equal(await page.locator('#calendar b').innerText(), time)
    assert.equal(await page.locator('#camp0 span').innerText(), 'Food')
    assert.equal(await page.locator('.rankScore').count(), 26)
    assert.ok((await page.locator('#panel').innerText()).includes(translated('Muscle strength')))
    assert.equal(await page.locator('#pause').getAttribute('title'), translated('Resume · Space'))
    assert.equal(await page.evaluate(() => localStorage.getItem('evosim-language')), code)
    assert.deepEqual(await compact(), [])
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  await lang.selectOption('zh')
  await click('people')
  await click('lab')
  assert.ok(
    (await page.locator('#panel').innerText()).includes(
      messages['Does moving change your roots?'][1],
    ),
  )
  await click('leaveLab')
  await click('zoomTime')
  await lang.selectOption('ko')
  assert.equal(await page.locator('[data-zoom="inspect"]').innerText(), messages['Open hour'][2])
  await click('zoomTime')
  await click('fork')
  assert.equal(await page.locator('#forkTitle').innerText(), messages['Try two futures'][2])
  await page.locator('[data-fork=cancel]').click()
  await page.reload()
  assert.equal(await lang.inputValue(), 'ko')
  assert.equal(await page.locator('#camp0 span').innerText(), 'Food')
  assert.deepEqual(errors, [])
  console.log('Four-language wizard, HUD, evolution, lab, clock, comparison and reload passed.')
} finally {
  await browser.close()
}
