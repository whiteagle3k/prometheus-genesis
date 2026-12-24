import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { application } from './server.mjs'
import { demoIsland, reconstruct } from './geminiDemo.mjs'
import { guidedTick } from './decisions.mjs'

const live=process.argv.includes('--live')
const dir=live?null:mkdtempSync(join(tmpdir(),'evosim-replay-'))
const app=dir && application({dir})
const server=app && createServer(app.request).listen(0,'127.0.0.1')
if(server) await once(server,'listening')
const host=live?'https://evosim.ai':'http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({
  executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--disable-background-networking','--enable-unsafe-swiftshader']
})
try {
  if(dir){
    assert.equal((await fetch(host+'/view/demo?launch=gemini')).status,404)
    const w=demoIsland(731)
    await guidedTick(w,{remaining:true,ask:async rows=>rows.map(r=>({pick:r.options[1],confidence:.95}))})
    const data={model:'gemini-decision-2',seed:731,record:w.living.record}
    assert.ok(reconstruct(data)?.overrides>0)
    assert.equal(reconstruct({...data,seed:123}),null)
    assert.equal(reconstruct({...data,record:{}}),null)
    writeFileSync(join(dir,'gemini-demo-v1.json'),JSON.stringify(data))
  }
  for(const [url,width,height] of [[host,1280,790],[live?'https://evosim.dev':host+'/dev',390,795]]){
    const page=await browser.newPage({viewport:{width,height}})
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    await page.goto(url)
    await page.locator('a[href="#gemini"]').first().click()
    const frame=page.frameLocator('iframe')
    const entry=frame.locator('.decisionRow').filter({hasText:'Gemini Decision 2'}).first()
    await entry.waitFor({timeout:15000})
    const at=(await entry.getAttribute('data-a')).split(':')[2]
    assert.equal(await frame.locator('#seek').inputValue(),at)
    console.log(width,await page.locator('.play small').innerText(),await entry.innerText())
    await frame.locator('#panel [data-a=close]').first().click()
    await frame.locator('[data-a=latest]:visible').first().click()
    await frame.locator('#progressButton').click()
    await frame.locator('.worldChanges button').filter({hasText:'Gemini Decision 2'}).first().click()
    await entry.waitFor()
    assert.deepEqual(errors,[])
    await page.close()
  }
} finally {
  await browser.close()
  server?.close()
  await app?.close()
  if(dir) rmSync(dir,{recursive:true,force:true})
}
