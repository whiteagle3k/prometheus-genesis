// Recursive pedigree kinship. The lineage is append-only. A founder with no
// recorded parents is unrelated to every other founder and is not inbred.
// Memoization is per world and is deliberately absent from serialized saves.
const tables=new WeakMap()
export function kinship(w,a,b){
  let table=tables.get(w)
  if(!table)tables.set(w,table=new Map())
  function phi(i,j){
    const l=w.lineage[i], r=w.lineage[j]
    if(!l || !r)throw Error('Missing pedigree member')
    if(l[1]<r[1] || (l[1]===r[1] && i<j))return phi(j,i)
    const key=i+':'+j
    if(table.has(key))return table.get(key)
    const [mother,father]=l[2]
    let value
    if(!l[2].length)value=i===j?.5:0
    else{
      if(!(w.lineage[mother]?.[1]<l[1] && w.lineage[father]?.[1]<l[1]))
        throw Error('Pedigree parent must predate child')
      value=i===j?(1+phi(mother,father))/2:(phi(mother,j)+phi(father,j))/2
    }
    table.set(key,value)
    return value
  }
  return phi(a,b)
}

function ancestor(w,id,target){
  const born=w.lineage[target][1]
  const queue=[id], seen=new Set()
  while(queue.length){
    const i=queue.pop()
    if(i===target)return true
    if(seen.has(i) || w.lineage[i][1]<=born)continue
    seen.add(i)
    queue.push(...w.lineage[i][2])
  }
  return false
}

// A risk screen for the simulation, not a reconstruction of a marriage rule.
// Women and men both wait through a full annual cycle for a less related
// option. Direct ancestors, avuncular and sibling pairs remain ineligible.
export function kinBarrier(w,p,q){
  const f=kinship(w,p.id,q.id)
  if(!f)return false
  if(f>=.125 || ancestor(w,p.id,q.id) || ancestor(w,q.id,p.id))return true
  const avuncular=(a,b)=>a.parents.some(i=>w.lineage[i][2].some(k=>b.parents.includes(k)))
  if(avuncular(p,q) || avuncular(q,p))return true
  if(f<1/16)return false
  return w.time-Math.max(p.unpairedSince??w.time,q.unpairedSince??w.time)<8760
}

// The island experiment separates recognizable family ties from the
// probability of identity by descent relative to all recorded founders.
// A recent link can be traced through either parent, including half siblings.
export function recentRelation(w,p,q){
  if(p.id===q.id || ancestor(w,p.id,q.id) || ancestor(w,q.id,p.id))return 'line'
  const shared=(a,b)=>a.some(i=>b.includes(i))
  if(shared(p.parents,q.parents))return 'sibling'
  const grandparents=a=>a.parents.flatMap(id=>w.lineage[id][2])
  const a=grandparents(p),b=grandparents(q)
  if(shared(a,q.parents) || shared(b,p.parents))return 'avuncular'
  return shared(a,b)?'cousin':'other'
}

export function recentBarrier(w,p,q){
  const relation=recentRelation(w,p,q)
  if(relation==='other')return false
  if(relation!=='cousin')return true
  return w.time-Math.max(p.unpairedSince??w.time,q.unpairedSince??w.time)<8760
}
