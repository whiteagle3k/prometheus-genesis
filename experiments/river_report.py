"""Reconcile each island and publish matched differences, 365-day hourly trials."""
import csv
import json
import random
import statistics
import sys
from pathlib import Path
from paired_islands import seeds, save, year_hours

root = Path(__file__).resolve().parents[1]
variants = [('settled','P'),('settled','J'),('wild','P'),('wild','J'),('noWolves','P')]
years = 10


def audit(folder):
    with (root/'docs/stewardship/annual.csv').open() as f:
        base={(int(r['seed']),int(r['year'])):r for r in csv.DictReader(f)
              if r['arm']=='P' and int(r['year'])<=years}
    data={}
    for mode,arm in variants:
        for seed in seeds:
            file=folder/f'{arm}-{mode}-{seed}.ndjson'
            rows=[json.loads(line) for line in file.read_text().splitlines()]
            assert len(rows)==years+1, file
            for y,r in enumerate(rows):
                key=mode,arm,seed,y
                assert (r['mode'],r['arm'],r['seed'],r['year'])==key
                assert r['people']==(72 if mode=='settled' else 0)+r['births']-r['deaths']
                assert r['youngHunger']<=r['hunger']<=r['deaths']
                assert r['cached']==r['retrieved']+r['rot']+r['cacheRemaining']
                assert r['rot']==sum(r[k+'Rot'] for k in ('root','nut','seed','meat','fruit','fish'))
                assert r['troutKcal']==119*r['caught']>=r['fish']
                assert r['caught']<=(9 if arm=='J' else 1)*r['casts']
                if mode=='settled' and arm=='P':
                    old=base[seed,y]
                    for k in old.keys() & r.keys():
                        if k=='hash' and not old[k]:
                            continue
                        assert str(r[k])==old[k], (key,k,old[k],r[k])
                if mode!='settled':
                    assert r['people']==r['kills']==r['caught']==r['hours']==0
                if mode=='noWolves':
                    assert r['wolves']==r['wolfKills']==r['pups']==0
                if arm=='J' and not y:
                    control=data[mode,'P',seed,0]
                    assert all(r[k]==control[k] for k in control if k not in ('arm','hash'))
                if y and mode!='noWolves':
                    assert bool(r['wolfEndHour'])==(r['wolves']==0)
                    assert r['wolfEndHour']<=year_hours*y
                data[key]=r
    return data


def measures(rows,year):
    def total(k):
        return sum(r[k] for r in rows)
    d={k:total(k) for k in ['deer','boar','hare','wolves','trout','game','wolfKills','starved']}
    d['wolfIslands']=sum(r['wolves']>0 for r in rows)
    d['wolfYears']=sum(min(r['wolfEndHour'] or year_hours*year,year_hours*year)/year_hours
                       for r in rows)/len(rows)
    if rows[0]['mode']=='noWolves':
        del d['wolfYears']
    if rows[0]['mode']=='settled':
        for k in ['people','children','hunger','youngHunger','births','deaths','camps','moves',
                  'founded','closed','shortCamps','kills','casts','caught','barriers']:
            d[k]=total(k)
        for k in ['eatenPlants','eatenMeat','eatenFish','rootRot','rot','cached','retrieved']:
            d[k+'Daily']=24*total(k)/total('hours')
        d['hungerRate']=100*year_hours*total('hunger')/total('hours')
        d['winterRate']=100*year_hours*total('winter')/total('winterHours')
    return d


def build(folder,out):
    data=audit(folder)
    out.mkdir(parents=True,exist_ok=True)
    last=[json.loads((folder/f'last-{s}.json').read_text()) for s in seeds]
    for s,r in zip(seeds,last):
        assert r['seed']==s and r['end']==data['wild','J',s,years]['wolfEndHour']
        assert r['boarInRange']<=r['visible']<=r['observations']
        assert r['aloneOnIsland']<=r['solo']<=r['observations']
    save(out/'last-wolves.csv',last)
    save(out/'annual.csv',list(data.values()))
    save(out/'endpoints.csv',[r for r in data.values() if r['year']==years])
    totals=[]
    paired=[]
    rng=random.Random(731)
    draws=[[rng.randrange(len(seeds)) for _ in seeds] for _ in range(10000)]
    for y in range(1,years+1):
        values={}
        for mode,arm in variants:
            rows=[data[mode,arm,s,y] for s in seeds]
            v=measures(rows,y)
            totals.append(dict(mode=mode,arm=arm,year=y,**v))
            values[mode,arm]=v,[measures([r],y) for r in rows]
        if y not in [1,5,10]:
            continue
        for label,left,right in [
                ('settled',variants[0],variants[1]),('wild',variants[2],variants[3]),
                ('removePeopleP',variants[0],variants[2]),('removePeopleJ',variants[1],variants[3]),
                ('removeWolves',variants[2],variants[4])]:
            A,aa=values[left]
            B,bb=values[right]
            for k in A:
                if k not in B or (label=='removeWolves' and k not in ['deer','boar','hare','game']):
                    continue
                diff=[b[k]-a[k] for a,b in zip(aa,bb)]
                boot=sorted(sum(diff[i] for i in take)/len(seeds) for take in draws)
                paired.append(dict(pair=label,year=y,metric=k,A=A[k],B=B[k],mean=statistics.mean(diff),
                                   low=boot[250],high=boot[9749],lower=sum(x<0 for x in diff),
                                   equal=diff.count(0),higher=sum(x>0 for x in diff)))
    save(out/'summary.csv',totals)
    save(out/'paired.csv',paired)
    panel='people children camps hunger winter hours winterHours deaths births shortCamps founded closed moves deer boar wolves game trout wolfEndHour year kills casts caught rootRot rot eatenFish eatenMeat eatenPlants'.split()
    runs={m+a:{s:[[data[m,a,s,y][k] for k in panel] for y in range(years+1)] for s in seeds}
          for m,a in variants}
    (out/'series.js').write_text('const trial='+json.dumps(dict(panel=panel,seeds=seeds,runs=runs),
                                                           separators=(',',':'))+';\n')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
