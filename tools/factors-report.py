"""Audit matched landscape histories and publish only aggregate records."""
import argparse
import csv
import json
import math
from pathlib import Path

parser=argparse.ArgumentParser()
parser.add_argument('root',type=Path,help='Private directory with hourly/ and audited fields/hourly/')
parser.add_argument('--partial',action='store_true')
args=parser.parse_args()
assert __debug__
out=Path(__file__).resolve().parents[1]/'docs/river-food'
raw=args.root/'fields'
panels={'R72':[98858007,40285134,58148132,35065626,75962003,33896258,86968009,17225567],
        'm0':[6648],'m2':[2089]}
labels='DGLEPKXY'
def read(p):
    return json.loads(p.read_bytes())
def rows(p):
    with p.open() as f:return list(csv.DictReader(f))

def verifyHourly():
    audited=[]
    for name in ['h0','h1','h2','h3','h12','h13','h14','h15','m0','m2']:
        for y in range(1,4):
            path=Path('hourly')/f'{name}.{y}'
            if args.partial and not (raw/(str(path)+'.ok')).exists():continue
            if args.partial and not (args.root/(str(path)+'.ok')).exists():continue
            assert (args.root/path).read_bytes()==(raw/path).read_bytes(),path
            base=read(args.root/(str(path)+'.days'))
            sample=read(raw/(str(path)+'.days'))
            assert len(sample)==len(base)==366
            for i,(a,b) in enumerate(zip(base,sample)):
                for k in ('grown','shed'):
                    v=b.pop(k)
                    assert len(v)==15 and all(math.isfinite(x) and x>=0 for x in v)
                assert a==b,(name,y,i)
            audited.append(dict(site=name,year=y,seed=base[0]['seed'],matchedDays=365))
    return audited

audits=verifyHourly()
print('Matched hourly years',len(audits),flush=True)
archive={(r['panel'],int(r['rep']),int(r['year'])):r for r in rows(out/'rounds.csv')
         if r['panel'] in panels and r['arm']=='D' and int(r['year'])<=200}
assert len(archive)==1206
metrics=('people pairs children births deaths hungerDeaths days plants fieldGrown fieldLoss '
         'outerPlants outside frontier intoCentre outOfCentre outerBirths outerDeaths outerIn outerOut '
         'capped senesced outerCapped outerShed trips emptyTrips walkKm landed referrals '
         'referralUnions referralCost relativesMoved arrivals departures').split()
annual,summary=[],[]
founders,weather={},{}
for panel,seeds in panels.items():
    opening=72 if panel=='R72' else 168
    for rep in [1,2]:
        for arm in labels:
            path=raw/'factors200'/f'{panel}.{rep}.{arm}'
            if args.partial and not path.exists():continue
            data=read(path)
            assert [data[k] for k in ('panel','rep','factor','rounds','end')]==[panel,rep,arm,'D',200]
            worlds=data['results']
            assert [w['seed'] for w in worlds]==seeds
            for i,w in enumerate(worlds):
                assert w['initial']==founders.setdefault((panel,i),w['initial'])
                assert w['weather']==weather.setdefault((panel,i,rep),w['weather'])
                assert w['index']==i and 0<=w['peak']<1e-4 and 0<=w['spatialError']<1e-6
                assert len(w['annual'])==201
            for y in range(201):
                block=[w['annual'][y] for w in worlds]
                for r in block:
                    assert y==r['year'] and all(math.isfinite(x) and x>=0 for x in r.values())
                    assert r['people']==opening+r['births']-r['deaths']+r['arrivals']-r['departures']
                    if panel!='R72':
                        assert r['outside']==96+r['outsideBirths']-r['outsideDeaths']+r['outOfCentre']-r['intoCentre']
                        assert r['frontier']==r['outerBirths']-r['outerDeaths']+r['outerIn']-r['outerOut']
                        assert r['frontier']<=r['outside']<=r['people']
                row=dict(panel=panel,rep=rep,arm=arm,year=y,
                         **{k:sum(r.get(k,0) for r in block) for k in metrics})
                assert row['arrivals']==row['departures']
                assert row['people']==len(worlds)*opening+row['births']-row['deaths']
                assert row['hungerDeaths']<=row['deaths']
                assert row['landed']<=11.28*row['trips']+1e-6
                assert row['emptyTrips']<=row['trips']
                if arm not in 'EPXY':assert not row['trips']
                if arm not in 'KXY':assert not row['referrals']
                if arm not in 'LXY':assert not row['senesced']+row['outerShed']
                if arm not in 'GXY':assert not row['capped']+row['outerCapped']
                if arm=='D':
                    for k,v in archive[panel,rep,y].items():
                        if k in ('panel','rep','arm','year') or not v:continue
                        count=sum((r['people']>0 if k=='occupied' else r[k]) for r in block)
                        assert count==int(v),(path,y,k,v,count)
                annual.append(row)
            last=annual[-1]
            summary.append(dict(**last,y10=annual[-191]['people'],y50=annual[-151]['people'],
                                y100=annual[-101]['people'],per1000=365000*last['hungerDeaths']/last['days']))
            print(path.name,last['people'],last['trips'],last['referrals'],flush=True)
def followUp():
    controls={(r['panel'],int(r['rep'])):r for r in rows(out/'rounds-summary.csv') if r['arm']=='D'}
    records=[]
    for (panel,rep),base in controls.items():
        path=raw/'factors5000'/f'{panel}.{rep}.Y'
        if args.partial and not path.exists():continue
        data=read(path)
        assert [data[k] for k in ('panel','rep','factor','rounds','end')]==[panel,rep,'Y','D',5000]
        worlds=data['results']
        assert [w['seed'] for w in worlds]==panels.get(panel,panels['R72'])
        n=int(base['initial'])//len(worlds)
        for i,w in enumerate(worlds):
            assert w['initial']==founders.setdefault((panel,i),w['initial'])
            assert len(w['annual'])==5001 and w['peak']<1e-4 and w['spatialError']<1e-6
        if panel in panels:
            short=raw/'factors200'/path.name
            if short.exists() or not args.partial:
                reference=read(short)['results']
                for s,w in zip(reference,worlds):
                    assert s['annual']==w['annual'][:201],path
        counts=[]
        for y in range(5001):
            block=[w['annual'][y] for w in worlds]
            for x in block:
                assert x['year']==y and x['people']==n+x['births']-x['deaths']+x['arrivals']-x['departures']
                if panel.startswith('m'):
                    assert x['outside']==96+x['outsideBirths']-x['outsideDeaths']+x['outOfCentre']-x['intoCentre']
                    assert x['frontier']==x['outerBirths']-x['outerDeaths']+x['outerIn']-x['outerOut']
            total=sum(x['people'] for x in block)
            assert total==int(base['initial'])+sum(x['births']-x['deaths'] for x in block)
            assert not counts or counts[-1] or not total
            counts.append(total)
        records.append(dict(panel=panel,rep=rep,initial=counts[0],controlEmpty=base['finalEmpty'],
            combinedEmpty=counts.index(0) if 0 in counts else None,control200=base['y200'],combined200=counts[200],
            combined500=counts[500],combined1000=counts[1000],combined5000=counts[-1],
            **{k:sum(r[k] for r in block) for k in ('trips','landed','referrals','referralUnions','hungerDeaths','deaths','births')}))
    return records
follow=followUp()
if not args.partial:
    assert len(follow)==10
    assert len(annual)==9648 and len(summary)==48 and len(audits)==30
    checks=rows(out/'factors-holdout.csv')
    previous=rows(out/'rounds-holdout.csv')
    assert [r for r in checks if r['mode']=='D']==[r for r in previous if r['mode']=='D']
    assert len(checks)==40
    errors={}
    for mode in 'DGLX':
        group=[r for r in checks if r['mode']==mode]
        assert len({r['seed'] for r in group})==10
        def total(k):return sum(float(r[k]) for r in group)
        errors[mode]=[100*total('absoluteError')/total('observedStock'),100*total('bias')/total('observedStock'),
                      100*total('fulfilled')/total('requested'),int(total('shortWeeks'))]
    print(errors)
    for name,records in [('factors',annual),('factors-summary',summary),('factors-audit',audits),('factors-follow',follow)]:
        with (out/(name+'.csv')).open('w',newline='') as f:
            writer=csv.DictWriter(f,fieldnames=records[0].keys(),lineterminator='\n')
            writer.writeheader()
            writer.writerows(records)
    values=['people','pairs','children','hungerDeaths','trips','landed','referrals','referralUnions','outside','frontier','births']
    payload=dict(errors=errors,series={},follow=follow)
    for r in annual:
        key=f"{r['panel']}.{r['rep']}.{r['arm']}"
        payload['series'].setdefault(key,[]).append([r[k] for k in values])
    html=Path(__file__).with_name('factors-report.html').read_text()
    (out/'factors.html').write_text(html.replace('__RECORDS__',json.dumps(payload,separators=(',',':'),allow_nan=False)))
