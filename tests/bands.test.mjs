import test from 'node:test'
import assert from 'node:assert/strict'
import { foundingValues } from '../src/evolution.js'
import { annualIsland } from '../src/annualPersistence.js'
import { selectGuide, leaderOf, served, propose, introductions, reserveProvider, localPairs } from '../src/bands.js'
import { campSupport } from '../src/campSupport.js'
import { seasonalStep } from '../src/seasonalMoves.js'
import { DAY, yearHours } from '../src/species.js'
import { hearthReport, returnStory } from '../src/community.js'
import { spoil, energyBalance } from '../src/nutrition.js'
import { changeHome } from '../src/settlements.js'
import { attackMemory } from '../src/exchange.js'
import { Timeline } from '../src/timeline.js'
import { checksum } from '../experiments/living-census.mjs'
import { recordText } from '../src/recordText.js'
import { setLanguage } from '../src/i18n.js'

const world=()=>annualIsland(6648,'resilient',{community:true,socialBands:true})
const log=()=>{}
function camps(){
  const w=world(),c=w.tribes[1],h=w.tribes[3]
  const [a,b]=w.people.filter(p=>p.tribe===c.id)
  const [q]=w.people.filter(p=>p.tribe===h.id)
  w.time=DAY+6
  for(const p of [a,b,q]){
    const site=w.tribes[p.tribe]
    Object.assign(p,{born:w.time-23*yearHours(w),x:site.x,z:site.z,sex:0,action:'explore',
      hp:100,energy:100,hunger:20,thirst:0,wound:0,load:0,parents:[],path:null,bonds:{},
      lactatingUntil:0,trek:null,returning:false,settling:false,provisions:null,flask:0})
  }
  for(const p of w.people)if(![a,b,q].includes(p) && [c.id,h.id].includes(p.tribe))p.died=1
  c.size=2
  h.size=1
  c.water=12
  c.contacts={[h.id]:{at:w.time,x:h.x,z:h.z}}
  delete c.guide
  return {w,c,h,a,b,q,people:[a,b,q]}
}

test('Original trait values are counted by locus, across homes and both copies',()=>{
  const w={people:[{born:-50,alleles:[60,60,70,80],died:12},
    {born:-20,alleles:[90,90,90,90],external:true},
    {born:14,alleles:[70,60,80,80],tribe:2}]}
  assert.equal(foundingValues(w),2/3)
  w.people[2].tribe=0
  assert.equal(foundingValues(w),2/3)
  w.people[2].died=21
  assert.equal(foundingValues(w),0)
  assert.equal(foundingValues(world()),1)
})

test('A trusted adult can lead, influence a close choice, lose the role or be replaced',()=>{
  const {w,c,h,a,b}=camps()
  b.bonds[a.id]=85
  for(let i=0;i<5;i++){served(w,a);w.time++}
  selectGuide(w,c,[a,b],log)
  assert.equal(leaderOf(w,c),a)
  const options=[['discover',.51],['provision',.49],['shelter',.1]]
  a.hunger=78
  propose(w,c,[b],options)
  assert.equal(options[0][0],'discover')
  propose(w,c,[a,b],options)
  assert.equal(options[0][0],'provision')
  b.bonds[a.id]=0
  a.bonds[b.id]=90
  w.time+=yearHours(w)
  selectGuide(w,c,[a,b],log)
  assert.equal(leaderOf(w,c),b)
  changeHome(w,b,h)
  assert.equal(leaderOf(w,c),null)
  selectGuide(w,c,[a],log)
  assert.equal(c.guide,undefined)
})

test('A meeting requires presence, unrelated adults, mutual bonds and a peaceful route',()=>{
  for(const reason of ['absent','kin','conflict','one meeting','joined']){
    const {w,c,h,a,q,people}=camps()
    q.sex=1
    Object.assign(a,{visit:h.id,trek:{x:h.x,z:h.z},x:h.x,z:h.z})
    if(reason==='absent')a.x=c.x
    if(reason==='kin')a.parents=[q.id]
    if(reason==='conflict')attackMemory(w,c.id,h.id)
    const parents=[...a.parents],origin=a.birthCamp
    for(let i=0;i<(reason==='one meeting'?1:20) && a.tribe===c.id;i++){
      introductions(w,people,log)
      w.time+=6
    }
    const joined=reason==='joined'
    assert.equal(a.tribe,joined?h.id:c.id,reason)
    assert.equal(w.bands.stats.mutualMoves,Number(joined))
    assert.equal(a.birthCamp,origin)
    assert.deepEqual(a.parents,parents)
    if(joined)assert.equal(a.lastMove.contact,q.id)
  }
})

test('The only local parent of a young child cannot leave on a visit',()=>{
  const {w,c,a,b}=camps()
  assert.equal(reserveProvider(w,a,c),false)
  const child=w.people.find(p=>p.died&&p.tribe===c.id)
  Object.assign(child,{died:null,born:w.time-5*yearHours(w),parents:[a.id]})
  assert.equal(reserveProvider(w,a,c),true)
  assert.equal(reserveProvider(w,b,c),false)
})

test('A remnant assembles, walks with finite supplies and merges even without a potential pair',()=>{
  for(const reason of ['safe','gone','full','conflict']){
    const {w,c,h,a,b,people}=camps()
    assert.equal(localPairs(w,people),0)
    campSupport(w,people,log)
    assert.ok(c.assembly)
    assert.ok(!c.relocation)
    w.time++
    campSupport(w,people,log)
    assert.equal(c.relocation.host,h.id)
    assert.equal(a.tribe,c.id)
    assert.equal(energyBalance(w),0)
    if(reason==='gone')h.size=0
    if(reason==='full')h.size=17
    if(reason==='conflict')attackMemory(w,h.id,c.id)
    for(let i=0;c.relocation && i<160;i++){
      w.time++
      for(const p of [a,b])seasonalStep(w,p,c)
      campSupport(w,people,log)
      assert.equal(energyBalance(w),0)
    }
    assert.ok(!c.relocation)
    const merged=reason==='safe'
    assert.equal(c.mergedInto,merged?h.id:undefined)
    assert.equal(w.bands.stats.fusions,Number(merged))
    assert.equal(w.bands.stats.fusionReturns,Number(!merged))
    for(const p of [a,b]){
      assert.equal(p.tribe,merged?h.id:c.id)
      assert.equal(p.birthCamp,c.id)
    }
  }
})

test('Reported capacity expires, and an assembly still needs rations for the return leg',()=>{
  for(const reason of ['unknown','stale','crowded','hungry','no reserve','ready']){
    const {w,c,h,a,people}=camps()
    w.bands.reports=true
    c.contacts={}
    if(reason==='crowded')h.water=h.size+1
    if(reason==='hungry')spoil(h,h.food)
    const report=hearthReport(w,h)
    if(reason==='unknown')delete report.space
    a.heardRoute=report
    returnStory(w,a,c)
    if(reason==='stale')w.time+=35*DAY
    campSupport(w,people,log)
    const available=reason==='ready' || reason==='no reserve'
    assert.equal(!!c.assembly,available,reason)
    if(!available)continue
    if(reason==='no reserve')spoil(c,c.food-1)
    w.time++
    campSupport(w,people,log)
    assert.equal(!!c.relocation,reason==='ready',reason)
    assert.equal(energyBalance(w),0)
  }
  const w=annualIsland(6648,'resilient',{community:true,socialBands:'reports'})
  assert.equal(Timeline.fresh(w).origin.rules.socialBands,'reports')
})

test('A viable camp or stale address does not trigger an emergency move',()=>{
  for(const stale of [false,true]){
    const {w,c,h,b,people}=camps()
    if(stale)c.contacts[h.id].at-=2*yearHours(w)
    else b.sex=1
    campSupport(w,people,log)
    assert.ok(!c.assembly)
  }
})

test('Old worlds stay on earlier rules. New rules and leader IDs survive rewind',()=>{
  assert.equal(annualIsland(6648,'resilient',{community:true}).bands,undefined)
  const w=world(),t=Timeline.fresh(w)
  assert.equal(t.origin.rules.socialBands,true)
  const start=checksum(t.current)
  for(let i=0;i<72;i++)t.advance()
  const end=checksum(t.current)
  t.seek(8)
  while(!t.rebuild(1000)){}
  assert.equal(checksum(t.current),start)
  while(t.reviewing)t.advance()
  assert.equal(checksum(t.current),end)
})

test('Leadership, assembly and merger events translate without changing names',()=>{
  try{
    for(const lang of ['ru','zh','ko']){
      setLanguage(lang,false)
      for(const [text,type] of [['Losa · Chosen to lead the camp','council'],['Losa · Gathering for a move','council'],['Losa merged with Cairn','migration']]){
        assert.notEqual(recordText(text,type),text)
        assert.match(recordText(text,type),/Losa/)
      }
    }
  } finally {setLanguage('en',false)}
})
