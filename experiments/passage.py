"""Reconcile AA, the isolated reunion check, and the five changes in AB."""
import csv
import json
import sys
from pathlib import Path
from paired_islands import year_hours, seeds, save
from competition import extra, experimental, measures as shared
from winter_diet_report import root, publish, years
from shortfall_report import histories
from food_access_report import windows
from winter_balance import fields, herds, read

arms=['AA','AB','AAcare']
groups=[('settled',a) for a in arms]
pairs={'package':(groups[0],groups[1]),'care':(groups[0],groups[2])}
cohorts=['hinds','gravid','fawns']
care=['reunionMilk','reunionSearches']
specific=('departures arrivals turnbacks packedKcal onRoadKcal carriedHours refugeScreens '
          'refugeFlights teamSearches soloSearches coached learnedCasts trapPlans assistedBuilds').split()
common=['infantDeaths','stockedDeaths','changedHome','milkAgeDeaths','guests','arrived','stays']


def measures(rows,year):
    result=shared(rows,year)
    for k in experimental+specific+common+care+cohorts:
        result[k]=sum(r[k] for r in rows) if rows[0].get(k) is not None else None
    result['driveShare']=100*result['driveCatch']/result['caught'] if result['caught'] else None
    return result


def build(folder,out):
    out.mkdir(parents=True,exist_ok=True)
    data=read(folder,groups)
    herds(data,folder,out,groups)
    histories(data,folder,out,arms)
    windows(data,folder,out,groups)
    with (root/'docs/field-trial/annual.csv').open() as f:
        control={(int(r['seed']),int(r['year'])):r for r in csv.DictReader(f) if r['arm']=='AA'}
    cases=[]
    nursing=[]
    for mode,arm in groups:
        for seed in seeds:
            with (folder/f'{arm}-settled-{seed}.losses').open() as source:
                losses=list(map(json.loads,source))
            if arm=='AA' and 'hinds' not in data[mode,arm,seed,0]:
                # Optional independent instrumented replay, never another pair.
                with (folder.parent/'cohort'/f'{arm}-settled-{seed}.ndjson').open() as source:
                    repeat=list(map(json.loads,source))
                assert len(repeat)==years+1
                for y,line in enumerate(repeat):
                    r=data[mode,arm,seed,y]
                    for k,v in line.items():
                        if k in cohorts:
                            r[k]=v
                        else:
                            assert r[k]==v,(seed,y,k)
            for e in losses:
                week=e['days'][-7:]
                last=week[-1]['state']
                if e['at']-e['born']<year_hours/2:
                    mother=e['parents'][0] if e['parents'] else None
                    present=next((p for p in last['family'] if p[0]==mother),None)
                    nursing.append(dict(arm=arm,seed=seed,person=e['person'],elapsed=e['elapsed'],
                        ageHours=e['at']-e['born'],mother=mother,seen=int(present is not None),
                        motherKm=present[2] if present else None,
                        motherHunger=present[3] if present else None,
                        windows=len(week),milk=sum(s['milk'] for s in week),cost=sum(s['cost'] for s in week),
                        pantryKcal=last['pantryKcal'],cacheKcal=e['cache']))
                if last['pantryKcal']+e['cache']:
                    cases.append(dict(arm=arm,seed=seed,person=e['person'],age=e['age'],
                        year=(e['elapsed']-1)//year_hours+1,
                        week=[[s.get('camp'),s.get('days'),s.get('km'),
                               sum(day[k] for k in ('pantry','trail','field','milk','surplus'))]
                              for day in week for s in [day.get('state') or {}]]))
            for y in range(years+1):
                r=data[mode,arm,seed,y]
                if not y:
                    base=data[mode,'AA',seed,0]
                    assert all(r[k]==base[k] for k in ('people','children','camps','deer','boar','wolves','trout','adultFishKg','fishArea'))
                seen=[e for e in losses if e['elapsed']<=y*year_hours]
                assert len(seen)==r['hunger']
                r['infantDeaths']=sum(e['age']==0 for e in seen)
                r['milkAgeDeaths']=sum(e['at']-e['born']<year_hours/2 for e in seen)
                r['stockedDeaths']=sum(e['days'][-1]['state']['pantryKcal']+e['cache']>0 for e in seen)
                r['changedHome']=sum(len(e['days'])>=2 and e['days'][-1]['state']['camp']!=
                                     e['days'][-2]['state']['camp'] for e in seen)
                if arm=='AA':
                    for k,v in control[seed,y].items():
                        if v:assert str(r[k])==v,(seed,y,k,v,r[k])
                    for k in care:r[k]=0
                if arm=='AB':
                    assert r['arrivals']+r['turnbacks']<=r['departures']
                    assert 0<=r['onRoadKcal']<=r['packedKcal']
                    assert r['assistedBuilds']<=r['barriers']<=r['trapPlans']
                for k in cohorts+specific:r.setdefault(k,None)
                if arm!='AAcare':
                    assert 0<=r['gravid']<=r['hinds']<=r['deer']-r['fawns']
                assert r['reunionMilk']<=r['otherMilk']<=r['allMilk']
                assert r['trapChecks']==r['checks'] and r['trapFish']==r['trapCatch']
    save(out/'nursing.csv',nursing)
    panel=fields+extra+common+care+cohorts+specific
    publish(data,out,groups,measures,pairs,panel,cases)
    print(len(data),'records,',len(cases),'stocked cases, 36 control checksums')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
