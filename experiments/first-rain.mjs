// A design experiment in a separate process. No changes to the game, its
// weather rules, or its saves. See docs/nature.md for the sampling plan.
import { pathToFileURL } from 'node:url'
import { opening, scenes, moment } from './first-rain/weather.js'

export function pairedFront(seed) {
  const w = opening(seed)
  if (!w) return null
  return {
    seed, start: moment(w),
    now: Array.from(scenes(w, false), moment),
    later: Array.from(scenes(w, true), moment),
  }
}

export function sample() {
  const results = {}
  const skipped = []
  const food = { natural: 0, absoluteChange: 0, moreFishDeliveredOnDayOne: 0, thenLessFood: 0 }
  for (let seed = 6600; seed < 6664; seed++) {
    const pair = pairedFront(seed)
    if (!pair) {
      skipped.push(seed)
      continue
    }
    const final = pair.now.at(-1).islandFood
    const delta = pair.later.at(-1).islandFood - final
    food.natural += final
    food.absoluteChange += Math.abs(delta)
    if (pair.later[3].islandFish > pair.now[3].islandFish) {
      food.moreFishDeliveredOnDayOne++
      if (delta < 0) food.thenLessFood++
    }
    for (const day of [1, 2]) {
      for (const field of ['fish','food','islandFish','islandFood']) {
        const key = day + '.' + field
        const n = day * 4 - 1
        const delta = pair.later[n][field] - pair.now[n][field]
        const row = results[key] ??= { more: 0, same: 0, less: 0, sum: 0 }
        row[delta > 0 ? 'more' : delta < 0 ? 'less' : 'same']++
        row.sum += delta
      }
    }
  }
  return { eligible: 64 - skipped.length, skipped, results, food }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  console.log(JSON.stringify(process.argv.includes('--sample') ? sample() : pairedFront(6648)))
