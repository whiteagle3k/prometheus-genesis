"""Audit matched runs and publish the annual panel, effects and life histories."""
import csv
import importlib.util
import itertools
import json
import random
import statistics
import sys
from pathlib import Path
from paired_islands import checks, seeds, save, year_hours

root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('winter', root/'experiments/winter-report.py')
winter = importlib.util.module_from_spec(spec)
spec.loader.exec_module(winter)
seasons = winter.seasons
ages = ['infant','child','older']
gates = 'pregnantDays spacingDays healthDays hungerDays foodDays readyDays'.split()
keys = ('people children births deaths hunger youngHunger hours womanHours '
        'fish meat plant trout winter winterHours spring springHours womanDays readyDays windows '
        'conceptions months intervals').split() + [
            a+k for a in ages for k in ('Hours','Loss')]


def read(folder,limit,arms='TWL',baseline='winter-access'):
    with (root/'docs'/baseline/'annual.csv').open() as f:
        archive={(r['arm'],int(r['seed']),int(r['year'])):r for r in csv.DictReader(f)}
    data={}
    for arm in arms:
        for seed in seeds:
            with (folder/f'{arm}-{seed}.ndjson').open() as f:
                rows=[json.loads(line) for line in f if line.endswith('\n')][:limit+1]
            assert len(rows)==limit+1, (arm,seed,len(rows))
            for y,r in enumerate(rows):
                key=arm,seed,y
                assert (r['arm'],r['seed'],r['year'])==key
                assert r['elapsed']==y*year_hours
                assert r['area']==float(archive[arms[-2],seed,y]['area'])
                assert r['people']==72+r['births']-r['deaths']>=r['children']
                assert r['deaths']==sum(r[a+'Deaths'] for a in ages)
                assert r['hunger']==sum(r[s] for s in seasons)==sum(r[a+'Loss'] for a in ages)
                assert r['hours']==sum(r[s+'Hours'] for s in seasons)==sum(r[a+'Hours'] for a in ages)
                assert r['womanDays']==sum(r[k] for k in gates)
                assert r['readyDays']>=r['windows']>=r['conceptions']==r['births']+r['pending']+r['pregnantLoss']
                assert r['trout']>=0
                if arm in arms[:-1]:
                    for k in r.keys() & archive[key].keys():
                        assert str(r[k])==archive[key][k], (key,k)
                else:
                    for m in ['barrier','joint','fallback']:
                        assert r[m+'Catch']<=r[m+'Casts']<=r['casts']
                    assert r['caught']<=r['casts']
                    assert r['cached']>=r['retrieved']+r['rot']
                    if y==0:
                        assert all(r[k]==data[arms[-2],seed,0][k] for k in keys)
                data[key]=r
    return data


def pool(rows):
    return {k:sum(r[k] for r in rows) for k,v in rows[0].items() if isinstance(v,(int,float))}


def view(r):
    def rate(k,h='hours'):
        return 100*year_hours*r[k]/r[h] if r[h] else None
    d={k:r[k] for k in ['people','children','hunger','births','deaths','trout']}
    d['hungerRate']=rate('hunger')
    d['birthRate']=rate('births')
    d['deathRate']=rate('deaths')
    d['womenYears']=r['womanHours']/year_hours
    d['birthsPer100WomenYears']=rate('births','womanHours')
    d['birthIntervalMonths']=r['months']/r['intervals'] if r['intervals'] else None
    for a in ages:
        d[a+'Rate']=rate(a+'Loss',a+'Hours')
        d[a+'AllCauses']=rate(a+'Deaths',a+'Hours')
    for s in seasons:
        d[s+'Rate']=rate(s,s+'Hours')
    for k in ['plant','meat','fish']:
        d[k+'Daily']=24*r[k]/r['hours'] if r['hours'] else None
    return d


stores = ('cached retrieved rot homeRot awayRot movingRot closedRot homeStockDays '
          'awayStockDays movingStockDays closedStockDays eatenPlants eatenFish eatenMeat '
          'moves founded closed processing packed cacheDelivery cacheTrips rootRot nutRot '
          'seedRot meatRot fruitRot fishRot').split()


def window(data,arm,seed,start,end):
    r=data[arm,seed,end].copy()
    if start:
        # Stocks remain snapshots. Only difference additive measures.
        for k in ('hours','womanHours','births','deaths','hunger','youngHunger',
                  'intervals','months','meat','fish','plant',*gates,'womanDays',
                  'windows','conceptions','laterConceptions','otherCamp','pregnantLoss'):
            r[k]-=data[arm,seed,start][k]
        if 'homeRot' in r:
            for k in stores:
                r[k]-=data[arm,seed,start][k]
        for name in ages+seasons:
            for suffix in (('Hours','Loss','Deaths') if name in ages else ('Hours','')):
                k=name+suffix
                r[k]-=data[arm,seed,start][k]
    return r


def periods(data,limit,arms='TWL'):
    for arm in arms:
        for start in range(0,limit,20):
            end=min(start+20,limit)
            r=pool([window(data,arm,s,start,end) for s in seeds])
            trout=[sum(data[arm,s,y]['trout'] for s in seeds) for y in range(start+1,end+1)]
            yield dict(arm=arm,firstYear=start+1,year=end,**view(r),
                       meanTrout=statistics.mean(trout),minTrout=min(trout),
                       personYears=r['hours']/year_hours,eligibleDays=r['readyDays'],
                       windows=r['windows'],conceptions=r['conceptions'])


def effects(data,limit,comparisons=('TW','WL'),measure=view):
    rng=random.Random(731)
    draws=[[rng.randrange(len(seeds)) for _ in seeds] for _ in range(10000)]
    for left,right in comparisons:
        windows=[(0,y) for y in checks if y<=limit]
        if limit==200:
            windows.append((100,200))
        for start,end in windows:
            pairs=[[window(data,a,s,start,end) for s in seeds] for a in (left,right)]
            A,B=[measure(pool(rows)) for rows in pairs]
            av,bv=[[measure(r) for r in rows] for rows in pairs]
            for k in A:
                if start and k in ('people','children','trout'):
                    continue
                if any(r[k] is None for r in av+bv):
                    continue
                diff=[b[k]-a[k] for a,b in zip(av,bv)]
                boot=sorted(sum(diff[i] for i in take)/len(seeds) for take in draws)
                yield dict(pair=left+right,firstYear=start+1,year=end,metric=k,A=A[k],B=B[k],
                           pairedMean=statistics.mean(diff),low=boot[250],high=boot[9749],
                           lower=sum(x<0 for x in diff),equal=diff.count(0),higher=sum(x>0 for x in diff))


def births(a,b):
    # Average the six possible orders of replacing factors in the identity.
    def terms(r):
        return [r['hours']/year_hours,r['womanHours']/r['hours'],r['births']*year_hours/r['womanHours']]
    def product(t):
        return t[0]*t[1]*t[2]
    base,target=terms(a),terms(b)
    change=[0.,0.,0.]
    for order in itertools.permutations(range(3)):
        t=base.copy()
        for i in order:
            old=product(t)
            t[i]=target[i]
            change[i]+=(product(t)-old)/6
    assert abs(sum(change)-(b['births']-a['births']))<1e-6
    return dict(birthsA=a['births'],birthsB=b['births'],personTime=change[0],ageSexShare=change[1],
                perWomanTime=change[2])


def build(folder,out,limit=200):
    data=read(folder,limit)
    out.mkdir(exist_ok=True,parents=True)
    save(out/'annual.csv',list(data.values()))
    save(out/'paired.csv',list(effects(data,limit)))
    save(out/'periods.csv',list(periods(data,limit)))
    ends=[r for r in data.values() if r['year']==limit]
    save(out/'endpoints.csv',ends)
    save(out/'births.csv',[dict(pair=a+b,seed=i,**births(*[
        pool([r for r in ends if r['arm']==arm and i in ('all',r['seed'])]) for arm in [a,b]]))
        for a,b in ['TW','WL'] for i in ['all',*seeds]])
    for a in 'TWL':
        r=pool([r for r in ends if r['arm']==a])
        print(a,{k:round(v,3) if v is not None else None for k,v in view(r).items()})
    panel=keys+['cached','rot','retrieved','barriers','jointCasts','jointCatch','familyKcal','nursingKcal']
    runs={a:{s:[[data[a,s,y].get(k) for k in panel] for y in range(limit+1)] for s in seeds} for a in 'TWL'}
    (out/'series.js').write_text('const comparison='+winter.encode(dict(keys=panel,seeds=seeds,runs=runs,limit=limit))+';\n')
    winter.histories(folder,out,data,limit,'L')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]),int(sys.argv[3]) if len(sys.argv)>3 else 200)
