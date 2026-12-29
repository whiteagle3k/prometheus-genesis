import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {application} from '../web/server.mjs'
import {reports,latestReports,latestStudy,blog} from '../web/blog.js'

test('Research feed and archive contain each public study once, newest first',()=>{
  const links=html=>[...html.matchAll(/class="report-entry[^"]*" href="([^"]+)"/g)].map(m=>m[1])
  const urls=reports.map(r=>r[1])
  assert.deepEqual(links(latestStudy()+latestReports()),urls.slice(0,5))
  assert.equal(new Set(urls).size,urls.length)
  for(const [i,[date,,title,lead]] of reports.entries()){
    assert.match(date,/^\d{4}-\d{2}-\d{2}$/)
    if(i)assert.ok(date<=reports[i-1][0])
    assert.ok(title && lead && !/[<>]/.test(title+lead))
  }
  for(let n=0;n<urls.length;n+=10)assert.deepEqual(links(blog('blog/'+(n/10+1))),urls.slice(n,n+10))
  assert.deepEqual(links(blog('blog/0')),urls.slice(0,10))
  assert.ok(blog('blog/9999').includes('aria-current="page">'+Math.ceil(urls.length/10)))
  for(const p of readdirSync(new URL('../docs/',import.meta.url),{recursive:true})){
    if(!p.endsWith('.html') || /\/\d+\.html$/.test(p))continue
    assert.ok(urls.includes('/docs/'+p),p)
  }
})

test('All blog targets are public reports or specific sections of the river study',async()=>{
  const app=application()
  try{
    const methods=readFileSync(new URL('../docs/river-food/README.md',import.meta.url),'utf8')
    for(const [,url,,,section] of reports){
      if(section){
        assert.ok(methods.includes('\n## '+section+'\n'),section)
        continue
      }
      const headers={}
      const response={setHeader(k,v){headers[k]=v},end(b){this.body=b}}
      await app.request({method:'GET',url,headers:{host:'localhost'},socket:{remoteAddress:'127.0.0.1'}},response)
      assert.equal(response.statusCode,200,url)
      assert.match(headers['Content-Security-Policy'],/sandbox/)
      assert.match(String(response.body),/<title>/i,url)
      assert.doesNotMatch(String(response.body),/<script src="series.js">/,url)
    }
  }finally{await app.close()}
})
