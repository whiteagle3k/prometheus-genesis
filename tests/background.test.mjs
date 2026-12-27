import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
import {api} from '../web/api.mjs'
import {database,scheduler} from '../web/store.mjs'
import {launch} from '../web/engine.mjs'
import {projection} from '../web/seasonal.mjs'

const settings={title:'Overnight',mode:'solo',seed:78,geo:'rivers',supply:'normal',zone:'temperate',
  years:200,innovation:false,living:false,magic:false,resolution:'seasonal',
  camps:[0,1,1,0,0,1].map(kind=>({kind,size:12}))}

async function account(db,handle){
  const route=api(db,()=>{},false)
  let cookie
  const send=(path,body,after)=>route({path:'/api/'+path,body,method:body?'POST':'GET',cookie,
    ip:'127.0.0.1',query:new URLSearchParams(after==null?'':{after}),setCookie:s=>cookie=s.split(';')[0]})
  await send('register',{handle,password:randomUUID()})
  return send
}

test('Long runs require compatible settings and keep a private, resumable census',async t=>{
  const db=database()
  t.after(()=>db.close())
  const owner=await account(db,'owner'),guest=await account(db,'other')
  for(const settingsChange of [{mode:'balance'},{innovation:true},{resolution:'instant'},{magic:true}])
    await assert.rejects(owner('worlds',{...settings,...settingsChange}),{status:400})
  const {id}=await owner('worlds',settings)
  const path='worlds/'+id,game=await owner(path)
  assert.equal(game.config.resolution,'seasonal')
  for(const action of ['snapshot','events','rival'])
    await assert.rejects(owner(path+'/'+action),{status:404})
  await assert.rejects(guest(path+'/census'),{status:404})
  let worker
  try{
    await new Promise(resolve=>{
      worker=scheduler(db,()=>{
        db.prepare("UPDATE games SET state='paused' WHERE id=?").run(id)
        resolve()
      })
    })
  }finally{await worker.close()}
  const partial=await owner(path)
  assert.equal(partial.elapsed,100)
  assert.equal(partial.series[0][0].population,72)
  await owner(path+'/resume',{})
  const saved=db.prepare('SELECT checkpoint FROM games WHERE id=?').get(id).checkpoint
  const all=await projection(game.config,null,null,800,launch)
  const rest=await projection(game.config,saved,null,700,launch)
  const checkpoint=JSON.parse(gunzipSync(saved))
  assert.ok(checkpoint.riverRecovery && checkpoint.river.grams>0 && checkpoint.fish.length>0)
  assert.deepEqual(rest.samples,all.samples.slice(100))
  assert.deepEqual(gunzipSync(rest.blob),gunzipSync(all.blob))
  for(const [sample] of all.samples)assert.equal(sample.population,72+sample.births-sample.deaths)
  const data=await owner(path+'/census',undefined,0)
  assert.deepEqual(data.map(r=>r[1]),all.samples.slice(0,100))
  assert.equal(partial.report.summary[0].peak,Math.max(72,...data.map(r=>r[1][0].population)))
  await owner(path+'/delete',{})
  assert.equal(db.prepare('SELECT count(*) n FROM census').get().n,0)
})

test('10,000 years of seasonal data preserve extinction and the true peak between chart samples',async t=>{
  const db=database()
  t.after(()=>db.close())
  const owner=await account(db,'census')
  const {id}=await owner('worlds',{...settings,years:10000})
  const path='worlds/'+id
  const config=(await owner(path)).config
  const result=await projection(config,null,null,40000,launch)
  const {recordQuarters}=await import('../web/report.mjs')
  db.exec('BEGIN')
  recordQuarters(db,{id,elapsed:0},result.samples,result.before,.01)
  db.prepare("UPDATE games SET elapsed=target,series=?,state='finished' WHERE id=?")
    .run(JSON.stringify([result.before,result.after]),id)
  db.exec('COMMIT')
  const game=await owner(path),stats=game.report.summary[0]
  assert.equal(game.elapsed,40000)
  assert.ok(game.series.length<=322)
  assert.equal(stats.peak,Math.max(result.before[0].population,...result.samples.map(([s])=>s.population)))
  assert.equal(Math.max(...game.report.population.map(([,p])=>p[0])),stats.peak)
  const end=result.samples.findIndex(([s])=>s.population===0)+1
  assert.ok(end>0)
  assert.equal(stats.firstEmpty,end)
  assert.equal(game.report.population.at(-1)[0],end)
  assert.ok(result.samples.slice(end).every(([s])=>s.population===0))
  assert.equal((await owner(path+'/census')).length,500)
  assert.deepEqual(await owner(path+'/census',undefined,39999),[[40000,result.after]])
})

test('Legacy hourly worker signals real progress without emitting partial checkpoints',async t=>{
  const {Worker}=await import('node:worker_threads')
  const worker=new Worker(new URL('../web/engine.mjs',import.meta.url),{
    env:{EVOSIM_ENTITIES:'portable'}
  })
  t.after(()=>worker.terminate())
  const config={...settings,agency:false,yearDays:48,resolution:'hourly'}
  const progress=[]
  const result=await new Promise((resolve,reject)=>{
    worker.once('error',reject)
    worker.on('message',message=>message.advanced?progress.push(message):resolve(message))
    worker.postMessage({id:randomUUID(),config,quarters:1})
  })
  assert.deepEqual(progress,[{advanced:true},{advanced:true},{advanced:true}])
  assert.equal(JSON.parse(gunzipSync(result.blob))[0].time,8+48*24/4)
})
