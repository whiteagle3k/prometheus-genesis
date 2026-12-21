import { test } from 'node:test'
import assert from 'node:assert/strict'
import { changes, changePanel, markChanges } from '../src/changes.js'

function example() {
  const people = [{ name:'Ena', born:-900 },{ name:'Ata', born:-400 },{ born:0, died:8 }]
  const first = { people, tribes:[{size:2},{size:0}] }
  const current = {
    time:128,
    people:[
      { ...people[0], know:{ cord:{} } }, { ...people[1], died:85 }, people[2],
      { born:87, died:98 }, { born:103 }, { born:22, external:true },
    ],
    tribes:[{size:2},{size:1}],
    innovation:{
      signal:{ at:23, form:'ma',id:0 },
      first:{ cord:{ at:52, id:0, tech:'cord' }, ash:{ at:50, id:1, tech:'ash' } },
    },
  }
  return { origin:{}, first:JSON.stringify(first), start:20, current, latest:current }
}

test('Change report compares against the checkpoint and counts only local births', () => {
  const t = example()
  const original = JSON.stringify(t)
  const {start, living, births, deaths, camps, skilled, inventions} = changes(t)
  assert.deepEqual(start,{people:2, camps:1})
  assert.deepEqual([living,births,deaths,camps,skilled],[3,2,2,2,1])
  assert.deepEqual(inventions.map(event=>event.tech),['ash','cord'])
  assert.equal(JSON.stringify(t),original)
})

test('Viewing a past hour cannot reveal future inventions or HUD badges', () => {
  const t = example()
  const classes = new Map()
  const button = { classList:{ toggle:(k,v)=>classes.set(k,v) }, setAttribute(){} }
  markChanges(button,t,false)
  assert.equal(classes.get('unread'),true)
  markChanges(button,t,true)
  assert.equal(classes.get('unread'),false)
  const second = example()
  markChanges(button,second,false)
  assert.equal(classes.get('unread'),true)
  second.current = { ...JSON.parse(second.first),time:20,innovation:{first:{}} }
  markChanges(button,second,false)
  assert.equal(classes.get('unread'),false)
  assert.doesNotMatch(changePanel(second,String,String),/pastIdea:|Twisted bark cord/)
})

test('Past discoveries outside a saved time range have no replay link, and names are escaped', () => {
  const t = example()
  t.current.people[0].name = '<img>'
  t.current.innovation.signal.at = 12
  const report = changePanel(t,String,String)
  assert.match(report,/&lt;img&gt;/)
  assert.doesNotMatch(report,/<img>|pastIdea:12/)
  assert.match(report,/pastIdea:52:cord/)
  assert.match(report,/data-a="newTool"/)
  t.current.innovation = null
  assert.doesNotMatch(changePanel(t,String,String),/data-a="newTool"|pastIdea:/)
})
