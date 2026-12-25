import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { application } from '../web/server.mjs'

const root=new URL('../docs/winter-access/',import.meta.url)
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
    await page.goto(web?'http://localhost/docs/winter-access/index.html':new URL('index.html',root).href)

    assert.equal(await page.locator('#cases a').count(),12,errors.join('\n'))
    const last=process.env.PREVIEW_YEARS||'200'
    assert.equal(await page.inputValue('#year'),last)
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
    assert.ok(await fits())
    assert.equal(await page.locator('#chart polyline').count(),2)
    if(web){
      for(const path of await page.locator('nav a:not([id])').evaluateAll(all=>all.map(el=>el.href))){
        const file=new URL(path).pathname.split('/').pop()
        const res=await request(path)
        assert.equal(res.status,200,path)
        assert.ok(readFileSync(new URL(file,root)).equals(Buffer.from(res.body)),file)
      }
    }
    const first=page.locator('#rows tr:first-child td')
    const rows=readFileSync(new URL('endpoints.csv',root),'utf8').trim().split('\n')
    const header=rows.shift().split(',')
    const ends=rows.map(r=>r.split(','))
    assert.deepEqual(await first.allTextContents(),['T','W'].map(a=>ends.filter(r=>r[0]===a)
      .reduce((n,r)=>n+Number(r[header.indexOf('people')]),0).toLocaleString('en-US')))
    await page.locator('#year').press('Home')
    assert.deepEqual(await first.allTextContents(),['887','887'])
    await page.click('#next')
    assert.equal(await page.textContent('#stamp'),'Year 2')
    await page.selectOption('#metric','recovered')
    await page.locator('#year').press('End')
    await page.selectOption('#seed','8563')
    assert.ok(await fits())
    await page.click('.cta')
    await page.waitForSelector('#story',{state:'visible'})
    assert.match(await page.textContent('#who'),/Person 73/)
    assert.equal(await page.locator('#bars button').count(),30)
    assert.equal(await page.inputValue('#day'),'29')
    assert.match(await page.textContent('#food'),/Milk 0 /)
    await page.click('#prev')
    assert.equal(await page.inputValue('#day'),'28')
    await page.locator('#bars button').first().click()
    assert.equal(await page.inputValue('#day'),'0')
    assert.ok(await fits())
    await page.selectOption('#age','milk')
    assert.ok(await page.locator('#person option').count()>0)
    await page.click('nav a:first-child')
    await page.click('a[href^="8563.html"]')
    await page.selectOption('#arm','W')
    assert.ok(await page.locator('#person option').count()>=8)
    await page.selectOption('#person','18')
    assert.match(await page.textContent('#who'),/Person 18/)
    assert.ok(await fits())
    await page.click('nav a:first-child')
    const arm=width===375?'T':'W'
    const path=await page.getAttribute('#start'+arm,'href')
    assert.ok(path.startsWith(web?'/view/demo?':'../../Genesis.html?'))
    assert.ok(path.endsWith('launch=persistence&study=range&seed=6648&arm='+arm))
    await page.click('#start'+arm)
    await page.locator('#world').waitFor({state:'visible'})
    await page.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
    assert.match(await page.textContent('#notice'),arm==='W'?/6648 · W · Winter food access/:/6648 · T · Camp cooperation/)
    console.log('Verified '+arm+' at '+width+'px, '+(web?'web':'offline'))
  }
  assert.deepEqual(errors,[])
} finally {
  await app.close()
  await browser.close()
}
