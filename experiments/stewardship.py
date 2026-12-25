"""Audit L/P trials. python3 -B experiments/stewardship.py RAW OUT [years]"""
import json
import sys
from pathlib import Path
from lean_report import (read, effects, periods, births, pool, view, keys, stores, winter,
                         save, seeds, year_hours)


def measure(row):
    d=view(row)
    for k in ('cached','retrieved','rot','eatenMeat','eatenFish','eatenPlants','processing'):
        d[k+'Daily']=24*row[k]/row['hours'] if row['hours'] else None
    d['rotPct']=100*row['rot']/row['cached'] if row['cached'] else None
    for where in ('home','away','closed','moving'):
        stock=row[where+'StockDays']
        d[where+'LossPct']=100*row[where+'Rot']/stock if stock else None
    d['movesPer100']=100*year_hours*row['moves']/row['hours'] if row['hours'] else None
    return d


def build(folder,out,limit=200):
    data=read(folder,limit,'LP','lean-years')
    for (arm,seed,y),r in data.items():
        assert r['cached']==r['rot']+r['retrieved']+r['cacheRemaining'],(arm,seed,y)
        for group in ('home away moving closed','root nut seed meat fruit fish'):
            assert r['rot']==sum(r[k+'Rot'] for k in group.split()),(arm,seed,y,group)
        # A camp can lose its final resident after midnight but before
        # the 08:00 census. The next daily settlement review closes it.
        r['pendingClosure']=6+r['founded']-r['closed']-r['camps']
        assert r['pendingClosure']>=0,(arm,seed,y)
        if y:
            previous=data[arm,seed,y-1]
            assert r['closed']>=previous['closed']+previous['pendingClosure'],(arm,seed,y)
        if arm=='P':
            assert r['troutKcal']==119*r['caught']>=r['fish']
            assert 2*r['groupTrips']<=r['cacheTrips']
            assert r['extraPacked']<=r['packed']
            assert r['pressureFoundings']<=r['founded']
            if not y:
                base=data['L',seed,0]
                assert all(r[k]==base[k] for k in base if k not in ('arm','hash'))
    out.mkdir(exist_ok=True,parents=True)
    if limit==200:
        # Match the diagnostic against L over the same first 20 years.
        diagnostic=read(folder,20,('L','fishOnly'),'lean-years')
        diagnostic.update({k:v for k,v in data.items() if k[0]=='P' and k[2]<=20})
        for (_,seed,y),r in diagnostic.items():
            r['pendingClosure']=6+r['founded']-r['closed']-r['camps']
            if r['arm']=='fishOnly':
                assert r['fish']<=119*r['caught']
                if y==0:
                    assert all(r[k]==data['L',seed,0][k] for k in r if k not in ('arm','hash'))
        save(out/'diagnostic.csv',[v for v in diagnostic.values() if v['year']==20])
        save(out/'sensitivity.csv',list(effects(diagnostic,20,[('L','fishOnly'),('fishOnly','P')],measure)))
        replay=[]
        for a in 'LP':
            for seed in seeds:
                wolf=json.loads((folder/f'{a}-{seed}.wolves').read_text())
                assert len(wolf)==6
                for y,r in enumerate(wolf):
                    assert (r['arm'],r['seed'],r['year'])==(a,seed,y)
                    assert r['wolves']==data[a,seed,y]['wolves']
                    assert r['other']>=0
                assert wolf[-1]['endHour'] and all(data[a,seed,y]['wolves']==0 for y in range(5,limit+1))
                replay.extend(wolf)
        save(out/'wolves.csv',replay)
    save(out/'annual.csv',list(data.values()))
    save(out/'paired.csv',list(effects(data,limit,['LP'],measure)))
    save(out/'periods.csv',list(periods(data,limit,'LP')))
    ends=[r for r in data.values() if r['year']==limit]
    save(out/'endpoints.csv',ends)
    save(out/'births.csv',[dict(pair='LP',seed=i,**births(*[
        pool([r for r in ends if r['arm']==arm and i in ('all',r['seed'])]) for arm in 'LP']))
        for i in ['all',*seeds]])
    panel=keys+stores+['cacheRemaining','game','wolves','camps','emptyReaches','patches',
                       'groupTrips','extraPacked','smokeKcal','pressureDays','patchBreaks','reachBreaks']
    runs={a:{s:[[data[a,s,y].get(k) for k in panel] for y in range(limit+1)] for s in seeds} for a in 'LP'}
    (out/'series.js').write_text('const comparison='+winter.encode(dict(keys=panel,seeds=seeds,runs=runs,limit=limit))+';\n')
    winter.histories(folder,out,data,limit,'P')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]),int(sys.argv[3]) if len(sys.argv)>3 else 200)
