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
  const path='/docs/river-food/archipelago.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  const csv=readFileSync(new URL('../docs/river-food/archipelago-summary.csv',import.meta.url),'utf8').trim().split('\n')
  const header=csv.shift().split(',')
  const rows=csv.map(line=>{
    const values=line.split(',')
    return Object.fromEntries(header.map((k,i)=>[k,values[i]]))
  })
  assert.equal(rows.length,20)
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
    const select=(id,v)=>page.selectOption('#'+id,v)
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    const cards=async()=>(await page.locator('#cards b').allTextContents()).map(s=>Number(s.replaceAll(',','')))
    for(const end of ['1000','5000']){
      await select('end',end)
      for(const rep of ['1','2']){
        await select('rep',rep)
        const panel=rows.filter(r=>r.rep===rep && r.horizon===end)
        for(const k of ['active','occupied','people','pairs','children','hungerDeaths','arrivals','families','visits','loadDeaths','doubleBirths']){
          await select('metric',k)
          assert.deepEqual(await cards(),panel.map(r=>+r[k]))
          await fits()
        }
        for(const r of panel){
          await select('panel',r.panel)
          const alive=await page.locator('#tiles b').allTextContents()
          assert.equal(alive.length,8)
          assert.equal(alive.reduce((n,s)=>n+parseInt(s),0),+r.people)
          assert.equal(await page.locator('#tiles .active').count(),+r.active)
          await fits()
        }
        await page.locator('#opening').click()
        assert.equal(await page.locator('#year').inputValue(),'1')
        await page.locator('#plot').click()
        assert.ok(+await page.locator('#year').inputValue()>1)
        await page.locator('#last').click()
        assert.equal(await page.locator('#year').inputValue(),end)
        await select('metric','active')
        if(process.env.ARCH_SCREENSHOTS && rep==='1')
          await page.screenshot({path:process.env.ARCH_SCREENSHOTS+'/sea-'+width+'-'+end+'.png',fullPage:true})
      }
    }
    await page.locator('#year').press('Home')
    await select('metric','people')
    assert.deepEqual(await cards(),rows.filter(r=>r.rep==='2' && r.horizon==='5000').map(r=>8*Number(r.panel.slice(1))))
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Verified both horizons, all 20 histories and island totals at 320, 390 and 1280 px.')
}finally{
  await browser.close()
  await app.close()
}
