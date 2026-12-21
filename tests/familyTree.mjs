import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 840 } })
  const errors = []
  page.setDefaultTimeout(7500)
  page.on('pageerror', (e) => errors.push(e.message))
  const q = (s) => page.locator(s).first()
  const act = (a) => q('[data-a="' + a + '"]:visible').click()
  const kin = (a) => q('#familyTree [data-kin="' + a + '"]').click()
  const tree = q('#familyTree')
  const shot = async (n) => {
    if (process.env.KIN_SHOTS) await page.waitForTimeout(250)
    if (process.env.KIN_SHOTS)
      await page.screenshot({ path: process.env.KIN_SHOTS + '/' + n + '.jpg', quality: 90 })
  }
  const verify = async () => {
    assert.equal(await tree.isVisible(), true)
    assert.ok(
      await tree.evaluate(
        (el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1,
      ),
    )
    assert.equal(await q('.kinStage').evaluate((el) => el.clientHeight > 85), true)
    const area = await q('.kinStage').boundingBox()
    const tools = await q('.kinTools').boundingBox()
    assert.ok(tools.y + tools.height <= area.y + 1 || tools.y >= area.y + area.height - 1)
    assert.deepEqual(errors, [])
  }
  await page.goto(new URL('../Genesis.html?intro=off', import.meta.url).href)
  await q('#wizard [data-step=quick]').click()
  await act('pause')
  await act('home')
  await act('people')
  await act('tree:world')
  await verify()
  assert.equal(await q('#familyTree select').inputValue(), '')
  await shot('world')
  assert.match(await q('#kinCount').innerText(), /72/)
  await q('#familyTree select').selectOption('0')
  await verify()
  assert.equal(await page.locator('[data-node]').count(), 12)
  await shot('camp')
  await q('[data-node="6"]').click()
  assert.match(await q('.kinWho').innerText(), /Shamar/)
  await kin('person')
  await verify()
  await shot('person')
  assert.equal(await page.locator('[data-node]').count(), 7)
  await kin('in')
  await kin('fit')
  await q('#familyTree input').fill('#1')
  await q('#familyTree input').press('Enter')
  assert.match(await q('.kinWho').innerText(), /Losa/)
  await kin('inspect')
  assert.match(await q('.profile').innerText(), /Losa/)
  await act('tab:2')
  await act('tree:person')
  await page.keyboard.press('Escape')
  assert.ok(!(await tree.isVisible()))
  assert.match(await q('.profile').innerText(), /Losa/)
  await act('home')
  await q('#camp0:visible').waitFor()
  await act('camp:0')
  await act('tree:camp')
  assert.equal(await q('[data-kin=camp]').getAttribute('aria-pressed'), 'true')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForTimeout(200)
  await verify()
  await shot('mobile')
  await kin('world')
  await shot('mobileWorld')
  await kin('center')
  await verify()
  await kin('fit')
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForTimeout(200)
  await verify()
  await kin('close')
  await page.keyboard.press('g')
  await verify()
  await kin('close')
  await page.setViewportSize({ width: 360, height: 800 })
  for (const [locale, title] of [
    ['ru', 'Родословное дерево'],
    ['zh', '家谱'],
    ['ko', '가계도'],
  ]) {
    await page.locator('nav [data-language]').selectOption(locale)
    await page.keyboard.press('Escape')
    await page.locator('nav [data-language]').blur()
    await page.keyboard.press('g')
    await verify()
    assert.equal(await q('#kinTitle').innerText(), title)
    await kin('world')
    await verify()
    await kin('close')
  }
  assert.deepEqual(errors, [])
  console.log('Tree scopes, search, person, overlay, landscape and portrait passed')
} finally {
  await browser.close()
}
