"""Reconcile private native checkpoints, export only aggregate observations."""
import csv
import json
import math
import random
import statistics
import sys
from pathlib import Path

root=Path(sys.argv[1])/'scale'
out=Path(__file__).resolve().parents[1]/'docs/river-food'
partial='--partial' in sys.argv
def read(name):
    with (out/name).open() as f:
        return list(csv.DictReader(f))

previous={(r['terrain'],int(r['seed']),int(r['year'])):r for r in read('logistics.csv') if r['arm']=='B'}
reference={(r['terrain'],int(r['seed']),int(r['day'])):r for r in read('logistics-validation.csv')}
seeds=list(dict.fromkeys(k[1] for k in previous))
assert len(previous)==4800 and len(seeds)==12 and len(reference)==96
ends=(92,184,275,365)
groups=('i','m')
weekly='ALRSBM'
long='ABM'
annual,seasonal,activity,transfer,checks,summary,paired=[],[],[],[],[],[],[]
def available(path):
    if not partial:return True
    return path.exists() and path.stat().st_size>0

def load(path):
    return json.loads(path.read_text())

def convert(r):
    return {k:float(v) if '.' in v else int(v) for k,v in r.items() if k not in ('terrain','seed','region','arm')}

def delta(day,a,b,f):
    return sum(f(c) for c in day[b]['camps'])-sum(f(c) for c in day[a]['camps'])

def measured(tag,path,year):
    assert Path(str(path)+'.log').read_text().splitlines()[-1]=='balance 0'
    days=load(Path(str(path)+'.days'))
    ledger=load(Path(str(path)+'.observations'))['supply']['year']
    assert len(days)==366 and all(d['day']==i and d['seed']==tag['seed'] for i,d in enumerate(days))
    assert days[0]['people']==int(previous[tag['terrain'],tag['seed'],year-1]['people'])
    if tag['arm']=='A':
        assert days[-1]['people']==int(previous[tag['terrain'],tag['seed'],2]['people'])
    assert abs(ledger['km']-ledger.get('menKm',0)-ledger.get('womenKm',0))<1e-5
    def total(k):return sum(d[k] for d in days[1:])
    activity.append({**tag,'year':year,'people':days[-1]['people'],'hunger':days[-1]['hunger'],
        'personDays':total('people'),**{k:ledger.get(k,0) for k in
            ('adultHours','km','menHours','menKm','womenHours','womenKm','deliveries','plants','meat','fish')}})
    for start,end in zip((0,)+ends[:-1],ends):
        now=days[end]
        if year==3:
            baseline=reference[tag['terrain'],tag['seed'],end]
            assert now['people']==int(baseline['hourlyPeople']) and now['hunger']==int(baseline['hourlyHunger'])
        def diff(k):return now[k]-days[start][k]
        def food(a,b):return delta(days,start,end,lambda c:sum(c[a:b]))
        item={**tag,'year':year,'day':end,'people':now['people'],'hunger':diff('hunger'),
              'personDays':sum(x['people']for x in days[start+1:end+1]),
              'plant':food(3,4),'game':food(4,5),'fish':food(5,6),'eaten':food(6,9),
              'waste':food(9,12),'demand':diff('expense'),'stock':sum(c[1]+c[2] for c in now['camps']),
              'reserve':now['reserve'],'draw':diff('draw'),'refill':diff('refill')}
        seasonal.append(item)
    return days

def validate(tag,path,stage):
    assert not Path(str(path)+'.err').stat().st_size
    run=load(path)
    assert (run['seed'],run['kind'],run['scale'])==(tag['seed'],tag['terrain'],tag['arm'])
    assert len(run['annual'])==(2 if stage=='short' else 199)
    s=run['stats']
    assert abs(s['deferred']-s['arrived']-s['pending']-s['abandonedLoads'])<1e-5
    assert abs(s['sent']-s['received'])<1e-6 and abs(s['reliefGiven']-s['reliefReceived'])<1e-6
    assert abs(s['milkKcal']-.8*s['lactationKcal'])<1e-4
    return run

def study(kind,i,seed):
    key=kind+str(i)
    common=dict(terrain=kind,region=previous[kind,seed,1]['region'],seed=seed)
    # Year one is shared with the archived study. Verify the re-created
    # daily endpoint before using the archived demographic breakdown.
    head=root/(key+'.1.days')
    if available(head):
        endpoint=load(head)[-1]
        baseline=convert(previous[kind,seed,1])
        if not partial or endpoint['day']==365:
            assert endpoint['day']==365 and endpoint['seed']==seed
            assert (root/(key+'.1.log')).read_text().splitlines()[-1]=='balance 0'
            assert endpoint['hunger']==baseline['hungerDeaths']
            assert endpoint['grams']/1000==baseline['kg']
            for field in ('people','trout','grayling'):
                assert endpoint[field]==baseline[field]
    days={}
    for ext,arm in [('2','A'),('M','M'),('3','H')]:
        path=root/(key+'.'+ext)
        if available(path):
            days[arm]=measured({**common,'arm':arm},path,3 if ext=='3' else 2)
    for arm in weekly:
        tag={**common,'arm':arm}
        path=root/(key+'.'+arm+'.short')
        if not available(path):continue
        r=validate(tag,path,'short')
        first,last=r['annual']
        assert first['people']==days['M' if arm=='M' else 'A'][-1]['people']
        assert not first['founders'] and not last['outside']
        diag=r['check']
        assert len(diag['quarterly'])==4
        if arm in 'BRM':assert abs(diag['converted']-diag['saved'])<.0001
        transfer.append({**tag,'saved':diag['saved'],'converted':diag['converted'],
                         'difference':diag['converted']-diag['saved']})
        hunger=0
        for end,q in zip(ends,diag['quarterly']):
            hunger+=q['hunger']
            if arm=='A':
                ref=reference[kind,seed,end]
                assert (hunger,q['people'])==(int(ref['weeklyHunger']),int(ref['weeklyPeople']))
            seasonal.append({**tag,'year':3,'day':end,**{k:q.get(k,0) for k in
              ('people','hunger','personDays','plant','game','fish','eaten','waste','demand','stock','reserve','draw','refill')},
              **{k:q.get(k,0) for k in ('transfer','landed','conversion','excess','spoil')}})
        assert hunger==last['hungerDeaths']-first['hungerDeaths'] and q['people']==last['people']
    for arm in long:
        tag={**common,'arm':arm}
        path=root/(key+'.'+arm+'.long')
        if not available(path):continue
        run=validate(tag,path,'long')
        rows=[convert(previous[kind,seed,1])]+run['annual']
        for y,r in enumerate(rows,1):
            r['network']=r['people']+r['outside']
            assert r['year']==y and r['people']==72+r['births']-r['deaths']+r['arrivals']-r['departures']
            assert r['outside']==r['founders']+r['externalBirths']-r['externalDeaths']+r['departures']-r['arrivals']
            assert all(math.isfinite(x) and x>=0 for x in r.values())
            if arm=='A':assert r==convert(previous[kind,seed,y]),(key,y)
            if y==2:
                d=days['M' if arm=='M' else 'A'][-1]
                assert r['people']==d['people'] and r['hungerDeaths']==rows[0]['hungerDeaths']+d['hunger']
            annual.append({**tag,**r})

for terrain in groups:
    for index,seed in enumerate(seeds):study(terrain,index,seed)
print(len(activity),'hourly years,',len(transfer),'handoffs,',len(annual)//200,'projections')
if partial:sys.exit(0)
assert len(activity)==72 and len(transfer)==144 and len(annual)==14400 and len(seasonal)==864
rng=random.Random(8265)
def contrast(kind,metric,period,label,diffs):
    assert len(diffs)==12
    samples=sorted(sum(rng.choices(diffs,k=12))/12 for _ in range(10000))
    paired.append(dict(terrain=kind,period=period,metric=metric,contrast=label,
        higher=sum(x>0 for x in diffs),lower=sum(x<0 for x in diffs),
        mean=statistics.mean(diffs),low=samples[249],high=samples[9749]))

for kind in groups:
    for t in (1,2,3,5,10,25,50,100,150,200):
        batch={a:[r for r in annual if r['year']==t and r['terrain']==kind and r['arm']==a] for a in long}
        for a,b in batch.items():
            assert [r['seed'] for r in b]==seeds
            summary.append(dict(terrain=kind,arm=a,year=t,occupied=sum(bool(r['people'])for r in b),
                withChildren=sum(bool(r['children'])for r in b),withPair=sum(bool(r['possible'])for r in b),
                **{k:sum(r[k]for r in b)for k in ('people','outside','network','children','hungerDeaths','troutLostRivers','graylingLostRivers')}))
        if t in (2,50,100,200):
            for x,y in ['AB','BM']:
                for metric in ('people','network','children'):
                    contrast(kind,metric,t,y+'-'+x,[b[metric]-a[metric] for a,b in zip(batch[x],batch[y])])
    for seed in seeds:
        history=[r for r in seasonal if r['terrain']==kind and r['seed']==seed and r['year']==3]
        def get(a,key):
            rows=[r for r in history if r['arm']==a]
            assert len(rows)==4
            return rows[-1][key] if key in ['people','stock','reserve'] else sum(r[key]for r in rows)
        for a in 'ALRSB':
            row=dict(terrain=kind,seed=seed,arm=a)
            for k in ['people','hunger','stock','reserve','plant','game','fish','eaten','waste']:
                row[k]=get(a,k)-get('H',k)
            checks.append(row)
    for k in ['people','hunger','stock','reserve']:
        for a in 'LRSB':
            def errors(arm):return [abs(x[k]) for x in checks if x['terrain']==kind and x['arm']==arm]
            contrast(kind,'absolute_'+k,'validation',a+'-A',[x-y for x,y in zip(errors(a),errors('A'))])

def save(name,rows):
    with (out/('scale'+name+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(dict.fromkeys(k for r in rows for k in r)),lineterminator='\n')
        writer.writeheader()
        for row in rows:
            writer.writerow({k:round(v,5)if isinstance(v,float) else v for k,v in row.items()})
    print(name,len(rows))
for suffix,rows in [('',annual),('-summary',summary),('-season',seasonal),('-activity',activity),
                    ('-handoff',transfer),('-errors',checks),('-paired',paired)]:
    save(suffix,rows)

def compact(rows,keys):
    return [[round(r[k],4)if isinstance(r[k],float) else r[k] for k in keys.split()] for r in rows]

template=Path(__file__).with_name('food-scale-view.html').read_text()
assert template.count('__CALIBRATION__')==1
payload=dict(seeds=seeds,regions=[previous['m',s,1]['region'] for s in seeds],
    yearly=compact(annual,'terrain seed arm year people outside children possible troutLostRivers graylingLostRivers'),
    seasons=compact(seasonal,'terrain seed arm year day hunger people personDays plant game fish waste eaten stock reserve'),
    costs=compact([r for r in seasonal if 'spoil' in r],'terrain seed arm day personDays spoil excess conversion'),
    activity=compact(activity,'terrain seed arm year hunger people km adultHours menKm menHours womenKm womenHours'))
(out/'scale.html').write_text(template.replace('__CALIBRATION__',json.dumps(payload,separators=(',',':'),allow_nan=False)))
