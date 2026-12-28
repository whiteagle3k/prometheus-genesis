"""Reconcile the two clocks. No person, household or raw checkpoint is exported."""
import argparse
import csv
import json
import math
import random
from collections import defaultdict
from pathlib import Path
from statistics import mean

parser = argparse.ArgumentParser()
parser.add_argument('scratch', type=Path)
parser.add_argument('--progress', action='store_true', help='Check finished runs without publishing')
args = parser.parse_args()
raw, runs = (args.scratch / key for key in ('hourly', 'clock'))
out = Path(__file__).resolve().parents[1] / 'docs/river-food'
assert __debug__ and (raw/'mode').read_text().strip() == '1'
arms = 'EMFBGPSTUV'


def read(path):
    return json.loads(path.read_bytes())


def rows(name):
    with (out / (name+'.csv')).open() as f:
        yield from csv.DictReader(f)


def near(a, b):
    assert math.isclose(a, float(b), abs_tol=.001, rel_tol=1e-10), (a, b)


def total(seq, field):
    return sum(r[field] for r in seq)


def age_bins(ages):
    ends = [0, 1, 15, 50, math.inf]
    return dict(zip(('infant', 'juvenile', 'adult', 'elder'),
                    (sum(a <= x < b for x in ages) for a,b in zip(ends,ends[1:]))))


def stock(day):
    return sum(c[1]+c[2] for c in day['camps'])


def flow(a, b, low, high):
    return sum(sum(c[low:high]) for c in b['camps']) - sum(sum(c[low:high]) for c in a['camps'])


def counterfactual(camps, days, opening, end):
    # Bound the amount an ideal pantry could save. Keep transfers and mouths
    # fixed. Never borrow a future return or pool unrelated camp inventories.
    bins = defaultdict(list)
    for r in camps:
        bins[r['id']].append(r)
    result = dict(stableCamps=0, matchedDays=0, matchedShort=0, perfectStorage=0,
                  hourlyReturns=0, hourlyShape=0, matchedLanded=0, scaledHourly=0)
    for i, series in bins.items():
        if len(series)!=365 or i>=len(opening['tribes']) or i>=len(end['tribes']):
            continue
        coords = {(p['x'],p['z']) for p in (opening['tribes'][i],end['tribes'][i],*series)}
        if len(coords)!=1 or any(not d['camps'][i][0] for d in days):
            continue
        result['stableCamps'] += 1
        # Timing-only replay preserves each camp's total accelerated
        # harvest. A zero-return hourly schedule offers no timing evidence.
        measured_days=[(sum(days[d+1]['camps'][i][3:6])-sum(days[d]['camps'][i][3:6]))
                       * r['people']/days[d]['camps'][i][0] for d,r in enumerate(series)]
        delivered=sum(measured_days)
        scale=total(series,'landed')/delivered if delivered else 0
        fast = hourly = timed = series[0]['opening']
        for d,r in enumerate(series,1):
            assert d==r['day']
            measured = measured_days[d-1]
            assert measured>=0
            result['matchedDays'] += r['people']
            result['matchedShort'] += r['short']
            result['matchedLanded'] += r['landed']
            result['scaledHourly'] += measured
            fast += r['landed']+r['transfer']-r['need']
            hourly += measured+r['transfer']-r['need']
            timed += (measured*scale if delivered else r['landed'])+r['transfer']-r['need']
            result['hourlyShape'] += max(0,-timed)
            timed=max(0,timed)
            result['perfectStorage'] += max(0,-fast)
            result['hourlyReturns'] += max(0,-hourly)
            fast, hourly = max(0,fast),max(0,hourly)
    return result


controls = {(r['terrain'],int(r['seed']),r['arm']):r for r in rows('network-check') if r['arm'] in 'HE'}
hourly = {(r['terrain'],int(r['seed']),int(r['year'])):r for r in rows('field-hourly')}
sites = [(k,s) for k,s,a in controls if a=='H']
assert len(set(sites))==len(sites)==36
table, quarters, bounds, effects = [], [], [], []
lookup = {}


def journeys(run):
    result=dict(shortWithSpare='',noRequest='',noDelivery='',aboveCapacity='')
    if run is None:
        return result
    events=run['detail']
    result['shortWithSpare']=sum(r['short'] and r['spare'] for r in events)
    if run['clockArm']!='V':
        return result
    trips=run['clockAudit']['journeys']
    record=run['annual'][-1]
    assert sum(e['kind']=='request' for e in trips)==record['requests']
    assert sum(e['kind']=='delivery' for e in trips)==record['returns']
    near(sum(e.get('rations',0) for e in trips),record['delivered'])
    result.update(noRequest=0,noDelivery=0,aboveCapacity=0)
    for r in events:
        # Windows can overlap. Count loss exposures, never sum cargo twice.
        recent=[e['kind'] for e in trips if e['id']==r['camp'] and 0<=r['day']-e['day']<7]
        result['noRequest']+='request' not in recent
        result['noDelivery']+='delivery' not in recent
        # The best case in relief.mjs is two carriers returning every
        # third day. Allow the first return on day one of the window.
        result['aboveCapacity']+=r['unmet']>3*2*5.64*2400
    return result


def verify(tag, arm, r):
    k, seed = tag['terrain'],tag['seed']
    assert r['start']+r['births']-r['deaths']==r['people']
    assert r['births']==r['carried']+r['new'] and r['carried']<=r['expecting']
    assert r['deaths']==r['hunger']+r['background']+r['other']
    assert r['deaths']==sum(r[f] for f in ('infant','juvenile','adult','elder'))
    if arm in 'HE':
        prior = controls[k,seed,arm]
        for f in 'start people hunger deliveredKcal fishKcal autumn yearEnd reserve withdrawn demand waste'.split():
            near(r[f],prior[f])
    row = dict(**tag,arm=arm,**r)
    h = lookup.get((k,seed,'H'),row)
    for f in 'people births deaths hunger deliveredKcal autumn reserve withdrawn demand'.split():
        row[f+'Error'] = abs(row[f]-h[f])/(r['start'] if f in ('deliveredKcal','autumn','reserve','withdrawn','demand') else 1)
    lookup[k,seed,arm] = row
    table.append(row)


def validate_site(k,seed,i):
    prefix=f'{k}{i}'
    tag=dict(terrain=k,region=controls[k,seed,'H']['region'],seed=seed)
    if args.progress and not (raw/(prefix+'.2.ok')).exists():
        return
    w = read(raw/(prefix+'.2'))
    start = sum(not p['died'] for p in w['people'])
    assert w['time']==17528 and w['origin']==seed and start==int(hourly[k,seed,2]['people'])
    for y in (1,2):
        name=f'{prefix}.{y}'
        assert (raw/(name+'.ok')).exists() and (raw/(name+'.log')).read_text().splitlines()[-1]=='balance 0'
        h=read(raw/(name+'.days'))
        assert len(h)==366 and all(d['day']==j and d['seed']==seed for j,d in enumerate(h))
        for f in ('people','reserve','trout','grayling','hunger'):
            near(h[-1][f],hourly[k,seed,y][f])
        for j,f in enumerate(('plant','game','fish'),3):
            near(flow(h[0],h[-1],j,j+1),hourly[k,seed,y][f])
    pending={p['id'] for p in w['people'] if not p['died'] and p.get('due')}
    expecting=len(pending)
    ready=(raw/(prefix+'.3.ok')).exists()
    if ready:
        name=prefix+'.3'
        assert (raw/(name+'.log')).read_text().splitlines()[-1]=='balance 0'
        end=read(raw/name)
        assert end['time']==26288 and end['origin']==seed
        days=read(raw/(name+'.days'))
        assert len(days)==366 and all(d['day']==j and d['seed']==seed for j,d in enumerate(days))
        a,b=days[0],days[-1]
        assert a['people']==start and h[-1]['camps']==a['camps']
        deaths=[p for p in end['people'] if (p['died'] or 0)>w['time']]
        children=[p for p in end['people'] if p['born']>w['time']]
        born=len(children)
        carried=sum(p['parents'][0] in pending for p in children)
        bg=sum(p['reason']=='Background mortality' for p in deaths)
        hunger=sum(p['reason']=='Hunger' for p in deaths)
        assert hunger==b['hunger']
        for field,value in [('births',born),('deaths',len(deaths)),('personDays',total(days[:-1],'people'))]:
            near(value,hourly[k,seed,3][field])
        verify(tag,'H',dict(start=start,expecting=expecting,births=born,carried=carried,new=born-carried,deaths=len(deaths),
            outbreaks='',clashes='',restored='',pairedDays='',eligibleDays='',conceptions='',
            background=bg,hunger=hunger,other=len(deaths)-bg-hunger,people=b['people'],
            **age_bins([(p['died']-p['born'])/8760 for p in deaths]),
            personDays=total(days[:-1],'people'),deliveredKcal=flow(a,b,3,6),fishKcal=flow(a,b,5,6),
            autumn=stock(days[275]),yearEnd=stock(b),reserve=b['reserve'],withdrawn=b['draw']-a['draw'],
            demand=b['expense']-a['expense'],waste=flow(a,b,9,12),legacyRisk='',sharedRisk='',
            mealDeferred='',mealServed='',mealOutstanding='',shortKcal='',milkMissing='',**journeys(None)))
        for q,(j,l) in enumerate(zip((0,92,184,275),(92,184,275,365)),1):
            a,b=days[j],days[l]
            quarters.append(dict(**tag,arm='H',season=q,people=b['people'],personDays=total(days[j:l],'people'),
                deliveredKcal=flow(a,b,3,6),stock=stock(b),reserve=b['reserve'],withdrawn=b['draw']-a['draw'],
                hunger=b['hunger']-a['hunger'],waste=flow(a,b,9,12)))
    elif not args.progress:
        raise RuntimeError('Missing hourly third year '+prefix)
    calendar=None
    for arm in arms:
        path=runs/f'{prefix}.3.{arm}'
        if args.progress and not path.exists():
            continue
        assert path.with_suffix('.'+arm+'.err').stat().st_size==0
        run=read(path)
        assert (run['seed'],run['networkArm'],run['clockArm'])==(seed,'E',arm)
        x,y=run['annual']
        assert x['year']==2 and y['year']==3 and not y['founders'] and not y['outside']
        assert not y['arrivals'] and not y['departures']
        c,audit=run['clock'],run['clockAudit']
        if arm in 'UV':
            events=c['events']['calendar']
            assert len(events)==4 and all(e in range(4) for e in events)
            if arm=='V':
                assert calendar==events or (args.progress and calendar is None)
            calendar=events
        assert audit['start']==start and audit['expecting']==expecting
        near(c['opening']+c['deferred'],c['served']+c['departed']+c['outstanding'])
        near(run['check']['saved'],run['check']['converted'])
        near(y['sent'],y['delivered']+y['lost']+y['promised'])
        near(y['initial']+y['grown']-y['loss']-y['picked'],y['standing'])
        near(y['processing'],y['milk']/4)
        q=run['check']['quarterly']
        assert len(q)==4 and total(q,'personDays')==y['dietDays']==total(audit['camps'],'people')
        near(total(q,'eaten'),y['oral']-y['milk'])
        near(total(q,'withdrawn'),run['stats']['quickDraw']+run['stats']['slowDraw'])
        near(total(q,'landed')+total(q,'fish'), total(audit['camps'],'landed'))
        assert len(audit['deaths'])==y['deaths']-x['deaths']
        assert len(audit['births'])==y['births']-x['births']
        assert total(q,'hunger')==len(run['detail'])==y['hungerDeaths']
        carried=total(audit['births'],'prior')
        record=dict(start=start,expecting=expecting,births=len(audit['births']),
            carried=carried,new=len(audit['births'])-carried,deaths=len(audit['deaths']),
            outbreaks=c.get('outbreaks',''),clashes=c.get('clashes',''),restored=c.get('restored',0),
            pairedDays=y['pairedDays'],eligibleDays=y['eligibleDays'],conceptions=y['starts'],
            background=c['background'],hunger=y['hungerDeaths'],other=c['other'],people=y['people'],
            **age_bins([r['age'] for r in audit['deaths']]),personDays=y['dietDays'],
            deliveredKcal=total(q,'landed')+total(q,'fish'),fishKcal=total(q,'fish'),autumn=q[2]['stock'],
            yearEnd=q[3]['stock'],reserve=q[3]['reserve'],withdrawn=total(q,'withdrawn'),
            demand=total(q,'demand'),waste=total(q,'waste'),legacyRisk=c['legacyRisk'],sharedRisk=c['sharedRisk'],
            mealDeferred=c['deferred'],mealServed=c['served'],mealOutstanding=c['outstanding'],
            shortKcal=total(audit['camps'],'short'),milkMissing=total(run['detail'],'milkMissing'),**journeys(run))
        if not args.progress:
            assert isinstance(record['outbreaks'],int) and isinstance(record['clashes'],int)
            if arm in 'ST':
                assert record['outbreaks']==record['clashes']==0
                control=lookup[k,seed,'E' if arm=='S' else 'G']
                if control['outbreaks']==control['clashes']==0:
                    assert all(record[f]==control[f] for f in record)
        verify(tag,arm,record)
        for j,r in enumerate(q,1):
            quarters.append(dict(**tag,arm=arm,season=j,people=r['people'],personDays=r['personDays'],
                deliveredKcal=r['landed']+r['fish'],stock=r['stock'],reserve=r['reserve'],
                withdrawn=r['withdrawn'],hunger=r['hunger'],waste=r['waste']))
        if ready:
            bounds.append(dict(**tag,arm=arm,**counterfactual(audit['camps'],days,w,end)))


for k in 'ivm':
    for i,seed in enumerate(s for terrain,s in sites if terrain==k):
        validate_site(k,seed,i)
print('Verified',len(table),'years,',len(quarters),'quarters,',len(bounds),'pantry comparisons')
if args.progress:
    raise SystemExit
assert (len(table),len(quarters),len(bounds))==(396,1584,360)

# Compare entire worlds, never treating days, camps or individuals as replicates.
rng = random.Random(20261228)
metrics = 'people births deaths hunger background other peopleError birthsError deathsError deliveredKcalError autumnError reserveError withdrawnError demandError'
for panel in ('i','v','iv','m','ivm'):
    cohort = [site for site in sites if site[0] in panel]
    # Original islands and mainland reuse seeds. Resample those seeds
    # jointly in the combined panel and preserve panel sizes.
    strata=defaultdict(list)
    for i,(k,s) in enumerate(cohort):
        if panel=='ivm' and k=='m':
            continue
        block=[i,cohort.index(('m',s))] if panel=='ivm' and k=='i' else [i]
        strata[k].append(block)
    draws = [[j for group in strata.values() for block in rng.choices(group,k=len(group))
              for j in block] for _ in range(10000)]
    for a,b in ('EM','EF','FB','MB','EB','BG','EG','EP','ES','ST','GT','EU','GV','UV','EV'):
        for f in metrics.split():
            differences = [lookup[k,s,b][f]-lookup[k,s,a][f] for k,s in cohort]
            ci = sorted(sum(differences[j] for j in sample)/len(cohort) for sample in draws)
            effects.append(dict(panel=panel,n=len(cohort),control=a,trial=b,metric=f,
                delta=mean(differences),low=ci[249],high=ci[9749],
                higher=sum(d>0 for d in differences),lower=sum(d<0 for d in differences)))

# Separate historical evidence. E here is the published long run with open
# mainland borders. Its year three cannot serve as a closed-clock comparison.
historical=defaultdict(dict)
for row in rows('network'):
    if row['arm']=='E':
        historical[row['terrain'],int(row['seed'])][int(row['year'])]=row
windows=[]
for key in sites:
    history=historical[key]
    assert set(history)==set(range(2,201))
    for a,b in ((2,50),(50,100),(100,150),(150,200)):
        start,end=history[a],history[b]
        counts='births deaths hungerDeaths arrivals departures dietDays shortDays campDays'
        change={f:int(end[f])-int(start[f]) for f in counts.split()}
        n=int(end['people'])-int(start['people'])
        natural=change['births']-change['deaths']
        moved=change['arrivals']-change['departures']
        assert n==natural+moved
        if key[0]!='m':
            assert change['arrivals']==change['departures']==0
        windows.append(dict(terrain=key[0],region=end['region'],seed=key[1],startYear=a,endYear=b,
              initial=int(start['people']),final=int(end['people']),initialOutside=int(start['outside']),
              finalOutside=int(end['outside']),change=n,natural=natural,netMigration=moved,
              **change,plant=float(end['plant'])-float(start['plant']),
              limited=float(end['limited'])-float(start['limited'])))
# Paired density diagnostic within fixed island geography. Rank the 19
# non-overlapping decades by starting census. Fractional weights at ties
# give each island exactly five low and five high decades.
land={(r['terrain'],int(r['seed'])):float(r['landKm2']) for r in rows('network-capacity')}
density=[]
for key in sites:
    if key[0]=='m':
        continue
    history=historical[key]
    sizes={a:int(history[a]['people']) for a in range(10,200,10)}
    for a,n in sizes.items():
        def weight(direction):
            ahead=sum((v-n)*direction>0 for v in sizes.values())
            equal=sum(v==n for v in sizes.values())
            return min(1,max(0,5-ahead)/equal)
        begin,end=history[a],history[a+10]
        delta={f:int(end[f])-int(begin[f]) for f in ('births','deaths','hungerDeaths','dietDays','shortDays','campDays')}
        assert int(end['people'])==n+delta['births']-delta['deaths']
        density.append(dict(terrain=key[0],region=begin['region'],seed=key[1],startYear=a,endYear=a+10,
            initial=n,final=int(end['people']),landKm2=land[key],per1000km2=1000*n/land[key],
            low=weight(-1),high=weight(1),**delta))
    for label in ('low','high'):
        near(total(density[-19:],label),5)
assert len(density)==456

assert len(effects)==1050 and len(windows)==144
for suffix,data in [('',table),('-seasons',quarters),('-pantries',bounds),('-effects',effects),('-windows',windows),('-density',density)]:
    with (out/('clock'+suffix+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(data[0]),lineterminator='\n')
        writer.writeheader()
        for row in data:
            writer.writerow({k:round(v,6) if isinstance(v,float) else v for k,v in row.items()})
html=Path(__file__).with_name('clock-view.html').read_text()
assert html.count('@@CLOCK@@')==1
payload=dict(table=table,quarters=quarters,windows=windows,bounds=bounds,density=density)
encoded=json.dumps(payload,allow_nan=False,separators=(',',':')).replace('<',r'\u003c')
(out/'clock.html').write_text(html.replace('@@CLOCK@@',encoded))
print('Published',len(effects),'paired contrasts and',len(windows),'population windows')
