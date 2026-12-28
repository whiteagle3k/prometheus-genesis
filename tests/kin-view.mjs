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
  const path='/docs/river-food/kin.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  const csv=readFileSync(new URL('../docs/river-food/kin-endpoints.csv',import.meta.url),'utf8').trim().split('\n')
  const header=csv.shift().split(',')
  const rows=csv.map(line=>{
    const values=line.split(',')
    return Object.fromEntries(header.map((k,i)=>[k,values[i]]))
  })
  assert.equal(rows.length,320)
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
    const cards=async()=> (await page.locator('#summary b').allTextContents()).map(v=>Number(v.replaceAll(',','').replace('%','')))
    const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    const expected=(sample,f)=>[...'ABCD'].map(a=>f(sample.filter(r=>r.arm===a)))
    const end=rows.filter(r=>r.year==='500')
    assert.deepEqual(await cards(),expected(end,g=>g.filter(r=>+r.people).length))
    await fits()
    if(process.env.KIN_SCREENSHOTS)await page.screenshot({path:process.env.KIN_SCREENSHOTS+'/kin-'+width+'.png'})
    for(const k of ['ancestry','copies','blocked']){
      await select('metric',k)
      const values=await cards()
      const targets=expected(end,g=>{
        const sum=field=>g.reduce((s,r)=>s+Number(r[field]),0)
        if(k==='blocked')return 100*sum('kinBlockedDays')/(sum('eligibleDays')-sum('pairedDays'))
        return 100*sum(k==='ancestry'?'sumF':'doubleBirths')/sum('observedBirths')
      })
      targets.forEach((v,i)=>assert.ok(Math.abs(values[i]-v)<.0051))
      await fits()
    }
    await page.getByRole('button',{name:'2',exact:true}).click()
    assert.deepEqual(await page.locator('#summary b').allTextContents(),Array(4).fill('—'))
    for(const seed of new Set(rows.map(r=>r.seed))){
      await select('world',seed)
      for(const rep of ['1','2']){
        await select('rep',rep)
        for(const [year,k] of [[200,'pairs'],[400,'people'],[500,'arrivals'],[750,'people'],[1000,'people']]){
          await select('metric',k)
          await page.getByRole('button',{name:String(year),exact:true}).click()
          const group=rows.filter(r=>r.seed===seed && r.rep===rep && +r.year===year)
          assert.deepEqual(await cards(),expected(group,g=>+g[0][k]))
        }
        await fits()
      }
    }
    await select('world','86968009')
    await select('rep','1')
    const last=rows.find(r=>r.seed==='86968009' && r.rep==='1' && r.arm==='B' && r.year==='1000')
    const lines=readFileSync(new URL('../docs/river-food/kin.csv',import.meta.url),'utf8').split('\n')
    const prev=lines.find(r=>r.startsWith('86968009,') && r.includes(',1,B,900,')).split(',')
    const delta=k=>+last[k]-Number(prev[lines[0].split(',').indexOf(k)])
    for(const [metric,k] of [['recentBirths','observedBirths'],['recentF','sumF'],['recentLoad','doubleBirths']]){
      await select('metric',metric)
      const expected=metric==='recentBirths'?delta(k):100*delta(k)/delta('observedBirths')
      assert.ok(Math.abs((await cards())[1]-expected)<.0051)
    }
    await page.locator('#year').press('Home')
    assert.equal(await page.locator('#label').textContent(),'Year 2')
    await page.locator('#chart').click()
    assert.ok(+await page.locator('#year').inputValue()>2)
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Verified kinship viewer against 320 censuses at 320, 390 and 1280 px.')
}finally{
  await browser.close()
  await app.close()
}
