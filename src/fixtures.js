// Both sides can win or lose in the final round. See experiments/race-catalog.mjs.
export const tutorial = 1127
export const rematches = [
  10029, 10390, 10750, 11005, 11053, 11309, 11483, 11752, 11879, 11974, 11989, 12279, 12330, 12624,
  12754, 12784, 13828, 13917, 13923, 13968, 14101, 14321, 14580, 15159, 15172, 15770, 15960,
]
export function schedule() {
  let pool = [],
    previous = tutorial
  return () => {
    if (!pool.length) pool = rematches.slice()
    let index = crypto.getRandomValues(new Uint32Array(1))[0] % pool.length
    if (pool[index] === previous) index = (index + 1) % pool.length
    previous = pool.splice(index, 1)[0]
    return previous
  }
}
