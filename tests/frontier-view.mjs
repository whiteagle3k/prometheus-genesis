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
  const path='/docs/river-food/frontier.html'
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
    assert.equal(await value('a'),1)
    assert.equal(await page.locator('polyline').count(),2)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await page.selectOption('#terrain','m')
    assert.equal(await value('a'),31)
    await page.selectOption('#site','Seine')
    assert.equal(await value('a'),31)
    await page.selectOption('#variant','C')
    await page.locator('#year').press('Home')
    assert.equal(await value('a'),4*72)
    await page.selectOption('#terrain','i')
    assert.equal(await value('a'),12*72)
    assert.equal(await page.locator('#variant').inputValue(),'A')
    await page.selectOption('#site','6648')
    await page.locator('#year').press('ArrowRight')
    assert.equal(await value('a'),35)
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Frontier report passed desktop and mobile viewport checks')
}finally{
  await browser.close()
  await app.close()
}
