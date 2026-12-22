// Aggregate hourly experiment counters without re-running the simulation.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [, , source, target] = process.argv
assert.ok(source && target, 'Specify the observation and report directories')
const panels = [], rows = []
for (const preset of ['watch','calibrated']) {
  for (const seed of [6648,731]) {
    const calibrated = preset === 'calibrated'
    const panel = { preset, seed }
    for (const run of ['A','B','delayed']) {
      const delayed = run === 'delayed'
      // The switch has no effect on any initial position or decision here.
      if (delayed && !calibrated && seed === 6648) continue
      const arm = delayed ? 'B' : run
      const file = (delayed ? 'delayed-' : '') + (calibrated ? 'calibrated-' : '') + seed + '-' + arm + '.ndjson'
      const series = readFileSync(join(source,file),'utf8').trim().split('\n').map(line => JSON.parse(line))
      assert.equal(series.length,201,file)
      panel[run] = series
      for (const [year,r] of series.entries()) {
        assert.deepEqual([r.seed,r.arm,!!r.delayed,r.year],[seed,arm,delayed,year],file)
        assert.equal(r.people,72+r.births-r.deaths)
        assert.equal(r.deaths,Object.values(r.causes).reduce((a,b) => a+b,0))
        assert.ok(r.low <= r.people && r.people <= r.high && r.camps <= r.people)
        assert.ok(r.trips <= r.loadedHours && r.oneHour <= r.trips && r.hungryDays <= r.monitored)
        if (year) {
          const prev = series[year-1]
          assert.ok(r.personHours-prev.personHours >= 1152*r.low && r.personHours-prev.personHours <= 1152*r.high)
          for (const k of ['births','deaths','hunts','loadedHours','trips','hungryDays','monitored'])
            assert.ok(r[k] >= prev[k],file+' '+k+' '+year)
          if (prev.people === 0) assert.equal(r.people,0)
        }
        const count = key => r.causes[key] ?? 0
        const deaths = {
          hunger:count('Hunger'), thirst:count('Thirst'), background:count('Background mortality'),
          fever:count('Fever'), injuryExposure:count('Injury or exposure'),
          bear:count('Brown bear attack'), wolf:count('Gray wolf attack'),
          clash:Object.keys(r.causes).filter(k => k.startsWith('Clash with ')).reduce((n,k) => n+count(k),0),
        }
        const other = r.deaths-Object.values(deaths).reduce((a,b) => a+b,0)
        rows.push({
          preset,seed,run,year,people:r.people,camps:r.camps,animals:r.animals,wolves:r.wolves,
          births:r.births,deaths:r.deaths,...deaths,other,personHours:r.personHours,
          low:r.low,lowHour:r.lowAt,peak:r.high,peakHour:r.highAt,
          campDays:r.monitored,hungryDays:r.hungryDays,leanDays:r.leanDays,
          hunts:r.hunts,trips:r.trips,loadedHours:r.loadedHours,oneHour:r.oneHour,
          watchPlants:calibrated ? '' : r.fruit,watchMeat:calibrated ? '' : r.meat,watchFish:calibrated ? '' : r.fish,
          plantKcal:r.deliveredKcal?.[0],meatKcal:r.deliveredKcal?.[1],fishKcal:r.deliveredKcal?.[2],
          atePlantKcal:r.eatenKcal?.[0],ateMeatKcal:r.eatenKcal?.[1],ateFishKcal:r.eatenKcal?.[2],
          expenseKcal:r.expenseKcal,pairs:r.pairs,pregnancies:r.pregnancies,
        })
      }
    }
    panels.push(panel)
  }
}
mkdirSync(target,{recursive:true})
const csv = [Object.keys(rows[0]),...rows.map(row => Object.values(row))]
writeFileSync(join(target,'annual.csv'),csv.map(line => line.join(',')+'\n').join(''))

const ink = '#142e3a', mute = '#506472', a = '#9b4b22', b = '#007769'
const text = (x,y,label,size=16,color=ink,weight=400,anchor='start') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${weight}" text-anchor="${anchor}">${label}</text>`
const line = (x,y,x2,y2,stroke='#dce4e1',width=1,dash='none') =>
  `<path d="M${x} ${y}L${x2} ${y2}" stroke="${stroke}" stroke-width="${width}" stroke-dasharray="${dash}"/>`
const svg = [
  '<svg xmlns="http://www.w3.org/2000/svg" width="1140" height="812" viewBox="0 0 1140 812" font-family="Helvetica Neue,Arial,sans-serif">',
  '<title>People alive at each annual census over 200 short years</title>',
  '<desc>Old rules in dashed rust. Wildlife avoidance in solid teal. Each pair starts with 72 people.</desc>',
  '<rect width="1140" height="812" fill="#f3f6f3"/>',
  text(38,39,'EVOSIM    /    POPULATION STUDY',15,b,700),
  text(36,85,'People alive over 200 short years',33,ink,700),
  line(694,49,736,49,a,3,'7 4'),text(748,55,'A    Previous rules',17,a,600),
  line(694,78,736,78,b,3),text(748,84,'B    Wildlife avoids occupied camps',17,b,600),
]
for (const [i,panel] of panels.entries()) {
  const x = 36+(i%2)*544, y = 116+318*Math.floor(i/2)
  const max = Math.max(...panels.filter(p => p.preset === panel.preset).flatMap(p => [...p.A,...p.B].map(r => r.people)))
  const scale = 40*Math.ceil(max/40)
  const X = year => x+57+year*2.2, Y = n => y+252-178*n/scale
  const label = panel.preset === 'watch' ? 'Watch' : 'Calibrated'
  svg.push(`<rect x="${x}" y="${y}" width="524" height="300" fill="white" rx="14"/>`,
    text(x+21,y+37,label+'   /   '+panel.seed,20,ink,700),
    text(x+351,y+36,'Year 200',15,mute,400,'end'),
    text(x+420,y+36,'A  '+panel.A.at(-1).people,17,a,700,'end'),
    text(x+500,y+36,'B  '+panel.B.at(-1).people,17,b,700,'end'))
  for (let j=0;j<=4;j++) {
    const n = j*scale/4
    svg.push(line(X(0),Y(n),X(200),Y(n)),text(x+44,Y(n)+5,n,14,mute,400,'end'),
      text(X(50*j),y+279,50*j,14,mute,400,'middle'))
  }
  for (const arm of ['A','B']) {
    const pts = panel[arm].map(r => X(r.year).toFixed(1)+','+Y(r.people).toFixed(1))
    svg.push(`<polyline fill="none" stroke="${arm==='A'?a:b}" stroke-width="2.6" stroke-linejoin="round" stroke-dasharray="${arm==='A'?'7 3':'none'}" points="${pts.join(' ')}"/>`)
  }
}
svg.push(text(38,784,'72 founders per world   /   48 days per year   /   Each row uses a shared population scale. The horizontal axis shows elapsed years.',16,mute),'</svg>')
writeFileSync(join(target,'population.svg'),svg.join('\n')+'\n')
