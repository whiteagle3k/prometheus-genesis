export const populations = ['Homo sapiens', 'Neanderthals', 'Denisovans']
export const colors = ['#ffb15e', '#86e7d8', '#ceabff']
// 'ancestry' is the original Neanderthal share in v7 snapshots and reports.
// Missing Denisovan shares are zero in all two-population worlds.
export function shares(person) {
  const n = person.ancestry,
    d = person.denisovan ?? 0
  return [Math.max(0, 1 - n - d), n, d]
}
export function dominant(person) {
  const a = shares(person)
  return a.indexOf(Math.max(...a))
}
export const mixed = (p) => shares(p).filter((v) => v > 0).length > 1
export function average(group) {
  const totals = [0, 0, 0]
  for (const p of group) {
    const a = shares(p)
    for (let i = 0; i < 3; i++) totals[i] += a[i]
  }
  return totals.map((v) => (group.length ? v / group.length : 0))
}
export function denisovanShare(mother, father, camp) {
  const d = mother ? ((mother.denisovan ?? 0) + (father.denisovan ?? 0)) / 2 : camp.denisovan
  return d ? { denisovan: d } : {}
}
