"""Common definitions for 12 paired, hourly island comparisons."""
import csv
import random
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


def pool(rows):
    out = {k: sum(row[k] for row in rows) for k,v in rows[0].items() if isinstance(v,(float,int))}
    occupied = sum(r['inhabited'] for r in rows)
    young = sum(r['withChildren'] for r in rows)
    measure(out)
    out.update(inhabited=occupied, withChildren=young)
    return out


def contrasts(data, limit, arms='QT'):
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
        a, b = [[window(arm,s,start,y) for s in seeds] for arm in arms]
        left, right = pool(a), pool(b)
        for k in (metrics[4:] if start else metrics):
            diffs = [t[k]-q[k] for q,t in zip(a,b)]
            boot = sorted(sum(diffs[i] for i in sample)/12 for sample in draws)
            yield dict(year=y, firstYear=start+1, metric=k, **{arms[0]:left[k], arms[1]:right[k]}, mean=sum(diffs)/12,
                       median=median(diffs), lower=sum(d<0 for d in diffs), equal=diffs.count(0),
                       higher=sum(d>0 for d in diffs), low=boot[250], high=boot[9749])
