"""Audit the AH controls and six AJ trials on the same twelve maps."""
import csv
from functools import partial
from pathlib import Path
import sys

import bottlenecks as base
import habitat

arms=['AH','AJview','AJmemory','AJchoice','AJdiet','AJpack','AJ']
switches="""sightChecks woodChecks woodSeen openSeen seenKm warnings detours repeatWarnings
choiceChecks choicePasses wolfRanks foodChecks leanChecks fishBoost plantBoost smallBoost
forays splitHunts smallSearch missedLitters""".split()
reasons={'Background mortality':'backgroundDeaths','Brown bear attack':'bearDeaths',
         'Gray wolf attack':'wolfDeaths','Thirst':'thirstDeaths','Fever':'feverDeaths',
         'Injury or exposure':'injuryDeaths','Exhaustion':'exhaustionDeaths'}
extra=switches+list(reasons.values())+"""clashDeaths residualDeaths humanHinds wolfHinds humanSows wolfSows""".split()
predators=['human','wolf']
species=['deer','boar']
juveniles={p.title()+a.title():a+'_'+p for p in predators for a in species}
rates={'fishHourly':('fish','fish_hours',1),'fishGrossCost':('fish_cost','fish_hours',1),
       'fishDaily':('eatenFish','hours',24),'plantDaily':('eatenPlants','hours',24),
       'meatDaily':('eatenMeat','hours',24),'woodPct':('woodSeen','woodChecks',100),'openPct':('openSeen','openChecks',100),
       'seenMetres':('seenKm','seenTotal',1000),
       'hindTake':('humanHinds','deer_human',100),'sowTake':('humanSows','boar_human',100)}
for tag,total in juveniles.items():
    rates['young'+tag+'Pct']=('young'+tag,total,100)
    extra.append('young'+tag)
metrics=list(dict.fromkeys(habitat.metrics+extra[len(switches):]+
             ['pups','wolfGame','deerIslands','otherDeaths','wolvesIslands','boarIslands',
              'annualFish','annualGather','annualLarge','annualHinds','annualOther','annualWolfGame']+list(rates)))

def supplement(folder, rows, events):
    habitat.supplement(folder,rows,events)
    first=rows[0]
    by_year=[dict.fromkeys(juveniles,0) for _ in rows]
    path=folder/f"{first['arm']}-settled-{first['seed']}.ndjson.herd"
    with path.open() as f:
        for hour,uid,animal,age,season,predator in csv.reader(f):
            if predator in predators and int(age)<base.year_hours:
                year=(int(hour)-1)//base.year_hours+1
                by_year[year][predator.title()+animal.title()]+=1
    for y,r in enumerate(rows):
        for tag,total in juveniles.items():
            key='young'+tag
            r[key]=by_year[y][tag]+(rows[y-1][key] if y else 0)
            assert 0<=r[key]<=r[total]
        if r['arm']=='AH':
            for key in switches:
                r.setdefault(key,0)
        causes=r['reasons']
        assert sum(causes.values())==r['deaths'] and causes.get('Hunger',0)==r['hunger']
        for reason,key in reasons.items():
            r[key]=causes.get(reason,0)
        r['clashDeaths']=sum(v for k,v in causes.items() if k.startswith('Clash with '))
        r['residualDeaths']=r['deaths']-r['hunger']-r['clashDeaths']-sum(r[k] for k in reasons.values())
        assert r['residualDeaths']>=0
        assert r['humanHinds']<=r['deer_human'] and r['wolfHinds']<=r['deer_wolf']
        assert r['humanSows']<=r['boar_human'] and r['wolfSows']<=r['boar_wolf']
        assert r['woodSeen']<=r['woodChecks']<=r['sightChecks']-r['openSeen']
        assert r['repeatWarnings']<=r['warnings'] and r['choicePasses']<=r['choiceChecks']
        r['nonHunger']=r['deaths']-r['hunger']
        r['bigGame']=r['deer_human']+r['boar_human']
        r['wolfGameTotal']=r['deer_wolf']+r['boar_wolf']
        for field,key in flows.items():
            r[field]=r[key]-rows[max(0,r['year']-1)][key]
            assert r[field]>=0

flows=dict(annualFish='eatenFish',annualGather='eatenPlants',annualLarge='bigGame',
           annualWolfGame='wolfGameTotal',annualHinds='humanHinds',annualOther='nonHunger')

def summary(rows,y):
    d=habitat.summary(rows,y)
    for k in extra+list(flows):
        d[k]=sum(r[k] for r in rows)
    d['openChecks']=d['sightChecks']-d['woodChecks']
    d['seenTotal']=d['woodSeen']+d['openSeen']
    d['boarIslands']=sum(r['boar']>0 for r in rows)
    for name,(num,den,unit) in rates.items():
        d[name]=base.ratio(d[num],d[den],unit)
    assert d['annualFood']==d['annualMeat']+d['annualFish']+d['annualGather']
    return d

if __name__=='__main__':
    folder,out=map(Path,sys.argv[1:])
    base.build(folder,out,arms=arms,metrics=metrics,summary_fn=summary,supplement=supplement,
               diagnostics=partial(habitat.compare_sites,folder,out,variants=arms,site_arms=('AH','AJview')))
