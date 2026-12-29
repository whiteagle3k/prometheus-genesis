import {chromium} from 'playwright-core'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {application} from '../web/server.mjs'
const app=application(),server=app.server().listen(0,'127.0.0.1')
await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port+'/docs/river-food/craft'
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
  const annual=await get(''),chains=await get('-chains')
  assert.equal(annual.length,201*8+1001*2)
  assert.ok((await (await fetch(host+'.md')).text()).includes('Migliano'))
  const res=await page.goto(host+'.html')
  assert.match(res.headers()['content-security-policy'],/sandbox/)
  for(const width of [320,390,1280]){
    await page.setViewportSize({width,height:900})
    for(const record of ['deepest','longest']){
      await page.selectOption('#record',record)
      const rows=chains.filter(r=>r.record===record)
      await page.locator('#link').press('End')
      assert.ok((await page.locator('#step').textContent()).includes('#'+rows.at(-1).learner))
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    for(const key of await page.locator('#world option').evaluateAll(nodes=>nodes.map(n=>n.value))){
      await page.selectOption('#world',key)
      const [panel,rep,horizon]=key.split('.')
      await page.locator('#year').press('End')
      assert.equal(await page.locator('#year').inputValue(),horizon)
      for(const m of ['0','2','6','11','12']){
        await page.selectOption('#measure',m)
        const values=await page.locator('#key strong').allTextContents()
        const column={0:'people',2:'current',6:'afterFounder',11:'uses',12:'centre'}[m]
        const expect=['J','I'].map(arm=>+annual.find(r=>r.panel===panel && r.rep===rep && r.horizon===horizon && r.arm===arm && r.year===horizon)[column])
        assert.deepEqual(values.map(x=>+x.replaceAll(',','')),expect)
        assert.ok(!/NaN|undefined/.test(await page.locator('#chart').innerHTML()))
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
      await page.locator('#year').press('Home')
      assert.equal(await page.locator('#when').textContent(),'0')
    }
    await page.reload()
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/craft-'+width+'.png',fullPage:true})
    console.log('Verified',width)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close();await app.close()}
