import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const act = (a) =>
    page
      .locator('[data-a="' + a + '"]:visible')
      .first()
      .click()
  page.setDefaultTimeout(75000)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(new URL('../Discoveries.html', import.meta.url).href)
  const card = page.locator('#ideaCard')
  for (const [type, time, expected, next] of [
    ['signal', 13, /“to” · prey.*Tar tries.*2 speakers in Flint/s],
    ['shared', 19, /Veya picks it up from Dala.*3 speakers/s],
    ['recognition', 33, /Tar recognizes the sound from Erma.*1 → 3.*4 speakers/s],
    ['invent', 1191, /Banked embers.*Sonar makes it/s],
    ['use', 1259, /Banked embers.*Sonar puts it to work/s],
    ['invent', 1590, /Twisted bark cord.*Oya makes it/s],
    ['use', 1654, /Oya puts it to work.*Collected 1\./s, 'ideaLesson'],
    ['teach', 2224, /Shamar learns it from Oya/],
  ]) {
    await page.locator('#ideaCard[data-stage=' + type + ']').waitFor()
    const actual = Number(await page.locator('#seek').inputValue())
    console.log(type, actual, await card.innerText())
    assert.equal(actual, time)
    if (type === 'signal' || type === 'shared') await page.locator('#ideaTag:visible').waitFor()
    assert.match(await card.innerText(), expected)
    if (type !== 'teach') await act(next || 'nextIdea')
  }
  await page.reload()
  await page.locator('#ideaCard[data-stage=teach]').waitFor()
  await card.locator('button[data-a^="pastIdea"]').click()
  await page.locator('#ideaCard[data-stage=use]').waitFor()
  assert.equal(Number(await page.locator('#seek').inputValue()), 1654)
  await act('endIdeas')
  await act('latest')
  await act('ideas')
  await page.locator('#ideaCard[data-stage=teach]').waitFor()
  for (const lang of ['ru', 'zh', 'ko', 'en']) {
    await page.locator('nav [data-language]').selectOption(lang)
    await page.setViewportSize({ width: 320, height: 568 })
    assert.ok(await card.evaluate((el) => el.scrollWidth <= el.clientWidth))
  }
  await act('nextIdea')
  await act('endIdeas')
  assert.match(await page.locator('#pause').innerText(), /Resume/)
  assert.equal(await page.evaluate(() => localStorage.getItem('genesis-en-v7-0')), null)
  console.log('Ideas verified')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
