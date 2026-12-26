// The first three entries remain total plant, meat and fish kcal.
// Optional integer subsets travel inside the same JSON array. Do not sum
// them a second time. Unclassified remainders are fresh fruit, meat, fish.
// See docs/seasonal-storage.md for the scenario, evidence and assumptions.
const ROOT = 3, NUT = 4, SEED = 5, DRY_MEAT = 6, DRY_FRUIT = 7, DRY_FISH = 8
const crop = [0, 0, 0, ROOT, 0, NUT, 0, 0, NUT, 0, ROOT, 0, ROOT, SEED, NUT]

export function classify(stock, kind) {
  if (stock.length === 3) {
    stock.push(0, 0, 0, 0, 0, 0)
    if (crop[kind]) stock[crop[kind]] = stock[0]
  }
  return stock
}

export function startStorage(w) {
  if (!w.foraging?.storage) return
  // The starting plant ration has no species record. Treat it as roots.
  for (const {diet} of w.tribes) {
    classify(diet.stock, 3)
    diet.stock[DRY_MEAT] = diet.dried || 0
  }
  for (const a of (w.region ?? w.provisioning).caches) {
    if (a.stock.length === 3) markPreserved(classify(a.stock))
  }
}

function markPreserved(stock) {
  stock[DRY_MEAT] = stock[1]
  stock[DRY_FISH] = stock[2]
  stock[DRY_FRUIT] = stock[0] - stock[ROOT] - stock[NUT] - stock[SEED]
}

// In V, index 9 is a subset of nut kcal from acorns. Keep the integer
// remainder with the source across meals, transfers, processing and decay.
function removeAcorns(stock,n){
  if(!stock[9] || !n)return 0
  const moved=Math.round(stock[9]*n/stock[NUT])
  stock[9]-=moved
  return moved
}

// Called AFTER the three totals have been drawn. Use fresh food first
// within each category. Keep the longest-lived items in reserve.
export function splitStorage(stock, out) {
  classify(out)
  let remaining = stock[0]
  for (const i of [SEED, NUT, DRY_FRUIT, ROOT]) {
    const moved = Math.max(0, stock[i] - remaining)
    if(i===NUT && stock.length>9)out[9]=removeAcorns(stock,moved)
    out[i] = moved
    stock[i] -= moved
    remaining -= stock[i]
  }
  out[DRY_MEAT] = Math.max(0, stock[DRY_MEAT] - stock[1])
  out[DRY_FISH] = Math.max(0, stock[DRY_FISH] - stock[2])
  stock[DRY_MEAT] -= out[DRY_MEAT]
  stock[DRY_FISH] -= out[DRY_FISH]
}

// Preserved lots have no individual date stamps. Prioritize by current
// proportional decay hazard. Keep nested acorns inside the nut balance.
export function drawPerishable(stock,amount,lives){
  const out=classify([0,0,0])
  let left=Math.max(0,Math.round(amount))
  for(const tag of [0,1,2,3,4,5,6,7,8].sort((a,b)=>lives[a]-lives[b])){
    if(!left)break
    const category=tag<3?tag:tag===DRY_MEAT?1:tag===DRY_FISH?2:0
    const available=tag===0?stock[0]-stock[3]-stock[4]-stock[5]-stock[7]:
      tag===1?stock[1]-stock[6]:tag===2?stock[2]-stock[8]:stock[tag]
    const n=Math.min(left,available)
    if(!n)continue
    if(tag===NUT && stock.length>9)out[9]=removeAcorns(stock,n)
    if(tag>=3){stock[tag]-=n;out[tag]+=n}
    stock[category]-=n
    out[category]+=n
    left-=n
  }
  return out
}

// The camp and the cache pay a processing loss on new material. There is
// no second drying charge when previously dried food goes back in storage.
export function packStorage(food, cache, waste, stores) {
  const loss = [
    Math.ceil((food[0] - food[ROOT] - food[NUT] - food[SEED] - food[DRY_FRUIT]) * 0.1),
    Math.ceil((food[1] - food[DRY_MEAT]) * 0.1),
    Math.ceil((food[2] - food[DRY_FISH]) * 0.1),
  ]
  for (let i = ROOT; i <= SEED; i++) {
    const n = Math.ceil(food[i] * 0.1)
    if(i===NUT)removeAcorns(food,n)
    food[i] -= n
    loss[0] += n
  }
  for (let i = 0; i < 3; i++) {
    food[i] -= loss[i]
    waste[i] += loss[i]
    stores.processed += loss[i]
    stores.saved += food[i]
  }
  markPreserved(food)
  classify(cache)
  if(food.length>9)cache[9]??=0
  for (let i = 0; i < food.length; i++) cache[i] += food[i]
}

// Effective half-lives in days at a reference exposure. Weather and the
// existing seasonal spoilage schedule scale the daily hazard. Small traces
// clear with ceil, as in the original caches.
const campDays = [3, 2, 1, 18, 80, 100, 35, 21, 21]
const cacheDays = [3, 2, 1, 55, 160, 180, 60, 35, 35]
export function decayStorage(stock, exposure, cached = false, frozen = false, profile) {
  const lives = profile ?? (cached ? cacheDays : campDays)
  const factor = -Math.LN2 * Math.max(0, exposure)
  const lost = [stock[0] - stock[ROOT] - stock[NUT] - stock[SEED] - stock[DRY_FRUIT],
    stock[1] - stock[DRY_MEAT], stock[2] - stock[DRY_FISH]]
  // The optional cold-storage window affects only fresh meat and fish.
  for (let i = 0; i < 3; i++) {
    const exposureFactor=frozen && i>0 ? .25 : 1
    lost[i]=Math.ceil(-lost[i]*Math.expm1(exposureFactor*factor/lives[i]))
  }
  for (let i = ROOT; i <= DRY_FISH; i++) {
    if (!stock[i]) continue
    const n = Math.ceil(-stock[i] * Math.expm1(factor / lives[i]))
    if(i===NUT)removeAcorns(stock,n)
    stock[i] -= n
    lost[i === DRY_MEAT ? 1 : i === DRY_FISH ? 2 : 0] += n
  }
  for (let i = 0; i < 3; i++) stock[i] -= lost[i]
  return lost
}
