import {chromium} from 'playwright-core'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {application} from '../web/server.mjs'
import {reports} from '../web/blog.js'
const app=application(),server=app.server().listen(0,'127.0.0.1')
await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port
const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('response',resp=>{if(resp.status()>=400)errors.push(resp.url())})
  page.setDefaultTimeout(10000)
  const cards=page.locator('.report-entry')
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url())
  for(const [width,lang] of [[1440,'en'],[1024,'zh'],[390,'ru'],[320,'ko']]){
    await page.setViewportSize({width,height:930})
    await page.goto(host+'/dev')
    await cards.first().waitFor()
    await page.selectOption('#language',lang)
    await page.locator('html[lang^='+lang+'] .featured').waitFor()
    assert.equal(await cards.count(),5)
    await fits()
    if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+width+'.png'})
    await page.locator('.feed a[href="#blog/1"]').click()
    await page.locator('.archive').waitFor()
    for(let i=0;i<reports.length;i+=10){
      await page.locator('.pager [aria-current=page]').filter({hasText:String(i/10+1)}).first().waitFor()
      assert.deepEqual(await cards.evaluateAll(list=>list.map(x=>x.getAttribute('href'))),reports.slice(i,i+10).map(r=>r[1]))
      await fits()
      if(i+10<reports.length)await page.locator('[rel=next]').last().click()
    }
    await page.locator('[rel=prev]').first().click()
    await page.waitForURL('**#blog/'+(Math.ceil(reports.length/10)-1))
    await page.reload()
    await page.locator('.archive').waitFor()
    console.log('Verified',width,lang)
  }
  for(const [,url,,,section] of reports)if(section){
    await page.goto(host+'/dev'+url)
    await page.locator('.study-text h2').waitFor()
    await fits()
    assert.ok((await page.locator('.study-text').innerText()).length>300)
  }
  await page.goto(host+'/dev')
  await cards.first().click()
  assert.equal(new URL(page.url()).pathname,reports[0][1])
  if(process.argv.includes('--read-all')){
    for(const [,url] of reports)if(url.startsWith('/docs/')){
      const res=await page.goto(host+url)
      assert.equal(res.status(),200,url)
      assert.ok((await page.locator('body').innerText()).trim().length>40,url)
    }
  }
  await page.goto(host+'/')
  await page.locator('h1').waitFor()
  assert.equal(await cards.count(),0)
  assert.deepEqual(errors,[])
}finally{await browser.close();server.close();await app.close()}
