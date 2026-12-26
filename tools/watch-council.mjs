// Operator-only. Accept a public synthetic seed, never a save or a prompt.
import {writeFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {watchWorld} from '../src/annualPersistence.js'
import {prepareAgents} from '../src/entities.js'
import {decisionsFor} from '../src/living.js'
import {tick} from '../src/world.js'
import {participants} from '../web/participants.mjs'
import {guidedTick,teacherFor} from '../web/decisions.mjs'
import assert from 'node:assert/strict'

const [input,path]=process.argv.slice(2)
const seed=Number(input)
const world=watchWorld(seed), id=randomUUID()
const teacher=teacherFor(id,{living:true,mode:'solo'},{...process.env,
  EVOSIM_DECISION_GAME:id,EVOSIM_DECISION_LIMIT:'8'})
if(!teacher||!path)throw Error('Provide a Watch seed, a new file and a configured Gemini bridge.')
const backend=participants({...process.env,EVOSIM_ENTITIES:'native'})
try{
  for(let i=0;i<24;i++){
    await prepareAgents(world,backend)
    await guidedTick(world,teacher)
  }
  const {record}=world.living
  const replay=watchWorld(seed)
  decisionsFor(replay,{history:record})
  while(replay.time<world.time)tick(replay)
  assert.deepEqual(replay,world)
  const people=world.people.filter(p=>p.agent.advice)
  if(!people.length)throw Error('No verified individual answers')
  writeFileSync(path,JSON.stringify({seed,model:'gemini-decision-2',record},null,2)+'\n',{flag:'wx'})
  console.log({seed,people:people.length,accepted:world.living.teacher,learned:world.living.learned})
}finally{await backend.close()}
