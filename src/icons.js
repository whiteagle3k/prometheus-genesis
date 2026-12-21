const paths = {
  food: 'M4 20 18 6M8 16Q2 15 3 9q6 1 5 7Zm4-4Q6 11 7 5q6 1 5 7Zm2-2q0-7 7-7 0 7-7 7ZM8 16q6-1 7 5-6 1-7-5Zm4-4q6-1 7 5-6 1-7-5Z',
  tree: 'M9 3h6v5H9zM12 8v5M5 16v-3h14v3M2 16h6v5H2zM16 16h6v5h-6z',
  wizard: 'M3 20h18L15 9l-3 5-3-7-6 13ZM17 2v5M14.5 4.5h5',
  paw: 'M6 17c0-2 4-6 6-6s6 4 6 6q0 4-4 3l-2-.5-2 .5q-4 1-4-3ZM2 10a1.6 2.2 0 1 0 3.2 0A1.6 2.2 0 1 0 2 10M7 6a1.7 2.5 0 1 0 3.4 0A1.7 2.5 0 1 0 7 6M13.5 6a1.7 2.5 0 1 0 3.4 0A1.7 2.5 0 1 0 13.5 6M18.8 10a1.6 2.2 0 1 0 3.2 0A1.6 2.2 0 1 0 18.8 10',
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  people: 'M16 20v-1a6 6 0 0 0-12 0v1M14 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 5a4 4 0 0 1 0 7m1 3q4 1 4 5',
  save: 'M5 3h12l4 4v13H3V3h2m2 0v6h9V3M7 20v-7h10v7',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3v.1',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'M5 5l14 14M19 5 5 19',
  home: 'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5M8 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon: 'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
  rain: 'M6 15a4 4 0 1 1 0-8 6 6 0 0 1 12 1 4 4 0 1 1 0 7H6m1 3-1 2m6-2-1 2m6-2-1 2',
  next: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  camp0: 'M3 20 12 5l9 15H3ZM9 2l3 3 3-3M8 20l4-7 4 7M7 13l5-3 5 3',
  camp2: 'M12 2l9 10-9 10-9-10zM12 2v20M3 12h18M8 7l8 10M16 7l-8 10',
  camp1: 'M12 22V10M12 16l-7-5-2-7m4 8V5m5 11 7-5 2-7m-4 8V5M9 17l-5-1m11 1 5-1M12 3l2 3-2 3-2-3Z',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  fire: 'M12 22c-7 0-10-8-4-14 0 2 1 3 2 3 2-3 3-6 1-9 10 5 12 20 1 20Zm0 0q-4-3 1-8 4 6-1 8',
  eye: 'M2 12Q12-2 22 12 12 26 2 12Zm7 0a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
  layer: 'M2 8l10-5 10 5-10 5L2 8Zm0 5 10 5 10-5M2 17l10 5 10-5',
  previous: 'M18 5v14L8 12ZM5 5v14',
  reverse: 'M21 5v14l-9-7ZM11 5v14l-9-7Z',
  rewind: 'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2',
  step: 'M6 5v14l10-7ZM19 5v14',
}
export function icon(name, n = 20) {
  return (
    '<svg aria-hidden="true" width="' +
    n +
    '" height="' +
    n +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name] +
    '"/></svg>'
  )
}
export const logo = `<svg width="54" height="55" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.65"><circle cx="28" cy="28" r="20" stroke-width=".8"/><path d="M28 0v10m0 36v10M0 28h8m40 0h8M10 10l5 5m26 26 5 5M10 46l5-5m26-26 5-5M6 38l14-20 8 12 7-10 15 18-22 8Z"/><path d="m16 34 5-6 7 10 8-11 5 7-13 6Z" fill="currentColor" stroke="none"/><circle cx="28" cy="17" r="3" fill="currentColor" stroke="none"/></svg>`
import { appearance, hex } from './appearance.js'
export function face(p, years) {
  const look = appearance(p, years)
  const { style, beard, mark, woman } = look,
    skin = hex(look.skin),
    hair = hex(look.hair)
  const long = [1, 2, 5].includes(style)
  return `<svg width="54" height="56" viewBox="0 0 60 60" aria-hidden="true">
 <path fill="${hair}" d="M11 45V22L17 10 30 6 44 10 49 22V${long ? 51 : 31}H11Z"/>
 <path fill="${hex(look.tunic)}" d="M0 60L5 49 22 40H38L56 49 60 60Z"/>
 <path fill="${hex(look.wrap ? look.fur : look.tunic)}" d="M5 48L19 39H42L56 49 48 52 46 50 38 55 27 52 16 54Z"/>
 <path fill="var(--c)" d="m22 44 8 6 9-6-9 13Z"/>
 <path fill="${skin}" d="${woman ? 'M15 19h30l-3 16-10 10h-4L18 35Z' : 'M14 19h32l-1 18-10 9H25L15 37Z'}"/>
 <path fill="#442218" opacity=".23" d="M30 19h16l-2 17-11 10h-3V34l-4-1 4-6Z"/>
 <path stroke="#301d18" stroke-width="${woman ? 2 : 2.9}" d="m19 26 7 1m8 0 7-1"/>
 ${mark === 1 || mark === 2 ? '<path stroke="' + hex(look.accent) + '" stroke-width="2" d="m17 30 7 2m12 0 7-2"/>' : ''}
 <path fill="${hair}" d="M11 21 17 9 28 5 41 8 48 16 48 23 37 16 31 21 27 18 18 22 15 28Z"/>
 ${beard ? '<path fill="' + hair + '" d="M15 31l9 5 6-2 6 2 9-5-5 12-10 ' + (4 + beard * 2) + '-10-' + (4 + beard * 2) + 'Z"/>' : '<path stroke="#693622" stroke-width="1.7" d="M26 37h8"/>'}
 ${style >= 4 ? '<ellipse cx="30" cy="7" rx="8" ry="6" fill="' + hair + '"/>' : ''}
 ${style === 4 || !style ? '<path stroke="var(--c)" stroke-width="4" d="M11 17h38"/><path fill="#ffe5bf" d="m30 13 4 4-4 5-4-5Z"/>' : ''}
 ${style === 2 || style === 5 ? '<path stroke="' + hair + '" stroke-width="6" d="m14 19-1 29m33-29 1 29"/><path stroke="var(--c)" stroke-width="3" d="M10 44h6m28 0h6"/>' : ''}</svg>`
}
