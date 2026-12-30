import {chromium} from 'playwright-core'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {application} from '../web/server.mjs'
const app=application(),server=app.server().listen(0,'127.0.0.1')
await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port+'/docs/river-food/apprenticeship'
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
  const annual=await get(''),chains=await get('-lines'),summary=await get('-summary')
  assert.equal(annual.length,8008)
  assert.equal(summary.length,8)
  assert.ok((await (await fetch(host+'.md')).text()).includes('Migliano'))
  const res=await page.goto(host+'.html')
  assert.match(res.headers()['content-security-policy'],/sandbox/)
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:900})
    for(const key of ['m0.1','m0.2','m2.1','m2.2']){
      const [panel,rep]=key.split('.')
      await page.locator('button[data-world="'+key+'"]').click()
      assert.equal(await page.locator('#world').inputValue(),key)
      const rows=chains.filter(r=>r.panel===panel && r.rep===rep)
      await page.locator('#link').press('End')
      assert.ok((await page.locator('#step').textContent()).includes('#'+rows.at(-1).maker))
      for(const horizon of ['200','1000']){
        await page.selectOption('#span',horizon)
        assert.equal(await page.locator('#year').inputValue(),horizon)
        for(const [m,col] of Object.entries({0:'people',2:'current',6:'repairs',10:'specialists',13:'maxRefinements'})){
          await page.selectOption('#measure',m)
          const values=await page.locator('#key strong').allTextContents()
          const expected=['A','B'].map(arm=>annual.find(r=>r.panel===panel && r.rep===rep && r.arm===arm && r.year===horizon)[col]||'—')
          assert.deepEqual(values.map(x=>x.replaceAll(',','')),expected)
          assert.ok(!/NaN|undefined/.test(await page.locator('#chart').innerHTML()))
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        }
        await page.locator('#year').press('Home')
        assert.equal(await page.locator('#when').textContent(),'0')
      }
    }
    await page.reload()
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/apprenticeship-'+width+'.png',fullPage:true})
    console.log('Verified',width)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close();await app.close()}
