"""Publish paired aggregate observations. Do not copy household snapshots."""
import csv
import json
import math
from pathlib import Path
import random
import statistics
import sys

root=Path(sys.argv[1])
out=Path(__file__).resolve().parents[1]/'docs/river-food'
with (out/'calibration.csv').open() as source:
    previous={(r['terrain'],int(r['seed']),int(r['year'])):r
              for r in csv.DictReader(source) if r['arm']=='J'}
seeds=list(dict.fromkeys(k[1] for k in previous))
assert len(previous)==4800 and len(seeds)==12
branches={'A':'A','C':'C','B':'B','D':'B','E':'A','F':'F'}
load=lambda p: json.loads(p.read_text())
ratio=lambda n,d: round(n/d,5) if d else None

def save(name,rows):
    with (out/('logistics'+name+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)
    print(name,len(rows))

def snapshot(path,hour):
    assert Path(str(path)+'.log').read_text().splitlines()[-1]=='balance 0'
    world=load(path)
    assert world['time']==hour and world['origin']==seed
    return world

def cumulative(w,key):
    return sum(sum(c['diet'][key][:3]) for c in w['tribes'])

def measure(tag,prefix,start):
    end=snapshot(prefix,17528)
    assert end.get('logisticsStudy',{}).get('sharing')=={'A':None,'C':False,'B':True,'F':True}[tag['arm']]
    days=load(Path(str(prefix)+'.days'))
    losses=load(Path(str(prefix)+'.loss'))
    observations=load(Path(str(prefix)+'.observations'))
    obs=observations['supply']
    infant_losses=[x for x in observations['losses'] if x['hour']>8760]
    assert len(infant_losses)==sum(x['age']<3 for x in losses)
    for band in ('0-5','6-11','12-23','24-35'):
        incidents=[x for x in infant_losses if x['band']==band]
        nursing.append({**tag,'ageMonths':band,'deaths':len(incidents),
            'withPantry':sum(x['stock']>0 for x in incidents),
            **{k:round(sum(x.get(k,0) for x in incidents),4) for k in
                ('hours','empty','near','apart','deadMother','unknown','spent','pantry','trail',
                 'milk','otherMilk','noHelper','capacity','reserved','energy')}})
    assert bool(end.get('logisticsStudy',{}).get('carry'))==(tag['arm']=='F')
    assert len(days)==366 and all(x['day']==i and x['seed']==seed for i,x in enumerate(days))
    assert days[0]['people']==len(start['people'])-start['counts']['deaths']
    assert days[-1]['hunger']==len(losses)
    assert days[-1]['people']==len(end['people'])-end['counts']['deaths']
    def delta(k,field):
        return end[k].get(field,0)-start[k].get(field,0)
    def count_patches(w):
        return sum(x['amount']>=1/(x.get('pieces') or 1)-1e-8 for x in w['groves'])
    def fill(w):
        return ratio(sum(x['amount'] for x in w['groves']),sum(x['capacity'] for x in w['groves']))
    result={}
    for period,n in [('spring',92),('year',365)]:
        row=obs[period]
        def energy(k):
            return sum(c[k] for c in days[n]['camps'])-sum(c[k] for c in days[0]['camps'])
        exposure=sum(x['people'] for x in days[1:n+1])
        empty=sum(c[0] for x in days[1:n+1] for c in x['camps'] if not c[1] and not c[2])
        hunger=losses[:days[n]['hunger']]
        stocked=[x for x in hunger if x['pantry'] or x['cache']]
        record={**tag,'period':period,'start':days[0]['people'],'people':days[n]['people'],
          'personDays':exposure,'emptyDays':empty,'hunger':len(hunger),
          'under6months':sum(x['band']=='0-5' and x['hour']<=8760+n*24 for x in infant_losses),
          'under3':sum(x['age']<3 for x in hunger),'under18':sum(x['age']<18 for x in hunger),
          'noStores':len(hunger)-len(stocked),'stocked':len(stocked),
          'stockedUnder3':sum(x['age']<3 for x in stocked),
          'stocked3to17':sum(3<=x['age']<18 for x in stocked),
          'stockedAdults':sum(x['age']>=18 for x in stocked),
          'distant':sum(x['homeKm']>.15 for x in hunger),
          'plants3km':sum(x['plants']>0 for x in hunger),'fish7km':sum(x['dayTripAdults']>0 for x in hunger),
          **{key:round(row.get(key,0),5) for key in ('adultHours','km','forageHours','deliveries','timed',
             'travelHours','plants','meat','fish','pantry','children','depleted','remote')},
          'eaten':sum(map(energy,(6,7,8))),'waste':sum(map(energy,(9,10,11)))}
        for index,key in enumerate(('plants','meat','fish'),3):
            assert abs(record[key]-energy(index))<1e-4,(tag,period,key,record[key],energy(index))
        assert len(stocked)==sum(record[k] for k in ('stockedUnder3','stocked3to17','stockedAdults'))
        assert record['depleted']<=record['pantry'] and record['children']<=record['pantry']
        result[period]=record
    assert result['year']['waste']==cumulative(end,'waste')-cumulative(start,'waste')
    detail={**tag,'carriedHours':end.get('logisticsStudy',{}).get('carriedHours',0),
        'separated':end.get('logisticsStudy',{}).get('separated',0),
        'openingPatches':count_patches(start),'closingPatches':count_patches(end),
        'openingFill':fill(start),'closingFill':fill(end),'patches':len(end['groves']),
        'trips':delta('routeStudy','trips'),'withoutDelivery':delta('routeStudy','empty'),
        'time':delta('routeStudy','hours'),'kept':delta('routeStudy','kept'),'spent':delta('routeStudy','spent'),
        'pickingHours':end['foraging']['stats']['workHours']-start['foraging']['stats']['workHours'],
        'plantHarvest':end['foraging']['stats']['harvestKcal']-start['foraging']['stats']['harvestKcal'],
        'pursuits':delta('fieldwork','pursuits'),'hunts':delta('counts','hunts'),
        'meatLoads':delta('fieldwork','trips'),'meatKg':delta('fieldwork','deliveredKg'),
        'carryingHours':delta('fieldwork','carryHours'),'cuttingHours':delta('fieldwork','cuttingHours'),
        'fieldLoss':delta('fieldwork','transitLoss'),'reservesUsed':delta('provisioning','used'),
        'milk':end['households']['stats']['milk']-start['households']['stats']['milk']}
    for camp in range(len(days[-1]['camps'])):
        series=[r['camps'][camp] if len(r['camps'])>camp else [0]*12 for r in days]
        streak=longest=0
        for c in series[1:]:
            streak=streak+1 if c[0] and not c[1] and not c[2] else 0
            longest=max(streak,longest)
        camp_rows.append({**tag,'camp':camp,'daysOccupied':sum(c[0]>0 for c in series[1:]),
          'personDays':sum(c[0] for c in series[1:]),'longestEmpty':longest,
          'hunger':sum(x['camp']==camp for x in losses),
          **{key:series[-1][i]-series[0][i] for i,key in enumerate(('plants','meat','fish'),3)},
          **{key:sum(series[-1][i:i+3])-sum(series[0][i:i+3]) for i,key in [(6,'eaten'),(9,'waste')]}})
    return result,detail

def historical(kind,seed,year):
    return {k:float(v) if '.' in v else int(v) for k,v in previous[kind,seed,year].items()
            if k not in ('terrain','region','seed','arm')}

validation=[]
records,details,annual,stats,camp_rows,nursing=[],[],[],[],[],[]
view={'i':[],'m':[]}
partial='--check-available' in sys.argv
for kind in 'im':
    for i,seed in enumerate(seeds):
        key=kind+str(i)
        region=previous[kind,seed,1]['region']
        tag=dict(terrain=kind,region=region,seed=seed)
        if partial and not (root/'A'/(key+'.B')).exists():continue
        start=snapshot(root/'A'/(key+'.B'),8768)
        entry=dict(seed=seed,region=region,hourly={},annual={},weekly={})
        for arm in 'ACBF':
            path=root/arm/(key+'.B2')
            if partial and not path.exists():continue
            data,detail=measure(dict(**tag,arm=arm),path,start)
            entry['hourly'][arm]=dict(**data,detail=detail)
            details.append(detail)
            records.extend(data.values())
        for arm,source in branches.items():
            path=root/arm/(key+'.200.json')
            if partial and (not path.exists() or not path.stat().st_size):continue
            assert not path.with_suffix('').with_suffix('.err').stat().st_size
            run=load(path)
            assert (run['arm'],run['seed'],run['kind'])==(arm,seed,kind)
            year2=entry['hourly'][source]['year']
            rows=[historical(kind,seed,1)]+run['annual']
            assert len(rows)==200 and rows[1]['people']==year2['people']
            assert rows[1]['hungerDeaths']-rows[0]['hungerDeaths']==year2['hunger']
            trajectory=[]
            for year,r in enumerate(rows,1):
                assert year==r['year'] and all(math.isfinite(x) and x>=0 for x in r.values())
                assert r['people']==72+r['births']-r['deaths']+r['arrivals']-r['departures']
                assert r['outside']==r['founders']+r['externalBirths']-r['externalDeaths']+r['departures']-r['arrivals']
                if arm=='A':assert historical(kind,seed,year)==r,(kind,seed,year,r)
                annual.append({**tag,'arm':arm,**r,'network':r['people']+r['outside']})
                trajectory.append([r[x]for x in ('people','children','possible','outside','hungerDeaths','troutLostRivers','graylingLostRivers')])
            entry['annual'][arm]=trajectory
            s=run['stats']
            assert abs(s['sent']-s['received'])<1e-6
            assert abs(s['milkKcal']-.8*s['lactationKcal'])<1e-4
            local=rows[-1]['hungerDeaths']-rows[1]['hungerDeaths']
            assert local==sum(s[k] for k in ('infantHunger','toddlerHunger','childHunger','adultHunger'))
            budget=run['budget']
            assert 0<=budget['daysShort']<=budget['personDays']
            entry['weekly'][arm]={'hunger':local,'personDays':budget['personDays'],'daysShort':budget['daysShort']}
            stats.append({**tag,'arm':arm,**entry['weekly'][arm],
                **{k+'Kcal':round(budget[k],4) for k in ('plant','game','fish','demand')},
                **{k:round(s.get(k,0),6) for k in
                ('shipments','sent','received','travel','lagHours','deferred','arrived','pending','abandonedLoads',
                 'reliefGiven','reliefReceived','reliefServings','infantHunger','toddlerHunger','childHunger',
                 'adultHunger','externalHunger','excessRations','bandWeeks','shortWeeks','milkKcal','lactationKcal')}})
        if not partial:
            base=root/'B'/(key+'.B2')
            fine=load(base.with_suffix('.B2.check'))
            week=load(base.with_suffix('.B2.week'))
            assert fine['balance']==0 and week['arm']=='B'
            for series in (fine,week):
                assert (series['kind'],series['seed'])==(kind,seed)
            opening,closing=week['annual']
            assert opening['year']==2 and closing['year']==3
            assert not opening['founders'] and not closing['outside']
            assert opening['people']==fine['initial']==entry['hourly']['B']['year']['people']
            if kind=='i':
                assert week['annual']==load(root/'B'/(key+'.200.json'))['annual'][:2]
            assert len(week['seasons'])==len(fine['quarters'])==4
            entry['check']=[]
            for day,h,r in zip((92,184,275,365),fine['quarters'],week['seasons']):
                assert r['end']==day
                record={**tag,'day':day,'start':fine['initial'],'hourlyPeople':h['people'],
                        'weeklyPeople':r['people'],'hourlyHunger':h['hunger'],'weeklyHunger':r['hunger'],
                        'hourlyUnder3':h['under3'],'hourlyWithPantry':h['stocked']}
                validation.append(record)
                entry['check'].append(record)
            assert r['people']==closing['people'] and r['hunger']==closing['hungerDeaths']-opening['hungerDeaths']
        view[kind].append(entry)
if partial:
    print('Checked',len(details),'hourly years and',len(stats),'projections')
    sys.exit(0)

assert len(validation)==96
assert len(annual)==28800 and len(records)==192 and len(details)==96 and len(stats)==144 and len(nursing)==384
assert sum(r['hunger']for r in camp_rows)==sum(r['hunger']for r in records if r['period']=='year')
for kind in 'im':
    for site in view[kind]:
        paths=site['annual']
        assert paths['B'][1]==paths['D'][1] and paths['A'][1]==paths['E'][1]
summary=[]
paired=[]
rng=random.Random(2365)

def contrast(kind,period,key,table,control,change):
    by_arm={a:{x['seed']:x[key] for x in table if x['arm']==a} for a in (control,change)}
    delta=[by_arm[change][s]-by_arm[control][s] for s in seeds]
    samples=sorted(sum(rng.choices(delta,k=12))/12 for i in range(10000))
    paired.append(dict(terrain=kind,period=period,metric=key,contrast=change+'-'+control,
        higher=sum(x>0 for x in delta),lower=sum(x<0 for x in delta),
        mean=round(statistics.mean(delta),4),low=round(samples[249],4),high=round(samples[9749],4)))

for kind in 'im':
    for period in ('spring','year'):
        table=[r for r in records if r['terrain']==kind and r['period']==period]
        for x,y in ['AB','AC','CB','BF']:
            for key in ['hunger','people','under3','emptyDays']:
                contrast(kind,period,key,table,x,y)
    for year in (1,2,5,10,25,50,100,150,200):
        table=[r for r in annual if r['terrain']==kind and r['year']==year]
        for arm in branches:
            batch=[r for r in table if r['arm']==arm]
            assert len(batch)==12
            summary.append(dict(terrain=kind,year=year,arm=arm,
                occupied=sum(bool(x['people']) for x in batch),
                median=statistics.median(x['people'] for x in batch),
                withChildren=sum(bool(x['children']) for x in batch),
                withPair=sum(bool(x['possible']) for x in batch),
                noTrout=sum(x['troutLostRivers']==3 for x in batch),
                noGrayling=sum(x['graylingLostRivers']==3 for x in batch),
                **{k:round(sum(x[k] for x in batch),5) for k in batch[0] if k not in ('terrain','year','arm','seed','region')}))
        if year in (10,50,100,200):
            for x,y in ['AB','AC','CB','AD','AE','DB','BF']:
                for key in ['people','children','hungerDeaths','outside']:
                    contrast(kind,year,key,table,x,y)
# Include neighbours when comparing mainland survival. A move across the
# reporting boundary changes local residence without changing this count.
for year in (10,50,100,200):
    table=[r for r in annual if r['terrain']=='m' and r['year']==year]
    for x,y in ['AB','AC','CB','AD','AE','DB','BF']:
        contrast('m',year,'network',table,x,y)
for name,rows in [('',annual),('-summary',summary),('-paired',paired),('-hourly',records),
                  ('-camps',camp_rows),('-harvest',details),('-transfers',stats),('-nursing',nursing),('-validation',validation)]:
    save(name,rows)

template=Path(__file__).with_name('food-logistics-view.html').read_text()
assert template.count('__STUDY__')==1
(out/'logistics.html').write_text(template.replace('__STUDY__',json.dumps(view,separators=(',',':'),allow_nan=False)))
