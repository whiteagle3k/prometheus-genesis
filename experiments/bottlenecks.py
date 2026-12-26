"""Summarise the single changes against AD on the same twelve maps."""
import csv
import json
import random
import sys
from pathlib import Path
from statistics import median

from paired_islands import seeds, save, year_hours

arms = ['AD', 'AEtravel', 'AEhunt', 'AEfish', 'AEstore', 'AEchild', 'AEcare', 'AE']
ages = ['baby', 'wean', 'small', 'junior', 'teen', 'older']
seasons = ['spring', 'summer', 'autumn', 'winter']
extra = 'pursuitKm pursuitKcal pursuitSteps passes leanExceptions smallBatches bufferKcal helperKcal earlyFeeds declinedTrips'.split()
fields = ("""
people births deaths children camps hours hunger youngHunger winter
wolves pups wolfEndHour starved wolfIntake wolfCost wolfKills wolfDeer wolfBoar
adultWolfHours wolfKm adultWolfCost
deer hinds gravid fawns deerBorn deer_human deer_wolf deer_food deer_age deer_orphan boar
fishArea adultFishKg caught troutKcal fish fish_cost fish_hours fish_km eatenFish
trapCatch checks casts kcal
cached retrieved rot cacheRemaining processing plant meat aidKcal moves
homeRot awayRot movingRot closedRot rootRot nutRot seedRot fruitRot meatRot fishRot
emptySeven emptyWithRemote allMilk otherMilk backupMilk escortHours
""".split() + extra + [a+k for a in ages for k in ('Hours', 'Loss')] +
          [a+k for a in seasons for k in ('Days', 'Empty')])
metrics = """people births deaths hunger hungerRate lateLoss lateRate youngHunger youngRate winter wolves wolfYears
wolfCoverage wolfDayCost wolfDayKm pursuitKm pursuitKcal deer hinds deer_human deer_wolf
fishKgHa caught fishNet fishShare landed emptyPercent sustainedPercent
cached rot retrieved helperKcal earlyFeeds""".split() + [a+'Rate' for a in ages] + [s+'Percent' for s in seasons] + ['springSummerHunt','springSummerLoss','autumnWinterHunt']
root = Path(__file__).resolve().parents[1]


def ratio(num, den, scale=1):
    return num*scale/den if den else None


def summarise(rows, y):
    d = {k: sum(r[k] for r in rows) for k in fields}
    # These are island times to extirpation, censored at the census date.
    d.pop('wolfEndHour')
    d['wolfYears'] = sum((r['wolfEndHour'] or y*year_hours) for r in rows)/(len(rows)*year_hours)
    for k in ['people', 'wolves', 'deer']:
        d[k+'Islands'] = sum(r[k] > 0 for r in rows)
    d['multipleWolves']=sum(r['wolves']>=2 for r in rows)
    d['recentPups']=sum(r['wolves']>=2 and r['newPups']>0 for r in rows)
    d['exposure'] = sum(d[a+'Hours'] for a in ages)
    d['hungerRate'] = ratio(d['hunger'], d['exposure'], 100*year_hours)
    d['lateLoss']=sum(r['lateLoss'] for r in rows) if y>5 else None
    d['lateHours']=sum(r['lateHours'] for r in rows) if y>5 else None
    d['lateRate']=ratio(d['lateLoss'],d['lateHours'],100*year_hours)
    d['youngRate'] = ratio(d['youngHunger'], d['exposure']-d['olderHours'], 100*year_hours)
    for a in ages:
        d[a+'Rate'] = ratio(d[a+'Loss'], d[a+'Hours'], 100*year_hours)
    d['wolfDayCost'] = ratio(d['adultWolfCost'], d['adultWolfHours'], 24)
    d['wolfDayKm'] = ratio(d['wolfKm'], d['adultWolfHours'], 24)
    d['wolfCoverage'] = ratio(d['wolfIntake'], d['wolfCost'], 100)
    d['fishKgHa'] = ratio(d['adultFishKg'], d['fishArea'])
    d['fishNet'] = ratio(d['fish']-d['fish_cost'], d['fish_hours'])
    d['landed'] = ratio(d['fish'], d['troutKcal'], 100)
    d['fishShare'] = ratio(d['eatenFish'], d['kcal'], 100)
    for k in ['springSummerHunt','springSummerLoss','autumnWinterHunt']:
        d[k]=sum(r[k] for r in rows)
    d['lostPercent']=ratio(d['rot'],d['cached'],100)
    d['localPercent']=ratio(d['homeRot'],d['rot'],100)
    d['rootPercent']=ratio(d['rootRot'],d['rot'],100)
    d['empty'] = sum(d[s+'Empty'] for s in seasons)
    d['days'] = sum(d[s+'Days'] for s in seasons)
    d['emptyPercent'] = ratio(d['empty'], d['days'], 100)
    d['sustainedPercent'] = ratio(d['emptySeven'], d['days'], 100)
    for s in seasons:
        d[s+'Percent'] = ratio(d[s+'Empty'], d[s+'Days'], 100)
    return d


def compare(data, arms=arms, metrics=metrics):
    rng = random.Random(731)
    n = len(seeds)
    samples = [[rng.randrange(n) for _ in seeds] for _ in range(10000)]
    for y in [1, 5, 10]:
        for arm in arms[1:]:
            for k in metrics:
                pairs = [(data[arm, s, y][k], data[arms[0], s, y][k]) for s in seeds]
                if any(None in pair for pair in pairs):
                    continue
                delta = [a-b for a, b in pairs]
                draws = sorted(sum(delta[i] for i in indices)/n for indices in samples)
                yield dict(arm=arm, year=y, metric=k, mean=sum(delta)/n, median=median(delta),
                           low=draws[249], high=draws[9749], higher=sum(x>0 for x in delta),
                           lower=sum(x<0 for x in delta), equal=delta.count(0))


def read_run(folder, arm, seed, control):
    path = folder / f'{arm}-settled-{seed}.ndjson'
    rows = list(map(json.loads, path.read_text().splitlines()))
    assert len(rows) == 11
    # A separate five-year control replay can supply the leader-leg
    # breakdown for the initial control export. Verify every shared field.
    replay = folder.parent / 'recheck' / path.name
    corrected=folder.parent/'corrected'/path.name
    if corrected.exists():
        replay=corrected
    if arm == 'AD' and 'pursuitSteps' not in rows[0]:
        before = list(map(json.loads, replay.read_text().splitlines()))
        assert len(before) == 6 and before[-1]['wolves'] == 0
        for y, r in enumerate(rows):
            if y < len(before):
                # A five-year run closes open work bouts at its last step.
                # Compare the same counters that enter the analysis.
                assert all(before[y][k] == r[k] for k in fields
                           if k in r and not k.endswith('Loss'))
                if r['hash']:
                    assert before[y]['hash'] == r['hash']
            for k in extra[:3]:
                r[k] = before[min(y, 5)][k]
    # Hunger can also be the reason for choosing an action. Reconcile
    # age assignments from the terminal records, independent of the UI.
    with (folder/f'{arm}-settled-{seed}.losses').open() as f:
        events=list(map(json.loads,f))
    with Path(str(path)+'.herd').open() as f:
        harvest=[(int(hour),int(season)) for hour,uid,species,age,season,cause in csv.reader(f)
                 if species=='deer' and cause=='human']
    for y, r in enumerate(rows):
        if y>5:
            r['lateLoss']=r['hunger']-rows[5]['hunger']
            r['lateHours']=sum(r[a+'Hours']-rows[5][a+'Hours'] for a in ages)
        r['newPups']=r['pups']-rows[max(y-1,0)]['pups']
        r['springSummerLoss']=sum(e['elapsed']<=y*year_hours and e['season']<2 for e in events)
        r['springSummerHunt']=sum(hour<=y*year_hours and s<2 for hour,s in harvest)
        r['autumnWinterHunt']=sum(hour<=y*year_hours and s>=2 for hour,s in harvest)
        assert r['springSummerHunt']+r['autumnWinterHunt']==r['deer_human']
        for a,lo,hi in zip(ages,[0,.5,3,6,12,15],[.5,3,6,12,15,float('inf')]):
            r[a+'Loss']=sum(e['elapsed']<=y*year_hours and
                            lo*year_hours<=e['at']-e['born']<hi*year_hours for e in events)
        assert (r['arm'],r['seed'],r['year']) == (arm,seed,y)
        if arm == 'AD':
            for k,v in control[seed,y].items():
                if v and k in r:
                    assert str(r[k]) == v, (seed,y,k)
        if 'bufferKcal' not in r:
            assert arm in ('AD','AEtravel','AEhunt')
            r['bufferKcal'] = 0
        if arm == 'AD':
            for k in extra[3:]:
                r.setdefault(k,0)
        assert r['people'] == 72+r['births']-r['deaths']
        assert r['rot']==sum(r[k+'Rot'] for k in ['home','away','moving','closed'])
        assert r['rot']==sum(r[k+'Rot'] for k in ['root','nut','seed','fruit','meat','fish'])
        assert r['cached'] == r['retrieved']+r['rot']+r['cacheRemaining']
        assert r['deer'] == 294+r['deerBorn']-sum(r['deer_'+k] for k in ('human','wolf','food','age','orphan'))
        assert r['fish_field'] == 0 and 0 <= r['fish'] <= r['troutKcal']
        assert r['helperKcal'] <= r['otherMilk'] <= r['allMilk']
        assert r['pursuitSteps'] <= r['adultWolfHours']
        assert sum(r[a+'Loss'] for a in ages) == r['hunger']
        assert r['hunger']-r['olderLoss'] == r['youngHunger']
        assert sum(r[a+'Hours'] for a in ages) == r['hours']-r['births']+r['deaths']
        if not y:
            for k in ['people','deer','boar','wolves','adultFishKg','fishArea','camps']:
                assert float(control[seed,y][k]) == r[k]
    return rows, events, json.loads(Path(str(path)+'.wolves').read_text())


def build(folder, out, *, arms=arms, metrics=metrics, summary_fn=summarise, supplement=None, diagnostics=None):
    out.mkdir(exist_ok=True, parents=True)
    baseline=arms[0]
    prior={'AH':'habitat','AG':'chain','AF':'trophic','AE':'bottlenecks','AD':'recovery'}[baseline]
    with (root/'docs'/prior/'annual.csv').open() as f:
        control = {(int(r['seed']), int(r['year'])):r for r in csv.DictReader(f) if r['arm']==baseline}
    assert len(control)==132
    if baseline=='AD':
        assert sum(bool(r['hash']) for r in control.values())==36
    annual, summary, deaths, windows = [], [], [], []
    data = {}
    for arm in arms:
        runs = {}
        for seed in seeds:
            rows, cases, wolf = read_run(folder, arm, seed, control)
            if supplement:
                supplement(folder, rows, cases)
            runs[seed] = rows
            assert wolf[-1]['end'] == (rows[-1]['wolfEndHour'] or 87600)
            for w in wolf:
                windows.append(dict(arm=arm, seed=seed, final=int(w is wolf[-1]), **w))
            assert len(cases)==rows[-1]['hunger']
            for e in cases:
                last = e['days'][-1]['state']
                week = e['days'][-7:]
                deaths.append(dict(arm=arm, seed=seed, person=e['person'], camp=last['camp'],
                                   elapsed=e['elapsed'], season=e['season'], ageHours=e['at']-e['born'],
                                   pantry=last['pantryKcal'], cache=e['cache'], samples=len(week),
                                   empty=sum(d.get('state',{}).get('days')==0 for d in week),
                                   milk=sum(d['milk'] for d in week),
                                   intake=sum(d[k] for d in week for k in ('pantry','field','trail','surplus','milk')),
                                   cost=sum(d['cost']+d['nursing'] for d in week),
                                   **e.get('diagnostics',{})))
        for y in range(11):
            group = [runs[s][y] for s in seeds]
            summary.append(dict(arm=arm,year=y,**summary_fn(group,y)))
            for r in group:
                seed=r['seed']
                view=summary_fn([r],y)
                if baseline in ('AE','AF','AG','AH') and arm==baseline:
                    # Only the previous control arm had stored world hashes.
                    for k,v in control[seed,y].items():
                        if k in ('controlHash','arm','seed','year'):
                            continue
                        value=r[k] if k=='wolfEndHour' else view[k]
                        assert ('' if value is None else str(value))==v,(seed,y,k,v,value)
                data[arm,seed,y]=view
                annual.append(dict(arm=arm,seed=seed,year=y,controlHash=r['hash'] if arm==baseline else '',wolfEndHour=r['wolfEndHour'],**view))
    pairs=list(compare(data,arms,metrics))
    for name,rows in [('annual',annual),('summary',summary),('paired',pairs),('windows',windows),('losses',deaths)]:
        save(out/(name+'.csv'),rows)
    keys=list(data[baseline,seeds[0],0])
    series={arm:{s:[[data[arm,s,y][k] for k in keys] for y in range(11)] for s in seeds} for arm in arms}
    bundle=dict(arms=arms,seeds=seeds,keys=keys,series=series,summary=summary,paired=pairs)
    if diagnostics:
        bundle['diagnostics']=diagnostics(windows,annual)
    (out/'series.js').write_text('const study='+json.dumps(bundle,separators=(',',':'),allow_nan=False)+';\n')
    print(len(annual),'censuses,',len(deaths),'hunger cases,',len(pairs),'paired estimates')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
