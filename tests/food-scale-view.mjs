import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {application} from '../web/server.mjs'

const app=application()
const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--disable-background-networking'],
})
try{
  const path='/docs/river-food/scale.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:920}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    await page.route('**/*',route=>route.fulfill({headers,contentType:'text/html',body:res.body}))
    await page.goto('http://localhost'+path)
    const n=async s=>Number((await page.locator(s).textContent()).replaceAll(',',''))
    const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    const select=(k,v)=>page.selectOption('#'+k,v)
    assert.equal(await n('#bars .H b'),17)
    assert.equal(await n('#bars .A b'),173)
    assert.equal(await n('#census tr:first-child td:first-of-type'),2)
    assert.equal(await n('#walk tr:last-child td:first-of-type'),707)
    for(const item of await page.locator('summary').all())await item.click()
    await fit()
    assert.equal(await n('#seasons tr:first-child td:last-child'),25)
    await select('metric','8')
    assert.equal(await n('#seasons tr:first-child td:first-of-type'),3059)
    assert.equal(await n('#seasons tr:first-child td:last-child'),2726)
    await select('metric','5')
    await select('terrain','m')
    assert.equal(await n('#bars .H b'),6)
    assert.equal(await n('#bars .A b'),81)
    assert.equal(await n('#census tr:first-child td:first-of-type'),639)
    assert.equal(await n('#census tr:nth-child(2) td:first-of-type'),814)
    assert.equal(await n('#walk tr:last-child td:first-of-type'),463)
    await fit()
    if(process.env.SCALE_SCREENSHOTS)
      await page.screenshot({path:process.env.TMPDIR+'/scale-'+width+'.png',fullPage:true})
    await select('season','92')
    assert.equal(await n('#bars .A b'),40)
    assert.equal(await n('#bars .H b'),4)
    for(const season of ['0','92','184','275','365']){
      await select('season',season)
      for(const metric of ['5','6','8','9','10','11','12','13','14']){
        await select('metric',metric)
        assert.doesNotMatch(await page.locator('#bars').innerHTML(),/NaN|undefined|Infinity/)
      }
    }
    await select('site','6648')
    await page.locator('#year').press('Home')
    assert.equal(await page.locator('#when').textContent(),'2 / 200')
    const row=await page.locator('#census tr:first-child td').allTextContents()
    assert.equal(row[0],row[1])
    await page.locator('#chart').scrollIntoViewIfNeeded()
    const box=await page.locator('#chart').boundingBox()
    await page.mouse.click(box.x+box.width*.5,box.y+55)
    assert.equal(await page.locator('#when').textContent(),'101 / 200')
    for(const metric of ['10','4','6','7','8','9']){
      await select('track',metric)
      assert.doesNotMatch(await page.locator('#chart').innerHTML(),/NaN|undefined|Infinity/)
    }
    await select('terrain','i')
    assert.equal(await page.locator('#site').inputValue(),'all')
    await fit()
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Year-three budgets and 200-year forecast explorer verified at 320, 390 and 1280 px')
}finally{
  await browser.close()
  await app.close()
}
