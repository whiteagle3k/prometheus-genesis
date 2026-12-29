import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {application} from '../web/server.mjs'
const app=application(),server=app.server().listen(0,'127.0.0.1')
await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking']})
try{
  const path='/docs/river-food/factors'
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',resp=>{if(resp.status()>=400)errors.push(resp.url())})
  const get=async p=>{
    const res=await fetch(host+path+p)
    assert.equal(res.status,200)
    const s=await res.text()
    assert.equal(s,readFileSync(new URL('..'+path+p,import.meta.url),'utf8'))
    return s.trim().split('\n')
  }
  for(const [suffix,rows] of [['',9648],['-audit',30],['-follow',10],['-summary',48],['-holdout',40]]){
    assert.equal((await get(suffix+'.csv')).length,rows+1)
  }
  const [header,...records]=await get('-summary.csv')
  const rows=records.map(line=>Object.fromEntries(header.split(',').map((k,i)=>[k,line.split(',')[i]])))
  const select=(id,v)=>page.selectOption('#'+id,v)
  await page.goto(host+path+'.html')
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:900})
    for(const panel of ['R72','m0','m2'])for(const rep of ['1','2']){
      await select('panel',panel)
      await select('rep',rep)
      const group=rows.filter(r=>r.panel===panel && r.rep===rep)
      const table=await page.locator('#cases tr').evaluateAll(list=>list.map(el=>[...el.cells].slice(1).map(td=>Number(td.textContent.replaceAll(',','')))))
      assert.deepEqual(table,group.map(r=>[+r.people,+r.pairs,+r.births,+r.hungerDeaths]))
      for(const row of group.slice(1)){
        await page.locator('[data-arm="'+row.arm+'"]').click()
        await select('metric','4')
        assert.equal(await page.locator('#case').textContent(),row.arm+' · '+Number(row.trips).toLocaleString('en-US'))
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
    }
    await page.locator('#chart').click()
    assert.equal(await page.locator('#seek').inputValue(),'100')
    await page.locator('#seek').press('End')
    await select('metric','0')
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/report-'+width+'.png'})
    console.log('Verified',width)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close();await app.close()}
