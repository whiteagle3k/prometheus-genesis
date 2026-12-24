import valley from './audio/valley.mp3'
import day from './audio/day.mp3'
import night from './audio/night.mp3'
import rain from './audio/rain.mp3'
import river from './audio/river.mp3'
import fire from './audio/fire.mp3'
import actions from './audio/actions.mp3'
import { cues } from './audio/cues.js'
import { landscape, activitySounds } from './soundScene.js'
import { translate as tr } from './i18n.js'

const storage = 'evosim:audio:v1'
const AudioEngine = window.AudioContext || window.webkitAudioContext
let bits
try {
  bits = window===parent ? localStorage.getItem(storage) : new URLSearchParams(location.search).get('mix')
} catch {}
const enabled = { music:bits?.[0]!=='0', world:bits?.[1]!=='0' }
const failed = new Set()
const icons = {
  music:'<path d="M8 17V6l12-3v11M8 10l12-3"/><ellipse cx="5" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="15" rx="3" ry="2.5"/>',
  world:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12"/>',
}
function label(bus) {
  if (!AudioEngine || failed.has(bus)) return tr('Audio unavailable')
  if (bus==='music') return tr(enabled.music ? 'Turn music off' : 'Turn music on')
  return tr(enabled.world ? 'Turn world sounds off' : 'Turn world sounds on')
}
export function audioButtons() {
  return Object.keys(icons).map(bus =>
    '<button type="button" class="tool" data-audio="'+bus+'" title="'+label(bus)+
    '" aria-label="'+tr(bus==='music'?'Music':'World sounds')+'" aria-pressed="'+enabled[bus]+'"'+
    (!AudioEngine || failed.has(bus) ? ' disabled' : '')+'>'+
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+
    icons[bus]+'<path class="muteLine" d="M3 3l18 18"/></svg></button>').join('')
}
export function refreshAudio() {
  for (const button of document.querySelectorAll('button[data-audio]')) {
    const bus = button.dataset.audio
    button.disabled = !AudioEngine || failed.has(bus)
    button.title = label(bus)
    button.setAttribute('aria-label',tr(bus==='music'?'Music':'World sounds'))
    button.setAttribute('aria-pressed',String(enabled[bus] && !button.disabled))
  }
}

const assets = {valley, day, night, rain, river, fire, actions}
const beds = new Map(), active = new Set()
const listen = activitySounds()
let context, music, world, close, sprite, last = -Infinity, lastWorld, lastTime, sleepTimer
function volume(output, initial=0) {
  const node = context.createGain()
  node.gain.value = initial
  node.connect(output)
  return node
}
function channel(output, gain, pan) {
  const level = volume(output,gain)
  if (!context.createStereoPanner) return {input:level,level}
  const input = context.createStereoPanner()
  input.pan.value=pan
  input.connect(level)
  return {input, level, pan:input.pan}
}
function play(source, track) {
  source.connect(track.input)
  source.onended = () => {
    source.disconnect()
    track.input.disconnect()
    track.level.disconnect()
    active.delete(source)
  }
  active.add(source)
}
async function load(key) {
  const raw = atob(assets[key])
  const data = new Uint8Array(raw.length)
  for (let i=0;i<raw.length;i++) data[i]=raw.charCodeAt(i)
  const buffer = await context.decodeAudioData(data.buffer)
  if (key==='actions') {
    sprite=buffer
    return
  }
  const track = channel(key==='valley' ? music : world,0,0)
  const source = context.createBufferSource()
  source.buffer=buffer
  source.loop=true
  source.connect(track.input)
  beds.set(key,track)
  source.start()
  last=-Infinity
}
function start() {
  if (document.hidden || !AudioEngine || (!enabled.music && !enabled.world)) return
  clearTimeout(sleepTimer)
  if (!context) {
    try {
      context = new AudioEngine()
      music=volume(context.destination,+enabled.music)
      world=volume(context.destination,0)
      close=volume(world)
      for (const key of Object.keys(assets)) load(key).catch(()=>{
        if (key==='valley') failed.add('music')
        console.warn('EvoSim audio unavailable',key)
        refreshAudio()
      })
    } catch {
      failed.add('world')
      failed.add('music')
      refreshAudio()
      return
    }
  }
  if (context.state!=='running') context.resume().catch(()=>{})
}
// Safari may only grant activation at the end of a touch gesture.
for (const event of ['pointerdown','pointerup','keydown','click'])
  addEventListener(event,e=>{
    if (!e.target.closest?.('[data-audio]') && context?.state!=='running') start()
  },true)
function visibility() {
  if (!context) return
  if (document.hidden) context.suspend().catch(()=>{})
  else start()
}
document.addEventListener('visibilitychange',visibility)
addEventListener('pagehide',()=>context?.suspend().catch(()=>{}))
addEventListener('pageshow',visibility)
addEventListener('click',e=>{
  const button = e.target.closest?.('button[data-audio]')
  if (!button || button.disabled) return
  e.stopPropagation()
  const bus = button.dataset.audio
  enabled[bus]=!enabled[bus]
  const value = [+enabled.music,+enabled.world].join('')
  try {
    if (window!==parent) parent.postMessage(storage+':'+value,location.origin)
    else localStorage.setItem(storage,value)
  } catch { /* Storage may be unavailable in private windows. */ }
  start()
  if (context) {
    music.gain.setTargetAtTime(+enabled.music,context.currentTime,.028)
    if (!enabled.world) {
      world.gain.setTargetAtTime(0,context.currentTime,.028)
      pauseSound()
    }
    if (!enabled.music && !enabled.world)
      sleepTimer=setTimeout(()=>context.suspend().catch(()=>{}),180)
    last=-Infinity
  }
  refreshAudio()
},true)

export function pauseSound() {
  if (!context || !active.size) return
  const now=context.currentTime
  close.gain.setTargetAtTime(0,now,.012)
  for (const source of active) source.stop(now+.06)
  active.clear()
}
function sound(cue,now) {
  const parts=cue.parts ?? [cue.key]
  if (active.size+parts.length>9) return
  for (const part of parts) {
    if (!cues[part]) continue
    const [offset,length]=cues[part]
    const source=context.createBufferSource()
    source.buffer=sprite
    source.playbackRate.value=cue.pitch
    play(source,channel(close,cue.gain,cue.pan))
    source.start(now,offset,length)
    now+=length/cue.pitch-.02
  }
}

// All audio runs at wall-clock speed. Only sample the visible frame, even
// after a seek or a tab switch. Never try to catch up with model time.
export function updateSound(w,positions,camera,banks,daylight,wet,quiet,moving) {
  if (context?.state!=='running' || document.hidden || (!enabled.music && !enabled.world)) return
  const now=context.currentTime
  if (now-last<.055) return
  last=now
  if (!moving || lastWorld!==w || w.time<lastTime || w.time>lastTime+1) pauseSound()
  lastWorld=w
  lastTime=w.time
  const mix=landscape(w,camera,banks,daylight,wet,quiet)
  for (const [key,track] of beds) {
    const [gain,pan]=mix.beds[key]
    track.level.gain.setTargetAtTime(gain,now,.32)
    track.pan?.setTargetAtTime(pan,now,.18)
  }
  world.gain.setTargetAtTime(enabled.world ? mix.world : 0,now,enabled.world ? .23 : .028)
  const live=enabled.world && moving && !quiet
  if (live) close.gain.setTargetAtTime(mix.detail,now,.12)
  if (sprite && enabled.world)
    for (const cue of listen(w,positions,camera,now,daylight,live)) sound(cue,now)
}
