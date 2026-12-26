// Fixed-size library rows. Retain every committed observation separately,
// including peaks between the overview chart's samples.
export function recordQuarters(db,game,samples,before,ms){
  const put=db.prepare('INSERT INTO census(game,quarter,sample,ms) VALUES(?,?,?,?)')
  if(!game.elapsed)put.run(game.id,0,JSON.stringify(before),0)
  samples.forEach((s,i)=>put.run(game.id,game.elapsed+i+1,JSON.stringify(s),ms))
}

export function quarterPage(db,id,after,limit=500){
  return db.prepare('SELECT quarter,sample FROM census WHERE game=? AND quarter>? ORDER BY quarter LIMIT ?')
    .all(id,after,limit).map(r=>[r.quarter,JSON.parse(r.sample)])
}

export function report(db,game){
  if(game.target<=200 || !game.elapsed)return game
  const cost=db.prepare('SELECT avg(ms) mean FROM (SELECT ms FROM census WHERE game=? AND quarter>0 ORDER BY quarter DESC LIMIT 16)').get(game.id)
  if(!cost.mean)return game
  const stride=Math.ceil(game.elapsed/320)
  const rows=db.prepare('SELECT quarter,sample FROM census WHERE game=? AND (quarter%?=0 OR quarter=?) ORDER BY quarter')
    .all(game.id,stride,game.elapsed)
  // The maximum can fall between chart samples. Preserve the peak itself
  // and stop the population chart at extinction, without truncating the CSV.
  const summary=game.series[0].map((_,lane)=>{
    const row=db.prepare(`SELECT max(json_extract(sample,'$[${lane}].population')) peak,
      min(CASE WHEN json_extract(sample,'$[${lane}].population')=0 THEN quarter END) firstEmpty,
      max(json_extract(sample,'$[${lane}].generation')) generations FROM census WHERE game=?`).get(game.id)
    return {...row}
  })
  const end=Math.max(...summary.map(s=>s.firstEmpty??game.elapsed))
  const interval=Math.max(1,Math.ceil(end/320))
  const peaks=summary.map(({peak},lane)=>db.prepare(
    `SELECT min(quarter) q FROM census WHERE game=? AND json_extract(sample,'$[${lane}].population')=?`
  ).get(game.id,peak).q)
  const population=db.prepare(`SELECT quarter,sample FROM census WHERE game=? AND quarter<=?
    AND (quarter%?=0 OR quarter IN (?,?,?)) ORDER BY quarter`)
    .all(game.id,end,interval,end,peaks[0],peaks[1]??0)
    .map(r=>[r.quarter,JSON.parse(r.sample).map(l=>l.population)])
  return {...game,series:rows.map(r=>JSON.parse(r.sample)),report:{
    stride,summary,population,quarterMs:cost.mean,remainingMs:Math.round(cost.mean*(game.target-game.elapsed))
  }}
}
