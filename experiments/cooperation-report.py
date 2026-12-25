"""Paired Q–T analysis. Supply a third argument for a short test build."""
import csv
import json
import sys
from pathlib import Path
from paired_islands import checks, contrasts, measure, metrics, pool, save, seeds, year_hours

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
