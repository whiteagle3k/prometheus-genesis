"""Reconcile native checkpoints, independent forecast tests and 200-year runs."""
import csv
import json
import math
import random
import statistics as st
import sys
from pathlib import Path

root = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / 'docs/river-food'
with (out/'routes.csv').open() as source:
    reference = {(x['region'], int(x['seed']), int(x['year'])): x
                 for x in csv.DictReader(source) if x['arm']=='B'}
seeds = list(dict.fromkeys(k[1] for k in reference))
assert len(seeds)==12 and len(reference)==4800


def load(name):
    return json.loads((root/name).read_text())


def export(suffix, rows):
    fields = list(dict.fromkeys(k for row in rows for k in row))
    with (out/('calibration'+suffix+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f, fieldnames=fields, lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


def read_run(key, arm, duration, seed, kind):
    run=load(f'{key}.{arm}.{duration}.json')
    assert (run['seed'],run['kind'],run['arm'])==(seed,kind,arm)
    assert not (root/f'{key}.{arm}.{duration}.err').stat().st_size
    stats=run['stats']
    assert abs(stats['sent']-stats['received'])<1e-6
    assert all(v is not None and math.isfinite(v) for v in stats.values())
    if 'milkKcal' in stats:
        assert 0<=stats['otherMilkKcal']<=stats['milkKcal']
        assert math.isclose(stats['milkKcal'],stats['lactationKcal']*.8,rel_tol=1e-8)
    return run


seasonal=[]


def validation(tag, run, start, actual, days, losses):
    first, forecast=run['annual']
    assert first==start
    assert forecast['arrivals']==first['arrivals'] and not forecast['outside'] and not forecast['departures']
    budget=run['budget']
    assert [r['end'] for r in run['seasons']]==[92,184,275,365]
    previous={'end':0, 'hunger':0, 'personDays':0, 'plant':0,'game':0,'fish':0}
    for name,row in zip(('spring','summer','autumn','winter'),run['seasons']):
        i,j=previous['end'],row['end']
        samples=days[i+1:j+1]
        deaths=losses[days[i]['hunger']:days[j]['hunger']]
        assert all((365+i)*24<=x['hour']<=(365+j)*24 for x in deaths)
        empty=sum(c[0] for d in samples for c in d['camps'] if not c[1] and not c[2])
        obs=sum(d['people'] for d in samples)
        energy={}
        for key,index in (('plant',3),('game',4),('fish',5)):
            energy[key+'Hourly']=sum(c[index] for c in days[j]['camps'])-sum(c[index] for c in days[i]['camps'])
            energy[key+'Weekly']=row[key]-previous[key]
        seasonal.append(dict(**tag,season=name,peopleHourly=days[j]['people'],peopleWeekly=row['people'],
            personDaysHourly=obs,personDaysWeekly=row['personDays']-previous['personDays'],
            emptyPersonDaysHourly=empty,hungerHourly=days[j]['hunger']-days[i]['hunger'],
            hungerWeekly=row['hunger']-previous['hunger'],
            emptyAtLoss=sum(not x['pantry'] and not x['cache'] for x in deaths),
            plants3kmAtLoss=sum(x['plants']>0 for x in deaths),
            game3kmAtLoss=sum(x['game']>0 for x in deaths),
            fish1kmAtLoss=sum(x['nearbyAdults']>0 for x in deaths),
            fish7kmAtLoss=sum(x['dayTripAdults']>0 for x in deaths),**energy))
        previous=row
    records={}
    for metric in ('people','children','hungerDeaths','deaths','births','trout','grayling','kg'):
        offset=0 if metric in ('people','children','trout','grayling') else first[metric]
        records[metric]=(actual[metric]-offset,forecast[metric]-offset)
    for k,i in [('plant',3),('game',4),('fish',5)]:
        def total(d):
            return sum(c[i] for c in d['camps'])
        records[k+'Kcal']=(total(days[-1])-total(days[0]),budget[k])
    records['underThreeHunger']=(sum(x['age']<3 for x in losses),
                                 run['stats']['infantHunger']+run['stats']['toddlerHunger'])
    assert records['hungerDeaths'][0]==len(losses)
    assert actual['people']==days[-1]['people'] and first['people']==days[0]['people']
    return [dict(**tag,measure=k,actual=a,forecast=b,error=b-a) for k,(a,b) in records.items()]


annual,checks,metrics,summary,errors,contrasts=[],[],[],[],[],[]
for kind in 'im':
    for i,seed in enumerate(seeds):
        region='island' if kind=='i' else ('Danube','Seine','Rhine')[i%3]
        key=kind+str(i)
        for suffix in ['B','B2']:
            assert (root/f'{key}.{suffix}.log').read_text().splitlines()[-1]=='balance 0'
        days=load(key+'.B2.days')
        losses=load(key+'.B2.loss')
        assert len(days)==366
        start=read_run(key,'A',2,seed,kind)['annual'][0]
        base=read_run(key,'A',200,seed,kind)['annual'][0]
        for arm in 'ABCDEFGHJ':
            tag=dict(terrain=kind,region=region,seed=seed,arm=arm)
            run=read_run(key,arm,200,seed,kind)
            if arm!='G':
                check=read_run(key,arm,2,seed,kind)
                checks.extend(validation(tag,check,start,base,days,losses))
            rows=[start]+run['annual']
            assert rows[1]==base and len(rows)==200
            assert rows[-1]['hungerDeaths']-base['hungerDeaths']==sum(
                run['stats'][a+'Hunger'] for a in ('infant','toddler','child','adult'))
            for year,r in enumerate(rows,1):
                assert r['year']==year and all(math.isfinite(x) and x>=0 for x in r.values())
                assert r['people']==72+r['births']-r['deaths']+r['arrivals']-r['departures']
                assert r['outside']==r['founders']+r['externalBirths']-r['externalDeaths']+r['departures']-r['arrivals']
                assert r['together']<=r['possible']<=r['women']
                if arm=='A':
                    for k,v in reference[region,seed,year].items():
                        if k not in tag:
                            assert float(v)==r[k],(tag,year,k,v,r[k])
                if arm=='G' and year>=2:
                    assert r['kg']==base['kg']
                annual.append({**tag,**r})
            last=rows[-1]
            def first(predicate):
                return next((r['year'] for r in rows if predicate(r)),None)
            # Count only the uninterrupted run of occupied, pair-free
            # censuses immediately preceding the first empty census.
            empty=first(lambda x:not x['people'])
            tail=None
            if empty:
                last=max((r['year'] for r in rows if r['year']<empty and r['possible']),default=0)
                tail=empty-1-last
            metrics.append({**tag,**run['stats'],**run['budget'],
                'firstEmpty':empty,'pairFreeBeforeEmpty':tail,
                'firstNoPair':first(lambda x:not x['possible']),
                'firstGraylingLoss':first(lambda x:x['graylingLostRivers']==3),
                'firstTroutLoss':first(lambda x:x['troutLostRivers']==3),
                'lastBirth':max((r['year'] for r,p in zip(rows,[{'births':0}]+rows) if r['births']>p['births']),default=None),
                'yearsNoPair':sum(r['people']>0 and not r['possible'] for r in rows)})
    for arm in 'ABCDEFGHJ':
        subset=[r for r in annual if r['terrain']==kind and r['arm']==arm]
        for year in (1,2,5,10,25,50,100,150,200):
            rows=[r for r in subset if r['year']==year]
            assert len(rows)==12
            summary.append(dict(terrain=kind,arm=arm,year=year,
                occupied=sum(r['people']>0 for r in rows),withChildren=sum(r['children']>0 for r in rows),
                withPair=sum(r['possible']>0 for r in rows),median=st.median(r['people'] for r in rows),
                noGrayling=sum(r['graylingLostRivers']==3 for r in rows),
                noTrout=sum(r['troutLostRivers']==3 for r in rows),
                **{k:round(sum(r[k] for r in rows),5) for k in rows[0] if k not in tag and k!='year'}))
        if arm=='G':
            continue
        for measure in dict.fromkeys(r['measure'] for r in checks):
            rows=[r for r in checks if (r['terrain'],r['arm'],r['measure'])==(kind,arm,measure)]
            assert len(rows)==12
            errors.append(dict(terrain=kind,arm=arm,measure=measure,
                actual=round(sum(x['actual'] for x in rows),4),forecast=round(sum(x['forecast'] for x in rows),4),
                mae=round(st.mean(abs(x['error']) for x in rows),4),
                bias=round(st.mean(x['error'] for x in rows),4)))

rng=random.Random(731)
for kind in 'im':
    for year in (10,50,100,200):
        for metric in ('people','children','hungerDeaths','grayling'):
            pairs=[[r for r in annual if r['terrain']==kind and r['year']==year and r['arm']==arm] for arm in 'AB']
            assert all([x['seed'] for x in group]==seeds for group in pairs)
            delta=[b[metric]-a[metric] for a,b in zip(*pairs)]
            sample=sorted(sum(rng.choices(delta,k=12))/12 for _ in range(10000))
            contrasts.append(dict(terrain=kind,measure=metric,year=year,higher=sum(x>0 for x in delta),
                lower=sum(x<0 for x in delta),mean=round(st.mean(delta),3),low=round(sample[249],3),high=round(sample[9749],3)))

assert len(annual)==43200 and len(checks)==2304 and len(metrics)==216
for suffix,rows in [('',annual),('-summary',summary),('-validation',checks),('-errors',errors),
                    ('-paired',contrasts),('-seasons',seasonal),('-diagnostics',metrics)]:
    export(suffix,rows)
    print(suffix,len(rows))

# The page works from a saved copy as well as under the server's CSP.
view={}
for kind in 'im':
    view[kind]=[]
    for seed in seeds:
        group=[x for x in annual if x['terrain']==kind and x['seed']==seed]
        sample={'label':group[0]['region'].capitalize()+' '+str(seed),'forecast':{},'end':{}}
        for r in checks:
            if r['terrain']==kind and r['seed']==seed:
                item=sample['forecast'].setdefault(r['measure'],{})
                item['observed']=r['actual']
                item[r['arm']]=r['forecast']
        sample['spring']={}
        for r in seasonal:
            if r['terrain']==kind and r['seed']==seed and r['season']=='spring':
                sample['spring'][r['arm']]={k:v for k,v in r.items() if isinstance(v,(int,float))}
        for r in group:
            sample['end'].setdefault(r['arm'],[]).append([r[k] for k in
                ('people','children','possible','together','outside','graylingLostRivers','troutLostRivers')])
        view[kind].append(sample)
page=Path(__file__).with_name('calibration-view.html').read_text()
(out/'calibration.html').write_text(page.replace('__CHECKS__',json.dumps(view,separators=(',',':'),allow_nan=False)))
