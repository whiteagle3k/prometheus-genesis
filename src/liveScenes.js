import { activities } from './storyline.js'
import { observation, wolfEncounter } from './fieldNotes.js'
import { subjects } from './spotlight.js'

// Pick from the visible hour only. Nothing here ticks the world, reveals
// the result of a strike or consumes randomness from the simulation.
export function liveScenes(w,first,activity){
  const cards=[],seen=new Set()
  function person(p){
    if(!p||p.died||cards.length===2)return
    const key=observation(w,p)??p.action
    if(seen.has(key)||cards.some(c=>c.actor===p))return
    const art=['fish','hunt','forage','carry','sleep','wood'].includes(key)?key:null
    cards.push({actor:p,key,art,camp:w.tribes[p.tribe].name})
    seen.add(key)
  }
  person(first)
  const {hunt,delivery,work}=activities(w)
  for(const p of [...hunt,...delivery,...work,...subjects(w)]){
    if(cards.length===2)break
    person(p)
  }
  const animals=w.animals.filter(a=>!a.dead)
  const wolves=animals.filter(a=>a.kind===7)
  const wolf=wolves.find(a=>wolfEncounter(w,a))??
    wolves.find(a=>['track','chase','range'].includes(activity(a)))??
    wolves.find(a=>activity(a)!=='rest')??wolves[0]
  const wild=wolf??animals.find(a=>a.migrating||a.flee>w.time)??animals[0]
  if(wild)cards.push({actor:wild,key:'animal',art:wolf?'wolf':null})
  return cards
}
