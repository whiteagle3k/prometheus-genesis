import { watchAgents, attachWatch } from './watchAgents.mjs'
import { demoReader } from './geminiDemo.mjs'
import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { api, RequestError } from './api.mjs'
import { database, scheduler, release } from './store.mjs'
import { connectJournal } from './journal.mjs'
import { snapshot } from './engine.mjs'
import { allLimitArms } from "../src/bottlenecks.js"
import { annualSeeds, annualVariants, studySeeds, studyVariants, seasonalVariants, hourlyVariants, riverVariants } from '../src/annualPersistence.js'

const root = dirname(fileURLToPath(import.meta.url))
const whitelist = new Map([
  ['site.css', 'text/css'],
  ['app.js', 'text/javascript'],
  ['blog.js', 'text/javascript'],
  ...['competition','food-web','decision-islands/index','evolution/index',
    'settlements/index','settlements/drift','settlements-six/index','foragers/index','foragers/drift']
    .map(name=>['docs/'+name+'.html','text/html']),
  ...['food-web','wolf-trials'].map(name=>['docs/'+name+'.ndjson','application/x-ndjson']),
  ...['foragers','settlements'].map(name=>['docs/'+name+'/drift.json','application/json']),
  ...['recordText', 'messages', 'i18n'].map(name=>['src/'+name+'.js','text/javascript']),
  ['guide.js', 'text/javascript'],
  ['inventions.js', 'text/javascript'],
  ['src/inventions.json','application/json'],
  ['docs/inventions.md','text/plain'],
  ['guide-art.js', 'text/javascript'],
  ['language.js', 'text/javascript'],
  ['island.svg', 'image/svg+xml'],
  ...['camp', 'hunting', 'earth', 'island', 'follow', 'earned'].map((n) => [
    'docs/' + n + '.jpg',
    'image/jpeg',
  ]),
  ...['calibration', 'inheritance', 'islands', 'ecology', 'earth', 'literature'].map((n) => [
    'docs/' + n + '.md',
    'text/plain',
  ]),
  ...['art','annual-mobility','annual-wolves','ecology-controls','evosim','field-mobility','food-web','history','hunting-research','nature','nature-dynamics','wolves'].map(n=>['docs/'+n+'.md','text/plain']),
  ['docs/sources.json', 'application/json'],
  ['docs/decision-islands/README.md', 'text/plain'],
  ['docs/adaptation.md', 'text/plain'],
  ['docs/fieldcraft/index.html', 'text/html'],
  ['docs/annual-persistence/index.html', 'text/html'],
  ...['herds','diet','hunting','visitors'].map(n=>['docs/island-'+n+'.md','text/plain']),
  ['docs/island-trials/index.html', 'text/html'],
  ['docs/island-trials/README.md', 'text/plain'],
  ['docs/seasonal-trials/summary.json', 'application/json'],
  ...['climate','knowledge','storage'].map(n=>['docs/seasonal-'+n+'.md','text/plain']),
  ['docs/resilience-trials/summary.json', 'application/json'],
  ['docs/resilience-trials/condition.json', 'application/json'],
  ['docs/resilience-trials/sleep.json', 'application/json'],
  ['docs/resilience-trials/recovery.json', 'application/json'],
  ['docs/resilience-trials/river-case.json', 'application/json'],
  ['docs/resilience-trials/water-losses.json', 'application/json'],
  ...['stamina','night-rest','cache-trips','food-outlook','camp-support','wolf-resilience','pack-diagnosis'].map(n=>['docs/'+n+'.md','text/plain']),
  ['docs/island-trials/stalking.png', 'image/png'],
  ...['annual','food','paired'].map(n=>['docs/island-trials/'+n+'.csv','text/csv']),
  ['docs/annual-persistence/README.md', 'text/plain'],
  ['docs/annual-persistence/annual.csv', 'text/csv'],
  ['docs/annual-persistence/wolf-history.csv', 'text/csv'],
  ['docs/annual-persistence/population.svg', 'image/svg+xml'],
  ...studySeeds.map(seed=>['docs/stewardship/'+seed+'.html','text/html']),
  ...studySeeds.map(seed=>['docs/lean-years/'+seed+'.html','text/html']),
  ...studySeeds.map(seed=>['docs/winter-access/'+seed+'.html','text/html']),
  ['docs/fieldcraft/README.md', 'text/plain'],
  ['docs/fieldcraft/annual.csv', 'text/csv'],
  ['docs/fieldcraft/population.svg', 'image/svg+xml'],
  ['docs/founders/index.html', 'text/html'],
  ['docs/founders/README.md', 'text/plain'],
  ...['summary','worlds','annual','pedigree'].map(name => ['docs/founders/' + name + '.csv', 'text/csv']),
  ['docs/households/README.md', 'text/plain'],
  ['docs/households/care.md', 'text/plain'],
  ...['worlds','annual','losses','lineage','feeding'].map(name => ['docs/households/' + name + '.csv', 'text/csv']),
  ['docs/communities.html', 'text/html'],
  ['docs/bands/README.md', 'text/plain'],
  ['docs/bands/census.csv', 'text/csv'],
  ['docs/bands/comparisons.csv', 'text/csv'],
  ['docs/affinity.md', 'text/plain'],
  ['docs/river-food/apprenticeship.html', 'text/html'],
  ['docs/river-food/apprenticeship.md', 'text/plain'],
  ['docs/river-food/craft.html', 'text/html'],
  ['docs/river-food/craft.md', 'text/plain'],
  ['docs/river-food/valley.html', 'text/html'],
  ['docs/river-food/basin.html', 'text/html'],
  ['docs/river-food/factors.html', 'text/html'],
  ['docs/river-food/rounds.html', 'text/html'],
  ['docs/river-food/settlement.html', 'text/html'],
  ['docs/river-food/archipelago.html', 'text/html'],
  ['docs/river-food/kin.html', 'text/html'],
  ['docs/river-food/millennium.html', 'text/html'],
  ['docs/river-food/dispersal.html', 'text/html'],
  ['docs/river-food/reach.html', 'text/html'],
  ['docs/river-food/clock.html', 'text/html'],
  ['docs/river-food/network.html', 'text/html'],
  ['docs/river-food/field.html', 'text/html'],
  ['docs/river-food/provision.html', 'text/html'],
  ['docs/river-food/daily.html', 'text/html'],
  ['docs/river-food/generations.html', 'text/html'],
  ['docs/river-food/scale.html', 'text/html'],
  ['docs/river-food/logistics.html', 'text/html'],
  ['docs/river-food/calibration.html', 'text/html'],
  ['docs/river-food/routes.html', 'text/html'],
  ['docs/river-food/frontier.html', 'text/html'],
  ['docs/river-food/shore-fishing.jsonl', 'text/plain'],
  ['docs/river-food/recovery-hourly.jsonl', 'text/plain'],
  ...Object.entries({
    persistence: ['worlds','cohorts','annual'],
    evolution: ['annual-331','annual-731','cohorts','losses','routes'],
    ...Object.fromEntries(['settlements-six','settlements','foragers'].map(name=>[name,['annual','moves','lineage','camps']])),
    pressure: ['annual','paired','summary','losses','windows','sites'],
    habitat: ['annual','paired','summary','losses','windows','sites'],
    chain: ['annual','paired','summary','losses','windows'],
    trophic: ['annual','paired','summary','losses','windows'],
    bottlenecks: ['annual','paired','summary','losses','windows'],
    recovery: ['families','annual','paired','endpoints','summary','animals','herds','losses','days','comparison','windows','nursing','pressure'],
    passage: ['annual','paired','endpoints','summary','animals','herds','losses','days','comparison','windows','window','nursing'],
    'field-trial': ['annual','paired','endpoints','summary','animals','herds','losses','days','comparison','windows','vitals','offers','effort'],
    'winter-balance': ['annual','paired','summary','endpoints','animals','herds','energy','vitals','losses','days','windows','comparison','nursing'],
    'foraging-returns': ['annual','paired','summary','endpoints','losses','days','windows','comparison','timing','timing-pairs','calendar','nursing'],
    'food-access': ['annual','paired','summary','endpoints','losses','days','windows','comparison','roots','root-pairs'],
    'shortfalls': ['annual','paired','summary','endpoints','losses','days','last-wolves'],
    'winter-diet': ['annual','paired','summary','endpoints'],
    'river-food': ['apprenticeship','apprenticeship-summary','apprenticeship-lines','craft','craft-chains','valley','valley-summary','valley-holdout','basin','basin-summary','basin-replay','basin-feeding','factors','factors-summary','factors-holdout','factors-audit','factors-follow','rounds','rounds-summary','rounds-sites','rounds-windows','rounds-renewal','rounds-holdout','settlement','settlement-calibrated','settlement-return','settlement-holdout','settlement-mechanisms','settlement-summary','settlement-islands','settlement-windows','archipelago','archipelago-islands','archipelago-summary','kin','kin-endpoints','kin-periods','kin-effects','millennium','millennium-checkpoints','dispersal','dispersal-fit','dispersal-endpoints','dispersal-effects',
      'reach','reach-endpoints','reach-effects','reach-check','reach-loss','reach-moves',
      'clock','clock-seasons','clock-windows','clock-effects','clock-pantries','clock-density',
      'network','network-capacity','network-diagnosis','network-check','network-effects',
      'field','field-hourly','field-check','field-rivers','field-summary','field-fertility','field-shortfalls','field-visits','field-effects',
      'provision','provision-early','provision-environment','provision-check','provision-calibration','provision-effects','provision-periods',
      'daily','daily-early','daily-exposure','daily-periods','daily-check','daily-decay','daily-supply','daily-paired',
      'generations','generations-check','generations-decay','generations-periods','generations-paired','generations-hourly',
      'scale','scale-season','scale-summary','scale-errors','scale-paired','scale-activity','scale-handoff',
      'logistics','logistics-summary','logistics-paired','logistics-hourly','logistics-camps','logistics-harvest','logistics-transfers','logistics-nursing','logistics-validation',
      'calibration','calibration-summary','calibration-paired','calibration-validation','calibration-errors','calibration-seasons','calibration-diagnostics',
      'routes','routes-summary','routes-paired','routes-early','routes-mechanisms','routes-crossings',
      'routes-validation','routes-losses','routes-infants','routes-hours','frontier','frontier-summary','frontier-paired','frontier-early','frontier-mechanisms','frontier-crossings',
      'frontier-validation','frontier-losses','frontier-days','frontier-budgets','frontier-matched',
      'weekly','weekly-early','weekly-crossings','weekly-mechanisms','weekly-validation','weekly-paired',
      'camps','camps-hourly','camps-activity','camps-cross','camps-families','camps-losses',
      'camps-risks','camps-timing','access', 'access-hourly', 'access-effort', 'access-losses', 'access-risks',
      'access-validation', 'access-families', 'access-closed', 'access-sensitivity', 'recovery','follow','pulse','annual','paired','summary','endpoints','last-wolves'],
    'stewardship': ['annual','paired','periods','endpoints','births','losses','wolves','diagnostic','sensitivity'],
    'lean-years': ['annual','paired','periods','endpoints','births','losses'],
    'winter-access': ['annual','paired','endpoints','losses','seasons','harvest','replay','fishing','meals','meal-rates'],
    cooperation: ['annual','paired','endpoints'],
    range: ['annual','paired','routes','access','seasonal','losses','mobility','opening','fasting','peers','field'],
    community: ['census', 'islands', 'comparisons', 'requests', 'encounters', 'branches', 'periods'],
    generations: ['census', 'islands', 'comparisons', 'training', 'requests', 'checkpoints', 'island-9437', 'choices', 'designs'],
    dynasties: ['census', 'lines', 'people', 'timeline'],
    survival: ['annual', 'hunger', 'lineage', 'worlds'],
    exchange: ['hunger', 'lineage', 'worlds'],
    refuge: ['worlds'],
    'seasonal-trials': ['annual', 'paired', 'march', 'lessons', 'sensitivity', 'months', 'losses'],
    'resilience-trials': ['annual', 'paired', 'sensitivity', 'hourly', 'overnight', 'unbounded', 'recovery-year', 'river',
      ...(existsSync(join(root, '../docs/resilience-trials/high-strain.csv')) ? ['high-strain'] : [])],
  }).flatMap(([study, files]) => [
    [`docs/${study}/index.html`, 'text/html'],
    [`docs/${study}/README.md`, 'text/plain'],
    ...files.map(file => [`docs/${study}/${file}.csv`, 'text/csv']),
  ]),
  ['docs/wildlands/index.html','text/html'],
  ['docs/wildlands/README.md','text/plain'],
  ['docs/wildlands/census.ndjson','application/x-ndjson'],
  ['docs/wildlands/island.json','application/json'],
  ['docs/wildlands/year25.json','application/json'],
  ['docs/herds/index.html','text/html'],
  ['docs/herds/README.md','text/plain'],
  ['docs/herds/census.ndjson','application/x-ndjson'],
  ['docs/herds/validation.ndjson','application/x-ndjson'],
  ['docs/herds/windows.ndjson','application/x-ndjson'],
  ['docs/herds/year25.json','application/json'],
  ['docs/access/index.html','text/html'],
  ['docs/access/README.md','text/plain'],
  ['docs/access/census.ndjson','application/x-ndjson'],
  ['docs/access/browse.ndjson','application/x-ndjson'],
  ['docs/access/continued.ndjson','application/x-ndjson'],
  ['docs/access/year50.json','application/json'],
  ['docs/access/year25.json','application/json'],
  ['docs/networks/last-packs.ndjson','application/x-ndjson'],
  ['docs/networks/year50.json','application/json'],
  ['docs/networks/index.html','text/html'],
  ['docs/networks/README.md','text/plain'],
  ['docs/networks/isolates.ndjson','application/x-ndjson'],
  ['docs/networks/islands.ndjson','application/x-ndjson'],
  ['docs/seasons/index.html','text/html'],
  ['docs/seasons/README.md','text/plain'],
  ['docs/seasons/year100.json','application/json'],
  ['docs/seasons/observations.ndjson','application/x-ndjson'],
  ['docs/annual/index.html','text/html'],
  ['docs/annual/year100.json', 'application/json'],
  ['docs/annual/README.md','text/plain'],
  ['docs/annual/observations.ndjson','application/x-ndjson'],
  ['docs/field-data/index.html', 'text/html'],
  ['docs/field-data/README.md', 'text/plain'],
  ['docs/field-data/observations.ndjson', 'application/x-ndjson'],
  ['docs/field-data/summary.json', 'application/json'],
  ['docs/field-data/year500.json', 'application/json'],
  ['docs/calories/index.html', 'text/html'],
  ['docs/calories/summary.json', 'application/json'],
  ['docs/calories/README.md', 'text/plain'],
  ['docs/calories/controls.ndjson', 'application/x-ndjson'],
  ...['annual', 'camps', 'islands', 'hunger'].map(n => ['docs/calories/' + n + '.csv', 'text/csv']),
  ['docs/living-knowledge.html', 'text/html'],
  ['docs/living-knowledge.ndjson', 'application/x-ndjson'],
  ['docs/work-century.html', 'text/html'],
  ['docs/work-century.ndjson', 'application/x-ndjson'],
  ['docs/work.md', 'text/plain'],
  ['docs/communities.ndjson', 'application/x-ndjson'],
  ['docs/communities.md', 'text/plain'],
  ['docs/benchmarks.json', 'application/json'],
  ['docs/paired.json', 'application/json'],
  ['docs/island-controls.csv', 'text/csv'],
])
const read = (name) => readFileSync(join(root, /^(docs|src)\//.test(name) ? '..' : '.', name))
const basePolicy =
  "default-src 'none'; script-src 'self'; style-src 'self'; frame-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; frame-ancestors 'self'; form-action 'self'; object-src 'none'"
const sandboxPolicy =
  "sandbox allow-scripts allow-downloads; default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"

async function payload(req) {
  if (req.headers['content-type'] !== 'application/json') throw new RequestError(415, 'Expected JSON.')
  let size = 0
  const parts = []
  for await (const chunk of req) {
    if ((size += chunk.length) > 8192) throw new RequestError(413, 'Request too large.')
    parts.push(chunk)
  }
  try {
    return JSON.parse(Buffer.concat(parts))
  } catch {
    throw new RequestError(400, 'Invalid JSON.')
  }
}

// A copy can run freely, but cannot spend server resources, overwrite a
// background run or leak a previous player's browser saves to a new login.
const guestSlots = {
  nature: /^genesis-nature-v1-[0-3]$/,
  fate: /^(?:genesis-fate-v1-[0-3]|genesis-challenge-v1-[0-9a-f-]{36})$/,
  ideas: /^genesis-ideas-v1-[0-3]$/,
  seasons: /^genesis-seasons-v1-[0-3]$/,
  annual: /^genesis-annual-v1-[0-3]$/,
  persistence: new RegExp('^genesis-persistence-v1-(?:(' + annualSeeds.join('|') + ')-(' + annualVariants.join('|') +
    ')|(' + studySeeds.join('|') + ')-(A|B|R|C|D|E|F|Q|S|H|T|W|L|P|J|K|V|X|Y|Z|AA|AB|AC|AD|combined|' + [...allLimitArms, ...studyVariants, ...seasonalVariants, ...Object.keys(hourlyVariants), ...Object.keys(riverVariants)].join('|') + '))-[0-3]$'),
  fieldwork: /^genesis-fieldwork-v1-[0-3]$/,
  calories: /^genesis-calories-v1-[0-3]$/,
}
export function viewer(copy, language, allowed = /^genesis-en-v7-[0-3]$/, native=false) {
  if (!['en', 'ru', 'zh', 'ko'].includes(language)) language = 'en'
  const data = copy ? JSON.stringify(JSON.stringify(copy)).replaceAll('<', '\\u003c') : 'null'
  // The isolated guest trial can hold its own slots and decision log only
  // until the iframe loads another page. No browser storage is shared.
  const start = `<script>(()=>{const memory=new Map(),localStorage={
    getItem:k=>memory.get(k)??null,
    setItem:(k,v)=>{
      if(k!=='evosim-language' && !${allowed}.test(k))throw Error('Persistent storage unavailable');
      memory.set(k,String(v))
    },
    removeItem:k=>memory.delete(k)
  },indexedDB=undefined;
  memory.set('evosim-language', ${JSON.stringify(language)});
  if(${!!native})memory.set('evosim-native','1');
  const checkpoint=${data};
  if(checkpoint)memory.set('genesis-en-v7-0',checkpoint);
  `
  return (
    readFileSync(join(root, '../Genesis.html'), 'utf8')
      // The guest trial is launched directly. Keep the offline setup controls hidden.
      .replace(
        '</head>',
        '<style>[data-step="fateQuick"],#playMode option[value="challenge"]{display:none!important}</style></head>',
      )
      .replace('<script>', () => start)
      .replace('</script>', '\n})();</script>')
  )
}

export function application({ dir, production = false, journal = false } = {}) {
  const agents = watchAgents()
  const demo = demoReader(dir)
  const db = database(dir)
  const storage = journal ? connectJournal() : null
  const { wake, close, flush } = scheduler(db, undefined, storage)
  const handle = api(db, wake, production, storage, flush)
  const request = async (req, res) => {
    const send = (status, content, type = 'application/json') => {
      res.statusCode = status
      res.setHeader('Content-Type', type + (type.startsWith('image/') ? '' : '; charset=utf-8'))
      res.end(
        typeof content === 'object' && !Buffer.isBuffer(content) ? JSON.stringify(content) : content,
      )
    }
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('Content-Security-Policy', basePolicy)
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    try {
      const { method, headers } = req
      const host = headers.host || ''
      if (
        production
          ? !['evosim.ai', 'evosim.dev'].includes(host) || headers['x-forwarded-proto'] !== 'https'
          : !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
      )
        throw new RequestError(400, 'Invalid host.')
      const path = req.url.split('?')[0]
      const params = new URLSearchParams(req.url.slice(path.length))
      if (!['GET', 'HEAD', 'POST'].includes(method))
        throw new RequestError(405, 'Method not supported.')
      const post = method === 'POST'
      const ip = production ? headers['x-real-ip'] || 'unknown' : req.socket.remoteAddress
      const origin = (production ? 'https://' : 'http://') + host
      if (post && headers.origin !== origin)
        throw new RequestError(403, 'Check the site address and try again.')
      if (path.startsWith('/api/')) {
        const result = await handle({
          method,
          path,
          query:params,
          body: post ? await payload(req) : undefined,
          ip,
          cookie: headers.cookie,
          setCookie: (value) => res.setHeader('Set-Cookie', value),
        })
        if (path === '/api/me') {
          const trial = demo()
          if (trial) result.gemini = { decisions: trial.decisions, learned: trial.learned }
        }
        if (result.compressed) {
          res.setHeader('Content-Disposition', 'attachment; filename="evosim-checkpoint.json"')
          return send(200, snapshot(result.compressed, result.lane))
        }
        return send(200, result)
      }
      if (post) throw new RequestError(405, 'Method not supported.')
      if (path === '/health') return send(200, { ok: true, release })
      if (path === '/' || (!production && path === '/dev')) {
        const dev = host === 'evosim.dev' || path === '/dev'
        const other = production
          ? dev
            ? 'https://evosim.ai'
            : 'https://evosim.dev'
          : dev
            ? '/'
            : '/dev'
        return send(
          200,
          `<!doctype html><html lang="en" data-mode="${dev ? 'dev' : 'ai'}" data-other="${other}">
        <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
        <title>EvoSim · ${dev ? 'Research notebook' : 'Early human life and evolution in 3D'}</title>
        <meta name="description" content="Explore a 3D simulation of early human life and evolution. Follow hunter-gatherers in the Late Pleistocene, rewind a hunt or trace a family across generations.">
        <link rel="icon" href="/island.svg"><link rel="stylesheet" href="/site.css">
        <body><div id="app"><noscript>Enable JavaScript to run EvoSim.</noscript></div>
        <script type="module" src="/app.js"></script></body></html>`,
          'text/html',
        )
      }
      if (whitelist.has(path.slice(1)) && path.startsWith('/')) {
        const name = path.slice(1)
        if (name.endsWith('.html')) {
          res.setHeader('Content-Security-Policy', sandboxPolicy)
          // The sandbox only allows inline scripts. Bundle the fixed local
          // observations into these reports without changing that policy.
          const series = ['persistence','pressure', 'habitat', 'chain', 'trophic', 'bottlenecks', 'recovery', 'passage', 'field-trial', 'winter-balance', 'foraging-returns', 'food-access', 'shortfalls', 'winter-diet', 'river-food', 'stewardship', 'lean-years', 'winter-access', 'cooperation', 'range', 'exchange', 'refuge', 'founders', 'fieldcraft', 'annual-persistence', 'island-trials', 'seasonal-trials', 'resilience-trials'].some(study => name === 'docs/' + study + '/index.html')
            ? read(name.replace('index.html', 'series.js')).toString()
            : null
          const html = read(name).toString()
            .replace('<script src="reader.js"></script>', tag => name.startsWith('docs/winter-access/')
              ? '<script>' + read('docs/winter-access/reader.js').toString().replace(/<\/script/gi, '<\\/script') + '</script>'
              : tag)
            .replace('<script src="series.js"></script>', tag => series
              ? '<script>' + series.replace(/<\/script/gi, '<\\/script') + '</script>'
              : tag)
            .replaceAll('../../Genesis.html', '/view/demo')
            .replace('../Genesis.html','/view/demo')
            .replace('../Wildlife.html','/view/demo')
            .replace('../Discoveries.html', '/view/demo?launch=ideas')
            .replace('../../Seasons.html', '/view/demo?launch=seasons')
            .replace('../../Annual.html', '/view/demo?launch=annual')
            .replace('../../Fieldwork.html', '/view/demo?launch=fieldwork')
            .replace('../../Calories.html', '/view/demo?launch=calories')
            .replace('../Research.html', '/')
          return send(200, html, 'text/html')
        }
        return send(200, read(name), whitelist.get(name))
      }
      const show = /^\/view\/([a-f0-9-]{36})\/(snapshot|rival)$/.exec(path)
      if (show || path === '/view/demo') {
        const launch = params.get('launch')
        const slots = Object.hasOwn(guestSlots, launch) ? guestSlots[launch] : undefined
        if ((slots && show) || (launch === 'fate' && host === 'evosim.dev'))
          throw new RequestError(404, 'Page not found.')
        let copy
        if (launch === 'gemini') {
          if (show || !(copy = demo()?.snapshot)) throw new RequestError(404, 'Experiment unavailable.')
        }
        if (show) {
          const result = await handle({
            method: 'GET',
            query:params,
            viewer:true,
            path: '/api/worlds/' + show[1] + '/' + show[2],
            ip,
            cookie: headers.cookie,
          })
          copy = snapshot(result.compressed, result.lane)
          if (result.scene) {
            const { event, reports, prior } = result.scene
            if (prior) {
              const { replay, ...point } = snapshot(prior, result.lane)
              copy.replayPoint = point
            }
            copy.playback = { event, reports:reports.filter(e=>!['seasonal','arrival'].includes(e.type)) }
          }
        }
        res.setHeader('Content-Security-Policy', sandboxPolicy)
        return send(200, viewer(copy, params.get('lang'), slots, !show && (!launch || launch==='watch'||launch==='mammoths') && host!=='evosim.dev'), 'text/html')
      }
      throw new RequestError(404, 'Page not found.')
    } catch (error) {
      if (error instanceof RequestError) return send(error.status, { error: error.message })
      console.error('Request error', error.code || error.name)
      return send(500, { error: 'Unable to complete the request.' })
    }
  }
  let stopWatch
  return {
    request,
    server(){
      const server=createServer({requestTimeout:15000,headersTimeout:10000},request)
      stopWatch=attachWatch(server,agents,production)
      return server
    },
    async close() {
      stopWatch?.()
      await agents.close()
      await close()
      db.close()
    },
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.umask(0o077)
  const production = process.env.NODE_ENV === 'production'
  if (production && !process.env.EVOSIM_DATA) throw Error('Set EVOSIM_DATA')
  const app = application({ dir: process.env.EVOSIM_DATA || join(root, '.data'), production, journal: process.env.EVOSIM_EVENTS === '1' })
  const server = app.server()
  server.listen(Number(process.env.PORT || 8080), '127.0.0.1', () =>
    console.log('EvoSim ready on loopback', server.address().port, release),
  )
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.once(signal, () => {server.close(); void app.close()})
}
