"""Verify the factorial experiment before exporting annual aggregates."""
import argparse
import csv
import json
import math
from pathlib import Path
from statistics import mean, median
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('scratch', type=Path)
args = parser.parse_args()
assert __debug__
root = args.scratch.resolve()
tools = Path(__file__).resolve().parent
out = tools.parent / 'docs/river-food'
cases = {0:98858007, 1:40285134, 2:58148132, 3:35065626,
         12:75962003, 13:33896258, 14:86968009, 15:17225567}
fields = ('year people children pairs camps births deaths hungerDeaths dietDays '
          'eligibleDays pairedDays kinBlockedDays unmatchedDays remoteDays '
          'newPairs cousinPairs oldBlocked recentBlocked observedBirths sumF highF '
          'doubleBirths doubleCopies novel peakGeneration opportunities arrivals '
          'departures travelFood immigrantChildren immigrants').split()
with (out/'millennium.csv').open() as f:
    archive = {(int(r['seed']), int(r['rep']), int(r['year'])):r for r in csv.DictReader(f)
               if r['stage']=='after' and r['policy']=='C'}
assert len(archive)==3996
audit = json.loads(subprocess.check_output(['node','--expose-gc',tools/'kin-audit.mjs',root]))
assert len(audit['results'])==64
annual, endpoints, plots = [], [], []
histories = {}
matched = 0
for i,seed in cases.items():
    layout = 'Rivers' if i < 12 else 'Ridge' if i%2 else 'Inlets'
    for k in (1,2):
        prefix = root/'hourly'/f'h{i}.{k}'
        assert Path(str(prefix)+'.log').read_text().splitlines()[-1]=='balance 0'
        days = json.loads(Path(str(prefix)+'.days').read_bytes())
        assert len(days)==366 and all(d['day']==t and d['seed']==seed for t,d in enumerate(days))
    for rep in (1,2):
        for arm in 'ABCD':
            filename = f'h{i}.{rep}.{arm}'
            data = json.loads((root/'kin'/filename).read_bytes())
            assert data['seed']==seed and data['range']['rep']==rep and data['kin']['arm']==arm
            assert data['rangeArm']=='B' and data['cadence']=='B'
            history = data['annual']
            assert [r['year'] for r in history]==list(range(2,1001))
            x = history[0]
            assert x['people']==days[-1]['people']
            if arm=='A':
                calendar = data['range']
                assert len(calendar['weather'])==len(calendar['events'])==3992
                opening = [x[k] for k in fields]
            else:
                assert calendar==data['range'] and opening==[x[k] for k in fields]
            tag = dict(seed=seed, layout=layout, neighbour=cases[i^1], rep=rep, arm=arm)
            empty = last_pair = last_birth = None
            rows = []
            for y in history:
                t = y['year']
                if arm=='A' and i in (0,13):
                    original = archive[seed,rep,t]
                    for key,v in original.items():
                        if key not in ('seed','region','rep','policy','stage') and v:
                            actual = y.get(key,y.get('habitat',{}).get(key))
                            assert math.isclose(actual,float(v),abs_tol=.001,rel_tol=1e-10), (filename,t,key,actual,v)
                    matched += 1
                assert y['millennium']=='after' and y['outside']==0
                assert y['people']==72+y['births']-y['deaths']+y['arrivals']-y['departures']
                assert y['observedBirths']==y['births']-x['births']
                assert y['travelFood']==2*y['departures']
                assert y['arrivals']+y['departures']<=y['opportunities']
                if arm in 'AB':
                    assert y['opportunities']==0
                assert y['oldBlocked' if arm in 'AC' else 'recentBlocked']==0
                assert y['cousinPairs']<=y['newPairs']
                assert 0<=y['doubleBirths']<=y['doubleCopies']
                assert 0<=y['highF']<=y['observedBirths']
                if not y['people'] and empty is None:
                    empty=t
                if empty is not None:
                    assert not y['people']
                row = {**tag, **{k:y[k] for k in fields}}
                annual.append(row)
                rows.append(row)
                if y['pairs']:
                    last_pair=y
                if t>2 and y['births']>rows[-2]['births']:
                    last_birth=t
                if t in (200,400,500,750,1000):
                    last = last_pair or x
                    def since(key):
                        return y[key]-last[key]
                    endpoints.append(dict(**row,extinctAt=empty,hungerSinceStart=y['hungerDeaths']-x['hungerDeaths'],
                        lastBirthYear=last_birth,lastPairCensus=last_pair['year'] if last_pair else None,
                        laterHunger=since('hungerDeaths'),laterWaiting=since('eligibleDays')-since('pairedDays'),
                        laterKin=since('kinBlockedDays'),laterNoCandidate=since('unmatchedDays'),
                        laterRemote=since('remoteDays')))
            assert audit['results'][filename]['count']==y['observedBirths']
            histories[i,rep,arm]=rows
            plots.append({**tag, 'series':[[r[k] for r in rows] for k in
                          ['people','children','pairs','arrivals','observedBirths','sumF','doubleBirths',
                           'eligibleDays','pairedDays','kinBlockedDays','hungerDeaths']]})
assert matched==3996
for i in cases:
    for rep in (1,2):
        for left,right,other in zip(histories[i,rep,'C'],histories[i^1,rep,'C'],histories[i,rep,'D']):
            assert left['opportunities']==right['opportunities']==other['opportunities']
        for arm,closed in [('C','A'),('D','B')]:
            for left,right,control in zip(histories[i,rep,arm],histories[i^1,rep,arm],histories[i,rep,closed]):
                assert left['arrivals']==right['departures']
                if not left['arrivals']+left['departures']:
                    assert all(left[k]==control[k] for k in fields if k!='opportunities'), (i,rep,arm,left['year'])

# Common calendar windows avoid pooling long-lived runs with different
# lengths of observation. Preserve empty windows and zero denominators.
periods = []
for (i,rep,arm), rows in histories.items():
    for start,end in ((2,200),(200,400),(400,600),(600,800),(800,1000)):
        x,y = rows[start-2],rows[end-2]
        def delta(k):
            return y[k]-x[k]
        def ratio(a,b):
            return a/b if b else None
        waiting = delta('eligibleDays')-delta('pairedDays')
        assert waiting>=sum(delta(k) for k in ('kinBlockedDays','unmatchedDays','remoteDays'))
        n = delta('observedBirths')
        assert y['people']-x['people']==n-delta('deaths')+delta('arrivals')-delta('departures')
        periods.append(dict(seed=y['seed'],neighbour=y['neighbour'],rep=rep,arm=arm,
            firstYear=start+1,lastYear=end,startPeople=x['people'],endPeople=y['people'],
            occupiedYears=sum(r['people']>0 for r in rows[start-1:end-1]),
            pairedYears=sum(r['pairs']>0 for r in rows[start-1:end-1]),
            waitingDays=waiting,meanF=ratio(delta('sumF'),n),
            doubleShare=ratio(delta('doubleBirths'),n),kinShare=ratio(delta('kinBlockedDays'),waiting),
            hungerPerThousand=ratio(365000*delta('hungerDeaths'),delta('dietDays')),
            **{k:delta(k) for k in fields if k not in
               ('year','people','children','pairs','camps','peakGeneration','immigrants','observedBirths')}))

# Restrict every comparison to the same 998 post-handoff censuses.
# Keep the two sides of each strait together for a second sign check.
effects = []
for baseline,change in [('A','B'),('C','D'),('A','C'),('B','D')]:
    clusters = {}
    differences = []
    for i,seed in cases.items():
        for rep in (1,2):
            a,b = (histories[i,rep,k][1:] for k in (baseline,change))
            def gain(key):
                return sum(int(y[key]>0)-int(x[key]>0) for x,y in zip(a,b))
            dy = gain('people')
            differences.append(dy)
            cluster = (i//2,rep)
            clusters[cluster] = clusters.get(cluster,0)+dy
            effects.append(dict(seed=seed,neighbour=cases[i^1],rep=rep,baseline=baseline,change=change,
                occupiedYearDelta=dy,pairedYearDelta=gain('pairs'),
                residentYearDelta=sum(y['people']-x['people'] for x,y in zip(a,b)),
                finalResidentDelta=b[-1]['people']-a[-1]['people']))
    def signs(values):
        return [sum(v>0 for v in values),sum(v==0 for v in values),sum(v<0 for v in values)]
    print(change,'minus',baseline,'mean',mean(differences),'median',median(differences),
          'longer/tied/shorter',signs(differences),'paired islands',signs(clusters.values()))

def write(name,rows):
    with (out/name).open('w',newline='') as f:
        writer=csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)

assert len(annual)==63936 and len(endpoints)==320
write('kin.csv',annual)
write('kin-endpoints.csv',endpoints)
write('kin-periods.csv',periods)
write('kin-effects.csv',effects)
page = (tools/'kin-view.html').read_text()
assert page.count('__PANEL__')==1
(out/'kin.html').write_text(page.replace('__PANEL__',json.dumps(plots,separators=(',',':'),allow_nan=False)))
print('Birth audit',sum(r['count'] for r in audit['results'].values()),
      'max error',max(r['maxError'] for r in audit['results'].values()),audit['synthetic'])
for arm in 'ABCD':
    for year in (200,400,500,750,1000):
        group = [r for r in endpoints if r['year']==year and r['arm']==arm]
        def total(k):
            return sum(r[k] for r in group)
        n = total('observedBirths')
        print(arm,year,'occupied',sum(bool(r['people']) for r in group),
              'with pairs',sum(bool(r['pairs']) for r in group),'people',total('people'),
              'births',n,'mean F',round(total('sumF')/n,4),'double',round(total('doubleBirths')/n,4),
              'blocked',round(total('kinBlockedDays')/(total('eligibleDays')-total('pairedDays')),4),
              'arrivals',total('arrivals'),'hunger',total('hungerSinceStart'))
    years=[r['extinctAt'] or 1000 for r in group]
    print('First empty or horizon',years,'median',median(years),'mean',mean(years))
    print({k:total(k) for k in 'newPairs cousinPairs oldBlocked recentBlocked highF doubleBirths novel opportunities immigrantChildren'.split()},
          'max generation',max(r['peakGeneration'] for r in group))
