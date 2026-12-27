import {foodClasses} from '../web/weeklyStores.mjs'

export function observeStores(world){
  const risk=[0,0,0],loss=[0,0,0],landed=[0,0,0]
  const weather=(after,before)=>{
    const from=foodClasses(before), to=foodClasses(after)
    for(let i=0;i<3;i++){
      risk[i]+=from[i]
      loss[i]+=from[i]-to[i]
    }
  }
  world.onPantryWeather=weather
  world.onCacheWeather=(cache,before)=>{
    const c=world.tribes[cache.owner]
    if(c && c.x===cache.x && c.z===cache.z)weather(cache.stock,before)
  }
  for(const c of world.tribes)c.diet.onStoredReturn=food=>{
    const parts=foodClasses(food)
    for(let i=0;i<3;i++)landed[i]+=parts[i]
  }
  return ()=>({risk:[...risk],loss:[...loss],landed:[...landed]})
}
