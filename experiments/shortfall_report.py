"""Reconcile K/V trials, individual histories and paired island estimates."""
import json
import sys
from pathlib import Path
from paired_islands import seeds, save, year_hours
from winter_diet_report import audit, measures as previous, publish, years

contrasts = {m: ((m,'K'),(m,'V')) for m in ['settled','wild']}
variants = [pair for v in contrasts.values() for pair in v]
tasks = ['plant','meat','fish']
extra = [t+'_'+k for t in tasks for k in ('hours','cost','delivered','field')]


def measures(rows, year):
    d = previous(rows, year)
    def total(k):
        return sum(r[k] for r in rows)
    for k in ('wolfBoar','wolfDeer','boarFallbacks','aged','early','orphaned'):
        d[k] = total(k)
    if rows[0]['mode']=='settled':
        d['plantShare'] = 100*total('eatenPlants')/d['kcal']
        for t in tasks:
            hours = total(t+'_hours')
            net = total(t)+total(t+'_field')-total(t+'_cost')
            d[t+'Net'] = net/hours if hours else None
            d[t+'Hours'] = hours
        for i in range(15):
            d['crop'+str(i)] = total('crop'+str(i))
    if rows[0]['arm'] in ('V','X','Xroots','Y','Xtime','Xbudget'):
        for k in ('rutSearches','boarTargets','boarKills'):
            d[k] = total(k)
        if rows[0]['mode']=='settled':
            for t in tasks:
                for k in ('outings','losses','profit','deficit'):
                    d[t+'_'+k] = total(t+'_'+k)
    return d


def encode(v):
    return json.dumps(v,separators=(',',':')) if isinstance(v,(dict,list)) else v


def histories(data,folder,out,arms=('K','V')):
    losses, days, cases = [], [], []
    for arm in arms:
        for seed in seeds:
            file = folder/f'{arm}-settled-{seed}.losses'
            events = [json.loads(line) for line in file.read_text().splitlines()]
            assert len(set(e['person'] for e in events))==len(events)
            for y in range(years+1):
                row = data['settled',arm,seed,y]
                seen = [e for e in events if e['elapsed']<=y*year_hours]
                assert len(seen)==row['hunger']
                assert sum(e['age']<15 for e in seen)==row['youngHunger']
                assert sum(e['season']==3 for e in seen)==row['winter']
            for e in events:
                assert (arm,seed)==(e['arm'],e['seed'])
                y = 1+(e['elapsed']-1)//year_hours
                journal = e.pop('days')
                last = journal[-1]['state']
                assert last['at']==e['at']==journal[-1]['to']
                assert len(journal)<=30 and journal[0]['from']>=max(e['born'],e['at']-719)
                series = []
                for i,day in enumerate(journal):
                    if i:
                        assert day['from']==journal[i-1]['to']+1
                    assert sum(day['actions'].values())==day['to']-day['from']+1
                    state = day.pop('state',None) or {}
                    if state:
                        assert day['from']<=state['at']<=day['to']
                    food = sum(day[k] for k in ['pantry','trail','field','milk','surplus'])
                    days.append(dict(arm=arm,seed=seed,person=e['person'],yearOfDeath=y,
                                     intake=food,**{k:encode(v) for k,v in day.items()},
                                     **{'sample_'+k:encode(v) for k,v in state.items()}))
                    series.append([food,day['cost']+day['nursing'],day['milk'],
                                   *[state.get(k) for k in ('days','km','plantKm','gameKm','fishKm','reserve','hunger','work','donorKm','donorDays','couriers')]])
                losses.append(dict(**{k:encode(v) for k,v in e.items()},year=y,windows=len(series),
                                   intake=sum(s[0] for s in series),costWithNursing=sum(s[1] for s in series),
                                   emptySamples=sum(s[3]==0 for s in series),
                                   emptyWeek=len(series)>=7 and all(s[3]==0 for s in series[-7:]),
                                   lastWeekMilk=sum(s[2] for s in series[-7:]),
                                   lastWeekCost=sum(s[1] for s in series[-7:]),
                                   lastWeekIntake=sum(s[0] for s in series[-7:]),
                                   **{'final_'+k:encode(v) for k,v in last.items()}))
                cases.append([arm,seed,y,e['person'],e['age'],e['camp'],last.get('name'),
                              last['pantryKcal'],e['cache'],last['provisions'],series])
    save(out/'losses.csv',losses)
    save(out/'days.csv',days)
    return cases


def build(folder,out):
    data = audit(folder,variants,'K','winter-diet')
    out.mkdir(parents=True,exist_ok=True)
    cases = histories(data,folder,out)
    windows = []
    for arm in ['K','V']:
        for seed in seeds:
            row = data['wild',arm,seed,years]
            wolf = json.loads((folder/f'last-{arm}-{seed}.json').read_text())
            assert wolf['seed']==seed and wolf['arm']==arm
            assert wolf['end']==(row['wolfEndHour'] or years*year_hours)
            assert wolf['extinct']==(row['wolves']==0)
            assert wolf['mediumInRange']<=wolf['boarInRange']<=wolf['visible']<=wolf['observations']
            assert wolf['aloneOnIsland']<=wolf['solo']<=wolf['observations']
            windows.append(wolf)
    save(out/'last-wolves.csv',windows)
    publish(data,out,variants,measures,contrasts,extra,cases)
    print(len(data),'annual records,',len(cases),'histories')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
