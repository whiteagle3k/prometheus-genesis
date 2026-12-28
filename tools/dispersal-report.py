"""Publish paired outcomes for fresh islands and the mainland dispersal experiment."""
import argparse
import csv
import json
import math
from pathlib import Path
import random
from statistics import mean

parser=argparse.ArgumentParser()
parser.add_argument('scratch',type=Path)
parser.add_argument('--progress',action='store_true')
args=parser.parse_args()
root=args.scratch
out=Path(__file__).resolve().parents[1]/'docs/river-food'
assert __debug__ and (root/'hourly/mode').read_text().strip()=='1'

def read(path):
    return json.loads(path.read_bytes())

def close(a,b):
    assert math.isclose(a,b,abs_tol=.001,rel_tol=1e-10),(a,b)

with (out/'reach.csv').open() as f:
    archive={(int(r['seed']),int(r['rep']),int(r['year'])):r for r in csv.DictReader(f)
             if r['terrain']=='m' and r['arm']=='C'}
assert len(archive)==24*199
with (out/'reach-endpoints.csv').open() as f:
    old={int(r['seed']) for r in csv.DictReader(f)}
mainland=[(s,r['region']) for (s,j,y),r in archive.items() if j==1 and y==2]
islands=random.Random(20261229).sample(range(10000000,100000000),24)
assert not old.intersection(islands)
sites={'m':mainland,'h':[(s,'Rivers' if i<12 else 'Ridge' if i%2 else 'Inlets')
                        for i,s in enumerate(islands)]}
assert len(mainland)==12
years=(10,50,200)
annual,ends,calibration,curves,effects=[],[],[],[],[]
lookup={}
series=('year people outside totalPopulation outerPeople births deaths hungerDeaths children pairs camps '
        'externalBirths externalDeaths outsideHunger arrivals departures dietDays outsideDays outsideShort '
        'outsideNeed outsideLanded outerDays outerQuarters longest outerIn outerOut outerBirths outerDeaths '
        'outerHunger opens everKm frontierKm expeditions shortDays campDays eligibleDays pairedDays '
        'spacingMonths spacingCount requests returns work delivered pressureDays assessedDays').split()
banks='bankPlants bankGame bankFish available unused packed foundings refusedSplits'.split()

def endpoint(tag,x,y):
    def flow(f):
        return y[f]-x[f]
    return dict(**tag,year=y['year'],initial=x['people'],neighbours=x['outside'],openingHunger=x['hungerDeaths'],
        **{f:y[f] for f in ('people','outside','totalPopulation','outerPeople','children','pairs','camps',
            'opens','everKm','frontierKm','expeditions','spacingCount','spacingMonths')},
        alive=int(y['people']>0),paired=int(y['pairs']>0),extended=int(y['outerPeople']>0),
        established=int(y['longest']>=80),longestYears=y['longest']/4,occupiedYears=y['outerQuarters']/4,
        **{f:flow(f) for f in ('births','deaths','arrivals','departures','externalBirths','externalDeaths',
            'hungerDeaths','outsideHunger','dietDays','outsideDays','outerDays','outerIn','outerOut',
            'outerBirths','outerDeaths','outerHunger','outsideShort','outsideLanded','outsideNeed')},
        outerNetMoves=flow('outerIn')-flow('outerOut'),
        outerNatural=flow('outerBirths')-flow('outerDeaths'),
        regionalNatural=flow('births')+flow('externalBirths')-flow('deaths')-flow('externalDeaths'),
        hungerRate=365000*flow('hungerDeaths')/flow('dietDays'),
        outsideRate=365000*flow('outsideHunger')/flow('outsideDays') if flow('outsideDays') else None,
        regionalRate=365000*(flow('outsideHunger')+flow('hungerDeaths'))/(flow('dietDays')+flow('outsideDays')),
        shortPct=100*flow('shortDays')/flow('campDays'),netIn=flow('arrivals')-flow('departures'),
        **{f:y.get(f) for f in banks})

def run(k,i,seed,region):
    key=f'{k}{i}'
    if args.progress and not (root/'hourly'/(key+'.2.ok')).exists():
        return
    opening=0
    for j in (1,2):
        prefix=root/'hourly'/f'{key}.{j}'
        assert Path(str(prefix)+'.log').read_text().splitlines()[-1]=='balance 0'
        days=read(Path(str(prefix)+'.days'))
        assert len(days)==366 and all(d['day']==a and d['seed']==seed for a,d in enumerate(days))
        if j==2:
            assert days[0]['camps']==last['camps']
        last=days[-1]
        opening+=last['hunger']
    streams={}
    fit=None
    for rep in (1,2):
        for arm in ('CDE' if k=='m' else 'ABC'):
            path=root/'dispersal'/f'{key}.{rep}.{arm}'
            if args.progress and not path.exists():
                continue
            sim=read(path)
            assert sim['seed']==seed and sim['rangeArm']==('A' if arm=='A' else 'B')
            assert ('redirects' in sim)==(arm in 'CDE')
            assert ('bankFit' in sim)==(arm in 'DE')
            if arm in 'DE':
                assert sim['bankPolicy']==(arm=='D')
                if fit is None:
                    fit=sim['bankFit']
                    for q,t in enumerate(fit):
                        assert 0<=t['novice']<=t['rate']<=t['upper']
                        close(sum(t['mix']),1)
                        calibration.append(dict(seed=seed,region=region,quarter=q+1,
                            **{f:t[f] for f in ('days','rate','novice','upper','peak')},
                            plant=t['mix'][0],game=t['mix'][1],fish=t['mix'][2]))
                assert sim['bankFit']==fit
            noise=sim['range']
            assert noise['rep']==rep and len(noise['weather'])==len(noise['events'])==792
            assert streams.setdefault(rep,noise)==noise
            if len(streams)==2:
                for f in ('weather','events'):
                    assert streams[1][f]!=streams[2][f]
            tag=dict(panel=k,region=region,seed=seed,rep=rep,arm=arm)
            history=sim['annual']
            x=history[0]
            assert [r['year'] for r in history]==list(range(2,201))
            assert x['hungerDeaths']==opening
            assert x['people']==last['people'] and x['outside']==(96 if k=='m' else 0)
            for y in history:
                assert y['people']==72+y['births']-y['deaths']+y['arrivals']-y['departures']
                assert y['outside']==x['outside']+y['externalBirths']-y['externalDeaths']+y['departures']-y['arrivals']
                assert y['outerPeople']==y['outerBirths']-y['outerDeaths']+y['outerIn']-y['outerOut']
                assert y['outerHunger']<=min(y['outerDeaths'],y['outsideHunger'])
                assert y['outerDeaths']<=y['externalDeaths'] and y['outerBirths']<=y['externalBirths']
                assert 0<=y['outerPeople']<=y['outside'] and y['people']+y['outside']==y['totalPopulation']
                assert 0<=y['outerDays']<=y['outsideDays'] and 0<=y['outsideShort']<=y['outsideDays']
                assert 0<=y['frontierKm']<=y['everKm']
                assert 0<=y['longest']<=y['outerQuarters']<=(y['year']-2)*4
                # The age-specific counters start at handoff. The world total includes the two hourly years.
                assert y['hungerDeaths']-opening==sum(y[s+'Hunger'] for s in ('infant','toddler','child','adult'))
                close(y['initial']+y['grown']-y['loss']-y['picked'],y['standing'])
                close(y['sent'],y['delivered']+y['promised']+y['lost'])
                close(y['processing'],y['milk']/4)
                if k=='h':
                    assert y['arrivals']==y['departures']==y['outsideDays']==y['everKm']==0
                elif arm=='C':
                    archived=archive[seed,rep,y['year']]
                    for f in series:
                        if f in archived:
                            close(y[f],float(archived[f]))
                else:
                    close(y['available']-y['unused'],sum(y[f] for f in banks[:3]))
                    assert all(y[f]>=0 for f in banks)
                    if arm=='E':
                        assert y['packed']==y['refusedSplits']==0
                annual.append(dict(**tag,**{f:y[f] for f in series},**{f:y.get(f) for f in banks}))
                if y['year'] in years:
                    row=endpoint(tag,x,y)
                    lookup[k,seed,rep,arm,y['year']]=row
                    ends.append(row)
            curves.append(dict(**tag,**{f:[y[f] for y in history] for f in
                ('people','totalPopulation','outside','outerPeople','frontierKm','pairs')}))

for k,locations in sites.items():
    for i,site in enumerate(locations):
        run(k,i,*site)
print('Verified',len(curves),'trajectories,',len(annual),'annual rows,',len(ends),'endpoints')
if args.progress:
    raise SystemExit
assert len(curves)==216 and len(annual)==42984 and len(ends)==648 and len(calibration)==48
# Distinguish an occupied frontier sustained by new arrivals from one
# sustained by births. Match the same 24 D runs across the four periods.
timeline={(r['seed'],r['rep'],r['year']):r for r in annual if r['panel']=='m' and r['arm']=='D'}
for start,end in [(2,50),(50,100),(100,150),(150,200)]:
    changes=[]
    for seed,_ in mainland:
        for rep in (1,2):
            x,y=[timeline[seed,rep,t] for t in (start,end)]
            def growth(field):
                return y[field]-x[field]
            local=growth('births')-growth('deaths')
            inward=growth('arrivals')-growth('departures')
            outer=growth('outerBirths')-growth('outerDeaths')
            entry=growth('outerIn')-growth('outerOut')
            assert local+inward==growth('people') and outer+entry==growth('outerPeople')
            changes.append((local,inward,outer,entry))
    print('D',start+1,end,'local natural, net moves, outer natural, net moves',
          *(round(mean(c),4) for c in zip(*changes)),
          'local and outer natural losses',sum(v[0]<0 for v in changes),sum(v[2]<0 for v in changes))
rng=random.Random(20261230)
for panel,locations in sites.items():
    groups=[[s for s,g in locations if g==region] for region in sorted(set(g for _,g in locations))]
    seeds=[s for s,_ in locations]
    draws=[[rng.choice(group) for group in groups for _ in group] for _ in range(10000)]
    metrics='people pairs children alive paired hungerRate shortPct'.split()
    if panel=='m':
        metrics+=' totalPopulation outside outsideRate regionalRate outerPeople everKm frontierKm occupiedYears longestYears established extended netIn'.split()
    for year in years:
        for comparison in (('CD','CE','ED') if panel=='m' else ('BC','AC','AB')):
            for field in metrics:
                def values(arm):
                    return {s:mean(lookup[panel,s,j,arm,year][field] for j in (1,2)) for s in seeds}
                a,b=map(values,comparison)
                delta={s:b[s]-a[s] for s in seeds}
                ci=sorted(sum(delta[s] for s in draw)/len(seeds) for draw in draws)
                effects.append(dict(panel=panel,year=year,comparison=comparison,metric=field,
                    baseline=mean(a.values()),variant=mean(b.values()),delta=mean(delta.values()),
                    low=ci[249],high=ci[9749],higher=sum(v>0 for v in delta.values()),
                    lower=sum(v<0 for v in delta.values())))
for suffix,rows in [('',annual),('-endpoints',ends),('-effects',effects),('-fit',calibration)]:
    with (out/('dispersal'+suffix+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        writer.writeheader()
        for row in rows:
            writer.writerow({k:round(v,7) if isinstance(v,float) else v for k,v in row.items()})
html=Path(__file__).with_name('dispersal-view.html').read_text()
assert html.count('@@STUDY@@')==1
encoded=json.dumps(dict(curves=curves,ends=ends,effects=effects),allow_nan=False,separators=(',',':')).replace('<',r'\u003c')
(out/'dispersal.html').write_text(html.replace('@@STUDY@@',encoded))
print('Published',len(effects),'estimates')
