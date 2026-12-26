// Abstract recessive load. Every founder starts with two private variants.
// Each variant segregates independently. A double copy always transmits one.
// The draw stream is separate from movement, mate choice and trait mutation.
export function inheritLoad(seed,id,parents=[],rate=.02){
  let x=(seed^Math.imul(id+1,0x9e3779b1))>>>0
  function draw(){
    x=(x+0x6d2b79f5)>>>0
    let y=Math.imul(x^(x>>>15),x|1)
    y^=y+Math.imul(y^(y>>>7),y|61)
    return ((y^(y>>>14))>>>0)/4294967296
  }
  if(!parents.length)return {single:[id*3,id*3+1],double:[],novel:0}
  const single=new Set(),double=[]
  for(const parent of parents){
    const load=parent.loadVariants
    for(const v of [...load.double,...load.single.filter(()=>draw()<.5)]){
      if(single.delete(v))double.push(v)
      else single.add(v)
    }
  }
  const novel=Number(draw()<rate)
  if(novel)single.add(id*3+2)
  return {single:[...single],double,novel}
}

export function assignLoad(w,a,parents){
  if(a.loadVariants)return
  const wild=a.type==='animal'
  if(!parents)parents=wild?[]:a.parents.map(id=>w.people[id])
  for(const parent of parents)if(!parent.loadVariants)assignLoad(w,parent)
  a.loadVariants=inheritLoad(w.origin^(wild?0x24bdfab:0),wild?a.uid:a.id,parents)
}

// Pregnancies can precede agent setup. A sire snapshot carries a resource
// UID, never a human identity. Preserve the father's actual variants when
// known, even if he subsequently dies or the world is saved and reloaded.
export function retainSireLoad(w,sire,father){
  if(sire.loadVariants)return
  const animal=father??w.animals.find(a=>a.uid===sire.uid)
  if(animal && !animal.loadVariants)assignLoad(w,animal)
  sire.loadVariants=animal?.loadVariants??inheritLoad(w.origin^0x24bdfab,sire.uid)
}

export function burden(a){
  return Math.min(.25,(a.loadVariants?.double.length??0)*.05)
}
