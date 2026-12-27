"""Reconcile synthetic cohort and inventory totals before publishing any results."""
import csv
import json
import math
import random
import statistics
import sys
from pathlib import Path

root = Path(sys.argv[1]) / 'scale'
out = Path(__file__).resolve().parents[1] / 'docs/river-food'
partial = '--check-progress' in sys.argv
arms = 'AFKB'
groups = 'ivm'
ends = [92, 184, 275, 365]
years = [2, 50, 100, 150, 200]
annual, periods, checks, pairs, spoilage = [], [], [], [], []
classes = ('fresh','dried','durable')


def read(name, arm):
    with (out / name).open() as f:
        return [r for r in csv.DictReader(f) if r['arm'] == arm]


control = {(r['terrain'], int(r['seed']), int(r['year'])): r for r in read('scale.csv', 'B')}
hourly = {(r['terrain'], int(r['seed']), int(r['day'])): r for r in read('scale-season.csv', 'H')}
old = list(dict.fromkeys(seed for k, seed, y in control if k == 'i'))
new = random.Random(20261227).sample(range(100000, 10000000), 12)
assert len(control) == 4800 and len(set(old + new)) == 24 and len(hourly) == 96


def ready(path):
    return path.exists() and path.stat().st_size


def load(path):
    return json.loads(path.read_text())


def measured(p, k, seed, y):
    assert (root / f'{p}.{y}.log').read_text().splitlines()[-1] == 'balance 0'
    days = load(root / f'{p}.{y}.days')
    assert len(days) == 366 and all(d['seed'] == seed and d['day'] == t for t, d in enumerate(days))
    if y == 1:
        return days
    for a, b in zip([0] + ends, ends):
        left, right = days[a], days[b]
        row = dict(day=b, people=right['people'], hunger=right['hunger']-left['hunger'],
                   personDays=sum(d['people'] for d in days[a+1:b+1]),
                   stock=sum(c[1]+c[2] for c in right['camps']))
        for i, key in enumerate(['fresh', 'dried', 'durable']):
            for source, prefix in [('risk', 'exposure'), ('loss', 'rot'), ('landed', 'in')]:
                row[prefix+key] = right['inventory'][source][i]-left['inventory'][source][i]
            assert 0 <= row['rot'+key] <= row['exposure'+key]
        if y == 3:
            if k != 'v':
                ref = hourly[k, seed, b]
                assert all(row[field] == int(ref[field]) for field in ('people', 'hunger', 'personDays', 'stock'))
            checks.append({**tag, 'arm':'H', **{f:row[f] for f in ('day','people','hunger','personDays','stock')}})
        exposures.append({**tag, 'year':y, **row})
    if y == 3:
        spoilage.append({**tag,'arm':'H','personDays':sum(d['people'] for d in days[1:]),
                          **dict(zip(classes,days[-1]['inventory']['loss']))})
    return days


def run(p, k, seed, arm, end, days):
    path = root / f'{p}.{end}.{arm}'
    if partial and not ready(path):
        return
    assert not Path(str(path)+'.err').stat().st_size
    data = load(path)
    assert (data['generation'], data['kind'], data['seed'], data['scale']) == (arm, 'm' if k=='m' else 'i', seed, 'B')
    rows = data['annual']
    assert len(rows) == end-1 and rows[0]['people'] == days[2][-1]['people']
    assert rows[0]['hungerDeaths'] == days[1][-1]['hunger']+days[2][-1]['hunger']
    stats = data['stats']
    assert abs(stats['sent']-stats['received']) < 1e-6 and abs(stats['reliefGiven']-stats['reliefReceived']) < 1e-6
    assert abs(stats['deferred']-stats['arrived']-stats['pending']-stats['abandonedLoads']) < 1e-5
    assert abs(stats['milkKcal']-.8*stats['lactationKcal']) < 1e-4
    if end == 3:
        audit = data['check']
        assert len(audit['quarterly']) == 4 and abs(audit['converted']-audit['saved']) < 1e-4
        assert not rows[0]['founders'] and not rows[1]['outside']
        assert sum(q['hunger'] for q in audit['quarterly']) == rows[1]['hungerDeaths']-rows[0]['hungerDeaths']
        if arm in 'BF':
            agg = data['periods'][0]
            assert agg['personDays'] == sum(q.get('personDays',0) for q in audit['quarterly'])
            spoilage.append({**tag,'arm':arm,**{f:agg[f] for f in ('personDays',*classes)}})
        for b, q in zip(ends, audit['quarterly']):
            checks.append({**tag,'arm':arm,'day':b,**{f:q.get(f,0) for f in ('people','hunger','personDays','stock')}})
        return
    for y, row in enumerate(rows, 2):
        row['network'] = row['people']+row['outside']
        assert row['year'] == y and row['people'] == 72+row['births']-row['deaths']+row['arrivals']-row['departures']
        assert row['network'] == 72+row['founders']+row['births']-row['deaths']+row['externalBirths']-row['externalDeaths']
        assert all(math.isfinite(x) and x >= 0 for x in row.values())
        if k != 'v' and arm == 'A':
            ref = control[k,seed,y]
            assert all(float(ref[f]) == v for f,v in row.items() if f!='pairs'), (p,y,row,ref)
        annual.append({**tag,'arm':arm,**row})
    assert len(data['periods']) == 4
    for a,b,r in zip(years, years[1:], data['periods']):
        start, stop = rows[a-2], rows[b-2]
        delta = {f:stop[f]-start[f] for f in ('births','deaths','arrivals','departures','hungerDeaths')}
        assert r['year'] == b and r['observedBirths'] == delta['births']
        assert sum(r[f] for f in ('infant','juvenile','adult','elder')) == delta['deaths']
        assert sum(r[f+'Hunger'] for f in ('infant','toddler','child','adult')) == delta['hungerDeaths']
        assert 0 <= r['survived15'] <= r['birthCohort'] <= delta['births']
        if arm in 'BF':
            assert abs(sum(r[f] for f in ('fresh','dried','durable','overflow','drying'))-r['loss']) < .01
        else:
            for field in ('fresh','dried','durable'):
                r[field] = None
        periods.append({**tag,'arm':arm,'fromYear':a+1,**r,**delta})


exposures = []
for k in groups:
    for i, seed in enumerate(new if k=='v' else old):
        p = k+str(i)
        region = ('ridge' if i%2 else 'inlets') if k=='v' else control[k,seed,2]['region']
        tag = dict(terrain=k,region=region,seed=seed)
        if partial and not ready(root / (p+'.2')):
            continue
        days = {y:measured(p,k,seed,y) for y in (1,2,3) if not partial or ready(root / f'{p}.{y}')}
        for arm in arms:
            for horizon in (3,200):
                run(p,k,seed,arm,horizon,days)

print(len(annual)//199,'projections,',len(checks)//4,'short runs incl. references,',len(exposures)//4,'hourly inventories')
if partial:
    sys.exit(0)
assert len(annual) == 144*199 and len(periods) == 576 and len(checks) == 720 and len(exposures)==288

# Resample whole matched worlds, never residents or individual years.
rng = random.Random(20261227)
endpoints = {(r['terrain'],r['seed'],r['arm'],r['year']):r for r in annual}
short = {(r['terrain'],r['seed'],r['arm'],r['day']):r for r in checks}
assert len(endpoints) == len(annual) and len(short) == len(checks)
for k in groups:
    seeds = new if k=='v' else old
    def outcome(seed, arm, metric):
        last = endpoints[k,seed,arm,200]
        if metric=='occupied':
            return int(last['people']>0)
        if metric=='paired':
            return int(last['pairs']>0)
        if metric=='hungerError':
            return abs(sum(short[k,seed,arm,d]['hunger']-short[k,seed,'H',d]['hunger'] for d in ends))
        if metric=='stockError':
            # Total at the same date, scaled by the shared starting population.
            n = endpoints[k,seed,'A',2]['people']
            return abs(short[k,seed,arm,275]['stock']-short[k,seed,'H',275]['stock'])/max(1,n)
        if metric=='lateHunger':
            return last['hungerDeaths']-endpoints[k,seed,arm,50]['hungerDeaths']
        return last[metric]
    for seed in seeds:
        assert len({tuple(endpoints[k,seed,arm,2][f] for f in ('people','births','deaths','hungerDeaths','trout','grayling')) for arm in arms}) == 1
    for metric in ('people','network','occupied','paired','lateHunger','hungerError','stockError'):
        for arm in 'FKB':
            a = [outcome(seed,'A',metric) for seed in seeds]
            b = [outcome(seed,arm,metric) for seed in seeds]
            diff = [y-x for x,y in zip(a,b)]
            boot = sorted(sum(rng.choices(diff,k=12))/12 for _ in range(10000))
            pairs.append(dict(terrain=k,metric=metric,arm=arm,controlMean=statistics.mean(a),
                              trialMean=statistics.mean(b),delta=statistics.mean(diff),low=boot[249],
                              high=boot[9749],higher=sum(d>0 for d in diff),lower=sum(d<0 for d in diff),
                              tied=diff.count(0)))


def write(name, rows):
    with (out / ('generations'+name+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


write('',annual)
write('-periods',periods)
write('-hourly',exposures)
write('-check',checks)
assert len(spoilage)==108
write('-decay',spoilage)
write('-paired',pairs)
display = {
    'points':[{f:r[f] for f in ('terrain','region','seed','arm','year','people','network','pairs','hungerDeaths',
                               'births','deaths','arrivals','departures','troutLostRivers','graylingLostRivers')}
              for r in annual if r['year'] in years],
    'periods':[{k:round(v,5) if isinstance(v,float) else v for k,v in r.items()} for r in periods],
    'checks':checks,'pairs':pairs,'spoilage':spoilage,
}
body = Path(__file__).with_name('generations-view.html').read_text()
assert body.count('REPORT_DATA')==1
(out / 'generations.html').write_text(body.replace('REPORT_DATA',json.dumps(display,separators=(',',':'),allow_nan=False)))
