// The same visual identity is used by the roster and the 3D figure.
// Independent of the simulation's random stream, camp and ancestry.
const skinTones = [0x985237, 0xb96844, 0xd18a58, 0x874732, 0xcf7749, 0xa65a39, 0xde9766, 0xb17451]
const hairTones = [0x251a19, 0x46251c, 0x302021, 0x512d1c, 0x251d21, 0x3e291d]
const hides = [0xb26938, 0x865039, 0x6d4937, 0xb9966c, 0x8b3924, 0x704132, 0x665145, 0xd19556, 0x51332b]
const pelts = [0xe6c79c, 0x5c4235, 0xab724f, 0x48322d, 0xcfa474, 0x83624a, 0xd5b18c]
const paint = [0x9d3723, 0xe1b464, 0x372b2a, 0xf5dfb8]
const cache = new WeakMap()
export function appearance(p, years) {
  const stage = years < 3 ? 0 : years < 18 ? 1 : years < 43 ? 2 : years < 56 ? 3 : 4
  const previous = cache.get(p)
  if (previous?.stage === stage) return previous
  let n = Math.imul(p.id + 23, 0x9e3779b1) ^ p.born
  for (const c of p.name) n = Math.imul(n ^ c.charCodeAt(0), 16777619)
  const pick = (count) => {
    n = (Math.imul(n, 1664525) + 1013904223) | 0
    return Math.floor(((n >>> 0) * count) / 4294967296)
  }
  const tone = pick(hairTones.length),
    style = pick(6),
    beard = pick(4)
  const woman = !!p.sex && stage >= 2
  const a = {
    woman,
    stage,
    skin: skinTones[pick(skinTones.length)],
    hair: stage === 4 ? 0xa9a098 : stage === 3 ? 0x65554a : hairTones[tone],
    style: stage === 0 ? 0 : woman ? [2, 1, 5, 3, 4, 2][style] : style,
    beard: !p.sex && stage >= 2 ? beard : 0,
    tunic: hides[pick(hides.length)],
    fur: pelts[pick(pelts.length)],
    accent: paint[pick(paint.length)],
    wrap: pick(4),
    mark: pick(4),
    jaw: (stage < 2 ? 0.92 : woman ? 0.875 : 0.975) + pick(10) * 0.016,
    eyes: 0.085 + pick(6) * 0.005,
  }
  cache.set(p, a)
  return a
}
export function physique(p, years) {
  const height = p.body?.height ?? 72 + 91 * Math.min(years / 16, 1)
  const build = p.body ? Math.sqrt(p.body.mass / (height / 100) ** 2 / 22.6) : 1
  const youth = Math.max(0, 1 - years / 15)
  const width = Math.max(0.8, Math.min(1.23, build ** 1.65)) * (1 - 0.08 * youth)
  const shape = years < 18 ? 0 : p.sex ? -1 : 1
  return {
    shoulders: width * (1 + 0.132 * shape),
    hips: width * (1 - 0.09 * shape),
    waist: width * (1 + 0.103 * shape),
    arm: 1 + 0.105 * shape,
    // The standing portrait mesh is 1.80 m tall before applying stature.
    scale: height / 180,
    width,
    head: 1 + 0.32 * youth,
  }
}
export const hex = (value) => '#' + value.toString(16).padStart(6, '0')
