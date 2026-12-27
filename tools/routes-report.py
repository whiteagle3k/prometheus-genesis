"""Publish paired route studies without exposing private checkpoints."""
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
with (out/'frontier.csv').open() as f:
    control = [row for row in csv.DictReader(f) if row['arm'] == 'B']
seeds = list(dict.fromkeys(int(row['seed']) for row in control))
assert len(seeds) == 12 and len(control) == 4800
annual, validation, crossings, metrics, contrasts = [], [], [], [], []
hours, infants, losses, early = [], [], [], []
reference = {(r['region'],int(r['seed']),int(r['year'])): r for r in control}
def load(name):
    return json.loads((root / name).read_text())


def write(suffix, rows):
    fields = list(dict.fromkeys(k for row in rows for k in row))
    with (out / ('routes' + suffix + '.csv')).open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fields, lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)



def audit_hourly(key, tag):
    for suffix in ('','2'):
        assert (root/(key+suffix+'.log')).read_text().splitlines()[-1]=='balance 0'
    deaths=load(key+'.loss')+load(key+'2.loss')
    obs=load(key+'2.observations')
    world=load(key+'2')
    assert world['time']==17528 and world['yearDays']==365
    for gray in (True,False):
        assert len({r.get('river') for r in world['fish'] if bool(r.get('grayling'))==gray})==3
    infants_lost=[x for x in deaths if x['age']<3]
    assert len(infants_lost)==len(obs['losses'])
    counts=Counter()
    for x,context in zip(obs['losses'],infants_lost):
        assert (context['hour'],context['pantry'])==(x['hour'],x['stock'])
        assert 0<x['hours']<=720 and x.get('otherMilk',0)<=x.get('milk',0)
        counts[x['band']]+=1
        intake=sum(x.get(k,0) for k in ('milk','pantry','trail','field','surplus'))
        losses.append({**tag,**x,'homeKm':context['homeKm'],'localCache':context['cache'],
                       'campSize':context['people'],'intake':intake,'netIntake':intake-x.get('spent',0)})
    for band in ['0-5','6-11','12-23','24-35']:
        record=obs['infant'].get(band,{})
        assert sum(record.get(k,0) for k in ('unknown','near','deadMother','apart'))==record.get('hours',0)
        observed=record.get('hours',0)
        infants.append(dict(**tag,months=band,hungerDeaths=counts[band],childYears=observed/8760,
                            deathsPer100ChildYears=counts[band]*876000/observed if observed else None,**record))
    adult=Counter()
    for task,record in sorted(obs['adult'].items()):
        # Activity labels are sampled after movement. Previous-leg costs
        # can only be compared across all adult hours.
        adult.update(record)
        hours.append(dict(**tag,activity=task,**{k:record.get(k,0) for k in ('hours','empty','hungry','loaded')}))
    kept=[sum(c['diet']['delivered'][k] for c in world['tribes']) for k in range(3)]
    result=dict(adultHours=adult['hours'],adultKm=adult['km'],adultKcal=adult['spent'],
                adultField=adult['field'],adultPantry=adult['pantry'],adultTrail=adult['trail'],
                adultSurplus=adult['surplus'],adultNursing=adult['nursing'],
                plants=kept[0],meat=kept[1],fish=kept[2],
                underThree=sum(counts.values()),underEighteen=sum(x['age']<18 for x in deaths))
    if tag['arm']=='B':
        t=world['routeStudy']
        assert t.get('recallDelivered',0)<=t.get('recalls',0)
        result.update({'trip_'+k:v for k,v in t.items()})
        result['trip_netKcal']=t.get('kept',0)-t.get('spent',0)
    return len(deaths), result


def collect():
    for kind in 'im':
        for i, seed in enumerate(seeds):
            region = 'island' if kind=='i' else ['Danube','Seine','Rhine'][i%3]
            first = {}
            for arm in ('AB' if kind=='i' else 'ABCDEF'):
                tag = dict(seed=seed,arm=arm,region=region)
                key = kind+str(i)+'.'+arm
                run = load(key+'.json')
                assert (run['seed'],run['kind'],run['arm']) == (seed,kind,arm)
                detail={}
                if arm in 'AB':
                    check = load(key+'.check')
                    assert (check['seed'],check['kind'],check['arm']) == (seed,kind,arm)
                    start, forecast = check['annual']
                    first[arm] = dict(start,outside=0,settled=0,exteriorSites=0,founders=0)
                    actual = run['annual'][0]
                    for k in ('people','births','deaths','hungerDeaths','kg','trout','grayling'):
                        validation.append(dict(**tag,measure=k,actual=actual[k],forecast=forecast[k],
                                               error=round(forecast[k]-actual[k],6)))
                    n, detail = audit_hourly(key,tag)
                    assert actual['hungerDeaths'] == n
                    for suffix in ('','2'):
                        days=load(key+suffix+'.days')
                        assert len(days)==366
                        for day in [30,60,90,120,180,270,365]:
                            obs=days[day]
                            samples=days[1:day+1]
                            pd=sum(d['people'] for d in samples)
                            empty=sum(c[0] for d in samples for c in d['camps'] if not c[1] and not c[2])
                            def change(i):
                                return sum(c[i] for c in obs['camps'])-sum(c[i] for c in days[0]['camps'])
                            early.append(dict(**tag,day=day+(365 if suffix else 0),people=obs['people'],
                                yearPersonDays=pd,yearEmptyPersonDays=empty,
                                yearPlantKcal=change(3),yearMeatKcal=change(4),yearFishKcal=change(5),
                                hunger=obs['hunger']+(start['hungerDeaths'] if suffix else 0),
                                kg=obs['grams']/1000,trout=obs['trout'],grayling=obs['grayling']))
                full = [first['A' if arm in 'AEF' else 'B']] + run['annual']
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
                last={}
                for event in run['events']:
                    prior=last.get(event['person'])
                    assert not prior or prior['kind']!=event['kind']
                    dt=event['hour']-prior['hour'] if prior else None
                    crossings.append({**tag,**event,'previousHours':dt,'withinYear':int(dt is not None and dt<=8760)})
                    last[event['person']]=event
                stats = run['stats']
                assert sum(stats[k+'Hunger'] for k in ['infant','toddler','child','adult'])==full[-1]['hungerDeaths']-full[1]['hungerDeaths']
                assert abs(stats['sent']-stats['received'])<1e-6
                exposure = sum((x['people']+y['people'])/2 for x,y in zip([{'people':72}]+full,full))
                metrics.append({**tag,**stats,**detail,'approxPersonYears':exposure})


def paired():
    rng = random.Random(6648)
    for kind in 'im':
        for arm, ref in [('B','A')]+([('B','C'),('B','E'),('C','A'),('E','A'),('C','D'),('A','F'),('D','F')] if kind=='m' else []):
            for year in (2,10,25,50,100,200):
                rows = [r for r in annual if r['year']==year and (r['region']=='island')==(kind=='i')]
                a,b = [[r for r in rows if r['arm']==x] for x in (ref,arm)]
                assert [r['seed'] for r in a]==[r['seed'] for r in b]==seeds
                for k in ('people','children','hungerDeaths','births','deaths','kg','trout','grayling','arrivals','departures'):
                    diff = [u[k]-v[k] for u,v in zip(b,a)]
                    bounds = {}
                    if k in ('people','hungerDeaths') and ref=='A' and arm=='B':
                        draws = sorted(sum(rng.choices(diff,k=12))/12 for _ in range(10000))
                        bounds = dict(low=round(draws[249],3),high=round(draws[9749],3))
                    contrasts.append(dict(terrain=kind,contrast=arm+'-'+ref,year=year,measure=k,
                        delta=round(sum(diff),5),mean=round(st.mean(diff),5),
                        higher=sum(x>0 for x in diff),lower=sum(x<0 for x in diff),**bounds))


def summary():
    totals = []
    for kind in 'im':
        for arm in ('AB' if kind=='i' else 'ABCDEF'):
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



def render():
    data={'i':{},'m':{}}
    keys=('people','children','births','deaths','hungerDeaths','arrivals','departures','outside','trout','grayling')
    for r in annual:
        group=data['i' if r['region']=='island' else 'm']
        item=group.setdefault(r['seed'],dict(seed=r['seed'],label=r['region'].capitalize()))
        item.setdefault(r['arm'],[]).append([r[k] for k in keys])
    for r in early:
        x=data['i' if r['region']=='island' else 'm'][r['seed']]
        x.setdefault('early'+r['arm'],[]).append([r[k] for k in ('day','people','hunger','kg','trout','grayling')])
    payload=json.dumps({k:list(v.values()) for k,v in data.items()},separators=(',',':'))
    template=Path(__file__).with_name('routes-view.html').read_text()
    (out/'routes.html').write_text(template.replace('__ROUTES_DATA__',payload))


if __name__=='__main__':
    collect()
    paired()
    assert len(annual)==19200 and len(validation)==336 and len(metrics)==96
    assert len(infants)==192 and len(contrasts)==540
    for suffix,data in [('',annual),('-summary',summary()),('-paired',contrasts),('-early',early),
                        ('-mechanisms',metrics),('-crossings',crossings),('-validation',validation),
                        ('-losses',losses),('-infants',infants),('-hours',hours)]:
        write(suffix,data)
        print(suffix,len(data))
    render()
