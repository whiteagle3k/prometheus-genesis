"""Reproduce the T/W comparison and the rolling histories from hourly trials."""
import csv
import json
import random
import statistics
import sys
from pathlib import Path
from paired_islands import checks, contrasts, measure, metrics, pool, save, seeds, year_hours

root = Path(__file__).resolve().parents[1]
seasons = ['spring', 'summer', 'autumn', 'winter']
state_keys = 'at camp pantryKcal days donor donorKm donorDays game plants fish meat relocating couriers km hp hunger reserve ill wound carrying travel family'.split()
day_keys = 'from to cost pantry trail field milk nursing surplus actions'.split()
counts = 'hours hunger targets huntHours pursuits strikes kills created human wolf fox spoiled collected cuttingHours deliveredKg transitLoss stranded spillKcal meat plant fish expense deliveries delivered'.split()


def encode(x):
    return json.dumps(x, separators=(',', ':'), allow_nan=False).replace('<', r'\u003c')


def read(folder, limit):
    with (root / 'docs/cooperation/annual.csv').open() as f:
        control = {(int(r['seed']), int(r['year'])): r for r in csv.DictReader(f) if r['arm']=='T'}
    results = {}
    for arm in 'TW':
        for seed in seeds:
            with (folder/f'{arm}-{seed}.ndjson').open() as f:
                rows = [json.loads(line) for line in f if line.endswith('\n')][:limit+1]
            assert len(rows)==limit+1 or rows[-1]['people']==0, (arm, seed, len(rows))
            for y in range(limit+1):
                r = dict(rows[min(y, len(rows)-1)])
                if y>=len(rows):
                    r.update(year=y,hash='')
                r['carried'] = int(y>=len(rows))
                assert (r['seed'], r['year'], r['arm'])==(seed,y,arm)
                assert r['people']==72+r['births']-r['deaths'] and r['people']>=r['children']>=0
                assert r['youngHunger']<=r['hunger']<=r['deaths']
                assert r['losses']==r['hunger']==sum(r['loss'])
                assert r['hours']==sum(r['exposure'])
                assert r['elapsed']==y*year_hours or r['people']==0
                assert r['separatedWeeks']<=r['emptyWeeks']<=r['residentWeeks']
                assert r['driveKills']<=r['driveStrikes']<=r['strikes']
                assert r['created']>=sum(r[k] for k in ['human','wolf','fox','spoiled'])
                assert r['collected']>=r['deliveredKg']
                assert r['meat']+r['spillKcal']==1540*r['deliveredKg']
                assert r['area']==float(control[seed,y]['area'])
                if y:
                    prev=results[arm,seed,y-1]
                    for key in counts:
                        assert r[key]>=prev[key], (arm,seed,y,key)
                for s,n,h in zip(seasons,r.pop('loss'),r.pop('exposure')):
                    r[s],r[s+'Hours']=n,h
                if arm=='T':
                    old=control[seed,y]
                    for k in r.keys() & old.keys():
                        assert str(r[k])==old[k], (seed,y,k,r[k],old[k])
                else:
                    assert r['urgentArrivals']<=r['urgentTrips']
                    assert r['urgentDelivered']<=r['delivered']
                    assert r['marrowKcal']<=r['meat']
                measure(r)
                results[arm,seed,y]=r
    return results


def validate_case(r):
    days=r['days']
    assert 1<=len(days)<=30
    assert days[0]['from']==max(r['at']-719, r['born']+1, 9)
    last=days[0]['from']-1
    for d in days:
        assert d['from']==last+1 and d['to']-last==sum(d['actions'].values())<=24
        assert d['cost']>0 and min(d[k] for k in day_keys[:-1])>=0
        if 'state' in d:
            assert d['from']<=d['state']['at']<=d['to']
        else:
            assert d is days[0] and d['to']-last<24
        last=d['to']
    assert last==r['at']==days[-1]['state']['at']
    assert r['pantry']==days[-1]['state']['pantryKcal']


def case_summary(r):
    days=r['days']
    state=days[-1]['state']
    compact={k:v for k,v in r.items() if k not in ['days','parents','season']}
    compact.update(year=1+(r['elapsed']-1)//year_hours,season=seasons[r['season']],
                   parentIds=' '.join(map(str,r['parents'])),observedHours=r['at']-days[0]['from']+1)
    for k in day_keys[2:-1]:
        compact[k+'Total']=sum(d[k] for d in days)
    def intake(d):
        return sum(d[k] for k in ['pantry','trail','field','milk','surplus'])
    compact.update(received=sum(map(intake,days)),spent=sum(d['cost']+d['nursing'] for d in days),
                   noIntakeDays=sum(intake(d)==0 and d['to']-d['from']==23 for d in days),
                   empty=int(r['pantry']==0 and r['cache']==0),alone=int(r['others']==0),
                   allHigh=int(r['others']>0 and r['high']==r['others']),
                   nearFood=int(state['game']+state['plants']+state['fish']+state['meat']>0))
    for k in ['donor','donorKm','donorDays','game','meat','fish','plants','couriers','km','hp','hunger',
              'reserve','carrying','ill','wound','travel','relocating']:
        compact[k]=state[k]
    return compact


def histories(folder, out, data, limit, arms='TW'):
    template=(root/'experiments/winter-case.html').read_text()
    if arms in ('L','P'):
        title='Lean seasons' if arms=='L' else 'Food stores'
        template=template.replace('<option value="T">A · Control</option><option value="W">B · Winter access</option>',
                                  f'<option value="{arms}">B · {title}</option>')
        reader=(root/'docs/winter-access/reader.js').read_text()
        reader=reader.replace("['W','T'].includes", f"['{arms}'].includes")
        template=template.replace('<script src="reader.js"></script>', '<script>'+reader+'</script>')
    events=[]
    for seed in seeds:
        actions=[]
        def action(name):
            if name not in actions:
                actions.append(name)
            return actions.index(name)
        cases=[]
        for arm in arms:
            seen=set()
            with (folder/f'{arm}-{seed}.deaths').open() as f:
                for line in f:
                    if not line.endswith('\n'):
                        break
                    r=json.loads(line)
                    if r['elapsed']>limit*year_hours:
                        break
                    assert (r['arm'],r['seed'])==(arm,seed) and r['person'] not in seen
                    validate_case(r)
                    events.append(case_summary(r))
                    seen.add(r['person'])
                    compact=[]
                    for d in r.pop('days'):
                        state=d.get('state')
                        if state:
                            for q in state['family']:
                                q[1]=action(q[1])
                        main=[d[k] for k in day_keys[:-1]]
                        work=[[action(k),v] for k,v in d['actions'].items()]
                        compact.append([*main,work,[state[k] for k in state_keys] if state else None])
                    cases.append([r,compact])
            assert len(seen)==data[arm,seed,limit]['hunger']
        payload=dict(day=day_keys,state=state_keys,actions=actions,seed=seed,cases=cases)
        (out/f'{seed}.html').write_text(template.replace('/*RECORDS*/',encode(payload)))
    save(out/'losses.csv',events)
    for a in arms:
        rows=[r for r in events if r['arm']==a]
        assert sum(r['age']<15 for r in rows)==sum(data[a,s,limit]['youngHunger'] for s in seeds)
        for season in seasons:
            assert sum(r['season']==season for r in rows)==sum(data[a,s,limit][season] for s in seeds)
        if rows:
            print(a,'deaths',len(rows),'median km',statistics.median(r['donorKm'] for r in rows if r['donorKm'] is not None))
            print({k:sum(bool(r[k]) for r in rows) for k in
                'empty home nearFood game meat fish plants couriers allHigh alone ill wound travel relocating nearFed'.split()})


def paired_rates(diff):
    assert len(diff)==len(seeds)
    rng=random.Random(731)
    boot=sorted(sum(rng.choice(diff) for _ in seeds)/len(seeds) for _ in range(10000))
    return dict(pairedMean=statistics.mean(diff),low=boot[250],high=boot[9749],
                lower=sum(v<0 for v in diff),equal=diff.count(0),higher=sum(v>0 for v in diff))


def meal_rates(rows):
    # Ages are disjoint except for the explicit all-children and total rows.
    bands = {'under 6 months':('infantHunger','underSixMonths',None,None),
             '6 months to under 15':('youngHunger','under15','infantHunger','underSixMonths'),
             'under 15':('youngHunger','under15',None,None),
             '15 and older':('hunger','hours','youngHunger','under15'),
             'all':('hunger','hours',None,None)}
    endpoints=[r for r in rows if r['year']==10]
    for age,(event,exposure,remove,part) in bands.items():
        stats={'age':age}
        rates=[]
        for queue in ['need','children']:
            group=[r for r in endpoints if r['queue']==queue]
            assert [r['seed'] for r in group]==seeds
            n=[r[event]-r.get(remove,0) for r in group]
            h=[r[exposure]-r.get(part,0) for r in group]
            stats[queue+'Deaths']=sum(n)
            stats[queue+'Hours']=sum(h)
            stats[queue+'Rate']=sum(n)*100*year_hours/sum(h)
            rates.append([v*100*year_hours/d for v,d in zip(n,h)])
        diff=[b-a for a,b in zip(*rates)]
        yield dict(**stats,**paired_rates(diff))


def build(folder,out,limit=200):
    assert 1<=limit<=200
    data=read(folder,limit)
    out.mkdir(exist_ok=True,parents=True)
    save(out/'annual.csv',list(data.values()))
    save(out/'paired.csv',list(contrasts(data,limit,'TW')))
    save(out/'endpoints.csv',[r for r in data.values() if r['year']==limit])
    periods=[]
    seasonal=[]
    keys='people children hours hunger deaths youngHunger created human deliveries delivered meat fish plant emptyWeeks residentWeeks'.split()
    runs={}
    for arm in 'TW':
        runs[arm]={s:[[data[arm,s,y][k] for k in keys] for y in range(limit+1)] for s in seeds}
        annual=[pool([data[arm,s,y] for s in seeds]) for y in range(limit+1)]
        for y in checks:
            if y<=limit:
                print(arm,y,*[round(annual[y][k],3) for k in metrics])
        for s in seasons:
            deaths=annual[limit][s]
            hours=annual[limit][s+'Hours']
            seasonal.append(dict(arm=arm,season=s,hours=hours,hunger=deaths,
                                 rate=100*deaths*year_hours/hours if hours else None))
        start=0
        for end in sorted({1,limit,*[v for v in [10,50,100] if v<limit]}):
            diff={k:annual[end][k]-annual[start][k] for k in counts}
            for k in ('plant','meat','fish','delivered'):
                diff[k+'Daily']=24*diff[k]/diff['hours'] if diff['hours'] else None
            periods.append(dict(arm=arm,firstYear=start+1,year=end,**diff))
            start=end
    save(out/'harvest.csv',periods)
    for row in seasonal:
        if row['arm']!='W':
            continue
        s=row['season']
        def rate(arm,seed):
            r=data[arm,seed,limit]
            return 100*year_hours*r[s]/r[s+'Hours']
        # A partial season can have no observed time in a short pilot.
        if all(data[a,i,limit][s+'Hours'] for a in 'TW' for i in seeds):
            row.update(paired_rates([rate('W',i)-rate('T',i) for i in seeds]))
    save(out/'seasons.csv',seasonal)
    payload=encode(dict(keys=keys,seeds=seeds,runs=runs,limit=limit))
    (out/'series.js').write_text('const comparison='+payload+';\n')
    histories(folder,out,data,limit)
    replay=[]
    for mode in ('original','noMultiplier','noThreshold','neither'):
        with (folder/f'{mode}.csv').open() as f:
            records=list(csv.DictReader(f))
            assert len(records)==48 and all(r['mode']==mode for r in records)
            replay.extend(records)
    save(out/'replay.csv',replay)
    if limit==200:
        short=[]
        for seed in seeds:
            tests=json.loads((folder/f'fish-{seed}.json').read_text())
            assert [(r['mode'],r['year']) for r in tests]==[(m,y) for m in ['original','neither'] for y in range(2,6)]
            for row in tests:
                assert row['seed']==seed and row['people']==72+row['births']-row['deaths']
                if row['mode']=='original':
                    original=data['W',seed,row['year']]
                    for k in (row.keys() & original.keys()) - {'hash'}:
                        assert row[k]==original[k],(seed,k)
                short.append(row)
        save(out/'fishing.csv',short)
        meals=[]
        for seed in seeds:
            tests=json.loads((folder/f'meals-{seed}.json').read_text())
            assert [(r['queue'],r['year']) for r in tests]==[(m,y) for m in ['need','children'] for y in range(1,11)]
            for row in tests:
                assert row['seed']==seed and row['people']==72+row['births']-row['deaths']
                assert row['infantHunger']<=row['youngHunger']<=row['hunger']
                assert 0<row['underSixMonths']<row['under15']<row['hours']
                if row['queue']=='need':
                    original=data['W',seed,row['year']]
                    for k in (row.keys() & original.keys()) - {'hash'}:
                        assert row[k]==original[k],(seed,k)
                meals.append(row)
        save(out/'meals.csv',meals)
        save(out/'meal-rates.csv',list(meal_rates(meals)))


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]),int(sys.argv[3]) if len(sys.argv)>3 else 200)
