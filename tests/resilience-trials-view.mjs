// Run with Node 22 after building Genesis.html and the resilience series.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { application } from '../web/server.mjs'

const readings = new Map()
const seeds = new Set()
const wakeCounts=r=>[r.sleep_food,r.sleep_water,r.sleep_danger,r.sleep_displaced]
for(const [file,count] of [['annual.csv',4],['hourly.csv',2],['river.csv',2]]){
  const [head,...lines]=readFileSync(new URL('../docs/resilience-trials/'+file,import.meta.url),
    'utf8').trimEnd().split(/\r?\n/)
  const columns=head.split(',')
  assert.equal(lines.length,count*12*201)
  for (const line of lines) {
    const values = line.split(',')
    const row = Object.fromEntries(columns.map((key,i) =>
      [key,key==='variant' ? values[i] : values[i] ? Number(values[i]) : null]))
    readings.set([row.variant,row.seed,row.year].join('/'),row)
    seeds.add(row.seed)
    if(row.variant.startsWith('resilient')){
      const outcomes=[row.sleep_completed,...wakeCounts(row),row.sleepActive,row.sleepDied]
      assert.ok(outcomes.every(v=>Number.isSafeInteger(v)&&v>=0))
      assert.equal(row.sleep_started,outcomes.reduce((sum,n)=>sum+n,0))
      assert.equal(row.recoveryDue,row.recoveryFinished+row.recoveryOwed+row.recoveryDied)
    }
  }
}
assert.equal(seeds.size,12)
assert.equal(readings.size,8*12*201)
const row=(arm,seed,year)=>readings.get([arm,seed,year].join('/'))
const integer=n=>n.toLocaleString('en-US')
const count=n=>n>=100000?n.toLocaleString('en-US',{notation:'compact',maximumFractionDigits:1}):integer(n)
const years=(hours,t)=>((hours||t*8760)/8760).toLocaleString('en-US',{maximumFractionDigits:2})
const percent=(n,d)=>{
  if(!d)return '—'
  const value=100*n/d
  const digits=value<0.01?{maximumSignificantDigits:2}:{maximumFractionDigits:value<1?2:1}
  return value.toLocaleString('en-US',digits)+'%'
}

const browser=await chromium.launch({
  executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking'],
})
const app=application()
try {
  const page=await browser.newPage()
  const errors=[]
  page.setDefaultTimeout(45000)
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
  await page.route(/^https?:/, async route=>{
    const url=new URL(route.request().url())
    if(url.origin!=='http://localhost') return route.abort()
    const headers={}
    const response={setHeader(k,v){headers[k]=v},end(body){this.body=body}}
    await app.request({method:'GET',url:url.pathname+url.search,headers:{host:url.host},
      socket:{remoteAddress:'127.0.0.1'}},response)
    return route.fulfill({status:response.statusCode,headers,body:response.body})
  })
  const select=key=>page.selectOption('#measure',key)
  const seek=year=>page.locator('#slider').evaluate((el,n)=>{
    el.value=n
    el.dispatchEvent(new Event('input',{bubbles:true}))
  },year)
  const pair=async()=>[await page.textContent('#base'),await page.textContent('#test')]
  for(const [width,height,web] of [[1280,920,false],[375,812,true],[320,760,true]]) {
    await page.setViewportSize({width,height})
    const link=web?'http://localhost/docs/resilience-trials/index.html':
      new URL('../docs/resilience-trials/index.html',import.meta.url).href
    await page.goto(link+'?seed=6648&year=3')
    assert.equal(await page.locator('#grid button').count(),12,errors.join('\n'))
    assert.equal(await page.locator('#seed option').count(),12)
    assert.equal(await page.locator('#slider').getAttribute('max'),'200')
    const measures=await page.locator('#measure option').evaluateAll(options=>options.map(o=>o.value))
    assert.ok(measures.includes('sleep_completed')&&measures.includes('sleep_interrupted'))
    assert.equal(await page.locator('[data-compare="all"]').getAttribute('aria-pressed'),'true')
    await page.locator('#play').click()
    await page.waitForFunction(()=>Number(document.querySelector('#slider').value)>3)
    await page.locator('#play').click()
    assert.equal(await page.locator('#play').getAttribute('aria-label'),'Play census years')
    await page.locator('#grid button').filter({hasText:'Island 13883'}).click()
    assert.equal(await page.inputValue('#seed'),'13883')
    await page.locator('[data-view="wolves"]').click()
    assert.equal(await page.locator('#slider').getAttribute('max'),'10')
    await page.locator('#slider').press('Home')
    assert.equal(await page.textContent('#date'),'Year 0')
    await page.locator('#next').click()
    assert.equal(await page.textContent('#date'),'Year 1')
    await page.locator('#chart').click({position:{x:12,y:20}})
    assert.equal(await page.textContent('#date'),'Year 0')
    await select('hunger')
    assert.deepEqual(await pair(),['—','—'])
    await select('fatigue')
    assert.equal(await page.textContent('#test'),'—')
    assert.equal(await page.textContent('#split'),'0 / 12')
    for(const mode of ['all','sleep'])for(const climate of ['mild','cold']) {
      const suffix=climate==='cold'?'Cold':''
      const a=(mode==='sleep'?'hourly':'seasonal')+suffix,b='resilient'+suffix
      await page.locator('[data-compare="'+mode+'"]').click()
      assert.equal(await page.textContent('#aLabel'),mode==='sleep'?'A · Hourly':'A · Seasonal')
      assert.equal(await page.textContent('#bLabel'),mode==='sleep'?'B · Protected':'B · Resilience')
      await page.locator('[data-climate="'+climate+'"]').click()
      for(const seed of [6648,13883]){
        await page.selectOption('#seed',String(seed))
        await select('people')
        await page.locator('#range button').last().click()
        for (const year of [0,3,200]) {
          await seek(year)
          assert.deepEqual(await pair(),[a,b].map(arm=>String(row(arm,seed,year).people)))
          const deltas=[...seeds].map(id=>row(b,id,year).people-row(a,id,year).people).sort((a,b)=>a-b)
          const median=(deltas[5]+deltas[6])/2
          const split=[1,0,-1].map(sign=>deltas.filter(x=>Math.sign(x)===sign).length)
          assert.equal(await page.textContent('#median'),(median>0?'+':'')+String(median).replace('-','−'))
          assert.equal(await page.textContent('#split'),split.join(' / '))
        }
        await select('inhabited')
        assert.deepEqual(await pair(),[a,b].map(arm=>years(row(arm,seed,200).humanEnd,200)))
        await select('recent')
        assert.equal(await page.textContent('#test'),String(row(b,seed,200).births-row(b,seed,190).births))
        await select('wolfYears')
        await page.locator('#range button').last().click()
        await seek(200)
        assert.deepEqual(await pair(),[a,b].map(arm=>years(row(arm,seed,200).wolfEnd,200)))
        await seek(3)
        const records=[a,b].map(arm=>row(arm,seed,3))
        await select('wolfMeat')
        assert.deepEqual(await pair(),records.map(r=>percent(r.wolfEatKg,r.wolfKillKg)))
        await select('hunger')
        assert.deepEqual(await pair(),records.map(r=>String(r.hunger-row(r.variant,seed,2).hunger)))
        await select('fatigue')
        assert.ok(!await page.locator('#baseline').isVisible())
        assert.ok(!await page.locator('#change').isVisible())
        assert.ok(await page.locator('#singleNote').isVisible())
        assert.equal(await page.locator('#chart [data-arm="A"]').count(),0)
        assert.equal(await page.textContent('#split'),'12 / 12')
        assert.equal(await page.textContent('#test'),percent(records[1].fatiguedHours,records[1].personHours))
        await select('cacheDeliveries')
        assert.equal(await page.textContent('#test'),records[1].cacheDeliveries.toLocaleString('en-US'))
        assert.equal(await page.textContent('#middle'),'Median value in B')
        await page.locator('[data-view="sleep_completed"]').click()
        assert.ok(await page.locator('#night').isVisible())
        assert.ok(!await page.locator('#baseline').isVisible())
        assert.equal(await page.textContent('#test'),count(records[1].sleep_completed))
        await page.locator('[data-view="sleep_interrupted"]').click()
        const causes=wakeCounts(records[1])
        assert.equal(await page.textContent('#test'),count(causes.reduce((sum,n)=>sum+n,0)))
        assert.deepEqual(await page.locator('#causes dd').allTextContents(),causes.map(integer))
        const tally=await page.textContent('#restTally')
        for(const key of ['sleep_started','sleep_completed','sleepActive','sleepDied'])
          assert.ok(tally.includes(integer(records[1][key])),key)
        const recovery=await page.textContent('#recoveryTally')
        for(const key of ['recoveryDue','recoveryFinished','recoveryOwed','recoveryDied','recoveryInterrupted'])
          assert.ok(recovery.includes(integer(records[1][key])),key)
        await select('recoveryFinished')
        assert.ok(await page.locator('#night').isVisible())
        assert.equal(await page.textContent('#test'),count(records[1].recoveryFinished))
        assert.equal(await page.locator('#chart [data-arm="A"]').count(),0)
        await select('people')
        assert.ok(!await page.locator('#night').isVisible())
        assert.ok(await page.locator('#baseline').isVisible())
        assert.equal(await page.locator('#chart [data-arm="A"]').count(),1)
        for(const [selector,arm] of [['#oldRun',a],['#newRun',b]]){
          const href=new URL(await page.locator(selector).evaluate(el=>el.href))
          assert.equal(href.searchParams.get('study'),'resilience')
          assert.equal(href.searchParams.get('launch'),'persistence')
          assert.equal(href.searchParams.get('arm'),arm)
          assert.equal(href.searchParams.get('seed'),String(seed))
          if(web)assert.equal(href.pathname,'/view/demo')
          else assert.match(href.pathname,/\/Genesis\.html$/)
        }
      }
      for(const k of measures) {
        await select(k)
        assert.doesNotMatch(await page.innerText('#report'),/undefined|NaN|Infinity/)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),width+' '+k)
      }
    }
    await page.locator('[data-compare="water"]').click()
    assert.equal(await page.inputValue('#measure'),'thirst')
    await page.locator('#followKiran').click()
    assert.ok(await page.locator('#kiran').isVisible())
    assert.equal(await page.textContent('#caseB'),'Drinking from the river')
    await page.locator('#moments [data-hour="15"]').click()
    assert.equal(await page.textContent('#caseA'),'Died of thirst')
    assert.equal(await page.textContent('#caseB'),'Sleeping')
    await page.locator('#caseNext').click()
    assert.equal(await page.textContent('#caseB'),'Heading home')
    await page.locator('#moments [data-hour="20"]').click()
    assert.equal(await page.textContent('#caseB'),'Died of hunger')
    await page.locator('#casePrev').click()
    assert.equal(await page.textContent('#caseB'),'Heading home')
    await page.locator('#moments [data-hour="12"]').click()
    if(process.env.STUDY_SCREENSHOTS)
      await page.locator('#kiran').screenshot({path:join(process.env.STUDY_SCREENSHOTS,'kiran-'+width+'.png')})
    await page.selectOption('#seed','2089')
    // The wolf metrics above select the first ten years. Keep the chosen
    // range across comparisons, then expand it before seeking year 200.
    await page.locator('#range button').last().click()
    for (const climate of ['mild','cold']) {
      await page.locator('[data-climate="'+climate+'"]').click()
      const suffix=climate==='cold'?'Cold':''
      for (const year of [1,200]) {
        await seek(year)
        assert.equal(await page.textContent('#date'),'Year '+year)
        const records=['resilient','river'].map(k=>row(k+suffix,2089,year))
        assert.deepEqual(await pair(),records.map(r=>count(r.thirst)))
        const tally=await page.textContent('#waterTally')
        for(const k of ['drink_bank','drink_hearth','drink_flask','drink_load'])
          assert.ok(tally.includes(integer(records[1][k])),k)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
    }
    if(width===1280){
      await page.locator('#newRun').click()
      await page.waitForFunction(()=>document.querySelector('#notice')?.textContent.includes('River access'))
      assert.match(await page.textContent('#notice'),/2089 · B · River access · Cold/)
    }
    await page.goto(link+'?seed=6648&year=3&climate=cold&compare=sleep&metric=sleep_interrupted')
    assert.ok(!await page.locator('#kiran').isVisible())
    assert.ok(await page.locator('#night').isVisible())
    assert.equal(await page.locator('[data-compare="sleep"]').getAttribute('aria-pressed'),'true')
    assert.match(await page.locator('#oldRun').getAttribute('href'),/arm=hourlyCold$/)
    if(process.env.STUDY_SCREENSHOTS)
      await page.locator('#explore').screenshot({path:join(process.env.STUDY_SCREENSHOTS,'sleep-'+width+'.png')})
    await select('people')
    const previous=await pair()
    await page.locator('[data-compare="all"]').click()
    assert.deepEqual(await pair(),[String(row('seasonalCold',6648,3).people),previous[1]])
    assert.equal(await page.textContent('#date'),'Year 3')
    await page.goto(link+'?seed=6648&year=3&climate=cold')
    if(process.env.STUDY_SCREENSHOTS){
      const path=label=>join(process.env.STUDY_SCREENSHOTS,'resilience-'+label+'-'+width+'.png')
      await page.screenshot({path:path('chart')})
      for(const id of ['matched','records'])await page.locator('#'+id).screenshot({path:path(id)})
    }
    if (width>320) {
      const live = await page.locator('#newRun').evaluate(el=>el.href)
      await page.locator('#newRun').click()
      await page.waitForURL(live)
      await page.waitForLoadState('load')
      await page.locator('#world').waitFor({state:'visible'})
      assert.deepEqual(errors,[])
      assert.ok(!await page.locator('#wizard').isVisible())
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
      assert.match(await page.textContent('#notice'),/Annual study · 6648 · B · Resilience · Cold/)
      if (!web) {
        await page.locator('nav [data-a="ecology"]').click()
        await page.locator('[data-a="eco:3"]:visible').last().click()
        await page.getByText('Cache journeys / deliveries',{exact:true}).first().waitFor({state:'visible'})
        await page.keyboard.press('Escape')
        await page.locator('[data-a="camp:0"]:visible').first().click()
        await page.locator('[data-a="person:0"]:visible').first().click()
        const vitals=await page.innerText('aside')
        for(const label of ['Stamina','Short-term energy','Sleep debt','Pace from stamina','Body energy reserve'])
          assert.ok(vitals.includes(label),label)
        if(process.env.STUDY_SCREENSHOTS){
          await page.getByText('Sleep debt',{exact:true}).first().scrollIntoViewIfNeeded()
          await page.screenshot({path:join(process.env.STUDY_SCREENSHOTS,'vitals.png')})
        }
        await page.goto(link+'?seed=6648&climate=cold&compare=sleep')
        const hourly=await page.locator('#oldRun').evaluate(el=>el.href)
        await page.locator('#oldRun').click()
        await page.waitForURL(hourly)
        await page.locator('#world').waitFor({state:'visible'})
        await page.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
        assert.match(await page.textContent('#notice'),/Annual study · 6648 · A · Hourly decisions · Cold/)
      }
    }
    console.log('Verified '+width+'px '+(web?'sandboxed web':'offline')+' · '+measures.length+' metrics')
  }
  assert.deepEqual(errors,[])
} finally {
  await app.close()
  await browser.close()
}
