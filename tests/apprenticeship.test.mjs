import test from 'node:test'
import assert from 'node:assert/strict'
import {apprenticeship,digRoots,score,hoursFor} from '../tools/apprenticeship.mjs'
import {startCraft} from '../tools/valley-craft.mjs'
import {teach,performanceOf} from '../src/innovation.js'
import {project} from '../src/craft.js'
import {Valley} from '../tools/valley.mjs'

const year=8760
function setup(){
  const worker=(id,age)=>({id,name:'P'+id,born:-age*year,tribe:0,generation:id,
    x:0,z:0,energy:100,hunger:0,thirst:0,wound:0,parents:[],memory:[],
    genes:{dexterity:0,learn:.5},mood:{valence:0,confidence:0},agent:{goal:'learn'}})
  const p=worker(2,34),q=worker(3,14),w={time:0,origin:1,yearDays:365,weekly:{weeks:0},people:[p,q]}
  const rules=apprenticeship(w)
  const craft=w.weekly.craft=startCraft(w,true,rules)
  const c={wood:8,fire:1,x:0,z:0,materials:{bone:4,fibre:4,hide:4,resin:4}}
  return {p,q,w,rules,craft,c}
}

test('Tool performance depends on function, binding material, shape and time',()=>{
  assert.equal(hoursFor(['taper'],0),5)
  assert.ok(hoursFor(['taper','heat','fibre','bone'],0)>hoursFor(['taper'],0))
  assert.equal(hoursFor(['taper'],90),4)
  assert.equal(score('forage',['weave','weave']),0)
  assert.ok(score('dig',['taper'])>score('dig',['bend']))
  assert.equal(score('smooth',['abrade','fibre','hide']),0)
  assert.ok(score('smooth',['abrade','resin','bone'])>0)
  assert.notEqual(score('fish',['taper','resin','bone']),score('fish',['taper','fibre','bone']))
})
test('Specialists, novice practice and teaching use separate personal histories',()=>{
  const {w,p,q,rules,c}=setup()
  p.practice={dig:100}
  p.benchHours={dig:89}
  assert.equal(rules.specialist(p,'dig'),false)
  const d=project(p,w,c)
  assert.deepEqual(d.steps,['taper'])
  assert.equal(rules.job([p],c,.2,[q]),0)
  const days=rules.job([p],c,7,[q])
  assert.equal(days,(hoursFor(d.steps,89)+2)/8)
  assert.equal(q.practice.dig,1)
  assert.equal(q.tools,undefined)
  assert.ok(rules.specialist(p,'dig'))
  assert.equal(rules.census().coachingHours,2)
  assert.equal(c.wood,7)
  const composite={task:'dig',steps:['taper','fibre','bone']}
  assert.equal(rules.readyToCopy(q,composite,14),false)
  q.practice.dig=3
  assert.equal(rules.readyToCopy(q,composite,11),false)
  assert.ok(rules.readyToCopy(q,composite,14))
  for(let n=0;n<3;n++){
    w.time+=168
    performanceOf(w,p,'dig')
    teach(w,q,p,()=>{})
  }
  assert.equal(q.know[d.id].teacher,p.id)
  assert.equal(q.wear.dig,0)
  assert.equal(performanceOf(w,q,'dig'),0)
  const old=c.wood
  rules.job([q],c,5)
  assert.equal(c.wood,old-1)
  assert.ok(performanceOf(w,q,'dig')>0)
})
test('Two diggers can only take roots left in the same accessible local patch',()=>{
  const rows=[0,1].map(()=>({request:10,dig:{benefit:.08,cap:11}}))
  const taken=rows.map(()=>Array.from({length:15},(_,i)=>i===3?10:0))
  const patch=(i,stock,eff)=>({i,row:{stock},users:[0,1].map(j=>({j,eff}))})
  const patches=[patch(3,1,1),patch(3,12,.78),patch(5,28,1)]
  assert.equal(digRoots(patches,rows,taken),1)
  assert.deepEqual(patches.map(p=>p.row.stock),[0,12,28])
  for(const [j,r] of rows.entries()){
    assert.equal(r.request,10.5)
    assert.equal(taken[j][3],10.5)
  }
})
test('A capped camp cannot redirect its digging allowance into nuts or vacant plots',()=>{
  const c={x:0,z:0}
  const group=i=>({stock:100,capacity:100,reach:[2]})
  const groups=Array.from({length:15},(_,i)=>[group(i)])
  const field={stock:groups.map(()=>100)}
  const valley=new Valley([c],groups)
  const row={c,request:12,dig:{benefit:.08,cap:12}}
  const [picked]=valley.harvest(field,[row],groups.map((_,i)=>i===3||i===5?.5:0))
  assert.equal(picked[3],6)
  assert.equal(picked[5],6)
  assert.equal(row.dig.extra,0)
})
test('A prepared hide is used once and never creates a second skin',()=>{
  const {rules,c,w,p}=setup()
  const tool={task:'forage',id:'forage-weave-fibre-hide',steps:['weave','fibre','hide'],merit:.4}
  p.tools={forage:tool}
  p.wear={forage:0}
  p.know={[tool.id]:{uses:0,at:0}}
  c.finished=1
  const days=rules.job([p],c,7)
  assert.ok(days>0)
  assert.deepEqual([p.wear.forage,c.finished,c.materials.hide,c.materials.fibre],[120,0,3,3])
  p.wear.forage=0
  rules.job([p],c,7)
  assert.deepEqual([p.wear.forage,c.finished,c.materials.hide,c.materials.fibre],[96,0,2,2])
  assert.equal(w.adaptiveCulture.spent,4)
})
