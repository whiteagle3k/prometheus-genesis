// Optional 365-day contact experiment. See docs/island-visitors.md.
import { clearPath, dist, rand, returnSteps } from './island.js'
import { mature, relatives, visit } from './networks.js'
import { DAY, yearHours } from './species.js'

function remember(c, id, site, at) {
  const contacts = c.contacts ??= {}
  if ((contacts[id]?.at ?? -1) < at) contacts[id] = { at, x:site.x, z:site.z }
}

function maintainRoutes(w, living, stats) {
  // Both households knew the planned destination when a band split.
  // Remember a point, never a link to the current position of a moving camp.
  for (const c of w.tribes) {
    if (c.founded !== w.time || c.parent == null) continue
    const home = w.tribes[c.parent]
    remember(c,home.id,home,w.time)
    remember(home,c.id,c,w.time)
  }
  // A peaceful adult may see a hearth without meeting an eligible partner.
  // Only share that sighting after physically returning to the same group.
  for (const p of living) {
    if (p.died || p.raiding || p.stay || p.settling || !mature(w,p)) continue
    const c = w.tribes[p.tribe]
    if (c.relocation) continue
    if (dist(c,p)<5) {
      const seen = p.hearthSighting
      if (!seen) continue
      if (seen.from===c.id && w.time-seen.at<yearHours(w)) {
        remember(c,seen.id,seen,seen.at)
        stats.reports++
      }
      delete p.hearthSighting
    } else if (p.trek && p.knownCamp!=null && p.knownCamp!==c.id) {
      const target = w.tribes[p.knownCamp]
      if (target?.size && !target.relocation && dist(target,p)<5 && clearPath(p,target))
        p.hearthSighting={id:target.id,from:c.id,x:target.x,z:target.z,at:w.time}
    }
  }
  // Two extra summer departure opportunities, staggered across camps.
  // Use the ordinary travel budget, rest interval, route and arrival rules.
  const day = w.time % yearHours(w) / DAY
  for (const c of w.tribes) {
    const date = day - c.id%14
    if ((date!==105 && date!==154) || !c.size || c.closed!=null || c.relocation || !c.contacts) continue
    const members = living.filter(p=>!p.died && p.tribe===c.id)
    const adults = members.filter(p=>mature(w,p))
    if (adults.length<2 || !adults.some(p=>!adults.some(q=>
      p.sex!==q.sex && !relatives(w.people,p,q) && p.bonds[q.id]>5))) continue
    const before = w.links.trips
    visit(w,c,members)
    stats.trips += w.links.trips-before
  }
}

function outside(w, living, stats, birth, experience, log) {
  // One contact window per decade, in the tenth summer. Draw before
  // inspecting the island so failed windows cannot accumulate as credits.
  if (w.time % (10*yearHours(w)) !== 9*yearHours(w)+120*DAY) return
  stats.attempts++
  const crossing = rand(stats), sex = Number(rand(stats)<0.5)
  const age = 18+Math.floor(rand(stats)*15), choice = rand(stats)
  if (crossing>=0.5 || !living.length) return
  // The crossing itself is outside the map. A real occupied camp with a
  // reachable riverbank and spare supplies must receive the new resident.
  const hosts = w.tribes.filter(c=>c.size && c.closed==null && !c.relocation &&
    c.size<18 && c.food>=c.size+1 && c.water>=4 && c.spring &&
    returnSteps(c.spring,c)<=16 && living.some(p=>!p.died && p.tribe===c.id &&
      w.time-p.born>=18*yearHours(w) && dist(p,c)<=6))
  if (!hosts.length) return
  const c = hosts[Math.floor(choice*hosts.length)]
  const p = birth(w,c.id,null,null,age,sex)
  if (w.specialize) experience(p)
  p.external=true
  p.birthCamp=-1-w.households.stats.arrivals++
  p.x=c.spring.x
  p.z=c.spring.z
  p.settling=true
  p.moved=w.time
  c.size++
  stats.arrivals++
  log(w,p,p.name+' arrived from another community','migration')
  return p
}

export function islandVisitors(w, living, birth, experience, log) {
  const f=w.frontier
  if ((!f?.partners && !f?.open) || w.yearDays!==365 || w.time%DAY) return
  const stats=f.visitors ??= { seed:w.origin^0x51d27ce3, reports:0, trips:0, attempts:0, arrivals:0 }
  if (stats.last===w.time) return
  stats.last=w.time
  if (f.partners) maintainRoutes(w,living,stats)
  if (f.open) return outside(w,living,stats,birth,experience,log)
}
