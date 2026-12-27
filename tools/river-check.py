"""Audit the published fish experiments and print paired contrasts using the standard library."""
import csv
import json
import random
import statistics
from pathlib import Path

root = Path(__file__).resolve().parents[1] / 'docs' / 'river-food'
seeds = [6648, 731, 2089, 3701, 4943, 5869, 7949, 8563, 9437, 10949, 12011, 13883]


def table(name, arms, years):
    with (root / name).open() as stream:
        raw = list(csv.DictReader(stream))
    data = {(int(r['seed']), r['arm'], int(r['year'])):
            {k: float(v) for k, v in r.items() if k != 'arm'} for r in raw}
    assert len(raw) == len(data)
    assert set(data) == {(s, a, y) for s in seeds for a in arms for y in years}
    for (s, a, y), r in data.items():
        assert r['people'] == 72 + r['births'] + r.get('arrivals', 0) - r['deaths']
        assert 0 <= r['hungerDeaths'] <= r['deaths']
        assert all(v >= 0 for v in r.values())
        if a.endswith('0'):
            assert r['kg'] == r['bankHours'] == r['troutEmpty'] == r['graylingEmpty'] == 0
            assert data[s, 'A0', y]['people'] == data[s, 'B0', y]['people']
        if 'troutSites' in r:
            for species in ('trout', 'grayling'):
                assert r[species + 'FirstZeroDay'] == 0 and r[species + 'MinAdults'] > 0
                assert r[species + 'Empty'] <= r[species + 'EverLost'] <= r[species + 'EverBare']
                assert r[species + 'EverBare'] <= r[species + 'Sites']
        if y > min(years):
            prev = data[s, a, y-1]
            for k in ('births', 'deaths', 'hungerDeaths', 'kg', 'troutLostRivers', 'graylingLostRivers'):
                assert r[k] >= prev[k]
    return data


def summarize(data, arm, year):
    rows = [data[s, arm, year] for s in seeds]
    keys = ('people', 'births', 'deaths', 'hungerDeaths', 'kg', 'troutAdults', 'graylingAdults',
            'troutEmpty', 'graylingEmpty', 'troutLostRivers', 'graylingLostRivers')
    print(arm, year, sum(r['people'] > 0 for r in rows),
          *[round(sum(r[k] for r in rows)) for k in keys])


def contrast(data, k):
    diff = [data[s, 'B', 200][k] - data[s, 'A', 200][k] for s in seeds]
    rng = random.Random(78)
    boot = sorted(statistics.mean(rng.choices(diff, k=len(diff))) for _ in range(10000))
    print(k, 'B minus A per island', round(statistics.mean(diff), 2),
          '95% bootstrap', round(boot[250], 2), round(boot[9749], 2),
          'higher', sum(v > 0 for v in diff), 'lower', sum(v < 0 for v in diff))


if __name__ == '__main__':
    seasonal = table('recovery.csv', ['A', 'B', 'A0', 'B0'], range(201))
    follow = table('follow.csv', ['A', 'B'], range(1, 201))
    runs = [json.loads(row) for row in (root / 'recovery-hourly.jsonl').read_text().splitlines()]
    clocks = {(r['seed'], r['arm'], r['day']): r for r in runs}
    assert len(clocks) == len(runs) == 12 * 2 * 12
    for s in seeds:
        for a in 'AB':
            for day in (0, 1, 3, 7, 14, 30, 60, 90):
                assert {**clocks[s, a, day], 'arm': 'A'} == clocks[s, 'A', day]
            for y, data in [(0, seasonal), (1, follow)]:
                r = clocks[s, a, 365*y]
                out = data[s, a, y]
                assert (r['people'], r['kg']) == (out['people'], out['kg'])
                for i, species in enumerate(('trout', 'grayling')):
                    assert r['fish'][i][0] == out[species+'Adults']
                    assert r['fish'][i][2] == out[species+'Empty']
    for name, result in [('seasonal', seasonal), ('follow', follow)]:
        print(name, 'year occupied people births deaths hunger kg trout grayling emptyT emptyG lostT lostG')
        for arm in 'AB':
            for year in (1, 5, 10, 25, 50, 100, 200):
                summarize(result, arm, year)
        for key in ('people', 'hungerDeaths', 'kg'):
            contrast(result, key)
    with (root / 'pulse.csv').open() as stream:
        pulse = list(csv.DictReader(stream))
    assert len(pulse) == len(seeds) * 2 * 16
    for a in 'AB':
        for y in range(16):
            rows = [r for r in pulse if r['arm'] == a and int(r['yearAfterTake']) == y]
            assert sorted(int(r['seed']) for r in rows) == sorted(seeds)
            for k in ('trout', 'grayling'):
                total = sum(int(r[k]) for r in rows)
                control = sum(int(r[k+'Control']) for r in rows)
                if y == 0:
                    assert 0.1 * control <= total < 0.1 * control + 396
                if y in (0, 1, 2, 3, 5, 8):
                    print('pulse', a, y, k, round(100 * total / control, 1))
