// A deliberately separate annual projection. No terrain, hourly behaviour or immigration.
import { rand } from '../src/island.js'
import { cumulativeHazard } from '../src/demography.js'
import { relatives } from '../src/networks.js'
import { pathToFileURL } from 'node:url'
const ages = Array.from({ length: 101 }, (_, age) => Math.exp(-cumulativeHazard(age)))
const survival = ages.map((s, i) => (ages[i + 1] || 0) / s)
const total = ages.reduce((s, n) => s + n, 0)
function founderAge(r) {
  let x = rand(r) * total
  for (let i = 0; i < ages.length; i++) if ((x -= ages[i]) <= 0) return i
  return 100
}
export function project(n, seed, exchange, rate = 0.65) {
  const r = { seed },
    markers = { seed: seed ^ 0x73a9543 }
  const tree = [],
    bands = Math.floor(n / 12)
  function person(age, home, m, f) {
    const id = tree.length
    const p = {
      id,
      age,
      home,
      sex: rand(r) < 0.5,
      next: 0,
      parents: m ? [m.id, f.id] : [],
      a: m ? (rand(markers) < 0.5 ? m.a : m.b) : 2 * id,
      b: f ? (rand(markers) < 0.5 ? f.a : f.b) : 2 * id + 1,
    }
    tree.push(p)
    return p
  }
  let live = Array.from({ length: n }, (_, i) => person(founderAge(r), Math.floor((i * bands) / n)))
  let cross = 0,
    births = 0,
    dead = 0
  const checkpoints = []
  for (let y = 1; y <= 400; y++) {
    live = live.filter((p) => rand(r) < survival[p.age++])
    const males = Array.from({ length: bands }, () => [])
    const mothers = []
    const chance = rate / (1 + 0.9 * (live.length / n) ** 4)
    for (const p of live) {
      if (p.age < 18) continue
      if (!p.sex && p.age < 54) males[p.home].push(p)
      if (p.sex && p.age < 40 && p.next <= y && rand(r) < chance) mothers.push(p)
    }
    for (let i = mothers.length - 1; i >= 0; i--) {
      const k = Math.floor(rand(r) * (i + 1)),
        m = mothers[k]
      mothers[k] = mothers[i]
      // A single meeting with one other site can extend the local pool.
      const options = [m.home]
      if (exchange && bands > 1 && rand(r) < exchange) {
        const away = (m.home + 1 + Math.floor(rand(r) * (bands - 1))) % bands
        if (rand(r) < 0.5) options.unshift(away)
        else options.push(away)
      }
      for (const home of options) {
        const pool = males[home]
        const offset = Math.floor(rand(r) * pool.length)
        let f
        for (let j = 0; j < pool.length; j++) {
          const index = (j + offset) % pool.length
          if (!relatives(tree, m, pool[index])) {
            f = pool.splice(index, 1)[0]
            break
          }
        }
        if (!f) continue
        if (m.home !== home) cross++
        births++
        live.push(person(0, rand(r) < 0.5 ? m.home : home, m, f))
        m.next = y + 3
        break
      }
    }
    if (!live.length && !dead) dead = y
    if ([25, 50, 100, 200, 400].includes(y)) {
      const variants = new Set(live.flatMap((p) => [p.a, p.b])).size
      checkpoints.push([
        live.length,
        live.filter((p) => p.age < 15).length,
        births,
        cross,
        variants,
      ])
    }
  }
  return { n, seed, exchange, rate, dead, checkpoints }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const repeats = Number(process.argv[2] || 100)
  for (const n of [24, 48, 72, 108, 150, 216])
    for (const rate of [0.5, 0.65])
      for (const exchange of [0, 0.5, 1])
        for (let i = 1; i <= repeats; i++)
          console.log(JSON.stringify(project(n, Math.imul(i, 2654435761) >>> 0, exchange, rate)))
}
