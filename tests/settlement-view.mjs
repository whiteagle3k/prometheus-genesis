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
  const path='/docs/river-food/settlement.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  const csv=readFileSync(new URL('../docs/river-food/settlement-summary.csv',import.meta.url),'utf8').trim().split('\n')
  const header=csv.shift().split(',')
  const rows=csv.map(line=>{
    const values=line.split(',')
    return Object.fromEntries(header.map((k,i)=>[k,values[i]]))
  })
  assert.equal(rows.length,12)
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
    const cards=async()=>(await page.locator('#values strong').allTextContents()).map(s=>Number(s.replaceAll(',','')))
    for(const panel of ['R72','S150','L72'])for(const rep of ['1','2']){
      await select('panel',panel)
      await select('rep',rep)
      const group=rows.filter(r=>r.panel===panel && r.rep===rep)
      assert.equal(await page.locator('#tiles article').count(),8)
      await page.locator('#end').click()
      for(const [k,name] of ['people','occupied','active','children','women','men','pairs','hungerDeaths','births','deaths','arrivals','colonies','scouts','splits','crossPairs'].entries()){
        await select('metric',String(k))
        assert.deepEqual(await cards(),group.map(r=>+r[name]))
        await fits()
      }
      for(const span of ['25','50','100']){
        await select('span',span)
        await fits()
      }
      await page.locator('#opening').click()
      assert.equal(await page.locator('#year').inputValue(),'1')
      await page.locator('#chart').click()
      assert.ok(+await page.locator('#year').inputValue()>1)
      await page.locator('#late').click()
      assert.equal(await page.locator('#year').inputValue(),group[1].lastBirth)
      if(+group[1].colonies){
        await select('metric','11')
        await page.locator('#land').click()
        assert.ok((await cards())[1]>0)
      }else assert.ok(await page.locator('#land').isDisabled())
    }
    assert.deepEqual(errors,[])
    console.log('Verified',width)
    await page.close()
  }
}finally{await browser.close();await app.close()}
