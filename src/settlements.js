import { departFamily } from './passage.js'
import { viableSplit } from './riverFood.js'
import { reserveProvider, hostile } from './bands.js'
import { hospitality, partners } from './alliances.js'
import { seekHelp } from './exchange.js'
import { visit,relatives,mature } from './networks.js'
import { migrateCamp } from './seasons.js'
import { divideFood, spoil } from './nutrition.js'
import { clearPath, dist, height, land, rand, returnSteps, water } from './island.js'
import { yearHours, DAY } from './species.js'
import { remember } from './mind.js'

const palette = [
  '#ffad61',
  '#64e5d6',
  '#78bdff',
  '#ffd06b',
  '#ff9477',
  '#a6dfaa',
  '#cdacff',
  '#f2a0cf',
  '#e4df99',
  '#8cdce9',
]
const names =
  'Flint Cedar Lake Pine Reed Heron Birch Ember Alder Moss Otter Ash Raven Willow Stone Fox Larch Juniper Hazel Elm Fern Oak Crane Fernwood Brook Vale Dawn'.split(
    ' ',
  )
const site = (x, z) => ({
  x,
  z,
  spring: water.reduce((a, b) => (dist({ x, z }, b) < dist({ x, z }, a) ? b : a)),
})
export const initialSites = [
  site(-51, 11),
  site(60, 5),
  site(-17, -9),
  site(26, -9),
  site(-11, 37),
  site(26, 38),
]
export const origins = [0, 1, 1, 0, 0, 1]

export function settlement(id, place, parent, ancestry, time) {
  const cycle = Math.floor(id / names.length)
  return {
    id,
    ...place,
    parent,
    ancestry,
    founded: time,
    name: names[id % names.length] + (cycle ? ' ' + (cycle + 1) : ''),
    color: palette[id % palette.length],
    food: 0,
    water: 0,
    fire: 0,
    wood: 0,
    size: 0,
    known: [],
    lastSplit: null,
    closed: null,
  }
}

// A level, dry footprint with a walkable route to a finite water stock.
// Candidate clearings are terrain, not pre-existing villages.
export function clearings(springs, founders = initialSites, riverside = false) {
  const sites = founders.slice()
  for (const s of springs) {
    if (sites.some((c) => c.spring && dist(c.spring, s) < 1)) continue
    if (riverside) {
      const x = Math.round(s.x), z = Math.round(s.z)
      if (land(x,z) && !sites.some(c => dist(c,{x,z})<16))
        sites.push({x,z,spring:{x:s.x,z:s.z}})
      continue
    }
    let best,
      score = Infinity
    for (let i = 0; i < 32; i++) {
      const x = s.x + Math.round(Math.cos((i * Math.PI) / 16) * 8)
      const z = s.z + Math.round(Math.sin((i * Math.PI) / 16) * 8)
      const p = { x, z, spring: { x: s.x, z: s.z } }
      if (!land(x, z) || !clearPath(p, s) || sites.some((c) => dist(c, p) < 16)) continue
      let min = 10,
        max = 0
      for (let j = 0; j < 24; j++) {
        const h = height(x + 6 * Math.cos((j * Math.PI) / 12), z + 6 * Math.sin((j * Math.PI) / 12))
        min = Math.min(min, h)
        max = Math.max(max, h)
      }
      if (min > 0.4 && max < 5 && max - min < score) {
        score = max - min
        best = p
      }
    }
    if (best) sites.push(best)
  }
  return sites
}

export function observe(w, p, c) {
  if (!w.network) return
  for (const site of w.sites) {
    if (Math.abs(site.x - p.x) > 9 || Math.abs(site.z - p.z) > 9 || c.known.includes(site.index))
      continue
    if (dist(p, site) < 9 && clearPath(p, site)) c.known.push(site.index)
  }
}

function announce(w, log, p, kind, text, from, to, ids) {
  w.movements.push({ at: w.time, kind, from, to, ids })
  log(w, p, text, kind)
}
export function changeHome(w, p, destination) {
  const source = w.tribes[p.tribe]
  source.size--
  if(source.guide?.id===p.id)delete source.guide
  p.tribe = destination.id
  destination.size++
  p.bed = p.dest = p.path = p.patch = p.work = p.trek = p.hunting = null
  p.sawCamp = false
  p.raidTarget = p.knownCamp = null
  p.returning = p.raiding = false
  p.settling = true
  p.moved = w.time
  remember(w, p, 'New home · ' + destination.name, 0.3)
}

// A visitor can settle after personal contact. Affiliation changes, pedigree does not.
export function join(w, p, host, log) {
  if (
    !w.network ||
    p.tribe === host.tribe || p.expedition || w.tribes[p.tribe].relocation || w.tribes[host.tribe].relocation ||
    p.stay ||
    p.errand ||
    p.raiding ||
    p.load ||
    p.due ||
    w.time - p.born < 16 * yearHours(w) ||
    w.time - host.born < 16 * yearHours(w) ||
    w.time - p.moved < yearHours(w) ||
    (p.bonds[host.id] || 0) < 3 ||
    p.hp < 45 ||
    host.hp <= 0
  )
    return false
  const to = w.tribes[host.tribe],
    from = w.tribes[p.tribe]
  if (dist(p, to) > 7 || dist(host, to) > 7 || to.food < to.size || !to.water || to.size >= 18)
    return false
  if (
    p.sex &&
    (w.provisioning || p.nextChild > w.time - 6 * yearHours(w)) &&
    w.people.some((q) => !q.died && q.parents[0] === p.id && w.time - q.born < (w.provisioning ? 12 : 8) * yearHours(w))
  )
    return false
  // The last provider cannot leave dependent children behind to join a visitor.
  if (w.provisioning && from.size > 1 && !w.people.some(q =>
    q !== p && !q.died && q.tribe === from.id && w.time - q.born >= 12 * yearHours(w))) return false
  if(w.bands && (p.stay || host.stay || p.ill || host.ill || from.assembly || to.assembly ||
    hostile(w,from.id,to.id) || reserveProvider(w,p,from)))return false
  const mutual = (w.households?.local || w.bands) && p.visit===to.id && mature(w,p) && mature(w,host) &&
    p.sex!==host.sex && !relatives(w.people,p,host) && p.bonds[host.id]>5 && host.bonds[p.id]>5
  if(w.bands && p.visit===to.id && (!mutual || p.grudges?.[host.id]>0 || host.grudges?.[p.id]>0))return false
  const chance =
    (mutual ? 0.35 : 0.04) +
    (from.size < 7 ? 0.35 : 0) +
    (from.ledger.leanStreak > 1 ? 0.15 : 0) +
    Math.min(0.25, p.bonds[host.id] / 100)
  if (rand(w) > chance) return false
  if ((w.links?.visits || w.provisioning || w.bands) && p.visit === to.id) {
    if(p.sex===host.sex||!mature(w,host)||relatives(w.people,p,host)||!(host.bonds[p.id]>2))return false
    if (w.links) w.links.settled++
    else if(w.provisioning)w.provisioning.settled++
  }
  if(mutual && w.households?.local)w.households.stats.joins++
  if(w.bands && mutual){
    w.bands.stats.mutualMoves++
    to.newcomers=(to.newcomers??0)+1
    p.visit=null
    p.lastMove={at:w.time,from:from.id,to:to.id,contact:host.id}
  }
  changeHome(w, p, to)
  p.returning = true
  announce(
    w,
    log,
    p,
    'migration',
    p.name + ' joined ' + to.name + ' from ' + from.name,
    from.id,
    to.id,
    [p.id],
  )
  return true
}

function chooseSite(w, c) {
  let best,
    score = 0
  for (const index of c.known) {
    const s = w.sites[index]
    if (w.tribes.some((other) => other.size && dist(other, s) < 19)) continue
    if (w.persistence?.mobility && w.tribes.some(other =>
      other.relocation && !other.relocation.returning && dist(w.sites[other.relocation.site],s) < 19)) continue
    const steps = returnSteps(s, c)
    if (steps > 45) continue
    if (!s.spring) continue
    if(w.steward){
      const r=c.reports?.[index]
      if(!r || w.time-r.at>60*DAY || r.water<12 || r.value<18)continue
      const value=(r.value+r.water*.15)*(1-(w.time-r.at)/(120*DAY))/(steps+8)
      if(value>score){best=s;score=value}
      continue
    }
    const bank = w.springs.find((r) => r.x === s.spring.x && r.z === s.spring.z)
    if (!bank || bank.available < 12) continue
    let food = 0
    for (const g of w.groves)
      if (Math.abs(g.x - s.x) < 14 && dist(s, g) < 14 && clearPath(s, g)) food += g.available
    const value = (food + bank.available * 0.15) / (steps + 8)
    if (food >= 18 && value > score) {
      best = s
      score = value
    }
  }
  return best
}

export function splitBand(w, c, members, log) {
  const strained=w.steward && c.outlook?.strain>=7
  const pressure = w.campNetwork ? c.size-(strained ? 14 : 18) : w.riverFood ? c.size-(strained ? 17 : 20) :
    c.size - 15 + (c.ledger.leanStreak >= 2 || strained ? 3 : 0)
  if (
    pressure <= 0 || members.some(p=>p.stay || p.expedition) ||
    w.time - c.founded < (w.campNetwork?yearHours(w)/4:yearHours(w)) ||
    (c.lastSplit != null && w.time - c.lastSplit < yearHours(w)) ||
    c.food < (w.provisioning ? c.size * 1.5 : 8) ||
    c.water < 10
  )
    return
  const adults = members.filter(
    (p) => w.time - p.born >= 16 * yearHours(w) && p.hp >= 55 && !p.ill && !p.errand && !p.load && dist(p, c) < 8,
  )
  if (adults.length < 5) return
  adults.sort((a, b) => b.genes.curious - a.genes.curious)
  const leader = adults[0]
  if (rand(w) > Math.min(0.85, 0.09 * pressure + 0.2 * leader.genes.curious)) return
  const place = chooseSite(w, c)
  if (!place) return
  const affinity = (p) => (leader.bonds[p.id] || 0) + (p.bonds[leader.id] || 0) + 25 * p.genes.curious
  const allies = adults.slice(1).sort((a, b) => affinity(b) - affinity(a))
  const partner = allies.find(
    (p) =>
      p.sex !== leader.sex &&
      (!(w.links?.visits || w.provisioning) || !relatives(w.people,p,leader)) &&
      !p.parents.includes(leader.id) &&
      !leader.parents.includes(p.id) &&
      !leader.parents.some((id) => p.parents.includes(id)),
  )
  if (!partner) return
  const group = [
    leader,
    partner,
    ...allies.filter((p) => p !== partner).slice(0, Math.min(5, Math.floor(c.size / 3) - 2)),
  ]
  // Dependent children stay with their mother, including on the trail.
  for (const child of members)
    if (w.time - child.born < 12 * yearHours(w) && group.some((p) => child.parents[0] === p.id))
      group.push(child)
  if (c.size - group.length < 6 || group.some((p) => dist(p, c) > 9)) return
  if (w.provisioning) {
    const workers = people => people.filter(p => w.time - p.born >= 12 * yearHours(w)).length
    const left = members.filter(p => !group.includes(p))
    if (workers(left) < left.length / 2 || workers(group) < group.length / 2) return
  }
  if(w.riverFood && !viableSplit(w,c,members,group))return
  const share = group.length / c.size
  const dest = settlement(
    w.tribes.length,
    place,
    c.id,
    group.reduce((sum, p) => sum + p.ancestry, 0) / group.length,
    w.time,
  )
  const d = group.reduce((sum, p) => sum + (p.denisovan ?? 0), 0) / group.length
  if (d) dest.denisovan = d
  if (c.diet) divideFood(c, dest, share)
  for (const k of c.diet ? ['water', 'wood'] : ['water', 'food', 'wood']) {
    dest[k] = Math.floor(c[k] * share)
    c[k] -= dest[k]
  }
  dest.ledger = Object.fromEntries(Object.keys(c.ledger).map((key) => [key, 0]))
  dest.known = c.known.slice()
  if (w.provisioning && !w.links?.visits) {
    // When a group separates, each party remembers the other hearth.
    dest.contacts = { [c.id]: { at: w.time, x: c.x, z: c.z } }
    ;(c.contacts ??= {})[dest.id] = { at: w.time, x: dest.x, z: dest.z }
  }
  if(w.campNetwork){
    w.campNetwork.splits++
    dest.contacts={[c.id]:{at:w.time,x:c.x,z:c.z}}
    ;(c.contacts??={})[dest.id]={at:w.time,x:dest.x,z:dest.z}
  }
  c.lastSplit = w.time
  if(strained)w.steward.stats.pressureFoundings++
  w.tribes.push(dest)
  w.firstSound.push(false)
  for (const p of group) changeHome(w, p, dest)
  announce(
    w,
    log,
    leader,
    'founding',
    leader.name + ' founded ' + dest.name + ' with ' + (group.length - 1) + ' others from ' + c.name,
    c.id,
    dest.id,
    group.map((p) => p.id),
  )
  return dest
}

// A depleted household can rejoin a known hearth. No remote transfer of
// the old pantry. Everyone must travel and only carried supplies follow.
export function reunite(w, c, members, log) {
  if (members.length > (w.alliances ? 8 : 5) || members.some(p => p.stay || p.settling || p.errand || p.trek || dist(c, p) > 9)) return false
  const working = members.filter(p => w.time - p.born >= 12 * yearHours(w))
  const viable = working.filter(p => mature(w,p) && working.some(q =>
    q.sex !== p.sex && mature(w,q) && !relatives(w.people,p,q)))
  const early = members.length>5 || viable.length>0
  if (early && (!w.alliances || viable.length>2)) return false
  const host = w.tribes.filter(h => {
    if (h === c || h.relocation || h.closed != null || h.size <= c.size || h.size + members.length > 15) return false
    if (early && !partners(w,c.id,h.id)) return false
    const known = h.id === c.parent || c.id === h.parent ||
      members.some(p => p.knownCamp === h.id) || c.contacts?.[h.id] ||
      (dist(h,c) < 10 && clearPath(c,h))
    return known && returnSteps(h,c) <= 35 && h.food >= h.size + c.size && h.water >= h.size + c.size
  }).sort((a,b) => dist(c,a) - dist(c,b))[0]
  if (!host) return false
  for (const p of members) {
    changeHome(w, p, host)
    if (p.provisions || p.flask) p.returning = true
  }
  if (early) w.alliances.stats.earlyMergers++
  w.provisioning.reunions++
  announce(w,log,members[0],'migration',members[0].name+' joined '+host.name+' from '+c.name,
    c.id,host.id,members.map(p => p.id))
  return true
}


export function settlements(w, living, log) {
  if (w.alliances) {
    // Include births before checking invitation capacities.
    for (const c of w.tribes) c.size=0
    for (const p of living) if (!p.died) w.tribes[p.tribe].size++
    hospitality(w,living,(group,from,to)=>{
      if(w.crossing){
        departFamily(w,group,from,to)
        return
      }
      for (const p of group) changeHome(w,p,to)
      announce(w,log,group[0],'migration',group[0].name+' joined '+to.name+' from '+from.name,
        from.id,to.id,group.map(p=>p.id))
    })
  }
  for (const c of w.tribes) {
    if (c.closed != null) continue
    const members = living.filter((p) => !p.died && p.tribe === c.id)
    c.size = members.length
    if (!w.bands && w.provisioning && !w.resilience?.support && c.size && !c.relocation && !members.some(p=>p.expedition)) reunite(w, c, members, log)
    if (!c.size) {
      if (c.diet) spoil(c, c.food)
      c.closed = w.time
      c.fire = 0
      announce(w, log, { tribe: c.id }, 'abandonment', c.name + ' is empty', c.id, null, [])
    } else if (!c.relocation && !c.assembly && !(w.region && migrateCamp(w,c,members,log))) {
      if (w.time % (6 * DAY) === 0 && splitBand(w,c,members,log)) continue
      if (w.exchange && !w.exchange.noRequests) seekHelp(w, c, members, log)
      if ((w.links?.visits || w.provisioning || w.bands) && w.time % ((w.yearDays ? 7 : 2) * DAY) === 0)
        visit(w, c, members)
    }
  }
}
