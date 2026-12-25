import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { application } from '../web/server.mjs'

const stores=process.argv.includes('--stores')
const folder=stores?'stewardship':'lean-years'
const arms=stores?['L','P']:['W','L']
const root=new URL('../docs/'+folder+'/',import.meta.url)
const app=application()
const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking'],
})
async function request(href){
  const u=new URL(href,'http://localhost')
  const headers={}
  const res={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
  await app.request({method:'GET',url:u.pathname+u.search,headers:{host:u.host},
    socket:{remoteAddress:'127.0.0.1'}},res)
  return {status:res.statusCode,headers,body:res.body}
}
try {
  const page=await browser.newPage()
  const errors=[]
  page.setDefaultTimeout(45000)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.route(/^https?:/, async route=>{
    const url=route.request().url()
    if(new URL(url).origin!=='http://localhost')return route.abort()
    return route.fulfill(await request(url))
  })
  for(const [width,height,web] of [[1280,920,false],[375,812,true],[320,760,true]]){
    await page.setViewportSize({width,height})
    await page.goto(web?'http://localhost/docs/'+folder+'/index.html':new URL('index.html',root).href)

    assert.equal(await page.locator('#cases a').count(),12,errors.join('\n'))
    const last=process.env.PREVIEW_YEARS||'200'
    assert.equal(await page.inputValue('#year'),last)
    const fits=()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)
    assert.ok(await fits())
    assert.equal(await page.locator('#chart polyline').count(),2)
    if(web){
      for(const path of await page.locator('nav a:not([id])').evaluateAll(all=>all.map(el=>el.href))){
        const file=new URL(path).pathname.split('/').pop()
        const res=await request(path)
        assert.equal(res.status,200,path)
        assert.ok(readFileSync(new URL(file,root)).equals(Buffer.from(res.body)),file)
      }
    }
    const first=page.locator('#rows tr:first-child td')
    const rows=readFileSync(new URL('endpoints.csv',root),'utf8').trim().split('\n')
    const header=rows.shift().split(',')
    const ends=rows.map(r=>r.split(','))
    assert.deepEqual(await first.allTextContents(),arms.map(a=>ends.filter(r=>r[0]===a)
      .reduce((n,r)=>n+Number(r[header.indexOf('people')]),0).toLocaleString('en-US')))
    await page.locator('#year').press('Home')
    const annual=readFileSync(new URL('annual.csv',root),'utf8').trim().split('\n').map(l=>l.split(','))
    assert.deepEqual(await first.allTextContents(),arms.map(a=>String(annual.filter(r=>r[0]===a&&r[2]==='1')
      .reduce((n,r)=>n+Number(r[annual[0].indexOf('people')]),0))))
    await page.click('#next')
    assert.equal(await page.textContent('#stamp'),'Year 2')
    await page.selectOption('#metric','infantRate')
    await page.locator('#year').press('End')
    if(Number(last)>=40){
      await page.selectOption('#span','20')
      assert.equal(await page.textContent('thead th:first-child'), 'Years '+(Number(last)-19)+'–'+last)
      const rows=readFileSync(new URL('periods.csv',root),'utf8').trim().split('\n').map(l=>l.split(','))
      if(Number(last)%20===0){
        const expected=arms.map(a=>rows.find(r=>r[0]===a&&r[2]===last)[rows[0].indexOf('hunger')])
        assert.deepEqual(await page.locator('#rows tr:nth-child(3) td').allTextContents(),expected)
      }
      if(stores && last==='200'){
        await page.selectOption('#span','100')
        assert.equal(await page.textContent('thead th:first-child'),'Years 101–200')
        await page.selectOption('#metric','wolves')
        assert.equal(await page.locator('#spoilage td').count(),12)
      }
      await page.selectOption('#span','0')
    }
    await page.selectOption('#seed','8563')
    assert.match(await page.textContent('#cacheTitle'),/Island 8563/)
    assert.match(await page.textContent('#cacheLabel'),/% spoiled/)
    assert.ok(!/NaN|Infinity/.test(await page.textContent('main')))
    assert.ok(await fits())
    assert.equal(await page.locator('#demography td').count(),stores?28:21)
    if(stores)assert.equal(await page.locator('#diet td').count(),30)
    const deaths=readFileSync(new URL('losses.csv',root),'utf8').trim().split('\n')
    const fields=deaths.shift().split(',')
    const record=deaths.map(r=>r.split(',')).find(row=>row[fields.indexOf('observedHours')]==='720')
    assert.ok(record)
    const seed=record[fields.indexOf('seed')],id=record[fields.indexOf('person')]
    await page.click('a[href="'+seed+'.html"]')
    await page.waitForSelector('#story',{state:'visible'})
    await page.selectOption('#person',id)
    assert.ok((await page.textContent('#who')).startsWith('Person '+id+' ·'))
    assert.equal(await page.locator('#bars button').count(),30)
    assert.equal(await page.inputValue('#day'),'29')
    await page.click('#prev')
    assert.equal(await page.inputValue('#day'),'28')
    assert.ok(await fits())
    await page.click('nav a:first-child')
    const arm=arms[width===375?0:1]
    await page.locator('#start'+arm+'[href]').waitFor()
    const path=await page.getAttribute('#start'+arm,'href')
    assert.ok(path.startsWith(web?'/view/demo?':'../../Genesis.html?'))
    assert.ok(path.endsWith('launch=persistence&study=range&seed=6648&arm='+arm))
    await page.click('#start'+arm)
    await page.locator('#world').waitFor({state:'visible'})
    await page.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
    assert.match(await page.textContent('#notice'),arm==='P'?/6648 · P · Food stores and resource use/:arm==='W'?/6648 · W · Winter food access/:/6648 · L · Lean seasons and family care/)
    console.log('Verified '+arm+' at '+width+'px, '+(web?'web':'offline'))
  }
  assert.deepEqual(errors,[])
} finally {
  await app.close()
  await browser.close()
}
