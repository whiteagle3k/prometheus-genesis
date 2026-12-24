// A sighting records where a trip succeeded, never the present state of a distant plant.
// The choice of capacities and time windows is discussed in docs/seasonal-knowledge.md.
import { clearPath, dist } from './island.js'
import { DAY, season, yearHours } from './species.js'

const durable = k => [3, 5, 8, 10, 12, 13, 14].includes(k)
const urgent = (p, c) => c.food <= c.size * 1.25 || p.hunger >= 75
const same = (a, b) => a.uid === b.uid && a.kind === b.kind
function count(w, key, amount = 1) {
  const stats = w.foraging.stats
  stats[key] = (stats[key] ?? 0) + amount
}

// Keep four places per season. A lesson copies the original observation date.
// Passing on an old story cannot give it a new lease on life.
function learn(p, site, taught) {
  const map = p.seasonalSites ??= [[], [], [], []]
  const sites = map[site.quarter]
  const i = sites.findIndex(s => same(s, site))
  if (i >= 0) {
    if (taught) return false
    sites.splice(i, 1)
  } else if (sites.length === 4) {
    if (taught) return false
    sites.shift()
  }
  sites.push(site)
  return i < 0
}

export function rememberHarvest(w, p, g, units) {
  if (!w.foraging?.memory || !(units > 0) || g.seen) return
  const c = w.tribes[p.tribe]
  const site = {
    uid: g.uid, x: g.x || 0, z: g.z || 0, kind: g.kind, quarter: season(w),
    available: g.available + units, seen: w.time, seasonal: true,
  }
  if (learn(p, site, false)) count(w, 'learned')
  if (!w.foraging.reserves) return
  const i = c.sparedGround?.findIndex(s => same(s, site)) ?? -1
  if (i >= 0) {
    c.sparedGround.splice(i, 1)
    count(w, 'reservesUsed')
    count(w, 'reservedUnits', units)
  }
  // Only a forager who actually returns can propose a reserve at the hearth.
  p.spareReport = durable(g.kind) && g.available >= 3 && i < 0 ? { ...site, available:g.available } : null
}

export function deferPatch(w, p, c, g) {
  if (!w.foraging?.reserves || !c.sparedGround?.length || urgent(p, c)) return false
  if (p.gatherTrip?.uid === g.uid && p.gatherTrip.at === w.time - 1) return false
  return c.sparedGround.some(s => s.until > w.time && same(s, g))
}

function spare(w, p, c) {
  const report = p.spareReport
  p.spareReport = null
  if (w.time - report.seen > 3 * DAY || c.food < c.size * 2.5) return
  const sites = c.sparedGround ??= []
  if (sites.length >= 2 || sites.some(s => same(s, report))) return
  sites.push({ ...report, until: w.time + 180 * DAY })
  count(w, 'reservesMade')
}

export function teachSeasons(w, alive) {
  if (!w.foraging?.memory) return
  const year = yearHours(w)
  const day = Math.floor(w.time / DAY)
  const quarter = season(w)
  const circles = new Map()
  for (const c of w.tribes) {
    if (!c.sparedGround?.length) continue
    const active = c.sparedGround.filter(s => s.until > w.time && c.size)
    count(w, 'reservesExpired', c.sparedGround.length - active.length)
    c.sparedGround = active
  }
  for (const p of alive) {
    if (p.died) continue
    const c = w.tribes[p.tribe]
    if (p.seasonalSites && day % 7 === 0) {
      for (const sites of p.seasonalSites)
        for (let i = sites.length - 1; i >= 0; i--)
          if (w.time - sites[i].seen >= 8 * year) sites.splice(i, 1)
    }
    if (w.time - p.born < 5 * year || dist(p, c) >= 5 || c.relocation) continue
    if (w.foraging.reserves && p.spareReport && !p.load && p.gatherTrip?.at !== w.time) spare(w, p, c)
    if (w.community && p.action!=='sleep' && !p.load && p.seasonalSites) {
      // Only a witness at the hearth contributes a report. Retelling
      // never extends its lifetime or accesses the live patch inventory.
      const shelf=c.seasonStories??=[[],[],[],[]]
      const sites=shelf[quarter]
      for(const s of p.seasonalSites[quarter]){
        if(s.taught || w.time-s.seen>7*DAY)continue
        const i=sites.findIndex(r=>same(r,s))
        if(i>=0 && sites[i].seen>=s.seen)continue
        if(i>=0)sites.splice(i,1)
        if(sites.length>=8)sites.shift()
        sites.push({...s,by:p.id})
      }
    }
    if (w.community && p.action!=='sleep' && p.alarm && w.time-p.alarm.at<DAY &&
      (!c.warning || p.alarm.at>c.warning.at))c.warning={...p.alarm}
    if (day % 7 !== 0) continue
    if (!circles.has(c)) circles.set(c, [])
    circles.get(c).push(p)
  }
  if(w.community) for (const [c,group] of circles) {
    // At least one participant must still remember the observation.
    const sites=c.seasonStories?.[quarter]
    const awake=group.filter(p=>p.action!=='sleep')
    if(awake.length<2)continue
    for(const p of awake){
      if(c.warning && w.time-c.warning.at<7*DAY && (!p.alarm||p.alarm.at<c.warning.at)){
        p.alarm={...c.warning}
        w.community.stats.hazards++
      }
    }
    if(!sites?.length)continue
    const turn=day/7+c.id
    const learner=awake[turn%awake.length]
    for(let i=0;i<sites.length;i++){
      const s=sites[(turn+i)%sites.length]
      if(w.time-s.seen>=8*year || !awake.some(p=>p!==learner &&
        p.seasonalSites?.[quarter].some(r=>same(s,r)&&r.seen===s.seen)))continue
      if(learn(learner,{...s,taught:true,story:true},true)){
        w.community.stats.stories++
        count(w,'lessons')
        break
      }
    }
  }
  // One encounter per hearth per week. Either an adult or a peer can demonstrate.
  for (const [c, group] of circles) {
    const n = group.length
    if (n < 2) continue
    const turn = day / 7 + c.id
    const learner = group[turn % n]
    for (let j = 1; j < n; j++) {
      const teacher = group[(turn + j) % n]
      const notes = teacher.seasonalSites?.[quarter]
      if (!notes?.length) continue
      const note = notes[turn % notes.length]
      if (w.time - note.seen >= 8 * year || !learn(learner, { ...note, taught: true }, true)) continue
      count(w, 'lessons')
      if (w.time - learner.born < 12 * year) count(w, 'childLessons')
      break
    }
  }
}

// Reconsider the route on each decision. Travel, danger and another person's
// harvest all still matter. Only a clear view can confirm a remembered patch.
export function seasonalChoices(w, p, c, local, visibility, score) {
  if (!w.foraging?.memory) return
  const year = yearHours(w)
  const visible = s => dist(s, p) < visibility && clearPath(p, s)
  const goal = p.seasonalRecall
  if (goal && visible(goal)) {
    count(w, 'seasonalVisits')
    if (w.time - goal.seen >= year - 92 * DAY) count(w, 'annualVisits')
    if (goal.taught) count(w, 'taughtVisits')
    if (w.community && goal.story) w.community.stats.storyVisits++
    if (!local.some(g => same(g, goal) && g.available)) count(w, 'seasonalMisses')
    p.seasonalRecall = null
  }
  const offer = (s, confidence) => {
    if (w.time - s.seen >= 8 * year || p.places?.some(o => same(o, s) && w.time - o.seen < o.life)) return
    if (visible(s)) {
      if (!local.some(g => same(g, s) && g.available)) {
        const reports = p.emptySites ??= []
        if (!reports.some(r => same(r, s) && r.until > w.time)) {
          if (reports.length === 6) reports.shift()
          reports.push({ uid:s.uid, kind:s.kind, until:w.time + 7 * DAY })
        }
      }
      return
    }
    if (p.emptySites?.some(r => same(r, s) && r.until > w.time)) return
    score(s, confidence / (1 + (w.time - s.seen) / (4 * year)))
  }
  const notes = p.seasonalSites?.[season(w)]
  if (notes) for (const s of notes) offer(s, s.taught ? 0.55 : 0.75)
  if (w.foraging.reserves && c.sparedGround?.length && urgent(p, c)) {
    for (const s of c.sparedGround) if (s.until > w.time) offer(s, 0.65)
  }
}
