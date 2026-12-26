import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { readFileSync } from 'node:fs'
import { application } from '../web/server.mjs'

const pressure=process.argv.includes('--pressure')
const habitat=pressure||process.argv.includes('--habitat')
const chain=process.argv.includes('--chain')
const trophic=process.argv.includes('--trophic')
const limits=habitat||chain||trophic||process.argv.includes('--limits')
const diet=process.argv.includes('--diet')
const short=process.argv.includes('--shortfalls')
const recovery=process.argv.includes('--recovery')
const passage=process.argv.includes('--passage')
const field=process.argv.includes('--field-trial')
const balance=process.argv.includes('--winter-balance')
const returns=process.argv.includes('--foraging-returns')
const access=returns||process.argv.includes('--food-access')
const folder=pressure?'pressure':habitat?'habitat':chain?'chain':trophic?'trophic':limits?'bottlenecks':recovery?'recovery':passage?'passage':field?'field-trial':balance?'winter-balance':returns?'foraging-returns':access?'food-access':short?'shortfalls':diet?'winter-diet':'river-food'
const arms=recovery?['AB','AD']:passage?['AA','AB']:field?['Z','AA']:balance?['Y','Z']:returns?['X','Y']:access?['V','X']:short?['K','V']:diet?['J','K']:['P','J']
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

    assert.equal(await page.inputValue('#year'),'10')
    const rows=readFileSync(new URL('summary.csv',root),'utf8').trim().split('\n').map(l=>l.split(','))
    const column=key=>rows[0].indexOf(key)
    const expected=(key,mode,arm,y)=>Number(rows.find(row=>row[0]===mode && row[1]===arm && row[2]===String(y))[column(key)]).toLocaleString('en-US')
    if(limits){
      const label=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:3})
      const total=(a,k)=>label(rows.find(row=>row[0]===a && row[1]==='10')[column(k)])
      assert.equal(await page.locator('#islands button').count(),12)
      if(pressure){
        await page.click('#caseWolf')
        assert.deepEqual(await page.locator('#outcome span').allTextContents(),['AH 0','AJ 5'])
        await page.click('#caseFood')
        assert.equal(await page.locator('#outcome span').last().textContent(),'AJ 23')
        await page.click('#reset')
        await page.selectOption('#arm','AJview')
        await page.check('#cumulative')
        assert.match(await page.textContent('#ledger'),/through year 10/)
        assert.match(await page.textContent('#bars'),/People 2,194/)
        await page.uncheck('#cumulative')
        await page.click('[data-cause="backgroundDeaths"]')
        assert.equal(await page.inputValue('#metric'),'backgroundDeaths')
        await page.click('[data-stage="fishShare"]')
        assert.equal(await page.inputValue('#metric'),'fishShare')
      }
      if(habitat){
        await page.selectOption('#arm',pressure?'AJchoice':'AHherd')
        await page.selectOption('#prey','1')
        await page.selectOption('#season','0')
        assert.equal(await page.locator('#maps canvas').count(),2)
        assert.match(await page.textContent('#maps'),/expected with dates shuffled/)
        await page.selectOption('#mapSeed','2089')
        assert.match(await page.textContent('#maps'),/Island 2089/)
        assert.equal(await page.inputValue('#seed'),'2089')
        await page.selectOption('#seed','all')
        assert.equal(await page.inputValue('#mapSeed'),'all')
        await page.selectOption('#prey','all')
        await page.selectOption('#season','all')
        await page.click('[data-game="boar"]')
        assert.equal(await page.inputValue('#metric'),'boarChange')
        assert.equal(await page.locator('#ledger tbody tr').count(),8)
        assert.equal((await request('/docs/'+folder+'/README.md')).status,200)
      }
      if(chain){
        await page.selectOption('#arm','AGwolf')
        assert.match(await page.textContent('#last'),/12 paired/)
        await page.click('[data-stage="haulPct"]')
        assert.equal(await page.inputValue('#metric'),'haulPct')
        assert.ok(!/NaN|Infinity|undefined/.test(await page.textContent('#flow')))
        assert.equal((await request('/docs/chain/README.md')).status,200)
      }
      const control=pressure?'AH':habitat?'AG':chain?'AF':trophic?'AE':'AD',combined=pressure?'AJ':habitat?'AH':chain?'AG':trophic?'AF':'AE'
      const treatments=pressure?['AJview','AJmemory','AJchoice','AJdiet','AJpack','AJ']:habitat?['AHherd','AHmove','AHflora','AHstore','AHspace','AH']:chain?['AGyield','AGhaul','AGdiet','AGwolf','AGaid','AG']:trophic?['AFcache','AFherd','AFpressure','AFprey','AFdiet','AF']:['AEtravel','AEhunt','AEfish','AEstore','AEchild','AEcare','AE']
      for(const arm of treatments){
        await page.selectOption('#arm',arm)
        const key=await page.inputValue('#metric')
        assert.deepEqual(await page.locator('#outcome span').allTextContents(),
          [control,arm].map(a=>a+' '+total(a,key)))
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        assert.ok(!/NaN|Infinity|undefined/.test(await page.textContent('main')))
      }
      await page.focus('#year')
      await page.keyboard.press('Home')
      assert.equal(await page.textContent('#yearText'),'Start')
      await page.selectOption('#metric','people')
      assert.deepEqual(await page.locator('#outcome span').allTextContents(),[control+' 864',combined+' 864'])
      await page.click('[data-id="731"]')
      assert.deepEqual(await page.locator('#outcome span').allTextContents(),[control+' 72',combined+' 72'])
      for(const href of await page.locator('a[download]').evaluateAll(links=>links.map(a=>a.getAttribute('href')))){
        const res=await request('/docs/'+folder+'/'+href)
        assert.equal(res.status,200)
        assert.ok(res.body.length>30)
      }
      const arm=width===1280?combined:width===375?control:pressure?'AJview':habitat?'AHmove':chain?'AGhaul':trophic?'AFpressure':'AEfish'
      if(width===320)await page.selectOption('#arm',arm)
      const id=arm===control?'#start'+control:'#startB'
      const path=await page.getAttribute(id,'href')
      assert.equal(path,(web?'/view/demo':'../../Genesis.html')+'?launch=persistence&study=range&seed=731&arm='+arm)
      await page.click(id)
      await page.locator('#world').waitFor({state:'visible'})
      await page.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
      assert.ok((await page.textContent('#notice')).includes('731 · '+arm+' · '))
      console.log('Verified '+arm+' at '+width+'px, '+(web?'web':'offline'))
      continue
    }
    if(recovery||passage||field||balance){
      assert.equal(await page.locator('#islands button').count(),12)
      for(const [pair,key,mode,list] of recovery?[
        ['milk','milkAgeDeaths','settled',['AB','ACmilk']],['rest','deer','settled',['AC','ACrest']],
        ['memory','wolves','settled',['AC','AD']],
        ['settled','hunger','settled',arms]
      ]:passage?[
        ['care','milkAgeDeaths','settled',['AA','AAcare']],['settled','hunger','settled',arms]
      ]:field?[
        ['hunting','deer','settled',['Z','ZhuntOff']],['buffer','wolves','settled',['Z','ZbufferOff']],
        ['carcasses','wolfKills','settled',['Z','Zprivate']],['settled','hunger','settled',arms]
      ]:[
        ['wild','deer','wild',arms],['energy','hunger','settled',['Xtime','Xbudget']],
        ['settled','hunger','settled',arms]
      ]){
        await page.selectOption('#pair',pair)
        assert.deepEqual(await page.locator('#outcome span').allTextContents(),
          list.map(a=>a+' '+expected(key,mode,a,10)))
        await page.selectOption('#window','last')
        await page.focus('#year')
        await page.keyboard.press('ArrowLeft')
        assert.equal(await page.inputValue('#year'),'9')
        assert.equal(await page.locator('#ledger').isVisible(),pair!=='energy')
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        await page.keyboard.press('End')
        await page.selectOption('#window','total')
      }
      await page.selectOption('#species','boar')
      assert.deepEqual(await page.locator('#ledger tr:nth-child(8) td').allTextContents(),
        arms.map(a=>expected('boar','settled',a,10)))
      assert.equal(await page.locator('#trend polyline').count(),2)
      if(recovery){
        await page.selectOption('#infant','73')
        assert.match(await page.textContent('#milkWeek'),/532 kcal.*2,694 kcal/)
        await page.focus('#relative')
        await page.keyboard.press('Home')
        assert.match(await page.textContent('#dayStamp'),/20 days/)
        await page.selectOption('#feed',{index:1})
        assert.equal(await page.locator('#diary rect').count(),43)
      }
      if(passage||recovery){
        await page.selectOption('#metric','hinds')
        assert.deepEqual(await page.locator('#outcome span').allTextContents(),
          arms.map(a=>a+' '+expected('hinds','settled',a,10)))
        await page.click('#locate')
        assert.ok(!/NaN|Infinity|undefined/.test(await page.textContent('main')))
      }
      if(field){
        assert.equal(await page.locator('#case option').count(),9)
        assert.deepEqual(await page.locator('#week tbody tr:last-child td').allTextContents(),['5','3.06','10.51','44'])
        await page.click('#locate')
        assert.equal(await page.inputValue('#seed'),'2089')
        assert.equal(await page.inputValue('#year'),'3')
        assert.ok(!/NaN|Infinity|undefined/.test(await page.textContent('main')))
      }
      if(web)for(const link of await page.locator('a[download]').evaluateAll(els=>els.map(e=>e.href))){
        const file=await request(link)
        assert.equal(file.status,200)
        assert.ok(file.body.length>20)
      }
    }else if(access){
      assert.deepEqual(await page.locator('#metrics tr:first-child td').allTextContents(),
        arms.map(a=>expected('people','settled',a,10)))
      assert.equal(await page.locator('#islands button').count(),12)
      assert.equal(await page.locator('#case option').count(),
        arms.reduce((n,a)=>n+Number(expected('hunger','settled',a,10)),0))
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.locator('#day').press('Home')
      assert.match(await page.textContent('#details'),/earlier/)
      await page.click('#stock')
      if(returns){
        await page.click('#second')
        assert.match(await page.textContent('#who'),/Kagir/)
        assert.ok(await page.isVisible('#retry'))
        assert.match(await page.textContent('#details'),/0 from milk/)
        await page.click('#all')
        await page.locator('#year').press('End')
        assert.equal(await page.locator('#season tr').count(),12)
        assert.equal(await page.locator('#sensitivity tr').count(),4)
        await page.selectOption('#measure','visible')
        assert.equal(await page.locator('#yearly tr').count(),10)
        await page.selectOption('#harvestMetric','wildDeer')
        assert.deepEqual(await page.locator('#yearly tr:last-child td').allTextContents(),
          arms.map(a=>expected('deer','wild',a,10)))
        await page.selectOption('#harvestMetric','largeKills')
        assert.deepEqual(await page.locator('#yearly tr:first-child td').allTextContents(),
          arms.map(a=>expected('largeKills','settled',a,1)))
        assert.equal(await page.locator('#case option').count(),
          arms.reduce((n,a)=>n+Number(expected('stockedDeaths','settled',a,10)),0))
      }else assert.equal(await page.locator('#case option').count(),12)
      await page.click('#infant')
      assert.match(await page.textContent('#who'),/Yarra/)
      if(returns)assert.ok(!await page.isVisible('#retry'))
      assert.match(await page.textContent('#details'),/0 from milk/)
      assert.equal(await page.inputValue('#year'),'7')
      await page.click('#stock')
      await page.selectOption('#mode','settled')
      await page.selectOption('#window','lastSurplus')
      assert.equal(await page.locator('#wolf table').count(),2)
      await page.locator('#islands button').nth(1).click()
      assert.equal(await page.inputValue('#seed'),'731')
      await page.locator('#year').press('Home')
      assert.deepEqual(await page.locator('#metrics tr:first-child td').allTextContents(),
        await page.evaluate(arms=>arms.map(a=>String(trial.runs['settled'+a][731][1][trial.panel.indexOf('people')])),arms))
      assert.ok(!/NaN|Infinity|undefined/.test(await page.textContent('main')))
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.click('#all')
      assert.equal(await page.inputValue('#seed'),'all')
      if(web)for(const path of await page.locator('a[download],a[href="README.md"]').evaluateAll(all=>all.map(el=>el.href))){
        const res=await request(path)
        assert.equal(res.status,200,path)
        assert.ok(readFileSync(new URL(new URL(path).pathname.split('/').pop(),root)).equals(Buffer.from(res.body)))
      }
    }else{
      const values=()=>page.locator('#rows .selected td').allTextContents()
      assert.deepEqual(await values(),arms.map(a=>expected('people','settled',a,10)))
      assert.equal(await page.locator('polyline').count(),2)
      if(web){
        for(const path of await page.locator('nav a:not([id])').evaluateAll(all=>all.map(el=>el.href))){
          const file=new URL(path).pathname.split('/').pop()
          const res=await request(path)
          assert.equal(res.status,200,path)
          assert.ok(readFileSync(new URL(file,root)).equals(Buffer.from(res.body)),file)
        }
      }
      await page.locator('#year').press('Home')
      await page.click('#next')
      assert.equal(await page.textContent('#stamp'),'Year 2')
      for(const mode of short?['wild','peopleK','peopleV']:diet?['planning','withoutPlan','wild','peopleJ','peopleK']:['wild','peopleP','peopleJ','predators']){
        await page.selectOption('#pair',mode)
        await page.selectOption('#metric','deer')
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
        assert.ok(!/NaN|Infinity|undefined/.test(await page.textContent('main')))
      }
      assert.deepEqual(await values(),(diet||short?['settled','wild']:['wild','noWolves']).map(m=>expected('deer',m,short?'V':diet?'K':'P',2)))
      if(short){
        await page.click('#example')
        assert.match(await page.textContent('#who'),/Ainan/)
        assert.match(await page.textContent('#details'),/78 from milk/)
        assert.equal(await page.locator('#bars button').count(),30)
        await page.locator('#bars button').first().click()
        assert.match(await page.textContent('#details'),/29 days earlier/)
        await page.click('#match')
        assert.equal(await page.inputValue('#seed'),'6648')
        assert.equal(await page.inputValue('#year'),'2')
        await page.selectOption('#filter','empty')
        assert.match(await page.textContent('#story'),/had 0 kcal/)
        await page.selectOption('#seed','all')
        await page.selectOption('#metric','fishNet')
        assert.ok(!/NaN|Infinity|undefined/.test(await page.textContent('main')))
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      }
      if(diet||short){
        await page.selectOption('#pair',short?'settled':'planning')
        await page.selectOption('#metric','hunger')
        await page.check('#annual')
        assert.equal(await page.textContent('#period'),'Year 2')
        assert.deepEqual(await values(),(short?arms:['Kfixed','K']).map(a=>String(
          Number(expected('hunger','settled',a,2))-Number(expected('hunger','settled',a,1)))))
        for(const [button,field] of [['plans','target'],['winter','winter'],['packs','wolves']]){
          await page.click('#'+button)
          assert.equal(await page.inputValue('#metric'),field)
        }
        await page.uncheck('#annual')
      }
      await page.selectOption('#pair','settled')
      await page.selectOption('#metric','eatenFishDaily')
    }
    await page.selectOption('#seed','731')
    const arm=arms[Number(width!==375)]
    const path=await page.getAttribute('#start'+arm,'href')
    assert.ok(path.startsWith(web?'/view/demo?':'../../Genesis.html?'))
    assert.ok(path.endsWith('launch=persistence&study=range&seed=731&arm='+arm))
    await page.click('#start'+arm)
    await page.locator('#world').waitFor({state:'visible'})
    await page.waitForFunction(()=>document.querySelector('#notice').textContent.length>0)
    assert.match(await page.textContent('#notice'),arm==='AD'?/731 · AD · Sharing a valley/:arm==='AB'?/731 · AB · Families on the move/:arm==='AA'?/731 · AA · Shared hunting grounds/:arm==='Z'?/731 · Z · Winter survival/:arm==='P'?/731 · P · Food stores and resource use/:arm==='J'?/731 · J · Rivers and hunting/:arm==='Y'?/731 · Y · Foraging returns/:arm==='X'?/731 · X · Food access/:arm==='V'?/731 · V · Food shortfalls/:/731 · K · Winter diets/)
    console.log('Verified '+arm+' at '+width+'px, '+(web?'web':'offline'))
  }
  assert.deepEqual(errors,[])
} finally {
  await app.close()
  await browser.close()
}
