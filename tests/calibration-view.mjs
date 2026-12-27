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
  const path='/docs/river-food/calibration.html'
  const headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  if(!file){
    await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
    assert.equal(res.statusCode,200)
    assert.match(headers['Content-Security-Policy'],/sandbox/)
  }
  for(const width of [390,1280]){
    const page=await browser.newPage({viewport:{width,height:920}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    await page.route('**/*',route=>route.fulfill({headers,contentType:'text/html',body:file?readFileSync(file):res.body}))
    await page.goto('http://localhost'+path)
    const value=async id=>Number(await page.locator('#'+id).textContent())
    const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    assert.equal(await value('observed'),512)
    assert.equal(await value('control'),605)
    assert.match(await page.locator('#warning').textContent(),/of 4 occupied/)
    assert.equal((await page.locator('#residents').getAttribute('d')).split('L').length,199)
    await fit()
    await page.selectOption('#terrain','m')
    assert.equal(await value('observed'),205)
    assert.equal(await value('control'),404)
    await page.selectOption('#arm','J')
    await page.locator('#spring summary').click()
    assert.deepEqual(await page.locator('#returns tr:nth-child(3) td').allTextContents(),['84','555','217'])
    assert.match(await page.locator('#nearby').textContent(),/226 cases/)
    await fit()
    await page.locator('#year').press('Home')
    assert.equal(await page.locator('#when').textContent(),'2 / 200')
    assert.equal(await page.locator('#cursor').getAttribute('d'),'M0 0v132')
    assert.deepEqual(await page.locator('#results tr:first-child td').allTextContents(),['205','205','205'])
    await page.locator('#year').press('End')
    assert.equal(await page.locator('#results tr:first-child td').first().textContent(),'466')
    await page.selectOption('#site','0')
    for(const arm of ['C','D','E','F','H','J','B']){
      await page.selectOption('#arm',arm)
      await page.selectOption('#measure','underThreeHunger')
      assert.ok(Number.isFinite(await value('forecast')))
      assert.ok(await page.locator('#note').textContent())
      assert.equal(await page.locator('#series').textContent(),arm+' · Residents')
      await fit()
    }
    await page.selectOption('#terrain','i')
    await page.selectOption('#site',{label:'Island 13883'})
    assert.match(await page.locator('#warning').textContent(),/7 residents, 0 under 18. No potential pair/)
    await page.selectOption('#site','all')
    await page.selectOption('#measure','gameKcal')
    assert.ok(await value('observed')>0)
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Calibration report passed desktop and mobile viewport checks')
}finally{
  await browser.close()
  await app.close()
}
