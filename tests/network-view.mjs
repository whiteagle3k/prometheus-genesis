import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {application} from '../web/server.mjs'

const app=application()
const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--disable-background-networking'],
})
try{
  const path='/docs/river-food/network.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  const [header,...lines]=readFileSync(new URL('../docs/river-food/network.csv',import.meta.url),'utf8').trim().split('\n')
  const ids=header.split(',')
  const rows=lines.map(r=>r.split(','))
  const total=(land,world,arm,year,key)=>rows.reduce((s,r)=>s+(
    land.includes(r[0]) && (!world || world===r[2]) && arm===r[3] && Number(r[4])===year ?
      Number(r[ids.indexOf(key)]) : 0),0)
  assert.equal(rows.length,35820)
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:960}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    await page.route('**/*',route=>route.fulfill({headers,contentType:'text/html',body:res.body}))
    await page.goto('http://localhost'+path)
    const select=(k,v)=>page.selectOption('#'+k,v)
    const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    const verify=async(land,world,mode,y,metric)=>{
      const [a,b]=mode.split('').map(arm=>total(land,world,arm,y,metric))
      const read=await page.locator('#cards b').evaluateAll(nodes=>nodes.map(n=>Number(n.textContent.replaceAll(',',''))))
      assert.deepEqual(read,[a,b,b-a])
      assert.deepEqual(await page.locator('#holdout thead th').allTextContents(),['Year 3','H',...mode])
      assert.equal(await page.locator('#yearLabel').textContent(),String(y))
      assert.equal(await page.locator('#plot polyline').count(),2)
      await fit()
    }
    await verify('iv','','AE',200,'people')
    if(process.env.NETWORK_SCREENSHOTS)await page.screenshot({path:process.env.TMPDIR+'/network-'+width+'.png'})
    for(const block of await page.locator('details').all())if(!await block.evaluate(d=>d.open))await block.locator('summary').click()
    for(const land of ['iv','m','i','v']){
      await select('land',land)
      assert.equal(await page.locator('#world option').count(),land==='iv'?25:13)
      for(const mode of ['AE','BE','AB','AC','CD','DB','CB']){
        await select('mode',mode)
        for(const [index,y,metric] of [[0,2,'trout'],[0,100,'people'],[1,200,'pairs'],[1,3,'grayling']]){
          await select('world',{index})
          const seed=await page.locator('#world').inputValue()
          await select('metric',metric)
          await page.locator('#jump button[value="'+y+'"]').click()
          await verify(land,seed,mode,y,metric)
        }
        assert.doesNotMatch(await page.locator('main').innerText(),/NaN|undefined|Infinity/)
      }
    }
    await select('land','i')
    await select('world','731')
    await select('mode','AB')
    await select('metric','people')
    await page.locator('#year').press('End')
    await verify('i','731','AB',200,'people')
    assert.match(await page.locator('#events').innerText(),/Early mergers/)
    assert.equal(await page.locator('#holdout tbody tr').count(),5)
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Verified network study under sandbox CSP at 320, 390 and 1280 px.')
}finally{
  await browser.close()
  await app.close()
}
