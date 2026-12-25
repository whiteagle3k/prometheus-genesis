import { updateDiet, winterPlan, observeWinter } from './winterDiet.js'
// A resident can know today's stores and past deliveries. Tomorrow's
// weather, future harvests and distant cache inventories stay unobserved.
import { clamp } from './island.js'
import { dayFood, totalKcal } from './nutrition.js'
import { DAY, month } from './species.js'

export const dailyDemand = c => Math.max(1,c.size)*(c.outlook?.perPerson ?? dayFood)
export const forecast = (w,c) => totalKcal(c.diet.stock)/dailyDemand(c)
export function onSiteDays(w,c) {
  const local=w.region.caches.find(a=>a.owner===c.id && a.x===c.x && a.z===c.z)
  return forecast(w,c)+(local ? totalKcal(local.stock)/dailyDemand(c) : 0)
}
export function riskDays(w,c) {
  return Math.max(0, onSiteDays(w,c)-(c.outlook?.gap ?? 0))
}

export function updateOutlook(w) {
  for (const c of w.tribes) {
    if (!c.size || c.closed!=null) continue
    const expense=c.diet.expense, delivered=totalKcal(c.diet.delivered)
    const f=c.outlook ??= {at:w.time,perPerson:dayFood,expense,delivered,
      month:month(w.time,w),observations:[],harvest:0,demand:0,days:0,recent:1,gap:0}
    if (w.time-f.at<DAY) continue
    const need=expense-f.expense
    const brought=delivered-f.delivered
    f.at=w.time
    f.expense=expense
    f.delivered=delivered
    if(need<=0 || brought<0) continue
    f.perPerson=0.8*f.perPerson+0.2*clamp(need/c.size,500,5000)
    // The sample ends at the morning boundary. Update the completed
    // calendar month only. A partial first month has less credibility.
    f.demand+=need
    f.harvest+=brought
    f.days++
    f.recent=0.8*f.recent+0.2*clamp(brought/need,0,2)
    if(w.shortfall)observeWinter(f,month(w.time-DAY,w),brought,need)
    const now=month(w.time,w)
    if (now!==f.month) {
      if(f.days>=14) {
        const actual=clamp(f.harvest/f.demand,0,2)
        const old=f.observations[f.month]
        f.observations[f.month]=old==null?actual:(actual+old)/2
      }
      f.month=now
      f.harvest=f.demand=f.days=0
    }
    const expected=f.observations[month(w.time+7*DAY,w)]
    const ratio=expected==null?f.recent:0.6*f.recent+0.4*expected
    // The expected gap over a week is in days of rations. It changes
    // priorities, never credits food and never discounts existing costs.
    f.gap=7*clamp(1-ratio)
    if(w.winterDiet){
      updateDiet(c.diet.mix)
      f.winterTarget=winterPlan(w,f)
    }
    const stock=onSiteDays(w,c)
    if(w.steward){
      const under=f.recent<.95 && stock<10
      f.strain=clamp((f.strain??0)+(under?1:-1),0,30)
      if(f.strain>=7)w.steward.stats.pressureDays++
    }
    f.warning=stock>1 && stock<1+f.gap
    if (f.warning) {
      const stats=w.resilience.stats
      stats.warningDays=(stats.warningDays??0)+1
      if(expected!=null) stats.memoryWarnings=(stats.memoryWarnings??0)+1
    }
  }
}
