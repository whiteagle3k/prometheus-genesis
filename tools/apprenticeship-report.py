"""Audit four native, paired millennia. Publish aggregate histories and simulated design changes."""
import csv
import json
import math
from pathlib import Path
import sys

assert __debug__
root=Path(sys.argv[1])
docs=Path(__file__).resolve().parents[1]/'docs/river-food'
template=Path(__file__).with_name('apprenticeship-report.html')
with (docs/'craft.csv').open() as f:
    prior={(r['panel'],int(r['rep']),int(r['year'])):r for r in csv.DictReader(f) if r['arm']=='I'}
annual=[]
summary=[]
lines=[]
series={}
extra='specialistJobs specialistLessons trainedImprovements passedImprovements coachingHours youthSessions improvedAcrossGenerations usedRefinements maxRefinements recombinations compositeBuilds prepared lined rootExtra assemblyHours dig smooth specialists'.split()
seen=0
for panel,seed in [('m0',6648),('m2',2089)]:
    for rep in [1,2]:
        key=f'{panel}.{rep}'
        matched={}
        series[key]={}
        for arm,factor in [('A','I'),('B','R')]:
            data=json.loads((root/'basin1000'/f'{key}.{factor}').read_bytes())
            assert (data['panel'],data['rep'],data['end'],data['rounds'],data['factor'])==(panel,rep,1000,'D',factor)
            result,=data['results']
            assert result['seed']==seed and result['peak']<1e-4 and result['spatialError']<1e-6
            for field in ('initial','weather'):
                assert matched.setdefault(field,result[field])==result[field]
            book=result['craft']
            assert book['teaching']
            a=result['annual']
            assert len(a)==1001 and a[0]['people']==168
            meta=dict(panel=panel,rep=rep,arm=arm)
            plot=series[key][arm]=[]
            for y,r in enumerate(a):
                assert y==r['year'] and r['people']==168+r['births']-r['deaths']
                assert r['outside']==96+r['outsideBirths']-r['outsideDeaths']+r['outOfCentre']-r['intoCentre']
                assert abs(r['bankBalance'])<.001 and abs(r['workBalance'])<.001 and r['mealPeak']<=.001
                assert abs(r['opening']+r['fieldGrown']-r['fieldLoss']-r['plants']-r['standing'])<.001
                m=r['craft']
                assert m['attempts']==m['failures']+m['designs']+m['rediscoveries']
                assert m['uses']==m['improvedTrips']+m['improvedSessions']+m.get('dig',0)+m.get('smooth',0)
                assert 0<=m['afterFounder']<=m['used']<=m['designs']
                assert m['current']<=m['livingUsed']<=m['living']<=m['designs']
                assert m['users']<=m['carriers']<=r['people']
                assert m['spent']<=m['partsRecovered'] and m['attempts']+m['repairs']<=m['woodGathered']
                row=dict(**meta,year=y,people=r['people'],centre=r['people']-r['outside'],
                         pairs=r['pairs'],hungerDeaths=r['hungerDeaths'],days=r['days'],plants=r['plants'],**m)
                if factor=='I':
                    assert m['trialDays']*2==m['attempts']+m['repairs']
                    record=prior.get((panel,rep,y))
                    if record:
                        for k,v in record.items():
                            if k not in ('arm','horizon','rep','panel'):
                                assert math.isclose(row[k],float(v),abs_tol=1e-8,rel_tol=0),(key,y,k,row[k],v)
                        seen+=1
                    row.update(dict.fromkeys(extra))
                else:
                    assert abs(m['trialDays']*8-m['assemblyHours']-m['coachingHours'])<1e-5
                    assert m['coachingHours']==2*m['youthSessions']
                    assert 0<=m['lined']<=m['prepared']==m['smooth']
                    assert m['specialists']<=r['people']
                    assert m['improvedAcrossGenerations']<=m['trainedImprovements']<=m['attempts']-m['failures']
                    assert 0<=m['rootExtra']<=r['plants']*.08+1e-6
                annual.append(row)
                plot.append([row[k] for k in ('people','users','current','centre','lessons','attempts','repairs','hungerDeaths','afterFounder')]+
                            [round(m['trialDays'],1),row['specialists'],row['trainedImprovements'],row['improvedAcrossGenerations'],row['maxRefinements']])
            assert len(book['designs'])==len(book['first'])==len(book['stats'])==m['designs']
            assert sum(s['uses'] for s in book['stats'].values())==m['uses']
            assert sum(s['lessons'] for s in book['stats'].values())==m['lessons']
            assert len(book['afterFounder'])==m['afterFounder']
            if factor=='R':
                assert all(len(set(d['steps']))==len(d['steps']) for d in book['designs'].values())
            events=book.get('milestones',{})
            chain=events.get('line',[])
            assert len(chain)==m.get('maxRefinements',0)
            for i,step in enumerate(chain):
                assert step['from'] in book['designs'] and step['to'] in book['designs']
                if i:assert chain[i-1]['to']==step['from'] and chain[i-1]['year']<=step['year']
                lines.append(dict(**meta,index=i+1,**step))
            def first(task):return events.get(task,{}).get('year')
            def pct(k,base):return round(100*k/base,3) if base else None
            def uses(task):return sum(s['uses'] for name,s in book['stats'].items() if book['designs'][name]['task']==task)
            assert uses('dig')==m.get('dig',0) and uses('smooth')==m.get('smooth',0)
            summary.append(dict(**row,seed=seed,firstDig=first('dig'),firstSmooth=first('smooth'),
                hungerRate=round(365000*r['hungerDeaths']/r['days'],4),
                usersPct=pct(m['users'],r['people']),laterMean=sum(t['people'] for t in a[-100:])/100,
                lastCenturyUsers=sum(t['craft']['users'] for t in a[-100:])/100,
                oldTaskUses=uses('forage')+uses('fish'),
                oldTaskUsePct=pct(m['improvedTrips']+m['improvedSessions'],m['forageTrips']+m['fishSessions']),
                daysPerResidentYear=round(m['trialDays']*365/r['days'],4),
                oldTaskDesigns=sum(d['task'] in ('forage','fish') for d in book['designs'].values()),
                rootPct=pct(m.get('rootExtra',0),r['plants']) if arm=='B' else None))
            print(key,arm,r['people'],m['users'],m['current'],m['afterFounder'],summary[-1]['hungerRate'],len(chain))
assert seen==len(prior)==1604 and len(annual)==8008
payload=json.dumps(dict(series=series,summary=summary,lines=lines),allow_nan=False,separators=(',',':'))
page=template.read_text()
assert '<' not in payload and page.count('__DATA__')==1
for suffix,rows in [('',annual),('-summary',summary),('-lines',lines)]:
    with (docs/('apprenticeship'+suffix+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=rows[0].keys(),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)
(docs/'apprenticeship.html').write_text(page.replace('__DATA__',payload))
