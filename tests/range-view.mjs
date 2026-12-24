import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { application } from '../web/server.mjs'

const root=new URL('../docs/range/',import.meta.url)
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
    await page.goto(web?'http://localhost/docs/range/index.html':new URL('index.html',root).href)
    assert.equal(await page.locator('#place option').count(),3,errors.join('\n'))
    assert.equal(await page.getAttribute('#year','max'),'200')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    assert.equal(await page.locator('#chart polyline').count(),2)
    if(web){
      for(const path of await page.locator('nav a').evaluateAll(all=>all.map(el=>el.href))){
        const file=new URL(path).pathname.split('/').pop()
        const res=await request(path)
        assert.equal(res.status,200,path)
        assert.ok(readFileSync(new URL(file,root)).equals(Buffer.from(res.body)),file)
      }
    }
    await page.selectOption('#place','6648')
    const opening=await page.textContent('#food')
    await page.selectOption('#radius','0')
    assert.notEqual(await page.textContent('#food'),opening)
    await page.selectOption('#radius','1')
    assert.equal(await page.textContent('#food'),opening)
    assert.match(await page.textContent('#detail'),/12 people moved 6.3 km in 16 hours/)
    await page.click('#after')
    assert.match(await page.textContent('#detail'),/Return trip/)
    await page.click('#prior')
    await page.selectOption('#camp','2')
    await page.click('#all')
    assert.equal(await page.textContent('#all'),'Show this year')
    await page.click('#next')
    assert.equal(await page.inputValue('#year'),'2')
    await page.click('#back')
    for(const arm of ['A','B']){
      await page.selectOption('#arm',arm)
      assert.equal(await page.locator('#place option').count(),12)
      assert.equal(await page.inputValue('#place'),'6648')
      await page.locator('#year').evaluate(e=>{
        e.value=5
        e.dispatchEvent(new Event('input',{bubbles:true}))
      })
      const values=await page.locator('#results tr').allTextContents()
      assert.match(values[0],/^A40612\/1255819.90$/)
      assert.match(values[1],/^B76612\/122055.05$/)
      await page.locator('#year').press('End')
      assert.equal(await page.inputValue('#year'),'200')
      assert.ok(await page.isDisabled('#next'))
      const final=await page.locator('#results tr').allTextContents()
      assert.match(final[0],/^A00\/129434.89$/)
      assert.match(final[1],/^B62212\/121,?8591.52$/)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    assert.equal(await page.locator('#follow tr').count(),7)
    assert.equal(await page.inputValue('#group'),'13883-1')
    assert.match(await page.textContent('#incident'),/Person 36/)
    assert.equal(await page.textContent('#position'),'Loss 1 of 16')
    assert.match(await page.textContent('#ration'),/247,690/)
    assert.equal(await page.textContent('#supply'),'0 kcal')
    assert.equal(await page.textContent('#wild'),'25,185 kcal')
    for(let i=0;i<9;i++)await page.click('#later')
    assert.match(await page.textContent('#counts'),/6 other residents, including 0 adults/)
    assert.match(await page.textContent('#workforce'),/too young to gather/)
    await page.click('#earlier')
    assert.match(await page.textContent('#incident'),/Person 21/)
    await page.selectOption('#group','13883-4')
    assert.equal(await page.textContent('#supply'),'377,054 kcal')
    assert.ok(await page.isDisabled('#later'))
    await page.selectOption('#rule','H')
    await page.selectOption('#group','13883-1')
    assert.equal(await page.textContent('#position'),'Loss 1 of 6')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.selectOption('#followYear','5')
    await page.selectOption('#followSeed','4943')
    assert.match(await page.getAttribute('#followLaunch','href'),/study=range&seed=4943&arm=Q/)
    if(width===320){
      await page.click('#followLaunch')
      await page.locator('#world').waitFor({state:'visible'})
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
      assert.match(await page.textContent('#notice'),/4943 · Q · 15-minute harvests/)
    }else{
      if(web)await page.selectOption('#arm','C')
      const url=new URL(await page.locator('#launch').evaluate(el=>el.href))
      assert.ok(url.pathname.endsWith(web?'/view/demo':'/Genesis.html'))
      await page.click('#launch')
      await page.locator('#world').waitFor({state:'visible'})
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
      assert.match(await page.textContent('#notice'),web?/6648 · C · Mainland window/:/6648 · B · Larger island/)
    }
    console.log('Verified migration map at '+width+'px, '+(web?'web':'offline'))
  }
  assert.deepEqual(errors,[])
} finally {
  await app.close()
  await browser.close()
}
