import { sceneMetre } from './sceneScale.js'
import { markHunt } from './competition.js'
import { takeSession, spawningRun, troutPortion } from './riverFood.js'
import { edibleKg, portableKg } from './calibration.js'
import {bankWork,fishingMethod} from './leanSeason.js'
import { cutPortion } from './winterAccess.js'
import { extraPlants } from './craft.js'
import { proficiency } from './adaptation.js'
import { yearHours } from './species.js'
import { partners } from './alliances.js'
import { carryingLimit, cuttingTime, encircled, huntable, reportKill } from './annual.js'
import { gatheringLimit } from './islandDiet.js'
import { gatherHour } from './gathering.js'
import { rememberHarvest } from './seasonalKnowledge.js'
import { deliver } from './nutrition.js'
import { clamp, dist, rand, spot, returnSteps, move, clearPath } from './island.js'
import { practice, use, performanceOf } from './innovation.js'
import { thrust } from './subsistence.js'
import { remember } from './mind.js'
import { claim, takeMeat } from './wolves.js'
import { edible } from './foodWeb.js'
import { Carcass } from './resources.js'

export function injure(w, p, damage, cause, log) {
  p.hp -= damage
  p.energy = Math.max(0, p.energy - damage * 0.45)
  p.wound = w.time + Math.round((p.body ? 2.2 - p.genes.healing : 1.7) * damage)
  w.tribes[p.tribe].ledger.injuries++
  remember(w, p, cause, -0.48)
  log(w, p, p.name + ' · ' + cause.toLowerCase(), 'injury')
}
function effort(w, p, target, hours) {
  if (p.work?.uid !== target.uid || p.work.action !== p.action || p.work.at !== w.time - 1)
    p.work = { uid: target.uid, action: p.action, hours: 0 }
  p.work.at = w.time
  p.work.hours++
  const saving = w.openCulture
    ? (['forage','butcher','fetch'].includes(p.action) ? performanceOf(w,p,p.action) : 0)
    : (p.action === 'forage' && use(w, p, 'tine') ? 1 : 0)
  p.energy = Math.max(0, p.energy - (2 - saving))
  if (p.work.hours < hours) return false
  p.work = null
  return true
}
export function collect(w, p, target, log) {
  const wood = p.action === 'wood',
    water = p.action === 'fetch',
    meat = p.action === 'butcher'
  if (!target.available) {
    p.work = null
    p.patch = null
    return
  }
  if (meat && w.fieldwork) w.fieldwork.cuttingHours++
  // Charge shared preparation once per carcass, even with multiple porters.
  if (meat && target.dressing>0) {
    target.dressing--
    w.frontier.dressingHours++
    effort(w,p,target,1)
    return
  }
  // Experimental labor saving for underground foods only. effort() still
  // charges energy and records tool use, and every harvest risks injury.
  const dig = w.fastDigging && w.innovation && p.action === 'forage' &&
    p.know?.tine && [3, 10, 12].includes(target.kind)
  // Test faster completion on small, visible loads. Never add food or
  // shorten a trip. A failed effort still loses time and carries injury risk.
  const quick = w.households?.energy && p.action === 'forage' && p.skills.gather >= 0.45 &&
    (target.available <= 3 || (p.know?.tine && [3,10,12].includes(target.kind)))
  const hours = water || dig || quick || (meat && w.winter) ? 1 : meat ? (w.fieldwork?.logistics ? cuttingTime(p, target) : 3) : 2
  const basket = w.foraging?.trips && p.action === 'forage'
  if (!effort(w, p, target, basket ? 1 : hours)) return
  const danger =
    (water ? 0.006 : wood ? 0.012 : meat ? 0.009 : 0.004) *
    (w.weather ? 2 : 1) *
    (1 - 0.55 * p.genes.dexterity) *
    (p.body ? 1.25 - 0.5 * p.genes.balance : 1)
  // The original gathering hazard covered two hours of exposure.
  if (rand(w) < (basket ? 1 - Math.sqrt(1 - danger) : danger)) {
    injure(
      w,
      p,
      7 + Math.floor(rand(w) * 16),
      water
        ? 'Slip at the waterline'
        : wood
          ? 'Fall while collecting wood'
          : meat
            ? 'Cut during butchery'
            : 'Fall while gathering',
      log,
    )
    return
  }
  if (basket) {
    const first = !p.load
    const n = gatherHour(w, p, target)
    if (n && first) {
      practice(w, p, 'forage')
      use(w, p, 'sling')
      p.skills.gather = clamp(p.skills.gather + 0.012)
    }
    if (n && w.foraging.memory) rememberHarvest(w, p, target, n)
    return
  }
  practice(w, p, p.action)
  const limit = water
    ? 12
    : wood
      ? w.openCulture ? 5 + Math.round(2 * performanceOf(w,p,'wood'))
        : use(w, p, 'cord')
        ? 6
        : 5
      : meat
        ? w.fieldwork?.logistics
          ? carryingLimit(p)
          : 5 + Math.floor(4 * (p.body?.power ?? p.genes.strength))
        : 3 + Math.floor(3 * p.skills.gather) + (w.openCulture ? extraPlants(p) : use(w, p, 'sling') ? 2 : 0)
  p.load =
    p.action === 'forage'
      ? target.harvest(w, w.frontier?.diet ? gatheringLimit(w,p,target,limit) : limit)
      : meat
        ? w.winter ? cutPortion(w,p,target,limit,takeMeat) : takeMeat(w, target, limit, 'human')
        : target.take(limit)
  p.cargo = water ? 'water' : wood ? 'wood' : meat ? 'meat' : 'fruit'
  if (w.nutrition && p.cargo === 'fruit') p.plant = target.kind
  if (w.foraging?.memory && p.cargo === 'fruit' && p.load) rememberHarvest(w, p, target, p.load)
  if (meat && (w.fieldwork?.logistics || w.fieldwork?.reports)) {
    if (w.chain?.haul && p.load) {
      p.haulSite=target.uid
      p.assisted=p.killSite?.uid===target.uid && !!p.killSite.porter
    }
    p.freshUntil = target.expires
    p.killSite = target.available
      ? {
          x: target.x,
          z: target.z,
          uid: target.uid,
          expires: target.expires,
          remaining: target.available,
        }
      : null
  }
  if (water && w.adaptiveCulture && p.load) p.gravel=target.uid
  if (water) p.load = -p.load
  if (p.action === 'forage') p.skills.gather = clamp(p.skills.gather + 0.012)
}
export function unload(c, p) {
  const kind = p.cargo || (p.load < 0 ? 'water' : 'fruit')
  const store = kind === 'wood' || kind === 'water' ? kind : 'food'
  if (c.diet && store === 'food') return deliver(c, p)
  const cap = store === 'wood' ? 30 : store === 'water' ? 110 : 180
  const kept = Math.max(0, Math.min(cap - c[store], Math.abs(p.load)))
  c[store] += kept
  c.ledger[kind] = (c.ledger[kind] || 0) + kept
  if (store === 'food') c.ledger.spoiled += Math.abs(p.load) - kept
  p.load = 0
  p.cargo = null
}
export function fish(w, p, reach, log) {
  if (reach.marine) {
    if (p.load || !reach.available || dist(p, reach) > 0.7 || !effort(w, p, reach, 3)) return
    w.coast.attempts++
    if (rand(w) < (w.weather ? 0.03 : 0.008)) {
      injure(w, p, 12, 'Coastal accident', log)
      return
    }
    const chance = (0.18 + 0.35 * p.skills.spear + 0.28 * p.genes.dexterity) * (w.weather ? 0.7 : 1)
    if (rand(w) >= chance) return
    reach.available--
    w.coast.catches++
    p.cargo = 'marine'
    p.load = 6
    return
  }
  const repeat=w.returns && p.cargo==='fish' && p.load && p.fishingAgain?.uid===reach.uid &&
    p.fishingAgain.until>=w.time
  if ((p.load && !repeat) || !reach.available ||
      dist(p, reach) > (w.riverside ? .06*sceneMetre(w) : .7)) return
  w.onBankHour?.()
  if(w.lean)bankWork(w,p,reach)
  if(!effort(w,p,reach,2))return
  if(repeat){delete p.fishingAgain;w.returns.repeatCasts++}
  const l = w.tribes[p.tribe].ledger
  w.onCast?.(p,reach)
  l.casts++
  practice(w, p, 'fish')
  p.angle = Math.atan2(reach.pool.x - p.x, reach.pool.z - p.z)
  if (rand(w) < (w.weather ? 0.025 : 0.007) * (1 - 0.5 * p.genes.dexterity)) {
    injure(w, p, 10, 'Slip while fishing', log)
    return
  }
  const method=w.lean ? fishingMethod(w,p,reach) : 'solo'
  if(method==='build'){
    l.casts--
    return
  }
  const poor=w.lean && reach.available<.4*reach.capacity
  if(poor)w.lean.stats.fallbackCasts++
  const bonus=method==='solo'?0:method==='drive' ? .10 : .15
  const skill =
    0.18 +
    0.35 * p.skills.spear +
    0.28 * p.genes.dexterity +
    (p.body ? 0.16 * (p.genes.aim - 0.525) : 0)
  const chance =
    (skill + bonus + (w.openCulture ? 0.1 * performanceOf(w,p,'fish') : use(w, p, 'line') ? 0.1 : 0)) *
    Math.sqrt(reach.available / (reach.referenceCapacity??reach.capacity)) *
    (w.weather ? 0.7 : 1)
  const familiarity=w.crossing?clamp(((p.practice?.fish??0)+(p.bankLessons??0))/24):0
  if(w.crossing && p.bankLessons)w.crossing.learnedCasts++
  const room=w.competition?Math.max(0,Math.floor((carryingLimit(p)-(p.load||0))*1000/troutPortion(w,reach).grams)):Infinity
  const caught=w.riverFood ? takeSession(w,reach,method,chance*(1+.1*familiarity),room) :
    (rand(w)<chance ? reach.take(1) : 0)
  if(!caught)return
  if(poor)w.lean.stats.fallbackCatch++
  if(method==='drive'||method==='both')w.lean.stats.jointCatch++
  if(method==='trap'||method==='both')w.lean.stats.barrierCatch++
  l.caught+=caught
  // The headless sensitivity run changes the catch alone, retaining L decisions.
  const {grams,kcal}=troutPortion(w,reach)
  if(w.steward || w.troutOnly)p.catchKcal=(repeat?p.catchKcal:0)+caught*kcal
  if(w.steward)w.steward.stats.troutKcal+=caught*kcal
  if(w.foodAccess){
    w.foodAccess.fishGrams+=grams*caught
    if(spawningRun(w,reach))w.foodAccess.runFish+=caught
    if(method==='drive'||method==='both')w.foodAccess.driveGrams+=grams*caught
  }
  p.cargo = 'fish'
  p.load = w.riverFood ? (repeat?p.load:0)+caught*(grams/1000) : 2
  // At a productive shoal, share the return walk across two paid bouts.
  // Reserve daylight for the loaded walk. No extra fish per attempt.
  if(w.returns && repeat)w.returns.returnGrams+=grams*caught
  if(w.returns && !repeat && (caught*kcal>=200 || (w.limits?.fish && p.hunger<48)) && reach.available>.4*reach.capacity &&
     p.load+(w.competition?1:17)*grams/1000<=carryingLimit(p) &&
     w.time%24+2+Math.ceil(returnSteps(p,w.tribes[p.tribe])/((p.body?.pace??2)*(p.body?.loaded??.86)))<21)
    p.fishingAgain={uid:reach.uid,until:w.time+2}
  remember(w, p, reach.grayling?'Caught '+caught+' grayling':caught>1?'Caught '+caught+' brown trout':'Caught a brown trout', 0.22)
  if (l.caught === caught) log(w, p, p.name + (reach.grayling?' · caught the first grayling':' · caught the first trout'), 'fishing')
}
export function hunt(w, p, target, alive, log) {
  const s = target.profile
  if (!huntable(w,target) || dist(p, target) > 1.5) return
  const party = alive.filter(
    (q) =>
      !q.died &&
      q.hp > 0 &&
      q.action === 'hunt' &&
      q.hunting === target.uid &&
      partners(w,q.tribe,p.tribe) &&
      !q.load &&
      dist(q, target) <= 3,
  )
  if (party.length < s.party) {
    if (w.fieldcraft) w.fieldwork.waiting++
    p.reason = 'Waiting for others · ' + s.name + ' · ' + party.length + '/' + s.party
    return
  }
  if (target.attempt === w.time || target.flee > w.time) return
  const exhausted=p.tracking?.at===w.time && p.tracking.uid===target.uid && p.tracking.outcome==='reach'
  if(w.metricWildlife){
    const m=sceneMetre(w), gap=dist(p,target)
    if(!clearPath(p,target) || (target.ranAt===w.time && !exhausted))return
    if(gap>2.1*m)move(p,target,Math.min(gap-1.9*m,1200*m),2.1*m)
    if(dist(p,target)>2.1*m)return
  }
  if (!exhausted && !effort(w, p, target, s.party >= 3 ? 3 : 2)) {
    p.reason = 'Stalking · ' + s.name
    return
  }
  target.attempt = w.time
  const ledger = w.tribes[p.tribe].ledger
  ledger.attempts++
  const drive=w.subsistence && party.length>=2 && party.some(q=>q.drive?.joined && q.drive.uid===target.uid &&
    q.drive.until>w.time && party.some(r=>r.id===q.drive.driver))
  if(drive)w.subsistence.stats.driveStrikes++
  const joint = w.alliances && party.some(q=>q.tribe !== p.tribe)
  if (joint) w.alliances.stats.jointHunts++
  if (w.fieldwork && party.length > 1) w.fieldwork.teamAttempts++
  const ambush = w.fieldwork?.hunting && encircled(party, target)
  if (ambush) w.fieldwork.ambushes++
  const cue = w.openCulture ? 'hunt' : 'prey'
  const shared = party.filter(q => q.words[cue] && q.words[cue].form === p.words[cue]?.form).length >= 2
  const mean = (key) => party.reduce((sum, q) => sum + key(q), 0) / party.length
  const skill = mean(
    (q) =>
      q.skills.spear * 0.43 * (w.adaptiveCulture ? proficiency((w.time-q.born)/yearHours(w)) : 1) +
      (w.openCulture ? 0.075 * performanceOf(w,q,'hunt') : use(w, q, 'barb') ? 0.075 : 0) +
      thrust(w, q) * 0.19 +
      (q.body ? 0.22 * (thrust(w, q) - 0.525) + 0.22 * (q.genes.aim - 0.525) : 0) +
      q.energy * 0.002,
  )
  const chance = clamp(
    0.05 +
      skill +
      0.045 * Math.min(4, party.length - 1) +
      (ambush ? 0.09 : 0) + (exhausted ? .15 : 0) +
      (shared ? 0.09 : 0) -
      0.44 * s.risk -
      0.19 * target.genes.agility -
      (w.weather ? 0.09 : 0),
    0.04,
    0.84,
  )
  for (const q of party) {
    practice(w, q, 'hunt')
    q.energy = Math.max(0, q.energy - 8)
    q.skills.spear = clamp(q.skills.spear + 0.018)
  }
  const success=rand(w)<chance
  if(w.competition)markHunt(w,target,success)
  w.onStrike?.(target,success)
  if(w.foodAccess){
    const kg=edibleKg(w,target,true)
    if(kg>=20){
      w.foodAccess.largeStrikes++
      if(success){w.foodAccess.largeKills++;w.foodAccess.largeKg+=kg}
    }
    const records=w.tribes[p.tribe].huntRecord??={}
    const h=records[target.kind]??={tries:0,wins:0}
    h.tries++
    if(success)h.wins++
  }
  if (success) {
    w.onUngulateLoss?.(target,'human')
    target.take(1)
    claim(w, 'human', target)
    const kg=w.chain?.yield && target.kind<2?Math.max(1,Math.round(portableKg(w,target))):edible(w,target)
    w.carcasses.push(new Carcass(w, target, kg))
    if (w.fieldwork?.logistics || w.fieldwork?.reports) reportKill(w, p, w.carcasses.at(-1), alive)
    ledger.kills++
    if(drive)w.subsistence.stats.driveKills++
    if (joint) w.alliances.stats.jointKills++
    if (w.fieldwork && party.length > 1) w.fieldwork.teamKills++
    w.wildlife[target.kind].hunted++
    w.counts.hunts++
    for (const q of party) {
      q.hunting = null
      if(w.adaptiveCulture && q.review?.task==='hunt') q.review.returns+=.6
      remember(w, q, 'Successful hunt · ' + s.name, 0.42)
    }
    log(
      w,
      p,
      p.name +
        (party.length > 1 ? ' and ' + (party.length - 1) + ' others' : '') +
        ' · hunted ' +
        s.name.toLowerCase(),
      party.length > 1 ? 'cooperation' : 'hunt',
    )
  } else {
    ledger.escapes++
    target.dest = spot(w, target, 13, 7)
    target.home = { ...target.dest }
    target.flee = w.time + 36
    remember(w, p, s.name + ' escaped', -0.12)
    if (rand(w) < (s.risk * target.body) / (1 + 0.21 * (party.length - 1))) {
      const q = party[Math.floor(rand(w) * party.length)]
      injure(w, q, Math.round(6 + s.risk * (25 + rand(w) * 80)), s.name + ' strike', log)
    }
  }
}
export function tendFire(c, p) {
  if (c.wood < 1 || c.fire >= 6) return false
  c.wood--
  c.fire += Math.round(10 + 5 * p.skills.fire)
  p.skills.fire = clamp(p.skills.fire + 0.02)
  return true
}
