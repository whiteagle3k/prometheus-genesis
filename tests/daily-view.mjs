import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {application} from '../web/server.mjs'

const app=application()
const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--disable-background-networking'],
})
try{
  const path='/docs/river-food/daily.html',headers={}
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
    assert.equal(await n('#counts tr:nth-child(5) td:first-of-type'),504)
    for(const item of await page.locator('summary').all())await item.click()
    for(const k of ['i','v','m']){
      await select('terrain',k)
      const modes=k==='m'?['AB','AT','TB']:['AB','AT','TB','BC']
      assert.equal(await page.locator('#effect option').count(),modes.length)
      for(const mode of modes){
        await select('effect',mode)
        assert.equal(await page.locator('#world option').count(),mode==='BC'?7:13)
        for(const span of ['50','100','150','200','all','late']){
          await select('period',span)
          assert.doesNotMatch(await page.locator('main').innerText(),/NaN|undefined|Infinity/)
          const flows=await page.locator('#flows tbody tr').evaluateAll(rows=>rows.map(r=>Number(r.cells[2].innerText.replaceAll(',',''))))
          assert.equal(flows[0]+flows[1]-flows[2]+flows[3]-flows[4],flows[5])
          if(mode==='BC')assert.equal(flows[3],flows[4])
        }
        await fit()
        if(mode==='AB')assert.equal(await n('#checks tr:first-child td:first-of-type'),{i:17,v:3,m:6}[k])
        await page.selectOption('#world',{index:1})
        assert.equal(await page.locator('#chart circle').count(),10)
        assert.match(await page.locator('#uncertainty').innerText(),/selected/)
        await fit()
      }
    }
    if(process.env.DAILY_SCREENSHOTS){
      await select('terrain','v')
      await select('effect','BC')
      await page.screenshot({path:process.env.TMPDIR+'/daily-'+width+'.png',fullPage:true})
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Checked daily delivery explorer and paired island flows verified at 320, 390 and 1280 px')
}finally{
  await browser.close()
  await app.close()
}
