// Offline selection. The game receives only a list of world seeds.
import { beforeHour, commit, fixture, lineup, match, matchWorld, scoreHour } from '../src/race.js'
import { tick } from '../src/world.js'
import { pathToFileURL } from 'node:url'

export function rateMatch(seed) {
  const w = matchWorld(seed)
  const games = fixture(w).map((c) => match(w, c))
  const legs = [[], []]
  // Neither spectators' choices nor the bot can affect the actions of residents.
  // Each match records one orientation with the real bot. Strip spectator bonuses.
  for (let round = 0; round < 3; round++) {
    const ids = games.map((g) => lineup(w, g).ours.map((p) => p.id))
    games.forEach((g, i) => commit(w, g, ids[i][0], false))
    for (let n = 0; n < 4; n++) {
      const before = games.map((g) => beforeHour(w, g))
      tick(w)
      games.forEach((g, i) => scoreHour(w, g, before[i]))
    }
    for (const [i, g] of games.entries()) {
      const events = g.events.filter((e) => !e.side && e.at > w.time - 4)
      const sum = (es) => es.reduce((s, e) => s + e.kept, 0)
      legs[i].push({
        base: sum(events),
        options: ids[i].map((id) => sum(events.filter((e) => e.id === id))),
      })
    }
  }
  return games.map((g, i) => {
    const bot = g.scores[1],
      rounds = legs[i]
    const base = rounds.reduce((sum, r) => sum + r.base, 0)
    let wins = 0,
      losses = 0,
      ties = 0,
      decisive = false
    for (const boost of [-1, 0, 1, 2])
      for (const a of rounds[0].options)
        for (const b of rounds[1].options) {
          const paths = rounds[2].options.map((c) => base + a + b + c + ([a, b, c][boost] ?? 0) - bot)
          if (Math.min(...paths) < 0 && Math.max(...paths) > 0) decisive = true
          for (const diff of paths)
            if (diff > 0) wins++
            else if (diff < 0) losses++
            else ties++
        }
    const active = rounds.every((r) => new Set(r.options).size > 1)
    return { wins, losses, ties, decisive, active, bot, rounds }
  })
}
export const playable = (pair) =>
  pair.every((r) => r.active && r.decisive && r.wins >= 6 && r.losses >= 6)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const first = Number(process.argv[2] ?? 10001),
    count = Number(process.argv[3] ?? 1000)
  for (let seed = first; seed < first + count; seed++) {
    if (playable(rateMatch(seed))) console.log(seed)
  }
}
