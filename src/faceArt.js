import { appearance, hex } from './appearance.js'

// Compact three-quarter portraits. Each colour pass can cover several small
// facets, keeping the node count down in the roster and family tree.
const cache = new WeakMap()
const bone = '#fff0bd'
const ink = '#211720'
const band = 'var(--c)'
const path = (fill, d) => '<path fill="' + fill + '" d="' + d + '"/>'
const group = (transform) => (transform ? '<g transform="' + transform + '">' : '<g>')
const fringe = [
  'M14 25L10 18L22 10L44 12L47 20L43 18L43 21L36 17L33 20L23 17L20 23L19 19Z',
  'M15 25L10 17L17 9L33 5L44 11L48 20L36 13L31 16L33 12L20 19L19 25L17 22L16 29Z',
  'M13 25L10 16L16 9L32 5L43 10L48 19L38 15L40 19L29 14L23 20L24 16L19 25L17 21L16 28Z',
  'M14 25L9 17L18 7L32 5L45 11L47 18L40 14L31 14L33 11L21 15L17 25Z',
  'M14 25L10 16L16 9L30 5L44 10L47 18L37 14L26 17L17 24Z',
  'M14 25L9 17L18 7L32 5L45 11L47 20L40 16L38 12L26 17L29 13L21 18L17 29Z',
]
const tint = (a, b, t) => {
  const part = (shift) => {
    const value = (a >> shift) & 255
    return Math.round(value + t * (((b >> shift) & 255) - value))
  }
  return hex((part(16) << 16) | (part(8) << 8) | part(0))
}

// A single still pose per action keeps the portrait stable during fast play
// and gives the same expression when replaying an earlier snapshot.
function expression(p) {
  if (p.died != null) return 'neutral'
  if (p.action === 'sleep') return 'rest'
  if (p.action === 'flee') return 'fear'
  if (p.action === 'play' || p.action === 'care') return 'joy'
  if (p.action === 'hunt' || p.action === 'fish') return 'focus'
  return 'neutral'
}

export function face(p, years) {
  const look = appearance(p, years)
  const mood = expression(p)
  const cached = cache.get(look)
  if (cached?.mood === mood) return cached.svg

  const { style, woman, beard, stage, mark } = look
  const asleep = mood === 'rest',
    scared = mood === 'fear',
    focused = mood === 'focus'
  const infant = stage === 0,
    child = stage < 2,
    elderly = stage > 2
  const long = style === 2 || style === 5
  const tied = style === 3 || style === 4
  const headband = !infant && (style === 0 || style === 4)
  const skin = hex(look.skin)
  const shadow = tint(look.skin, 0x321427, 0.51)
  const cheek = tint(look.skin, 0xc13e22, 0.39)
  const light = tint(look.skin, 0xffc880, 0.53)
  const glint = tint(look.skin, 0xffebb2, 0.8)
  const hair = hex(look.hair)
  const dark = tint(look.hair, 0x100f1c, 0.58)
  const sheen = tint(look.hair, 0xffbd78, elderly ? 0.26 : 0.3)
  const accent = hex(look.accent)
  const hide = look.wrap ? look.fur : look.tunic
  const trim = tint(hide, 0xffda92, 0.53)
  const shade = tint(hide, 0x201420, 0.58)

  // Reuse the individual nose, cheek, lip, chin and brow variations from
  // the portrait mesh. The icon doesn't need to load Three or the mesh.
  const variation = (i) => {
    const x = Math.sin((i + 931) * 731.914 + (p.id ?? 0) * 523.18) * 4923
    return (x - Math.floor(x)) * 2 - 1
  }
  const n = p.ancestry || 0,
    d = p.denisovan || 0
  const jaw = Math.round(14 * (look.jaw * (1 + 0.075 * n + 0.066 * d) - 1))
  const chin = (infant ? 40 : child ? 41 : woman ? 43 : 45) + Math.round(variation(3))
  const cheekbone = 17 + Math.round(variation(1))
  const brow = child ? 1 : (woman ? 1.5 : 2.5) + Math.round(n + 0.65 * d)
  const arch = Math.round(variation(4))
  const nose = (child ? 37 : 39) + Math.round(variation(0) + n)
  const bridge = child ? 31 : 32 + Math.round(variation(5))
  const mouth = (child ? 35 : 37) + Math.round(variation(3))
  const width = (infant ? 3 : child ? 4 : 6) + Math.round(variation(2))
  const smile = mood === 'joy' ? 2 : focused || asleep ? 0 : Math.round(variation(7) * 1.25)
  const eye = 27 - Math.round((look.eyes - 0.1) * 66)
  const lid = infant ? 28 : child ? 27 : 26
  const flip = variation(6) > 0
  const locks = long ? 51 : tied ? 34 : 40
  const headOffset = infant ? 'translate(1 5) scale(.97)' : child ? 'translate(0 3)' : ''
  const turn = flip ? 'translate(60 0) scale(-1 1)' : ''
  const paths = []

  // Behind the shoulders, the tribe colour catches one edge of the hair.
  paths.push(
    '<svg width="54" height="56" viewBox="0 0 60 60" aria-hidden="true" style="border-radius:50%">',
    '<circle cx="30" cy="30" r="30" fill="var(--c)" opacity=".15"/>',
    group(turn),
    path(dark, `M12 19L10 34L7 ${locks}L16 ${locks - 4}L19 ${locks}L28 34L40 46L49 ${locks}L46 32L45 18Z`),
    path(shade, 'M-3 60L5 49L20 41L38 40L54 47L64 60Z'),
    path(hex(look.tunic), 'M5 60L13 48L42 46L55 52L60 60Z'),
    path(shadow, 'M19 30L19 42L13 47L29 57L46 46L39 42L38 34Z'),
    path(skin, 'M37 39L39 43L34 50L26 48Z'),
    path(hex(hide), 'M-1 60L3 51L1 52L9 44L8 42L17 39L23 45L33 52L41 40L51 44L49 45L59 51L55 51L61 60Z'),
    path(shade, 'M6 60L11 51L12 55L18 50L28 55L23 54L30 60ZM38 60L43 51L44 55L48 52L57 60Z'),
    path(
      trim,
      'M4 50L10 43L17 39L22 45L18 44L15 48L14 44L9 49L10 46ZM39 46L41 40L51 44L49 45L57 50L48 47L49 50L43 45L41 49Z',
    ),
    path(band, 'M12 46L21 48L33 53L42 46L37 54L32 58L23 53Z'),
    path(bone, 'M30 54L35 53L33 59Z'),
    group(headOffset),
  )

  if (style === 4 || style === 5)
    paths.push(
      path(dark, 'M10 15L7 9L11 3L18 1L24 4L26 11Z'),
      path(sheen, 'M9 10L11 4L18 1L21 3L16 3L12 8L13 5Z'),
    )
  if (style === 3)
    paths.push(
      path(hair, 'M15 23L6 25L3 32L7 30L4 40L12 36L12 40L18 31Z'),
      path(band, 'M10 23L14 22L17 31L14 32Z'),
    )

  const chinLine = child ? `Q46 ${chin} 36 ${chin}` : `L${43 + jaw} 37L38 ${chin}`
  const jawLine = child ? `Q20 ${chin} ${cheekbone} 32` : `L${20 - jaw} 37L${cheekbone} 32`
  paths.push(
    path(hair, 'M9 31L8 19L12 11L23 5L34 4L43 9L48 18L45 29L39 16L22 20L16 38L14 34L9 43Z'),
    path(band, 'M8 31L7 18L12 10L23 5L14 12L9 20Z'),
    path(
      shadow,
      `M17 16L32 9L44 14L46 24L45 28L46 31${chinLine}L30 ${chin}${jawLine}L13 33L10 27L12 24L16 24Z`,
    ),
    path(
      skin,
      `M18 17L31 10L44 14L46 24L45 28L46 31${chinLine}L31 ${chin - 1}L26 ${child ? 38 : 36}L${cheekbone} 31L22 25Z M11 26L14 24L17 26L13 27L15 32L13 31Z`,
    ),
    path(
      light,
      `M24 19L32 12L43 15L46 24L42 22L34 23ZM44 26L46 31${chinLine}L33 ${chin - 1}L39 ${mouth + 2}L41 32Z M22 29L30 28L31 31L26 33L20 31Z`,
    ),
    path(cheek, 'M18 31L28 32L31 30L28 35L24 34Z M40 29L45 28L44 33L42 35Z'),
    path(glint, 'M41 15L44 16L46 24L44 22Z M42 29L45 28L44 31Z M24 30L31 28L27 30Z'),
    path(accent, 'M12 32L16 31L15 36L13 35Z'),
    path(bone, 'M13 32L15 32L14 34Z'),
  )
  if (!infant && (mark === 1 || mark === 2))
    paths.push(
      path(
        accent,
        mark === 1
          ? 'M17 28L28 32L27 34L19 32Z M42 32L46 29L45 32L43 34Z'
          : 'M20 30L23 31L22 35Z M24 31L27 32L26 36Z M42 31L45 30L43 35Z',
      ),
    )

  // Brows, eye sockets and a tiny catchlight read even inside a 35px token.
  const open = scared ? 5 : focused ? 1.6 : infant ? 5 : child ? 4 : woman ? 2.8 : 2.4
  const pupil = child ? 2.2 : 1.5
  const brows =
    scared || asleep || child || mood === 'joy'
      ? `M${eye - 5} ${lid - 4}q4 -4 9 0l-1 1q-3 -2 -8 -1Z M37 ${lid - 4}q4 -3 8 0l-7 1Z`
      : `M${eye - 7} ${lid - 2}l4 ${-brow - arch}l9 ${arch + 1}l-1 ${brow}l-8 ${-arch - 1}Z M37 ${lid - 2}l5 ${-brow}l3 2l-3 0l-5 ${brow}Z`
  if (!asleep) paths.push(path(shadow, `M${eye - 6} ${lid - 3}h12l-2 5h-6Z M37 ${lid - 3}h8l-1 4h-5Z`))
  paths.push(path(ink, brows))
  if (asleep) {
    paths.push(path(ink, `M${eye - 5} ${lid}q4 2 9 0q-4 5 -9 0Z M38 ${lid}q3 2 6 0q-3 5 -6 0Z`))
  } else {
    paths.push(
      path(
        bone,
        `M${eye - 4} ${lid}q4 ${-open} 8 0q-4 ${open + 1} -8 0 M38 ${lid}q3 ${-open} 6 0q-3 ${open + 1} -6 0`,
      ),
      path(
        ink,
        `M${eye - 5} ${lid}q4 ${-open - 1} 9 0l-1 0q-1 ${pupil + 2} -4 ${pupil}l-1 ${-pupil - 1}Z M38 ${lid}q3 ${-open - 1} 6 0l-1 0q-1 ${pupil + 2} -3 ${pupil}l-1 ${-pupil - 1}Z`,
      ),
      path(bone, `M${eye} ${lid - 1}h1v1h-1Z M40 ${lid - 1}h1v1h-1Z`),
    )
  }
  paths.push(
    path(shadow, `M34 ${lid - 2}L${child ? 33 : 31} ${bridge}L36 ${bridge + 2}L${nose} ${bridge}Z`),
    path(light, `M35 ${lid - 2}L${nose} ${bridge}L34 ${bridge - 1}Z`),
    path(glint, `M35 ${bridge - 2}L${nose} ${bridge}L34 ${bridge - 1}Z`),
  )
  if (!child) paths.push(path(ink, `M31 ${bridge}l4 1l-2 1Z`))
  if (elderly)
    paths.push(
      path(shadow, 'M20 27L29 29L23 29Z M30 33L28 39L28 36Z M29 19L41 20L34 20Z M38 29L44 28L40 30Z'),
    )
  if (beard) {
    const end = chin + 3 + beard
    paths.push(
      path(
        dark,
        `M16 28L24 34L29 ${mouth}L33 ${mouth - 2}L40 ${mouth}L45 32L43 42L38 ${end}L35 ${end - 1}L31 ${end + 1}L22 43L23 45L17 37Z`,
      ),
      path(hair, `M17 31L30 38L32 45L25 40L26 43L20 38Z M37 ${end - 1}L38 ${mouth}L44 34L41 42Z`),
      path(sheen, 'M19 32L26 37L24 37L26 41Z M43 35L40 43L40 39Z'),
    )
  }
  if (woman)
    paths.push(
      path(
        cheek,
        `M${35 - width} ${mouth}L33 ${mouth - 1}L35 ${mouth}L37 ${mouth - 1}L${35 + width} ${mouth}Q35 ${mouth + 5} ${35 - width} ${mouth}Z`,
      ),
    )
  if (scared) {
    paths.push(path(ink, `M31 ${mouth + 2}q4 -7 8 0q-4 2 -8 0Z`), path(bone, `M33 ${mouth}h4l-3 1Z`))
  } else {
    paths.push(
      path(
        ink,
        `M${35 - width} ${mouth - smile}L36 ${mouth}L${35 + width} ${mouth - smile}Q35 ${mouth + 3 + smile} ${35 - width} ${mouth - smile}Z`,
      ),
    )
    if (!child) paths.push(path(beard ? skin : cheek, `M32 ${mouth + 1}h7l-4 2Z`))
  }
  if (!beard && !child) paths.push(path(glint, `M34 ${chin - 3}L40 ${chin - 4}L38 ${chin - 2}Z`))

  paths.push(
    path(hair, infant ? 'M15 25L9 16L19 7L32 5L43 9L47 18L41 15L36 18L29 14L30 20L20 15Z' : fringe[style]),
    path(sheen, 'M12 17L17 9L30 5L23 10L24 8L17 13Z M32 5L42 9L46 15L38 10L41 14L31 8L25 10Z'),
    path(trim, 'M29 5L34 4L43 9L39 8Z'),
  )
  if (headband)
    paths.push(path(band, 'M9 20Q23 11 46 15L47 18Q24 15 9 24Z'), path(bone, 'M29 16L33 12L36 16L33 20Z'))
  if (long)
    paths.push(
      path(dark, 'M18 18L21 21L18 32L20 37L18 40L21 46L19 50L22 56L14 52L13 44L15 38L13 34L17 25Z'),
      path(sheen, 'M18 23L17 31L19 36L16 33ZM15 41L19 45L16 44L17 50Z'),
      path(band, 'M13 46L21 44L21 47L14 49Z'),
    )
  paths.push('</g></g></svg>')
  const svg = paths.join('')
  cache.set(look, { mood, svg })
  return svg
}
