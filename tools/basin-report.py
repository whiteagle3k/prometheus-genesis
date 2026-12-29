"""Audit closed mainland studies, retaining only aggregate records for the public archive."""
import csv
import json
import sys
from pathlib import Path

assert __debug__
root=Path(sys.argv[1])
docs=Path(__file__).resolve().parents[1]/'docs/river-food'
long=500
def read(p):
    with p.open() as f:return list(csv.DictReader(f))

def write(name,rows):
    with (docs/('basin'+name+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=rows[0].keys(),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)

arms='DLZWMF'
limits='YHT'
losses=[]
shared={}
calendars={}
summary=[]
census=[]
series={}
old={(r['panel'],int(r['rep']),r['arm'],int(r['year'])):r for r in read(docs/'factors.csv')}
control={(r['panel'],int(r['rep'])):r for r in read(docs/'rounds-summary.csv') if r['arm']=='D'}
keys='people pairs children outside frontier births deaths hungerDeaths outsideBirths outsideDeaths outsideHunger intoCentre outOfCentre outerBirths outerDeaths outerIn outerOut days bankDays bankNeed bankReceipts bankShort bankSpoil bankCamps bankPairs bankCells bankGrowth bankOpening bankStock outerPlants outerShed bankMiss bankChildDeaths bankChildHunger bankAdultHunger bankSmallHunger isolatedDays noPairDays bankMerges bankMoved bankLeft'.split()
plot='people outside frontier pairs children hungerDeaths outsideHunger bankMerges'.split()
for panel,seed in [('m0',6648),('m2',2089),('m1',731),('m3',3701)]:
    for rep in [1,2]:
        for arm in arms+(limits if panel in ('m0','m2') else ''):
            horizon=long if panel in ('m0','m2') and arm in 'DLZWM' else 200
            key=f'{panel}.{rep}.{arm}'
            f=root/f'basin{horizon}'/key
            # A longer run can supply a verified prefix. No data are padded
            # beyond the last census or compared at unmatched horizons.
            if not f.exists() and horizon==500:f=root/'basin5000'/key
            if f.exists():
                obj=json.loads(f.read_bytes())
                assert obj['rounds']=='D' and obj['end']>=horizon
                world,=obj['results']
                assert world['seed']==seed and world['peak']<1e-4 and world['spatialError']<1e-6
                ck=panel,rep,obj['end']
                assert calendars.setdefault(ck,world['weather'])==world['weather']
            else:
                assert horizon==500
                obj=world=json.loads(Path(str(f)+'.progress').read_bytes())
            assert (obj['panel'],obj['rep'],obj['factor'])==(panel,rep,arm)
            assert shared.setdefault(panel,world['initial'])==world['initial']
            a=world['annual'][:horizon+1]
            assert len(a)==horizon+1
            base=dict(panel=panel,rep=rep,arm=arm)
            if arm in 'DWF':
                trace=json.loads((root/'basin3'/key).read_bytes())
                short,=trace['results']
                assert trace['end']==3 and short['initial']==world['initial']
                assert short['annual']==a[:4] and len(short['losses'])==a[3]['outsideHunger']
                stream=panel,rep,3
                assert calendars.setdefault(stream,short['weather'])==short['weather']
                events=short['losses']
                losses.append(dict(**base,hunger=len(events),
                    pantryGap=sum(r['shortDays']>0 for r in events),
                    underSixMonths=sum(r['milkOnly']==r['days'] for r in events),
                    noMilkWithMother=sum(r['days']==r['motherPresent']==r['noMilk'] for r in events),
                    partialMilkOrphan=sum(r['motherPresent']==r['motherElsewhere']==r['noMilk']==0 and
                        r['days']==r['missingMilk'] for r in events)))
            empty=None
            for y,r in enumerate(a):
                assert r['year']==y and r['people']==168+r['births']-r['deaths']
                assert r['outside']==96+r['outsideBirths']-r['outsideDeaths']+r['outOfCentre']-r['intoCentre']
                assert r['frontier']==r['outerBirths']-r['outerDeaths']+r['outerIn']-r['outerOut']
                assert abs(r['bankBalance'])<.001 and r['bankChildHunger']+r['bankAdultHunger']==r['outsideHunger']
                if y<=200 and panel in ('m0','m2') and arm in 'DLY':
                    reference=old[panel,rep,arm,y]
                    for k,v in reference.items():
                        if k in base:continue
                        assert abs(float(v)-r.get(k,0))<1e-7,(key,y,k,v,r.get(k))
                if empty is not None:
                    assert r['people']==0
                    continue
                if not r['people']:empty=y
                census.append(dict(**base,year=y,**{k:r[k] for k in keys}))
            if panel in ('m0','m2') and arm=='D':
                ref=int(control[panel,rep]['finalEmpty'])
                assert (ref if ref<=horizon else None)==empty
                if horizon>=500:assert int(control[panel,rep]['y500'])==a[500]['people']
            final=a[-1]
            lastBirth=max([i for i in range(1,len(a)) if a[i]['births']>a[i-1]['births']],default=0)
            lastPair=max(x['year'] for x in a if x['pairs'])
            summary.append(dict(**base,horizon=horizon,firstEmpty=empty,lastPair=lastPair,lastBirth=lastBirth,
                peak=max(x['people'] for x in a),bankHunger3=a[3]['outsideHunger'],centreHunger3=a[3]['hungerDeaths']-a[3]['outsideHunger'],
                **{'year'+str(t):a[t]['people'] if t<=horizon else None for t in (3,10,50,100,200,500)},
                bank200=a[200]['outside'],new200=a[200]['frontier'],hunger200=a[200]['hungerDeaths'],
                hungerRate=round(365000*final['hungerDeaths']/final['days'],3),mergers=final['bankMerges']))
            if arm in 'DLZWM':series[key]=[[r[k] for k in plot] for r in a[:(empty or horizon)+1]]
            print(key,'first empty',empty,'last birth',lastBirth,'year 200',a[200]['people'])
prior=[]
for (panel,rep),c in control.items():
    if panel not in ('m0','m2'):continue
    y=old[panel,rep,'Y',3]
    follow=next(r for r in read(docs/'factors-follow.csv') if r['panel']==panel and int(r['rep'])==rep)
    prior.append(dict(panel=panel,rep=rep,people=int(y['people']),hunger=int(y['hungerDeaths']),deaths=int(y['deaths']),empty=int(follow['combinedEmpty'])))
for follow in prior:
    test,=[r for r in summary if r['panel']==follow['panel'] and r['rep']==follow['rep'] and r['arm']=='Y']
    assert (test['firstEmpty'] or 201)==min(follow['empty'],201)
    assert test['bankHunger3']+test['centreHunger3']==follow['hunger']
assert sum(p['hunger'] for p in prior)==419 and sum(p['deaths'] for p in prior)==489
replay=read(root/'basin-replay.csv')
assert len(replay)==40
write('-replay',replay)
write('-feeding',losses)
write('-summary',summary)
write('',census)
payload=json.dumps(dict(series=series,summary=summary,replay=replay,prior=prior,losses=losses),separators=(',',':'),allow_nan=False)
template=Path(__file__).with_name('basin-report.html').read_text()
(docs/'basin.html').write_text(template.replace('__DATA__',payload))
