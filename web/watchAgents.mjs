import {Worker} from 'node:worker_threads'
import {WebSocketServer} from 'ws'
import {randomUUID} from 'node:crypto'
import {available} from './participants.mjs'

const keys={
  open:new Set(['op','seed','cold','settings']),
  store:new Set(['op','from','slot','camps','heroes']),
  restore:new Set(['op','slot','seed']),
  restart:new Set(['op','seed']),
  compare:new Set(['op','from','choice','duration','count']),
  more:new Set(['op','from']),
  keep:new Set(['op','from','index']),
  move:new Set(['op','from','to','heroes','camps'])
}
export function validCommand(command){
  if(!command || typeof command.op!=='string' || !Object.hasOwn(keys,command.op) ||
      Object.keys(command).some(key=>!keys[command.op].has(key)))return false
  if(command.op==='open'||command.op==='restart')return Number.isSafeInteger(command.seed)
  if(command.op==='restore')return [0,1,2,3,4].includes(command.slot) &&
    (command.seed===undefined||Number.isSafeInteger(command.seed))
  if(command.op==='store')return Number.isSafeInteger(command.from) && [0,1,2,3,4].includes(command.slot)
  if(!Number.isSafeInteger(command.from))return false
  if(command.op==='compare')return typeof command.choice==='string' && Number.isSafeInteger(command.duration) &&
    [1,5,10].includes(command.count)
  if(command.op==='keep')return command.index===0||command.index===1
  return command.op==='more'||Number.isSafeInteger(command.to)
}

// Public observation never receives a model key, browser save or account id.
// A server-generated handle is an ephemeral capability for one guest lane.
export function watchAgents(env=process.env){
  const native=available(env)
  const sessions=new Map()
  let worker,stopped=false
  function drop(lane){
    if(!sessions.delete(lane.id))return
    clearTimeout(lane.expiry)
    lane.ws?.terminate()
    worker?.postMessage({id:lane.id,command:{op:'dispose'}})
  }
  function ensureWorker(){
    if(worker)return
    worker=new Worker(new URL('liveWorker.mjs',import.meta.url),{
      resourceLimits:{maxOldGenerationSizeMb:512},
      env:{PATH:env.PATH,TMPDIR:env.TMPDIR||'/tmp',EVOSIM_ENTITIES:native?'native':'portable',
        EVOSIM_PROMETHEUS:env.EVOSIM_PROMETHEUS||'',EVOSIM_DECISION_PYTHON:env.EVOSIM_DECISION_PYTHON||''}
    })
    worker.on('message',({id,seq,packet,error})=>{
      const lane=sessions.get(id)
      if(!lane||lane.seq!==seq)return
      if(error)return drop(lane)
      lane.pending=false
      lane.packet=packet
      if(lane.ws?.readyState===1)lane.ws.send(packet)
    })
    worker.on('error',e=>console.error('Observer worker failed',e.name))
    worker.on('exit',()=>{
      worker=null
      for(const lane of sessions.values())drop(lane)
    })
  }
  function bind(ws){
    let lane,alive=true
    const heartbeat=setInterval(()=>{
      if(!alive || !lane)return ws.terminate()
      alive=false
      ws.ping()
    },30000)
    heartbeat.unref()
    ws.on('pong',()=>{alive=true})
    ws.on('error',()=>ws.terminate())
    ws.on('close',()=>{
      clearInterval(heartbeat)
      if(lane?.ws!==ws)return
      lane.ws=null
      lane.expiry=setTimeout(()=>drop(lane),60000)
      lane.expiry.unref()
    })
    ws.on('message',(data,binary)=>{
      try{
        if(binary||stopped)return ws.close(1008)
        const {id,seq,command}=JSON.parse(data)
        if(!Number.isSafeInteger(seq)||seq<1||!validCommand(command))return ws.close(1008)
        if(!lane){
          if(id){
            const found=sessions.get(id)
            if(!found || found.ws?.readyState===1)return ws.close(1008,'Expired session')
            lane=found
            clearTimeout(lane.expiry)
          }else{
            if(seq!==1||command.op!=='open')return ws.close(1008)
            if(sessions.size>=12)return ws.close(1013)
            lane={id:randomUUID(),seq:0}
            sessions.set(lane.id,lane)
          }
          lane.ws=ws
          ws.send(JSON.stringify({id:lane.id}))
          // Idempotent reconnect. Never execute an uncertain move twice.
          if(seq===lane.seq){
            if(!lane.pending)ws.send(lane.packet)
            return
          }
        }
        if(lane.pending || seq!==lane.seq+1 || id && id!==lane.id)return ws.close(1008,'Stale request')
        lane.seq=seq
        lane.pending=true
        lane.packet=null
        ensureWorker()
        worker.postMessage({id:lane.id,seq,command})
      }catch{ws.close(1008)}
    })
  }
  return {native,bind,async close(){
    stopped=true
    for(const lane of sessions.values())drop(lane)
    if(worker){
      const ended=new Promise(resolve=>worker.once('exit',resolve))
      worker.postMessage({stop:true})
      await ended
    }
  }}
}

export function attachWatch(server,agents,production){
  const sockets=new WebSocketServer({noServer:true,maxPayload:16384,perMessageDeflate:false})
  server.on('upgrade',(req,socket,head)=>{
    const {host,origin}=req.headers
    const safeHost=production ? host==='evosim.ai' && req.headers['x-forwarded-proto']==='https'
      : /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
    if(!safeHost || origin!==(production?'https://':'http://')+host ||
        req.url!=='/watch-agents'||sockets.clients.size>=32)return socket.destroy()
    sockets.handleUpgrade(req,socket,head,ws=>agents.bind(ws))
  })
  return ()=>{for(const socket of sockets.clients)socket.terminate();sockets.close()}
}
