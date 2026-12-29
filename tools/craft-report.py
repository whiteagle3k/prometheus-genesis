"""Check the two paired experiments and publish only aggregate trial data and simulated chains."""
import csv
import json
from pathlib import Path
import sys

assert __debug__
root=Path(sys.argv[1])
docs=Path(__file__).resolve().parents[1]/'docs/river-food'
template=Path(__file__).with_name('craft-report.html')
annual=[]
chains=[]
series={}
opening={}
brief={}
for horizon,worlds in [(200,['m0.1','m0.2','m2.1','m2.2']),(1000,['m0.1'])]:
    for world in worlds:
        panel,rep=world.split('.')
        key=world+'.'+str(horizon)
        pair=series[key]={}
        match={}
        for arm in 'JI':
            label=world+'.'+arm
            path=root/f'basin{horizon}'/label
            obj=json.loads(path.read_bytes())
            assert (obj['panel'],obj['rep'],obj['end'],obj['rounds'],obj['factor'])==(panel,int(rep),horizon,'D',arm)
            result,=obj['results']
            assert result['seed']=={'m0':6648,'m2':2089}[panel]
            for field in ('initial','weather'):
                assert match.setdefault(field,result[field])==result[field]
            assert result['peak']<1e-4 and result['spatialError']<1e-6
            book=result['craft']
            assert book['teaching']==(arm=='I')
            a=result['annual']
            assert len(a)==horizon+1 and a[0]['people']==168
            if horizon==200:opening[label]=a
            else:assert a[:201]==opening[label],label
            rows=pair[arm]=[]
            for y,r in enumerate(a):
                assert y==r['year'] and r['people']==168+r['births']-r['deaths']
                assert abs(r['bankBalance'])<.001 and abs(r['workBalance'])<.001 and r['mealPeak']<=.001
                assert abs(r['opening']+r['fieldGrown']-r['fieldLoss']-r['plants']-r['standing'])<.001
                m=r['craft']
                assert m['attempts']==m['failures']+m['designs']+m['rediscoveries']
                assert m['uses']==m['improvedTrips']+m['improvedSessions']
                assert 0<=m['afterFounder']<=m['used']<=m['designs']
                assert m['current']<=m['livingUsed']<=m['living']<=m['designs']
                assert m['users']<=m['carriers']<=r['people']
                assert m['spent']<=m['partsRecovered'] and m['trialDays']*2==m['attempts']+m['repairs']<=m['woodGathered']
                if arm=='J':assert not any(m[k] for k in ('lessons','passedOn','vertical','intercamp','afterFounder','maxDepth','longest'))
                annual.append(dict(panel=panel,rep=rep,horizon=horizon,arm=arm,year=y,
                                   people=r['people'],centre=r['people']-r['outside'],hungerDeaths=r['hungerDeaths'],days=r['days'],**m))
                rows.append([r['people'],m['designs'],m['current'],m['users'],m['lessons'],m['intercamp'],
                             m['afterFounder'],m['maxDepth'],round(m['longest'],2),m['attempts'],m['failures'],m['uses'],r['people']-r['outside']])
            assert len(book['designs'])==len(book['first'])==len(book['stats'])==m['designs']
            assert len(book['afterFounder'])==m['afterFounder']
            assert sum(s['uses'] for s in book['stats'].values())==m['uses']
            assert sum(s['lessons'] for s in book['stats'].values())==m['lessons']
            print(key,arm,*rows[-1],m['passedOn'],m['vertical'],r['hungerDeaths'])
            if arm=='I':
                example=book['longest']
                brief[key]=dict(name=book['designs'][example['id']]['name'],years=round(example['years'],1),
                                depth=example['depth'],start=round((example['at']-book['start'])/8760,2))
                if horizon==1000:
                    for record in ('deepest','longest'):
                        x=book[record]
                        assert x['depth']==len(x['steps'])
                        person,at=x['root'],x['at']
                        for n,s in enumerate(x['steps'],1):
                            assert person==s['from'] and at<=s['at']<=x['last']
                            person,at=s['to'],s['at']
                            chains.append(dict(record=record,design=x['id'],step=n,year=round((at-book['start'])/8760,3),
                                               teacher=s['from'],learner=s['to'],fromCamp=s['home'],toCamp=s['host']))
                        assert person==x['holder']
print(brief)
page=template.read_text()
assert page.count('__DATA__')==1
payload=json.dumps(dict(series=series,brief=brief,chains=chains),allow_nan=False,separators=(',',':'))
assert '<' not in payload
for name,rows in [('craft',annual),('craft-chains',chains)]:
    with (docs/(name+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=rows[0].keys(),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)
(docs/'craft.html').write_text(page.replace('__DATA__',payload))
