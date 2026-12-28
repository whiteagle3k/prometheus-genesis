import assert from 'node:assert/strict'
import {kinship,kinBarrier,recentBarrier,recentRelation} from '../web/pedigree.mjs'

// No random draws. Keep only the parent indices and IDs of children for
// independent audit in private scratch. Public data are aggregate counts.
export function observeKin(w,arm){
  assert.ok(['A','B','C','D'].includes(arm) && w.weekly.rangeStudy?.residence)
  w.weekly.recentKin=arm==='B' || arm==='D'
  const births=[]
  const totals={newPairs:0,cousinPairs:0,oldBlocked:0,recentBlocked:0,
    highF:0,doubleCopies:0,novel:0,peakGeneration:0}
  w.onNewPair=(a,b)=>{
    const tie=recentRelation(w,a,b)
    assert.ok(tie==='other' || tie==='cousin')
    totals.newPairs++
    if(tie==='cousin')totals.cousinPairs++
    if(kinBarrier(w,a,b))totals.oldBlocked++
    if(recentBarrier(w,a,b))totals.recentBlocked++
    assert.equal(w.weekly.recentKin?totals.recentBlocked:totals.oldBlocked,0)
  }
  const born=w.onNewborn
  w.onNewborn=p=>{
    born?.(p)
    const f=kinship(w,...p.parents)
    assert.ok(f>=0 && f<=1)
    if(f>=.125)totals.highF++
    totals.doubleCopies+=p.loadVariants.double.length
    totals.novel+=p.loadVariants.novel
    totals.peakGeneration=Math.max(totals.peakGeneration,p.generation)
    births.push([p.id,f])
  }
  return {
    census(row){
      const {observedBirths,sumF,doubleBirths}=w.weekly.stats
      assert.equal(observedBirths,births.length)
      Object.assign(row,totals,{observedBirths,sumF,doubleBirths})
    },
    finish(){
      return {arm,births,parents:w.lineage.map(r=>r[2])}
    }
  }
}
