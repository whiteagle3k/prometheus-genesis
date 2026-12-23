// Run from the repository root with Node 22. Each process owns one world.
// Keep trial output separate from the published archive, including on failure.
import {spawn} from 'node:child_process'
import {closeSync,mkdirSync,openSync,renameSync,existsSync} from 'node:fs'
import {join,dirname,resolve} from 'node:path'
import {studySeeds} from '../src/annualPersistence.js'

const [directory,workers='2',subset='all']=process.argv.slice(2)
const parallel=Number(workers)
if(!directory || !Number.isInteger(parallel) || parallel<1 || !['all','mechanisms','full','short','list'].includes(subset))
  throw Error('Usage: node experiments/resilience-grid.mjs OUTPUT_DIRECTORY [WORKERS] [all|mechanisms|full|short|list]')
const root=resolve(directory)
const jobs=[]
function job(folder,variant,seed,high=false,omit='') {
  const name=seed+(omit?'-'+omit:'')+'.jsonl'
  const output=join(root,folder,name)
  const memory=omit==='addMemory'
  const args=['experiments/annual-persistence.mjs',variant,String(seed),omit?'5':'200']
  if(omit && !memory)args.push('',omit)
  const group=!omit?'full':memory||omit==='ageDamage'?'mechanisms':'short'
  if(subset==='all' || subset==='list' || subset===group)
    jobs.push({output,args,high,memory,nights:folder.startsWith('overnight/'),
      river:folder.startsWith('river/'),unbounded:folder.startsWith('recovery/'),
      deep:/^(rested|recovery|river)\//.test(folder)})
}
for(const seed of studySeeds) {
  for(const a of ['seasonal','seasonalCold'])job(a,a,seed)
  for(const b of ['resilient','resilientCold']) {
    job('balanced/'+b,b,seed)
    job('overnight/'+b,b,seed)
    job('recovery/'+b,b,seed)
    job('rested/'+b,b,seed)
    job('river/'+b,b,seed)
    job(b,b,seed,true)
  }
  for(const k of ['hunting','humanChanges','stamina','physiology','logistics'])
    job('omissions','resilient',seed,true,k)
  for(const k of ['hunting','logistics','ageDamage','addMemory'])
    job('balanced/omissions','resilient',seed,false,k)
}
if(subset==='list'){
  console.log(JSON.stringify(jobs,null,2))
} else {
  for(const {output} of jobs)if(existsSync(output)||existsSync(output+'.partial'))throw Error('Existing result: '+output)
  const work=async()=>{
    while(jobs.length){
      const {output,args,high,memory,nights,deep,unbounded,river}=jobs.shift()
      const tmp=output+'.partial'
      mkdirSync(dirname(output),{recursive:true})
      const fd=openSync(tmp,'wx')
      try {
        await new Promise((ok,fail)=>{
          const child=spawn(process.execPath,args,{env:{...process.env,EVOSIM_STRAIN:high?'high':'standard',
            EVOSIM_NIGHTS:nights||deep?'1':'0',EVOSIM_RECOVERY:deep?'1':'0',EVOSIM_UNBOUNDED:unbounded?'1':'0',
            EVOSIM_RIVER:river?'1':'0',EVOSIM_WOLF_MEMORY:memory?'1':'0'},stdio:['ignore',fd,'inherit']})
          child.once('error',fail)
          child.once('exit',(status,signal)=>status===0?ok():fail(Error(output+' '+(signal??status))))
        })
      } finally { closeSync(fd) }
      renameSync(tmp,output)
      console.log('Finished',output)
    }
  }
  await Promise.all(Array.from({length:Math.min(parallel,jobs.length)},work))
}
