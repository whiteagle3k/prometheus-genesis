"""Verify every A census against the archived run. Publish aggregates only."""
import argparse
import csv
import json
import math
from pathlib import Path

parser=argparse.ArgumentParser()
parser.add_argument('scratch',type=Path)
parser.add_argument('--check-available',action='store_true')
args=parser.parse_args()
assert __debug__
out=Path(__file__).resolve().parents[1]/'docs/river-food'
raw=args.scratch/'settlers'
seeds=[98858007,40285134,58148132,35065626,75962003,33896258,86968009,17225567]
with (out/'archipelago.csv').open() as f:
    ref={(x['panel'],int(x['rep']),int(x['year'])):x for x in csv.DictReader(f) if x['horizon']=='5000'}
assert len(ref)==30006
annual,summary,islands,windows=[],[],[],[]
openings,weather={},{}
series={}
stages=[]
short_calendars={}
metrics='people occupied active children women men pairs hungerDeaths births deaths arrivals colonies scouts splits crossPairs'.split()
flows=('births deaths hungerDeaths loadDeaths eligibleDays pairedDays unmatchedDays kinBlockedDays '
       'remoteDays days arrivals departures colonies').split()

def last_change(rows,key):
    return next((r['year'] for r in rows if r[key]==rows[-1][key]),None) if rows[-1][key] else None

def analyze(rows,identity,record=True):
    end=rows[-1]['year']
    last=max(x['year'] for x in rows if x['people'])
    t=min(end,last+1)
    first=next((x['year'] for x in rows if not x['people']),None)
    stop=last+1 if last<end else None
    state=dict(**identity,firstGap=first,finalEmpty=stop,lastBirth=last_change(rows,'births'),
               lastPair=max((r['year'] for r in rows if r['pairs']),default=None),
               lastMove=last_change(rows,'arrivals'),lastColony=last_change(rows,'colonies'))
    for span in ((25,50,100) if record else ()):
        start=max(0,t-span)
        a,b=rows[start],rows[t]
        windows.append(dict(**identity,window=span,start=start,end=t,censored=int(stop is None),
          initial=a['people'],final=b['people'],childrenAtStart=a['children'],womenAtStart=a['women'],
          menAtStart=a['men'],pairsAtStart=a['pairs'],eldersAtStart=a['elders'],
          **{k:b[k]-a[k] for k in flows}))
    return state

def verify(arm,panel,rep):
    name=f'{arm}.{panel}.{rep}.5000'
    extra=arm in ('return','C')
    path=(args.scratch/arm if extra else raw)/name
    if args.check_available and not path.exists():return
    data=json.loads(path.read_bytes())
    assert (data['arm'],data['panel'],data['rep'],data['end'])==(arm,panel,rep,5000)
    worlds=data['results']
    nav=data.get('navigation') if extra else None
    if arm=='B':
        audit=args.scratch/'audit'/name
        if audit.exists():
            replay=json.loads(audit.read_bytes())
            assert replay['results']==worlds
            nav=replay['navigation']
        elif not args.check_available:
            raise ValueError('Run the independent navigation audit first')
    assert [r['seed'] for r in worlds]==seeds
    n=int(panel[1:])
    identity=dict(panel=panel,rep=rep,arm=arm)
    held=observed=0
    for i,w in enumerate(worlds):
        assert w['initial']==openings.setdefault((n,i),w['initial'])
        assert w['weather']==weather.setdefault((rep,i),w['weather'])
        assert w['index']==i and 0<=w['peak']<1e-4
        if arm!='A':assert 0<=w['spatialError']<1e-6
        rows=w['annual']
        assert len(rows)==5001 and rows[0]['people']==n
        arrivals=[]
        for t,r in enumerate(rows):
            assert r['year']==t and all(math.isfinite(v) and v>=0 for v in r.values())
            assert r['people']==n+r['births']-r['deaths']+r['arrivals']-r['departures']
            assert r['hungerDeaths']+r['loadDeaths']<=r['deaths']
            assert r['pairs']<=min(r['women'],r['men'])
            assert r['eligibleDays']>=sum(r[k] for k in ('pairedDays','kinBlockedDays','unmatchedDays','remoteDays'))
            if not t:continue
            if r['colonies']>rows[t-1]['colonies']:
                assert arm!='A' and r['colonies']==rows[t-1]['colonies']+1
                arrivals.append(t)
            if not rows[t-1]['people'] and r['people']:assert arrivals and arrivals[-1]==t
        # First post-arrival census is t. A subsequent landing always
        # terminates the prior occupation, even across a subannual gap.
        follow=[t for t in arrivals if t+25<=5000]
        success=sum(all(r['people'] and r['colonies']==rows[t]['colonies'] for r in rows[t:t+26]) for t in follow)
        held+=success
        observed+=len(follow)
        if not extra:islands.append(dict(**analyze(rows,dict(**identity,seed=w['seed'])),**rows[-1],
            occupiedYears=sum(r['people']>0 for r in rows[1:]),follow25=len(follow),held25=success))
    run=[]
    for t in range(5001):
        group=[w['annual'][t] for w in worlds]
        x=dict(**identity,year=t,occupied=sum(r['people']>0 for r in group),
            active=sum(r['children']>0 and r['pairs']>0 for r in group),
            generation=max(r['generation'] for r in group),
            opportunities=sum(r['invitations'] for r in group)//2,
            **{k:sum(r[k] for r in group) for k in group[0] if k not in ('year','generation','invitations')})
        prior=ref[panel,rep,t]
        for k in prior:
            if k=='horizon' or arm!='A' and k!='opportunities':continue
            assert str(x[k])==prior[k],(name,t,k,x[k],prior[k])
        assert x['arrivals']==x['departures'] and x['visits']==x['hosted']
        assert x['travel']==2*(x['arrivals']+x['visits'])
        assert abs(x['sent']-x['received'])<1e-6 and abs(x['sent']-x['gifts']-x['settlers'])<1e-6
        assert t==0 or run[-1]['people'] or not x['people']
        run.append(x)
    if not extra and rep==1 and panel!='L72':
        stages.extend(dict(panel=panel,stage=arm,**{k:x[k] for k in stage_keys}) for x in run[:16])
    if not extra:annual.extend(run)
    y=run[-1]
    result=dict(analyze(run,dict(**identity,seed='network'),not extra),**y,initialPeople=run[0]['people'],
        firstYearHunger=run[1]['hungerDeaths'],follow25=observed,held25=held,
        occupiedYears=sum(x['occupied'] for x in run[1:]),activeYears=sum(x['active'] for x in run[1:]),
        hungerPer1000=365000*y['hungerDeaths']/y['days'],peak=max(w['peak'] for w in worlds))
    keys='mapped noCouple childCare alreadyCrossed unavailable passage reserve landed'.split()
    if nav:
        assert set(nav)==set(keys) and nav['landed']==y['colonies'] and nav['mapped']<=y['scouts']
    result.update(nav or dict.fromkeys(keys,0))
    if extra:
        assert nav is not None
        (calibrated if arm=='C' else sensitivity).append(result)
        print(name,result['finalEmpty'],result['colonies'],result['held25'],nav)
        return
    summary.append(result)
    # Nothing in the plotted series changes after global extinction.
    plotted=run[:(result['finalEmpty'] or 5000)+1]
    assert all(all(x[k]==plotted[-1][k] for k in metrics) for x in run[len(plotted):])
    series[name]=[[r[k] for k in metrics] for r in plotted]
    print(name,*(result[k] for k in 'finalEmpty people occupiedYears splits scouts colonies held25 aid exchanges'.split()))

stage_keys='year people births deaths hungerDeaths days splits mergers arrivals'.split()
def mechanisms(panel):
    for stage in ('pooled','patches','land','effort','division'):
        file=args.scratch/'mechanisms'/f'{stage}.{panel}.1.15'
        if args.check_available and not file.exists():continue
        d=json.loads(file.read_bytes())
        assert (d['arm'],d['panel'],d['rep'],d['end'])==(stage,panel,1,15)
        worlds=d['results']
        assert [r['seed'] for r in worlds]==seeds
        for i,w in enumerate(worlds):
            assert w['initial']==openings.setdefault((int(panel[1:]),i),w['initial'])
            assert w['weather']==short_calendars.setdefault(i,w['weather'])
            assert len(w['annual'])==16 and w['peak']<1e-4 and w['spatialError']<1e-6
        for t in range(16):
            rows=[w['annual'][t] for w in worlds]
            x=dict(panel=panel,stage=stage,year=t,**{k:sum(r[k] for r in rows) for k in stage_keys[1:]})
            assert x['people']==8*int(panel[1:])+x['births']-x['deaths']
            stages.append(x)
            if t==15:print(panel,stage,x['people'],x['hungerDeaths'],x['splits'])

for panel in ('R72','S150'):mechanisms(panel)
for panel in ('L72','R72','S150'):
    for rep in (1,2):
        for arm in 'AB':verify(arm,panel,rep)
sensitivity,calibrated=[],[]
for panel in ('L72','R72','S150'):
    for rep in (1,2):verify('C',panel,rep)
for rep in (1,2):verify('return','S150',rep)
if not args.check_available:
    assert len(sensitivity)==2 and len(calibrated)==6
    assert len(annual)==60012 and len(summary)==12 and len(islands)==96 and len(windows)==324
    assert len(stages)==224
    order=['A','pooled','patches','land','effort','division','B']
    stages.sort(key=lambda x:(x['panel'],order.index(x['stage']),x['year']))
    for suffix,data in [('-calibrated',calibrated),('-return',sensitivity),('-mechanisms',stages),('',annual),('-summary',summary),('-islands',islands),('-windows',windows)]:
        with (out/('settlement'+suffix+'.csv')).open('w',newline='') as f:
            writer=csv.DictWriter(f,fieldnames=data[0],lineterminator='\n')
            writer.writeheader()
            writer.writerows(data)
    html=Path(__file__).with_name('settlement-view.html').read_text()
    payload=dict(calibrated=calibrated,metrics=metrics,series=series,summary=summary,islands=islands,
                 windows=[w for w in windows if w['seed']=='network'])
    (out/'settlement.html').write_text(html.replace('__STUDY__',json.dumps(payload,separators=(',',':'),allow_nan=False)))
