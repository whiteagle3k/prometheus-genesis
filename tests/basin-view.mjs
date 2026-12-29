import {chromium} from 'playwright-core'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {application} from '../web/server.mjs'
const app=application(),server=app.server().listen(0,'127.0.0.1')
await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port+'/docs/river-food/basin'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',resp=>{if(resp.status()>=400)errors.push(resp.url())})
  const get=async suffix=>{
    const res=await fetch(host+suffix+'.csv')
    assert.equal(res.status,200)
    const [header,...lines]=(await res.text()).trim().split('\n')
    return lines.map(line=>Object.fromEntries(header.split(',').map((k,i)=>[k,line.split(',')[i]])))
  }
  const summary=await get('-summary'),annual=await get(''),replay=await get('-replay')
  assert.equal(summary.length,60)
  assert.equal(replay.length,40)
  const feeding=await get('-feeding')
  assert.equal(feeding.length,24)
  await page.goto(host+'.html')
  const select=(id,v)=>page.selectOption('#'+id,v)
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:900})
    for(const panel of ['m0','m2','m1','m3'])for(const rep of ['1','2']){
      await select('valley',panel)
      await select('rep',rep)
      const trials=summary.filter(r=>r.panel===panel && r.rep===rep)
      const group=trials.filter(r=>'DLZWM'.includes(r.arm))
      const split=['m0','m2'].includes(panel)
      assert.equal(await page.locator('#separate').isVisible(),split)
      assert.deepEqual(await page.locator('#limits tr').evaluateAll(rows=>rows.map(r=>[...r.cells].slice(1).map(c=>c.textContent))),
        split?['Y','H','T','Z'].map(k=>{
          const row=trials.find(x=>x.arm===k)
          return [row.centreHunger3,row.bankHunger3,row.year200]
        }):[])
      assert.deepEqual(await page.locator('#milk td:last-child').allTextContents(),['D','W','F'].map(k=>trials.find(x=>x.arm===k).year200))
      assert.equal(group.length,5)
      const end=group[0].horizon
      await select('span',end)
      await page.locator('#seek').press('End')
      assert.equal(await page.locator('#seek').inputValue(),end)
      const values=await page.locator('#rows tr').evaluateAll(rows=>rows.map(r=>[...r.cells].slice(1).map(c=>Number(c.textContent.replaceAll(',','')))))
      assert.deepEqual(values,group.map(row=>{
        const found=annual.find(r=>r.panel===panel && r.rep===rep && r.arm===row.arm && r.year===(row.firstEmpty||end))
        assert.ok(found)
        return ['people','outside','pairs','hungerDeaths'].map(k=>Number(found[k]))
      }))
      for(const pressure of ['observed','extra']){
        await select('load',pressure)
        const err=await page.locator('#replay tr td:nth-child(2)').allTextContents()
        assert.deepEqual(err,replay.filter(r=>r.panel===panel && r.load===pressure).map(r=>(100*r.error/r.observed).toFixed(2)+'%'))
      }
      await select('measure','7')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await page.reload()
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/basin-'+width+'.png',fullPage:true})
    console.log('Verified',width)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close();await app.close()}
