"""Reconcile each animal death and compare full-decade, paired island trials."""
import csv
import json
import sys
from collections import Counter
from pathlib import Path
from paired_islands import save, seeds, year_hours
from winter_diet_report import publish, root, years
from shortfall_report import histories
from food_access_report import windows

pairs = {m: ((m,'Y'),(m,'Z')) for m in ['settled','wild']}
pairs['energy'] = (('settled','Xtime'),('settled','Xbudget'))
variants = [v for contrast in pairs.values() for v in contrast]
causes = ['food','orphan','wolf','human','age']
species = {'deer':294, 'boar':315}
columns = [kind+'_'+key for kind in species for key in ['Born',*causes,'winterFood','young']]
fields = columns + 'pups wolfKills allMilk otherMilk milkExtra digExpense included grayling fishGrams fish_hours fish_cost fish_field fish drives driveGrams naturalToWolf humanToWolf wolfToWolf adultFishKg fishArea'.split()


def read(folder,groups=variants):
    data = {}
    for mode,arm in groups:
        for seed in seeds:
            file = folder/f'{arm}-{mode}-{seed}.ndjson'
            rows = list(map(json.loads,file.read_text().splitlines()))
            assert len(rows)==years+1, file
            for y,r in enumerate(rows):
                key = mode,arm,seed,y
                assert (r['mode'],r['arm'],r['seed'],r['year'])==key
                assert r['people']==(72 if mode=='settled' else 0)+r['births']-r['deaths']
                assert r['youngHunger']<=r['hunger']<=r['deaths']
                assert r['cached']==r['retrieved']+r['rot']+r['cacheRemaining']
                assert r['kcal']==sum(r['eaten'+k] for k in ('Plants','Meat','Fish'))
                assert r['driveFish']<=r['caught']<=(27 if arm in ('AA','AAcare','AB','ACmilk','AC','AD','ACrest') else 17)*r['casts'] and r['bankHours']>=2*r['casts']
                gray=r.get('grayling',0)
                run=r['runFish']-r.get('graylingRun',0)
                resident=r['caught']-gray-run
                assert min(resident,gray,run)>=0
                assert r['troutKcal']==119*resident+172*run+223*gray>=r['fish']
                assert r['fishGrams']==187.5*resident+270*run+350*gray>=r['driveGrams']
                assert bool(r['wolfEndHour'])==(r['wolves']==0)
                assert r['wolfEndHour']<=year_hours*y
                if mode=='wild':
                    assert r['people']==r['kills']==r['caught']==r['hours']==0
                    for k in ('aidTrips','aidCount','aidKcal','stays','guests','arrived'):
                        r.setdefault(k,0)
                if not arm.startswith('X'):
                    if arm=='Y':
                        r['adultFishKg']=r['trout']*.1875
                    for k in fields:
                        if k not in columns:
                            r.setdefault(k,0)
                    assert 0<=r['milkExtra']<=r['allMilk'] and r['otherMilk']<=r['allMilk']
                    if arm!='Y':
                        assert r['adultFishKg']<=40.3*r['fishArea']
                        assert r['leanKg']==r['naturalToWolf']
                        assert r['adultKg']+r['pupKg']==sum(r[o+'ToWolf'] for o in ('natural','wolf','fox','human'))
                else:
                    # Only human outcomes enter the separate energy contrast.
                    for k in fields:
                        r.setdefault(k,None)
                    r['included']=r.get('included') or 0
                if not y and ((arm=='Z' and (mode,'Y') in groups) or arm=='Xbudget'):
                    a=data[mode,'Y' if arm=='Z' else 'Xtime',seed,0]
                    for k in ('people','children','camps','deer','boar','wolves','hare','plant'):
                        assert r[k]==a[k]
                    if arm=='Z':
                        # Area is inferred for the control from matched sites.
                        for j in range(years+1):
                            data[mode,'Y',seed,j]['fishArea']=r['fishArea']
                data[key]=r
    return data


def herds(data,folder,out,groups=variants[:4]):
    summary=[]
    with (out/'animals.csv').open('w') as f:
        writer=csv.writer(f,lineterminator='\n')
        writer.writerow(['mode','arm','seed','year','hour','uid','species','ageHours','season','cause'])
        for mode,arm in groups:
            for seed in seeds:
                seen=set()
                records=Counter()
                with (folder/f'{arm}-{mode}-{seed}.ndjson.herd').open() as source:
                    for h,uid,kind,age,season,cause in csv.reader(source):
                        y=(int(h)-1)//year_hours+1
                        assert 1<=y<=years and uid not in seen and int(age)>=0
                        assert kind in species and cause in causes and 0<=int(season)<=3
                        seen.add(uid)
                        writer.writerow([mode,arm,seed,y,h,uid,kind,age,season,cause])
                        records[y,kind,cause]+=1
                        if int(age)<year_hours:
                            records[y,kind,'young']+=1
                        if season=='3' and cause=='food':
                            records[y,kind,'winterFood']+=1
                for kind,n in species.items():
                    last=born=0
                    totals=Counter()
                    for y in range(years+1):
                        r=data[mode,arm,seed,y]
                        values={k:records[y,kind,k] for k in [*causes,'young','winterFood']}
                        totals.update(values)
                        for k,v in totals.items():
                            if k in causes:
                                assert r[kind+'_'+k]==v
                            r[kind+'_'+k]=v
                        count=r[kind+'Born']
                        r[kind+'_Born']=count
                        assert count==r['calves' if kind=='deer' else 'piglets']
                        assert r[kind]==n+count-sum(totals[c] for c in causes)
                        if y:
                            summary.append(dict(mode=mode,arm=arm,seed=seed,year=y,species=kind,
                                                start=last,born=count-born,end=r[kind],**values))
                        last,born=r[kind],count
    save(out/'herds.csv',summary)


def measures(rows,year):
    def total(k):
        return sum(r[k] for r in rows)
    def rate(a,b,scale=1):
        return scale*total(a)/total(b) if total(b) else None
    d={}
    if rows[0]['mode']=='settled':
        for k in 'people children camps hunger youngHunger winter births deaths'.split():
            d[k]=total(k)
        d.update(hungerRate=rate('hunger','hours',100*year_hours),
                 digDaily=rate('digExpense','hours',24),includedDaily=rate('included','hours',24))
    if rows[0]['arm'].startswith('X'):
        return d
    for k in columns+'deer boar wolves pups starved wolfKills wolfIntake wolfCost naturalToWolf humanToWolf wolfToWolf winterBrowse trout adultFishKg'.split():
        d[k]=total(k)
    d.update(wolfYears=sum((r['wolfEndHour'] or year_hours*year)/year_hours for r in rows)/len(rows),
             wolfIslands=sum(r['wolves']>0 for r in rows),wolfCoverage=rate('wolfIntake','wolfCost',100),
             fishDensity=rate('adultFishKg','fishArea'))
    if rows[0]['mode']=='settled':
        for k in 'stockedDeaths infantDeaths allMilk otherMilk milkExtra caught casts grayling fishGrams drives driveGrams driveCatch fish troutKcal'.split():
            d[k]=total(k)
        d.update(fishShare=rate('eatenFish','kcal',100),plantShare=rate('eatenPlants','kcal',100),
                 driveKgPerHour=rate('driveGrams','drives',.0005),fishKgPerHour=rate('fishGrams','fish_hours',.001),
                 fishNet=(total('fish')+total('fish_field')-total('fish_cost'))/total('fish_hours') if total('fish_hours') else None,
                 maleDaily=rate('maleCost','maleHours',24),femaleDaily=rate('femaleCost','femaleHours',24))
    return d


def replay(data,folder,out):
    prior=root/'docs/foraging-returns'
    for name in ['annual','timing']:
        with (prior/(name+'.csv')).open() as f:
            for old in csv.DictReader(f):
                if old['arm']=='X':
                    continue
                key=old['mode'],old['arm'],int(old['seed']),int(old['year'])
                r=data[key]
                for k,v in old.items():
                    # The 3-year timing run flushed unfinished trips and
                    # wrote a terminal hash. The longer run is still active.
                    if name=='timing' and key[-1]==3 and (
                        k=='hash' or k.endswith(('_outings','_losses','_deficit','_profit'))):
                        continue
                    # Historical spatial calendar was sampled by a separate observer.
                    if v and k not in ('nearby','visible','preferred','wolfDays','samples'):
                        assert str(r[k])==v,(key,k,v,r[k])
    adaptive=json.loads((folder/'adaptive.json').read_text())
    for y in (0,1):
        assert adaptive['hashes'][y]==data['settled','Y',13883,y]['hash']
    with (prior/'nursing.csv').open() as f:
        history=list(csv.DictReader(f))
    before=[r for r in history if r['arm']=='Y' and int(r['hour'])<=48480]
    assert len(before)==48480-46098+1
    for i,r in enumerate(adaptive['rows']):
        assert r['hour']==46098+i and 0<=r['received']<=30 and 0<=r['milkUsed']<=56
        if i<len(before):
            assert all(('' if v is None else str(v))==before[i][k] for k,v in r.items())
        history.append(dict(arm='adaptive',**r))
    save(out/'nursing.csv',history)
    states=adaptive['vitals']
    assert states[-1]['hour']==adaptive['died'] and states[-1]['fatal']==1
    assert all(r['hour']==48481+i for i,r in enumerate(states))
    assert sum(r['milk'] for r in states[:-1])==sum(
        r['received'] for r in adaptive['rows'] if r['hour']>48480)
    save(out/'vitals.csv',states)
    print('Infant 88',adaptive['died'],adaptive['reason'],adaptive['rows'][-1]['hour'])


def energy_losses(data,folder,out):
    records=[]
    for mode,arm in pairs['energy']:
        for seed in seeds:
            with (folder/f'{arm}-{mode}-{seed}.losses').open() as f:
                events=[json.loads(line) for line in f]
            assert len({e['person'] for e in events})==len(events)
            for y in range(1,years+1):
                group=[e for e in events if (e['elapsed']-1)//year_hours+1==y]
                row=data[mode,arm,seed,y]
                prior=data[mode,arm,seed,y-1]
                assert row['hunger']-prior['hunger']==len(group)
                assert row['winter']-prior['winter']==sum(e['season']==3 for e in group)
                for e in group:
                    records.append(dict(year=y,**{k:e[k] for k in (
                        'arm','seed','elapsed','season','person','age','camp','pantry','cache')}))
    save(out/'energy.csv',records)


def build(folder,out):
    out.mkdir(parents=True,exist_ok=True)
    data=read(folder)
    herds(data,folder,out)
    cases=histories(data,folder,out,['Y','Z'])
    for (mode,arm,seed,y),r in data.items():
        if arm in ('Y','Z'):
            group=[c for c in cases if mode=='settled' and c[:2]==[arm,seed] and c[2]<=y]
            assert len(group)==r['hunger']
            r['infantDeaths']=sum(c[4]==0 for c in group)
            r['stockedDeaths']=sum(c[7]+c[8]>0 for c in group)
    windows(data,folder,out,variants[:4])
    energy_losses(data,folder,out)
    replay(data,folder,out)
    publish(data,out,variants,measures,pairs,fields)
    print(len(data),'censuses and',len(cases),'human hunger losses verified')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
