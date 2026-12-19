// Upper sensitivity case only. Lift the relatedness veto for wolf mating
// after the first daily census with only close relatives as potential mates.
// Leave all other behavior, including dispersal partner selection, unchanged.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { create, tick, YEAR } from '../src/world.js'
import { species } from '../src/species.js'
import { Animal } from '../src/resources.js'
import { WOLF } from '../src/wolves.js'

const read = (file) =>
  readFileSync('docs/' + file + '.ndjson', 'utf8')
    .trim()
    .split('\n')
    .map(JSON.parse)
const trials = read('wolf-trials')
const mode = process.argv[2]
assert.ok(['packs', 'inhabited', 'prey-capacity'].includes(mode))
if (mode === 'prey-capacity')
  for (const [k, s] of species.entries()) if (k < 6 && k !== 3) s.capacity *= 2
const accepts = Animal.prototype.accepts
const relaxed = function (w, other) {
  if (this.kind !== WOLF) return accepts.call(this, w, other)
  return (
    !!this.sex && !other.sex && other.kind === WOLF && this.canMate(w.time) && other.canMate(w.time)
  )
}
for (const { seed, stranded, empty } of read('pack-bottlenecks').filter(
  (r) => r.mode === mode && r.stranded?.reason === 'close kin',
)) {
  const history = trials.find((r) => r.mode === mode && r.seed === seed).history
  const w = create(seed, 12, { climate: true, demography: true, packs: true })
  if (mode !== 'inhabited') {
    w.people = []
    for (const c of w.tribes) c.fire = c.size = c.water = c.food = c.wood = 0
  }
  const pack = () => w.animals.filter((a) => !a.dead && a.kind === WOLF)
  const until = (hour) => {
    while (w.time - 8 < hour) tick(w)
  }
  until(stranded.hour)
  assert.equal(w.wildlife[WOLF].born, stranded.births)
  assert.deepEqual(
    pack().map((a) => [a.uid, a.sex, ...a.parents]),
    stranded.members,
  )
  assert.ok(!pack().some((a) => a.pregnancy))
  const atStart = structuredClone(w)
  const end = YEAR * (history.length - 1)
  function follow(world) {
    let last = 0
    while (world.time - 8 < end) {
      tick(world)
      if (
        world.time % 24 === 0 &&
        world.wildlife[WOLF].initial + world.wildlife[WOLF].born ===
          world.wildlife[WOLF].lost + world.wildlife[WOLF].hunted
      ) {
        last = world.time - 8
        break
      }
    }
    const s = world.wildlife[WOLF]
    return {
      extinctHour: last || null,
      additionalPups: s.born - stranded.births,
      remaining: s.initial + s.born - s.lost - s.hunted,
    }
  }
  const original = follow(w)
  assert.equal(original.extinctHour, empty.hour)
  assert.equal(original.additionalPups, 0)
  let control
  try {
    Animal.prototype.accepts = relaxed
    control = follow(atStart)
  } finally {
    Animal.prototype.accepts = accepts
  }
  console.log(
    JSON.stringify({ mode, seed, elapsedHours: stranded.hour, deadline: end, original, control }),
  )
  console.error(mode, seed, original.extinctHour, control.extinctHour, control.additionalPups)
}
