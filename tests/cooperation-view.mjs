import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { application } from '../web/server.mjs'

const root=new URL('../docs/cooperation/',import.meta.url)
const app=application()
const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking'],
})
async function request(href){
  const u=new URL(href,'http://localhost')
  const headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:u.pathname+u.search,headers:{host:u.host},
    socket:{remoteAddress:'127.0.0.1'}},res)
  return {status:res.statusCode,headers,body:res.body}
}
try {
  const page=await browser.newPage()
  const errors=[]
  page.setDefaultTimeout(45000)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.route(/^https?:/, async route=>{
    const url=route.request().url()
    if(new URL(url).origin!=='http://localhost')return route.abort()
    return route.fulfill(await request(url))
  })
  for(const [width,height,web] of [[1280,920,false],[375,812,true],[320,760,true]]){
    await page.setViewportSize({width,height})
    await page.goto(web?'http://localhost/docs/cooperation/index.html':new URL('index.html',root).href)
    assert.equal(await page.locator('#islands button').count(),12,errors.join('\n'))
    assert.equal(await page.inputValue('#year'),'200')
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
    assert.ok(await fits())
    assert.equal(await page.locator('#chart polyline').count(),2)
    if(web){
      for(const path of await page.locator('nav a:not(.launch)').evaluateAll(all=>all.map(el=>el.href))){
        const file=new URL(path).pathname.split('/').pop()
        const res=await request(path)
        assert.equal(res.status,200,path)
        assert.ok(readFileSync(new URL(file,root)).equals(Buffer.from(res.body)),file)
      }
    }
    assert.deepEqual(await page.locator('#rows tr:first-child td').allTextContents(),['1,080','1,127'])
    await page.locator('#year').press('Home')
    assert.equal(await page.textContent('#yr'),'Year 0')
    const first=page.locator('#rows tr:first-child td')
    assert.deepEqual(await first.allTextContents(),['864','864'])
    await page.click('#next')
    assert.equal(await page.textContent('#yr'),'Year 1')
    assert.deepEqual(await first.allTextContents(),['883','887'])
    await page.selectOption('#metric','rate')
    await page.click('#prev')
    assert.match(await page.textContent('#direction'),/No exposure/)
    await page.click('[data-seed="13883"]')
    assert.deepEqual(await first.allTextContents(),['72','72'])
    assert.equal(await page.inputValue('#seed'),'13883')
    await page.locator('#year').press('End')
    assert.ok(await fits())
    await page.selectOption('#seed','all')
    const arm=width===375?'Q':'T'
    const path=await page.getAttribute('#start'+arm,'href')
    assert.ok(path.startsWith(web?'/view/demo?':'../../Genesis.html?'))
    assert.ok(path.endsWith('study=range&seed=6648&arm='+arm))
    await page.click('#start'+arm)
    await page.locator('#world').waitFor({state:'visible'})
    await page.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
    assert.match(await page.textContent('#notice'),arm==='Q'?/6648 · Q · 15-minute harvests/:/6648 · T · Camp cooperation/)
    console.log('Verified '+arm+' at '+width+'px, '+(web?'web':'offline'))
  }
  assert.deepEqual(errors,[])
} finally {
  await app.close()
  await browser.close()
}
