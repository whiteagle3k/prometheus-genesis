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
  const path='/docs/river-food/provision.html',headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:path,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},res)
  assert.equal(res.statusCode,200)
  assert.match(headers['Content-Security-Policy'],/sandbox/)
  for(const width of [320,390,1280]){
    const page=await browser.newPage({viewport:{width,height:920}})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    await page.route('**/*',route=>route.fulfill({headers,contentType:'text/html',body:res.body}))
    await page.goto('http://localhost'+path)
    const select=(k,v)=>page.selectOption('#'+k,v)
    const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    const counts=new Map()
    for(const file of ['daily','provision']){
      const [header,...lines]=readFileSync(new URL('../docs/river-food/'+file+'.csv',import.meta.url),'utf8').trim().split('\n')
      assert.equal(header.split(',')[5],'people')
      for(const line of lines){
        const [k,,seed,arm,year,n]=line.split(',')
        if(file==='daily'&&arm!=='B')continue
        for(const world of ['',seed]){
          const key=[k,world,file==='daily'?'D':arm,year].join('/')
          counts.set(key,(counts.get(key)??0)+Number(n))
        }
      }
    }
    for(const toggle of await page.locator('summary').all())await toggle.click()
    for(const id of ['opening','resources','end','holdout','season','error'])assert.ok(await page.locator('#'+id).isVisible())
    for(const k of ['i','v','m']){
      await select('land',k)
      assert.equal(await page.locator('#world option').count(),13)
      for(const mode of ['AB','AS','AR','SB','RB','DA','DB']){
        await select('mode',mode)
        for(const index of [0,1]){
          await select('world',{index})
          const seed=await page.locator('#world').inputValue()
          for(const year of [2,3,118,200]){
            await page.locator('#year').evaluate((input,y)=>{
              input.value=y
              input.dispatchEvent(new Event('input'))
            },year)
            assert.equal(await page.locator('#yearLabel').textContent(),String(year))
            const cards=await page.locator('#cards b').evaluateAll(nodes=>nodes.map(n=>Number(n.textContent.replaceAll(',',''))))
            const [a,b]=mode.split('').map(arm=>counts.get([k,seed,arm,year].join('/')))
            assert.deepEqual(cards,[a,b,b-a])
          }
          assert.equal(await page.locator('#plot polyline').count(),2)
          assert.equal(await page.locator('#plot circle').count(),2)
          assert.doesNotMatch(await page.locator('main').innerText(),/NaN|undefined|Infinity|—/)
          assert.ok(await page.evaluate(()=>{
            const totals=Array.from(document.querySelectorAll('#holdout tbody tr:first-child td'))
            const rows=Array.from(document.querySelectorAll('#season tbody tr'))
            return totals.length===5 && rows.length===4 && totals.every((td,i)=>
              Number(td.textContent)===rows.reduce((s,r)=>s+Number(r.cells[i+1].textContent),0))
          }))
          await fit()
        }
      }
    }
    for(const [button,year,right] of [['lastBirth',150,14],['lastYear',194,0],['alternative',200,0]]){
      await page.locator('#'+button).click()
      assert.equal(await page.locator('#world').inputValue(),'731')
      assert.equal(await page.locator('#year').inputValue(),String(year))
      assert.equal(Number(await page.locator('#cards b').nth(1).textContent()),right)
      if(year===150)assert.equal(await page.locator('#census tbody tr:nth-child(2) td:last-child').textContent(),'1')
      if(year===200)assert.equal(await page.locator('#cards b').first().textContent(),'84')
      await fit()
    }
    if(process.env.PROVISION_SCREENSHOTS){
      await select('land','i')
      await select('mode','AB')
      await page.screenshot({path:process.env.TMPDIR+'/provision-'+width+'.png',fullPage:true})
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  console.log('Verified study at 320, 390 and 1280 px against annual CSVs')
}finally{
  await browser.close()
  await app.close()
}
