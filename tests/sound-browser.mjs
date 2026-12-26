import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { application } from '../web/server.mjs'

const app = application()
const server = createServer(app.request)
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const browser = await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking']
})
try {
  const page=await browser.newPage({viewport:{width:1280,height:840}})
  const errors=[]
  page.setDefaultTimeout(18000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,200))})
  page.on('console',e=>{if (/EvoSim audio unavailable/.test(e.text())) errors.push(e.text())})
  await page.addInitScript(()=>{
    const destination=[], loops=[], actions=[]
    const connect=AudioNode.prototype.connect, start=AudioBufferSourceNode.prototype.start
    const outputs=new WeakMap()
    AudioNode.prototype.connect=function(node,...args){
      outputs.set(this,node)
      if (node===this.context.destination) destination.push(this)
      return connect.call(this,node,...args)
    }
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop) loops.push(this)
      else actions.push(args)
      return start.apply(this,args)
    }
    window.levels=()=>{
      const score=loops.find(node=>node.buffer.duration>70)
      return {buses:destination.map(n=>n.gain.value), beds:loops.length, actions:actions.length,
        music:score && outputs.get(outputs.get(score)).gain.value}
    }
  })
  async function shot(key) {
    if (process.env.SHOTS) await page.screenshot({path:process.env.SHOTS+'/'+key+'.jpg',quality:85})
  }
  async function checkButtons(root,container) {
    for (const bus of ['music','world']) {
      const selector=container+' [data-audio='+bus+']'
      const usable=await root.locator(selector).evaluate(node=>{
        const r=node.getBoundingClientRect()
        return r.width>=28 && r.height>=28 &&
          node.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
      })
      assert.ok(usable,selector+' '+JSON.stringify(page.viewportSize()))
    }
  }
  // At real time a fisher can stay silent for the entire check. Tar is gathering brush.
  await page.goto(new URL('../Genesis.html?launch=watch&seed=6648',import.meta.url).href)
  await page.waitForSelector('#welcome[open]')
  assert.deepEqual(await page.evaluate(()=>levels().buses),[])
  await page.click('[data-welcome=start]')
  await page.waitForFunction(()=>levels().beds===6 && levels().actions>0 && levels().buses[1]>.8)
  const near=await page.evaluate(()=>levels())
  console.log('Close',near)
  assert.ok(near.music<.15)
  await shot('close')
  await checkButtons(page,'#tools')
  await page.click('#tools [data-audio=music]')
  await page.waitForFunction(()=>levels().buses[0]<.001 && levels().buses[1]>.7)
  await page.click('#tools [data-a=home]')
  await page.waitForFunction(()=>levels().music>.48 && levels().buses[1]<.24)
  console.log('Overview',await page.evaluate(()=>levels()))
  await shot('wide')
  for (const [width,height] of [[951,680],[1152,720],[1221,750],[1311,740],[1350,800],[1440,900],[1560,900],[375,812],[320,640],[844,390]]) {
    await page.setViewportSize({width,height})
    await page.waitForTimeout(420)
    await shot('hud'+width)
    await checkButtons(page,'#tools')
    assert.ok(await page.evaluate(()=>{
      const r=selector=>document.querySelector(selector).getBoundingClientRect()
      const a=r('#tools .glass'),b=r('#playback')
      return a.left>=b.right+4 || a.bottom<=b.top-4
    }), 'Camera and time controls separated at '+width)
  }
  await page.setViewportSize({width:375,height:812})
  await page.click('#tools [data-a=cinema]')
  await page.waitForSelector('#film:not([hidden])')
  await checkButtons(page,'#filmKeys')
  await page.waitForTimeout(1000)
  await shot('film')
  assert.equal(await page.getAttribute('#filmKeys [data-audio=music]','aria-pressed'),'false')
  await page.click('#filmKeys [data-audio=world]')
  await page.waitForFunction(()=>levels().buses.every(v=>v<.005))
  await page.waitForTimeout(300)
  await page.click('#filmKeys [data-audio=music]')
  await page.keyboard.press('Space')
  assert.equal(await page.getAttribute('#filmKeys [data-audio=music]','aria-pressed'),'true')
  await page.waitForFunction(()=>levels().buses[0]>.999 && levels().buses[1]<.001)
  await page.reload()
  await page.waitForSelector('#tools [data-audio=world]',{state:'attached'})
  assert.equal(await page.getAttribute('#tools [data-audio=world]','aria-pressed'),'false')
  await page.goto('http://127.0.0.1:'+server.address().port+'/#watch')
  const viewer=async()=>{
    await page.waitForSelector('.play iframe')
    const frame=await (await page.$('.play iframe')).contentFrame()
    await frame.waitForSelector('[data-audio=music]',{state:'attached'})
    return frame
  }
  let frame=await viewer()
  await frame.click('[data-welcome=skip]')
  await frame.click('#tools [data-audio=music]')
  await page.waitForFunction(()=>localStorage.getItem('evosim:audio:v1')==='01')
  await frame.waitForFunction(()=>levels().beds===6 && levels().buses[0]<.001)
  await page.reload()
  frame=await viewer()
  assert.equal(await frame.getAttribute('#tools [data-audio=music]','aria-pressed'),'false')
  await page.evaluate(()=>location.hash='nature')
  await page.waitForSelector('.play[data-nature] iframe')
  frame=await viewer()
  await frame.waitForSelector('#nTime')
  await page.waitForTimeout(1000)
  await shot('nature')
  await checkButtons(frame,'#nTime')
  await frame.click('#nTime [data-audio=music]')
  await page.waitForFunction(()=>localStorage.getItem('evosim:audio:v1')==='11')
  await page.goto(new URL('../Genesis.html?launch=race',import.meta.url).href)
  await page.waitForSelector('#race[open]')
  await checkButtons(page,'.raceAudio')
  await shot('match')
  assert.deepEqual(errors,[])
  console.log('Audio and sandbox preferences passed')
} finally {
  await browser.close()
  server.close()
  await app.close()
}
