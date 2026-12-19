import { clamp, dist, camps, rand, sources, water, spot, move, clearPath, passable } from './island.js'
import { encounter, feelings, depart, travel, relations } from './encounters.js'
import { mood, remember, decide, speak } from './mind.js'

import { DAY, YEAR, season, beasts } from './species.js'
import { hydrate, wildlifeStep } from './resources.js'
import { collect, unload, fish, hunt, tendFire, injure } from './harvest.js'
export { DAY, YEAR, season, beasts }
export const age = (w, p) => Math.floor(((p.died ?? w.time) - p.born) / YEAR)
export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
export const actions = {
  attack: 'Fighting',
  raid: 'Raiding a known camp',
  withdraw: 'Withdrawing',
  return: 'Returning from a journey',
  wood: 'Gathering firewood',
  butcher: 'Butchering game',
  infant: 'With a caregiver',
  eat: 'Eating by the fire',
  drink: 'Drinking',
  sleep: 'Resting',
  hunt: 'Spear hunting',
  fish: 'Spearfishing',
  forage: 'Gathering fruit',
  home: 'Carrying supplies',
  fire: 'Tending the fire',
  fetch: 'Fetching water',
  explore: 'Exploring the island',
  study: 'Testing a crystal',
  care: 'Helping someone',
  play: 'Exploring camp',
  flee: 'Fleeing a predator',
  dead: 'Deceased',
}
export const effects = ['Sparks from impact', 'Light from friction', 'Heat from water']
export function discharge(w, i, method) {
  return w.deposits[i].release(w, method)
}
export const plants =
  'Raspberry Blackberry Strawberry Cloudberry Pear Hazel Rowan Sloe Dogwood Apple Currant Bilberry Lingonberry Cranberry Walnut'.split(
    ' ',
  )
const names =
  'Ai Er Il Sa Ta Ma Ka Tu No Va Iv Ra Yar Lo Ar Na Mei Ru Sha Ki Ig Ei Lu Da So Mi Ta Oi Un Ba'.split(
    ' ',
  )
const endings = [
  'ran am ron ai an kas nar gir al den rek to mar nan ur'.split(' '),
  'ra na la ya ma li va sa ta ni ia ne ka sha e'.split(' '),
]
function log(w, p, text, type = 'life') {
  const event = { at: w.time, id: p?.id, tribe: p?.tribe, text, type }
  w.events.unshift(event)
  if (!w.milestones.some((e) => e.type === type && e.tribe === event.tribe)) w.milestones.push(event)
  if (w.events.length > 160) w.events.pop()
}
function birth(w, tribe, mother, father, years = 0) {
  const id = w.people.length,
    sex = mother ? Math.floor(rand(w) * 2) : id % 2
  const name =
    'Aran Losa Tar Veya Lunan Mali Shamar Erma Arto Oya Irek Dala Kaden Kina Ilan Nara Ungir Rae Sonar Tara Igas Saka Mein Bane Yari Mira Noron Eini Tam Ruta'.split(
      ' ',
    )[id] ||
    names[(id * 13 + Math.floor(id / 30)) % names.length] +
      endings[sex][(id * 7 + Math.floor(id / 30) * 3) % 15]
  const genes = {}
  for (const key of ['strength', 'learn', 'dexterity', 'curious', 'empathy', 'immune'])
    genes[key] = mother
      ? clamp((mother.genes[key] + father.genes[key]) / 2 + (rand(w) - 0.5) * 0.24, 0.05, 1)
      : 0.15 + rand(w) * 0.85
  const pos = mother ? { x: mother.x, z: mother.z } : spot(w, camps[tribe], 8, 1)
  const adult = years >= 14
  const p = {
    ...pos,
    id,
    name,
    sex,
    tribe,
    born: w.time - YEAR * years,
    parents: mother ? [mother.id, father.id] : [],
    generation: mother ? Math.max(mother.generation, father.generation) + 1 : 1,
    hp: 100,
    energy: 65 + rand(w) * 35,
    hunger: rand(w) * 48,
    thirst: rand(w) * 43,
    ill: 0,
    genes,
    angle: rand(w) * 6.28,
    words: {},
    memory: [],
    bonds: {},
    mood: { valence: 0, focus: 0.5, confidence: 0.7, arousal: 0.5, cognitive_noise: 0.3 },
    skills: {
      spear: adult ? 0.35 + rand(w) * 0.5 : 0,
      fire: adult ? 0.56 : 0,
      gather: adult ? 0.45 : 0.06,
    },
    methods: [],
    load: 0,
    action: 'play',
    reason: 'Getting oriented',
    nextChild: 0,
  }
  w.people.push(p)
  if (mother) {
    mother.nextChild = w.time + 2 * YEAR
    for (const a of [mother, father]) {
      a.bonds[p.id] = 80
      p.bonds[a.id] = 85
      remember(w, a, 'New child · ' + name, 0.8)
    }
    log(w, p, mother.name + ' and ' + father.name + ' · welcomed ' + name, 'birth')
    w.counts.births++
  }
  return p
}
export function create(seed = 731, size = 15) {
  const w = {
    seed,
    origin: seed,
    time: 8,
    people: [],
    events: [],
    milestones: [],
    tribes: camps.map((c) => ({ ...c, size, food: size * 2, water: Math.floor(size * 2.7), fire: 15 })),
    firstSound: [false, false],
    contact: false,
    weather: 0,
    animals: [],
    groves: [],
    series: [],
    counts: { births: 0, deaths: 0, hunts: 0, illness: 0 },
    charge: [0.5, 0.5, 0.5],
    pulse: [-10, -10, -10],
  }
  for (let t = 0; t < 2; t++)
    for (let n = 0; n < size; n++)
      birth(w, t, null, null, n < Math.floor(size / 5) ? 5 + n : 16 + Math.floor(rand(w) * 26))
  for (let i = 0; i < 1020; i++) w.groves.push({ ...spot(w), kind: i % 15, amount: 3 + rand(w) * 6 })
  for (const c of w.tribes) c.spring = near(c, water, 60)
  hydrate(w)
  relations(w)
  for (const c of w.tribes)
    log(w, { tribe: w.tribes.indexOf(c) }, c.name + ' · at the hearth · ' + size + ' people', 'camp')
  for (const p of w.people) act(w, p, w.people)
  record(w)
  return w
}
const fields = new WeakMap()
function patches(w, p) {
  let cells = fields.get(w)
  if (!cells || cells.revision !== w.patchRevision) {
    cells = new Map()
    cells.revision = w.patchRevision
    fields.set(w, cells)
  }
  const x = Math.floor(p.x / 14),
    z = Math.floor(p.z / 14),
    id = x + z * 100
  if (!cells.has(id))
    cells.set(
      id,
      w.groves.filter(
        (g) => g.x >= (x - 1) * 14 && g.x <= (x + 2) * 14 && g.z >= (z - 1) * 14 && g.z <= (z + 2) * 14,
      ),
    )
  return cells.get(id)
}
function near(p, items, r, valid) {
  let result,
    d = r * r
  for (const a of items) {
    const k = (a.x - p.x) ** 2 + (a.z - p.z) ** 2
    if (k < d && a !== p && (!valid || valid(a))) {
      result = a
      d = k
    }
  }
  return result
}
function social(w, p, alive) {
  const other =
    near(p, alive, 3.8, (v) => !v.died && v.hp > 0 && v.tribe !== p.tribe && !(v.peace > w.time)) ||
    near(p, alive, 3.8, (v) => !v.died && v.hp > 0 && rand(w) < 0.63)
  if (!other) return
  if (encounter(w, p, other, log)) return true
  p.bonds[other.id] = Math.min(100, (p.bonds[other.id] || 0) + 1)
  if (other.ill && !p.ill && rand(w) < 0.024 * (1 - p.genes.immune)) sicken(w, p)
  if (rand(w) < p.genes.learn * 0.55) {
    const k =
      other.action === 'hunt' || other.action === 'fish'
        ? 'spear'
        : other.action === 'fire'
          ? 'fire'
          : other.action === 'forage'
            ? 'gather'
            : null
    if (k && p.skills[k] < other.skills[k]) p.skills[k] = Math.min(other.skills[k], p.skills[k] + 0.055)
    if (other.methods.length && other.site != null && rand(w) < 0.013) {
      p.site = other.site
      for (const s of other.methods)
        if (s === other.site && !p.methods.includes(s)) {
          p.methods.push(s)
          remember(w, p, other.name + ' demonstrated “' + effects[s] + '”', 0.5)
        }
    }
  }
  const subject =
    p.load < 0
      ? 'water'
      : (p.load && (p.cargo === 'meat' || p.cargo==='fish')) || p.action === 'hunt' || p.action==='fish'
        ? 'prey'
        : p.site != null && rand(w) < 0.12
          ? 'stone'
          : p.ill
            ? 'pain'
            : p.action === 'fetch' || p.action === 'drink'
              ? 'water'
              : p.action === 'fire'
                ? 'fire'
                : p.hunger > 48
                  ? 'food'
                  : 'greeting'
  speak(w, p, other, subject, log)
}
function sicken(w, p) {
  p.ill = 36 + Math.floor(70 * rand(w))
  w.counts.illness++
  remember(w, p, 'Fever set in', -0.65)
  if (w.time - p.lastIll > YEAR || !p.lastIll) log(w, p, p.name + ' · fever', 'sick')
  p.lastIll = w.time
}
function family(w, p, alive) {
  if (p.due && w.time >= p.due) {
    birth(w, p.tribe, p, w.people[p.mate])
    p.due = null
  }
  if (
    !p.sex ||
    p.due ||
    age(w, p) < 18 ||
    age(w, p) > 39 ||
    p.nextChild > w.time ||
    p.hp < 75 ||
    p.hunger > 55
  )
    return
  const c = w.tribes[p.tribe]
  if (c.food < 10 || rand(w) > 0.009 * clamp(c.food / (c.size * 1.6)) * clamp(2.4 - c.size / 40)) return
  const compatible = (q) =>
    !q.sex &&
    !q.died &&
    age(w, q) >= 18 &&
    age(w, q) < 54 &&
    q.hp > 60 &&
    !q.parents.includes(p.id) &&
    !p.parents.includes(q.id) &&
    !q.parents.some((id) => p.parents.includes(id))
  const q = near(p, alive, 6, (v) => compatible(v) && (p.bonds[v.id] || 0) > 5)
  if (q) {
    p.due = w.time + Math.round(0.75 * YEAR)
    p.mate = q.id
    remember(w, p, 'Expecting a child with · ' + q.name, 0.5)
  }
}
function study(w, p) {
  const s = p.site
  if (!move(p, sources[s], 2.8)) return
  if (w.charge[s] < 0.36 || p.energy < 33) return
  const known = p.methods.includes(s)
  const method = known ? [2, 0, 1][s] : Math.floor(rand(w) * 3)
  if (method === 1 && p.thirst > 55) return
  p.energy -= 7
  if (!discharge(w, s, method)) return
  if (s === 0) {
    p.ember = true
    p.load = 1
  }
  if (s === 1) p.lit = w.time + 9
  if (s === 2) {
    p.warm = w.time + 12
    p.thirst += 6
  }
  if (!known) {
    if (rand(w) > 0.075 + p.genes.learn * 0.18) {
      if (s !== 1 && rand(w) > p.genes.dexterity) {
        p.hp -= 6
        remember(w, p, 'Burned by a mineral', -0.35)
      }
      return
    }
    p.methods.push(s)
    remember(w, p, 'Discovery · ' + effects[s], 0.9)
    log(w, p, p.name + ' · ' + effects[s].toLowerCase(), 'mineral')
  }
}
function act(w, p, alive) {
  const c = w.tribes[p.tribe],
    years = age(w, p),
    child = years < 12,
    hour = w.time % 24,
    night = hour < 6 || hour >= 21
  const atHome = dist(c, p) < 5
  if (years < 3) {
    const mother = w.people[p.parents[0]]
    const carer = mother && !mother.died ? mother : near(p, alive, 15, (a) => age(w, a) > 15 && !a.died)
    if (carer) {
      p.x = passable(carer.x+.2,carer.z) ? carer.x+.2 : carer.x
      p.z = carer.z
      p.action = 'infant'
      p.reason = 'Caregiver · ' + carer.name
      if (p.hunger > 38 && carer.hunger < 70) {
        carer.hunger += 14
        p.hunger = 0
      }
      if (p.thirst > 38 && carer.thirst < 70) {
        carer.thirst += 14
        p.thirst = 0
      }
      p.energy = 80
      return
    }
  }
  if (!child) travel(w, p, c, atHome, log)
  if (p.retreat > w.time) {
    p.action = 'withdraw'
    move(p, atHome ? p.bed || c : c, 2.7)
    return
  }
  const danger = near(
    p,
    w.animals,
    4,
    (a) => !a.dead && a.adult(w.time) && (a.kind === 7 || (a.kind === 8 && season(w) !== 3)),
  )
  if (danger && (!atHome || c.fire <= 0)) {
    p.action = 'flee'
    p.reason = danger.profile.name + ' nearby'
    p.mood.arousal = 1
    if (dist(danger, p) < 2 && rand(w) < 0.14)
      injure(w, p, danger.kind === 8 ? 38 : 14, danger.profile.name + ' attack', log)
    move(p, c, 3)
    return
  }
  const visibility = p.lit > w.time ? 14 : night ? 5 : 10
  const prey =
    child || p.load || p.energy < 26 || p.wound > w.time
      ? null
      : near(
          p,
          w.animals,
          Math.min(visibility, 7),
          (a) => !a.dead && a.profile.party && a.adult(w.time) && !(a.flee > w.time),
        )
  const grove = near(p, patches(w, p), p.lit > w.time ? 14 : night ? 5 : 10, (g) => g.amount >= 1)
  if (grove) p.patch = { x: grove.x, z: grove.z }
  const site = sources.findIndex((a) => dist(a, p) < 5.5)
  if (site !== -1 && p.site !== site) {
    p.site = site
    remember(w, p, 'Spotted a glowing crystal', 0.4)
  }
  if (!p.dest || dist(p, p.dest) < 1 || p.until < w.time) {
    p.dest = spot(w, c, child ? 6 : 21 + 54 * p.genes.curious, child ? 1 : 7)
    p.until = w.time + 17
  }
  if (
    years >= 16 &&
    atHome &&
    !p.load &&
    !p.ill &&
    p.energy > 62 &&
    p.hunger < 25 &&
    p.thirst < 25 &&
    rand(w) < p.genes.curious * 0.018
  ) {
    const raid = p.sawCamp && c.food < c.size && p.genes.empathy < 0.55
    depart(w, p, c, raid ? w.tribes[1 - p.tribe] : spot(w, c, 126, 40), raid)
  }
  if ((p.trek || p.returning) && !atHome && p.energy < 20 && !p.load) {
    p.action = 'sleep'
    p.reason = 'Resting on the trail'
    p.energy += 19
    return
  }
  const options = [
    [
      'sleep',
      Math.max((50 - p.energy) / 30, night ? 0.95 : 0) + (p.ill ? 0.32 : 0),
      'Recovering energy',
      (p.bed ??= spot(w, c, 4, 1)),
    ],
    [child ? 'play' : 'explore', child ? 0.4 : 0.18 + 0.35 * p.genes.curious, 'Curiosity', p.dest],
  ]
  if (p.trek && w.time < p.untilTrek && !p.load) {
    options.push([
      p.raiding ? 'raid' : 'explore',
      1.22,
      p.raiding ? 'Seeking food at a known hearth' : 'Scouting beyond camp',
      p.trek,
    ])
    if (!p.raiding && dist(p, p.trek) < 3) {
      p.trek = null
      p.returning = true
    }
  }
  if (p.returning && !atHome) options.push(['return', 1.3, 'Returning to camp', c])
  if (c.food >= 1 && p.hunger > 47 && !p.rations) options.push(['eat', p.hunger / 48, 'Hunger', c])
  if(p.thirst>46 && !p.flask){
    const bank=near(p,w.springs,c.water>=1?Math.min(visibility,dist(p,c)):visibility,s=>s.available && clearPath(p,s))
    if(bank || c.water>=1) options.push(['drink',p.thirst/44,bank?'Water at the riverbank':'Thirst',bank||c])
  }
  if (p.load) options.push(['home', 1.8, 'Returning to the hearth', c])
  else if (!child) {
    if (
      (c.water < Math.max(14, c.size * 1.45) && c.fetching < Math.ceil(c.size / 8)) ||
      p.action === 'fetch'
    ) {
      const spring = near(p,w.springs,40,s=>s.available && clearPath(p,s)) || near(c,w.springs,40,s=>s.available)
      if (spring) options.push(['fetch', c.water < 10 ? 1.55 : 0.88, 'Camp needs water', spring])
    }
    if ((c.wood < 5 && c.chopping < 2) || (p.action === 'wood' && c.wood < 9)) {
      const branch = near(p, w.wood, visibility + 4, (b) => b.available)
      if (branch) options.push(['wood', c.wood < 1 ? 1.12 : 0.64, 'Low firewood', branch])
    }
    if (c.fire < 6 && c.wood > 0 && p.skills.fire > 0.1)
      options.push(['fire', 1.25, 'The embers are cooling', c])
    const need = clamp(1 - c.food / (c.size * 3.5 || 90)) + 0.12
    if(!night && p.skills.spear>.08 && p.energy>20 && !(p.wound>w.time)){
      const reach=near(p,w.fish,visibility,s=>s.available && clearPath(p,s))
      if(reach){
        const value=need*(.45+.32*p.skills.spear+.35*reach.available/reach.capacity)
        options.push(['fish',value,'Brown trout in the shallows',reach])
      }
    }
    const meat = near(p, w.carcasses, visibility, (t) => t.available)
    if (meat) options.push(['butcher', 0.45 + need * 1.04, 'Fresh kill · ' + beasts[meat.kind], meat])
    if ((need > 0.47 || p.action === 'hunt') && prey && p.skills.spear > 0.08) {
      const s = prey.profile
      const value = need * (0.54 + p.genes.strength * 0.64 + p.skills.spear * 0.42 - s.risk * 0.25)
      options.push(['hunt', value, 'In sight · ' + s.name.toLowerCase(), prey])
    }
    if (grove || p.patch)
      options.push([
        'forage',
        need * (0.6 + p.skills.gather * 0.32),
        grove ? 'Fruit · ' + plants[grove.kind].toLowerCase() : 'Remembers a foraging spot',
        grove || p.patch,
      ])
    if (
      p.site != null &&
      p.energy > 42 &&
      w.deposits[p.site].available &&
      w.charge[p.site] >= 0.36 &&
      (p.action === 'study' || rand(w) < 0.12)
    )
      options.push(['study', 0.4 + p.genes.curious * 0.5, 'Drawn to the glow', sources[p.site]])
    if (p.genes.empathy > 0.5 && rand(w) < 0.24) {
      const weak = near(p, alive, 6, (a) => !a.died && a.hp > 0 && a.hp < 78)
      if (weak) options.push(['care', 0.8, 'Injured nearby · ' + weak.name, weak])
    }
  }
  const target = decide(w, p, options)
  if (p.action === 'study') {
    study(w, p)
    return
  }
  p.hunting = p.action === 'hunt' ? target.uid : null
  const pace =
    (child ? 1.65 : 2.55 + p.genes.strength * 0.65) *
    (p.wound > w.time ? 0.65 : 1) *
    (p.load ? 0.86 : 1)
  if (!move(p, target === c ? p.bed : target, pace)) return
  switch (p.action) {
    case 'sleep':
      p.energy = Math.min(100, p.energy + 19)
      break
    case 'eat':
      p.hunger = Math.max(0, p.hunger - 62)
      c.food--
      break
    case 'drink':
      if(target===c)c.water--
      else if(!target.take(1))break
      p.thirst=0
      break
    case 'fire':
      tendFire(c, p)
      break
    case 'fetch':
    case 'wood':
    case 'butcher':
    case 'forage':
      collect(w, p, target, log)
      break
    case 'care':
      target.hp = Math.min(100, target.hp + 5)
      target.bonds[p.id] = (target.bonds[p.id] || 0) + 5
      break
    case 'home':
      unload(c, p)
      break
    case 'fish':
      fish(w,p,target,log)
      break
    case 'hunt':
      hunt(w, p, target, alive, log)
      break
  }
}
function record(w) {
  w.series.push({
    at: w.time,
    n: w.tribes.map((c) => c.size),
    animals: w.animals.filter((a) => !a.dead).length,
    births: w.counts.births,
    deaths: w.counts.deaths,
  })
  if (w.series.length > 240) w.series.shift()
}
export function tick(w) {
  hydrate(w)
  w.time++
  const day = w.time % 24 === 0,
    alive = w.people.filter((p) => !p.died)
  for (const [i, c] of w.tribes.entries()) {
    c.chopping = alive.filter(
      (p) => p.tribe === i && (p.action === 'wood' || p.cargo === 'wood'),
    ).length
    c.fetching = alive.filter((p) => p.tribe === i && (p.action === 'fetch' || p.load < 0)).length
    c.size = alive.filter((p) => p.tribe === i).length
    c.fire = Math.max(0, c.fire - (w.weather ? 1.4 : 1))
    if (day) {
      const spoiled = Math.floor(c.food * [0.06, 0.12, 0.07, 0.025][season(w)])
      c.food -= spoiled
      c.ledger.spoiled += spoiled
      if (c.size && (!c.food || c.water < 1)) c.ledger.shortages++
    }
  }
  if (w.time % YEAR === 0) record(w)
  for (let i = 0; i < 3; i++)
    w.charge[i] = w.deposits[i].available
      ? clamp(w.charge[i] + (w.time % 24 >= 7 && w.time % 24 < 18 ? (w.weather ? 0.005 : 0.024) : 0))
      : 0
  if (day) w.weather = rand(w) < 0.24 ? 1 : 0
  wildlifeStep(w, day, patches, near)
  for (const p of alive) {
    p.hunger = Math.min(110, p.hunger + 1.92)
    p.thirst = Math.min(110, p.thirst + (season(w) === 1 ? 2.85 : 2.25))
    p.energy = Math.max(0, p.energy - (p.load ? 4.1 : 3.2))
    const c = w.tribes[p.tribe]
    if (day && rand(w) < 0.0025 * (1.3 - p.genes.immune) && !p.ill) sicken(w, p)
    if (p.ill) {
      p.ill--
      p.hp -= 0.57 * (1.2 - p.genes.immune)
    }
    if (season(w) === 3 && !(p.warm > w.time) && c.fire <= 0 && w.time % 24 < 7) p.hp -= 0.58
    if (p.hunger > 95 || p.thirst > 95) p.hp -= 1.9
    else if (p.hp > 0 && !p.ill && p.energy > 20) p.hp = Math.min(100, p.hp + 0.27)
    if (p.hp <= 0 || (day && age(w, p) > 46 && rand(w) < (age(w, p) - 46) * 0.00023)) {
      p.died = w.time
      p.reason =
        p.fatal ||
        (p.hp > 0
          ? 'Old age'
          : p.thirst > 95
            ? 'Thirst'
            : p.hunger > 95
              ? 'Hunger'
              : p.ill
                ? 'Fever'
                : 'Injury or exposure')
      p.action = 'dead'
      p.hp = 0
      w.counts.deaths++
      log(w, p, p.name + ' · died (' + p.reason.toLowerCase() + ')', 'death')
      continue
    }
    if (day || p.due === w.time) family(w, p, alive)
    mood(p)
    feelings(p)
    if ((w.time + p.id) % 5 === 0 && !(p.peace > w.time) && social(w, p, alive)) continue
    act(w, p, alive)
  }
}
