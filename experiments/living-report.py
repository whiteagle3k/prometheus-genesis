"""Validate and summarize a complete local decision-panel experiment."""
import csv
import json
from pathlib import Path
import random
from statistics import median
import sys

SEEDS = [6648, 731, 2089, 3701, 4943, 5869, 7949, 8563, 9437, 10949, 12011, 13883]
DAYS = [0, 7, 30, 90, 180, 270] + [365*i for i in range(1, 21)]
METRICS = ['population', 'founders', 'children', 'camps', 'initialCamps', 'surviving', 'personYears',
           'births', 'deaths', 'childrenLost', 'hunger', 'thirst', 'hunts', 'illness', 'invented',
           'retained', 'carriers', 'lessons', 'uses', 'between', 'signalUsers', 'teacher', 'student', 'local']


def lines(path):
    return [json.loads(s) for s in path.read_text().splitlines()]


def table(path, rows):
    with path.open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=rows[0].keys(), lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


def training(root, out):
    counts, packages, tapes = [], [], []
    for seed in SEEDS:
        info = lines(root / 'panel' / f'uptake-{seed}.ndjson')
        assert [x['day'] for x in info] == list(range(0, 365, 5))
        counts.extend(dict(seed=seed, **row) for row in info)
        tape = json.loads((root / 'panel' / f'tape-{seed}.json').read_text())
        tapes.append(dict(seed=seed, **tape))
        decisions = [(actor, a) for hour in tape['record'].values() for actor, a in hour.items()]
        assert len(decisions) == sum(row['applied'] for row in info)
        assert all(.65 <= a['confidence'] <= 1 for _, a in decisions)
    for req in sorted((root / 'queries').glob('*.receipt'), key=lambda p: int(p.stem.split('-')[0][3:])):
        day = int(req.stem.split('-')[0][3:])
        reservation, result = lines(req)
        assert reservation['count'] == result['count']
        assert result['model'] == 'gemini-decision-2'
        answers = result.get('answers', [])
        packages.append(dict(day=day, sent=result['count'], status=result.get('status',0),
                             returned=len(answers), eligible=sum(a['confidence']>=.65 for a in answers),
                             tokens=result.get('tokens',0), ms=result.get('ms',0)))
    for day in range(0,365,5):
        for result, per_island in [('sent', 'queries'), ('eligible','eligible')]:
            assert sum(p[result] for p in packages if p['day']==day)==sum(c[per_island] for c in counts if c['day']==day)
    table(out/'requests.csv', packages)
    table(out/'training.csv', counts)
    with (out/'accepted.ndjson').open('w') as f:
        for t in tapes:
            print(json.dumps(t,separators=(',',':')),file=f)
    details = []
    for t in tapes:
        for at, choices in t['record'].items():
            for actor, choice in choices.items():
                _, top, alternative, *_ = json.loads(choice['signature'])
                assert choice['pick'] in [top,alternative]
                details.append(dict(seed=t['seed'], hour=int(at), role='person' if actor.startswith('p') else 'camp',
                                    actor=actor, local=top, alternative=alternative, selected=choice['pick'],
                                    confidence=choice['confidence'], switched=int(choice['pick']!=top)))
    table(out/'choices.csv', details)
    stats = {k:sum(r[k] for r in packages) for k in ('sent','returned','eligible','tokens')}
    stats.update(batches=len(packages), accepted=len(details), switched=sum(a['switched'] for a in details),
                 camps=sum(a['role']=='camp' for a in details))
    print('Gemini',stats)
    return stats,tapes


def census(root,out,tapes):
    data = {}
    for i,seed in enumerate(SEEDS):
        for arm in 'ABC':
            entries = lines(root/'panel'/f'{arm}-{seed}.ndjson')
            assert [r['day'] for r in entries] == DAYS, (arm,seed,entries[-1]['day'])
            for row in entries:
                assert row['seed']==seed and row['arm']==arm
                assert row['population']==72+row['births']-row['deaths']
                assert row['deaths']==sum(row['causes'].values())
                assert row['retained']<=row['invented']<=8
                assert row['carriers']<=row['population']
                row['surviving']=int(row['population']>0)
                row['personYears']=round(row['hoursLived']/8760,6)
                data[seed,arm,row['day']]=row
            if arm=='A':
                assert entries[-1]['student']==entries[-1]['teacher']==0
            else:
                first=data[seed,arm,365]
                assert first['hash']==tapes[i]['hash']
                assert 0<first['teacher']==entries[-1]['teacher']==sum(map(len,tapes[i]['record'].values()))
                if arm=='C':
                    assert entries[-1]['student']==first['student']
        for day in DAYS:
            assert len({data[seed,arm,day]['climate'] for arm in 'ABC'})==1
            if day<=365:
                b,c=(data[seed,a,day] for a in 'BC')
                assert b=={**c,'arm':'B'}
        assert len({data[seed,a,0]['hash'] for a in 'ABC'})==1
    def flat(r):
        return {k:json.dumps(v,sort_keys=True,separators=(',',':')) if isinstance(v,(dict,list)) else v
                for k,v in r.items()}
    table(out/'census.csv',[flat(r) for r in data.values()])
    with (out/'checkpoints.ndjson').open('w') as f:
        for seed in SEEDS:
            for arm in 'ABC':
                hashes=[data[seed,arm,y*365]['hash'] for y in range(21)]
                print(json.dumps(dict(seed=seed,arm=arm,hashes=hashes),separators=(',',':')),file=f)
    return data


def food(root, out, data):
    rows = []
    for seed in SEEDS:
        samples = lines(root / 'food' / f'{seed}.ndjson')
        assert [(r['arm'],r['day']) for r in samples] == [(a,d) for a in 'AB' for d in (90,180,270,365)]
        for r in samples:
            assert r['seed'] == seed and r['balance'] == 0
            assert r['personHours'] == data[seed,r['arm'],r['day']]['hoursLived']
        rows.extend(samples)
    table(out/'food.csv', rows)


def compare(out, data):
    rng=random.Random(731)
    draws=[[rng.randrange(12) for _ in range(12)] for _ in range(20000)]
    pairs=[]
    for base in 'AC':
        for year in (1,2,5,10,15,20):
            for key in METRICS:
                a,b=([data[s,arm,year*365][key] for s in SEEDS] for arm in (base,'B'))
                delta=[j-i for i,j in zip(a,b)]
                low=high=''
                if year==20 and key in ('population','personYears','retained','invented','camps','carriers','hunger'):
                    dist=sorted(sum(delta[i] for i in draw)/12 for draw in draws)
                    low,high=round(dist[500],3),round(dist[19499],3)
                pairs.append(dict(year=year,contrast='B-'+base,metric=key,reference=round(sum(a),4),
                                  treatment=round(sum(b),4),meanDelta=round(sum(delta)/12,4),
                                  medianDelta=round(median(delta),4),higher=sum(d>0 for d in delta),
                                  same=delta.count(0),lower=sum(d<0 for d in delta),low=low,high=high))
                if year==20 and key in ('population','personYears','retained','invented','hunger','camps'):
                    print('B-'+base,key,round(sum(a),2),round(sum(b),2),round(sum(delta)/12,2),low,high)
    table(out/'comparisons.csv',pairs)
    return pairs


if __name__=='__main__':
    root,out=map(Path,sys.argv[1:])
    out.mkdir(exist_ok=True,parents=True)
    stats,tapes=training(root,out)
    data=census(root,out,tapes)
    food(root,out,data)
    comparisons=compare(out,data)
    stats['learned']=sum(data[s,'B',7300]['student'] for s in SEEDS)
    template=Path(__file__).with_name('living-report.html').read_text()
    report={'stats':stats,'seeds':SEEDS,
            'rows':[{k:r[k] for k in ['seed','arm','day','tech']+METRICS} for r in data.values() if r['day']%365==0],
            'intervals':[r for r in comparisons if r['low']!='']}
    (out/'index.html').write_text(template.replace('/*MODEL_DATA*/',json.dumps(report,separators=(',',':'))))
