"""Five inhabited scenarios with one control, four paired comparisons and a fixed infant replay."""
from collections import Counter
import csv
import json
import sys
from pathlib import Path
from paired_islands import save, seeds, year_hours
from winter_diet_report import publish, root, years
from shortfall_report import histories
from food_access_report import windows
from winter_balance import fields, herds, read, measures as previous

arms=['Z','AA','ZhuntOff','ZbufferOff','Zprivate']
groups=[('settled',a) for a in arms]
pairs={name:(groups[0],groups[i+1]) for i,name in enumerate(['package','hunting','buffer','carcasses'])}
extra='barriers deerAttempts boarAttempts wolfToHuman aidTrips aidCount aidKcal earlyTrips checks trapCatch runCatch driveCatch'.split()
experimental='alarmed waryChecks earlyAsks earlyLoads earlyKcal winterLoads winterAid trapHours trapChecks trapFish runChecks multiHours retries retryMilk'.split()


def measures(rows,year):
    d=previous(rows,year)
    def total(k):
        return sum(r[k] for r in rows)
    def ratio(a,b,scale=1):
        return scale*total(a)/total(b) if total(b) else None
    d.update({k:total(k) for k in extra+['targets','hours','winterHours','early','orphaned','aged']})
    d.update(deerSuccess=ratio('deer_human','deerAttempts',100),
             boarSuccess=ratio('boar_human','boarAttempts',100),
             targetsPerYear=ratio('targets','hours',year_hours),
             deerIslands=sum(r['deer']>0 for r in rows),
             inhabited=sum(r['people']>0 for r in rows),
             aidDaily=ratio('aidKcal','hours',24),
             winterRate=ratio('winter','winterHours',100*24*90),
             fishHomeDaily=ratio('fish','hours',24),
             fishPerCast=ratio('caught','casts'),
             trapPerCheck=ratio('trapCatch','checks'),
             winterShare=ratio('winter','hunger',100))
    if rows[0]['arm']=='AA':
        d.update({k:total(k) for k in experimental})
    return d


def nursing(folder,out):
    old=root/'docs/winter-balance'
    with (old/'nursing.csv').open() as f:
        control=[r for r in csv.DictReader(f) if r['arm']=='adaptive' and int(r['hour'])<=48480]
    assert len(control)==48480-46098+1
    with (old/'vitals.csv').open() as f:
        rows=[dict(arm='adaptive',**r) for r in csv.DictReader(f)]
    offers=[]
    # Replay records absolute clock hours. All Y islands start at 08:00.
    end=8+6*year_hours
    for arm in ['priority','reunion']:
        record=json.loads((folder/(arm+'.json')).read_text())
        for i,r in enumerate(control):
            for k,v in record['rows'][i].items():
                assert ('' if v is None else str(v))==r[k],(i,k)
        states=record['vitals']
        milk=Counter()
        for offer in record['offers']:
            assert 0<=offer['amount']<=offer['need']<=30
            milk[offer['hour']]+=offer['amount']
            offers.append(dict(arm=arm,**offer))
        searches={s['hour']:s for s in record['searches']}
        assert all(milk[r['hour']]==r['milk'] for r in states)
        assert all(r['hour']==48481+i and 0<=r['retry']<=r['milk']<=30 for i,r in enumerate(states))
        assert states[-1]['hour']==(record['died'] or end)
        assert states[-1]['fatal']==int(bool(record['died']))
        for state in states:
            search=searches.get(state['hour'],{})
            rows.append(dict(arm=arm,**state,**{'before_'+k:v for k,v in search.items() if k!='hour'}))
        print('Infant 88',arm,record['died'],record['reason'] if record['died'] else 'alive',sum(r['milk'] for r in states),sum(r['cost'] for r in states))
    save(out/'offers.csv',offers)
    save(out/'vitals.csv',rows)


def build(folder,out):
    out.mkdir(parents=True,exist_ok=True)
    data=read(folder,groups)
    herds(data,folder,out,groups)
    cases=histories(data,folder,out,arms[:2])
    windows(data,folder,out,groups)
    nursing(folder,out)
    with (root/'docs/winter-balance/annual.csv').open() as f:
        prior={(int(r['seed']),int(r['year'])):r for r in csv.DictReader(f)
               if r['arm']=='Z' and r['mode']=='settled'}
    losses={}
    for (mode,arm,seed,y),r in data.items():
        # Discard counters shadowed by the older all-species sighting observer.
        for key in ['deerTargets','boarChoices']:
            r.pop(key,None)
        for k in ('deer','boar'):
            assert r[k+'_human']<=r[k+'Attempts']
        assert r['wolfToHuman']+r['packKg']+r['wolfRot']<=r['carcassKg']
        if not y:
            base=data[mode,'Z',seed,0]
            assert all(r[k]==base[k] for k in ('people','children','camps','deer','boar','wolves','trout','adultFishKg','fishArea'))
        if arm=='Zprivate':
            assert not r['wolfToHuman']+r['humanToWolf']
        if arm=='ZhuntOff':
            assert r['kills']==r['deerAttempts']==r['boarAttempts']==0
        if arm=='AA':
            assert r['trapChecks']==r['checks'] and r['trapFish']==r['trapCatch']
            assert r['earlyLoads']<=r['earlyAsks']<=r['aidTrips']
            assert r['earlyKcal']<=r['aidKcal'] and r['winterAid']<=r['aidKcal']
            assert r['retryMilk']<=r['otherMilk']
        if not y:
            with (folder/f'{arm}-settled-{seed}.losses').open() as source:
                losses[arm,seed]=list(map(json.loads,source))
        seen=[e for e in losses[arm,seed] if e['elapsed']<=y*year_hours]
        assert len(seen)==r['hunger']
        r['infantDeaths']=sum(e['age']==0 for e in seen)
        r['stockedDeaths']=sum(e['days'][-1]['state']['pantryKcal']+e['cache']>0 for e in seen)
        if arm=='Z':
            for k,v in prior[seed,y].items():
                if v:
                    assert str(r[k])==v,(seed,y,k,v,r[k])
    # One trajectory per hunger death with food recorded on the last day.
    # Preserve the camp ID at each observation. Affiliation can change before arrival.
    transfers=[]
    for arm in arms[:2]:
        for seed in seeds:
            for e in losses[arm,seed]:
                week=e['days'][-7:]
                last=week[-1]['state']
                if not last['pantryKcal']+e['cache']:
                    continue
                transfers.append(dict(arm=arm,seed=seed,person=e['person'],age=e['age'],
                                      year=(e['elapsed']-1)//year_hours+1,
                                      week=[[s.get('camp'),s.get('days'),s.get('km'),
                                             sum(day[k] for k in ('pantry','trail','field','milk','surplus'))]
                                            for day in week for s in [day.get('state') or {}]]))
    publish(data,out,groups,measures,pairs,fields+extra+['infantDeaths','stockedDeaths'],transfers)
    print(len(data),'records,',len(cases),'main hunger events, 36 control hashes')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
