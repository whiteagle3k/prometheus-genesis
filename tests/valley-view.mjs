import {chromium} from 'playwright-core'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {application} from '../web/server.mjs'
const app=application(),server=app.server().listen(0,'127.0.0.1')
await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port+'/docs/river-food/valley'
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
    const columns=header.split(',')
    return lines.map(line=>{
      const cells=line.split(',')
      return Object.fromEntries(columns.map((k,i)=>[k,cells[i]]))
    })
  }
  const summary=await get('-summary'),annual=await get(''),holdout=await get('-holdout')
  assert.equal(summary.length,8)
  assert.equal(holdout.length,6)
  const res=await page.goto(host+'.html')
  assert.match(res.headers()['content-security-policy'],/sandbox/)
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:900})
    assert.equal(await page.locator('#pairs tr').count(),4)
    for(const panel of ['m0','m2'])for(const rep of ['1','2']){
      const k=panel+'.'+rep
      await page.locator('button[data-key="'+k+'"]').click()
      assert.equal(await page.locator('#world').inputValue(),k)
      const trials=summary.filter(r=>r.panel===panel && r.rep===rep)
      for(const end of [200,5000]){
        await page.selectOption('#span',String(end))
        assert.equal(await page.locator('#seek').inputValue(),String(end))
        const values=await page.locator('#values tr:first-child td:not(:first-child)').allTextContents()
        assert.deepEqual(values.map(x=>+x.replaceAll(',','')),trials.map(r=>+r['year'+end]))
        const counts=trials.map(r=>annual.find(a=>a.arm===r.arm && a.panel===panel && a.rep===rep && +a.year===Math.min(end,+r.empty||end)))
        assert.deepEqual(counts.map(a=>+a.people),trials.map(r=>+r['year'+end]))
      }
      await page.locator('#seek').press('Home')
      assert.equal(await page.locator('#year').textContent(),'0')
      for(const m of ['0','5','6','7','8','9']){
        await page.selectOption('#measure',m)
        assert.ok(!/NaN|undefined/.test(await page.locator('#plot').innerHTML()))
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
    }
    await page.reload()
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/valley-'+width+'.png',fullPage:true})
    console.log('Verified',width)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close();await app.close()}
