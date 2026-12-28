"""Verify C/D calendars, conservation, and historical C before publishing aggregate output."""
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
raw=args.scratch/'rounds5000'
seeds=[98858007,40285134,58148132,35065626,75962003,33896258,86968009,17225567]
continental={'m0':6648,'m2':2089}
with (out/'settlement-calibrated.csv').open() as f:
    archive={(r['panel'],int(r['rep'])):r for r in csv.DictReader(f)}
summary,annual,local,windows=[],[],[],[]
openings,streams={},{}
charts={}
positive=[]
with (out/'rounds-holdout.csv').open() as f:
    checks=list(csv.DictReader(f))
assert len(checks)==20
for a,b in zip(checks[::2],checks[1::2]):
    assert a['mode']=='C' and b['mode']=='D'
    assert all(a[k]==b[k] for k in ('site','seed','days','requested','observedStock','movedSites','extraCamps'))
    assert int(a['days'])==365
    assert all(0<=float(x['fulfilled'])<=float(x['requested'])+1e-6 for x in (a,b))
assert {int(x['seed']) for x in checks}==set(seeds+list(continental.values()))
validation=[]
for mode in 'CD':
    for subset in ('all','fixed'):
        rows=[x for x in checks if x['mode']==mode and
              (subset=='all' or int(x['movedSites'])==int(x['extraCamps'])==0)]
        def total(k):return sum(float(x[k]) for x in rows)
        validation.append(dict(arm=mode,subset=subset,sites=len(rows),short=total('shortWeeks'),
            error=total('absoluteError')/total('observedStock'),bias=total('bias')/total('observedStock'),
            fulfilled=total('fulfilled')/total('requested')))
        if not args.check_available:print(validation[-1])
metrics=('people occupied pairs children births deaths hungerDeaths camps mergers seasonMoves seasonReturns '
         'earlyMergers extraMeetings extraUnions outside frontier intoCentre outOfCentre opens').split()
flows=('births deaths hungerDeaths days eligibleDays pairedDays unmatchedDays remoteDays kinBlockedDays '
       'seasonScouts seasonMoves seasonReturns seasonKm earlyMergers extraMeetings extraGuests extraUnions '
       'gatherings assemblyUnions arrivals colonies intoCentre outOfCentre outerBirths outerDeaths outerIn outerOut').split()
def endpoint(hist):
    empty=max(x['year'] for x in hist if x['people'])+1
    return empty if empty<=5000 else None

def verify(p,j,a):
    path=raw/f'{p}.{j}.{a}'
    if args.check_available and not path.exists():return
    data=json.loads(path.read_bytes())
    assert (data['panel'],data['rep'],data['rounds'],data['end'])==(p,j,a,5000)
    worlds=data['results']
    m=p in continental
    assert [w['seed'] for w in worlds]==([continental[p]] if m else seeds)
    tag=dict(panel=p,rep=j,arm=a)
    initial=168 if m else int(p[1:])
    for i,w in enumerate(worlds):
        assert w['initial']==openings.setdefault((p,i),w['initial'])
        assert w['weather']==streams.setdefault((p,i,j),w['weather'])
        assert w['index']==i and 0<=w['peak']<1e-4 and 0<=w['spatialError']<1e-6
        hist=w['annual']
        assert len(hist)==5001 and hist[0]['people']==initial
        for y,r in enumerate(hist):
            assert y==r['year'] and all(math.isfinite(x) and x>=0 for x in r.values())
            if y:
                assert all(r[k]>=hist[y-1][k] for k in flows if k in r)
            assert r['people']==initial+r['births']-r['deaths']+r['arrivals']-r['departures']
            assert r['hungerDeaths']+r['loadDeaths']<=r['deaths']
            assert r['seasonReturns']<=r['seasonMoves']<=r['seasonScouts']
            assert r['earlyMergers']<=r['mergers'] and r['extraUnions']<=r['assemblyUnions']
            assert r['extraGuests']>=r['extraMeetings'] and r['extraMeetings']<=r['gatherings']
            assert r['pairedDays']+r['kinBlockedDays']+r['unmatchedDays']+r['remoteDays']<=r['eligibleDays']
            assert r['pairs']<=min(r['women'],r['men'])
            if a=='C':assert not r['seasonMoves']+r['extraMeetings']+r['earlyMergers']
            if m:
                assert r['outside']==96+r['outsideBirths']-r['outsideDeaths']+r['outOfCentre']-r['intoCentre']
                assert r['frontier']==r['outerBirths']-r['outerDeaths']+r['outerIn']-r['outerOut']
                assert r['frontier']<=r['outside']<=r['people']
        local.append(dict(**tag,seed=w['seed'],finalEmpty=endpoint(hist),peakPeople=max(r['people'] for r in hist),
            occupiedYears=sum(r['people']>0 for r in hist[1:]),**hist[-1]))
    run=[]
    for y in range(5001):
        block=[w['annual'][y] for w in worlds]
        r=dict(**tag,year=y,occupied=sum(x['people']>0 for x in block),
            **{k:sum(x[k] for x in block) for k in block[0] if k not in ('year','generation')})
        r['generation']=max(x['generation'] for x in block)
        assert r['arrivals']==r['departures'] and abs(r['sent']-r['received'])<1e-6
        assert r['people']==len(worlds)*initial+r['births']-r['deaths']
        assert not y or run[-1]['people'] or not r['people']
        run.append(r)
        annual.append(dict(**tag,year=y,**{k:r.get(k) for k in metrics}))
    empty=endpoint(run)
    stop=empty or 5000
    last=run[-1]
    result=dict(initial=run[0]['people'],finalEmpty=empty,peakPeople=max(r['people'] for r in run),
        lastBirth=next(r['year'] for r in run if r['births']==last['births']) if last['births'] else None,
        lastPair=max((r['year'] for r in run if r['pairs']),default=None),
        occupiedYears=sum(r['occupied'] for r in run[1:]),hungerPer1000=365000*last['hungerDeaths']/last['days'],
        peakFrontier=max(r.get('frontier',0) for r in run) if m else None,
        firstFrontier=next((r['year'] for r in run if r.get('outerIn')),None),
        **{f'y{y}':run[y]['people'] for y in (10,50,100,200,500,1000,5000)},**last)
    if a=='C' and not m:
        ref=archive[p,j]
        for k in ref.keys() & result.keys()-{'arm'}:
            if k in tag:continue
            val=result[k]
            assert math.isclose(float(ref[k]),val,abs_tol=1e-6),(path,k,ref[k],val)
    if m:
        reference=next(x for x in checks if x['site']==p and x['mode']==a)
        assert math.isclose(last['netPlant'],float(reference['netCellFit']))
        file=args.scratch/'positive'/path.name
        if file.exists():
            trial=json.loads(file.read_bytes())
            assert (trial['panel'],trial['rep'],trial['rounds'],trial['end'])==(p,j,a,200)
            alt=trial['results'][0]
            assert alt['weather']==streams.setdefault((p,'positive',j),alt['weather'])
            assert alt['initial']==worlds[0]['initial'] and alt['peak']<1e-4 and alt['spatialError']<1e-6
            assert len(alt['annual'])==201
            assert math.isclose(alt['annual'][0]['netPlant'],float(reference['positiveCellFit']))
            for t,x in enumerate(alt['annual']):
                assert x['year']==t and x['people']==168+x['births']-x['deaths']
                assert x['outside']==96+x['outsideBirths']-x['outsideDeaths']+x['outOfCentre']-x['intoCentre']
                assert x['frontier']==x['outerBirths']-x['outerDeaths']+x['outerIn']-x['outerOut']
                assert x['netPlant']>=run[t]['netPlant']
            for mode,z in [('net',run),('positive',alt['annual'])]:
                for y in (10,50,100,200):
                    r=z[y]
                    positive.append(dict(**tag,mode=mode,year=y,
                        **{k:r[k] for k in ('netPlant','people','outside','frontier','outerBirths','outerDeaths',
                           'outerIn','outerOut','intoCentre','outOfCentre','hungerDeaths','outsideHunger','days')}))
    summary.append(result)
    for n in (25,50,100):
        start=max(0,stop-n)
        windows.append(dict(**tag,window=n,start=start,end=stop,censored=int(not empty),
            initial=run[start]['people'],final=run[stop]['people'],
            **{k:run[stop][k]-run[start][k] if k in last else None for k in flows}))
    charts[path.name]=[[r.get(k) for k in metrics] for r in run[:stop+1]]
    print(path.name,*(result[k] for k in ('finalEmpty','people','seasonMoves','seasonReturns','earlyMergers','extraMeetings','extraUnions','peakFrontier')),flush=True)

for p in ('R72','S150','L72','m0','m2'):
    for j in (1,2):
        for a in 'CD':verify(p,j,a)
if not args.check_available:
    assert len(positive)==64
    assert len(annual)==100020 and len(summary)==20 and len(local)==104 and len(windows)==60
    for suffix,data in [('-renewal',positive),('',annual),('-summary',summary),('-sites',local),('-windows',windows)]:
        keys=list(dict.fromkeys(k for row in data for k in row))
        with (out/('rounds'+suffix+'.csv')).open('w',newline='') as f:
            writer=csv.DictWriter(f,fieldnames=keys,lineterminator='\n')
            writer.writeheader()
            writer.writerows(data)
    html=Path(__file__).with_name('rounds-view.html').read_text()
    payload=dict(metrics=metrics,series=charts,summary=summary,windows=windows,positive=positive,validation=validation)
    (out/'rounds.html').write_text(html.replace('__ROUNDS__',json.dumps(payload,separators=(',',':'),allow_nan=False)))
