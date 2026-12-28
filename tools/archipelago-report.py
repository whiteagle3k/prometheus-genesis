"""Check the frozen experiment and publish aggregate data only."""
import argparse
import csv
import json
from pathlib import Path

parser=argparse.ArgumentParser()
parser.add_argument('scratch',type=Path)
args=parser.parse_args()
raw=args.scratch/'archipelago'
out=Path(__file__).resolve().parents[1]/'docs/river-food'
seeds=[98858007,40285134,58148132,35065626,75962003,33896258,86968009,17225567]
panels=['L72','P72','R72','S72','S150','S300','S500']
assert __debug__
annual,sites,summary=[],[],[]
openings,calendars,invites={}, {}, {}
totals=('people pairs children births deaths hungerDeaths days loadDeaths doubleBirths eligibleDays '
        'pairedDays kinBlockedDays immigrantChildren arrivals departures travel families familyMembers visits hosted').split()
charts=['active','occupied','people','pairs','children','hungerDeaths','arrivals','families','visits','loadDeaths','doubleBirths']

def scoring(r):
    return int(r['pairs']>0 and r['children']>0)

def verify(panel,rep,end):
    n=int(panel[1:])
    data=json.loads((raw/f'{panel}.{rep}.{end}').read_bytes())
    assert (data['panel'],data['rep'],data['end'])==(panel,rep,end)
    group=data['results']
    assert [r['seed'] for r in group]==seeds
    short=json.loads((raw/f'{panel}.{rep}.1000').read_bytes())['results'] if end==5000 else None
    for i,world in enumerate(group):
        assert world['index']==i
        assert world['initial']==openings.setdefault((n,i),world['initial'])
        assert world['weather']==calendars.setdefault((rep,i,end),world['weather'])
        rows=world['annual']
        assert len(rows)==end+1 and rows[0]['people']==n
        if short:
            assert rows[:1001]==short[i]['annual']
            assert 0<=world['peak']<=1e-4 and world['naivePeak']>=0
        empty=None
        for t,x in enumerate(rows):
            assert x['year']==t and all(isinstance(v,(float,int)) and v>=0 for v in x.values())
            assert x['people']==n+x['births']-x['deaths']+x['arrivals']-x['departures']
            assert x['hungerDeaths']+x['loadDeaths']<=x['deaths']
            assert x['doubleBirths']<=x['births'] and x['immigrantChildren']<=x['births']
            assert x['familyMembers']<=x['arrivals'] and 2*x['families']<=x['familyMembers']
            assert x['children']+2*x['pairs']<=x['people']
            if panel[0]!='S':
                assert not x['visits']+x['families']
            if panel[0]=='L':
                assert not x['loadDeaths']
            if not x['people'] and empty is None:
                empty=t
            if empty:
                assert not x['people']
            if t in (0,1,10,50,100,200,500,750,1000,1500,2000,3000,4000,5000):
                sites.append(dict(panel=panel,rep=rep,horizon=end,seed=world['seed'],empty=empty,**x))
    run=[]
    for t in range(end+1):
        row=[r['annual'][t] for r in group]
        sums={k:sum(r[k] for r in row) for k in totals}
        assert sums['arrivals']==sums['departures'] and sums['hosted']==sums['visits']
        assert sums['travel']==2*(sums['visits']+sums['arrivals'])
        calls=sum(r['invitations'] for r in row)
        assert calls%2==0 and calls==invites.setdefault((rep,t),calls)
        point=dict(panel=panel,rep=rep,horizon=end,year=t,occupied=sum(r['people']>0 for r in row),
                   active=sum(scoring(r) for r in row),opportunities=calls//2,
                   generation=max(r['generation'] for r in row),**sums)
        run.append(point)
    annual.extend(run)
    y=run[-1]
    first=run[1]
    laterDays=y['days']-first['days']
    laterHunger=y['hungerDeaths']-first['hungerDeaths']
    lastOccupied=max(t['year'] for t in run if t['people'])
    lastPair=max((t['year'] for t in run if t['pairs']),default=None)
    lastBirth=next(t['year'] for t in run if t['births']==y['births']) if y['births'] else None
    lastMove=next(t['year'] for t in run if t['arrivals']==y['arrivals']) if y['arrivals'] else None
    result=dict(**y,initialPeople=run[0]['people'],peopleAtOne=first['people'],
                firstEmpty=lastOccupied+1 if lastOccupied<end else None,
                lastPair=lastPair,lastBirth=lastBirth,lastMove=lastMove,
                firstBirths=first['births'],firstDeaths=first['deaths'],firstHunger=first['hungerDeaths'],
                laterHunger=laterHunger,laterHungerPer1000=365000*laterHunger/laterDays if laterDays else None,
                activeLast100=sum(r['active'] for r in run[-100:]),
                occupiedYears=sum(r['occupied'] for r in run[1:]),
                birthsLast100=y['births']-run[-101]['births'],
                hungerPer1000=365000*y['hungerDeaths']/y['days'])
    if short:
        print('Plant ledger, compensated and uncorrected peaks',max(r['peak'] for r in group),
              max(r['naivePeak'] for r in group))
    summary.append(result)
    print(panel,rep,end,'Y1/10/50/200/500/1000',[run[t]['people'] for t in (1,10,50,200,500,1000)],
          {k:result[k] for k in ['people','active','occupied','activeLast100','birthsLast100','loadDeaths','families','arrivals']})

def rank(p):
    return tuple(sum(r[k] for r in summary if r['panel']==p and r['horizon']==1000)
                 for k in ['active','activeLast100','occupiedYears'])

for panel in panels:
    for rep in [1,2]:
        verify(panel,rep,1000)
winners=sorted(panels[1:],key=rank,reverse=True)[:2]
assert winners==json.loads((raw/'selection.json').read_text())
print('Ranking',[(p,rank(p)) for p in panels])
for panel in ['L72',*winners]:
    for rep in [1,2]:
        verify(panel,rep,5000)

def write(name,rows):
    with (out/('archipelago'+name+'.csv')).open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows)

assert len(annual)==44020 and len(sites)==1680 and len(summary)==20
write('',annual)
write('-islands',sites)
write('-summary',summary)
plots=[]
for r in summary:
    records=[x for x in annual if (x['panel'],x['rep'],x['horizon'])==(r['panel'],r['rep'],r['horizon'])]
    plots.append(dict(panel=r['panel'],rep=r['rep'],horizon=r['horizon'],
                      firstEmpty=r['firstEmpty'],lastBirth=r['lastBirth'],lastMove=r['lastMove'],
                      curves={k:[x[k] for x in records] for k in charts},
                      islands=[[x['seed'],x['people'],x['children'],x['pairs'],x['arrivals'],x['departures']]
                               for x in sites if (x['panel'],x['rep'],x['year'],x['horizon'])==
                               (r['panel'],r['rep'],r['horizon'],r['horizon'])]))
template=Path(__file__).with_name('archipelago-view.html').read_text()
assert template.count('__HISTORIES__')==1
(out/'archipelago.html').write_text(template.replace('__HISTORIES__',json.dumps(plots,separators=(',',':'),allow_nan=False)))
