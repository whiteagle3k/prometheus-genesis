"""Audit paired 200-year continuations. Publish only aggregate observations."""
import csv
import json
import math
import random
import statistics
import sys
from pathlib import Path

root=Path(sys.argv[1])
raw=root/'scale'
runs=root/'daily'
out=Path(__file__).resolve().parents[1]/'docs/river-food'
partial='--progress' in sys.argv
ends=(92,184,275,365)
groups='ivm'
years=[2,50,100,150,200]


def read(name,arm=None):
    with (out/('generations'+name+'.csv')).open() as f:
        return [r for r in csv.DictReader(f) if not arm or r['arm']==arm]


def load(path):
    return json.loads(path.read_text())


def present(path):
    return path.exists() and path.stat().st_size


def total(rows,k):
    return sum(r[k] for r in rows)


def columns(r,names):
    return {f:r[f] for f in names}


control={(r['terrain'],int(r['seed']),int(r['year'])):r for r in read('','F')}
seeds={k:list(dict.fromkeys(seed for g,seed,y in control if g==k)) for k in groups}
ref={(r['terrain'],int(r['seed']),int(r['day'])):r for r in read('-hourly') if r['year']=='2'}
baseline={(r['terrain'],int(r['seed']),int(r['day'])):r for r in read('-check','F')}
assert len(control)==36*199 and len(ref)==len(baseline)==144
early,exposure,annual,periods,checks,decay,effects=[],[],[],[],[],[],[]
for suffix,dest in [('-check',checks),('-decay',decay)]:
    for r in read(suffix,'H'):
        dest.append({f:v if f in ('terrain','region','arm') else int(float(v)) for f,v in r.items()})


def previous_week(days,t,i):
    if t<7 or i>=len(days[t-7]['camps']):
        return None
    snapshots=[d['camps'][i] for d in days[t-7:t+1]]
    if any(not c[0] for c in snapshots):
        return None
    amount=sum(snapshots[-1][3:6])-sum(snapshots[0][3:6])
    assert amount>=0
    return amount/sum(c[0] for c in snapshots[:-1])


def category(rate):
    if rate is None:
        return 'insufficientHistory'
    if rate==0:
        return 'zero'
    if rate<1200:
        return 'under1200'
    if rate<2400:
        return 'under2400'
    return 'atLeast2400'


def inspect(tag,p):
    k,seed=tag['terrain'],tag['seed']
    days=[]
    for y in [1,2]:
        path=raw/f'{p}.{y}'
        assert (raw/f'{p}.{y}.log').read_text().splitlines()[-1]=='balance 0'
        d=load(raw/f'{p}.{y}.days')
        assert len(d)==366 and all(x['day']==t and x['seed']==seed for t,x in enumerate(d))
        if y==2:
            assert d[0]['camps']==days[-1]['camps']
            for start,end in zip([0,*ends],ends):
                r=ref[k,seed,end]
                assert int(r['stock'])==sum(c[1]+c[2] for c in d[end]['camps'])
                assert int(r['people'])==d[end]['people']
                assert int(r['hunger'])==d[end]['hunger']-d[start]['hunger']
                for j,name in enumerate(('fresh','dried','durable')):
                    for key,label in [('risk','exposure'),('loss','rot'),('landed','in')]:
                        assert int(r[label+name])==d[end]['inventory'][key][j]-d[start]['inventory'][key][j]
        days.extend(d if y==1 else d[1:])
        w=load(path)
        dead=[x for x in w['people'] if 8+(y-1)*8760<(x.get('died') or 0)<=8+y*8760]
        losses=load(raw/f'{p}.{y}.loss')
        cases=load(raw/f'{p}.{y}.observations')['losses']
        assert len(losses)==d[-1]['hunger']==sum(x.get('reason')=='Hunger' for x in dead)
        buckets={b:dict(campDays=0,personDays=0,hunger=0) for b in
                 ('zero','under1200','under2400','atLeast2400','insufficientHistory')}
        for start,end in zip([0,*ends],ends):
            records=[x for x in losses if start*24<x['hour']-(y-1)*8760<=end*24]
            deaths=[x for x in dead if start*24<x['died']-8-(y-1)*8760<=end*24]
            children=[x for x in cases if start*24<x['hour']-(y-1)*8760<=end*24]
            assert len(children)==sum(r['age']<3 for r in records)
            infants=[x for x in children if x['band']=='0-5' and x['stock']>0]
            complete=[x for x in infants if x['hours']==720]
            def count(fn):
                return sum(bool(fn(r)) for r in records)
            blanks=occupied=0
            for t in range((y-1)*365+start,(y-1)*365+end):
                for i,c in enumerate(days[t]['camps']):
                    if not c[0]:
                        continue
                    b=buckets[category(previous_week(days,t,i))]
                    b['campDays']+=1
                    b['personDays']+=c[0]
                    occupied+=1
                    blanks+=sum(days[t+1]['camps'][i][3:6])==sum(c[3:6])
            for r in records:
                buckets[category(previous_week(days,(r['hour']-1)//24,r['camp']))]['hunger']+=1
            early.append({**tag,'year':y,'day':end,'people':d[end]['people'],'deaths':len(deaths),
                'hunger':len(records),'under3':count(lambda r:r['age']<3),
                'age3to17':count(lambda r:3<=r['age']<18),'adult':count(lambda r:r['age']>=18),
                'empty':count(lambda r:not r['pantry']+r['cache']),'away':count(lambda r:r['homeKm']>.15),
                'emptyWithPlants':count(lambda r:not r['pantry']+r['cache'] and r['plants']>0),
                'emptyWithFish':count(lambda r:not r['pantry']+r['cache'] and r['dayTripAdults']>0),
                'emptyWithGame':count(lambda r:not r['pantry']+r['cache'] and r['game']>0),
                'nonemptyUnder6mo':len(infants),'observed30d':len(complete),
                'alwaysStocked':sum(not x.get('empty') for x in complete),
                'milkShort':sum(x.get('milk',0)<x['spent'] for x in complete),
                'otherNursing':sum(bool(x.get('otherMilk')) for x in complete),
                'milkKcal':sum(x.get('milk',0) for x in complete),'infantCostKcal':total(complete,'spent'),
                'campDays':occupied,'noDelivery':blanks,
                'background':sum(x.get('reason')=='Background mortality' for x in deaths),
                'fever':sum(x.get('reason')=='Fever' for x in deaths),
                'thirst':sum(x.get('reason')=='Thirst' for x in deaths)})
        for label,b in buckets.items():
            exposure.append({**tag,'year':y,'priorWeek':label,**b})
        assert sum(b['hunger'] for b in buckets.values())==len(losses)
    assert days[-1]['people']==int(control[k,seed,2]['people'])


def forecast(tag,p,i,arm,end):
    k,seed=tag['terrain'],tag['seed']
    key=k+str(i-i%2) if arm=='C' else p
    name=f'{key}.{end}.{arm}'
    path=runs/name
    if partial and not present(path):
        return
    assert not (runs/(name+'.err')).stat().st_size
    data=load(path)
    if arm=='C':
        data=data[i%2]
    assert (data['seed'],data['kind'],data['generation'],data['cadence'])==(seed,'m' if k=='m' else 'i','F',arm)
    rows=data['annual']
    stats=data['stats']
    if arm in 'BC':
        assert stats['closingHour']==8
    assert len(rows)==end-1
    assert abs(stats['milkKcal']-.8*stats['lactationKcal'])<1e-4
    assert abs(stats['deferred']-stats['arrived']-stats['pending']-stats['abandonedLoads'])<1e-5
    assert abs(stats['sent']-stats['received'])<1e-6 and abs(stats['reliefGiven']-stats['reliefReceived'])<1e-6
    for y,row in enumerate(rows,2):
        row['network']=row['people']+row['outside']
        assert row['year']==y and row['people']==72+row['births']-row['deaths']+row['arrivals']-row['departures']
        assert all(math.isfinite(x) and x>=0 for x in row.values())
        if end==200 and (arm=='A' or y==2):
            old=control[k,seed,y]
            assert all(float(v)==row[f] for f,v in old.items() if f not in ('terrain','region','seed','arm')), (p,arm,y)
    if end==3:
        audit=data['check']
        assert abs(audit['converted']-audit['saved'])<.0001 and len(audit['quarterly'])==4
        assert not rows[0]['founders'] and not rows[1]['outside']
        for day,q in zip(ends,audit['quarterly']):
            item={**tag,'arm':arm,'day':day,**{f:q.get(f,0) for f in ('people','hunger','personDays','stock')}}
            if arm=='A':
                old=baseline[k,seed,day]
                for f in ('people','hunger','personDays','stock'):
                    assert abs(item[f]-float(old[f]))<1e-6
            checks.append(item)
        assert sum(q['hunger'] for q in audit['quarterly'])==rows[1]['hungerDeaths']-rows[0]['hungerDeaths']
        decay.append({**tag,'arm':arm,**columns(data['periods'][0],('personDays','fresh','dried','durable'))})
        return
    assert len(data['periods'])==4
    for row in rows:
        annual.append({**tag,'arm':arm,**row})
    for a,b,r in zip(years,years[1:],data['periods']):
        start,stop=rows[a-2],rows[b-2]
        delta={f:stop[f]-start[f] for f in ('births','deaths','arrivals','departures','hungerDeaths','immigrantChildren','opportunities','travelFood')}
        assert r['year']==b and r['observedBirths']==delta['births']
        assert sum(r[f] for f in ('infant','juvenile','adult','elder'))==delta['deaths']
        assert sum(r[f+'Hunger'] for f in ('infant','toddler','child','adult'))==delta['hungerDeaths']
        assert abs(sum(r[f] for f in ('fresh','dried','durable','overflow','drying'))-r['loss'])<.01
        assert 0<=r['survived15']<=r['birthCohort']<=delta['births']
        periods.append({**tag,'arm':arm,'fromYear':a+1,**r,**delta})
    if arm!='A':
        assert stats['noReturn']<=stats['campDays'] and stats['shortDays']<=stats['campDays']
    activity.append({**tag,'arm':arm,**{f:stats.get(f) for f in ('campDays','noReturn','shortDays','deliveryFallback')}})


activity=[]
for k in groups:
    for i,seed in enumerate(seeds[k]):
        p=k+str(i)
        tag=dict(terrain=k,region=control[k,seed,2]['region'],seed=seed)
        if partial and not present(raw/(p+'.2')):
            continue
        inspect(tag,p)
        for arm in 'ATB':
            forecast(tag,p,i,arm,3)
            forecast(tag,p,i,arm,200)
        if k!='m':
            forecast(tag,p,i,'C',200)
print(len(early)//8,'hourly starts,',len(annual)//199,'long runs,',len(checks)//4-36,'year-three forecasts')
if partial:
    sys.exit(0)
assert len(annual)==132*199 and len(early)==288 and len(exposure)==360 and len(periods)==528
assert len(checks)==576 and len(decay)==144 and len(activity)==132

census={(r['terrain'],r['seed'],r['arm'],r['year']):r for r in annual}
check={(r['terrain'],r['seed'],r['arm'],r['day']):r for r in checks}
assert len(census)==len(annual) and len(check)==len(checks)
for k in 'iv':
    for i in range(0,12,2):
        for y in range(2,201):
            x,z=(census[k,s,'C',y] for s in seeds[k][i:i+2])
            # Until the first successful crossing, linked worlds must
            # follow the independent B paths even on different map layouts.
            if not x['arrivals']+x['departures']:
                for r in (x,z):
                    original=census[k,r['seed'],'B',y]
                    assert all(r[f]==original[f] for f in original if f not in ('arm','opportunities'))
            assert x['arrivals']==z['departures'] and z['arrivals']==x['departures']
            assert x['opportunities']==z['opportunities']
            assert x['departures']+z['departures']<=x['opportunities']
            assert x['travelFood']+z['travelFood']==2*(x['arrivals']+z['arrivals'])


def metric(k,s,a,m):
    r=census[k,s,a,200]
    if m in ('pairs','people'):
        return r[m]
    if m=='occupied':
        return int(r['people']>0)
    if m=='paired':
        return int(r['pairs']>0)
    if m=='hungerError':
        return abs(sum(check[k,s,a,d]['hunger']-check[k,s,'H',d]['hunger'] for d in ends))
    if m=='stockError':
        return abs(check[k,s,a,275]['stock']-check[k,s,'H',275]['stock'])/max(1,census[k,s,a,2]['people'])
    raise ValueError(m)


rng=random.Random(27451)
for k in groups:
    for old,new in [('A','T'),('T','B'),('A','B')]+([('B','C')] if k!='m' else []):
        block=2 if new=='C' else 1
        for m in ['people','occupied','paired','pairs']+(['stockError','hungerError'] if new!='C' else []):
            diff=[metric(k,s,new,m)-metric(k,s,old,m) for s in seeds[k]]
            # The entire linked pair must be sampled together.
            units=[statistics.mean(diff[i:i+block]) for i in range(0,12,block)]
            n=len(units)
            boot=sorted(sum(rng.choices(units,k=n))/n for i in range(10000))
            effects.append(dict(terrain=k,control=old,trial=new,metric=m,blocks=n,mean=statistics.mean(units),
                                low=boot[249],high=boot[9749],higher=sum(x>0 for x in units),
                                lower=sum(x<0 for x in units),ties=units.count(0)))


# Paired genetics. Use a within-pair birth-weighted rate, then give each
# connected pair equal weight. A pair without births has no measurable F.
for k in 'iv':
    def outcome(pair,arm,metric):
        group=[r for r in periods if r['terrain']==k and r['seed'] in pair and r['arm']==arm]
        n=total(group,'observedBirths')
        return 100*total(group,metric)/n if n else None

    for metric in ('sumF','doubleBirths'):
        diff=[]
        for i in range(0,12,2):
            pair=seeds[k][i:i+2]
            b,c=[outcome(pair,a,metric) for a in 'BC']
            if b is not None and c is not None:
                diff.append(c-b)
        n=len(diff)
        assert n
        boot=sorted(sum(rng.choices(diff,k=n))/n for i in range(10000))
        effects.append(dict(terrain=k,control='B',trial='C',metric=metric+'PercentagePoints',
                            blocks=n,mean=statistics.mean(diff),low=boot[249],high=boot[9749],
                            higher=sum(x>0 for x in diff),lower=sum(x<0 for x in diff),ties=diff.count(0)))


def write(name,rows):
    with (out/('daily'+name+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)


for suffix,rows in [('',annual),('-periods',periods),('-check',checks),('-decay',decay),
                    ('-paired',effects),('-early',early),('-exposure',exposure),('-supply',activity)]:
    write(suffix,rows)
payload=dict(points=[r for r in annual if r['year'] in years],periods=periods,checks=checks,
             effects=effects,early=early,exposure=exposure,decay=decay,activity=activity)
template=Path(__file__).with_name('daily-view.html').read_text()
assert template.count('DAILY_DATA')==1
(out/'daily.html').write_text(template.replace('DAILY_DATA',json.dumps(payload,separators=(',',':'),allow_nan=False)))
