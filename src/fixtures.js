// Both sides can win or lose in the final round. See experiments/race-catalog.mjs.
export const tutorial = 12173
export const rematches = [
  10051, 10097, 10341, 10617, 10731, 10910, 11069, 11258, 11281, 11941, 12080, 12185, 12192, 12371,
  12420, 12517, 13405, 13543, 13624, 13780, 13999, 14182, 14700, 15041, 15172, 15303, 15960,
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
