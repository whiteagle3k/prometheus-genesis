import { create } from '../src/world.js'
import { rand } from '../src/island.js'
import { cumulativeHazard } from '../src/demography.js'

// Only aggregate inputs. Synthetic people and synthetic locations.
export const cases = {
  pitcairn: {
    year: 1790,
    zone: 'tropics',
    sizes: [28],
    observations: { 1790: 28, 1808: 35 },
  },
  andaman: {
    year: 1997,
    zone: 'tropics',
    sizes: [53, 52],
    observations: { 1997: 105, 2001: 96, 2011: 101 },
  },
  thule: {
    year: 1923,
    zone: 'subarctic',
    sizes: [22, 22, 22, 22, 21, 21, 21, 21, 21, 21, 21, 21],
    observations: {
      1923: 256,
      1924: 260,
      1925: 264,
      1926: 267,
      1927: 276,
      1929: 261,
      1930: 263,
      1931: 251,
      1933: 253,
      1934: 253,
      1935: 260,
    },
  },
}
// Rao et al. (2006), table 1. Ages 0–4 through 65–69, women then men.
export const groups = [
  [8, 9],
  [5, 3],
  [4, 5],
  [5, 5],
  [3, 3],
  [3, 4],
  [2, 3],
  [4, 8],
  [3, 3],
  [4, 5],
  [4, 5],
  [2, 2],
  [1, 1],
  [0, 1],
]
const sites = [
  [-51, 11],
  [60, 5],
  [-17, -9],
  [26, -9],
  [-11, 37],
  [26, 38],
  [-64, -19],
  [-42, -10],
  [-34, 27],
  [-7, 21],
  [-60, 26],
  [20, 57],
]
export function reference(name, seed, structure = true, shoreRate = 0) {
  const { zone, sizes } = cases[name]
  const setup = {
    geo: 'rivers',
    supply: 'normal',
    zone,
    bands: sizes.map((size) => ({ kind: 0, size })),
    sites: sites.slice(0, sizes.length).map(([x, z]) => ({ x, z })),
  }
  const n = sizes.reduce((a, b) => a + b)
  const rng = { seed: seed ^ 0x2a14b310 }
  let census = []
  if (!structure) {
    for (const count of sizes)
      for (let i = 0; i < count; i++)
        census.push({
          sex: census.length % 2,
          years: i < Math.floor(count / 5) ? 5 + i : 16 + Math.floor(rand(rng) * 26),
        })
  } else if (name === 'pitcairn') {
    // Adult ages are synthetic. One female infant arrived with the 27 adults.
    for (let i = 0; i < 27; i++)
      census.push({ sex: i < 15 ? 0 : 1, years: 18 + Math.floor(rand(rng) * 18) })
    census.push({ sex: 1, years: 0 })
  } else if (name === 'andaman') {
    groups.forEach((g, b) =>
      g.forEach((count, k) => {
        for (let i = 0; i < count; i++)
          census.push({ sex: 1 - k, years: 5 * b + Math.floor(rand(rng) * (b === 13 ? 3 : 5)) })
      }),
    )
  } else {
    // Stationary population with constant births and the model's background life table.
    const weights = Array.from({ length: 100 }, (_, i) => Math.exp(-cumulativeHazard(i + 0.5)))
    const total = weights.reduce((a, b) => a + b)
    for (let i = 0; i < n; i++) {
      let u = ((i + 0.5) * total) / n
      census.push({ sex: i % 2, years: weights.findIndex((w) => (u -= w) <= 0) })
    }
  }
  if (structure)
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand(rng) * (i + 1))
      ;[census[i], census[j]] = [census[j], census[i]]
    }
  return create(seed, 12, {
    setup,
    census,
    shoreRate,
    climate: true,
    specialize: true,
    demography: true,
    innovation: true,
    trace: true,
  })
}
