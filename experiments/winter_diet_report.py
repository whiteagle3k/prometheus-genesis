"""Publish hourly J/K island trials and verify uninstrumented historical J."""
import csv
import json
import random
import statistics
import sys
from pathlib import Path
from paired_islands import seeds, save, year_hours
from river_report import measures as river_measures

variants = [('settled','J'), ('settled','K'), ('wild','J'), ('wild','K'), ('settled','Kfixed')]
years = 10
root = Path(__file__).resolve().parents[1]


def audit(folder, variants=variants, control_arm="J", archive="river-food", wild_defaults=()):
    with (root/'docs'/archive/'annual.csv').open() as f:
        base = {(r['mode'],int(r['seed']),int(r['year'])):r for r in csv.DictReader(f) if r['arm']==control_arm}
    data = {}
    for mode,arm in variants:
        for seed in seeds:
            file = folder/f'{arm}-{mode}-{seed}.ndjson'
            rows = [json.loads(line) for line in file.read_text().splitlines()]
            assert len(rows)==years+1, file
            for y,r in enumerate(rows):
                if mode=='wild':
                    for k in wild_defaults:
                        r.setdefault(k,0)
                key = mode,arm,seed,y
                assert (r['mode'],r['arm'],r['seed'],r['year'])==key
                assert r['people']==(72 if mode=='settled' else 0)+r['births']-r['deaths']
                assert r['youngHunger']<=r['hunger']<=r['deaths']
                assert r['winter']<=r['hunger']
                assert r['cached']==r['retrieved']+r['rot']+r['cacheRemaining']
                assert r['rot']==sum(r[k+'Rot'] for k in ('root','nut','seed','meat','fruit','fish'))
                assert r['troutKcal']==119*r['caught']+53*r.get('runFish',0)>=r['fish']
                assert r['driveFish']<=r['caught']<=(17 if arm in ('X','Y') else 14)*r['casts'] and r['bankHours']>=2*r['casts']
                assert r['kcal']==sum(r['eaten'+k] for k in ('Plants','Meat','Fish'))
                assert 0<=r['protein']+r['fat']<=r['kcal']+.01
                assert r['packKg']+r['wolfRot']<=r['carcassKg']
                if arm==control_arm:
                    old=base[mode,seed,y]
                    for k,v in old.items():
                        if v:
                            assert str(r[k])==v,(key,k,v,r[k])
                if mode=='wild':
                    assert r['people']==r['kills']==r['caught']==r['hours']==0
                if arm!=control_arm and not y:
                    control=data[mode,control_arm,seed,0]
                    assert all(r[k]==control[k] for k in control if k not in ('arm','hash'))
                assert bool(r['wolfEndHour'])==(r['wolves']==0)
                assert r['wolfEndHour']<=year_hours*y
                data[key]=r
    return data


def measures(rows, year):
    d=river_measures(rows,year)
    def total(k):
        return sum(r[k] for r in rows)
    def ratio(a,b,scale=100):
        return scale*total(a)/total(b) if total(b) else None
    for k in ('calves','piglets','carcassKg','packKg','wolfRot','winterBrowse','pups','wolfHours','attacks'):
        d[k]=total(k)
    d.update(packShare=ratio('packKg','carcassKg'),wolfCoverage=ratio('wolfIntake','wolfCost'),
             wolfDaily=ratio('wolfCost','wolfHours',24),recovered=total('recovered'))
    if rows[0]['mode']=='settled':
        for k in ('winter','bankHours','drives','driveFish','kcal','protein','fat','field'):
            d[k]=total(k)
        d.update(proteinShare=ratio('protein','kcal'),fatShare=ratio('fat','kcal'),
                 kgPerHour=ratio('caught','bankHours',.1875),target=ratio('targets','planDays',1),
                 driveKgPerHour=ratio('driveFish','drives',.1875/2))
    return d


def build(folder,out):
    data=audit(folder)
    publish(data,out,variants,measures,{
        'settled': (('settled','J'),('settled','K')),
        'wild': (('wild','J'),('wild','K')),
        'planning': (('settled','Kfixed'),('settled','K')),
        'withoutPlan': (('settled','J'),('settled','Kfixed')),
    })


def publish(data,out,variants,measures,contrasts,extra=(),cases=None):
    out.mkdir(parents=True,exist_ok=True)
    save(out/'annual.csv',list(data.values()))
    save(out/'endpoints.csv',[r for r in data.values() if r['year']==years])
    totals,paired=[],[]
    rng=random.Random(731)
    draws=[[rng.randrange(len(seeds)) for _ in seeds] for _ in range(10000)]
    for y in range(1,years+1):
        estimates={}
        for mode,arm in variants:
            rows=[data[mode,arm,s,y] for s in seeds]
            v=measures(rows,y)
            totals.append(dict(mode=mode,arm=arm,year=y,**v))
            estimates[mode,arm]=v,[measures([r],y) for r in rows]
        if y not in [1,5,10]:
            continue
        for label,(left,right) in contrasts.items():
            A,aa=estimates[left]
            v,by_seed=estimates[right]
            for k in A:
                diff=[b[k]-a[k] for a,b in zip(aa,by_seed) if None not in (b[k],a[k])]
                if len(diff)!=len(seeds):
                    continue  # undefined rate on at least one island
                boot=sorted(sum(diff[i] for i in take)/len(seeds) for take in draws)
                paired.append(dict(pair=label,year=y,metric=k,A=A[k],B=v[k],mean=statistics.mean(diff),
                                   low=boot[250],high=boot[9749],lower=sum(x<0 for x in diff),
                                   equal=diff.count(0),higher=sum(x>0 for x in diff)))
    save(out/'summary.csv',totals)
    save(out/'paired.csv',paired)
    panel=('people children camps hunger youngHunger winter hours winterHours deaths births moves '
           'deer boar wolves game trout wolfEndHour year kills casts caught rootRot rot eatenFish '
           'eatenMeat eatenPlants kcal protein fat bankHours planDays targets calves piglets '
           'carcassKg packKg wolfIntake wolfCost').split()+list(extra)
    runs={m+a:{s:[[data[m,a,s,y][k] for k in panel] for y in range(years+1)] for s in seeds}
          for m,a in variants}
    (out/'series.js').write_text('const trial='+json.dumps(dict(panel=panel,seeds=seeds,runs=runs,**({'cases':cases} if cases is not None else {})),
                                                           separators=(',',':'))+';\n')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
