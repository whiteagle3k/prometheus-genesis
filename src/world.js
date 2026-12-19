import { clamp, dist, camps, rand, sources, water, spot, move } from './island.js'
import { mood, remember, decide, speak } from './mind.js'

export const DAY = 24,
  YEAR = 48 * DAY
export const age = (w, p) => Math.floor(((p.died ?? w.time) - p.born) / YEAR)
export const season = (w) => Math.floor(w.time / (YEAR / 4)) % 4
export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
export const actions = {
  infant: 'With a caregiver',
  eat: 'Eating by the fire',
  drink: 'Drinking',
  sleep: 'Resting',
  hunt: 'Spear hunting',
  forage: 'Gathering fruit',
  home: 'Carrying supplies',
  fire: 'Tending the fire',
  fetch: 'Fetching water',
  explore: 'Exploring the island',
  study: 'Testing a crystal',
  care: 'Helping someone',
  play: 'Exploring camp',
  flee: 'Fleeing a wolf',
  dead: 'Deceased',
}
export const beasts = ['Deer', 'Boar', 'Hare', 'Bison', 'Goat', 'Moose', 'Fox', 'Wolf']
export const effects = ['Sparks from impact', 'Light from friction', 'Heat from water']
export function discharge(w, i, method) {
  // Three fictional minerals. Charge comes from sunlight, not the observer.
  if (method !== [2, 0, 1][i] || w.charge[i] < 0.36) return false
  w.charge[i] -= 0.36
  w.pulse[i] = w.time
  return true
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
    tribes: camps.map((c) => ({ ...c, size, food: size * 2, water: size * 2.7, fire: 15 })),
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
  for (let i = 0; i < 580; i++) w.groves.push({ ...spot(w), kind: i % 15, amount: 3 + rand(w) * 6 })
  for (let i = 0; i < 88; i++)
    w.animals.push({ ...spot(w), kind: i < 72 ? i % 6 : i < 82 ? 6 : 7, angle: rand(w) * 6.28 })
  for (const c of w.tribes) c.spring = near(c, water, 60)
  for (const c of w.tribes)
    log(w, { tribe: w.tribes.indexOf(c) }, c.name + ' · at the hearth · ' + size + ' people', 'camp')
  for (const p of w.people) act(w, p, w.people)
  record(w)
  return w
}
const fields = new WeakMap()
function patches(w, p) {
  let cells = fields.get(w)
  if (!cells) {
    cells = new Map()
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
  const other = near(p, alive, 3.8, (v) => !v.died && rand(w) < 0.63)
  if (!other) return
  if (p.tribe !== other.tribe && !w.contact) {
    w.contact = true
    log(w, p, 'First contact · ' + p.name + ' and ' + other.name, 'contact')
    remember(w, p, 'Met a stranger · ' + other.name, 0.4)
    remember(w, other, 'Met a stranger · ' + p.name, 0.4)
  }
  p.bonds[other.id] = Math.min(100, (p.bonds[other.id] || 0) + 1)
  if (other.ill && !p.ill && rand(w) < 0.024 * (1 - p.genes.immune)) sicken(w, p)
  if (rand(w) < p.genes.learn * 0.55) {
    const k =
      other.action === 'hunt'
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
      : p.load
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
      p.x = carer.x + 0.2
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
  const wolf = near(p, w.animals, 4, (a) => a.kind === 7 && !a.dead)
  if (wolf && !atHome) {
    p.action = 'flee'
    p.reason = 'Wolf nearby'
    p.mood.arousal = 1
    if (dist(wolf, p) < 2 && rand(w) < 0.26) {
      p.hp -= 15
      remember(w, p, 'Bitten by a wolf', -0.7)
    }
    move(p, c, 3)
    return
  }
  const prey = child
    ? null
    : near(p, w.animals, p.lit > w.time ? 14 : night ? 5 : 10, (a) => !a.dead && a.kind < 6)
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
    !child &&
    atHome &&
    !p.load &&
    !p.ill &&
    p.energy > 62 &&
    p.hunger < 25 &&
    p.thirst < 25 &&
    rand(w) < p.genes.curious * 0.018
  ) {
    p.trek = spot(w, c, 74, 40)
    p.untilTrek = w.time + 28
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
    options.push(['explore', 1.22, 'Scouting beyond camp', p.trek])
    if (dist(p, p.trek) < 3) p.trek = null
  }
  if (c.food >= 1 && p.hunger > 47) options.push(['eat', p.hunger / 48, 'Hunger', c])
  if (c.water >= 1 && p.thirst > 46) options.push(['drink', p.thirst / 44, 'Thirst', c])
  if (p.load) options.push(['home', 1.8, 'Returning to the hearth', c])
  else if (!child) {
    if (
      (c.water < Math.max(14, c.size * 1.6) && c.fetching < Math.ceil(c.size / 9)) ||
      p.action === 'fetch'
    )
      options.push(['fetch', c.water < 18 ? 1.45 : 0.85, 'Camp needs water', c.spring])
    if (c.fire < 6 && p.skills.fire > 0.1) options.push(['fire', 1.25, 'The embers are cooling', c])
    const need = clamp(1 - c.food / (c.size * 3.5 || 90)) + 0.12
    if ((need > 0.26 || p.action === 'hunt') && prey && p.skills.spear > 0.08)
      options.push([
        'hunt',
        need * (0.45 + p.genes.strength * 0.64 + p.skills.spear * 0.42),
        'In sight · ' + beasts[prey.kind].toLowerCase(),
        prey,
      ])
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
      w.charge[p.site] >= 0.36 &&
      (p.action === 'study' || rand(w) < 0.12)
    )
      options.push(['study', 0.4 + p.genes.curious * 0.5, 'Drawn to the glow', sources[p.site]])
    if (p.genes.empathy > 0.5 && rand(w) < 0.24) {
      const weak = near(p, alive, 6, (a) => !a.died && a.hp < 78)
      if (weak) options.push(['care', 0.8, 'Injured nearby · ' + weak.name, weak])
    }
  }
  const target = decide(w, p, options)
  if (p.action === 'study') {
    study(w, p)
    return
  }
  if (!move(p, target === c ? p.bed : target, child ? 1.65 : 2.55 + p.genes.strength * 0.65)) return
  switch (p.action) {
    case 'sleep':
      p.energy = Math.min(100, p.energy + 19)
      break
    case 'eat':
      p.hunger = Math.max(0, p.hunger - 62)
      c.food--
      break
    case 'drink':
      p.thirst = 0
      c.water--
      break
    case 'fire':
      c.fire = 23
      p.skills.fire = clamp(p.skills.fire + 0.02)
      break
    case 'fetch':
      p.load = -18
      break
    case 'care':
      target.hp = Math.min(100, target.hp + 5)
      target.bonds[p.id] = (target.bonds[p.id] || 0) + 5
      break
    case 'home':
      if (p.load < 0) c.water = Math.min(110, c.water - p.load)
      else c.food = Math.min(180, c.food + p.load)
      if (p.ember) {
        c.food--
        c.fire = 60
        p.ember = false
      }
      p.load = 0
      break
    case 'forage':
      if (target.amount >= 1) {
        p.load = Math.min(Math.floor(target.amount), 2 + Math.floor(p.skills.gather * 3))
        target.amount -= p.load
        p.skills.gather = clamp(p.skills.gather + 0.018)
      } else p.patch = null
      break
    case 'hunt':
      const partner =
        p.words['prey'] &&
        near(
          p,
          alive,
          5,
          (q) => q.action === 'hunt' && q.words['prey']?.form === p.words['prey'].form,
        )
      if (rand(w) < 0.14 + 0.36 * p.skills.spear + 0.17 * p.genes.strength + (partner ? 0.18 : 0)) {
        target.dead = true
        p.load = [9, 8, 3, 14, 7, 12][target.kind]
        w.counts.hunts++
        remember(w, p, 'Successful hunt · ' + beasts[target.kind], 0.42)
        if (partner) {
          remember(w, partner, 'Hunted with · ' + p.name, 0.22)
          log(
            w,
            p,
            p.name + ' and ' + partner.name + ' · joint hunt · ' + beasts[target.kind].toLowerCase(),
            'cooperation',
          )
        } else log(w, p, p.name + ' · hunted ' + beasts[target.kind].toLowerCase(), 'hunt')
      } else if (target.kind === 1 || target.kind === 3) {
        p.hp -= 9
        remember(w, p, 'Injured while hunting', -0.31)
      }
      p.skills.spear = clamp(p.skills.spear + 0.026)
  }
}
function record(w) {
  w.series.push({
    at: w.time,
    n: w.tribes.map((c) => c.size),
    animals: w.animals.length,
    births: w.counts.births,
    deaths: w.counts.deaths,
  })
  if (w.series.length > 240) w.series.shift()
}
function ecology(w, day) {
  if (day) {
    w.weather = rand(w) < 0.24 ? 1 : 0
    for (const g of w.groves)
      g.amount = Math.min(9, g.amount + [2.2, 3.8, 3.25, 1.32][season(w)] * (w.weather ? 1.6 : 1))
    const pop = beasts.map((_, k) => w.animals.filter((a) => a.kind === k))
    for (const group of pop) {
      const cap = group[0]?.kind >= 6 ? 10 : 21
      if (group.length >= 2 && group.length < cap && rand(w) < 0.92)
        w.animals.push({ ...spot(w, group[0], 6), kind: group[0].kind, angle: 0 })
    }
  }
  for (const a of w.animals) {
    if (a.dead) continue
    if (!a.dest || dist(a, a.dest) < 1 || rand(w) < 0.07) a.dest = spot(w, a, 14)
    const prey = a.kind === 7 ? near(a, w.animals, 5, (q) => !q.dead && q.kind < 6) : null
    if (move(a, prey || a.dest, prey ? 1.85 : 1.04) && prey && rand(w) < 0.009) prey.dead = true
  }
  w.animals = w.animals.filter((a) => !a.dead)
}
export function tick(w) {
  w.time++
  const day = w.time % 24 === 0,
    alive = w.people.filter((p) => !p.died)
  for (const [i, c] of w.tribes.entries()) {
    c.fetching = alive.filter((p) => p.tribe === i && (p.action === 'fetch' || p.load < 0)).length
    c.size = alive.filter((p) => p.tribe === i).length
    c.fire = Math.max(0, c.fire - (w.weather ? 1.4 : 1))
    if (day) c.food = Math.floor(c.food * 0.91)
  }
  if (w.time % YEAR === 0) record(w)
  for (let i = 0; i < 3; i++)
    w.charge[i] = clamp(
      w.charge[i] + (w.time % 24 >= 7 && w.time % 24 < 18 ? (w.weather ? 0.005 : 0.024) : 0),
    )
  ecology(w, day)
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
    else if (!p.ill && p.energy > 20) p.hp = Math.min(100, p.hp + 0.27)
    if (p.hp <= 0 || (day && age(w, p) > 46 && rand(w) < (age(w, p) - 46) * 0.00023)) {
      p.died = w.time
      p.reason =
        p.hp > 0
          ? 'Old age'
          : p.thirst > 95
            ? 'Thirst'
            : p.hunger > 95
              ? 'Hunger'
              : p.ill
                ? 'Fever'
                : 'Injury or exposure'
      p.action = 'dead'
      p.hp = 0
      w.counts.deaths++
      log(w, p, p.name + ' · died (' + p.reason.toLowerCase() + ')', 'death')
      continue
    }
    if (day || p.due === w.time) family(w, p, alive)
    mood(p)
    if ((w.time + p.id) % 5 === 0) social(w, p, alive)
    act(w, p, alive)
  }
}
