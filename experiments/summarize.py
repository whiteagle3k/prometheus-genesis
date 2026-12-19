"""Build the English, offline Genesis long-run report from hourly simulations."""
import csv
import json
from collections import Counter
from pathlib import Path
from statistics import mean
from sys import argv

OUT = Path(__file__).resolve().parents[1] / 'docs' / 'evolution'
OUT.mkdir(exist_ok=True)
YEAR = 1152
NAMES = ['Sapiens', 'Neanderthals']
SPECIES = 'deer boar hare bison ibex moose fox wolf bear elephant'.split()
TRAITS = 'strength learn dexterity curious empathy immune'.split()
CONTEXT = 'greeting food water fire prey stone pain'.split()


def rows(path):
    with open(path) as f:
        return [json.loads(line) for line in f]


def write(name, data):
    with (OUT / name).open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=data[0], lineterminator='\n')
        writer.writeheader()
        writer.writerows(data)


def dominant(group, key):
    counts = group['sounds'].get(key, {})
    if not counts:
        return ''
    leaders = [form for form in counts if counts[form] == max(counts.values())]
    return '/'.join(sorted(leaders))


def summarize(prefix, trace):
    world = json.loads(Path(prefix + '.json').read_text())
    annual = rows(prefix + '.ndjson')
    seed = world['origin']
    assert len(annual) == 5001 and world['time'] == 5000 * YEAR + 8
    people = world['people']
    assert len(people) == 30 + world['counts']['births']
    assert all(p['died'] <= world['time'] for p in people)
    assert not any(p['parents'] and people[p['parents'][1]]['tribe'] != p['tribe'] for p in people)
    lineage = []
    for p in people:
        mother, father = p['parents'] or ('', '')
        row = dict(id=p['id'], name=p['name'], group=NAMES[p['tribe']],
                   sex='F' if p['sex'] else 'M', mother=mother, father=father,
                   generation=p['generation'], born=p['born'], died=p['died'],
                   reason=p['reason'])
        row.update({k: round(p['genes'][k], 6) for k in TRAITS})
        lineage.append(row)
    write(f'lineage-{seed}.csv', lineage)
    by_year = []
    chart = []
    for year, r in enumerate(annual):
        assert year == r['year'] and r['time'] == year * YEAR + 8
        assert sum(g['n'] for g in r['groups']) == 30 + r['births'] - r['deaths']
        assert r['hunts'] == sum(a[2] for a in r['animals'])
        for a, first in zip(r['animals'], annual[0]['animals']):
            assert a[0] == first[0] + a[1] - a[2] - a[3] >= 0
        row = {key: r[key] for key in ('year', 'births', 'deaths', 'hunts', 'internal',
                                        'external', 'raids', 'aid', 'meetings')}
        graph = []
        for i, g in enumerate(r['groups']):
            assert g['attempts'] == g['kills'] + g['escapes']
            fields = {k: g[k] for k in ('n', 'generation', 'female', 'mothers', 'fathers',
                                         'attempts', 'kills', 'meat', 'fruit', 'shortages')}
            fields.update(zip(['food', 'water', 'wood'], g['stores']))
            fields.update({k: None if v is None else round(v, 5)
                           for k, v in (g['genes'] | g['skills']).items()})
            fields.update(zip(['spark', 'light', 'heat'], g['methods']))
            fields.update({'signal_' + k: dominant(g, k) for k in CONTEXT})
            row.update({('s_' if i == 0 else 'n_') + k: v for k, v in fields.items()})
            graph.extend((g['n'], g['generation'], g['kills']))
        row.update(zip(SPECIES, [a[0] for a in r['animals']]))
        row.update(zip(['spark_left', 'light_left', 'heat_left'], r['minerals']))
        by_year.append(row)
        chart.append(graph + [r['births'], r['deaths'], r['external'], sum(a[0] for a in r['animals'])])
    write(f'annual-{seed}.csv', by_year)

    cohorts, deaths = [], []
    children = Counter(parent for p in people for parent in p['parents'])
    for i, name in enumerate(NAMES):
        group = [p for p in people if p['tribe'] == i]
        for year in range(0, 5000, 500):
            cohort = [p for p in group if p['parents'] and
                      year * YEAR + 8 < p['born'] <= (year + 500) * YEAR + 8]
            if not cohort:
                continue
            data = dict(seed=seed, group=name, start=year, end=year + 500, births=len(cohort),
                        max_generation=max(p['generation'] for p in cohort),
                        parents=sum(children[p['id']] > 0 for p in cohort))
            data.update({k: round(mean(p['genes'][k] for p in cohort), 5) for k in TRAITS})
            cohorts.append(data)
        causes = Counter(p['reason'].split(' with ')[0] for p in group)
        deaths.append(dict(seed=seed, group=name, total=len(group),
                           end_hour=max(p['died'] for p in group),
                           last_birth=max(p['born'] for p in group),
                           max_generation=max(p['generation'] for p in group),
                           **{key: causes[key] for key in ['Hunger','Thirst','Old age','Fever',
                                                            'Injury or exposure','Clash']}))
    diagnostics = []
    for d in rows(trace):
        if d['type'] != 'death':
            continue
        p = people[d['id']]
        assert (p['died'], p['reason']) == (d['time'], d['reason'])
        if d['reason'] != 'Thirst':
            continue
        trail = d['trail']
        cells = [(x,z) for _,x,z in trail]
        diagnostics.append(dict(seed=seed, group=NAMES[d['group']], id=d['id'],
                                hour=d['time'], distance=d['distance'], water=d['store'][1],
                                prior_water=int(d['alwaysStocked']), distinct_cells=len(set(cells)),
                                drink_steps=sum(a=='drink' for a,_,_ in trail),
                                trail=' '.join(f'{x},{z}' for x,z in cells)))
    return chart, cohorts, deaths, diagnostics


if __name__ == '__main__':
    data, births, losses, paths = {}, [], [], []
    for seed, prefix, trace in [(731, argv[1], argv[2]), (331, argv[3], argv[4])]:
        chart, cohorts, deaths, diagnostics = summarize(prefix, trace)
        assert deaths[0]['seed'] == seed
        data[seed] = chart
        births.extend(cohorts)
        losses.extend(deaths)
        paths.extend(diagnostics)
    write('cohorts.csv', births)
    write('losses.csv', losses)
    write('routes.csv', paths)
    page = Path(__file__).with_name('report.html').read_text()
    report = page.replace("JSON.parse('{}')", json.dumps(data, separators=(',',':')))
    sample = [r for r in births if r['seed'] == 331 and r['group'] == 'Neanderthals']
    report = report.replace("JSON.parse('[]')", json.dumps(sample, separators=(',', ':')))
    (OUT / 'index.html').write_text(report)
