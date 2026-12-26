"""Reconcile annual prey budgets, harvest diversity and exposure on the AG maps."""
import csv
import json
from collections import defaultdict
import sys
from pathlib import Path
from functools import partial

import bottlenecks as base
import chain

arms = ['AG','AHherd','AHmove','AHflora','AHstore','AHspace','AH']
switches = """lightSows boarDays extraBatches extraDry shiftStarts shiftEnds seasonKm
oakUnits protectedRoots wolfChecks wolfTurns humanChecks humanTurns""".split()
flows = dict(annualOak='crop8', annualPlants='plant', annualPantryLoss='pantryRot',
             annualGross='grossMeat', annualSpoiled='humanSpoiled')
metrics = chain.metrics + """deerChange boarChange annualOak rootShare variety
pantryPct combinedHuman combinedWolf combinedFood winterBudget""".split()


def supplement(folder, rows, events):
    chain.supplement(folder,rows,events)
    for y,r in enumerate(rows):
        if r['arm']=='AG':
            r.update(dict.fromkeys(switches,0))
        if r['arm'] not in ('AH','AHmove'):
            r.setdefault('shiftStarts',0)
            r.setdefault('shiftEnds',0)
        assert r['shiftStarts']>=r['shiftEnds']>=0
        assert r['wolfChecks']>=r['wolfTurns']>=0
        assert r['humanChecks']>=r['humanTurns']>=0
        assert 0<=r['winterCoverage']<=1
        prev=rows[max(y-1,0)]
        for field,key in flows.items():
            r[field]=r[key]-prev[key]
            assert r[field]>=0
        for animal in ['deer','boar']:
            name=animal+'Change'
            r[name]=r[animal]-prev[animal]
            born=animal+'Born'
            r['born'+animal]=r[born]-prev[born]
            deaths=0
            for cause in ['human','wolf','food','age','orphan']:
                k=animal+'_'+cause
                r['year_'+k]=r[k]-prev[k]
                deaths+=r['year_'+k]
            assert r[name]==r['born'+animal]-deaths


def summary(rows,y):
    d=chain.summary(rows,y)
    d['otherDeaths']=d['deaths']-d['hunger']
    for k in switches+list(flows)+['deerChange','boarChange','borndeer','bornboar']:
        d[k]=sum(r[k] for r in rows)
    d['winterBudget']=100*sum(r['winterCoverage'] for r in rows)/len(rows) if y else None
    d['pantryPct']=base.ratio(d['pantryRot'],d['grossMeat'],100)
    d['rootShare']=base.ratio(d['rootsDelivered'],d['plant'],100)
    delivered=[sum(r['crop'+str(i)] for r in rows) for i in range(15)]
    assert sum(delivered)==d['plant']
    d['variety']=base.ratio(d['plant']**2,sum(v*v for v in delivered))
    for cause in ['human','wolf','food','age','orphan']:
        total=0
        for animal in ['deer','boar']:
            k='year_'+animal+'_'+cause
            d[k]=sum(r[k] for r in rows)
            total+=d[k]
        d['combined'+cause.title()]=total
    return d


def compare_sites(folder,out,windows,annual,*,variants=arms,site_arms=('AG','AHspace')):
    """Match kills of the same species by different predators in year one."""
    result=chain.diagnostics(windows,annual,variants=variants)
    maps=json.loads((folder/'terrain.json').read_text())
    records=[]
    for arm in site_arms:
        for seed in base.seeds:
            obs=json.loads((folder/f'{arm}-{seed}.sites').read_text())
            row=next(r for r in annual if (r['arm'],r['seed'],r['year'])==(arm,seed,1))
            census=json.loads((folder/f'{arm}-settled-{seed}.ndjson').read_text().splitlines()[1])
            assert (obs['arm'],obs['seed'],obs['hash'])==(arm,seed,census['hash'])
            events=obs['events']
            with (folder/f'{arm}-settled-{seed}.ndjson.herd').open() as f:
                ledger=[(int(hour),name,int(season),hunter)
                        for hour,uid,name,age,season,hunter in csv.reader(f)
                        if int(hour)<=base.year_hours and hunter in ('human','wolf')]
            hours=defaultdict(list)
            assert len(ledger)==len(events)
            for e,(hour,name,season,hunter) in zip(events,ledger):
                assert (hour,name,hunter)==(e['hour'],['deer','boar'][e['kind']],e['hunter'])
                e['season']=season
                hours[e['kind'],hunter,season].append(hour)
            terrain=maps[str(seed)]
            points=terrain[arm]=[]
            for kind,name in enumerate(['deer','boar']):
                for hunter in ['human','wolf']:
                    assert sum(e['hunter']==hunter and e['kind']==kind for e in events)==row[name+'_'+hunter]
            for e in events:
                assert 1<=e['hour']<=base.year_hours
                distances=[(abs(q['hour']-e['hour']),(q['x']-e['x'])**2+(q['z']-e['z'])**2)
                           for q in events if q['kind']==e['kind'] and q['hunter']!=e['hunter']]
                def matched(days,km):
                    return int(any(t<=days*24 and d<=km**2 for t,d in distances))
                near,weekly,wide=matched(1,.6),matched(7,2),matched(30,5)
                assert near<=weekly<=wide
                # Exact mean if the focal predator's dates were shuffled among
                # its kills of this species in this season, holding rivals fixed.
                times=hours[e['kind'],e['hunter'],e['season']]
                nearby=[q['hour'] for q in events if q['kind']==e['kind'] and q['hunter']!=e['hunter']
                        and (q['x']-e['x'])**2+(q['z']-e['z'])**2<=4]
                expected=sum(any(abs(t-h)<=168 for h in nearby) for t in times)/len(times)
                records.append(dict(arm=arm,seed=seed,hour=e['hour'],species=['deer','boar'][e['kind']],
                                    hunter=e['hunter'],xKm=e['x'],zKm=e['z'],season=e['season'],
                                    near=near,weekly=weekly,wide=wide,expectedWeekly=expected))
                points.append([round(e['x']/terrain['km'],2),round(e['z']/terrain['km'],2),
                               e['hour'],e['kind'],int(e['hunter']=='wolf'),weekly,e['season'],expected])
    base.save(out/'sites.csv',records)
    result['maps']=maps
    return result


if __name__=='__main__':
    base.build(Path(sys.argv[1]),Path(sys.argv[2]),arms=arms,metrics=metrics,
               summary_fn=summary,supplement=supplement,
               diagnostics=partial(compare_sites,Path(sys.argv[1]),Path(sys.argv[2])))
