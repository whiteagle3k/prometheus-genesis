"""Paired Q–T analysis. Supply a third argument for a short test build."""
import csv
import json
import random
import sys
from pathlib import Path
from statistics import median

seeds = [6648, 731, 2089, 3701, 4943, 5869, 7949, 8563, 9437, 10949, 12011, 13883]
checks = [1, 5, 10, 20, 50, 100, 150, 200]
year_hours = 365 * 24
metrics = ['people', 'children', 'inhabited', 'withChildren', 'hunger', 'youngHunger', 'deaths',
           'hungerRate', 'births', 'emptyPercent', 'moves', 'deliveries', 'kills',
           'meatDaily', 'plantDaily', 'fishDaily', 'kmDaily']


def save(file, rows):
    fields = list(dict.fromkeys(k for row in rows for k in row))
    with file.open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fields, lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


def measure(row):
    hours = row['hours']
    row['inhabited'] = int(row['people'] > 0)
    row['withChildren'] = int(row['children'] > 0)
    row['personYears'] = hours / year_hours
    row['hungerRate'] = 100 * year_hours * row['hunger'] / hours if hours else 0
    row['emptyPercent'] = 100 * row['emptyWeeks'] / max(1, row['residentWeeks'])
    for k in ('meat', 'plant', 'fish', 'walkKm'):
        row['kmDaily' if k == 'walkKm' else k+'Daily'] = 24 * row[k] / hours if hours else 0


def read(folder, limit):
    archive = Path(__file__).resolve().parents[1] / 'docs/range/annual.csv'
    with archive.open() as f:
        old = {(int(r['seed']), int(r['year'])): r for r in csv.DictReader(f) if r['arm'] == 'Q'}
    table = {}
    for arm in 'QT':
        for seed in seeds:
            file = folder / f'{arm}-{seed}.ndjson'
            values = [json.loads(line) for line in file.read_text().splitlines()[:limit+1]]
            assert len(values) == limit+1 or values[-1]['people'] == 0, (arm, seed, len(values))
            previous = None
            for y in range(limit+1):
                row = dict(values[min(y, len(values)-1)])
                row['carried'] = int(y >= len(values))
                if row['carried']:
                    assert row['people'] == 0
                    row.update(year=y, hash='')
                assert (row['seed'], row['year'], row['arm']) == (seed, y, arm)
                assert row['people'] == 72 + row['births'] - row['deaths']
                assert row['people'] >= row['children'] >= 0
                assert row['youngHunger'] <= row['hunger'] <= row['deaths']
                assert row['hunger'] == sum(row['loss'])
                assert row['hours'] == sum(row['exposure'])
                assert row['elapsed'] == y*year_hours or row['people'] == 0
                assert row['separatedWeeks'] <= row['emptyWeeks'] <= row['residentWeeks']
                if previous:
                    for k in ('hours','elapsed','births','deaths','hunger','youngHunger','moves'):
                        assert row[k] >= previous[k], (arm, seed, y, k)
                if arm == 'Q' and y <= 10:
                    for k in ('hash','people','births','children','hunger','moves','hours','deaths',
                              'deliveries','delivered','expense','eaten','plant','fish','meat'):
                        assert str(row[k]) == old[seed, y][k], (seed, y, k)
                if arm == 'T':
                    assert row['area'] == table['Q', seed, y]['area']
                    assert row['driveKills'] <= row['driveStrikes'] <= row['strikes']
                    assert row['earlyArrivals'] <= row['earlyMoves'] and row['earlyArrivals'] <= row['moves']
                    assert row['childKcal'] <= row['plant']
                for s, n in zip(('spring','summer','autumn','winter'),row.pop('loss')):
                    row[s] = n
                row.pop('exposure')
                measure(row)
                table[arm, seed, y] = row
                previous = row
    return table


def pool(rows):
    out = {k: sum(row[k] for row in rows) for k,v in rows[0].items() if isinstance(v,(float,int))}
    occupied = sum(r['inhabited'] for r in rows)
    young = sum(r['withChildren'] for r in rows)
    measure(out)
    out.update(inhabited=occupied, withChildren=young)
    return out


def contrasts(data, limit):
    rng = random.Random(731)
    draws = [[rng.randrange(12) for _ in seeds] for _ in range(10000)]
    def window(arm, seed, start, end):
        r = data[arm, seed, end].copy()
        if start:
            # Only interval flows enter this comparison. Subtract exposure
            # before calculating the rates in the second century.
            base = data[arm, seed, start]
            for k in ('hours','hunger','youngHunger','births','deaths','emptyWeeks','residentWeeks',
                      'moves','deliveries','kills','meat','plant','fish','walkKm'):
                r[k] -= base[k]
            assert r['hours'] > 0
            measure(r)
        return r

    periods = [(0,y) for y in checks if y <= limit]
    if limit == 200:
        periods.append((100,200))
    for start,y in periods:
        a, b = [[window(arm,s,start,y) for s in seeds] for arm in 'QT']
        left, right = pool(a), pool(b)
        for k in (metrics[4:] if start else metrics):
            diffs = [t[k]-q[k] for q,t in zip(a,b)]
            boot = sorted(sum(diffs[i] for i in sample)/12 for sample in draws)
            yield dict(year=y, firstYear=start+1, metric=k, Q=left[k], T=right[k], mean=sum(diffs)/12,
                       median=median(diffs), lower=sum(d<0 for d in diffs), equal=diffs.count(0),
                       higher=sum(d>0 for d in diffs), low=boot[250], high=boot[9749])


def build(folder, out, limit=200):
    assert 1 <= limit <= 200
    data = read(folder,limit)
    out.mkdir(exist_ok=True,parents=True)
    save(out/'annual.csv',list(data.values()))
    save(out/'paired.csv',list(contrasts(data,limit)))
    save(out/'endpoints.csv',[r for r in data.values() if r['year']==limit])
    keys = ['people','children','hunger','youngHunger','hours','moves','deliveries','deaths','births',
            'childKcal','driveKills','earlyArrivals','cacheDelivered','neighborCare','localCare','relays',
            'emptyWeeks','residentWeeks','driveStrikes','childLoads','refugeTrips']
    runs = {a: {s: [[data[a,s,y].get(k,0) for k in keys] for y in range(limit+1)] for s in seeds} for a in 'QT'}
    payload = json.dumps(dict(keys=keys,seeds=seeds,runs=runs,limit=limit), separators=(',',':'),allow_nan=False)
    (out/'series.js').write_text('const comparison='+payload+';\n')
    for y in checks:
        if y <= limit:
            for a in 'QT':
                group=pool([data[a,s,y] for s in seeds])
                print(a,y,*[round(group[k],3) for k in metrics])


if __name__ == '__main__':
    build(Path(sys.argv[1]), Path(sys.argv[2]), int(sys.argv[3]) if len(sys.argv)>3 else 200)
