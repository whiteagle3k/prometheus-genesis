import { rand } from './island.js'
import { mutationRate } from './traits.js'

// Fictional traits live outside the historical genome and its random stream.
// For each effect the first allele comes from the mother, the second from the father.
export const threshold = 55
export const inheritanceSalt = 0x39e1c08b

export function inheritAffinity(w, p) {
  const stream = w.magic.inheritance
  if (stream.alleles[p.id]) return
  const pair = p.parents.map(id => w.people[id])
  // Family scenarios can list children before their parents.
  for (const parent of pair) inheritAffinity(w, parent)
  const values = []
  for (let i = 0; i < 6; i++) {
    if (!pair.length) {
      values.push(Math.floor(rand(stream) * 101))
      continue
    }
    const source = stream.alleles[pair[i % 2].id]
    const before = source[i - i % 2 + Math.floor(rand(stream) * 2)]
    let value = before
    if (rand(stream) < stream.rate) {
      const delta = (rand(stream) < 0.5 ? -1 : 1) * (1 + Math.floor(rand(stream) * 12))
      value += delta
      if (value < 0 || value > 100) value = before - delta
      stream.mutations.push({ id: p.id, copy: i, before, value })
    }
    values.push(value)
  }
  stream.alleles[p.id] = values
}

export function seedAffinities(w, rate = w.genetics?.rate ?? mutationRate) {
  w.magic.inheritance = { seed: w.origin ^ inheritanceSalt, rate, alleles: [], mutations: [] }
  for (const p of w.people) inheritAffinity(w, p)
}

export function affinity(w, p, kind) {
  const values = w.magic.inheritance.alleles[p.id]
  return (values[kind * 2] + values[kind * 2 + 1]) / 2
}

export const receptive = (w, p, kind) => affinity(w, p, kind) >= threshold
