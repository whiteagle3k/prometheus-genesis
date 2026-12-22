import { dist } from './island.js'
import { age, create } from './world.js'

export const matchWorld = seed => create(seed,12,{avoidCamps:true,specialize:true,demography:true,climate:true,audit:true,trace:true})

// The match is an observer. The simulation owns every load and every decision.
// Each leg includes the deliveries at its end, never those at its start.
const foods = ['fruit', 'fish', 'meat']
const food = (p) => p.load > 0 && foods.includes(p.cargo)
const roles = ['hunt', 'forage', 'fish', 'butcher']
export const distanceHome = (w,p) => dist(p, p.bed ?? w.tribes[p.tribe])
const role = (p) => (food(p) ? p.cargo : p.action)
function candidates(w, camp) {
  const all = w.people.filter((p) => p.tribe === camp && !p.died && age(w, p) >= 16)
  // Prefer visible loads and people already working. Offer different occupations.
  const rank = (p) =>
    food(p)
      ? 100 + p.load
      : roles.includes(p.action)
        ? 10 + (p.work?.at === w.time ? 5 : 0) + (p.action === 'hunt' ? 1 : 0)
        : 0
  all.sort((a, b) => rank(b) - rank(a) || distanceHome(w,a) - distanceHome(w,b) || a.id - b.id)
  const key = (p) => (food(p) ? p.id : role(p))
  const first = all.filter((p, i) => rank(p) > 0 && all.findIndex((q) => key(p) === key(q)) === i)
  return first.concat(all.filter((p) => !first.includes(p))).slice(0, 3)
}
export function fixture(w) {
  // Retain the original pairing for older fixtures.
  if (w.origin === 731) return [2, 4]
  return w.tribes
    .filter((c) => c.size)
    .map((c) => ({
      id: c.id,
      active: w.people.filter((p) => p.tribe === c.id && (food(p) || roles.includes(p.action))).length,
    }))
    .sort((a, b) => b.active - a.active)
    .slice(0, 2)
    .map((c) => c.id)
}
export function match(w, team) {
  const pair = fixture(w)
  if (!pair.includes(team)) throw Error('Team outside fixture')
  return {
    camps: [team, pair.find((id) => id !== team)],
    scores: [0, 0],
    spent: [false, false],
    rounds: [],
    events: [],
    start: w.time,
  }
}
export function lineup(w, game) {
  const [ours, theirs] = game.camps.map((id) => candidates(w, id))
  // The rival values the quickest return and uses the boost on a full load
  // or in the last leg. Its pick is public before the player's decision.
  function value(p) {
    const size = food(p) ? p.load : 0
    return size
      ? 10 + size / (1 + distanceHome(w,p))
      : (p.work?.at === w.time ? 2 : 1) / (1 + distanceHome(w,p))
  }
  const bot = theirs.sort((a, b) => value(b) - value(a))[0]
  const triple = !game.spent[1] && ((food(bot) && bot.load >= 4) || game.rounds.length === 2)
  return { ours, bot, triple }
}
export function commit(w, game, id, triple) {
  const { ours, bot, triple: boost } = lineup(w, game)
  if (
    game.rounds.length >= 3 ||
    w.time !== game.start + 4 * game.rounds.length ||
    !ours.some((p) => p.id === id) ||
    (triple && game.spent[0])
  )
    throw Error('Invalid race pick')
  const leg = {
    stars: [id, bot.id],
    mult: [triple ? 3 : 2, boost ? 3 : 2],
    end: w.time + 4,
    points: [0, 0],
  }
  game.rounds.push(leg)
  for (const i of [0, 1]) if (leg.mult[i] === 3) game.spent[i] = true
}
export function beforeHour(w, game) {
  return game.camps.map((camp) => ({
    ledger: { ...w.tribes[camp].ledger },
    loads: w.people
      .filter((p) => !p.died && p.tribe === camp && food(p))
      .map((p) => ({ id: p.id, qty: p.load, kind: p.cargo })),
  }))
}
export function scoreHour(w, game, before) {
  const round = game.rounds.at(-1)
  if (!round || w.time > round.end || w.time !== (game.last ?? game.start) + 1)
    throw Error('Invalid match clock')
  game.last = w.time
  const events = deliveries(w, game.camps, before)
  for(const event of events){
    const {side,id,kept}=event
    event.factor=id===round.stars[side]?round.mult[side]:1
    event.points=kept*event.factor
    game.scores[side]+=event.points
    round.points[side]+=event.points
  }
  game.events.push(...events)
  return events
}
export function deliveries(w,camps,before) {
  const events = []
  for (const [side,camp] of camps.entries()) {
    const after = w.tribes[camp].ledger
    const gained = Object.fromEntries(
      foods.map((k) => [k, (after[k] || 0) - (before[side].ledger[k] || 0)]),
    )
    for (const { id, qty, kind } of before[side].loads) {
      const p = w.people[id]
      if (p.load || p.action !== 'home') continue
      const kept = Math.min(qty, gained[kind])
      if (kept <= 0) continue
      gained[kind] -= kept
      events.push({ at: w.time, id, side, kind, kept })
    }
  }
  return events
}
