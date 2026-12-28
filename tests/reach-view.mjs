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
  const path='/docs/river-food/reach.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  const csv=readFileSync(new URL('../docs/river-food/reach-endpoints.csv',import.meta.url),'utf8').trim().split('\n')
  const header=csv.shift().split(',')
  const rows=csv.map(line=>{
    const values=line.split(',')
    return Object.fromEntries(header.map((k,i)=>[k,values[i]]))
  })
  assert.equal(rows.length,648)
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:960}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    await page.route('**/*',route=>{
      if(route.request().url()==='http://localhost'+path)
        return route.fulfill({headers,contentType:'text/html',body:res.body})
      errors.push(route.request().url())
      return route.abort()
    })
    await page.goto('http://localhost'+path)
    const select=(k,v)=>page.selectOption('#'+k,v)
    const verify=async()=>{
      const [land,world,rep]=await Promise.all(['land','world','rep'].map(id=>page.inputValue('#'+id)))
      const y=await page.locator('#years [aria-pressed=true]').getAttribute('value')
      const arms=await page.inputValue('#comparison')
      const [a,b]=[...arms].map(arm=>rows.filter(r=>land.includes(r.terrain) && (!world || r.seed===world) &&
        r.year===y && r.arm===arm && (!rep || r.rep===rep)).reduce((s,r)=>s+ +r.people,0)/(rep?1:2))
      const read=await page.locator('#summary b').evaluateAll(nodes=>nodes.map(n=>Number(n.textContent.replaceAll(',',''))))
      assert.deepEqual(read,[a,b,b-a])
      assert.equal(await page.isVisible('#mainland'),land==='m')
      assert.equal(await page.locator('#lines i').count(),6)
      const annual=await page.innerText('#annual')
      assert.ok(annual.startsWith('Year '+y+' · '))
      for(const [index,n] of [a,b].entries())
        assert.ok(annual.replaceAll(',','').includes(arms[index]+' · '+n+' local'))
      assert.equal(await page.locator('#curve path[stroke-width]').count(),4)
      assert.doesNotMatch(await page.innerText('main'),/NaN|undefined|Infinity/)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await verify()
    if(process.env.REACH_SCREENSHOTS)await page.screenshot({path:process.env.TMPDIR+'/reach-'+width+'.png'})
    if(process.env.REACH_SCREENSHOTS)await page.locator('#curve').locator('..').screenshot({path:process.env.TMPDIR+'/annual-'+width+'.png'})
    for(const land of ['iv','m','i','v']){
      await select('land',land)
      assert.equal(await page.locator('#world option').count(),land.length*12+1)
      for(const y of [10,50,200]){
        await page.locator('#years button[value="'+y+'"]').click()
        await select('rep','')
        await select('world',{index:0})
        await verify()
        assert.match(await page.innerText('#interval'),/bootstrap/)
        await select('world',{index:1})
        await select('rep',y===10?'1':'2')
        await verify()
      }
    }
    await select('land','m')
    await select('rep','')
    for(const metric of ['totalPopulation','pairs','children','hungerRate','shortPct','pressurePct']){
      await select('metric',metric)
      await verify()
    }
    for(const choice of ['BC','AC','AB']){
      await select('comparison',choice)
      await verify()
      assert.match(await page.innerText('#interval'),new RegExp(choice[1]+' − '+choice[0]))
    }
    await select('secondary','outside')
    await page.locator('#cursor').press('Home')
    assert.match(await page.innerText('#annual'),/^Year 3 .* outside/)
    assert.equal(await page.locator('#marker').getAttribute('x1'),'45')
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Verified paired census, filters, charts and mainland metrics at 320, 390 and 1280 px.')
}finally{
  await browser.close()
  await app.close()
}
