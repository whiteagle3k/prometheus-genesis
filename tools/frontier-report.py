"""Publish paired frontier study aggregates and synthetic hunger traces only."""
import csv
import json
import math
import random
import statistics as st
import sys
from collections import Counter
from pathlib import Path

root = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / 'docs/river-food'
with (out/'weekly.csv').open() as f:
    control = [row for row in csv.DictReader(f) if row['arm'] == 'B']
seeds = list(dict.fromkeys(int(row['seed']) for row in control))
assert len(seeds) == 12 and len(control) == 4800
annual, validation, crossings, metrics, contrasts = [], [], [], [], []
daily, budgets, losses, early, matches = [], [], [], [], []
reference = {(r['region'],int(r['seed']),int(r['year'])): r for r in control}
actions = ('explore','sleep','forage','fish','hunt','butcher','home','return','eat','care','drink','fetch')


def load(name):
    return json.loads((root / name).read_text())


def write(suffix, rows):
    fields = list(dict.fromkeys(k for row in rows for k in row))
    with (out / ('frontier' + suffix + '.csv')).open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fields, lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


def match_survivors(name, tag, deaths):
    # The ring at the year boundary retains only the last 30 days. Restrict
    # both groups to the same 168-hour interval and the same camp.
    horizon = 17520 if name.endswith('2') else 8760
    sample = [r for r in deaths if r['age']>=18 and r['hour']>horizon-23*24]
    if not sample:
        return
    roster = {p['id']:p for p in load(name)['people']}
    ring = load(name+'.ring')
    for r in sample:
        stop = r['hour']
        details = dict(**tag,person=r['person'],hour=stop,camp=r['camp'])
        candidates = []
        for pid,hours in ring.items():
            p = roster[int(pid)]
            if stop+8-p['born']<18*8760:
                continue
            observed = [a for a in hours if stop-168<=a[0]<stop]
            if len(observed)==168 and all(a[13]==r['camp'] for a in observed):
                priority = (p['sex']!=roster[r['person']]['sex'],abs(p['born']-roster[r['person']]['born']),p['id'])
                candidates.append((priority,observed))
        details['candidates']=len(candidates)
        week = r['days'][-7:]
        if len(week)!=7 or any(a['hours']!=24 or a['camp']!=r['camp'] for a in week):
            continue
        if candidates:
            (different, age_gap, control_id), comparison = min(candidates)
            details.update(control=control_id,sameSex=int(not different),ageGap=round(age_gap/8760,2),
                           caseIntake=sum(a['intake'] for a in week),caseSpent=sum(a['spent'] for a in week),
                           caseExplore=sum(a['actions'].get('explore',0) for a in week),
                           controlIntake=sum(a[8] for a in comparison),controlSpent=sum(a[7] for a in comparison),
                           controlExplore=sum(a[1]=='explore' for a in comparison))
        matches.append(details)


def audit_hourly(key, tag):
    observations = []
    for name in (key,key+'2'):
        assert (root / (name+'.log')).read_text().splitlines()[-1] == 'balance 0'
        casualties = {r['person']:r for r in load(name+'.loss')}
        audited = load(name+'.audit')
        match_survivors(name,tag,[{**casualties[r['id']],'days':r['days']} for r in audited])
        for r in audited:
            x = casualties.pop(r['id'])
            assert x['hour'] == r['hour'] and x['seed'] == tag['seed']
            identity = {**tag, 'person':r['id'], 'hour':r['hour']}
            hist = r['days']
            counts = Counter()
            for day in hist:
                a = day['actions']
                assert sum(a.values()) == day['hours']
                counts.update(a)
                daily.append({**identity, **{k:v for k,v in day.items() if k!='actions'},
                              **{k:a.get(k,0) for k in actions},
                              'other':sum(v for k,v in a.items() if k not in actions)})
            hours = sum(counts.values())
            assert hours <= 720
            if hours:
                assert hist[0]['start'] == r['hour']-hours
                assert hist[-1]['start']+hist[-1]['hours'] == r['hour']
            def total(k):
                return sum(d[k] for d in hist)
            item = {**identity, 'phase':'hourly', 'inside':1, 'camp':x['camp'], 'age':x['age'],
                    'hours':hours, 'action':x['action'], 'pantry':x['pantry'], 'cache':x['cache'],
                    'fish1km':x['nearbyAdults'], 'plants3km':x['plants'], 'game3km':x['game'],
                    'carriedFishKcal':x['carried'], 'km':round(total('km'),2),
                    **{k:total(k) for k in ('empty','far','loaded','spent','intake')},
                    **{k:counts[k] for k in actions}}
            observations.append(item)
            losses.append(item)
        assert not casualties
    return observations


def audit_weekly(run, tag):
    base = run['annual'][0]
    observed = 0
    for r in run['audit']:
        observed += int(r['inside'])
        identity = {**tag, 'person':r['id'], 'hour':r['hour']}
        history = r['history']
        # External founders first enter the observed world at the fork.
        # They have no hourly predecessor. Do not invent a pre-entry history.
        cut = r['cut']
        if history[0]['outside'] and not r['bridge']:
            cut = max(cut, base['year']*8760)
        clock = cut
        for hour, action, spent, intake, camp in r['bridge']:
            assert hour == clock+1
            budgets.append({**identity,'end':hour,'span':1/24,'camp':camp,'outside':0,
                            'phase':'hourly','goal':action,'spent':spent,'intake':intake,'coveredHours':1})
            clock = hour
        for b in history:
            start = b['end']-b['span']*24
            assert start <= clock < b['end']
            budgets.append({**identity, **b,'phase':'weekly','coveredHours':b['end']-clock})
            clock = b['end']
        assert clock == r['hour'] and 0 < clock-cut <= 720
        losses.append({**identity,'phase':'weekly','inside':int(r['inside']),
                       'camp':history[-1]['camp'],'hours':clock-cut,
                       'lastDebt':-history[-1]['remaining'],'lastRisk':history[-1]['risk']})
    assert observed == run['annual'][-1]['hungerDeaths']-base['hungerDeaths']


def collect():
    for kind in 'im':
        for i, seed in enumerate(seeds):
            region = 'island' if kind=='i' else ['Danube','Seine','Rhine'][i%3]
            first = {}
            for arm in ('ABDEFG' if kind=='i' else 'ABCDEFG'):
                tag = dict(seed=seed,arm=arm,region=region)
                key = kind+str(i)+'.'+arm
                run = load(key+'.json')
                assert (run['seed'],run['kind'],run['arm']) == (seed,kind,arm)
                if arm in 'AB':
                    check = load(key+'.check')
                    assert (check['seed'],check['kind'],check['arm']) == (seed,kind,arm)
                    start, forecast = check['annual']
                    first[arm] = dict(start,outside=0,settled=0,exteriorSites=0,founders=0)
                    actual = run['annual'][0]
                    for k in ('people','births','deaths','hungerDeaths','kg','trout','grayling'):
                        validation.append(dict(**tag,measure=k,actual=actual[k],forecast=forecast[k],
                                               error=round(forecast[k]-actual[k],6)))
                    trace = audit_hourly(key,tag)
                    assert actual['hungerDeaths'] == len(trace)
                    audit_weekly(run,tag)
                    for suffix in ('','2'):
                        days=load(key+suffix+'.days')
                        assert len(days)==366
                        for day in [30,60,90,120,180,270,365]:
                            obs=days[day]
                            early.append(dict(**tag,day=day+(365 if suffix else 0),people=obs['people'],
                                hunger=obs['hunger']+(start['hungerDeaths'] if suffix else 0),
                                kg=obs['grams']/1000,trout=obs['trout'],grayling=obs['grayling']))
                full = [first['A' if arm in 'AF' else 'B']] + run['annual']
                assert [r['year'] for r in full] == list(range(1,201))
                for y, row in enumerate(full):
                    assert all(math.isfinite(x) and x >= 0 for x in row.values())
                    assert row['people']==72+row['births']-row['deaths']+row['arrivals']-row['departures']
                    assert row['outside']==row['founders']+row['externalBirths']-row['externalDeaths']+row['departures']-row['arrivals']
                    if y:
                        assert all(row[k] >= full[y-1][k] for k in
                                   ('births','deaths','arrivals','departures','hungerDeaths','kg'))
                    if arm=='A':
                        for k,v in reference[region,seed,y+1].items():
                            if k not in tag:
                                assert float(v)==row[k],(kind,i,y+1,k,v,row[k])
                    annual.append({**tag,**row})
                for k in ('arrivals','departures'):
                    assert sum(e['kind']==k for e in run['events'])==full[-1][k]
                if arm in 'AB':
                    crossings.extend({**tag,**event} for event in run['events'])
                stats = run['stats']
                assert abs(stats['sent']-stats['received'])<1e-6
                exposure = sum((x['people']+y['people'])/2 for x,y in zip([{'people':72}]+full,full))
                metrics.append({**tag,**stats,**(run.get('early') or {}),'approxPersonYears':exposure})


def paired():
    rng = random.Random(6648)
    for kind in 'im':
        for arm, ref in [('B','A'),('B','D'),('B','E'),('F','A'),('G','A'),('B','F'),('B','G')]+([('B','C')] if kind=='m' else []):
            for year in (2,10,25,50,100,200):
                rows = [r for r in annual if r['year']==year and (r['region']=='island')==(kind=='i')]
                a,b = [[r for r in rows if r['arm']==x] for x in (ref,arm)]
                assert [r['seed'] for r in a]==[r['seed'] for r in b]==seeds
                for k in ('people','children','hungerDeaths','births','deaths','kg','trout','grayling','arrivals','departures'):
                    diff = [u[k]-v[k] for u,v in zip(b,a)]
                    bounds = {}
                    if kind=='i' and k in ('people','hungerDeaths') and ref=='A' and arm=='B':
                        draws = sorted(sum(rng.choices(diff,k=12))/12 for _ in range(10000))
                        bounds = dict(low=round(draws[249],3),high=round(draws[9749],3))
                    contrasts.append(dict(terrain=kind,contrast=arm+'-'+ref,year=year,measure=k,
                        delta=round(sum(diff),5),mean=round(st.mean(diff),5),
                        higher=sum(x>0 for x in diff),lower=sum(x<0 for x in diff),**bounds))


def summary():
    totals = []
    for kind in 'im':
        for arm in ('ABDEFG' if kind=='i' else 'ABCDEFG'):
            subset = [r for r in annual if r['arm']==arm and (r['region']=='island')==(kind=='i')]
            for y in (1,2,10,25,50,100,150,200):
                records = [r for r in subset if r['year']==y]
                assert len(records)==12
                totals.append(dict(terrain=kind,arm=arm,year=y,
                    occupied=sum(r['people']>0 for r in records),
                    withChildren=sum(r['children']>0 for r in records),
                    median=st.median(r['people'] for r in records),
                    **{k:round(sum(r[k] for r in records),5) for k in records[0]
                       if k not in ('seed','region','arm','year')}))
    return totals


def render(rows, destination):
    data = {'i':{}, 'm':{}}
    keys = ('people','children','births','deaths','hungerDeaths','arrivals','departures','outside')
    for row in rows:
        kind = 'i' if row['region']=='island' else 'm'
        item = data[kind].setdefault(row['seed'], dict(seed=row['seed'],label=row['region'].capitalize()))
        series = item.setdefault(row['arm'], [])
        assert int(row['year'])==len(series)+1
        series.append([int(row[k]) for k in keys])
    payload = json.dumps({k:list(v.values()) for k,v in data.items()},separators=(',',':'))
    template = Path(__file__).with_name('frontier-view.html').read_text()
    destination.write_text(template.replace('__FRONTIER_DATA__',payload))


if __name__=='__main__':
    collect()
    paired()
    assert len(annual)==31200 and len(validation)==336 and len(metrics)==156
    assert len({(x['region'],x['seed'],x['arm'],x['person']) for x in losses})==len(losses)
    for suffix,data in [('',annual),('-summary',summary()),('-paired',contrasts),('-early',early),('-mechanisms',metrics),
                        ('-crossings',crossings),('-validation',validation),('-losses',losses),
                        ('-days',daily),('-budgets',budgets),('-matched',matches)]:
        write(suffix,data)
        print(suffix,len(data))
    render(annual,out/'frontier.html')
