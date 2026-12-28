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
  const path='/docs/river-food/rounds.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  const csv=readFileSync(new URL('../docs/river-food/rounds-summary.csv',import.meta.url),'utf8').trim().split('\n')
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
    const cards=async()=>(await page.locator('.labels #C,.labels #D').allTextContents()).map(s=>Number(s.replaceAll(',','')))
    const click=id=>page.locator('#'+id).click()
    const year=()=>page.locator('#year').inputValue()
    for(const panel of ['R72','S150','L72','m0','m2'])for(const rep of ['1','2']){
      const mainland=panel.startsWith('m')
      await select('panel',panel)
      await select('rep',rep)
      const group=rows.filter(r=>r.panel===panel && r.rep===rep)
      const d=group[1]
      assert.equal(await page.locator('#renewal').isVisible(),mainland)
      await click('finish')
      assert.equal(await year(),'5000')
      const metrics=['people','occupied','pairs','children','births','deaths','hungerDeaths','camps','mergers','seasonMoves','seasonReturns','earlyMergers','extraMeetings','extraUnions','outside','frontier','intoCentre','outOfCentre','opens']
      for(const [k,name] of metrics.entries()){
        if(mainland?k===1:k>=14)continue
        await select('metric',String(k))
        assert.deepEqual(await cards(),group.map(r=>+r[name]),panel+' '+rep+' '+name)
        await fits()
      }
      for(const span of ['25','50','100']){
        await select('span',span)
        await fits()
      }
      await click('opening')
      assert.equal(await year(),'1')
      await click('zoom')
      await click('chart')
      assert.ok(+await year()>1)
      await click('birth')
      assert.equal(await year(),d.lastBirth)
      if(mainland?+d.firstFrontier:+d.seasonReturns){
        await select('metric','10')
        await click('move')
        if(mainland)assert.equal(await year(),d.firstFrontier)
        else assert.ok((await cards())[1]>0)
      }else assert.ok(await page.locator('#move').isDisabled())
      await fits()
    }
    assert.equal(await page.locator('#all button').count(),10)
    await page.locator('#all button[value="R72.1"]').click()
    assert.equal(await year(),'200')
    assert.deepEqual(await cards(),rows.filter(r=>r.panel==='R72' && r.rep==='1').map(r=>+r.y200))
    await fits()
    assert.deepEqual(errors,[])
    console.log('Verified',width)
    await page.close()
  }
}finally{await browser.close();await app.close()}
