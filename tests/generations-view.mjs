import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {application} from '../web/server.mjs'

const app=application()
const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--disable-background-networking'],
})
try{
  const path='/docs/river-food/generations.html',headers={}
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
    assert.equal(await n('#census tr:nth-child(5) td:first-of-type'),366)
    for(const item of await page.locator('summary').all())await item.click()
    for(const k of ['i','v','m']){
      await select('terrain',k)
      assert.equal(await page.locator('#world option').count(),13)
      if(k==='m')assert.equal(await n('#census tr:nth-child(5) td:first-of-type'),1068)
      for(const arm of ['F','K','B']){
        await select('trial',arm)
        for(const span of ['50','100','150','200','all','late']){
          await select('period',span)
          assert.doesNotMatch(await page.locator('main').innerText(),/NaN|undefined|Infinity/)
          const flows=await page.locator('#flows tbody tr').evaluateAll(rows=>rows.map(r=>Number(r.cells[2].innerText.replaceAll(',',''))))
          assert.equal(flows.slice(4,8).reduce((a,b)=>a+b),flows[2])
          assert.equal(flows[0]+flows[1]-flows[2]+flows[8]-flows[9],flows[10])
        }
      }
      await fit()
      await page.selectOption('#world',{index:1})
      assert.equal(await page.locator('#chart circle').count(),10)
      assert.match(await page.locator('#interval').innerText(),/this world/)
      await fit()
    }
    if(process.env.GENERATIONS_SCREENSHOTS)
      await page.screenshot({path:process.env.TMPDIR+'/generations-'+width+'.png',fullPage:true})
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Three panels and 200-year family and food explorer verified at 320, 390 and 1280 px')
}finally{
  await browser.close()
  await app.close()
}
