"""Check the legacy trajectory and both demographic ledgers before publishing."""
import csv
import json
import math
import random
import statistics as st
import sys
from pathlib import Path

root = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / 'docs/river-food'
with (out/'camps.csv').open() as f:
    reference = [r for r in csv.DictReader(f) if r['arm'] == 'B']
seeds = list(dict.fromkeys(int(r['seed']) for r in reference))
assert len(seeds) == 12 and len(reference) == 2400
annual, validation, crossings, metrics, contrasts = [], [], [], [], []
aliases = {'trout': 'troutAdults', 'grayling': 'graylingAdults'}
early = []
cv = {'i': [], 'm': []}


def write(name, rows):
    fields = list(dict.fromkeys(k for row in rows for k in row))
    with (out / ('weekly' + name + '.csv')).open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fields, lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


def load(path):
    return json.loads((root / path).read_text())


for kind in 'im':
    for i, seed in enumerate(seeds):
        key = kind + str(i)
        for year in (key, key+'2'):
            assert (root / (year+'.log')).read_text().splitlines()[-1] == 'balance 0'
        losses = load(key+'.loss') + load(key+'2.loss')
        early.append(dict(seed=seed, region='island' if kind=='i' else ['Danube','Seine','Rhine'][i%3],
            hunger=len(losses), first90=sum(x['hour']<=2160 for x in losses),
            empty=sum(x['pantry']+x['cache']==0 for x in losses),
            fish1km=sum(x['nearbyAdults']>0 for x in losses),
            plants3km=sum(x['plants']>0 for x in losses),game3km=sum(x['game']>0 for x in losses)))
        daily = load(key+'.days')
        assert len(daily) == 366
        for j in range(6):
            food = [sum(x['camps'][j][3:5]) for x in daily]
            for t in range(1, len(food)-28, 28):
                if min(x['camps'][j][0] for x in daily[t:t+29]) >= 5:
                    weeks = [food[k+7]-food[k] for k in range(t, t+28, 7)]
                    if st.mean(weeks) > 0:
                        cv[kind].append(st.pstdev(weeks)/st.mean(weeks))
        for arm in ('ABD' if kind == 'i' else 'ABC'):
            tag = dict(seed=seed, arm=arm, region='island' if kind == 'i'
                       else ['Danube', 'Seine', 'Rhine'][i % 3])
            run = load(key+'.'+arm+'.json')
            check = load(key+'.'+arm+'.check')
            for doc in (run, check):
                assert (doc['seed'], doc['kind'], doc['arm']) == (seed, kind, arm)
            first, forecast = check['annual']
            first['outside'] = 0  # neighbours enter the actual design only at the year-two handoff
            full = [first] + run['annual']
            assert [r['year'] for r in full] == list(range(1, 201))
            for y, row in enumerate(full):
                assert all(math.isfinite(x) and x >= 0 for x in row.values())
                assert row['people'] == 72+row['births']-row['deaths']+row['arrivals']-row['departures']
                if y:
                    assert all(row[k] >= full[y-1][k] for k in
                               ('births','deaths','arrivals','departures','hungerDeaths','kg'))
                if arm == 'A' and kind == 'i':
                    old = reference[200*i+y]
                    for k, x in row.items():
                        field = aliases.get(k, k)
                        if field in old:
                            assert float(old[field]) == x, (seed, y+1, field, old[field], x)
                annual.append({**tag, **row})
            actual = full[1]
            assert actual['hungerDeaths'] == len(losses)
            for k in ('people','births','deaths','hungerDeaths','kg','trout','grayling'):
                validation.append(dict(**tag, measure=k, actual=actual[k], forecast=forecast[k],
                                       error=round(forecast[k]-actual[k], 6)))
            events = run['events']
            assert not events or (kind == 'm' and arm == 'B')
            for event in events:
                crossings.append({**tag, **event})
            for k in ('arrivals','departures'):
                assert sum(e['kind'] == k for e in events) == full[-1][k]-actual[k]
            s = run['stats']
            assert abs(s['sent']-s['received']) < 1e-6
            metrics.append({**tag, **s})

assert len(annual) == 14400 and len(validation) == 504
rng = random.Random(6648)
for kind in 'im':
    print('Weekly CV', kind, len(cv[kind]), st.median(cv[kind]))
    for arm, ref in ([('B','A'),('D','B')] if kind == 'i' else [('B','A'), ('C','A'), ('B','C')]):
        for y in (2, 10, 25, 50, 100, 200):
            subset = [r for r in annual if r['year'] == y and (r['region']=='island') == (kind=='i')]
            a, b = [[r for r in subset if r['arm']==x] for x in (ref, arm)]
            assert [r['seed'] for r in a] == [r['seed'] for r in b] == seeds
            for k in ('people','births','deaths','hungerDeaths','children','kg','trout','grayling'):
                diff = [u[k]-v[k] for u,v in zip(b,a)]
                bounds = {}
                if kind=='i' and k in ('people','hungerDeaths'):
                    draws = sorted(sum(rng.choices(diff,k=12))/12 for _ in range(10000))
                    bounds = dict(low=round(draws[249],3),high=round(draws[9749],3))
                contrasts.append(dict(terrain=kind,contrast=arm+'-'+ref,year=y,measure=k,
                    delta=round(sum(diff),5),mean=round(st.mean(diff),5),
                    higher=sum(x>0 for x in diff),lower=sum(x<0 for x in diff),**bounds))
write('',annual)
write('-early',early)
write('-validation',validation)
write('-crossings',crossings)
write('-mechanisms',metrics)
write('-paired',contrasts)
