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
  const path='/docs/river-food/dispersal.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  const csv=readFileSync(new URL('../docs/river-food/dispersal-endpoints.csv',import.meta.url),'utf8').trim().split('\n')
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
      const panel=await page.locator('#panels [aria-pressed=true]').getAttribute('value')
      const [world,rep,comparison,metric]=await Promise.all(['world','rep','compare','metric'].map(id=>page.inputValue('#'+id)))
      const y=await page.locator('#years [aria-pressed=true]').getAttribute('value')
      const [a,b]=[...comparison].map(arm=>{
        const matches=rows.filter(r=>r.panel===panel && (!world || r.seed===world) &&
          r.year===y && r.arm===arm && (!rep || r.rep===rep))
        return matches.reduce((s,r)=>s+ +r[metric],0)/matches.length
      })
      const values=await page.locator('#summary b').evaluateAll(nodes=>nodes.map(n=>Number(n.textContent.replaceAll(',',''))))
      assert.equal(values.length,3)
      for(const [j,n] of [a,b,b-a].entries())assert.ok(Math.abs(values[j]-n)<.00501)
      assert.equal(await page.isVisible('#regional'),panel==='m')
      assert.equal(await page.locator('#plot path[stroke-width]').count(),2)
      assert.ok((await page.innerText('#annual')).startsWith('Year '+y+' · '))
      assert.doesNotMatch(await page.innerText('main'),/NaN|undefined|Infinity/)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await verify()
    if(process.env.DISPERSAL_SCREENSHOTS)await page.screenshot({path:process.env.TMPDIR+'/dispersal-'+width+'.png'})
    for(const panel of ['m','h']){
      await page.locator('#panels button[value="'+panel+'"]').click()
      assert.equal(await page.locator('#world option').count(),panel==='m'?13:25)
      await page.locator('#breakdown summary').click()
      const sites=page.locator('#sites button')
      assert.equal(await sites.count(),panel==='m'?12:24)
      const seed=await sites.first().getAttribute('value')
      await sites.first().click()
      assert.equal(await page.inputValue('#world'),seed)
      await verify()
      for(const choice of (panel==='m'?['CD','CE','ED']:['AC','BC','AB'])){
        await select('compare',choice)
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
      for(const metric of await page.locator('#metric option').evaluateAll(nodes=>nodes.map(n=>n.value))){
        await select('metric',metric)
        await verify()
      }
      await page.locator('#cursor').press('Home')
      assert.match(await page.innerText('#annual'),/^Year 2 /)
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Verified paired census, filters, charts and mainland metrics at 320, 390 and 1280 px.')
}finally{
  await browser.close()
  await app.close()
}
