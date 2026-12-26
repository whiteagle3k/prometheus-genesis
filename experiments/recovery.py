"""Reconcile five ten-year scenarios. The island is the paired unit."""
import csv
import json
import sys
from pathlib import Path
from paired_islands import seeds, save, year_hours
from winter_diet_report import root, publish, years
from winter_balance import fields, herds, read
from shortfall_report import histories
from food_access_report import windows
from passage import family_cases, hunger_counts, extra, common, cohorts, care, specific, measures as prior

arms=['AB','AD','ACmilk','AC','ACrest']
groups=[('settled',a) for a in arms]
pairs={'package':(groups[0],groups[1]),'milk':(groups[0],groups[2]),'rest':(groups[3],groups[4]),
       'memory':(groups[3],groups[1])}
new=('matches escortHours backupMilk seasonRoutes wolfRecalls rangeShifts coverMeals coverSkips '
     'avoidSites packedBrush brushUsed brushReturned brushLost noBrush repairs sharedChecks '
     'youngerChecks olderLessons brushCost brushHeld strainHours').split()
ages={'under6m':.5,'months6to11':1,'age1':2,'age2':3,'age3to5':6,
      'age6to11':12,'age12to14':15,'age15to17':18,'age18to49':50,'age50plus':float('inf')}
area=72/.0444  # regionalRules on the twelve synthetic islands


def measures(rows,y):
    result=prior(rows,y)
    for k in list(ages)+new+['missedMilk','fish_hours','fish_cost','fish_field']:
        result[k]=sum(r[k] for r in rows) if rows[0].get(k) is not None else None
    result['deerDensity']=result['deer']/(len(rows)*area)
    result['deerSurplus']=result['deer']-294*len(rows)+result['deer_human']
    result['fishBalance']=result['fish']+result['fish_field']-result['fish_cost']
    return result


def age_counts(losses):
    counts=dict.fromkeys(ages,0)
    for event in losses:
        hours=event['at']-event['born']
        name=next(k for k,upper in ages.items() if hours<year_hours*upper)
        counts[name]+=1
    return counts


def family_days(path):
    # Align both branches by the actual hour of each control loss.
    with path.open() as f:
        events=list(csv.DictReader(f))
    result={}
    for child in (72,73):
        result[child]=[]
        branches=[[r for r in events if r['branch']==b and int(r['child'])==child]
                  for b in ('AB','milkFromBirth')]
        assert all(len(b)==int(b[-1]['hour'])-int(b[0]['hour'])+1 for b in branches)
        assert [r['hour'] for r in branches[0]]==[r['hour'] for r in branches[1]]
        loss=next(int(r['hour']) for r in branches[0] if r['childAlive']=='0')
        assert branches[1][-1]['childAlive']=='1' and int(branches[1][-1]['hour'])>=loss+90*24
        assert all(b[-1]['motherAlive']=='1' for b in branches)
        for branch in branches:
            by_hour={int(r['hour']):r for r in branch}
            days=[]
            for d in range(-20,1):
                h=loss+d*24
                day=[by_hour[t] for t in range(h-23,h+1)]
                days.append([sum(float(r[k]) for r in day) for k in ('milk','motherMilkReserve')]+
                            [float(day[-1][k]) for k in ('childHunger','motherReserve')])
            result[child].append(days)
    return result


def build(folder,out):
    out.mkdir(parents=True,exist_ok=True)
    data=read(folder,groups)
    herds(data,folder,out,groups)
    histories(data,folder,out,arms)
    windows(data,folder,out,groups)
    with (root/'docs/passage/annual.csv').open() as f:
        control={(int(r['seed']),int(r['year'])):r for r in csv.DictReader(f) if r['arm']=='AB'}
    cases,nursing=[],[]
    for mode,arm in groups:
        for seed in seeds:
            with (folder/f'{arm}-settled-{seed}.losses').open() as source:
                losses=list(map(json.loads,source))
            family_cases(arm,seed,losses,cases,nursing)
            for y in range(years+1):
                r=data[mode,arm,seed,y]
                if not y:
                    base=data[mode,'AB',seed,0]
                    assert all(r[k]==base[k] for k in ('people','children','camps','deer','boar',
                        'wolves','trout','adultFishKg','fishArea','hinds','gravid','fawns'))
                hunger_counts(r,losses,y)
                if arm=='AB':
                    for k,v in control[seed,y].items():
                        if v:assert str(r[k])==v,(seed,y,k,v,r[k])
                r.update(age_counts(e for e in losses if e['elapsed']<=year_hours*y))
                assert r['under6m']==r['milkAgeDeaths']
                assert sum(r[k] for k in list(ages)[:7])==r['youngHunger']
                assert sum(r[k] for k in ages)==r['hunger']
                if arm in ('AC','ACrest','AD'):
                    # The first logger used 'recalls' for two different counters.
                    # Only the wolf count survived. Do not report a child count.
                    if 'wolfRecalls' not in r:r['wolfRecalls']=r['recalls']
                    if arm!='AD':r['recalls']=None
                    assert r['packedBrush']==sum(r[k] for k in ['brushUsed','brushLost','brushReturned','brushHeld'])
                    assert r['youngerChecks']<=r['sharedChecks']<=r['checks']
                    assert r['olderLessons']<=r['coached']
                    assert r['backupMilk']<=r['otherMilk']
                    assert r['seasonRoutes']<=r['wolfRecalls']
                if arm=='ACrest': assert r['deer_human']==r['deerAttempts']==0
                for k in new:r.setdefault(k,None)
                assert 0<=r['gravid']<=r['hinds']<=r['deer']-r['fawns']
                assert r['reunionMilk']<=r['otherMilk']<=r['allMilk']
                assert r['trapChecks']==r['checks'] and r['trapFish']==r['trapCatch']
    assert sum(data['settled','AD',seed,years]['seasonRoutes'] for seed in seeds)>0
    assert all(data['settled',a,s,years]['wolfRecalls']==0 for a in ('AC','ACrest') for s in seeds)
    save(out/'nursing.csv',nursing)
    pressure=[]
    with (out/'herds.csv').open() as f:
        for row in csv.DictReader(f):
            v={k:int(row[k]) for k in ('start','end','born','wolf','human','orphan','age','food')}
            net=v['born']-sum(v[k] for k in ['wolf','orphan','age','food'])
            assert v['end']==v['start']+net-v['human']
            pressure.append(dict(**row,km2=area,density=v['end']/area,netBeforeHuman=net,
                change=v['end']-v['start'],offtakePer100=100*v['human']/v['start'] if v['start'] else None))
    save(out/'pressure.csv',pressure)
    panel=fields+extra+common+care+cohorts+specific+new+['missedMilk']+list(ages)
    publish(data,out,groups,measures,pairs,panel,cases)
    with (out/'series.js').open('a') as f:
        f.write('const families='+json.dumps(family_days(out/'families.csv'),separators=(',',':'))+';\n')
    print(len(data),'records,',len(cases),'stocked cases, 36 control checksums')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
