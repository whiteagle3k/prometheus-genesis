"""Audit matched runs and publish aggregates only. Run after provision-runs.py --field."""
import argparse
import csv
import json
import math
from pathlib import Path
import random
from statistics import mean

parser = argparse.ArgumentParser()
parser.add_argument('scratch', type=Path)
parser.add_argument('--progress', action='store_true', help='Validate finished jobs without publishing')
args = parser.parse_args()
raw = args.scratch / 'hourly'
runs = args.scratch / 'forecast'
out = Path(__file__).resolve().parents[1] / 'docs/river-food'
assert __debug__ and (raw / 'mode').read_text().strip() == '1'
ends = (92, 184, 275, 365)
plants = 'raspberry blackberry strawberry tubers pear hazel rowan sloe acorn apple roots bilberry rhizomes seeds walnut'
groups, arms = 'ivm', 'ATB'
data = {name: [] for name in ('', 'hourly', 'check', 'rivers', 'summary', 'fertility', 'shortfalls', 'visits', 'effects')}


def read(p):
    return json.loads(p.read_bytes())


def select(row, fields):
    return {f: row[f] for f in fields.split()}


def total(rows, key):
    return sum(row[key] for row in rows)


def close(x, y):
    assert math.isclose(x, y, rel_tol=1e-9, abs_tol=.001), (x, y)


def delta(a, b, fields):
    return {f: b[f] - a[f] for f in fields.split()}


def stock(day):
    return sum(c[1]+c[2] for c in day['camps'])


def landed(a, b):
    return [sum(c[i] for c in b['camps']) - sum(c[i] for c in a['camps']) for i in (3, 4, 5)]


with (out/'provision.csv').open() as f:
    reference = {(x['terrain'], int(x['seed']), int(x['year'])): x
                 for x in csv.DictReader(f) if x['arm'] == 'B'}
assert len(reference) == 36*199
sites = [(k, seed) for k, seed, y in reference if y == 2]


def hourly(tag, prefix):
    previous = None
    for y in range(1, 4):
        name = f'{prefix}.{y}'
        if args.progress and not (raw/(name+'.ok')).exists():
            break
        assert (raw/(name+'.ok')).exists()
        assert (raw/(name+'.log')).read_text().splitlines()[-1] == 'balance 0'
        days = read(raw/(name+'.days'))
        assert len(days) == 366
        a, b = days[0], days[-1]
        for j, d in enumerate(days):
            assert d['day'] == j and d['seed'] == tag['seed'] and d['arm'] == 'B'
            for key in ('crops', 'standing', 'limit'):
                assert len(d[key]) == 15 and min(d[key]) >= 0
            close(sum(d['crops']), landed(a, d)[0])
        if y == 1:
            assert a['people'] == 72
        else:
            assert all(a[f] == previous[f] for f in 'people camps reserve draw refill grams trout grayling standing'.split())
        world = read(raw/name)
        assert world['time'] == 8+8760*y and world['origin'] == tag['seed']
        assert all(world['logisticsStudy'][f] for f in ['sharing','carry','dayOne','birthsInTransit'])
        deaths = [p for p in world['people'] if world['time']-8760 < (p.get('died') or 0) <= world['time']]
        assert sum(p['reason']=='Hunger' for p in deaths) == b['hunger'] == len(read(raw/(name+'.loss')))
        born = sum(world['time']-8760 < p['born'] <= world['time'] for p in world['people'])
        assert a['people']+born-len(deaths) == b['people']
        plant, game, fish = landed(a, b)
        data['hourly'].append(dict(**tag, year=y, births=born, deaths=len(deaths),
            **select(b,'people hunger reserve trout grayling'), personDays=total(days[:-1], 'people'),
            stock=stock(b), autumn=stock(days[275]), withdrawn=b['draw']-a['draw'],
            expense=b['expense']-a['expense'], plant=plant, game=game, fish=fish,
            fishKg=(b['grams']-a['grams'])/1000, **dict(zip(plants.split(), b['crops']))))
        previous = b
        if y == 3:
            for start, end in zip((0, *ends), ends):
                a, b = days[start], days[end]
                plant, game, fish = landed(a, b)
                data['check'].append(dict(**tag, arm='H', day=end, people=b['people'],
                    personDays=total(days[start:end],'people'), hunger=b['hunger']-a['hunger'],
                    stock=stock(b), reserve=b['reserve'], withdrawn=b['draw']-a['draw'],
                    landed=plant+game, fish=fish,
                    demand=b['expense']-a['expense'],
                    eaten=sum(sum(c[6:9]) for c in b['camps'])-sum(sum(c[6:9]) for c in a['camps']),
                    waste=sum(sum(c[9:12]) for c in b['camps'])-sum(sum(c[9:12]) for c in a['camps'])))


fishfields = 'trout grayling troutReach graylingReach'
census = 'people births deaths arrivals departures hungerDeaths camps children outside network women men possible pairs'
account = 'eligibleDays pairedDays unmatchedDays kinBlockedDays remoteDays partnerAge cooldown exposed nutrition opportunity starts visits'
small = 'smallDays smallEmpty smallEligible smallPaired smallFree smallKin smallRemote smallStarts'
ages = 'infantHunger toddlerHunger childHunger adultHunger'
trends = 'dietDays adultDays proteinLow plant root nut game fish proteinG fatG carbG oral milk processing limited'
river = 'troutCaught graylingCaught troutLostRivers graylingLostRivers'
flows = 'births deaths hungerDeaths arrivals departures'
differences = set()


def check_run(tag, prefix, end, arm):
    name = f'{prefix}.{end}.{arm}'
    visit_trial = arm in 'VL'
    path = (args.scratch/'visits' if visit_trial else runs)/name
    if args.progress and not path.exists():
        return
    assert (path.parent/(name+'.err')).stat().st_size == 0
    run = read(path)
    assert (run['seed'], run['fieldArm']) == (tag['seed'],arm)
    rows = run['annual']
    assert len(rows) == end-1
    for y, row in enumerate(rows,2):
        assert row['year'] == y
        assert all(math.isfinite(x) and x >= -1e-6 for x in row.values()), (name,y)
    if arm == 'N':
        data['rivers'].extend(dict(**tag, **r) for r in rows)
        return rows
    assert run['kind'] == ('m' if tag['terrain']=='m' else 'i')
    assert run['cadence'] == run['provisioning'] == 'B'
    a, b = rows[0], rows[-1]
    stats, budget = run['stats'], run['budget']
    close(stats['milkKcal'], .8*stats['lactationKcal'])
    close(stats['milkKcal'], b['milk'])
    close(b['processing'], b['milk']/4)
    close(stats['deferred'], stats['arrived']+stats['pending']+stats['abandonedLoads'])
    for f, g in [('sent','received'),('reliefGiven','reliefReceived')]:
        close(stats[f],stats[g])
    assert b['dietDays'] == budget['personDays'] == total(run['periods'],'personDays')
    for f in ['plant','game','fish']:
        close(b[f]*2400, budget[f])
    for r in rows:
        r['network'] = r['people']+r['outside']
        assert r['people'] == 72+r['births']-r['deaths']+r['arrivals']-r['departures']
        assert r['outside'] == r['founders']+r['externalBirths']-r['externalDeaths']+r['departures']-r['arrivals']
        assert r['eligibleDays'] >= sum(select(r,'pairedDays unmatchedDays kinBlockedDays remoteDays').values())
        assert r['smallEligible'] >= sum(select(r,'smallPaired smallFree smallKin smallRemote').values())
        assert r['smallEmpty'] <= r['smallDays'] and r['nutrition'] <= r['exposed']+1e-4
        assert r['proteinLow'] <= r['adultDays'] <= r['dietDays']
        close((r['proteinG']+r['carbG'])*4+r['fatG']*9, r['oral'])
        close(r['initial']+r['grown']-r['loss']-r['picked'], r['standing'])
        if arm in 'BL':
            close(r['plant'], r['picked'])
    if end == 3:
        audit = run['check']
        close(audit['converted'],audit['saved'])
        assert len(audit['quarterly']) == 4 and not any(r['outside'] or r['founders'] for r in rows)
        for day, q in zip(ends,audit['quarterly']):
            data['check'].append(dict(**tag,arm=arm,day=day,
                **select(q,'people personDays hunger stock reserve withdrawn landed fish demand eaten waste')))
        assert total(audit['quarterly'],'hunger') == b['hungerDeaths']-a['hungerDeaths']
        close(total(audit['quarterly'],'withdrawn'),stats['quickDraw']+stats['slowDraw'])
        close(total(audit['quarterly'],'eaten'), b['oral']-b['milk'])
        trace = args.scratch/'trace'/name
        if not args.progress or trace.exists():
            replay = read(trace)
            losses = replay.pop('lossTrace')
            assert replay == read(path) and len(losses) == b['hungerDeaths']-a['hungerDeaths']
            keys = 'infant absent short stock elsewhere near spare'.split()
            assert all(1<=x['day']<=365 and x['spare']<=x['near']<=x['elsewhere'] for x in losses)
            data['shortfalls'].append(dict(**tag,arm=arm,deaths=len(losses),
                **{f:total(losses,f) for f in keys},
                small=sum(x['people']<=8 for x in losses),debtDays=total(losses,'debt')))
        return rows
    for r in rows:
        if not visit_trial:
            data[''].append(dict(**tag, arm=arm, year=r['year'],
                **select(r,' '.join([census,fishfields,river,trends,'exposed starts']))))
        if arm == 'A':
            prior = reference[tag['terrain'],tag['seed'],r['year']]
            if any(int(v)!=r[f] for f,v in prior.items() if f in r):
                differences.add((tag['terrain'],tag['seed']))
    assert [r['year'] for r in run['periods']] == [50,100,150,200]
    for start, p in zip((2,50,100,150), run['periods']):
        flow = delta(rows[start-2], rows[p['year']-2], ' '.join([flows,account,small,ages]))
        assert flow['births'] == p['observedBirths']
        assert flow['deaths'] == sum(select(p,'infant juvenile adult elder').values())
        assert flow['hungerDeaths'] == sum(select(flow,ages).values())
        assert 0 <= p['survived15'] <= p['birthCohort'] <= flow['births']
        if not visit_trial:
            data['fertility'].append(dict(**tag, arm=arm, start=start+1, **flow,
                **select(p,'year personDays birthCohort survived15 hungerWinter winterDays winterShort sumF doubleBirths unions unionMoves borderUnions')))
    def last(key):
        return max((r['year'] for prev,r in zip(rows,rows[1:]) if r[key]>prev[key]), default=0)
    def first(key):
        return next((r['year'] for r in rows if not r[key]),0)
    summary = dict(**tag,arm=arm, initial=a['people'], maleKcal=run['adultKcal'][0], femaleKcal=run['adultKcal'][1],
        childScale=run['childScale'], **select(b,' '.join([census,fishfields,river,trends,account,small,ages,
        'effort skipped grown loss picked standing'])),
        initialRations=b['initial'], lastBirth=last('births'), lastHunger=last('hungerDeaths'),
        lastPair=max((r['year'] for r in rows if r['pairs']),default=0), firstEmpty=first('people'),
        troutLoss=first('troutReach'),graylingLoss=first('graylingReach'),
        troutZero=first('trout'),graylingZero=first('grayling'),
        hungerRate=365000*(b['hungerDeaths']-a['hungerDeaths'])/b['dietDays'],
        lowPct=100*b['proteinLow']/b['adultDays'], shortPct=100*budget['daysShort']/b['dietDays'],
        survived15=total(run['periods'],'survived15'),birthCohort=total(run['periods'],'birthCohort'))
    if not visit_trial:
        data['summary'].append(summary)
    if tag['terrain']!='m' and arm!='T':
        assert arm in 'VB' or b['visits']==0
        data['visits'].append(dict(**tag,arm=arm,
            **select(summary,'people children pairs births deaths hungerDeaths hungerRate lastBirth lastPair firstEmpty '+account)))
    return rows


for k in groups:
    seeds = [s for g,s in sites if k==g]
    assert len(set(seeds)) == len(seeds) == 12
    for i, seed in enumerate(seeds):
        tag = dict(terrain=k, region=reference[k,seed,2]['region'], seed=seed)
        prefix = f'{k}{i}'
        hourly(tag,prefix)
        control = check_run(tag,prefix,200,'N')
        for arm in (arms if k=='m' else arms+'VL'):
            quick = check_run(tag,prefix,3,arm) if arm in arms else None
            long = check_run(tag,prefix,200,arm)
            if control and long:
                assert select(control[0],fishfields)==select(long[0],fishfields)
            if quick and long and k!='m':
                assert quick == long[:2]

print('Checked', {k or 'annual':len(rows) for k,rows in data.items()})
print('Previous publication with a different census', sorted(differences))
assert differences <= {('i',10949)}
if args.progress:
    raise SystemExit

for name, expected in zip(data, (21492,108,576,7164,108,432,108,96)):
    assert len(data[name]) == expected
assert len(set(sites)) == 36


def lookup(rows, fields):
    index = {tuple(select(r,fields).values()): r for r in rows}
    assert len(rows) == len(index)
    return index


years = lookup(data['hourly'], 'terrain seed year')
checks = lookup(data['check'], 'terrain seed arm day')
scores = lookup(data['summary'], 'terrain seed arm')
visits = lookup(data['visits'], 'terrain seed arm')
rivers = lookup(data['rivers'], 'terrain seed year')
metrics = 'people network births deaths hungerDeaths hungerRate pairs children camps lowPct shortPct trout grayling troutCaught graylingCaught'
errors = 'stockError reserveError withdrawalError foodError peopleError hungerError catchError troutError graylingError'
for (k, seed, arm), s in scores.items():
    def check(a):
        qs = [checks[k,seed,a,t] for t in ends]
        return dict(autumn=qs[2]['stock'], reserve=qs[-1]['reserve'], people=qs[-1]['people'],
                    hungry=total(qs,'hunger'), withdrawn=total(qs,'withdrawn'),
                    delivery=total(qs,'landed')+total(qs,'fish'))
    h, p = check('H'), check(arm)
    assert years[k,seed,2]['people'] == s['initial']
    assert all(years[k,seed,2][f] == rivers[k,seed,2][f] for f in ('trout','grayling'))
    assert not years[k,seed,1]['hunger'] and not years[k,seed,2]['hunger']
    for key, f in zip(errors.split(),'autumn reserve withdrawn delivery people hungry'.split()):
        s[key] = abs(p[f]-h[f])/(s['initial'] if key not in ('peopleError','hungerError') else 1)
    index = [i for land,i in sites if land==k].index(seed)
    short = read(runs/f'{k}{index}.3.{arm}')['annual']
    s['checkKg'] = short[1]['kg'] - short[0]['kg']
    s['hourlyKg'] = years[k,seed,3]['fishKg']
    s['catchError'] = abs(s['checkKg']-s['hourlyKg'])
    for species in ('trout','grayling'):
        s[species+'NoTake'] = rivers[k,seed,200][species]
        s[species+'Check'] = short[1][species]
        s[species+'Hourly'] = years[k,seed,3][species]
        s[species+'Error'] = abs(short[1][species]-years[k,seed,3][species])

# Separate low adult numbers from disappearance of the final surviving cohort.
# Sum the two series over the same period to include post-collapse recovery.
for s in scores.values():
    for species in ('trout','grayling'):
        for suffix in ('AdultYears','NoTakeYears','EmptyYears','NoAdultYears','Recovered'):
            s[species+suffix] = 0
for r in data['']:
    if r['year'] == 2:
        continue
    k,seed,arm,year = r['terrain'],r['seed'],r['arm'],r['year']
    s = scores[k,seed,arm]
    for species in ('trout','grayling'):
        s[species+'AdultYears'] += r[species]
        s[species+'NoTakeYears'] += rivers[k,seed,year][species]
        s[species+'EmptyYears'] += int(r[species+'Reach'] == 0)
        s[species+'NoAdultYears'] += int(r[species] == 0)
        if r[species] and s[species+'NoAdultYears']:
            s[species+'Recovered'] = 1

# Resample whole matched scenarios. Do not treat calendar years as independent replicates.
rng = random.Random(20261228)
for panel in ('i','v','iv','m'):
    cohort = [site for site in sites if site[0] in panel]
    n = len(cohort)
    samples = [rng.choices(range(n), k=n) for _ in range(10000)]
    contrasts = ['AT','TB','AB']
    if panel!='m':
        contrasts.extend(['AV','LB'])
    for contrast in contrasts:
        visit = contrast in ('AV','LB')
        sample = visits if visit else scores
        names = 'people pairs births hungerRate visits remoteDays exposed' if visit else metrics+' '+errors
        for metric in names.split():
            diff = [sample[k,s,contrast[1]][metric]-sample[k,s,contrast[0]][metric] for k,s in cohort]
            estimates = sorted(sum(diff[i] for i in sample)/n for sample in samples)
            data['effects'].append(dict(panel=panel,contrast=contrast,metric=metric,n=n,
                delta=mean(diff),lo=estimates[249],hi=estimates[9749],
                up=sum(x>0 for x in diff),down=sum(x<0 for x in diff),ties=diff.count(0)))


def rounded(x):
    return round(x,6) if isinstance(x,float) else x


series = 'people pairs children hungerDeaths trout grayling troutReach graylingReach'
payload = dict(summary=data['summary'],visits=data['visits'],shortfalls=data['shortfalls'],check=data['check'],series=series.split(),
               annual=[[r['terrain'],r['seed'],r['arm'],r['year'],*select(r,series).values()] for r in data['']],
               rivers=[[r['terrain'],r['seed'],r['year'],r['trout'],r['grayling']] for r in data['rivers']])
html = Path(__file__).with_name('field-view.html').read_text()
assert html.count('@@DATA@@') == 1
html = html.replace('@@DATA@@', json.dumps(payload,allow_nan=False,separators=(',',':')))
for key, rows in data.items():
    filename = 'field'+('-'+key if key else '')+'.csv'
    with (out/filename).open('w',newline='') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator='\n')
        writer.writeheader()
        for row in rows:
            assert row.keys()==rows[0].keys()
            writer.writerow({k:rounded(v) for k,v in row.items()})
(out/'field.html').write_text(html)
