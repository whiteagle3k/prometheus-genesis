import {mammothScene} from './annualPersistence.js'
import {Timeline} from './timeline.js'
import {hydrate} from './resources.js'
import {installProjection} from './observation.js'
import {archive,installArchive} from './chronicle.js'
import {translate as tr} from './i18n.js'

let seq=0,tail=Promise.resolve()
export let opening
let banner
function status(message){
  if(!banner){
    banner=document.createElement('output')
    banner.className='glass'
    banner.style.cssText='position:fixed;inset:45% auto auto 50%;transform:translateX(-50%);z-index:10000;padding:16px;color:white'
    document.body.appendChild(banner)
  }
  banner.hidden=!message
  banner.textContent=message
}
function request(command){
  const task=tail.then(()=>new Promise((resolve,reject)=>{
    const id=++seq
    const delay=setTimeout(()=>status(tr('Waiting for Prometheus')),900)
    async function receive(event){
      if(event.source!==window.parent)return
      const {type,seq,packet}=event.data??{}
      const expired=type==='evosim:expired'
      if(!expired && (type!=='evosim:frame'||seq!==id))return
      removeEventListener('message',receive)
      clearTimeout(delay)
      try{
        if(expired)throw Error('Observer session expired')
        const text=await new Response(new Blob([packet]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
        const frame=JSON.parse(text)
        if(frame.seq!==id || (!frame.clip && !frame.experiment && !frame.saved))throw Error('Invalid simulation frame')
        status('')
        resolve(frame)
      }catch(error){
        status(tr('Session ended. Reload to reconnect.'))
        reject(error)
      }
    }
    addEventListener('message',receive)
    window.parent.postMessage({type:'evosim:command',seq:id,command},location.origin)
  }))
  tail=task
  return task
}

export async function connect(){
  const url=new URLSearchParams(location.search)
  const cold=url.get('launch')==='mammoths'
  const seed=cold?mammothScene.seed:/^\d{1,10}$/.test(url.get('seed'))?Number(url.get('seed')):crypto.getRandomValues(new Uint32Array(1))[0]
  opening=await openWorld(seed,cold)
}
export async function openWorld(seed,cold=false,settings){
  const data=await request({op:'open',seed,cold,settings})
  return remoteTimeline(data)
}
function remoteTimeline(data){
  const t=new Timeline(data.world,data.origin,data.world)
  t.remote=data.runtime
  t.start=data.start
  let cursor=data.world.time,desired,flight,ready
  installProjection(t.current,data.clip)
  archive(t,data.events)
  function apply(frame){
    const world=hydrate(frame.world)
    installProjection(world,frame.clip)
    installArchive(t,frame.events)
    t.current=world
    t.origin=frame.origin
    if(world.time===frame.latest)t.latest=world
    return world.time===frame.latest
  }
  function pump(){
    if(flight || desired==null)return
    if(ready?.world.time===desired)return
    const to=desired
    const command={op:'move',from:cursor,to,
      camps:t.origin.renames?.[cursor],heroes:t.origin.heroes?.[cursor]}
    flight=request(command).then(frame=>{
      cursor=frame.world.time
      flight=null
      ready=frame
      if(desired!==cursor)pump()
    })
  }
  t.store=(slot,from)=>request({op:'store',slot,from,
    camps:t.origin.renames?.[from],heroes:t.origin.heroes?.[from]})
  t.restoreSlot=async(slot,seed)=>remoteTimeline(await request({op:'restore',slot,seed}))
  t.restartRemote=async seed=>remoteTimeline(await request({op:'restart',seed}))
  t.study=(id,duration,count)=>{
    const start=t.current.time
    let record,first=true
    return {
      count,pairs:[],elapsed:0,done:false,
      primary:{id,duration,start,branches:[0,1].map(()=>({current:{time:start+duration}}))},
      async step(){
        const command=first?{op:'compare',from:start,choice:id,duration,count}:{op:'more',from:start}
        first=false
        const {experiment}=await request(command)
        this.elapsed=experiment.elapsed
        record=experiment.record
        this.done=!!record
        this.pairs=record?.pairs??Array(experiment.completed)
      },
      record:()=>record,
      async keep(index){return remoteTimeline(await request({op:'keep',from:start,index}))}
    }
  }
  t.ready=hours=>{
    if(desired==null)desired=Math.min(t.reviewing?t.latest.time:Infinity,t.current.time+hours)
    if(ready?.world.time===desired)return true
    pump()
    return false
  }
  t.advance=()=>{
    if(!ready || ready.world.time!==desired)throw Error('Missing server frame')
    const reached=t.reviewing && ready.world.time===t.latest.time
    apply(ready)
    ready=desired=null
    return reached
  }
  t.seek=(hour,forward=false)=>{
    const target=Math.max(t.start,Math.min(forward?t.latest.time+1:t.latest.time,Math.round(hour)))
    t.pending={target,from:t.current.time,world:t.current}
    desired=target
    pump()
  }
  t.rebuild=()=>{
    if(!t.pending)return true
    if(!ready || ready.world.time!==t.pending.target)return false
    apply(ready)
    ready=desired=t.pending=null
    return true
  }
  return t
}
