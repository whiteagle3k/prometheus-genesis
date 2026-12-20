import { campName } from './names.js'
import { layoutFor, validRegion, zoneAt } from './earth.js'
import { issue } from './placement.js'
import { origins } from './settlements.js'
export const geographies = {
  rivers: ['Three rivers', 'River valleys, broad lowlands and a central lake.'],
  ridge: ['High range', 'A steep northern barrier with fewer mountain passes.'],
  inlets: ['Deep inlets', 'Sheltered bays divide the coast into narrow peninsulas.'],
}
export const zones = {
  tropics: {
    name: 'Tropical',
    latitude: '5° N',
    growth: [1.35, 1.52, 1.04, 0.5],
    rain: [0.42, 0.52, 0.24, 0.1],
    thirst: [2.7, 3, 2.85, 2.75],
    chill: 0,
    winter: 1,
    spoil: [0.14, 0.16, 0.13, 0.1],
    seasons: ['Early rains', 'Wet season', 'Late rains', 'Dry season'],
    tint: [0xc3ffe1, 0xc3ffe1, 0xddf1ae, 0xffdb94],
  },
  temperate: {
    name: 'Temperate',
    latitude: '45° N',
    growth: [0.74, 1.43, 1.72, 0],
    rain: [0.24, 0.24, 0.24, 0.24],
    thirst: [2.25, 2.85, 2.25, 2.25],
    chill: 1,
    winter: 1.08,
    spoil: [0.06, 0.12, 0.07, 0.025],
    seasons: ['Spring', 'Summer', 'Autumn', 'Winter'],
    tint: [0xffffff, 0xfffaeb, 0xffde9d, 0xd4e7ef],
  },
  subarctic: {
    name: 'Subarctic',
    latitude: '65° N',
    growth: [0.31, 1.56, 0.86, 0],
    rain: [0.21, 0.34, 0.23, 0.09],
    thirst: [2.2, 2.55, 2.2, 2.1],
    chill: 1.7,
    winter: 1.23,
    spoil: [0.045, 0.085, 0.045, 0.01],
    seasons: ['Thaw', 'Short summer', 'First frost', 'Deep winter'],
    tint: [0xdbf8f6, 0xeaffdf, 0xe8dfce, 0xcce7ff],
  },
}
export const supplies = { scarce: ['Sparse', 0.65], normal: ['Balanced', 1], rich: ['Abundant', 1.45] }
export const defaultSetup = () => ({
  geo: 'rivers',
  zone: 'temperate',
  supply: 'normal',
  bands: origins.map((kind) => ({ kind, size: 12 })),
})
// Only the research runner supplies an explicit founder census and extra sites.
export function validateSetup(input, census = false) {
  const { geo, zone, supply, bands } = input
  if (
    (geo === 'earth'
      ? !validRegion(input.region) || zone !== zoneAt(input.region.lat) || !input.sites
      : !Object.hasOwn(geographies, geo)) ||
    !Object.hasOwn(zones, zone) ||
    !Object.hasOwn(supplies, supply) ||
    !Array.isArray(bands) ||
    bands.length < 1 ||
    bands.length > (census ? 16 : 6) ||
    (census && !input.sites) ||
    bands.some(
      (b) =>
        ![0, 1, 2].includes(b?.kind) ||
        !Number.isInteger(b.size) ||
        b.size < 4 ||
        b.size > (census ? 64 : 30),
    )
  )
    throw Error('Invalid world settings')
  const setup = {
    geo,
    zone,
    supply,
    bands: bands.map(({ kind, size, name = '' }) => {
      const clean = campName(name)
      return clean ? { kind, size, name: clean } : { kind, size }
    }),
  }
  if (geo === 'earth') {
    const { lat, lon, km } = input.region
    setup.region = { lat, lon, km }
  }
  if (input.sites) {
    const key = layoutFor(setup)
    if (
      !Array.isArray(input.sites) ||
      input.sites.length !== bands.length ||
      input.sites.some((p, i) => issue(key, input.sites, i, p))
    )
      throw Error('Invalid founding sites')
    setup.sites = input.sites.map(({ x, z }) => ({ x, z }))
  }
  return setup
}
export const zoneFor = (w) => zones[w.setup?.zone ?? 'temperate']
export const abundance = (w) => supplies[w.setup?.supply ?? 'normal'][1]
