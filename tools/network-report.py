"""Audit the camp network study. Only publish matched, aggregate results."""
import argparse
import csv
import json
import math
from pathlib import Path
import random
from statistics import mean

parser = argparse.ArgumentParser()
parser.add_argument('scratch', type=Path)
parser.add_argument('--progress', action='store_true')
args = parser.parse_args()
raw, runs = (args.scratch / key for key in ('hourly', 'network'))
out = Path(__file__).resolve().parents[1] / 'docs/river-food'
assert __debug__ and (raw / 'mode').read_text().strip() == '1'


def prior(name):
    with (out / ('field'+name+'.csv')).open() as f:
        return list(csv.DictReader(f))


def read(path):
    return json.loads(path.read_bytes())


def close(a, b):
    assert math.isclose(a, float(b), abs_tol=.00001, rel_tol=1e-10), (a, b)


def total(rows, key):
    return sum(float(row[key]) for row in rows)


reference = {(r['terrain'], int(r['seed']), int(r['year'])): r for r in prior('') if r['arm']=='B'}
hourly = {(r['terrain'], int(r['seed']), int(r['year'])): r for r in prior('-hourly')}
quarters = prior('-check')
sites = [(k, seed) for k, seed, y in reference if y==2]
assert len(sites)==len(set(sites))==36
annual, checks, capacity, effects = [], [], [], []
summary, short, diagnoses = {}, {}, []
fields = list(next(iter(reference.values())))[4:]
extra = ('deer boar wolves meetings teaching formed spring merges early infantHunger toddlerHunger '
         'childHunger adultHunger shortDays campDays eligibleDays pairedDays remoteDays standing grown loss').split()
relief = 'requests heard refused missed accepted sent delivered lost promised returns km work wait preventive'.split()


def opening(k, seed, prefix):
    for y in (1, 2):
        name = f'{prefix}.{y}'
        if args.progress and not (raw/(name+'.ok')).exists():
            return False
        assert (raw/(name+'.ok')).exists()
        assert (raw/(name+'.log')).read_text().splitlines()[-1]=='balance 0'
        w = read(raw/name)
        assert w['origin']==seed and w['time']==8+y*8760
        days = read(raw/(name+'.days'))
        assert len(days)==366 and all(d['day']==j and d['seed']==seed for j,d in enumerate(days))
        a, b = days[0], days[-1]
        previous = hourly[k,seed,y]
        for field in ('people','reserve','hunger','trout','grayling'):
            close(b[field],previous[field])
        for i, food in enumerate(('plant','game','fish'),3):
            close(sum(c[i] for c in b['camps'])-sum(c[i] for c in a['camps']),previous[food])
        close(total(days[:-1],'people'),previous['personDays'])
        assert b['hunger']==0
    # Optional hourly replays must reproduce the published holdout.
    if (raw/(prefix+'.3.ok')).exists():
        assert (raw/(prefix+'.3.log')).read_text().splitlines()[-1]=='balance 0'
        days=read(raw/(prefix+'.3.days'))
        assert len(days)==366 and read(raw/(prefix+'.3'))['time']==8+8760*3
        samples=[r for r in quarters if r['terrain']==k and int(r['seed'])==seed and r['arm']=='H']
        assert len(samples)==4
        for start,row in zip((0,92,184,275),samples):
            a,b=days[start],days[int(row['day'])]
            assert b['seed']==seed
            for key in ('people','reserve'):
                close(b[key],row[key])
            close(b['hunger']-a['hunger'],row['hunger'])
            close(b['draw']-a['draw'],row['withdrawn'])
            close(sum(c[1]+c[2] for c in b['camps']),row['stock'])
            for lo,hi,key in ((3,5,'landed'),(5,6,'fish'),(6,9,'eaten'),(9,12,'waste')):
                close(sum(sum(c[lo:hi]) for c in b['camps'])-sum(sum(c[lo:hi]) for c in a['camps']),row[key])
    return True


def closed(tag, arm, q, run=None):
    k, seed = tag['terrain'],tag['seed']
    assert len(q)==4
    start = int(hourly[k,seed,2]['people'])
    delivered = total(q,'landed')+total(q,'fish')
    losses = int(total(q,'hunger'))
    row = dict(**tag,arm=arm,start=start,people=int(q[-1]['people']),hunger=losses,
               deliveredKcal=delivered,fishKcal=total(q,'fish'),autumn=float(q[2]['stock']),
               yearEnd=float(q[-1]['stock']),reserve=float(q[-1]['reserve']),
               withdrawn=total(q,'withdrawn'),demand=total(q,'demand'),waste=total(q,'waste'))
    if run:
        r = run['annual'][-1]
        assert losses==len(run['lossTrace'])==r['hungerDeaths']
        assert r['people']==row['people'] and r['founders']==0
        close(run['check']['converted'],run['check']['saved'])
        close(total(q,'eaten'),r['oral']-r['milk'])
        row.update(spare=sum(x['spare'] for x in run['lossTrace']),
                   requests=r.get('requests',0),returns=r.get('returns',0),
                   reliefKcal=r.get('delivered',0)*2400)
        h = short[k,seed,'H']
        for field in ('deliveredKcal','autumn','reserve','withdrawn','demand'):
            row[field+'Error'] = abs(row[field]-h[field])/start
    else:
        assert [int(r['day']) for r in q]==[92,184,275,365]
        assert row['people']==int(hourly[k,seed,3]['people'])
        row.update(spare='',requests='',returns='',reliefKcal='')
        for field in ('deliveredKcal','autumn','reserve','withdrawn','demand'):
            row[field+'Error']=0
    short[k,seed,arm]=row
    checks.append(row)


def audit(tag, arm, run, end):
    k,seed = tag['terrain'],tag['seed']
    assert (run['seed'],run['networkArm'],run['fieldArm'],run['cadence'])==(seed,arm,'B','B')
    assert run['kind']==('m' if k=='m' else 'i')
    rows, stats = run['annual'],run['stats']
    assert len(rows)==end-1
    assert rows[0]['people']==int(hourly[k,seed,2]['people'])
    assert rows[0]['founders']==(96 if k=='m' and end==200 else 0)
    last = rows[-1]
    close(stats['milkKcal'],.8*stats['lactationKcal'])
    close(stats['milkKcal'],last['milk'])
    close(stats['deferred'],stats['arrived']+stats['pending']+stats['abandonedLoads'])
    assert last['dietDays']==run['budget']['personDays']==total(run['periods'],'personDays')
    for key in ('game','plant','fish'):
        close(last[key]*2400,run['budget'][key])
    for y,r in enumerate(rows,2):
        assert r['year']==y and all(math.isfinite(x) and x>=-1e-6 for x in r.values())
        assert r['people']==72+r['births']-r['deaths']+r['arrivals']-r['departures']
        assert r['outside']==r['founders']+r['externalBirths']-r['externalDeaths']+r['departures']-r['arrivals']
        assert r['hungerDeaths']==sum(r[f+'Hunger'] for f in ('infant','toddler','child','adult'))
        close(r['initial']+r['grown']-r['loss']-r['picked'],r['standing'])
        close(r['plant'],r['picked'])
        close(4*(r['proteinG']+r['carbG'])+9*r['fatG'],r['oral'])
        if arm in 'BE':
            assert r['requests']>=r['heard']==r['accepted']+r['refused']
            assert r['accepted']>=r['returns']>=r['preventive']
            close(r['sent'],r['delivered']+r['lost']+r['promised'])
        if end!=200:
            continue
        row=dict(**tag,arm=arm)
        r['network']=r['people']+r['outside']
        row.update({f:r[f] for f in fields+extra})
        row.update({f:r.get(f,0) for f in relief})
        if arm=='A':
            for field in fields:
                close(row[field],reference[k,seed,y][field])
        annual.append(row)
    if end==3:
        closed(tag,arm,run['check']['quarterly'],run)
    else:
        assert [p['year'] for p in run['periods']]==[50,100,150,200]
        summary[k,seed,arm]=dict(row,hungerRate=365000*row['hungerDeaths']/row['dietDays'],
            occupied=int(row['people']>0),paired=int(row['pairs']>0),
            lastBirth=max((b['year'] for a,b in zip(rows,rows[1:]) if b['births']>a['births']),default=0),
            lastPair=max((r['year'] for r in rows if r['pairs']),default=0),
            firstEmpty=next((r['year'] for r in rows if r['people']==0),0))


for k in 'ivm':
    seeds = [s for land,s in sites if land==k]
    assert len(seeds)==12
    for i,seed in enumerate(seeds):
        prefix = f'{k}{i}'
        if not opening(k,seed,prefix):
            continue
        tag=dict(terrain=k,region=reference[k,seed,2]['region'],seed=seed)
        closed(tag,'H',[r for r in quarters if r['arm']=='H' and r['terrain']==k and int(r['seed'])==seed])
        exposure = None
        for arm in 'ACDBE':
            check = None
            for end in (3,200):
                name = f'{prefix}.{end}.{arm}'
                if args.progress and not (runs/name).exists():
                    continue
                assert (runs/(name+'.err')).stat().st_size==0
                run = read(runs/name)
                if arm!='A':
                    exposure = exposure or run['exposure']
                    assert exposure==run['exposure']
                if end==3:
                    check = run['annual']
                elif k!='m' and check:
                    assert check==run['annual'][:2]
                audit(tag,arm,run,end)
                if arm=='E':
                    assert all(0<=x['days']<=730 and x['after']>=0 for x in run['settlement'])
                    assert all(x['before']==x['after'] for x in run['settlement'] if x['days']==730)
        for arm in 'BE':
            name=f'{prefix}.3.{arm}'
            path=args.scratch/'network-audit'/name
            if args.progress and (not path.exists() or not (runs/f'{prefix}.3.E').exists()):
                continue
            replay=read(path)
            detail=replay.pop('detail')
            assert replay==read(runs/name) and len(detail)==len(replay['lossTrace'])
            sitesAtHandoff=read(runs/f'{prefix}.3.E')['settlement']
            category=['new' if r['camp']>=len(sitesAtHandoff) else
                      'partial' if sitesAtHandoff[r['camp']]['days']<730 else 'full' for r in detail]
            assert all(1<=r['days']<=7 and r['personDays']>0 for r in detail)
            count={k:sum(r[k] for r in detail) for k in ('short','spare','milkOnly','milkMissing')}
            row=dict(**tag,arm=arm,deaths=len(detail),**count,full=category.count('full'),
                     partial=category.count('partial'),new=category.count('new'),
                     postponed=replay.get('postponed',0),personDays=total(detail,'personDays'),
                     deliveredKcal=total(detail,'landed'),needKcal=total(detail,'need'),
                     unmetKcal=total(detail,'unmet'))
            diagnoses.append(row)
        if exposure:
            e=exposure
            row=dict(**tag,landKm2=e['area'],woodlandKm2=e['woodland'],riverHa=e['hectares'],
                     deerK=e['game'][0],boarK=e['game'][1],patches=sum(e['plots']),
                     replacementKcalKm2=sum(e['productivity']))
            for q,effort in enumerate(e['effort'],1):
                assert 0<effort['net']<=effort['gross'] and effort['upper']>=effort['rate']>0
                row.update({f'{f}Q{q}':v for f,v in effort.items()})
            capacity.append(row)

print('Validated',len(annual),'annual rows,',len(checks),'clock checks,',len(capacity),'catchments')
if args.progress:
    raise SystemExit
assert (len(annual),len(checks),len(capacity))==(35820,216,36)
assert len(diagnoses)==72
rng=random.Random(20261228)
metrics='people occupied paired pairs children births hungerDeaths hungerRate network trout grayling wolves'
errors='people hunger deliveredKcalError autumnError reserveError withdrawnError demandError'
for panel in ['i','v','iv','m']:
    worlds=[site for site in sites if site[0] in panel]
    draws=[rng.choices(range(len(worlds)),k=len(worlds)) for _ in range(10000)]
    for table,end,arms,keys in [(summary,200,['AC','CD','DB','CB','AB','BE','AE'],metrics),(short,3,['AC','CD','DB','AB','BE','AE'],errors)]:
        for a,b in arms:
            for f in keys.split():
                x = [table[site+(a,)][f] for site in worlds]
                y = [table[site+(b,)][f] for site in worlds]
                d = [v-u for u,v in zip(x,y)]
                ci=sorted(sum(d[j] for j in draw)/len(d) for draw in draws)
                effects.append(dict(panel=panel,n=len(d),year=end,control=a,trial=b,metric=f,
                                    before=mean(x),after=mean(y),delta=mean(d),low=ci[249],high=ci[9749],
                                    higher=sum(v>0 for v in d),lower=sum(v<0 for v in d)))

assert len(effects)==504 and len(summary)==180
for name,rows in [('',annual),('-check',checks),('-capacity',capacity),('-effects',effects),('-diagnosis',diagnoses)]:
    with (out/('network'+name+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        writer.writeheader()
        for row in rows:
            writer.writerow({k:round(v,6) if isinstance(v,float) else v for k,v in row.items()})
print(len(effects),'paired comparisons')

series='people children pairs hungerDeaths camps deer boar wolves trout grayling troutReach graylingReach'.split()
lookup='terrain seed arm year'.split()+series
payload=dict(series=series,annual=[[r[f] for f in lookup] for r in annual],
             summary=list(summary.values()),check=checks,effects=effects,diagnoses=diagnoses)
html=Path(__file__).with_name('network-view.html').read_text()
assert html.count('@@DATA@@')==1
encoded=json.dumps(payload,allow_nan=False,separators=(',',':')).replace('<',r'\u003c')
(out/'network.html').write_text(html.replace('@@DATA@@',encoded))
