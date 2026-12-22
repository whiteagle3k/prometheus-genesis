// Verify the parent page and its storage boundary independently of WebGL.
import { strict as assert } from 'node:assert'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { chromium } from 'playwright-core'
import { application } from './server.mjs'

const app = application()
const server = createServer(app.request).listen(0, '127.0.0.1')
await once(server, 'listening')
const host = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--disable-background-networking'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(8000)
  await page.route('**/view/demo?*', route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><body>Guest</body>',
  }))
  const key = 'evosim:nature:v1'
  const entry = { v: 1, hour: 240, choices: [1], person: 68 }
  const value = JSON.stringify(entry)
  const read = () => page.evaluate(k => localStorage.getItem(k), key)
  const frame = page.frameLocator('iframe').locator('body')
  const ask = data => frame.evaluate((_, data) => new Promise(resolve => {
    window.addEventListener('message', e => resolve(e.data), {once:true})
    parent.postMessage(data, '*')
  }), data)
  const load = () => ask(key + ':load')
  const save = value => ask({type:key+':save', value})
  async function checkRoute() {
    await page.waitForSelector('.play[data-nature] iframe[sandbox]')
    await frame.waitFor()
    const url = new URL(await page.locator('iframe').getAttribute('src'), host)
    assert.equal(url.pathname, '/view/demo')
    assert.equal(url.searchParams.get('launch'), 'nature')
    assert.equal(url.searchParams.get('intro'), 'off')
  }
  await page.goto(host)
  const firstLook = {
    en: [/Simulating life/, /evolution/, /75,000/, /control the camera and time/, /Optional game/, /Anthropology and ethnography/],
    ru: [/Симуляция жизни/, /эволюции/, /75 000/, /управляете камерой и временем/, /Игра/, /Антропология и этнография/],
    zh: [/模拟/, /演化/, /7\.5 万年前/, /控制镜头和时间/, /游戏模式/, /人类学与民族志/],
    ko: [/시뮬레이션/, /진화/, /7만 5천/, /카메라와 시간/, /게임 모드/, /인류학과 민족지/],
  }
  for (const [width,height] of [[320,568],[390,844],[844,390],[1280,860]]) {
    await page.setViewportSize({width,height})
    for (const lang of ['ru','zh','ko','en']) {
      await page.selectOption('#language',lang)
      const link = page.locator('a[href="#nature"]')
      const title = await link.innerText()
      if (lang === 'en') assert.equal(title,'Play as Nature')
      else assert.doesNotMatch(title, /Play as Nature/)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),width)
      const [simulation,evolution,period,role,optional,discipline] = firstLook[lang]
      const intro = page.locator('.intro')
      const heading = await intro.locator('h1').innerText()
      assert.match(heading, simulation)
      assert.match(heading, evolution)
      assert.match(await intro.locator('.kicker').innerText(), period)
      assert.match(await intro.locator('p').first().innerText(), /72/)
      assert.match(await intro.locator('.role').innerText(), role)
      assert.match(await intro.locator('#nature-hint').innerText(), optional)
      assert.match(await intro.locator('.subject').innerText(), discipline)
      assert.match(await page.locator('.about-model').innerText(), /48/)
      for (const button of [link, page.locator('a[href="#watch"]')]) {
        const bounds = await button.boundingBox()
        assert.ok(bounds.height >= 44 && bounds.y + bounds.height <= height, [width, height, lang, bounds.y + bounds.height])
      }
      const hints = await intro.locator('.launch').boundingBox()
      assert.ok(hints.y + hints.height <= height, [width, height, lang, 'mode hints'])
      if (process.env.NATURE_SHOTS && ['ru','en'].includes(lang))
        await page.screenshot({path:process.env.NATURE_SHOTS+'/entry-'+width+'-'+lang+'.jpg'})
    }
  }
  await page.click('[href="#nature"]')
  await checkRoute()
  assert.deepEqual(await load(),{type:key+':loaded',value:'',available:true})
  assert.deepEqual(await save(value),{type:key+':saved',available:true})
  assert.equal(await read(),value)
  for (const invalid of [null, 1, entry, 'oops', ' '.repeat(32000)+value,
    ...[{v:3},{v:'2'},{hour:238},{hour:115201},{hour:115200},{hour:239},{choices:[]},{choices:[0,1]},{hour:239.1},{person:-1},{person:100001},
      {choices:[false]},{choices:[2]},{choices:Array(401).fill(0)},{name:'test'}]
      .map(change => JSON.stringify({...entry,...change}))]) {
    assert.deepEqual(await save(invalid),{type:key+':saved',available:false})
    assert.equal(await read(),value)
  }
  const newer = JSON.stringify({...entry, v:2, hour:241})
  await page.evaluate(([key,value])=>localStorage.setItem(key,value),[key,newer])
  assert.deepEqual(await save(value),{type:key+':saved',available:false})
  assert.equal(await read(),newer)
  assert.equal((await load()).value,newer)
  assert.equal((await save(value)).available,true)
  await page.goto(host+'/dev#nature')
  await checkRoute()
  assert.deepEqual(await load(),{type:key+':loaded',value,available:true})
  await page.evaluate(() => {
    Object.defineProperty(window,'localStorage',{get(){ throw Error('Storage disabled') }})
  })
  assert.deepEqual(await load(),{type:key+':loaded',value:'',available:false})
  assert.deepEqual(await save(value),{type:key+':saved',available:false})
  await page.goto(host+'/#watch')
  await frame.waitFor()
  assert.ok(!(await page.locator('iframe').getAttribute('src')).includes('intro=off'))
  // A real but non-Nature iframe cannot write bookmarks. Other windows,
  // tuple origins and inexact command strings cannot navigate the page.
  await page.evaluate(key => {
    const source = document.querySelector('iframe').contentWindow
    const data = key + ':start'
    for (const message of [
      {source:window, origin:'null', data}, {source, origin:location.origin, data},
      {source, origin:'null', data:data+':other'},
      {source, origin:'null', data:{type:key+':save',value:JSON.stringify({v:1,hour:239,choices:[],person:68})}},
    ]) dispatchEvent(new MessageEvent('message', message))
  },key)
  assert.equal(await read(),value)
  assert.equal(new URL(page.url()).hash,'#watch')
  await frame.evaluate((_, key) => parent.postMessage(key + ':start','*'), key)
  await checkRoute()
  assert.equal(new URL(page.url()).hash,'#nature')
  assert.deepEqual(await load(),{type:key+':loaded',value,available:true})
  await page.click('.play .link')
  await page.waitForSelector('a[href="#nature"]')
  assert.deepEqual(errors,[])
  console.log('Nature CTA, translations, site routes, return and isolated bookmark messages passed.')
} finally {
  await browser.close()
  server.closeAllConnections()
  await new Promise(resolve => server.close(resolve))
  await app.close()
}
