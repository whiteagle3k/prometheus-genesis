import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFileSync} from 'node:fs'
import {application} from '../web/server.mjs'

const file=process.argv[2]
const app=application()
const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--disable-background-networking'],
})
try{
  const path='/docs/river-food/logistics.html'
  const headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  if(!file){
    await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
    assert.equal(res.statusCode,200)
    assert.match(headers['Content-Security-Policy'],/sandbox/)
  }
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:920}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    await page.route('**/*',route=>route.fulfill({headers,contentType:'text/html',body:file?readFileSync(file):res.body}))
    await page.goto('http://localhost'+path)
    const cell=async selector=>Number((await page.locator(selector).textContent()).replaceAll(',',''))
    const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    const deaths=()=>cell('#loss .A strong')
    assert.equal(await deaths(),184)
    assert.equal(await cell('#loss .B strong'),32)
    assert.equal(await cell('#check tr:last-child td:nth-child(3)'),173)
    assert.equal(await cell('#check tr:last-child td:nth-child(2)'),17)
    assert.equal(await cell('#rates tr:last-child td:last-child'),15.4)
    for(const item of await page.locator('summary').all())await item.click()
    await fit()
    await page.selectOption('#terrain','m')
    assert.equal(await deaths(),247)
    await page.selectOption('#period','year')
    assert.equal(await deaths(),254)
    assert.equal(await cell('#loss .C strong'),25)
    assert.equal(await cell('#loss .B strong'),22)
    assert.equal(await cell('#loss .F strong'),16)
    assert.equal(await cell('#check tr:last-child td:nth-child(3)'),81)
    assert.equal(await cell('#check tr:last-child td:nth-child(2)'),6)
    assert.equal(await cell('#rates tr:last-child td:last-child'),6.7)
    assert.equal(await cell('#supply tr:first-child td:first-of-type'),205)
    assert.equal(await cell('#results tr:first-child td:first-of-type'),195)
    assert.equal(await cell('#results tr:last-child td:first-of-type'),402)
    assert.equal(await cell('#results tr:last-child td:last-child'),814)
    assert.equal(await cell('#results tr:first-child td:last-child'),639)
    await fit()
    if(process.env.LOGISTICS_SCREENSHOTS)
      await page.screenshot({path:process.env.TMPDIR+'/supply-'+width+'.png',fullPage:true})
    await page.locator('#year').press('Home')
    assert.equal(await page.locator('#when').textContent(),'2 / 200')
    const row=()=>page.locator('#results tr:first-child td').allTextContents()
    assert.equal((await row())[0],'205')
    await page.selectOption('#compare','repeat')
    const pair=await row()
    assert.equal(pair.length,2)
    assert.equal(pair[0],pair[1])
    await page.locator('#chart').scrollIntoViewIfNeeded()
    const box=await page.locator('#chart').boundingBox()
    await page.mouse.click(box.x+box.width*.5,box.y+30)
    assert.equal(await page.locator('#when').textContent(),'101 / 200')
    await page.selectOption('#site','6648')
    for(const compare of ['early','late','carry','main']){
      await page.selectOption('#compare',compare)
      await page.locator('#year').press('End')
      assert.equal(await page.locator('#when').textContent(),'200 / 200')
      for(const metric of ['0','1','2','3','4','5','6','7']){
        await page.selectOption('#metric',metric)
        assert.doesNotMatch(await page.locator('#chart').innerHTML(),/NaN|undefined|Infinity/)
      }
      await fit()
    }
    await page.selectOption('#terrain','i')
    assert.equal(await deaths(),232)
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Food logistics report passed desktop and mobile viewport checks')
}finally{
  await browser.close()
  await app.close()
}
