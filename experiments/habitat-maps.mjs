// A compact run-length encoding of walkable land, sampled at the simulation grid.
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {rangeTrial,studySeeds} from '../src/annualPersistence.js'
import {bounds,land} from '../src/island.js'

const maps={}
for(const seed of studySeeds){
  const w=rangeTrial(seed,'AG'),strips=[]
  for(let z=-bounds.z;z<=bounds.z;z++){
    let left
    for(let x=-bounds.x;x<=bounds.x+1;x++){
      if(land(x,z)){left??=x;continue}
      if(left==null)continue
      strips.push([left,z,x-left])
      left=null
    }
  }
  maps[seed]={strips,km:w.region.km,camps:w.tribes.map(c=>[c.x,c.z])}
}
writeFileSync(join(process.argv[2],'terrain.json'),JSON.stringify(maps)+'\n')
