"""Publish paired annual trajectories and a separate closed-boundary validation."""
import argparse
import csv
import json
import math
from pathlib import Path
import random
from statistics import mean

parser=argparse.ArgumentParser()
parser.add_argument('scratch',type=Path)
parser.add_argument('--progress',action='store_true')
args=parser.parse_args()
root=args.scratch
out=Path(__file__).resolve().parents[1]/'docs/river-food'
assert __debug__ and (root/'hourly/mode').read_text().strip()=='1'
years=(10,50,200)
reps=(1,2)

def prior(file):
    with (out/file).open() as f:
        yield from csv.DictReader(f)

def read(file):
    return json.loads(file.read_bytes())

def close(a,b):
    assert math.isclose(a,b,abs_tol=.001,rel_tol=1e-10),(a,b)

sites=[(r['terrain'],int(r['seed']),r['region']) for r in prior('clock.csv') if r['arm']=='H']
old={(r['terrain'],int(r['seed']),int(r['year'])):r for r in prior('field-hourly.csv')}
assert len(sites)==len(set(sites))==36
annual,checks,ends,effects=[],[],[],[]
lookup={}
curves=[]
losses=[]
moves=[]
series='year people totalPopulation outside births deaths hungerDeaths outsideHunger externalBirths externalDeaths arrivals departures children pairs camps trout grayling wolves capacity measured pressureDays assessedDays requests heard refused missed accepted sent lost promised returns delivered work km wait parallel advanced peakTeams pressureMoves mergerCount expeditions opens outerPeople frontierKm everKm firstExpansion spacingCount spacingMonths eligibleDays pairedDays unmatchedDays kinBlockedDays remoteDays infantHunger toddlerHunger childHunger adultHunger dietDays shortDays campDays restored'.split()
metrics='people totalPopulation outside children pairs inhabited paired hungerDeaths hungerRate natural netMigration shortPct pressurePct requests delivered outerPeople frontierKm everKm opens'.split()

def hourly(k,seed,key):
    hourly=root/'hourly'
    for y in (1,2):
        file=f'{key}.{y}'
        assert (hourly/(file+'.log')).read_text().splitlines()[-1]=='balance 0'
        h=read(hourly/(file+'.days'))
        assert len(h)==366 and all(d['day']==j and d['seed']==seed for j,d in enumerate(h))
        baseline=old[k,seed,y]
        for field in ('people','reserve','hunger','trout','grayling'):
            close(h[-1][field],float(baseline[field]))
        for i,food in enumerate(('plant','game','fish'),3):
            close(sum(c[i] for c in h[-1]['camps'])-sum(c[i] for c in h[0]['camps']),float(baseline[food]))
    file=root/'validation'/key
    if args.progress and not file.with_suffix('.ok').exists():
        return
    assert file.with_suffix('.log').read_text().splitlines()[-1]=='balance 0'
    end=read(file)
    days=read(file.with_suffix('.days'))
    assert end['time']==26288 and end['origin']==seed and end['familyCalendar']
    assert len(days)==366 and days[0]['camps']==h[-1]['camps']
    losses=[p for p in end['people'] if (p['died'] or 0)>17528]
    born=sum(p['born']>17528 for p in end['people'])
    assert days[0]['people']+born-len(losses)==days[-1]['people']
    assert sum(p['reason']=='Hunger' for p in losses)==days[-1]['hunger']
    return dict(people=days[-1]['people'],births=born,deaths=len(losses),
                hunger=sum(p['reason']=='Hunger' for p in losses))

def endpoint(tag,x,y):
    def delta(f):
        return y[f]-x[f]
    return dict(**tag,year=y['year'],initial=x['people'],people=y['people'],
        totalPopulation=y['totalPopulation'],outside=y['outside'],children=y['children'],
        pairs=y['pairs'],inhabited=int(y['people']>0),paired=int(y['pairs']>0),
        births=delta('births'),deaths=delta('deaths'),natural=delta('births')-delta('deaths'),
        arrivals=delta('arrivals'),departures=delta('departures'),
        netMigration=delta('arrivals')-delta('departures'),hungerDeaths=delta('hungerDeaths'),
        outsideHunger=delta('outsideHunger'),externalBirths=delta('externalBirths'),
        externalDeaths=delta('externalDeaths'),dietDays=delta('dietDays'),
        hungerRate=365000*delta('hungerDeaths')/delta('dietDays'),
        shortPct=100*delta('shortDays')/delta('campDays'),
        pressurePct=100*delta('pressureDays')/delta('assessedDays'),
        spacingCount=y['spacingCount'],spacingMonths=y['spacingMonths'],
        **{f:y[f] for f in 'requests heard refused missed accepted sent lost promised returns delivered work km wait parallel advanced peakTeams pressureMoves mergerCount expeditions opens outerPeople frontierKm everKm capacity measured camps trout grayling wolves'.split()})

def run(k,seed,region,index):
    key=f'{k}{index}'
    if args.progress and not (root/'hourly'/(key+'.2.ok')).exists():
        return
    h=hourly(k,seed,key)
    start=int(old[k,seed,2]['people'])
    calendars={}
    for rep in reps:
        for arm in 'ABC':
            tag=dict(terrain=k,region=region,seed=seed,rep=rep,arm=arm)
            control='B' if arm=='C' else arm
            file=f'{key}.{rep}.{control}'
            short=None
            for folder,last in [('paired',3),('range',200)]:
                source=({'paired':'residence','range':'extended'}[folder] if arm=='C' else folder)
                path=root/source/file
                if args.progress and not path.exists():
                    continue
                sim=read(path)
                assert sim['rangeArm']==control and sim['networkArm']=='E' and sim['seed']==seed
                assert ('redirects' in sim)==(arm=='C')
                noise=sim['range']
                assert noise['rep']==rep
                assert len(noise['events'])==len(noise['weather'])==4*(last-2)
                if (folder,rep) in calendars:
                    assert noise==calendars[folder,rep]
                calendars[folder,rep]=noise
                if (folder,3-rep) in calendars:
                    assert noise['weather']!=calendars[folder,3-rep]['weather']
                history=sim['annual']
                assert [z['year'] for z in history]==list(range(2,last+1))
                x=history[0]
                assert x['people']==start and x['outside']==(96 if k=='m' and last==200 else 0)
                if last==3:
                    y=history[-1]
                    assert y['outside']==0 and y['arrivals']==x['arrivals'] and y['departures']==x['departures']
                    y['redirects']=sim.get('redirects',0)
                    assert len(sim['detail'])==len(sim['lossTrace'])==y['hungerDeaths']-x['hungerDeaths']
                    for event,food in zip(sim['lossTrace'],sim['detail']):
                        assert food['day']==event['day'] and food['spare']==event['spare']
                        losses.append(dict(**tag,people=event['people'],debt=event['debt'],**food))
                    for move in sim['moves']:
                        assert move['added']>0 and move['to']!=move['from']
                        moves.append(dict(**tag,**move))
                    if h:
                        check=dict(**tag,initial=start,people=y['people'],births=y['births']-x['births'],
                                   deaths=y['deaths']-x['deaths'],hunger=y['hungerDeaths']-x['hungerDeaths'])
                        for name,v in h.items():
                            check['hourly'+name.title()]=v
                            check[name+'Error']=abs(v-check[name])
                        original=old[k,seed,3]
                        for name in ('people','births','deaths','hunger'):
                            check['original'+name.title()]=int(original[name])
                            check[name+'LegacyError']=abs(int(original[name])-check[name])
                        check['redirects']=y['redirects']
                        check['moves']=len(sim['moves'])
                        check['peakAfterUnion']=max((m['after'] for m in sim['moves']),default=None)
                        checks.append(check)
                    short=history
                    continue
                if args.progress and short is None:
                    continue
                assert noise['weather'][:4]==calendars['paired',rep]['weather']
                assert noise['events'][:4]==calendars['paired',rep]['events']
                if k!='m':
                    for u,v in zip(history[:2],short):
                        assert {**u,'redirects':u.get('redirects',0)}=={**v,'redirects':v.get('redirects',0)}
                curves.append(dict(**tag,
                    people=[v['people'] for v in history[1:]],
                    outside=[v['outside'] for v in history[1:]],
                    support=[round(v['capacity'],3) if v['measured']==v['camps'] else None
                             for v in history[1:]]))
                for y in history:
                    assert y['people']==72+y['births']-y['deaths']+y['arrivals']-y['departures']
                    assert y['totalPopulation']==y['people']+y['outside']
                    assert y['measured']<=y['camps']
                    assert y['returns']<=y['accepted']<=y['heard']<=y['requests']
                    assert y['heard']==y['accepted']+y['refused']
                    assert y['externalDeaths']>=y['outsideHunger']>=0
                    assert y['outside']==x['outside']+y['externalBirths']-y['externalDeaths']+y['departures']-y['arrivals']
                    assert y['hungerDeaths']==sum(y[s+'Hunger'] for s in ('infant','toddler','child','adult'))
                    assert 0<=y['pressureDays']<=y['assessedDays']<=y['dietDays']
                    assert 0<=y['peakTeams']<=(1 if arm=='A' else 2)
                    assert 0<=y['frontierKm']<=y['everKm']
                    assert y['capacity']>=0 and y['people']>=0 and y['outside']>=0
                    if k!='m':
                        assert y['outside']==y['arrivals']==y['departures']==y['everKm']==0
                    if arm=='A':
                        assert y['everKm']<=24 and y['restored']==y['advanced']==y['parallel']==0
                    close(y['sent'],y['delivered']+y['lost']+y['promised'])
                    close(y['initial']+y['grown']-y['loss']-y['picked'],y['standing'])
                    close(y['processing'],y['milk']/4)
                    annual.append(dict(**tag,redirects=y.get('redirects',0),**{f:y[f] for f in series}))
                    if y['year'] in years:
                        row=endpoint(tag,x,y)
                        assert start+row['natural']+row['netMigration']==row['people']
                        # Use the last 50 years at the long horizon to
                        # separate early growth from later demography.
                        base=history[max(2,y['year']-50)-2]
                        row['since']=base['year']+1
                        for metric in ('births','deaths','arrivals','departures','hungerDeaths',
                                       'dietDays','eligibleDays','pairedDays','kinBlockedDays',
                                       'unmatchedDays','remoteDays'):
                            row['recent'+metric[0].upper()+metric[1:]]=y[metric]-base[metric]
                        assert y['people']-base['people']==(row['recentBirths']-row['recentDeaths']
                            +row['recentArrivals']-row['recentDepartures'])
                        row['redirects']=y.get('redirects',0)
                        ends.append(row)
                        lookup[k,seed,rep,arm,y['year']]=row

for k in 'ivm':
    for i,site in enumerate(s for s in sites if s[0]==k):
        run(*site,i)
print('Verified',len(annual),'annual rows,',len(ends),'endpoints,',len(checks),'closed checks')
if args.progress:
    raise SystemExit
assert len(annual)==216*199 and len(ends)==648 and len(checks)==216
rng=random.Random(20261228)
for panel in ('i','v','iv','m'):
    cohort=[(k,s) for k,s,_ in sites if k in panel]
    n=len(cohort)
    groups=[[i for i,(tag,_) in enumerate(cohort) if tag==k] for k in panel]
    draws=[[i for group in groups for i in rng.choices(group,k=len(group))] for _ in range(10000)]
    for y in years:
        for f in metrics:
            def data(a):
                return [mean(lookup[k,s,rep,a,y][f] for rep in reps) for k,s in cohort]
            for comparison in ('AB','BC','AC'):
                a,b=map(data,comparison)
                diff=[v-u for u,v in zip(a,b)]
                ci=sorted(sum(diff[j] for j in sample)/n for sample in draws)
                effects.append(dict(panel=panel,n=n,year=y,metric=f,comparison=comparison,
                    baseline=mean(a),variant=mean(b),delta=mean(diff),low=ci[249],high=ci[9749],
                    higher=sum(d>0 for d in diff),lower=sum(d<0 for d in diff)))
assert len(effects)==684
for suffix,data in [('',annual),('-endpoints',ends),('-effects',effects),('-check',checks),('-loss',losses),('-moves',moves)]:
    with (out/('reach'+suffix+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(data[0]),lineterminator='\n')
        writer.writeheader()
        for row in data:
            writer.writerow({k:round(v,6) if isinstance(v,float) else v for k,v in row.items()})
html=Path(__file__).with_name('reach-view.html').read_text()
assert html.count('@@REACH@@')==1
payload=dict(ends=ends,checks=checks,effects=effects,curves=curves)
encoded=json.dumps(payload,allow_nan=False,separators=(',',':')).replace('<',r'\u003c')
(out/'reach.html').write_text(html.replace('@@REACH@@',encoded))
print('Published',len(effects),'paired effects')
