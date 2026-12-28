"""Cross-check private checkpoints, export aggregate tables and an offline view."""
import csv
import json
import math
import random
import statistics
import sys
from pathlib import Path

root=Path(sys.argv[1])
raw=root/'hourly'
runs=root/'forecast'
out=Path(__file__).resolve().parents[1]/'docs/river-food'
partial='--progress' in sys.argv
ends=(92,184,275,365)
groups='ivm'
arms='ASRB'


def load(p):
    return json.loads(p.read_bytes())


def read(suffix):
    with (out/('daily'+suffix+'.csv')).open() as f:
        return list(csv.DictReader(f))


def total(rows,k):
    return sum(r[k] for r in rows)


def select(r,fields):
    return {f:r[f] for f in fields}


def food_flow(a,b,eaten=False):
    # Cumulative camp returns in kcal, net of field processing and overflow.
    indexes=(6,7,8) if eaten else (3,4,5)
    values=[sum(c[j] for c in b['camps'])-sum(c[j] for c in a['camps']) for j in indexes]
    assert min(values)>=0
    if eaten:
        return dict(zip(('plantsEaten','gameEaten','fishEaten'),values))
    return dict(zip(('plantsDelivered','gameDelivered','fish'),values))


def stock(d):
    return sum(c[1]+c[2] for c in d['camps'])


census,early,checks,periods,effects,fitted=[],[],[],[],[],[]
environment=[]
old={}
fields='people births arrivals departures deaths hungerDeaths outside trout grayling troutLostRivers graylingLostRivers camps children founders pairs network'.split()
for r in read(''):
    if r['arm']=='B':
        tag={**select(r,['terrain','region']),'seed':int(r['seed'])}
        old[tag['terrain'],tag['seed'],int(r['year'])]=dict(**tag,arm='D',year=int(r['year']),
            **{f:int(r[f]) for f in fields})
seeds={k:[seed for g,seed,y in old if g==k and y==2] for k in groups}
assert len(old)==36*199 and all(len(set(ss))==12 for ss in seeds.values())
previous={(r['terrain'],int(r['seed']),int(r['year']),int(r['day'])):r for r in read('-early')}


def hourly(tag,p):
    k,seed=tag['terrain'],tag['seed']
    last=None
    km=hours=births=0
    for y in range(1,4):
        path=raw/f'{p}.{y}'
        if partial and not Path(str(path)+'.ok').exists():
            break
        assert Path(str(path)+'.log').read_text().splitlines()[-1]=='balance 0'
        days=load(Path(str(path)+'.days'))
        assert len(days)==366 and all(d['day']==j and d['seed']==seed for j,d in enumerate(days))
        if last:
            assert all(days[0][f]==last[f] for f in ('people','camps','reserve','draw','refill'))
        else:
            assert days[0]['people']==72
        last=days[-1]
        world=load(path)
        assert world['time']==8+y*8760 and world['origin']==seed
        assert all(world['logisticsStudy'][f] for f in ('sharing','carry','dayOne'))
        deaths=[x for x in world['people'] if 8+(y-1)*8760<(x.get('died') or 0)<=8+y*8760]
        losses=load(Path(str(path)+'.loss'))
        assert len(losses)==last['hunger']==sum(x.get('reason')=='Hunger' for x in deaths)
        obs=load(Path(str(path)+'.observations'))
        kids=obs['losses']
        adult=obs['adult'].values()
        travel=sum(r.get('km',0) for r in adult)
        time=sum(r.get('hours',0) for r in adult)
        environment.append(dict(**tag,year=y,**food_flow(days[0],last),**food_flow(days[0],last,True),adultKm=travel-km,adultHours=time-hours,
            plants=total(world['groves'],'amount'),capacity=total(world['groves'],'capacity'),
            startTrout=days[0]['trout'],trout=last['trout'],startGrayling=days[0]['grayling'],
            grayling=last['grayling'],fishKg=(last['grams']-days[0]['grams'])/1000,
            births=world['counts']['births']-births,people=last['people'],
            deaths=len(deaths),personDays=total(days[:-1],'people'),
            emptyDays=sum(c[0] for d in days[:-1] for c in d['camps'] if not c[1] and not c[2])))
        assert last['people']==days[0]['people']+environment[-1]['births']-len(deaths)
        km,hours,births=travel,time,world['counts']['births']
        for start,end in zip((0,*ends),ends):
            a,b=days[start],days[end]
            def within(hour):
                return start*24<hour-(y-1)*8760<=end*24
            hunger=[r for r in losses if within(r['hour'])]
            infants=[x for x in kids if within(x['hour']) and x['band']=='0-5']
            row=dict(**tag,year=y,day=end,people=b['people'],personDays=total(days[start:end],'people'),
                     stock=stock(b),cache=sum(c[2] for c in b['camps']),reserve=b['reserve'],
                     withdrawn=b['draw']-a['draw'],stored=b['refill']-a['refill'],
                     deaths=sum(within(x['died']-8) for x in deaths),hunger=len(hunger),
                     nonempty=sum(r['pantry']+r['cache']>0 for r in hunger),infants=len(infants),
                     nonemptyUnder6mo=sum(r['stock']>0 for r in infants),
                     **{key:b['care'][key]-a['care'][key] for key in b['care']})
            assert row['hunger']==b['hunger']-a['hunger']
            for j,f in enumerate(['fresh','dried','durable']):
                row[f]=b['inventory']['loss'][j]-a['inventory']['loss'][j]
            food=food_flow(a,b)
            row.update(landed=food['plantsDelivered']+food['gameDelivered'],fish=food['fish'])
            prior=previous.get((k,seed,y,end))
            if y<=2:
                assert prior
            for key in ['people','hunger','nonemptyUnder6mo','deaths']:
                row['old'+key]=int(prior[key]) if prior else None
            early.append(row)
            if y==3:
                checks.append(dict(**tag,arm='H',**select(row,checkfields)))
    return last


checkfields='day people personDays hunger stock reserve withdrawn landed fish'.split()
periodfields='hungerWinter autumnStock autumnPeople personDays winterDays winterShort loss overflow drying fresh dried durable infantHunger toddlerHunger childHunger adultHunger sumF observedBirths doubleBirths birthCohort survived15'.split()


def forecast(tag,p,arm,end):
    path=runs/f'{p}.{end}.{arm}'
    if partial and not path.is_file():
        return
    assert not Path(str(path)+'.err').stat().st_size
    data=load(path)
    assert (data['seed'],data['kind'],data['provisioning'],data['cadence'])==(
        tag['seed'],'m' if tag['terrain']=='m' else 'i',arm,'B')
    annual=data['annual']
    stats=data['stats']
    assert len(annual)==end-1
    # Floating point totals can exceed half a billion kcal on the mainland.
    assert math.isclose(stats['milkKcal'],.8*stats['lactationKcal'],rel_tol=1e-12,abs_tol=1e-6)
    assert abs(stats['deferred']-stats['arrived']-stats['pending']-stats['abandonedLoads'])<1e-5
    for a,b in [('sent','received'),('reliefGiven','reliefReceived')]:
        assert abs(stats[a]-stats[b])<1e-6
    for y,r in enumerate(annual,2):
        r['network']=r['people']+r['outside']
        assert r['year']==y and r['people']==72+r['births']-r['deaths']+r['arrivals']-r['departures']
        assert r['outside']==r['founders']+r['externalBirths']-r['externalDeaths']+r['departures']-r['arrivals']
        assert all(math.isfinite(x) and x>=0 for x in r.values())
    if end==3:
        audit=data['check']
        assert abs(audit['converted']-audit['saved'])<.0001
        assert len(audit['quarterly'])==4 and not any(r['outside'] or r['founders'] for r in annual)
        for day,q in zip(ends,audit['quarterly']):
            row={**tag,'arm':arm,'day':day,**select(q,checkfields[1:])}
            checks.append(row)
        assert sum(r['hunger'] for r in checks[-4:])==annual[-1]['hungerDeaths']-annual[0]['hungerDeaths']
        if arm in 'BR':
            assert abs(total(checks[-4:],'withdrawn')-stats['quickDraw']-stats['slowDraw'])<.001
        return
    assert len(data['periods'])==4
    for r in annual:
        census.append(dict(**tag,arm=arm,year=r['year'],**select(r,fields)))
    fit=data.get('fit')
    assert bool(fit)==(arm in 'SB')
    attrs=select(stats,'redirectedDays quickDraw slowDraw quickGain slowGain debtCleared uncovered campDays shortDays noReturn deliveryFallback'.split())
    # The validation audit resolves food-class losses annually, not quarterly.
    if partial and not (runs/f'{p}.3.{arm}').is_file():
        return
    holdout=load(runs/f'{p}.3.{arm}')['periods'][0]
    decay={'year3'+f.title():holdout[f] for f in ('fresh','dried','durable','drying','overflow')}
    assert abs(sum(decay.values())-holdout['loss'])<.01
    supply=data['budget']
    assert supply['personDays']==total(data['periods'],'personDays')
    fitted.append(dict(**tag,arm=arm,**select(supply,'plant game fish demand personDays'.split()),
                       target=fit['target'] if fit else None,
                       protectedLimit=fit['protectedLimit'] if fit else None,**attrs,**decay))
    for start,period in zip([2,50,100,150],data['periods']):
        yr=period['year']
        a,b=annual[start-2],annual[yr-2]
        flow={k:b[k]-a[k] for k in ('births','deaths','arrivals','departures','hungerDeaths')}
        assert flow['births']==period['observedBirths']
        assert flow['deaths']==sum(period[f] for f in ('infant','juvenile','adult','elder'))
        assert flow['hungerDeaths']==sum(period[f+'Hunger'] for f in ['adult','infant','toddler','child'])
        assert 0<=period['survived15']<=period['birthCohort']<=flow['births']
        assert abs(sum(period[k] for k in ('fresh','dried','durable','overflow','drying'))-period['loss'])<.01
        periods.append(dict(**tag,arm=arm,first=start+1,last=yr,**flow,**select(period,periodfields)))


for k in groups:
    for i,seed in enumerate(seeds[k]):
        p=k+str(i)
        tag=select(old[k,seed,2],['terrain','region','seed'])
        hourly(tag,p)
        for arm in arms:
            for end in (3,200):
                forecast(tag,p,arm,end)

print(len(early)//4,'hourly years,',len(census)//199,'long runs,',sum(r['arm']!='H' for r in checks)//4,'holdout forecasts')
if partial:
    for k in groups:
        for y in (1,2,3):
            r=[x for x in early if x['terrain']==k and x['year']==y]
            if r:
                print(k,y,len(r)//4,'hunger, nonempty, babies, corrected, headcount',
                      *(total(r,f) for f in ('hunger','nonempty','nonemptyUnder6mo','corrected')),
                      sum(x['people'] for x in r if x['day']==365))
    sys.exit(0)

assert len(early)==36*12 and len(checks)==36*5*4 and len(periods)==36*4*4 and len(environment)==108
assert len(fitted)==144 and len(census)==144*199
key=lambda r:(r['terrain'],r['seed'],r['arm'])
annual={(*key(r),r['year']):r for r in [*old.values(),*census]}
tests={(*key(r),r['day']):r for r in checks}
assert len(annual)==180*199 and len(tests)==720
old_time={}
for row in read('-periods'):
    if row['arm']=='B':
        i=(row['terrain'],int(row['seed']),'D')
        old_time[i]=old_time.get(i,0)+int(row['personDays'])
exposure={**old_time}
for r in periods:
    exposure[key(r)]=exposure.get(key(r),0)+r['personDays']


def outcomes(k,s,a):
    r=annual[k,s,a,200]
    opening=annual[k,s,a,2]
    base=opening['people']
    assert base>0
    values=dict(people=r['people'],occupied=int(r['people']>0),paired=int(r['pairs']>0),
                hungerRate=(r['hungerDeaths']-opening['hungerDeaths'])*365000/exposure[k,s,a])
    if a=='D':
        return values
    assert all(annual[k,s,'A',2][name]==opening[name] for name in fields)
    observed=next(x for x in early if x['terrain']==k and x['seed']==s and x['year']==2 and x['day']==365)
    assert observed['people']==base
    if k!='m':
        assert tests[k,s,a,365]['people']==annual[k,s,a,3]['people']
        assert sum(tests[k,s,a,d]['hunger'] for d in ends)==annual[k,s,a,3]['hungerDeaths']-opening['hungerDeaths']
    for label,metric,days,scale in [
            ('autumnError','stock',[275],base),('reserveError','reserve',[365],base),
            ('drawError','withdrawn',ends,base),('deathError','hunger',ends,1),
            ('censusError','people',[365],1)]:
        values[label]=abs(sum(tests[k,s,a,d][metric]-tests[k,s,'H',d][metric] for d in days))/scale
    return values


scores={(k,s,a):outcomes(k,s,a) for k in groups for s in seeds[k] for a in 'D'+arms}
rng=random.Random(20261228)
for k in groups:
    for a,b in ['DA','DB','AS','AR','AB','SB','RB']:
        draws=[rng.choices(range(12),k=12) for _ in range(10000)]
        for metric in scores[k,seeds[k][0],a]:
            x,y=([scores[k,s,arm][metric] for s in seeds[k]] for arm in (a,b))
            delta=[j-i for i,j in zip(x,y)]
            boot=sorted(sum(delta[i] for i in indices)/12 for indices in draws)
            effects.append(dict(terrain=k,control=a,trial=b,metric=metric,
                                controlMean=statistics.mean(x),trialMean=statistics.mean(y),
                                change=statistics.mean(delta),low=boot[249],high=boot[9749],
                                higher=sum(d>0 for d in delta),lower=sum(d<0 for d in delta),
                                ties=delta.count(0)))
assert len(effects)==159


def write(suffix,rows):
    with (out/('provision'+suffix+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


for suffix,rows in [('',census),('-check',checks),('-early',early),('-periods',periods),('-effects',effects),
                    ('-calibration',fitted),('-environment',environment)]:
    write(suffix,rows)
series=[]
for k in groups:
    for s in seeds[k]:
        for a in 'D'+arms:
            points=[annual[k,s,a,y] for y in range(2,201)]
            last=points[-1]
            series.append({**last,'history':[r['people'] for r in points],
                'detail':{f:[r[f] for r in points] for f in ('children','pairs','births','deaths','hungerDeaths')},
                'exposure':exposure[k,s,a],'losses':last['hungerDeaths']-points[0]['hungerDeaths']})
payload=dict(series=series,checks=checks,early=early,effects=effects,environment=environment)
template=Path(__file__).with_name('provision-view.html').read_text()
assert template.count('PROVISION_DATA')==1
(out/'provision.html').write_text(template.replace('PROVISION_DATA',json.dumps(payload,separators=(',',':'),allow_nan=False)))
