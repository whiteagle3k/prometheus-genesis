import {recordActivity,weighOuting,routeChoices,startRoute,costRoute,markDelivery} from './routeStudy.js'
import {totalKcal} from './nutrition.js'
import {planBasket,underground,gatherTravel,workQuarters} from './gathering.js'
import {reviewCamps,followAid,crisisRoster,crisisChoices} from './campNetwork.js'
import {bankChoice,riverAccess as startRiverAccess} from './riverAccess.js'
import { beginPursuits, followTrail } from './running.js'
import {dietShift} from './foragingRisk.js'
import {portableKg} from './calibration.js'
import {arrangeCare,brushTrip} from './recovery.js'
import {attachNewborn,travelStep,travelFamilies,roadMeal,passageStats} from './passage.js'
import { competitionStudy, chooseReach } from './competition.js'
import { newDietMemory, variedDiet } from './winterDiet.js'
import { riverStudy, mealChoices } from './riverFood.js'
import { stewardship, restSite, fishRatio } from './stewardship.js'
import { bandState, introductions, selectGuide, served, rally } from './bands.js'
import { communityState, routeExchange, returnStory } from './community.js'
import { scoutChoice } from './scouting.js'
import { adaptation as culturalState, returned, retain } from './adaptation.js'
import { council as livingCouncil, experience as recallOutcome, livingState, personalSeed } from './living.js'
import { seedIslandHerds } from './islandHerds.js'
import { rankHarvest } from './islandDiet.js'
import { guestMeals, checkCare } from './households.js'
import { leanStudy, scarcity, localChoices } from './leanSeason.js'
import { winterAccess, winterChoices, nextCut, frost } from './winterAccess.js'
import { routeSurvey } from './cacheTrips.js'
import { cooperationStudy, juvenilePatch, callDrive, driveGoal, findHomes } from './fieldCooperation.js'
import { continueBasket, startForaging } from './gathering.js'
import { teachSeasons } from './seasonalKnowledge.js'
import { applyEpoch } from './epochs.js'
import { startCondition, endurance, hungerDamage } from './stamina.js'
import { seekWater } from './drinking.js'
import { bedSite, bedtime, committed, continueRest, startRest, recordWake, recover, startWake, sleeping } from './nightRest.js'
import { updateOutlook } from './foodOutlook.js'
import { startWolfResilience } from './wolfResilience.js'
import { campSupport } from './campSupport.js'
import { observeCaches, planCacheTrips, cacheStep, lostCacheTrip } from './cacheTrips.js'
import { islandVisitors } from './islandVisitors.js'
import { startMice } from './woodMice.js'
import { familyStarts, seedFamilies } from './founders.js'
import { followCarrier, atTable, householdRules, childrenFirst, nurse, emergencyMeal, trailMeal, packMeal, fosterCarer, fosterMeal, supervise } from './households.js'
import { alliances as newAlliances, huntingGround } from './alliances.js'
import { exchangeState, courier, lostShipment, historyEffect, bringReport } from './exchange.js'
import { society, council, observedPartner } from './crystalCulture.js'
import { shareMeal, foodSecurity, supplyScore, reportPatch, searchRoute, storeSurplus, useReserve } from './provisioning.js'
import { inheritAffinity } from './affinity.js'
import { seedMinerals, proposeStudy, study, teachMineral } from './magic.js'
import { accessStudy, patchChoice } from './access.js'
import {relatives,meet,mature} from './networks.js'
import {budget} from './reserves.js'
import { regionalRules, weatherCaches, preserve, gatherNeed, scout } from './seasons.js'
import { expeditionStats, reportGround, huntingCamps, expeditionStep, fieldOptions } from './huntingCamp.js'
import { seasonalRules, seasonalMoves, seasonalStep } from './seasonalMoves.js'
import { annualStudy, quarryFor, approach, recallKill, reportKill, checkLoad } from './annual.js'
import { fieldData, cropYear } from './calibration.js'
import { hypot } from './island.js'
import { denisovanShare } from './ancestry.js'
import { activePace, travelPace } from './walking.js'
import { advanceSites, fieldStep, spoilFieldLoads } from './fieldCamp.js'
import { muster, closeParty } from './handSpear.js'
import { sceneMetre } from './sceneScale.js'
import { layoutFor } from './earth.js'
import { defaults, nearest } from './placement.js'
import {
  activate,
  clamp,
  dist,
  camps,
  rand,
  water,
  spot,
  move,
  clearPath,
  passable,
  returnSteps,
} from './island.js'
import {
  changeHome,
  initialSites,
  origins,
  settlement,
  clearings,
  observe,
  settlements,
  join,
} from './settlements.js'
import { encounter, feelings, depart, travel, relations } from './encounters.js'
import { zoneFor, validateSetup, abundance } from './scenarios.js'
import { fieldTrial, fieldCost, feed, decay } from './field.js'
import { mortality, recoveryDays, gestationDays, conceptionChance } from './demography.js'
import { extraPlants } from './craft.js'
import { refit, performanceOf, workshop, teach, propose, practice, use, tryIdea, protectFood } from './innovation.js'
import { heredity, develop, mutationRate } from './traits.js'
import { beginAgents, finishAgents, setupAgents } from './entities.js'
import { mood, remember, decide, speak } from './mind.js'

import { dailyChance, DAY, YEAR, yearHours, season, beasts } from './species.js'
import { startNutrition, spend, prefer, learnDiet, eat, plantKcal, spoil, storeFood, abandonFood } from './nutrition.js'
import { startRanges } from './territory.js'
import { dynamicModes, dynamics } from './dynamics.js'
import { herdModes, herdStudy } from './herds.js'
import { startFoodWeb, yieldOf } from './foodWeb.js'
import { startPacks } from './wolves.js'
import { hydrate, wildlifeStep } from './resources.js'
import { collect, unload, fish, hunt, tendFire, injure } from './harvest.js'
import { careLoad, experience, huntWeight, thrust } from './subsistence.js'
export { DAY, YEAR, season, beasts }
export const age = (w, p) => Math.floor(((p.died ?? w.time) - p.born) / yearHours(w))
export const seasons = ['Spring', 'Summer', 'Autumn', 'Winter']
export const actions = {
  strike: 'Close for a hunt',
  track: 'Follow at a distance',
  retreat: 'Break contact',
  settle: 'Resettling',
  attack: 'Fighting',
  request: 'Requesting food',
  raid: 'Raiding a known camp',
  withdraw: 'Withdrawing',
  return: 'Returning from a journey',
  wood: 'Gathering firewood',
  butcher: 'Butchering game',
  infant: 'With a caregiver',
  eat: 'Eating by the fire',
  drink: 'Drinking',
  sleep: 'Resting',
  hunt: 'Spear hunting',
  fish: 'Spearfishing',
  forage: 'Gathering plants',
  home: 'Carrying supplies',
  fire: 'Tending the fire',
  study: 'Testing a crystal',
  kindle: 'Carrying a spark',
  fetch: 'Fetching water',
  explore: 'Exploring the island',
  invent: 'Trying a new technique',
  care: 'Helping someone',
  play: 'Exploring camp',
  flee: 'Fleeing a predator',
  dead: 'Deceased',
}
export const plants =
  'Raspberry Blackberry Strawberry Tubers Pear Hazel Rowan Sloe Acorn Apple Roots Bilberry Rhizomes Seeds Walnut'.split(
    ' ',
  )
const names =
  'Ai Er Il Sa Ta Ma Ka Tu No Va Iv Ra Yar Lo Ar Na Mei Ru Sha Ki Ig Ei Lu Da So Mi Ta Oi Un Ba'.split(
    ' ',
  )
const endings = [
  'ran am ron ai an kas nar gir al den rek to mar nan ur'.split(' '),
  'ra na la ya ma li va sa ta ni ia ne ka sha e'.split(' '),
]
function log(w, p, text, type = 'life') {
  const event = { at: w.time, id: p?.id, tribe: p?.tribe, text, type }
  w.events.unshift(event)
  if (!w.milestones.some((e) => e.type === type && e.tribe === event.tribe)) w.milestones.push(event)
  if (w.events.length > 160) w.events.pop()
}
function birth(w, tribe, mother, father, years = 0, newcomerSex) {
  const id = w.people.length,
    sex = mother ? Math.floor(rand(w) * 2) : (newcomerSex ?? w.census?.[id]?.sex ?? id % 2)
  const name =
    'Aran Losa Tar Veya Lunan Mali Shamar Erma Arto Oya Irek Dala Kaden Kina Ilan Nara Ungir Rae Sonar Tara Igas Saka Mein Bane Yari Mira Noron Eini Tam Ruta'.split(
      ' ',
    )[id] ||
    names[(id * 13 + Math.floor(id / 30)) % names.length] +
      endings[sex][(id * 7 + Math.floor(id / 30) * 3) % 15]
  const traits = heredity(w, mother, father)
  const pos = mother ? { x: mother.x, z: mother.z } : spot(w, w.tribes[tribe], 8, 1)
  const adult = years >= 14
  const p = {
    x: pos.x,
    z: pos.z,
    id,
    name,
    sex,
    tribe,
    birthCamp: tribe,
    moved: -yearHours(w),
    ancestry: mother ? (mother.ancestry + father.ancestry) / 2 : w.tribes[tribe].ancestry,
    ...denisovanShare(mother, father, w.tribes[tribe]),
    born: w.time - yearHours(w) * years,
    parents: mother ? [mother.id, father.id] : [],
    generation: mother ? Math.max(mother.generation, father.generation) + 1 : 1,
    hp: 100,
    energy: 65 + rand(w) * 35,
    hunger: rand(w) * 48,
    thirst: rand(w) * 43,
    ill: 0,
    ...traits,
    angle: rand(w) * 6.28,
    words: {},
    memory: [],
    bonds: {},
    mood: { valence: 0, focus: 0.5, confidence: 0.7, arousal: 0.5, cognitive_noise: 0.3 },
    skills: {
      spear: adult ? 0.35 + rand(w) * 0.5 : 0,
      fire: adult ? 0.56 : 0,
      gather: adult ? 0.45 : 0.06,
    },
    load: 0,
    action: 'play',
    reason: 'Getting oriented',
    nextChild: 0,
    // Keep hot fields on all agents, even before their first trip.
    anger: 0,
    fear: 0,
    arrived: null,
    bed: null,
    cargo: null,
    dest: null,
    died: null,
    due: null,
    fatal: null,
    flask: 0,
    grudges: null,
    hunting: null,
    knownCamp: null,
    lastIll: 0,
    lastX: null,
    lastZ: null,
    mate: null,
    patch: null,
    path: null,
    peace: 0,
    raidTarget: null,
    raiding: false,
    rations: 0,
    retreat: 0,
    returning: false,
    sawCamp: false,
    settling: false,
    trek: null,
    until: 0,
    untilTrek: 0,
    work: null,
    wound: 0,
  }
  develop(w, p)
  if (w.resilience?.physiology) startCondition(w,p,true)
  if (w.deepRest) startWake(p)
  if (w.magic) inheritAffinity(w, p)
  w.people.push(p)
  if (mother) {
    if (w.households) mother.lactatingUntil=w.time+3*yearHours(w)
    if (mother.stay){
      p.stay = { ...mother.stay }
      if(p.stay.seasonal)delete p.stay.arrived
    }
    if (mother.passage && w.logisticsStudy?.birthsInTransit) attachNewborn(w,mother,p)
    if (w.specialize || w.households?.protected) mother.youngest = p.id
    mother.nextChild = w.time + (w.familyCalendar ? recoveryDays * DAY : 2 * yearHours(w))
    for (const a of [mother, father]) {
      a.bonds[p.id] = 80
      p.bonds[a.id] = 85
      remember(w, a, 'New child · ' + name, 0.8)
    }
    log(w, p, mother.name + ' and ' + father.name + ' · welcomed ' + name, 'birth')
    if(w.links&&mother.birthCamp!==father.birthCamp)w.links.crossBirths++
    if(w.bands && mother.birthCamp!==father.birthCamp){
      w.bands.stats.crossBirths++
      w.tribes[tribe].crossBirths=(w.tribes[tribe].crossBirths??0)+1
    }
    w.counts.births++
    w.tribes[tribe].lastBirth = w.time
  }
  return p
}
export function create(
  seed = 731,
  size = 12,
  {
    // Published research controls retain the original geography unless requested.
    avoidCamps = false,
    wildlifeResponse = false,
    riverside = false,
    timedFishing = false,
    shoreFishing = false,
    riverRecovery = false,
    riverAccess = false,
    handSpears = false,
    agency = false,
    metricWalking = false,
    metricWildlife = false,
    fieldcraft = false,
    persistence = false,
    frontier = false,
    foraging = false,
    nightRest = false,
    deepRest = false,
    riverCare = false,
    magic = false,
    cooperation = false,
    exchange = false,
    alliances = false,
    reciprocity,
    crystalCulture = false,
    innovation = false,
    openCulture = false,
    adaptiveCulture = false,
    community = false,
    socialBands = false,
    range = false,
    packs = false,
    cycle = false,
    adaptation = false,
    connections = false,
    yearDays = cycle ? 365 : 48,
    calibration = cycle ? 'combined' : false,
    nutrition = !!calibration,
    foodWeb = nutrition ? 'seasonal' : false,
    demography = false,
    census = null,
    shoreRate = 0,
    households = false,
    dailyWindow = false,
    fastDigging = false,
    sharedFeeding = false,
    plantYield = 1,
    fertility = demography ? 0.024 : 0.009,
    trace = false,
    swap = false,
    equalCosts = false,
    specialize = false,
    founders = 'base',
    network = founders === 'base',
    extended = network,
    mutation = mutationRate,
    setup = null,
    field = false,
    climate = field,
    living = false,
    audit = false,
  } = {},
) {
  if (familyStarts.includes(households) && (census || !network || founders !== 'base' || !extended))
    throw Error('Family starts require network founders with inherited traits')
  if (households && (!cooperation || !nutrition || sharedFeeding))
    throw Error('Households require shared calories without the old feeding trial')
  if (typeof sharedFeeding !== 'boolean' || (sharedFeeding && !nutrition))
    throw Error('Shared feeding requires nutrition')
  if (typeof dailyWindow !== 'boolean' || typeof fastDigging !== 'boolean' ||
      (fastDigging && !innovation) || !Number.isFinite(plantYield) || plantYield <= 0 ||
      (plantYield !== 1 && !nutrition)) throw Error('Invalid persistence study rules')
  if (typeof magic !== 'boolean') throw Error('Invalid magic setting')
  if (founders !== 'base' && (size !== 15 || !['adults', 'families'].includes(founders)))
    throw Error('Founder comparisons use two groups of 15')
  if (!(Number.isFinite(mutation) && mutation >= 0 && mutation <= 1))
    throw Error('Invalid inheritance rate')
  if (!Number.isFinite(fertility) || fertility < 0 || fertility > 1)
    throw Error('Invalid conception rate')
  if (setup) {
    if (!network || founders !== 'base') throw Error('Custom worlds require network founders')
    setup = validateSetup(setup, !!census)
  }
  if (
    census &&
    (!setup ||
      !Array.isArray(census) ||
      census.length !== setup.bands.reduce((n, c) => n + c.size, 0) ||
      Array.from(census).some(
        (p) => ![0, 1].includes(p?.sex) || !Number.isInteger(p.years) || p.years < 0 || p.years > 100,
      ))
  )
    throw Error('Invalid founder census')
  if (shoreRate !== 0 && (!census || ![1, 2, 4, 8].includes(shoreRate)))
    throw Error('Invalid shore scenario')
  if(range && (!['B','R','C','D','E','F','Q','S','H','T','W','L','P','J','K','V','X','Y','Z','AA','AB','AC','AD'].includes(range) || (foraging!=='resilient' && !(handSpears && range==='AD' && foraging==='resilientCold')) ||
    (range==='C' ? setup?.geo!=='earth'||setup.region?.km!==70 :
      setup?.geo!=='rivers' && !(range==='AD' && handSpears && (['ridge','inlets'].includes(setup?.geo) ||
        (setup?.geo==='earth' && setup.region?.km===70))))))
    throw Error('Invalid foraging range experiment')
  const layout = layoutFor(setup)
  activate(layout)
  const placements = setup?.sites ?? (riverside && network
    ? defaults(setup ?? {bands:origins}) : null)
  const sites = placements
    ? placements.map((p) => ({ ...p, spring: nearest(layout, p) }))
    : network
      ? initialSites.slice(0, setup?.bands.length ?? 6)
      : camps
  if (![48,365].includes(yearDays) || (cycle && yearDays!==365)) throw Error('Unsupported calendar')
  if (cycle && (!['calendar','winter','hunt','haul','packs','full'].includes(cycle) || calibration !== 'combined'))
    throw Error('Invalid annual scenario')
  if (adaptation && (cycle!=='full'||!network)) throw Error('Regional scenarios require full calendar camps')
  if (connections && (!adaptation || !['linked','packs','visits','forest','browse','valley','growth','provision','range','paths','spatial','woodland','basin','winterPaths',...herdModes,...dynamicModes].includes(connections))) throw Error('Invalid connections scenario')
  if (alliances && !(exchange && cooperation && nutrition && network)) throw Error('Alliances require food exchange')
  const w = {
    ...(avoidCamps ? { avoidCamps: true } : {}),
    ...(riverside ? {riverside:true} : {}),
    ...(handSpears ? {handSpears:true,fieldSites:[],mammoths:foraging==="resilientCold" || setup?.zone==="subarctic"} : {}),
    ...(timedFishing ? {timedFishing:true} : {}),
    ...(wildlifeResponse ? { wildlifeResponse: true } : {}),
    ...(alliances ? { alliances: newAlliances() } : {}),
    ...(exchange && cooperation && nutrition && network ? { exchange: exchangeState(seed, reciprocity) } : {}),
    ...(cooperation && nutrition ? { provisioning: {
      stored: 0, used: 0, storageCost: 0,
      shared: 0, recipients: 0, children: 0, reunions: 0, trips: 0, settled: 0,
      ...(!adaptation ? {
        seed: seed ^ 0x116c0ae, restraint: true, defused: 0, disputes: 0,
        storage: true, caches: [], rot: 0, processed: 0, saved: 0, retrieved: 0,
      } : {}),
    } } : {}),
    ...(dynamicModes.includes(connections) ? {dynamics:dynamics(seed),wolfDiet:[Array(10).fill(0),Array(10).fill(0)]} : {}),
    ...([...herdModes,...dynamicModes].includes(connections) ? {herds:herdStudy(seed)} : {}),
    ...(['range','paths','spatial','woodland','basin','winterPaths',...herdModes,...dynamicModes].includes(connections) ? {access:accessStudy(connections)} : {}),
    ...(connections ? {links:{mode:connections,visits:connections!=='packs',wolves:connections==='visits'?null:budget(),trips:0,settled:0,crossBirths:0}} : {}),
    ...(adaptation ? {region:regionalRules(adaptation,layout,seed,range)} : {}),
    ...(yearDays===365 ? {yearDays} : {}),
    ...(cycle ? {cycle, fieldwork:annualStudy(cycle)} : {}),
    seed,
    ...(census ? { census: census.map(({ sex, years }) => ({ sex, years })) } : {}),
    setup,
    field: field ? fieldTrial() : null,
    climate: climate ? { seed: seed ^ 0x26bd4709 } : null,
    audit,
    genetics: extended
      ? { seed: seed ^ 0x4ab127d, rate: mutation, ...(trace ? { trace: true } : {}) }
      : null,
    founders,
    network,
    movements: [],
    initialSize: size,
    origin: seed,
    ...(dailyWindow || community ? { dailyWindow: true } : {}),
    ...(community ? {community:communityState()} : {}),
    fertility,
    ...(demography ? { demography: { seed: seed ^ 0x61547c13 } } : {}),
    ...(innovation ? { innovation: openCulture ? {...workshop(seed), designs:{}} : workshop(seed) } : {}),
    ...(adaptiveCulture && openCulture ? {adaptiveCulture:culturalState()} : {}),
    ...(openCulture ? {openCulture:{seed:seed ^ 0x479fd1, utterances:0, understood:0,
      adoptions:0, coinages:0, compounds:0}} : {}),
    ...(specialize ? { specialize: true } : {}),
    swap,
    equalCosts,
    harvest: 1,
    time: 8,
    people: [],
    events: [],
    milestones: [],
    tribes: sites.map((c, i) => {
      const kind = setup?.bands[i].kind ?? (network ? origins[i] : i)
      const ancestry = kind === 2 ? 0 : kind ^ Number(swap)
      const n = setup?.bands[i].size ?? size
      const place = network
        ? settlement(i, c, null, ancestry, 8)
        : { ...c, id: i, name: camps[ancestry].name, ancestry }
      if (kind === 2) place.denisovan = 1
      if (setup?.bands[i].name) place.name = setup.bands[i].name
      return { ...place, size: n, food: n * 2, water: Math.floor(n * 2.7), fire: 15 }
    }),
    firstSound: Array(sites.length).fill(false),
    contact: false,
    weather: 0,
    animals: [],
    groves: [],
    series: [],
    counts: { births: 0, deaths: 0, hunts: 0, illness: 0 },
  }
  if (alliances) w.exchange.informed = true
  if (connections==='forest' || connections==='woodland' || connections==='valley' || connections==='growth' || connections==='provision') {
    // Sensitivity study doubling the high-productivity ungulate habitat.
    w.region.herds=w.region.herds.map(n=>2*n)
    w.region.woodland=2
  }
  if (connections==='browse' || connections==='woodland' || connections==='valley' || connections==='growth' || connections==='provision')w.region.browseTrips=0
  if (connections === 'basin') {
    // Sensitivity study. Same forest prey density per effective km² as
    // woodland, with the observed area per wolf from Białowieża.
    const km2 = (580 * 8) / 16.5
    w.region.woodland = km2 / (0.1 * w.region.area)
    w.region.herds = [4.5, (4.5 * 37.8) / 35.4].map(n=>Math.round(km2*n))
    w.region.browseTrips = 0
  }
  const valleyStudy=range==='AC'||range==='AD'
  const familyTravel=range==='AB'||valleyStudy
  if(range)w.range={mode:range,adaptive:range!=='R',stats:{foodReports:0,informedTrips:0,rootDeferrals:0,autumnEffort:0}}
  if(range==='L'||range==='P'||range==='J'||range==='K'||range==='V'||range==='X'||range==='Y'||range==='Z'||range==='AA'||familyTravel)w.lean=leanStudy()
  if(range==='W' || w.lean)w.winter=winterAccess()
  if(range==='T' || w.winter)w.subsistence=cooperationStudy()
  if(range==='D' || range==='F' || w.subsistence){
    w.range.logistics=true
    Object.assign(w.range.stats,{packedKcal:0,cacheDepartures:0,cacheDelivered:0,cacheLong:0})
  }
  if(range==='E' || range==='F'){
    w.range.finishUnit=true
    w.range.stats.hungryUnits=0
  }
  if(range==='H' || w.winter){
    w.range.needFirst=true
    Object.assign(w.range.stats,{shortMeals:0,urgentKcal:0})
  }
  if(range==='Q' || range==='S' || range==='H' || w.subsistence){
    w.range.portions=true
    Object.assign(w.range.stats,{digQuarters:0,dugKcal:0,fieldKcal:0})
  }
  const founderSkills = { seed: seed ^ 0x632db0 }
  // Match age-draw counts and the island across founder comparisons.
  for (let t = 0; t < w.tribes.length; t++) {
    const count = w.tribes[t].size
    for (let n = 0; n < count; n++) {
      const baselineAge =
        w.census?.[w.people.length]?.years ??
        (n < Math.floor(count / 5) ? 5 + n : 16 + Math.floor(rand(w) * 26))
      const years =
        founders === 'base'
          ? baselineAge
          : founders === 'adults'
            ? 18 + n
            : [6, 4, 8, 7, 5, 30, 31, 34, 32, 28, 29, 30, 31, 27, 28][n]
      const founder = birth(w, t, null, null, baselineAge)
      if (founders !== 'base') {
        founder.born = w.time - years * yearHours(w)
        if (years < 14) founder.skills = { spear: 0, fire: 0, gather: 0.06 }
        else if (baselineAge < 14)
          founder.skills = { spear: 0.35 + 0.5 * rand(founderSkills), fire: 0.56, gather: 0.45 }
      }
      if (specialize) experience(founder)
    }
    if (founders === 'families')
      for (let n = 0; n < 5; n++) {
        const child = w.people[t * size + n],
          first = t * size + 5 + 2 * n
        child.parents = w.people[first].sex ? [first, first + 1] : [first + 1, first]
        child.generation = 2
        for (const parent of child.parents) {
          child.bonds[parent] = 85
          w.people[parent].bonds[child.id] = 80
        }
      }
  }
  if (familyStarts.includes(households)) {
    seedFamilies(w, households)
    w.households = householdRules(households, seed)
  }
  for (let i = 0; i < Math.round(1020 * abundance(w)); i++)
    w.groves.push({ ...spot(w), kind: i % 15, amount: 3 + rand(w) * 6 })
  if (!network) for (const c of w.tribes) c.spring = near(c, water, 60)
  if (calibration) {
    if (!nutrition || field) throw Error('Field data requires the calorie scenario')
    w.calibration = fieldData(seed, calibration, setup?.zone)
    if(w.region)w.calibration.habitat*=w.region.strip
    if (w.calibration.forest) cropYear(w)
  }
  hydrate(w)
  // Research only. A bank is a departure point for a coastal trip.
  if (shoreRate)
    w.coast = {
      rate: shoreRate,
      attempts: 0,
      catches: 0,
      sites: w.tribes.map((c, i) => ({
        x: c.spring.x,
        z: c.spring.z,
        uid: 'coast-' + i,
        marine: true,
        capacity: 3 * shoreRate,
        available: shoreRate,
      })),
    }
  if (foodWeb && !['seasonal', 'resident'].includes(foodWeb)) throw Error('Invalid food web mode')
  if (nutrition && !foodWeb) throw Error('Nutrition requires a food web')
  if (packs || foodWeb) startPacks(w)
  if (foodWeb) startFoodWeb(w, foodWeb)
  if (nutrition) {
    startNutrition(w)
    startRanges(w)
    if(w.dynamics)w.fieldwork.nextPack=Math.max(2,...Object.keys(w.ranges.packs).map(id=>Number(id)+1))
  }
  if (network)
    w.sites = clearings(w.springs, placements
      ? sites.map((s,i)=>({...s,spring:w.tribes[i].spring})) : undefined, riverside).map((s, index) => ({
      ...s,
      index,
    }))
  relations(w)
  for (const c of w.tribes)
    log(w, { tribe: w.tribes.indexOf(c) }, c.name + ' · at the hearth · ' + c.size + ' people', 'camp')
  w.predators = w.animals.filter((a) => a.kind === 7 || a.kind === 8)
  for (const p of w.people) act(w, p, w.people)
  w.predators = null
  // Finish the common starting hour before introducing any experimental rules.
  if (magic) {
    seedMinerals(w, mutation)
    if (crystalCulture) w.magic.society = society()
  }
  if (households && !w.households) w.households = householdRules(households, seed)
  if (sharedFeeding) w.sharedFeeding = true
  if (fastDigging) w.fastDigging = true
  if (plantYield !== 1) for (const c of w.tribes) c.diet.plantYield = plantYield
  // Enable the short-year trials only after the common opening decisions.
  // Existing snapshots and archived experiments retain their original rules.
  if (persistence) {
    if (yearDays!==365 || connections!=='wildlands' || adaptation!=='regional' ||
        !['wolves','mobility','combined'].includes(persistence))
      throw Error('Persistence trials require regional wildlands and a 365-day year')
    w.persistence = {mode:persistence,wolves:persistence!=='mobility',mobility:persistence!=='wolves'}
    if (w.persistence.mobility) w.seasonalMoves=seasonalRules()
  }
  if (frontier) {
    if (persistence!=='combined' || households!=='generations' || !['closed','open','noMice'].includes(frontier))
      throw Error('Island trials require combined annual persistence and three generations')
    w.frontier = {
      mode:frontier, herds:true, diet:true, partners:true, open:frontier==='open',
      mice:frontier==='noMice' ? null : startMice(w), seed:w.origin^0x26bf541,
      hareAttempts:0, hareCatches:0, sharedKcal:0, dressingHours:0,
      youngHuman:0, youngWolf:0, youngHumanKg:0, youngWolfKg:0,
    }
    seedIslandHerds(w)
  }
  if (fieldcraft) {
    if (yearDays !== 48 || !network) throw Error('Fieldcraft requires short-year camps')
    const keys = ['hunting', 'reports', 'camps', 'seasonal']
    if (fieldcraft !== true && (typeof fieldcraft !== 'object' ||
      Object.keys(fieldcraft).some(k => !keys.includes(k) || typeof fieldcraft[k] !== 'boolean')))
      throw Error('Invalid fieldcraft rules')
    w.fieldcraft = Object.fromEntries(keys.map(k => [k, fieldcraft === true || !!fieldcraft[k]]))
    w.fieldwork = annualStudy('calendar')
    w.fieldwork.hunting = w.fieldcraft.hunting
    w.fieldwork.reports = w.fieldcraft.reports
    if (w.fieldcraft.camps) w.expeditions = expeditionStats()
    if (w.fieldcraft.seasonal) w.seasonalMoves = seasonalRules()
    w.fieldwork.waiting = 0
    w.fieldwork.deliveredPortions = 0
  }
  record(w)
  if (foraging) startForaging(w, foraging)
  if(nightRest) w.nightRest=true
  if(riverCare)w.riverCare=true
  if (foraging==='resilient'||foraging==='resilientCold') {
    w.resilience={physiology:true,planning:true,migration:true,retrieval:true,support:true,wolves:true,stats:{}}
    for (const p of w.people) startCondition(w,p)
    startWolfResilience(w)
    updateOutlook(w)
  }
  if (deepRest) {
    w.nightRest=w.deepRest=true
    w.recoveryStats={due:0,finished:0,interrupted:0}
    for (const p of w.people)startWake(p)
  }
  if (living) w.living=livingState(seed)
  if (socialBands && community && network) {
    w.bands=bandState()
    if(socialBands==='reports')w.bands.reports=true
    for(const c of w.tribes)selectGuide(w,c,w.people.filter(p=>p.tribe===c.id),log)
  }
  if(range==='P'||range==='J'||range==='K'||range==='V'||range==='X'||range==='Y'||range==='Z'||range==='AA'||familyTravel)w.steward=stewardship()
  if(range==='J'||range==='K'||range==='V'||range==='X'||range==='Y'||range==='Z'||range==='AA'||familyTravel)w.riverFood=riverStudy()
  if(range==='V'||range==='X'||range==='Y'||range==='Z'||range==='AA'||familyTravel)w.shortfall={rutSearches:0,boarTargets:0,boarKills:0}
  if(range==='X'||range==='Y'||range==='Z'||range==='AA'||familyTravel)w.foodAccess={trailTurns:0,packSignals:0,heldTargets:0,
    runFish:0,fishGrams:0,driveGrams:0,checks:0,earlyTrips:0,nursingMatches:0,
    milkVisits:0,dugHours:0,digExpense:0,rootPrep:0,largeStrikes:0,largeKills:0,largeKg:0}
  if(range==='Y'||range==='Z'||range==='AA'||familyTravel)w.returns={springBirths:0,scouts:0,reroutes:0,digTicks:0,adultTicks:0,
    missedMilk:0,careChanges:0,careFeeds:0,recalls:0,proteinHunts:0,repeatCasts:0,returnGrams:0}
  if(range==='Z'||range==='AA'||familyTravel){
    if(range==='AA'||familyTravel){
      if(familyTravel){
        w.reunion={waiting:[],after:false,milk:0,searches:0}
        w.passages=[]
        w.crossing=passageStats()
        if(valleyStudy){
          if(range==='AD')w.resilience.searchMemory=true
          w.milkStress={hours:0}
          w.recovery={matches:0,escortHours:0,backupMilk:0,seasonRoutes:0,recalls:0,
            rangeShifts:0,coverMeals:0,coverSkips:0,avoidSites:0,packedBrush:0,
            brushUsed:0,brushReturned:0,brushLost:0,noBrush:0,repairs:0,
            sharedChecks:0,youngerChecks:0,olderLessons:0,brushCost:0}
        }
      }
      w.competition=competitionStudy()
      w.reliefFirst={retries:0,retryMilk:0,multiHours:0}
    }
    w.overlapTest={included:0}
    w.nursingQueue=[]
    w.lactation={extra:0}
    w.balance={winterCoverage:1,leanKg:0,pupKg:0,adultKg:0,grayling:0,graylingRun:0,sweeps:0}
    // One adult habitat per reach. Keep the founding saturation and age mix.
    // 1 ha per strip of length 6, 40 kg/ha of adult fish at capacity.
    for(const [i,r] of w.fish.entries()){
      r.grayling=i%3===2
      r.ha=w.region.strip/6
      const capacity=Math.round(40*r.ha/(r.grayling?.350:.1875))
      const scale=capacity/r.capacity
      r.amount=Math.round(r.amount*scale)
      r.young=r.young.map(n=>Math.round(n*scale))
      r.capacity=capacity
    }
  }
  if(range==='K'||w.shortfall){
    w.winterDiet=true
    for(const c of w.tribes){
      c.diet.mix=newDietMemory()
      if(w.shortfall){
        c.diet.mix.detailed=true
        c.diet.workCost=[0,0,0]
      }
    }
  }
  // Keep the seeded opening tableau common to the two travel rules.
  // From the first playable second, plan and walk in map-calibrated units.
  if (metricWildlife) w.metricWildlife = true
  if (metricWalking) {
    w.metricWalking = true
    for (const p of w.people) if (p.bed) p.bed = bedSite(w,w.tribes[p.tribe])
  }
  if(shoreFishing && timedFishing && metricWalking && riverside)w.shoreFishing=true
  if(agency)setupAgents(w)
  if(w.shoreFishing && riverRecovery && w.yearDays===365)w.riverRecovery=true
  if(w.riverRecovery && w.region && riverAccess)w.riverAccess=startRiverAccess()
  return w
}
const fields = new WeakMap()
function patches(w, p) {
  let cells = fields.get(w)
  if (!cells || cells.revision !== w.patchRevision) {
    cells = new Map()
    cells.revision = w.patchRevision
    fields.set(w, cells)
  }
  const x = Math.floor(p.x / 14),
    z = Math.floor(p.z / 14),
    id = x + z * 100
  if (!cells.has(id))
    cells.set(
      id,
      w.groves.filter(
        (g) => g.x >= (x - 1) * 14 && g.x <= (x + 2) * 14 && g.z >= (z - 1) * 14 && g.z <= (z + 2) * 14,
      ),
    )
  return cells.get(id)
}
// Cache static resources by tile. Candidate order is the world order, so
// proximity ties and random draws are independent of cache hits.
const neighborhoods = new WeakMap()
function local(p, items, radius) {
  if (items.length < 24) return items
  let cells = neighborhoods.get(items)
  if (!cells) {
    cells = new Map()
    neighborhoods.set(items, cells)
  }
  const x = Math.floor(p.x / radius),
    z = Math.floor(p.z / radius),
    id = x + 100 * z
  if (!cells.has(id))
    cells.set(
      id,
      items.filter(
        (a) =>
          a.x >= (x - 1) * radius &&
          a.x <= (x + 2) * radius &&
          a.z >= (z - 1) * radius &&
          a.z <= (z + 2) * radius,
      ),
    )
  return cells.get(id)
}
function near(p, items, r, valid) {
  let result,
    d = r * r
  for (const a of items) {
    const dx = a.x - p.x
    if (dx >= r || dx <= -r) continue
    const k = dx * dx + (a.z - p.z) ** 2
    if (k < d && a !== p && (!valid || valid(a))) {
      result = a
      d = k
    }
  }
  return result
}
function social(w, p, alive) {
  const other =
    near(p, alive, 3.8, (v) => !v.died && v.hp > 0 && v.tribe !== p.tribe && !(v.peace > w.time) && !committed(w,v)) ||
    near(
      p,
      alive,
      3.8,
      (v) => !v.died && v.hp > 0 && !committed(w,v) && rand(w) < (p.body ? 0.5 + 0.25 * p.genes.social : 0.63),
    )
  if (!other) return
  if (encounter(w, p, other, log)) return true
  p.bonds[other.id] = Math.min(100, (p.bonds[other.id] || 0) + 1)
  if(w.community && (w.links?.visits || w.provisioning || w.bands) && age(w,p)>=16 && age(w,other)>=16)
    routeExchange(w,p,other)
  if (w.links?.visits || w.provisioning || w.bands) meet(w, p, other)
  if (p.tribe !== other.tribe && join(w, p, other, log)) return true
  if (other.ill && !p.ill && rand(w) < 0.024 * (1 - p.genes.immune)) sicken(w, p)
  if (rand(w) < p.genes.learn * 0.55) {
    const k =
      other.action === 'hunt' || other.action === 'fish'
        ? 'spear'
        : other.action === 'fire'
          ? 'fire'
          : other.action === 'forage'
            ? 'gather'
            : null
    if (k && p.skills[k] < other.skills[k]) p.skills[k] = Math.min(other.skills[k], p.skills[k] + 0.055)
    // Children can also learn tool use at the hearth between expeditions.
    if (!k && age(w, p) < 16 && age(w, other) >= 16 && dist(p, w.tribes[p.tribe]) < 6) {
      const skill = w.time % 2 ? 'spear' : 'fire'
      if (other.skills[skill] > p.skills[skill])
        p.skills[skill] = Math.min(other.skills[skill], p.skills[skill] + 0.012)
    }
    if (w.innovation && !w.openCulture) teach(w, p, other, log)
    if (w.magic) teachMineral(w, p, other, log)
  }
  if (w.openCulture) {
    if (w.innovation && p.action !== 'sleep' && other.action !== 'sleep') teach(w,p,other,log)
    speak(w,p,other,null,log)
    return
  }
  const subject =
    p.load < 0
      ? 'water'
      : (p.load && (p.cargo === 'meat' || p.cargo === 'fish')) ||
          p.action === 'hunt' ||
          p.action === 'fish'
        ? 'prey'
        : p.ill
          ? 'pain'
          : p.action === 'fetch' || p.action === 'drink'
            ? 'water'
            : p.action === 'fire'
              ? 'fire'
              : p.hunger > 48
                ? 'food'
                : 'greeting'
  speak(w, p, other, subject, log)
}
function sicken(w, p) {
  p.ill = 36 + Math.floor(70 * rand(w))
  w.counts.illness++
  remember(w, p, 'Fever set in', -0.65)
  if (w.time - p.lastIll > yearHours(w) || !p.lastIll) log(w, p, p.name + ' · fever', 'sick')
  p.lastIll = w.time
}
// Pair supply is a demographic diagnostic. Do not treat it as a pregnancy forecast.
function compatible(w, p, q) {
  return (
    !q.sex &&
    !q.died &&
    age(w, q) >= 18 &&
    age(w, q) < 54 &&
    q.hp > 60 &&
    (!(w.links?.visits || w.provisioning || w.bands) || !relatives(w.people,p,q)) &&
    !q.parents.includes(p.id) &&
    !p.parents.includes(q.id) &&
    !q.parents.some((id) => p.parents.includes(id))
  )
}
export function familyStats(w, tribe) {
  const living = w.people.filter((p) => p.tribe === tribe && !p.died)
  const mothers = living.filter((p) => p.sex && age(w, p) >= 18 && age(w, p) <= 39)
  const pairs = mothers.reduce((sum, p) => sum + living.filter((q) => compatible(w, p, q)).length, 0)
  return { pairs, years: (w.time - (w.tribes[tribe].lastBirth ?? w.tribes[tribe].founded ?? 8)) / yearHours(w) }
}
function family(w, p, alive) {
  if (p.due && w.time >= p.due) {
    birth(w, p.tribe, p, w.people[p.mate])
    p.due = null
  }
  if (w.onFamilyDay && w.time % DAY === 0 && p.sex && age(w,p)>=18 && age(w,p)<40)
    w.onFamilyDay(p,w.tribes[p.tribe])
  if (
    !p.sex ||
    p.due ||
    age(w, p) < 18 ||
    (w.familyCalendar ? age(w,p)>=45 : age(w, p) > 39) ||
    p.nextChild > w.time ||
    p.hp < 75 ||
    p.hunger > 55
  )
    return
  const c = w.tribes[p.tribe]
  // Research variant. A single successful daily draw can be used at
  // a later encounter that day. No additional hourly draws or remote mates.
  const retry = w.dailyWindow && w.time % DAY !== 0
  const days = w.provisioning ? foodSecurity(w, c) : 0
  const readiness = w.provisioning ? clamp(days / 1.6) : clamp(c.food / (c.size * 1.6))
  if (
    (w.provisioning ? days < 0.75 : c.food < 10) ||
    (!retry && (w.familyCalendar
      ? rand(w)>=conceptionChance(age(w,p),p.hunger,p.hp,days)
      : rand(w)>dailyChance(w,(w.fertility??0.009)*readiness*clamp(2.4-c.size/40))))
  )
    return
  if (!retry) w.onFamilyWindow?.(p)
  if (w.dailyWindow && !retry) p.windowUntil = w.time + DAY
  const eligible = v => compatible(w, p, v) && (p.bonds[v.id] || 0) > 5
  const closest = near(p, alive, 6, eligible)
  const q = closest && w.magic?.society
    ? observedPartner(w, p, alive.filter(eligible), closest)
    : closest
  if (q) {
    if(w.community){
      w.community.stats.conceptions++
      if(retry)w.community.stats.laterConceptions++
      if(q.tribe!==p.tribe)w.community.stats.otherCamp++
    }
    if (w.dailyWindow) p.windowUntil = 0
    p.due = w.time + (w.familyCalendar ? gestationDays*DAY : Math.round(0.75 * yearHours(w)))
    p.mate = q.id
    remember(w, p, 'Expecting a child with · ' + q.name, 0.5)
  }
}
// Rank visible patches by the food a person can bring home per hour.
export function foragingChoice(p, c, patches, visibility) {
  const pace = p.body?.pace ?? 2.55 + p.genes.strength * 0.65
  const load = 3 + Math.floor(3 * p.skills.gather) + extraPlants(p)
  let best = null,
    rate = 0
  for (const g of patches) {
    if (!g.available || Math.abs(g.x - p.x) >= visibility || Math.abs(g.z - p.z) >= visibility) continue
    const out = dist(p, g)
    if (out >= visibility || !clearPath(p, g)) continue
    const hours = 2 + out / pace + returnSteps(g, c) / (pace * (p.body?.loaded ?? 0.86))
    const value = Math.min(g.available, load) * (c.diet ? plantKcal(g.kind, c.diet) : 1) / hours
    if (value > rate) {
      best = g
      rate = value
    }
  }
  return best
}
// Scouts leave at least a day for the camp. A hungry camp can risk a
// shorter buffer for a raid, but only against a known occupied hearth.
export function canDepart(w, p, c) {
  if (c.food >= c.size + 2) return true
  const neighbor = w.tribes[p.knownCamp]
  const trust = w.exchange ? historyEffect(w, c.id, p.knownCamp) : 0
  return c.food < c.size && c.food >= 2 + c.size / 2 && p.genes.empathy < 0.55 - 0.2 * Math.max(0, trust) &&
    p.sawCamp && neighbor !== c && neighbor?.size > 0
}
function act(w, p, alive) {
  const c = w.tribes[p.tribe],
    years = age(w, p),
    child = years < 12,
    hour = w.time % 24,
    night = hour < 6 || hour >= 21
  const atHome = w.logisticsStudy?.sharing ? atTable(w,p,c) : dist(c, p) < 5
  if (years < 3) {
    const mother = w.people[p.parents[0]]
    const relief=w.returns && w.people[p.relief]
    const carer = relief && !relief.died && dist(relief,p)<=3 ? relief :
      mother && !mother.died ? mother :
      w.households?.foster ? fosterCarer(w,p,alive) : near(p, alive, 15, (a) => age(w, a) > 15 && !a.died)
    if (carer) {
      p.x = passable(carer.x + 0.2, carer.z) ? carer.x + 0.2 : carer.x
      p.z = carer.z
      if(w.households?.family){
        trailMeal(w,p,carer)
        if(p.hunger>35 && !atTable(w,p,c) && carer.tribe===p.tribe)
          carer.bringChild=w.time+12
      }
      if(w.recovery && carer.id===p.backup && mother?.died && years<.5){
        w.recovery.escortHours++
        carer.carriedMass=(carer.carriedMass??0)+p.body.mass
      }
      if(w.logisticsStudy?.carry && w.time-p.born<yearHours(w)/2 && !carer.passage && !p.passage &&
         carer.tribe===p.tribe && !carer.died && carer.hp>0){
        p.carriedBy={id:carer.id,camp:p.tribe,at:w.time,x:carer.x,z:carer.z}
      }
      p.action = 'infant'
      p.reason = 'Caregiver · ' + carer.name
      if (!w.households && p.hunger > 38 && carer.hunger < 70) {
        feed(w, carer, p)
      }
      if (p.thirst > 38 && carer.thirst < 70) {
        carer.thirst += 14
        p.thirst = 0
      }
      p.energy = 80
      return
    }
  }
  if (c.relocation && seasonalStep(w,p,c)) return
  if (c.assembly && rally(w,p,c))return
  if (p.settling) {
    if (!atHome) {
      p.action = 'settle'
      p.reason = 'Moving to ' + c.name
      move(p, c, child ? 1.65 : w.metricWalking ? travelPace(w,p) : 2.5)
      return
    }
    p.settling = false
  }
  if (!child && !atHome && (w.time + p.id) % 3 === 0) {
    observe(w,p,c)
    if(w.region?.mobile && !w.persistence?.mobility)scout(w,p,c)
  }
  if(w.subsistence && !child && (p.sawStore || hour%3===0))routeSurvey(w,p,c)
  if (w.community && atHome && !child) returnStory(w,p,c)
  if (p.provisionNews) bringReport(w, p, c)
  if (!child && !p.errand) travel(w, p, c, atHome, log)
  if (p.visit!=null&&!p.trek)p.visit=null
  if (p.retreat > w.time) {
    p.action = 'withdraw'
    move(p, atHome ? p.bed || c : c, 2.7)
    return
  }
  const danger = near(
    p,
    w.predators,
    p.body?.danger ?? 4,
    (a) => !a.dead && a.adult(w.time) && (a.kind === 7 || (a.kind === 8 && season(w) !== 3)),
  )
  if (danger && clearPath(p, danger)) c.ledger.predatorHours++
  if (
    danger &&
    clearPath(p, danger) &&
    (!atHome || c.fire <= 0) &&
    (danger.pursuit?.id === p.id || (!(danger.flee > w.time) && !atHome))
  ) {
    p.action = 'flee'
    p.reason = danger.profile.name + ' nearby'
    p.mood.arousal = 1
    move(p, atHome ? spot(w, c, 9, 6) : c, 3)
    return
  }
  if(p.lastThrow?.at===w.time)return
  if(p.fieldTrip && !night && fieldStep(w,p,c,alive,log))return
  if(p.retrieve && !p.load && p.thirst<75 && p.energy>=22 && !night){
    p.action='fetch'
    p.reason='Recovering a spear'
    if(move(p,p.retrieve,travelPace(w,p),sceneMetre(w)))delete p.retrieve
    return
  }
  if(p.driveHunt && !night && closeParty(w,p,alive,hunt,log))return
  if(w.metricWildlife && p.tracking?.outcome==='tracking' && p.tracking.at===w.time-1){
    const deer=w.animals.find(a=>a.uid===p.tracking.uid)
    const result=followTrail(w,p,deer)
    if(result){
      if(result==='reach')hunt(w,p,deer,alive,log)
      return
    }
  }
  if (p.expedition && expeditionStep(w,p,c,log)) return
  if(w.households?.family && p.bringChild>w.time && !p.errand){
    if(atHome) p.bringChild=0
    else if(p.energy>=15 && p.thirst<85 && !p.load){
      p.trek=null
      p.raiding=false
      p.returning=true
      p.action='return'
      p.reason='Returning for a child’s meal'
      move(p,c,w.metricWalking ? travelPace(w,p) : p.body?.pace??2.5)
      return
    }
  }
  if (p.errand?.cache) return cacheStep(w,p,c,log)
  if (p.errand) return courier(w, p, c, alive, log)
  if (w.nightRest && bedtime(w,p,c,years)) return
  if (p.stamina<12 && p.thirst<78 && p.hunger<95 && !p.load && years>=3 &&
      !(atHome && c.food>0 && p.hunger>47)) {
    p.action='sleep'
    p.reason=w.nightRest && (!p.bed || dist(p,p.bed)>=0.65) ? 'Resting on the trail' : 'Recovering stamina'
    p.energy=Math.min(100,p.energy+(p.body?.recovery??19))
    return
  }
  if(w.subsistence && p.refuge){
    if(w.time>p.refuge.until || !child){
      delete p.refuge
      p.retryRefuge=w.time+7*DAY
      p.settling=true
    }else if(!night && p.energy>18 && p.thirst<65 && !p.load && dist(p,p.refuge)>2){
      p.action='settle'
      p.reason='Seeking a nearby camp'
      move(p,p.refuge,1.65)
      return
    }
  }
  if(w.returns && p.fishingAgain){
    const r=w.fish.find(t=>t.uid===p.fishingAgain.uid)
    if(r && p.fishingAgain.until>=w.time && !night && p.load && p.cargo==='fish' &&
       dist(p,r)<=(w.riverside ? .06*sceneMetre(w) : .7) && p.thirst<65 && p.energy>=25 && p.stamina>=25 && p.hunger<70 &&
       !(p.wound>w.time) && r.available>.4*r.capacity){
      p.action='fish'
      return fish(w,p,r,log)
    }
    delete p.fishingAgain
  }
  if(w.winter && p.cuttingUid){
    const carcass=nextCut(w,p,night)
    if(carcass){
      p.action='butcher'
      return collect(w,p,carcass,log)
    }
    if(p.cargo==='meat')w.winter.stats.partialLoads++
    p.cuttingUid=null
  }
  if (w.foraging?.trips && p.gatherTrip) {
    const site = continueBasket(w, p, c, patches(w, p))
    if (site) {
      p.action = 'forage'
      p.reason = 'Plant food · ' + plants[site.kind].toLowerCase()
      return collect(w, p, site, log)
    }
    p.gatherTrip = null
  }
  const visibility = night && !(w.magic && p.lit > w.time) ? (p.body?.night ?? 5) : (p.body?.day ?? 10)
  let prey =
    child || p.load || p.energy < 26 || p.stamina < 25 || p.wound > w.time || w.resilience?.noHunting
      ? null
      : w.fieldwork?.hunting ? quarryFor(w,p,alive,local(p,w.animals,14),visibility,patches)
      : near(
          p,
          local(p, w.animals, 14),
          visibility,
          (a) => !a.dead && a.profile.party && a.adult(w.time) && !(a.flee > w.time) && clearPath(p, a),
        )
  if(w.handSpears && (prey?.kind===9 || p.retrieve))prey=null
  if (prey) w.onQuarry?.(p,prey)
  if (w.expeditions && !child && !night) reportGround(w,p,c,prey)
  if (w.community && w.living && years>=18 && !night && !p.load && !p.expedition && !p.raiding &&
      p.visit==null && !p.returning && !p.ill && p.hp>=50 && p.thirst<75 && p.hunger<85 &&
      p.energy>=26 && !(p.stamina<25) && !(p.wound>w.time) && p.skills.spear>.08 && !w.resilience?.noHunting) {
    const tactic=scoutChoice(w,p,c,alive,prey,visibility,log)
    if(tactic===true)return
    if(tactic==='avoid')prey=null
  }
  const localFood = child || p.load ? null : patches(w, p)
  const open = w.provisioning && localFood && !w.access?.people
    ? localFood.filter(g => !(g.claimUntil > w.time) || g.collector === p.id)
    : localFood
  const grove = !open ? null : w.access?.people ? patchChoice(w,p,c,open,visibility,plantKcal) : foragingChoice(p,c,open,visibility)
  if (w.provisioning && !w.access?.people && !child) {
    reportPatch(w, p, c, grove)
    const prior = c.foodReports?.find(a => a.by === p.id && a.until > w.time)
    if (prior && dist(p, prior) < visibility) {
      prior.missed = p.id
      prior.until = w.time
    }
  }
  if (w.access?.people) p.patch=null
  else if (grove)
    p.patch = p.body
      ? { x: grove.x, z: grove.z, until: w.time + Math.round(6 + 42 * p.genes.spatial) }
      : { x: grove.x, z: grove.z }
  else if (p.patch && (w.time > p.patch.until || dist(p, p.patch) < 1)) p.patch = null
  if (!p.dest || dist(p, p.dest) < 1 || p.until < w.time) {
    p.dest = spot(w, c, child ? 6 : 21 + 54 * p.genes.curious, child ? 1 : 7)
    p.until = w.time + 17
  }
  if (
    years >= 16 &&
    !p.expedition && atHome &&
    !p.load &&
    !p.ill &&
    p.energy > 62 &&
    p.hunger < 25 &&
    p.thirst < 25 &&
    (!w.provisioning || canDepart(w, p, c)) &&
    !(w.households?.family && p.lactatingUntil>w.time) &&
    rand(w) < p.genes.curious * 0.018 * (
      w.living && p.hearthPlan?.camp===p.tribe && p.hearthPlan.until>w.time
        ? (p.hearthPlan.goal==='discover' ? 1.25 : .85) : 1)
  ) {
    const neighbor = w.tribes[p.knownCamp]
    const visit = neighbor && neighbor.size && neighbor !== c
    const raid = visit && c.food < c.size && p.genes.empathy < 0.55
    depart(w, p, c, visit && (raid || rand(w) < 0.4) ? neighbor : spot(w, c, 126, 40), !!raid)
  }
  if ((p.trek || p.returning) && !atHome && p.energy < 20 && !p.load) {
    p.action = 'sleep'
    p.reason = 'Resting on the trail'
    p.energy = Math.min(100, p.energy + (p.body?.recovery ?? 19))
    return
  }
  const options = [
    [
      'sleep',
      Math.max((50 - p.energy) / 30, night ? 0.95 : 0, (30-(p.stamina??100))/20) + (p.ill ? 0.32 : 0),
      'Recovering energy',
      (p.bed ??= bedSite(w,c)),
    ],
    [child ? 'play' : 'explore', child ? 0.4 : 0.18 + 0.35 * p.genes.curious, 'Curiosity', p.dest],
  ]
  if (!p.expedition && p.trek && w.time < p.untilTrek && !p.load) {
    const nearby = dist(p,p.trek)<3
    if (p.visit!=null && nearby) p.arrived??=w.time
    const completed = !p.raiding && nearby &&
      (p.visit==null || w.time-p.arrived>=(w.households?.local?36:18))
    // Don't offer a completed destination to the utility selector. A
    // preference for exploration can otherwise outrank the return journey.
    if (!completed || !w.agency) options.push([
      p.raiding ? 'raid' : 'explore',
      1.22,
      p.visit!=null ? 'Visiting another camp' : p.raiding ? 'Seeking food at a known hearth' : 'Scouting beyond camp',
      p.trek,
    ])
    if (completed) {
      p.trek = null
      p.returning = true
    }
  }
  if (p.returning && !atHome) options.push(['return', 1.3, 'Returning to camp', c])
  const minimumMeal = c.diet ? (p.hunger > 90 ? 0.05 : 0.45) : 1
  if (c.food >= minimumMeal && p.hunger > 47 && !p.rations && !(w.households && w.time-p.born<yearHours(w)/2))
    options.push(['eat', p.hunger / 48, 'Hunger', c])
  if (p.thirst > 46 && !p.flask) {
    const bank = near(
      p,
      w.springs,
      c.water >= 1 ? Math.min(visibility, dist(p, c)) : visibility,
      (s) => s.available && clearPath(p, s),
    )
    if (bank || c.water >= 1)
      options.push(['drink', p.thirst / 44, bank ? 'Water at the riverbank' : 'Thirst', bank || c])
  }
  if(w.subsistence && child && years>=5 && !night && !p.refuge && !p.load){
    const food=juvenilePatch(w,p,c,patches(w,p),years,visibility)
    if(food)options.push(['forage',.78+p.hunger/170,'Gathering close to camp',food])
  }
  if (p.load) options.push(['home', 1.8, 'Returning to the hearth', c])
  else if (!child) {
    if (
      (c.water < Math.max(14, c.size * 1.45) && c.fetching < Math.ceil(c.size / 8)) ||
      p.action === 'fetch'
    ) {
      const spring =
        near(p, w.springs, 40, (s) => s.available && clearPath(p, s)) ||
        near(c, w.springs, 40, (s) => s.available)
      if (spring) options.push(['fetch', c.water < 10 ? 1.55 : 0.88, 'Camp needs water', spring])
    }
    if ((c.wood < 5 && c.chopping < 2) || (p.action === 'wood' && c.wood < 9)) {
      const branch = near(p, local(p, w.wood, 18), visibility + 4, (b) => b.available)
      if (branch) options.push(['wood', c.wood < 1 ? 1.12 : 0.64, 'Low firewood', branch])
    }
    if (c.fire < 6 && c.wood > 0 && p.skills.fire > 0.1)
      options.push(['fire', 1.25, 'The embers are cooling', c])
    const need = p.expedition ? 1 : gatherNeed(w,c,clamp(1 - c.food / (c.size * 3.5 || 90)) + 0.12)
    if (!night && p.skills.spear > 0.08 && p.energy > 20 && !(p.wound > w.time)) {
      if (w.coast && years >= 16) {
        const site = near(p, w.coast.sites, visibility, (s) => s.available && clearPath(p, s))
        if (site)
          options.push([
            'fish',
            need * (0.84 + 0.4 * p.skills.spear + (0.12 * site.available) / site.capacity),
            'Coastal food expedition',
            site,
          ])
      }
      const reach = w.competition ?
        chooseReach(w,p,c,visibility,s=>!restSite(w,p,c,s,true,true)) :
        near(p, w.fish, visibility, (s) => s.available && clearPath(p, s) &&
        (!w.steward || !restSite(w,p,c,s,true,true)))
      if (reach) {
        const value = need * (0.45 + 0.32 * p.skills.spear + (0.35 * reach.available) / reach.capacity)
        w.onFishingSpot?.(p,reach)
        options.push(['fish', value, reach.grayling?'Grayling in the shallows':'Brown trout in the shallows', reach])
      }
    }
    if(!night && w.fieldwork?.hunting && !prey && p.trail?.until>w.time && p.skills.spear>.08 && p.energy>26 && !(p.stamina<25) && need>.34 && !w.resilience?.noHunting)
      options.push(['hunt',need*1.1,'Following tracks',p.trail])
    const recalled=(w.fieldwork?.logistics || w.fieldwork?.reports) && recallKill(w,p,c,visibility)
    const meat = recalled || near(p, w.carcasses, visibility, (t) => !t.fieldSite && (!w.privateKills || t.origin!=='wolf') && t.available && (!w.foodWeb || clearPath(p, t)))
    // A report is an opportunity, never a guaranteed delivery. Keep hunger,
    // thirst and fatigue decisions ahead of an optional return to the field.
    const haul=w.chain?.haul && recalled && !night && !p.ill && p.hunger<75 &&
      p.thirst<70 && p.energy>=30 && p.stamina>=35 && !(p.wound>w.time)
    if (meat) options.push(['butcher', (haul ? 1.35 : 0.45) + need * 1.04 + (recalled?.uid ? .22 : 0), meat.kind==null?'Returning for meat':'Fresh kill · ' + beasts[meat.kind], meat])
    // A caloric surplus can coexist with a week of low protein intake.
    const balance=w.returns && !night && !meat && !p.ill && p.hunger<70 &&
      p.energy>=35 && p.stamina>=35 && c.food>=c.size && c.diet.mix.proteinGap>.2
    const huntNeeded = balance || !w.links?.wolves || (!meat && (c.food<c.size*1.5 || p.action==='hunt'))
    if (huntNeeded && (balance || need > 0.34 || p.action === 'hunt') && prey && p.skills.spear > 0.08) {
      const s = prey.profile
      const motive=balance ? Math.max(need,Math.min(1,2*c.diet.mix.proteinGap)) : need
      if(motive>need)w.returns.proteinHunts++
      const value =
        motive *
        (0.54 +
          Math.min(0.38, (w.chain?.yield ? portableKg(w,prey) : w.foodWeb ? yieldOf(w, prey) : s.meat) / 50) +
          thrust(w, p) * 0.64 +
          p.skills.spear * 0.42 -
          s.risk * (p.body ? 0.1 + 0.3 * p.genes.caution : 0.25))
      options.push([
        'hunt',
        w.specialize ? value * huntWeight(w, p, s) : value,
        'In sight · ' + s.name.toLowerCase(),
        prey,
      ])
    }
    if (w.provisioning && !w.access?.people && !grove && !p.patch && !night && !p.trek && !p.returning) {
      const report = searchRoute(w, p, c, visibility)
      if (report) options.push(['explore', 0.62, 'Remembered gathering ground', report])
    }
    if (grove || p.patch)
      options.push([
        'forage',
        need * (0.6 + p.skills.gather * 0.32) * (w.specialize ? 1 + 0.28 * careLoad(w, p) : 1),
        grove && !grove.seen ? 'Plant food · ' + plants[grove.kind].toLowerCase() : 'Remembers a foraging spot',
        grove || p.patch,
      ])
    if (w.magic) proposeStudy(w, p, c, options, season(w) === 3)
    if (w.innovation && atHome && !night) propose(w, p, c, options)
    if (p.genes.empathy > 0.5 && rand(w) < 0.24) {
      const weak = near(p, alive, 6, (a) => !a.died && a.hp > 0 && a.hp < 78)
      if (weak) options.push(['care', 0.8, 'Injured nearby · ' + weak.name, weak])
    }
  }
  if (w.alliances && !child && !night) {
    const ground = huntingGround(w,p,c,prey)
    if (ground && !grove) options.push(['explore',0.94,'Shared hunting grounds',ground])
  }
  if(w.subsistence && p.drive?.until>w.time){
    const join=options.find(o=>o[0]==='hunt' && o[3]?.uid===p.drive.uid && o[3]!==p.trail)
    if(join)join[1]*=1.35
  }
  if(w.winter && !child)winterChoices(w,p,c,options)
  if (c.diet) prefer(c, options)
  if (w.frontier?.diet && !child && !w.foraging?.trips) rankHarvest(w,p,c,options)
  if (w.provisioning && !child) {
    const need=w.lean ? scarcity(p,c,options,night) : 0
    supplyScore(p, c, options, night, !w.access?.people, w.winter?.fishingRule, need)
    if(w.lean && !night)localChoices(w,p,c,options,need)
    if(w.riverFood && !night){
      mealChoices(w,p,c,options)
      if(w.winterDiet)variedDiet(p,c,options)
    }else if(w.steward)for(const o of options)
      if(o[0]==='fish' && !o[3]?.marine)o[1]*=Math.sqrt(fishRatio)
  }
  if(w.adaptation?.diet && !child && !night)dietShift(w,p,options)
  // Avoid starting a second night immediately after a full one, or
  // trading ordinary daytime work for a whole sleep cycle when still fit.
  // Watch opens mid-morning with no record of the preceding night.
  // Retain its initial nap choices until the first evening. The annual
  // trial applies the daytime fatigue rule from the common opening tick.
  if(w.nightRest && (w.resilience || w.time>=18) && !p.expedition && options.length>1 && options[0][0]==='sleep' &&
      ((p.energy>=16 && !p.ill && (!night || p.lastRest>w.time-6)) || p.thirst>=90 || p.hunger>95))
    options.splice(0,1) // the first option is sleep
  if(w.riverAccess && w.time>DAY && !child && !night && !p.load && years>=16 &&
    p.energy>20 && p.skills.spear>.08 && !(p.wound>w.time))bankChoice(w,p,c,options,visibility)
  if(w.reliefStudy && !night && !child)
    crisisChoices(w,p,c,options,localFood,visibility,planBasket,clearPath,underground)
  if(w.routeStudy && years>=18 && !night)routeChoices(w,p,c,options,visibility)
  if(w.logisticsStudy?.mobility && years>=18 && !night)weighOuting(w,p,c,options)
  const target = decide(w, p, p.expedition ? fieldOptions(w,p,c,options) : options)
  if(w.routeStudy && years>=18)startRoute(w,p,target)
  if(w.reliefStudy && p.action==='forage' && target?.available && !target.seen && c.response?.roles[p.id]){
    target.reliefCamp=c.id
    target.reliefWorker=p.id
    target.reliefUntil=w.time+2
    w.reliefStudy.gatherHours++
  }
  if(w.recovery)brushTrip(w,p,c,target)
  if(w.onFishingChoice)w.onFishingChoice(p,target)
  if (w.provisioning && !w.access?.people) {
    if (p.action === 'forage' && target.uid != null) {
      target.collector = p.id
      target.claimUntil = w.time + 3
    }
    if (p.action === 'explore' && target.uid != null) {
      target.by = p.id
      target.until = w.time + 4
    }
  }
  if (p.action === 'study') p.mineral = target.uid
  if(w.access?.people)p.recall=p.action==='forage'&&target.seen?target.uid:null
  if(w.foraging?.memory) p.seasonalRecall=p.action==='forage'&&target.seasonal ? target : null
  if (p.action === 'invent') {
    tryIdea(w, p, c, target.idea, log)
    return
  }
  p.hunting = p.action === 'hunt' && target!==p.trail ? target.uid : null
  const directed=gatherTravel(w,p) && p.action==='forage'
  const quarters=directed ? workQuarters(w,p,target) : 4
  const transit = w.metricWalking && !child && (directed || target===c || target===p.bed ||
    target===p.trek || (w.riverAccess && w.time>DAY && (target?.bank || target?.type==='trout')) || p.action==='drink' || p.action==='home' || p.action==='return')
  const activityPace =
    (child ? 1.65 : (p.body?.pace ?? 2.55 + p.genes.strength * 0.65)) *
    (p.wound > w.time ? 0.65 : 1) *
    (p.load ? (p.body?.loaded ?? 0.86) : 1)
  const pace = !w.metricWalking || child ? activityPace :
    transit ? travelPace(w,p) : Math.min(activityPace, travelPace(w,p))
  // Approach time is part of this hour, never a free hour of fishing.
  const walkingSeconds=w.shoreFishing && p.action==='fish' && !target.marine ?
    Math.ceil(3600*dist(p,target)/activePace(w,p)) : 0
  // New arrivals need to take their stance. A fisher already at the
  // water can react immediately, including after a missed attempt.
  const approachSeconds=walkingSeconds>0 ? walkingSeconds+6 : 0
  if(w.fieldwork?.hunting && p.action==='hunt'){
    if(target===p.trail){
      if(move(p,target,pace))p.trail=null
      return
    }
    if(w.metricWildlife && !night && !(p.drive?.until>w.time) && p.work?.at!==w.time-1){
      const result=followTrail(w,p,target)
      if(result){
        if(result==='reach')hunt(w,p,target,alive,log)
        return
      }
    }
    if(w.subsistence && !night)callDrive(w,p,target,alive)
    const goal=(w.subsistence && driveGoal(w,p,target,alive)) || approach(w,p,target,alive)
    const gap=dist(p,target)
    if(goal!==target || gap>1.45)move(p,goal,goal===target?Math.min(pace,gap-.85):pace)
    if(dist(p,target)>1.45||!clearPath(p,target))return
  }else if (!(!w.metricWalking && w.winter && p.action==='home' && target===c && dist(p,c)<3 && clearPath(p,c)) &&
      !move(p, target === c ? p.bed : target, pace,
        directed || (w.logisticsStudy?.sharing && target===c) ? .01*sceneMetre(w) :
        w.riverside && (target.type==='trout' || target.type==='spring') ? .06*sceneMetre(w) : .65)) return
  if(directed && !quarters)return
  if(p.action==='forage' && target.seen)return
  if(p.action==='butcher' && target.kind==null){
    p.killSite=null
    return
  }
  switch (p.action) {
    case 'sleep':
      p.energy = Math.min(100, p.energy + (p.body?.recovery ?? 19))
      break
    case 'eat':
      if (c.diet) eat(c, p)
      else {
        p.hunger = Math.max(0, p.hunger - 62)
        c.food--
      }
      break
    case 'drink':
      if (target === c) c.water--
      else if (!target.take(1)) break
      p.thirst = 0
      break
    case 'study':
      study(w, p, target, log)
      break
    case 'kindle':
      // A spark sustains live embers. A cold hearth still needs fuel.
      if (p.ember > w.time && c.fire < 16 && (c.fire > 0 || tendFire(c, p))) {
        c.fire += 5
        p.ember = 0
        w.magic.ignitions++
      }
      break
    case 'fire':
      if (tendFire(c, p)) {
        practice(w, p, 'fire')
        if (w.openCulture) c.fire += 3 * performanceOf(w,p,'fire')
        else if (use(w, p, 'ash')) c.fire += 3
      }
      break
    case 'fetch':
    case 'wood':
    case 'butcher':
    case 'forage':
      collect(w, p, target, log, quarters)
      break
    case 'care':
      if(w.adaptiveCulture && p.review?.task==='care' && target.hp<100)p.review.returns+=.35
      if(w.bands && target.hp<100)served(w,p)
      target.hp = Math.min(100, target.hp + 5)
      target.bonds[p.id] = (target.bonds[p.id] || 0) + 5
      break
    case 'home':
      const priorDelivery=w.routeStudy && p.outing ? totalKcal(c.diet.delivered) : null
      if(w.bands && p.load && p.cargo!=='stolen')served(w,p)
      if(w.adaptiveCulture) returned(w,c,p)
      if (w.fieldwork && p.cargo === 'meat') {
        if((w.fieldwork.logistics || w.fieldwork.reports) && p.killSite?.expires>w.time && p.killSite.remaining>0)reportKill(w,p,p.killSite,alive)
        if (w.chain?.haul && p.haulSite!=null) {
          if (p.assisted) w.onChain?.('extraPorters')
          if (p.lastHauled===p.haulSite) w.onChain?.('returnTrips')
          p.lastHauled=p.haulSite
          p.haulSite=null
        }
        w.fieldwork.trips++
        if (p.expedition) w.expeditions.delivered++
        if (c.diet?.kg) w.fieldwork.deliveredKg += p.load
        else w.fieldwork.deliveredPortions += p.load
        const before = c.diet?.spill
        const preserved= w.winter ? c.diet.stock[6] : 0
        unload(c,p)
        if(w.winter)w.winter.stats.marrowKcal+=c.diet.stock[6]-preserved
        if (c.diet) w.fieldwork.spillKcal += c.diet.spill-before
      } else if(w.winter && season(w)===3 && (p.cargo==='fish' ||
        (p.cargo==='fruit' && [3,10,12].includes(p.plant)))){
        const fish=p.cargo==='fish', i=fish?2:0
        const before=c.diet.delivered[i]
        unload(c,p)
        const added=c.diet.delivered[i]-before
        w.winter.stats[fish?'winterFish':'winterRoots']+=added
        if(child && !fish){
          w.subsistence.stats.childKcal+=added
          w.subsistence.stats.childLoads++
          p.lastBasketDay=Math.floor(w.time/DAY)
        }
      } else if(w.subsistence && child && p.cargo==='fruit'){
        const before=c.diet.delivered[0]
        unload(c,p)
        w.subsistence.stats.childKcal+=c.diet.delivered[0]-before
        w.subsistence.stats.childLoads++
        p.lastBasketDay=Math.floor(w.time/DAY)
      } else unload(c, p)
      if(w.routeStudy)markDelivery(p,c,priorDelivery)
      if (w.provisioning) shareMeal(w, c, alive)
      break
    case 'fish':
      fish(w, p, target, log, approachSeconds)
      break
    case 'hunt':
      hunt(w, p, target, alive, log)
      break
  }
}
function record(w) {
  w.series.push({
    at: w.time,
    n: w.tribes.map((c) => c.size),
    animals: w.animals.filter((a) => !a.dead).length,
    births: w.counts.births,
    deaths: w.counts.deaths,
  })
  if (w.series.length > 240) w.series.shift()
}
const rosters = new WeakMap()
function roster(w) {
  let r = rosters.get(w)
  if (!r || r.total !== w.people.length || r.deaths !== w.counts.deaths || r.people !== w.people) {
    r = {
      people: w.people,
      total: w.people.length,
      deaths: w.counts.deaths,
      alive: w.people.filter((p) => !p.died),
    }
    rosters.set(w, r)
  }
  return r.alive
}
// Open boundary sensitivity only. One potential visitor per five years,
// at most six in total. The external journey ends at a river access point.
// Food, travel inland, social ties and any conception follow normal rules.
export function outsideContact(w, living) {
  const h=w.households
  if(!h?.open || h.stats.arrivals>=6 || w.time%(5*yearHours(w)) || h.lastCall===w.time)return
  h.lastCall=w.time
  const sex=Number(rand(h)<0.5)
  const hosts=living.filter(p=>{
    const c=w.tribes[p.tribe]
    return p.sex!==sex && mature(w,p) && !p.due && !p.stay && !p.trek && p.hp>=75 &&
      dist(p,c)<=6 && c.size<15 && c.food>=c.size+2 && c.water>=4 && c.spring &&
      !living.some(q=>q.tribe===c.id && q.sex===sex && mature(w,q) &&
        p.bonds[q.id]>5 && !relatives(w.people,p,q))
  })
  if(!hosts.length)return
  const host=hosts[Math.floor(rand(h)*hosts.length)], c=w.tribes[host.tribe]
  const p=birth(w,c.id,null,null,18+Math.floor(rand(h)*15),sex)
  if(w.specialize)experience(p)
  p.external=true
  p.birthCamp=-1-h.stats.arrivals++
  p.x=c.spring.x
  p.z=c.spring.z
  p.settling=true
  p.moved=w.time
  c.size++
  log(w,p,p.name+' arrived from another community','migration')
  return p
}

import {workshop as runWorkshop,applyDevice,haulSaving} from './inventionTrial.js'
export function tick(w) {
  activate(layoutFor(w.setup))
  hydrate(w)
  const zone = zoneFor(w)
  if(w.agency)beginAgents(w)
  w.time++
  if(w.metricWildlife)beginPursuits(w)
  if (w.conditions && w.time > w.conditions.until) delete w.conditions
  const day = w.time % 24 === 0,
    initialCount = w.people.length,
    alive = roster(w)
  w.onRoster?.(alive)
  if (w.region) w.region.personHours += alive.length
  if(day && frost(w))w.winter.stats.frostDays++
  if (day && w.foraging?.epoch) applyEpoch(w)
  if (day && (w.region || w.provisioning)) weatherCaches(w)
  // Capture the interval that just ended before a move can dismantle
  // beds or reassign a sleeper. Stamina and the wake clock use the same hour.
  const slept = w.deepRest ? new Set() : null
  for (const c of w.tribes) c.chopping = c.fetching = c.size = 0
  for (const p of alive) {
    if (slept && sleeping(p)) slept.add(p)
    const c = w.tribes[p.tribe]
    c.size++
    if (p.action === 'wood' || p.cargo === 'wood') c.chopping++
    if (p.action === 'fetch' || p.load < 0) c.fetching++
  }
  if(w.conditions?.technology)runWorkshop(w,alive,log)
  if (w.resilience && w.time%DAY===5) {
    observeCaches(w)
    if(w.resilience.planning) updateOutlook(w)
  }
  if(w.campNetwork && w.time%DAY===5){
    followAid(w)
    reviewCamps(w,alive)
  }
  if(w.reliefStudy && [6,12,16].includes(w.time%DAY))crisisRoster(w,alive)
  if(w.passages?.length)travelFamilies(w,changeHome,log)
  if(w.subsistence && [6,12,18].includes(w.time%DAY))findHomes(w,alive,log)
  if (w.seasonalMoves) seasonalMoves(w,alive,log)
  if (w.resilience?.retrieval && (w.time%DAY===6 || (w.range?.logistics && w.time%DAY===9)))
    planCacheTrips(w,alive,log)
  if(w.bands && w.time%DAY===6)for(const c of w.tribes)if(c.size && !c.relocation)
    selectGuide(w,c,alive.filter(p=>p.tribe===c.id),log)
  if (w.resilience?.support || w.bands) campSupport(w,alive,log)
  if (w.expeditions) huntingCamps(w,alive,log)
  if(w.households)childrenFirst(w,alive)
  if(w.winter && (w.time%DAY===8 || w.time%DAY===18))guestMeals(w,alive)
  if (w.foraging?.memory && (w.community ? w.time%DAY===18 : day)) teachSeasons(w, alive)
  for (const c of w.tribes) {
    if (c.closed != null) continue
    const protectedFire=c.fire>0 && c.size && applyDevice(w,c.id,'hearth')
    c.fire = Math.max(0, c.fire - (w.weather ? 1.4 : 1)*(protectedFire?.75:1))
    if (day) {
      if ((w.region || w.provisioning) && c.size) {
        if (w.region) w.region.campDays++
        if (!w.persistence?.mobility || !c.relocation) preserve(w,c,alive)
      }
      if (w.provisioning && c.size) {
        shareMeal(w, c, alive)
        storeSurplus(w, c, alive)
      }
      const lossRate=zone.spoil[season(w)] * (w.conditions?.spoil ?? 1) *
        (c.food>0 && c.size && applyDevice(w,c.id,'granary')?.6:1)
      let spoiled = w.fieldwork?.logistics ? 0 : protectFood(
        w,
        c,
        alive,
        Math.floor(c.food * lossRate),
      )
      if (c.diet) {
        if (!w.nutrition.fixed) learnDiet(c,w.trophic)
        if(w.fieldwork?.logistics){
          const before=c.food
          storeFood(w,c,alive,lossRate)
          spoiled=before-c.food
        }else spoil(c, spoiled)
      } else c.food -= spoiled
      c.ledger.spoiled += spoiled
      if (w.field && spoiled) decay(w, c, spoiled)
      if (c.size) {
        c.ledger.monitored++
        if (!c.food || c.water < 1) c.ledger.shortages++
        if (c.food < c.size) {
          c.ledger.leanDays++
          c.ledger.leanStreak++
          c.ledger.longestLean = Math.max(c.ledger.longestLean, c.ledger.leanStreak)
        } else c.ledger.leanStreak = 0
        if (alive.some((p) => w.tribes[p.tribe] === c && p.hunger > 95)) c.ledger.hungryDays++
      }
    }
  }
  if (w.time % yearHours(w) === 0) record(w)
  if (day) w.weather = rand(w.climate ?? w) < zone.rain[season(w)] ? 1 : 0
  if (w.time % yearHours(w) === 0) w.harvest = 0.72 + 0.48 * rand(w.climate ?? w)
  if (day && w.coast) {
    // Limited seasonal arrivals. Missed opportunities expire at the local cap.
    const d = w.time / DAY,
      rate = w.coast.rate * [1, 1.25, 1, 0.75][season(w)]
    const arrivals = Math.floor(d * rate) - Math.floor((d - 1) * rate)
    for (const site of w.coast.sites)
      site.available = Math.min(site.capacity, site.available + arrivals)
  }
  if (w.magic && w.time % 24 >= 7 && w.time % 24 < 18)
    for (const d of w.deposits) d.absorb(w.weather)
  wildlifeStep(w, day, patches, near, alive, log)
  if(w.fieldSites?.length)spoilFieldLoads(w,alive)
  if(w.handSpears)muster(w,alive,log)
  w.predators = w.animals.filter((a) => a.kind === 7 || a.kind === 8)
  const trackHauls = (w.avoidCamps === true || !!w.persistence?.mobility) && !!w.nutrition
  const sharedSeed = w.seed
  if (w.living) livingCouncil(w,alive)
  const deferred=w.reliefFirst?[]:null
  function finishHour(p,c,thirstRate){
    if (day && rand(w) < dailyChance(w, 0.0025 * (1.3 - p.genes.immune)) && !p.ill) sicken(w, p)
    if (p.ill) {
      p.ill--
      p.hp -= 0.57 * (1.2 - p.genes.immune)
    }
    if (season(w) === 3 && (c.fire <= 0 || (p.expedition && dist(c,p)>5)) && w.time % 24 < 7 && !(w.magic && p.warm > w.time)) p.hp -= (p.body?.chill ?? 0.58) * zone.chill
    // A missed water supply has a faster effect than a food deficit.
    if (p.thirst > 95) p.hp -= 1.9
    else if (p.hunger > 95) p.hp -= w.resilience?.physiology ? hungerDamage(w,p) : 0.32
    else if (p.hp > 0 && !p.ill && p.energy > 20 && !(p.stamina<12)) p.hp = Math.min(100, p.hp + (p.body?.repair ?? 0.27))
    if (p.hp <= 0 || (day && mortality(w, p))) {
      w.onFatalHour?.(p,c)
      if (w.fieldwork && p.cargo === 'meat') {
        w.fieldwork.stranded += p.load
        p.load = 0
        p.cargo = null
      }
      if (p.errand?.cache) lostCacheTrip(w,p)
      else if (p.errand) lostShipment(w, p)
      if (c.diet) abandonFood(c, p)
      if (p.expedition) delete p.expedition
      if(w.recovery && p.brush){delete p.brush;w.recovery.brushLost++}
      p.died = w.time
      p.reason =
        p.fatal ||
        (p.hp > 0
          ? w.demography
            ? 'Background mortality'
            : 'Old age'
          : p.thirst > 95
            ? 'Thirst'
            : p.hunger > 95
              ? 'Hunger'
              : p.ill
                ? 'Fever'
                : 'Injury or exposure')
      w.onLoss?.(p, c)
      p.action = 'dead'
      p.hp = 0
      w.counts.deaths++
      c.size--
      if(c.guide?.id===p.id)delete c.guide
      log(w, p, p.name + ' · died (' + p.reason.toLowerCase() + ')', 'death')
      return
    }
    if (day || p.due === w.time || (w.dailyWindow && p.windowUntil > w.time)) family(w, p, alive)
    mood(p)
    feelings(p)
    if (trackHauls) p.lastHaul = p.fieldTrip?.cargo ? {cargo:'provisions',load:1} : p.load ? { cargo:p.cargo, load:p.load } :
      w.persistence?.mobility && w.tribes[p.tribe].relocation && (p.rations || p.flask || p.bundleWood)
        ? {cargo:'provisions',load:1} : null
    const drinking=w.riverCare && seekWater(w,p,c,thirstRate)
    if(!drinking && (!w.nightRest || (!continueRest(w,p,c) && !(w.deepRest && recover(w,p,c))))) {
      if(p.passage)travelStep(w,p)
      const interacted = p.passage || (w.time + p.id) % 5 === 0 && !(p.peace > w.time) && social(w, p, alive)
      if (!interacted) act(w, p, alive)
      if (w.nightRest && (w.resilience || w.time>=18) && !interacted) startRest(w,p,c)
    }
    if (w.living) recallOutcome(w,p)
    if (w.adaptiveCulture && w.time%yearHours(w)===0) retain(w,p)
    if (w.adaptiveCulture && w.time%24===9) refit(w,w.tribes[p.tribe],p)
    if (trackHauls && w.fieldwork && p.lastHaul?.cargo === 'meat')
      w.fieldwork.carryDistance += hypot(p.x - p.lastX, p.z - p.lastZ)
  }

  for (const p of alive) {
    if (w.living) w.seed=personalSeed(w,p.id)
    if (day && p.body) develop(w, p)
    // Measure the preceding hour. Only the legacy travel surcharge is adult-only.
    const positioned = p.lastX != null && p.lastZ != null
    const distance = p.tracking?.at===w.time ? p.tracking.metres*sceneMetre(w) :
      positioned ? Math.min(w.access?.people ? Infinity : 3, hypot(p.x - p.lastX, p.z - p.lastZ)) : 0
    // A pickup or drop happens at the end of a walk. Null means the
    // previous leg was empty. Older checkpoints have no departure record.
    const haul = trackHauls && positioned && p.lastHaul !== undefined ? p.lastHaul : p
    const saving=w.conditions?.technology?haulSaving(w,p,haul,distance):0
    if(w.region)w.region.walkKm+=distance*w.region.km
    if(w.fieldwork?.logistics)checkLoad(w,p)
    if(w.fieldwork && p.cargo==='meat'){
      w.fieldwork.carryHours++
      if (!trackHauls) w.fieldwork.carryDistance += distance
    }
    const extra = w.field ? fieldCost(w, p, distance) : 0
    p.lastX = p.x
    p.lastZ = p.z
    const travelCost =
      w.equalCosts || age(w, p) < 16 ? 0 : p.ancestry * distance * (p.sex ? 0.003 : 0.01)
    const winter = season(w) === 3 ? zone.winter : 1
    const demand = w.nutrition
      ? spend(w, w.tribes[p.tribe], p, distance, winter, haul)
      : 1.92 * (p.body?.demand ?? 1) * winter + travelCost + extra
    if(w.logisticsStudy?.mobility)recordActivity(w,p,distance)
    if(w.routeStudy)costRoute(w,p,distance)
    const debt = p.hunger + demand
    p.hunger = Math.min(110, w.provisioning ? useReserve(w, p, debt) : debt)
    if(w.milkStress && p.lactatingUntil>w.time){
      const strain=Math.min(1,Math.max(0,(p.hunger-60)/25))
      p.deficitHours=Math.max(0,(p.deficitHours??0)+strain-2*(1-strain))
      if(strain>0)w.milkStress.hours++
    }
    if (slept) {
      const rested=slept.has(p)
      endurance(w,p,distance,haul,rested)
      recordWake(w,p,rested)
    } else if (w.resilience?.physiology) endurance(w,p,distance,haul)
    const thirstRate=(p.body?.water ?? 1) * zone.thirst[season(w)]
    p.thirst = Math.min(110, p.thirst + thirstRate)
    p.energy = Math.max(
      0,
      p.energy - (p.body?.fatigue ?? 1) * (haul?.load ? (use(w, p, 'carrier') ? 3.5 : 4.1)-saving : 3.2),
    )
    const c = w.tribes[p.tribe]
    if(w.logisticsStudy?.carry && p.carriedBy)followCarrier(w,p)
    if(p.passage)roadMeal(w,p,c)
    const waiting=deferred?w.nursingQueue.length:0
    if (w.households && w.time-p.born<18*yearHours(w)) {
      if(w.recovery && w.time-p.born<yearHours(w)/2)arrangeCare(w,p,alive)
      if(w.returns && w.time-p.born<12*yearHours(w))checkCare(w,p,alive)
      if(w.time-p.born<3*yearHours(w))nurse(w,p,alive)
      if(w.households.packed && w.time-p.born<12*yearHours(w))packMeal(w,p,c)
      if (w.households.foster && p.guardian!=null && w.time-p.born<3*yearHours(w))
        fosterMeal(w,p,alive)
      emergencyMeal(w,p,c,alive)
    }
    // Resolve outstanding milk requests before injury, death or movement.
    // Preserve each dependent's own random stream across this short delay.
    if(deferred && w.nursingQueue.length>waiting)deferred.push({p,c,thirstRate,seed:w.seed})
    else finishHour(p,c,thirstRate)
  }
  if(w.nursingQueue?.length){
    for(const retry of w.nursingQueue)retry()
    w.nursingQueue.length=0
  }
  if(deferred)for(const item of deferred){
    w.seed=item.seed
    finishHour(item.p,item.c,item.thirstRate)
  }
  if(w.fieldSites?.length)advanceSites(w,alive,log)
  if(w.reunion?.waiting.length){
    // A surviving orphan with no first-pass donor can now be beside a carer.
    // Use the ordinary quota and shared cost ledger. No second movement.
    const r=w.reunion
    r.after=true
    const before=w.households.stats.milk
    for(const id of r.waiting){
      const p=w.people[id]
      if(p.died || p.hp<=0)continue
      r.searches++
      nurse(w,p,alive)
    }
    for(const retry of w.nursingQueue.splice(0))retry()
    r.milk+=w.households.stats.milk-before
    r.waiting.length=0
    r.after=false
  }
  w.onResidents?.(alive)
  if (w.living) w.seed=sharedSeed
  if(w.households?.care && [9,13,17].includes(w.time%DAY))supervise(w,alive)
  w.predators = null
  if (w.bands && (w.time%DAY===11 || w.time%DAY===17))introductions(w,alive,log)
  if (w.network && day) settlements(w, roster(w), log)
  // Newborns join the census after this hour's decisions.
  else for (let i = initialCount; i < w.people.length; i++) w.tribes[w.people[i].tribe].size++
  if (day && w.households?.open) outsideContact(w,roster(w))
  if (day && w.frontier) islandVisitors(w,roster(w),birth,experience,log)
  if (day && w.magic?.society) council(w, roster(w), log)
  if(w.agency)finishAgents(w)
}
