const paths = {
  pin: 'M6 3h12l-2 2v5l3 3v2H5v-2l3-3V5ZM12 15v7',
  orbit: 'M16 5c-1.2-.3-2.6-.5-4-.5C6 4.5 2 7.7 2 12s4 7.5 10 7.5 10-3.2 10-7.5c0-1.2-.4-2.4-1.1-3.4M16 1.5 19 6l-5 1M9.5 12a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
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
export { face } from './faceArt.js'
