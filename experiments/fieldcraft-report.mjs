// Convert the individual JSONL runs into a checked census series and plot.
// node experiments/fieldcraft-report.mjs /path/to/observations docs/fieldcraft
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const [input, output] = process.argv.slice(2)
assert.ok(input && output, 'Specify the observation and report directories')
const read = file => readFileSync(file,'utf8').trim().split('\n')
const [header,...published] = read(new URL('../docs/camp-survival/annual.csv',import.meta.url))
const baseline = new Map()
const fields = header.split(',')
for (const line of published) {
  const values = line.split(',')
  const row = Object.fromEntries(fields.map((f,i)=>[f,values[i]]))
  if (row.run==='B') baseline.set([row.preset,row.seed,row.year].join(),row)
}
const selections = {
  calibrated:['control','tracking','reports','team','outposts','seasonal','combined'],
  watch:['control','combined'],
  physical:['control','team','seasonal','combined'],
}
const rows = [], panels = []
let compared = 0
for (const [preset,arms] of Object.entries(selections)) {
  for (const seed of [6648,731]) {
    const panel = {preset,seed}
    for (const trial of arms) {
      const file = join(input,[preset,seed,trial].join('-')+'.jsonl')
      const series = read(file).map(s=>JSON.parse(s))
      assert.equal(series.length,preset==='watch'?26:201,file)
      panel[trial]=series
      for (const [year,r] of series.entries()) {
        assert.deepEqual([r.preset,r.seed,r.trial,r.year],[preset,seed,trial,year])
        assert.equal(r.people,72+r.births-r.deaths)
        assert.ok(r.people>=r.occupied && r.deaths>=r.hunger && r.nights<=r.outposts)
        assert.ok(r.trips>=r.fieldTrips && r.returnHours>=r.trips)
        assert.ok(r.extinct<=year*1152 && r.lastBirth<=year*1152)
        assert.equal(!!r.extinct,r.people===0)
        if (year) {
          const prev=series[year-1]
          for(const k of ['births','deaths','hunger','personHours','kills','trips','meat','moves','outposts'])
            assert.ok(r[k]>=prev[k],file+' '+year+' '+k)
        }
        if (trial==='control' && preset!=='physical') {
          const prior=baseline.get([preset,seed,year].join())
          for(const key of ['people','animals','wolves','births','deaths','hunger','personHours','trips','kills','returnHours','meat']){
            const column={kills:'hunts',returnHours:'loadedHours',meat:preset==='watch'?'watchMeat':'meatKcal'}[key]??key
            assert.equal(r[key],Number(prior[column]),file+' '+year+' '+key)
          }
          compared++
        }
        const {meat,...census}=r
        rows.push({...census,meatKcal:preset==='watch'?'':meat,meatUnits:preset==='watch'?meat:''})
      }
      const r=series.at(-1)
      console.log(preset,seed,trial,...[25,50,100,150,200].map(y=>series[y]?.people??'-'),
        'pairs',r.pairs,'last',Math.ceil(r.lastBirth/1152),'empty',Math.ceil(r.extinct/1152),
        'hunger',r.hunger,(r.hunger*1152000/r.personHours).toFixed(2),
        'meat/day',(r.meat*24/r.personHours).toFixed(3),'wolves',r.wolves)
    }
    if(preset!=='watch') panels.push(panel)
  }
}
assert.equal(compared,454)
assert.equal(rows.length,4526)
mkdirSync(output,{recursive:true})
const keys=Object.keys(rows[0])
writeFileSync(join(output,'annual.csv'),[keys.join(),...rows.map(r=>keys.map(k=>r[k]).join())].join('\n')+'\n')

// Matched axes and census times. Draw zeroes after extinction.
const lines=[
  ['control','Previous rules','#854547'],
  ['seasonal','Team hunting + moves','#21659c'],
  ['combined','Team hunting + moves + shelters','#027456'],
]
const max=Math.ceil(Math.max(...panels.flatMap(p=>lines.flatMap(([k])=>p[k].map(r=>r.people))))/20)*20
const svg=[
  '<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="740" viewBox="0 0 1120 740" role="img" aria-labelledby="title description">',
  '<title id="title">Residents over 200 short years by island and scenario</title>',
  '<desc id="description">Yearly head counts for two islands. The upper row shows the game with crystals and the lower row repeats the comparisons with crystals disabled. Full results are in annual.csv.</desc>',
  '<rect width="1120" height="740" rx="18" fill="#faf8ef"/>',
  '<g font-family="Helvetica,Arial,sans-serif" fill="#173733">',
  '<text x="54" y="48" font-weight="bold" font-size="26">How many people remain after 200 short years?</text>',
  '<text x="54" y="77" font-size="16">Each island starts with 72 people in six camps. All scenarios keep wildlife wary of occupied camps.</text>',
]
for(const [i,[,name,color]] of lines.entries()) {
  const x=[55,300,630][i]
  svg.push(`<path d="M${x},111 h36" stroke="${color}" stroke-width="3"/><text x="${x+48}" y="116" font-size="16">${name}</text>`)
}
for(const [i,p] of panels.entries()){
  const x=72+(i%2)*534,y=190+Math.floor(i/2)*274, width=462,height=183
  svg.push(`<g transform="translate(${x},${y})" font-size="14">`,
    `<text x="0" y="-19" font-size="18" font-weight="bold">Island ${p.seed} · ${p.preset==='physical'?'crystals off':'crystals on'}</text>`)
  for(let n=0;n<=max;n+=20){
    const v=height-n*height/max
    svg.push(`<path d="M0,${v}h${width}" stroke="#d7ddce"/><text x="-11" y="${v+5}" text-anchor="end">${n}</text>`)
  }
  for(const year of [0,50,100,150,200]){
    svg.push(`<text x="${width*year/200}" y="${height+23}" text-anchor="middle">${year}</text>`)
  }
  for(const [k,,color] of lines){
    const points=p[k].map(r=>(r.year*width/200).toFixed(2)+','+(height-r.people*height/max).toFixed(2))
    svg.push(`<polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="2.25" stroke-linejoin="round"/>`)
  }
  svg.push('</g>')
}
svg.push('<text x="54" y="713" font-size="15">Residents at each yearly census · 48 days per year · Two seeds per treatment · EvoSim</text>','</g></svg>')
writeFileSync(join(output,'population.svg'),svg.join('\n')+'\n')

// The static reader works offline. The server embeds this same data in its
// sandboxed report, which cannot fetch a CSV with a separate request.
const plots={}
for(const row of rows) {
  const panel=((plots[row.preset]??={})[row.seed]??={})[row.trial]??={}
  for(const name of ['people','occupied','pairs','births','hunger','trips','moves','wolves','personHours','meat'])
    (panel[name]??=[]).push(name==='meat'?row.preset==='watch'?row.meatUnits:row.meatKcal:row[name])
}
writeFileSync(join(output,'series.js'),'const observations = '+JSON.stringify(plots)+'\n')
