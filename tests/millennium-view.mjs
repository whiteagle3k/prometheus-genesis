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
  const path='/docs/river-food/millennium.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  const csv=readFileSync(new URL('../docs/river-food/millennium-checkpoints.csv',import.meta.url),'utf8').trim().split('\n')
  const header=csv.shift().split(',')
  const rows=csv.map(line=>{
    const values=line.split(',')
    return Object.fromEntries(header.map((k,i)=>[k,values[i]]))
  })
  assert.equal(rows.length,132)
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
    for(const seed of new Set(rows.map(r=>r.seed))){
      await select('world',seed)
      for(const rep of ['1','2']){
        await select('rep',rep)
        const pair=rows.filter(r=>r.seed===seed && r.rep===rep)
        const mainland=pair[0].policy==='D'
        assert.equal(await page.isVisible('#spatial'),mainland)
        for(const arm of (mainland?['after','area1000']:['after'])){
          if(mainland)await select('arm',arm)
          for(const y of [10,50,200,500,750,1000]){
            await page.getByRole('button',{name:String(y),exact:true}).click()
            const selected=pair.filter(r=>r.year===String(y))
            const [a,b]=['before',arm].map(stage=>selected.find(r=>r.stage===stage))
            const metric=mainland && y===500?'frontierKm':'totalPopulation'
            await select('metric',metric)
            const cards=await page.locator('#summary b').allTextContents()
            for(const [j,n] of [+a[metric],+b[metric],b[metric]-a[metric]].entries()){
              assert.ok(Math.abs(Number(cards[j].replaceAll(',',''))-n)<=.051)
            }
            if(mainland){
              const sums=await page.locator('#maps svg').evaluateAll(nodes=>nodes.map(node=>
                [...node.querySelectorAll('title')].reduce((s,c)=>s+parseInt(c.textContent),0)))
              assert.deepEqual(sums,[+a.outside,+b.outside])
            }
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
            assert.doesNotMatch(await page.innerText('main'),/undefined|NaN|Infinity/)
          }
        }
        if(process.env.MILLENNIUM_SCREENSHOTS && seed==='6648' && rep==='1')
          await page.screenshot({path:process.env.TMPDIR+'/millennium-'+width+'.png',fullPage:true})
        await page.locator('#cursor').press('Home')
        assert.equal(await page.innerText('#year'),'Year 2')
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Verified maps and matched censuses at 320, 390 and 1280 px.')
}finally{
  await browser.close()
  await app.close()
}
