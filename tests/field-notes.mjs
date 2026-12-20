import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--disable-background-networking'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('request', (req) => {
    if (/^https?:/.test(req.url())) errors.push(req.url())
  })
  const year = (y) => page.locator('#year').fill(String(y))
  const bounds = async () =>
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          !/NaN|undefined/.test(document.body.innerText),
      ),
    )
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 840 })
    await page.goto(new URL('../docs/communities.html', import.meta.url).href)
    for (const [key, n, opts] of [
      ['andaman', 3, 2],
      ['thule', 11, 6],
      ['pitcairn', 2, 2],
    ]) {
      await page.locator('#' + key).click()
      assert.equal(await page.locator('#chart circle').count(), n + 1)
      assert.equal(await page.locator('#profile option').count(), opts)
      if (key === 'thule') assert.equal(await page.locator('#profile').inputValue(), 'coast-2')
      for (const value of await page
        .locator('#profile option')
        .evaluateAll((opts) => opts.map((o) => o.value))) {
        await page.selectOption('#profile', value)
        if (key === 'thule') {
          await year(1932)
          assert.match(await page.innerText('#date'), /No count/)
        }
        await page.locator('#chart').click({ position: { x: 40, y: 40 } })
        assert.equal(
          await page.locator('#year').inputValue(),
          await page.locator('#year').getAttribute('min'),
        )
        await bounds()
      }
    }
    await page.goto(new URL('../docs/living-knowledge.html', import.meta.url).href)
    await page.click('#word')
    assert.match(await page.innerText('#signal'), /arta.* 2\./)
    await year(3)
    assert.match(await page.innerText('#signal'), /arta.* 0\./)
    await page.click('#point')
    assert.match(await page.innerText('#focus'), /last practitioner/)
    await year(92)
    assert.doesNotMatch(await page.innerText('#focus'), /last practitioner/)
    await page.click('#cord')
    assert.match(await page.innerText('#focus'), /132 practitioners across 10 camps/)
    for (const context of ['greeting', 'food', 'water', 'prey', 'fire', 'pain']) {
      await page.selectOption('#context', context)
      await bounds()
    }
    for (const button of await page.locator('#skills button').all()) {
      await button.click()
      await bounds()
    }
  }
  assert.deepEqual(errors, [])
  console.log('Verified historical comparison and living knowledge on three screen sizes')
} finally {
  await browser.close()
}
