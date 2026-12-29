"""Publish paired mainland outcomes. No private snapshots or identifiers."""
import csv
import json
from pathlib import Path
import sys

assert __debug__
root=Path(sys.argv[1])
docs=Path(__file__).resolve().parents[1]/'docs/river-food'
template=Path(__file__).with_name('valley-report.html')
horizon=5000
def read(path):
    with path.open() as f:return list(csv.DictReader(f))

def write(suffix,rows):
    with (docs/('valley'+suffix+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=rows[0].keys(),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)

prior={(r['panel'],int(r['rep']),int(r['year'])):r for r in read(docs/'basin.csv') if r['arm']=='F'}
keys='people pairs children generation outside frontier births deaths hungerDeaths outsideHunger days bankDays intoCentre outOfCentre bankCamps bankCells need net gap exposure support lean'.split()
snapshots=[10,50,100,200,500,1000,2000,3000,4000,5000]
annual=[]
summary=[]
data={}
for panel,seed in [('m0',6648),('m2',2089)]:
    for rep in [1,2]:
        key=f'{panel}.{rep}'
        matched={}
        data[key]={}
        for arm,factor in [('A','F'),('B','V')]:
            obj=json.loads((root/f'basin{horizon}'/f'{key}.{factor}').read_bytes())
            assert (obj['panel'],obj['rep'],obj['end'],obj['rounds'],obj['factor'])==(panel,rep,horizon,'D',factor)
            result,=obj['results']
            assert result['seed']==seed and result['peak']<1e-4 and result['spatialError']<1e-6
            for field in ('initial','weather'):
                assert matched.setdefault(field,result[field])==result[field]
            a=result['annual']
            assert len(a)==horizon+1 and a[0]['people']==168
            meta=dict(panel=panel,rep=rep,arm=arm)
            series=data[key][arm]=[]
            empty=None
            for year,r in enumerate(a):
                assert year==r['year'] and r['people']==168+r['births']-r['deaths']
                assert r['outside']==96+r['outsideBirths']-r['outsideDeaths']+r['outOfCentre']-r['intoCentre']
                assert r['frontier']==r['outerIn']-r['outerOut']+r['outerBirths']-r['outerDeaths']
                assert r['days']==r['exposure']+(a[year-1]['days'] if year else 0)
                assert abs(r['bankBalance'])<.001 and r['mealPeak']<=.001
                if arm=='B':
                    assert abs(r['workBalance'])<.001
                    assert abs(r['opening']+r['fieldGrown']-r['fieldLoss']-r['plants']-r['standing'])<.001
                    assert 0<=r['joint']<=r['plants']+1e-5 and 0<=r['distant']<=r['plants']+1e-5
                elif year<=200:
                    for col,value in prior[panel,rep,year].items():
                        if col not in meta:assert abs(float(value)-r[col])<(1e-4 if col=='outerPlants' else 1e-7),(key,year,col)
                if empty is not None:
                    assert r['people']==0
                    continue
                if not r['people']:empty=year
                harvest=r['plants']+(r['outerPlants'] if arm=='A' else 0)
                annual.append(dict(**meta,year=year,**{k:r[k] for k in keys},
                    harvest=harvest,fromBankCamps=r['outerPlants'],joint=r.get('joint'),distant=r.get('distant'),
                    extraEffort=r.get('walking'),unusedEffort=r.get('unspent'),**{f'cover{q+1}':v for q,v in enumerate(r['cover'])}))
                def rounded(k):return None if r[k] is None else round(r[k],3)
                series.append([r['people'],r['pairs'],r['frontier'],r['outside'],rounded('support'),rounded('lean'),r['hungerDeaths'],r['children'],r['bankCamps'],r['people']-r['outside']])
            end=a[-1]
            harvest=end['plants']+(end['outerPlants'] if arm=='A' else 0)
            last=a[-100:]
            millennium=a[-1000:]
            camps=sum(r['bankCamps'] for r in millennium)
            outer=sum(r['outside'] for r in millennium)
            def rate(deaths,days):
                return round(365000*deaths/days,4) if days else None
            def pct(k):return round(100*end[k]/harvest,3) if arm=='B' and harvest else None
            summary.append(dict(**meta,seed=seed,empty=empty,lastPair=max(r['year'] for r in a if r['pairs']),
                lastBirth=max((y for y in range(1,len(a)) if a[y]['births']>a[y-1]['births']),default=0),
                **{'year'+str(t):a[t]['people'] for t in snapshots},peak=max(r['people'] for r in a),
                lateMean=sum(r['people'] for r in last)/100,lateMin=min(r['people'] for r in last),
                lateMax=max(r['people'] for r in last),pairs=end['pairs'],frontier=end['frontier'],
                children=end['children'],generation=end['generation'],meanCamps=camps/1000,
                meanCamp=round(outer/camps,3) if camps else None,
                meanCentre=(sum(r['people'] for r in millennium)-outer)/1000,
                yearsWithCentre=sum(r['people']>r['outside'] for r in millennium),
                lateBirths=end['births']-a[-1001]['births'],lateDeaths=end['deaths']-a[-1001]['deaths'],
                outside=end['outside'],births=end['births'],deaths=end['deaths'],hunger=end['hungerDeaths'],
                days=end['days'],mealPeak=end['mealPeak'],naiveMealPeak=end['rawPeak'],rate=rate(end['hungerDeaths'],end['days']),
                rateBank=rate(end['outsideHunger'],end['bankDays']),
                rateCentre=rate(end['hungerDeaths']-end['outsideHunger'],end['days']-end['bankDays']),
                jointPct=pct('joint'),distantPct=pct('distant'),foodCoverage=sum(r['net'] for r in a)/sum(r['need'] for r in a)))
            print(key,arm,empty,summary[-1]['year5000'],end['pairs'],summary[-1]['rate'])
holdout=read(root/'valley-holdout.csv')
assert [(x['panel'],x['arm'],x['days']) for x in holdout]==[(p,k,'365') for p in ['m0','m2'] for k in ('A','Pilot','B')]
for a,b in zip(holdout[::3],holdout[2::3]):assert a['requested']==b['requested'] and a['observed']==b['observed']
payload=json.dumps(dict(series=data,summary=summary,holdout=holdout),allow_nan=False,separators=(',',':'))
page=template.read_text()
assert page.count('__DATA__')==1
write('-holdout',holdout)
write('-summary',summary)
write('',annual)
(docs/'valley.html').write_text(page.replace('__DATA__',payload))
