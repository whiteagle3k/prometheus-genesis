"""Audit the controls against the original study before interpreting the paired runs."""
import argparse
import csv
import json
import math
from pathlib import Path
from statistics import mean

parser = argparse.ArgumentParser()
parser.add_argument('scratch', type=Path)
parser.add_argument('--before', action='store_true', help='Validate only the untouched model')
args = parser.parse_args()
out = Path(__file__).resolve().parents[1] / 'docs/river-food'
cases = {'m0': (6648, 'Danube'), 'm2': (2089, 'Rhine'),
         'h0': (98858007, 'Rivers'), 'h13': (33896258, 'Ridge')}
stages = ['before'] if args.before else ['before', 'after']
assert __debug__
with (out/'dispersal.csv').open() as f:
    archive = {(int(r['seed']), int(r['rep']), int(r['year'])): r for r in csv.DictReader(f)
               if r['arm'] == ('D' if r['panel'] == 'm' else 'C')}
years = (10, 50, 200, 500, 750, 1000)
annual, endpoints, curves = [], [], []
fields = ('year people outside totalPopulation outerPeople regionalPairs regionalChildren pairs '
          'children camps births deaths externalBirths externalDeaths arrivals departures hungerDeaths '
          'outsideHunger dietDays outsideDays outerBirths outerDeaths outerIn outerOut outerDays '
          'outerHunger frontierKm everKm longest opens expeditions intoCentre underPressure priorGap '
          'viaUnion unionPressure localMoves localPressure eligibleDays pairedDays kinBlockedDays '
          'unmatchedDays remoteDays standing trout grayling').split()
extra = ('bankPlants bankGame bankFish packed foundings refusedSplits').split()
plot = 'totalPopulation people outside outerPeople regionalPairs frontierKm'.split()


def close(a, b):
    assert math.isclose(a, b, abs_tol=.001, rel_tol=1e-10), (a, b)


def checkpoint(tag, x, y, extinction):
    def flow(key):
        return y[key] - x[key]

    def rate(deaths, days):
        return 365000 * deaths / days if days else None

    return dict(**tag, **{k: y[k] for k in ['year', *plot, 'everKm', 'regionalChildren', 'pairs']},
                extinctAt=extinction if extinction and extinction <= y['year'] else None,
                localRate=rate(flow('hungerDeaths'), flow('dietDays')),
                regionalRate=rate(flow('hungerDeaths') + flow('outsideHunger'),
                                  flow('dietDays') + flow('outsideDays')),
                outerNatural=flow('outerBirths') - flow('outerDeaths'),
                outerNet=flow('outerIn') - flow('outerOut'),
                localNatural=flow('births') - flow('deaths'),
                netIn=flow('arrivals') - flow('departures'),
                **{k: flow(k) for k in ('intoCentre', 'viaUnion', 'priorGap', 'underPressure',
                                        'unionPressure', 'localMoves', 'localPressure')})


for key, (seed, region) in cases.items():
    mainland = key.startswith('m')
    policy = 'D' if mainland else 'C'
    for j in (1, 2):
        prefix = args.scratch/'hourly'/f'{key}.{j}'
        assert Path(str(prefix)+'.log').read_text().splitlines()[-1] == 'balance 0'
        days = json.loads(Path(str(prefix)+'.days').read_bytes())
        assert len(days) == 366 and all(d['day'] == t and d['seed'] == seed for t,d in enumerate(days))
    for rep in (1, 2):
        for stage in stages + (['area1000','mobility'] if mainland and not args.before else []):
            horizon = 200 if stage=='mobility' else 1000
            data = json.loads((args.scratch/stage/f'{key}.{rep}.{policy}').read_bytes())
            assert data['seed'] == seed and data['range']['rep'] == rep
            assert data['rangeArm'] == 'B' and 'redirects' in data
            assert bool(data.get('bankPolicy')) == mainland
            assert len(data['range']['weather']) == len(data['range']['events']) == 4*(horizon-2)
            history = data['annual']
            assert [r['year'] for r in history] == list(range(2, horizon+1))
            x = history[0]
            assert x['people'] == days[-1]['people'] and x['outside'] == (96 if mainland else 0)
            if stage == 'before':
                control = data
            else:
                for stream in ('weather','events'):
                    assert data['range'][stream] == control['range'][stream][:4*(horizon-2)]
                if stage=='area1000':
                    pilot = json.loads((args.scratch/'area'/f'{key}.{rep}.{policy}').read_bytes())
                    assert len(pilot['annual']) == 199
                    for y, z in zip(history,pilot['annual']):
                        assert {k:v for k,v in y.items() if k!='millennium'} == {k:v for k,v in z.items() if k!='millennium'}
                assert data.get('bankFit') == control.get('bankFit')
                assert all(x[k] == control['annual'][0][k] for k in fields)
            tag = dict(region=region, seed=seed, rep=rep, policy=policy, stage=stage)
            extinct = None
            for y in history:
                t = y['year']
                assert y['millennium'] == stage
                if stage == 'before' and t <= 200:
                    original = archive[seed, rep, t]
                    for field, value in original.items():
                        if field not in ('panel', 'region', 'seed', 'rep', 'arm') and value:
                            close(y[field], float(value))
                assert y['people'] == 72 + y['births'] - y['deaths'] + y['arrivals'] - y['departures']
                assert y['totalPopulation'] == y['people'] + y['outside']
                assert y['outside'] == x['outside'] + y['externalBirths'] - y['externalDeaths'] + y['departures'] - y['arrivals']
                assert y['outerPeople'] == y['outerIn'] - y['outerOut'] + y['outerBirths'] - y['outerDeaths']
                assert 0 <= y['unionPressure'] <= y['underPressure'] <= y['intoCentre']
                assert y['intoCentre'] == y['arrivals'] - x['arrivals']
                assert y['localPressure'] <= y['localMoves']
                assert y['regionalPairs'] * 2 <= y['totalPopulation']
                if not mainland:
                    assert y['outside'] == y['arrivals'] == y['departures'] == 0
                else:
                    close(y['available'] - y['unused'], sum(y[k] for k in extra[:3]))
                close(y['initial'] + y['grown'] - y['loss'] - y['picked'], y['standing'])
                close(y['sent'], y['delivered'] + y['lost'] + y['promised'])
                assert len(set((a,b) for a,b,n in y['map'])) == len(y['map'])
                assert sum(n for a,b,n in y['map']) == y['outside']
                assert sum(n for a,b,n in y['map'] if abs(a)>4 or b) == y['outerPeople']
                if y['totalPopulation'] == 0:
                    extinct = extinct or t
                if extinct:
                    assert not y['totalPopulation']
                habitat = y.get('habitat', {})
                assert bool(habitat) == (stage != 'before')
                counts = {k:habitat.get(k) for k in ('scouts','passes','declines','rerouted','avoided','lateralPeople')}
                close(y['frontierKm'],12*max((math.hypot(max(0, abs(u)-4), v) for u,v,n in y['map']),default=0))
                if habitat:
                    assert habitat['lateralPeople']==sum(n for u,v,n in y['map'] if v)
                for i,resource in enumerate(('Plants','Game','Fish')):
                    for name in ('opening','grown','standing','unmet'):
                        counts[resource+name.title()] = habitat[name][i] if mainland and habitat and stage!='mobility' else None
                    if counts[resource+'Opening'] is not None:
                        close(habitat['opening'][i]+habitat['grown'][i]-y['bank'+resource],habitat['standing'][i])
                annual.append(dict(**tag, **{k:y[k] for k in fields}, **{k:y.get(k) for k in extra},**counts))
                if t in years:
                    endpoints.append(checkpoint(tag, x, y, extinct))
            if not mainland:
                last = max((r for r in history if r['pairs']), key=lambda r:r['year'], default=x)
                counts = {k: history[-1][k]-last[k] for k in ('eligibleDays','pairedDays','kinBlockedDays',
                                                            'unmatchedDays','remoteDays','hungerDeaths')}
                waiting = counts['eligibleDays']-counts['pairedDays']
                assert waiting >= sum(counts[k] for k in ('kinBlockedDays','unmatchedDays','remoteDays'))
                print('Last census with a pair',last['year'],'later search days',waiting,counts)
            if horizon == 1000:
                curves.append(dict(**tag, **{k:[r[k] for r in history] for k in [*plot, 'map']}))
            print(region, rep, stage, 'Y10/50/200/500/750/1000',
                  [history[t-2]['totalPopulation'] for t in years if t<=horizon], 'extinct', extinct)

assert len(annual) == (7992 if args.before else 20776)
assert len(endpoints) == (48 if args.before else 132)
print('Verified all historical control fields through year 200 and', len(annual), 'annual rows')
for stage in stages + ([] if args.before else ['area1000']):
    for panel in ('D' if stage=='area1000' else 'DC'):
        group = [r for r in endpoints if r['stage']==stage and r['policy']==panel and r['year']==1000]
        print(stage, panel, {k: round(mean(r[k] for r in group), 3) for k in group[0]
                             if k not in ('seed','rep','year') and isinstance(group[0][k], (float,int))
                             and all(r[k] is not None for r in group)})
if args.before:
    raise SystemExit
for name,rows in [('millennium',annual), ('millennium-checkpoints',endpoints)]:
    with (out/(name+'.csv')).open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator='\n')
        writer.writeheader()
        for row in rows:
            writer.writerow({k:round(v,7) if isinstance(v,float) else v for k,v in row.items()})
html = Path(__file__).with_name('millennium-view.html').read_text()
assert html.count('@@RUNS@@') == 1
payload = json.dumps(curves, allow_nan=False, separators=(',',':')).replace('<',r'\u003c')
(out/'millennium.html').write_text(html.replace('@@RUNS@@',payload))
