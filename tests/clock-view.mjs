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
  const path='/docs/river-food/clock.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  function csv(suffix){
    const file=new URL('../docs/river-food/clock'+suffix+'.csv',import.meta.url)
    const [header,...lines]=readFileSync(file,'utf8').trim().split('\n')
    return lines.map(line=>{
      const values=line.split(',')
      return Object.fromEntries(header.split(',').map((key,i)=>[key,values[i]]))
    })
  }
  const years=csv(''),periods=csv('-windows'),quarters=csv('-seasons')
  assert.equal(years.length,396)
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
    const read=id=>page.locator('#'+id+' b').evaluateAll(nodes=>nodes.map(n=>Number(n.textContent.replaceAll(',',''))))
    const verify=async()=>{
      const [land,world,arm,time]=await Promise.all(['land','world','policy','period'].map(k=>page.inputValue('#'+k)))
      const match=r=>land.includes(r.terrain) && (!world || world===r.terrain+r.seed)
      const sum=(rows,k)=>rows.reduce((s,r)=>s+Number(r[k]),0)
      const pair=(rows,key)=>['H',arm].map(a=>sum(rows.filter(r=>match(r) && r.arm===a),key))
      const [h,a]=pair(years,'people')
      assert.deepEqual(await read('cards'),[h,a,a-h])
      assert.deepEqual(await read('balance'),['natural','netMigration','change'].map(k=>
        sum(periods.filter(r=>match(r) && r.endYear===time),k)))
      assert.equal(await page.locator('#bars button[aria-pressed=true]').count(),1)
      assert.doesNotMatch(await page.locator('main').innerText(),/NaN|undefined|Infinity/)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    }
    await verify()
    assert.match(await page.innerText('#trend'),/21 of 24/)
    assert.match(await page.innerText('#aid'),/17 of 17.*11 cases.*3 had no request/)
    if(process.env.CLOCK_SCREENSHOTS)await page.screenshot({path:process.env.TMPDIR+'/clock-'+width+'.png'})
    await page.locator('summary').click()
    for(const land of ['ivm','iv','i','v','m']){
      await select('land',land)
      assert.equal(await page.isVisible('#pressure'),land!=='m')
      assert.equal(await page.locator('#world option').count(),land.length*12+1)
      for(const arm of 'EMFBGPSTUV'){
        await select('policy',arm)
        await select('world',{index:0})
        await verify()
        await select('world',{index:1})
        await verify()
      }
    }
    await select('land','ivm')
    await select('policy','G')
    for(const world of ['i6648','m6648']){
      await select('world',world)
      assert.equal(await page.inputValue('#world'),world)
      await select('measure','people')
      for(let j=1;j<=4;j++){
        await select('period',String(j*50))
        await page.locator('#bars button').nth(j-1).click()
        const values=['H','G'].map(a=>quarters.find(r=>world===r.terrain+r.seed && r.arm===a && +r.season===j).people)
        assert.ok((await page.innerText('#season')).endsWith(values.join(' → ')))
        await verify()
      }
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Verified both clocks, populations and seasonal charts at 320, 390 and 1280 px.')
}finally{
  await browser.close()
  await app.close()
}
