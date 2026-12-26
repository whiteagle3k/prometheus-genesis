"""Follow completed juvenile cohorts and both predators on the AE islands."""
import csv
import sys
from pathlib import Path

import bottlenecks as base
from paired_islands import year_hours as year

arms = ['AE', 'AFcache', 'AFherd', 'AFpressure', 'AFprey', 'AFdiet', 'AF']
switches = """priorityDraws rootDraw herdDays pressurePass adultHareTries adultHareKills
scavengeLegs dietUpdates""".split()
causes = ['human', 'wolf', 'food', 'age', 'orphan']
fields = switches + """leanWeek nearPlants nearHelp springDeaths summerDeaths autumnDeaths
boarBorn boar_human boar_wolf boar_food boar_age boar_orphan hare
humanToWolf naturalToWolf foxToWolf wolfToWolf carcassKg wolfToHuman wolfRot meat_hours meat_cost plant_hours plant_cost
eatenPlants eatenMeat plant_field meat_field deerAttempts boarAttempts""".split()
metrics = base.metrics + """leanWeek nearPlants nearHelp springDeaths summerDeaths autumnDeaths
deerBorn boarBorn boar boar_human boar_wolf lostPercent
calfSurvival pigletSurvival ungulateTake scavengedKg plantShare meatShare workNet
deerTake deerBalance plantNet meatNet rootRot""".split()


def supplement(folder, rows, events=None):
    """Year n includes only births in years 1 through n-1, all followed for 365 days."""
    arm, seed = rows[0]['arm'], rows[0]['seed']
    path = folder / f'{arm}-settled-{seed}.ndjson.herd'
    for event in events or []:
        site=event['days'][-1]['state']
        event['diagnostics']=dict(plantKm=site['plantKm'],gameKm=site['gameKm'],fishKm=site['fishKm'],
                                  donorKm=site['donorKm'],donorDays=site['donorDays'],
                                  couriers=site['couriers'],campKm=site['km'],travel=int(site['travel']),
                                  wound=int(site['wound']),ill=int(site['ill']),stamina=site['stamina'])
    young = {'deer': [], 'boar': []}
    seen = set()
    with path.open() as f:
        for hour, uid, kind, age, season, cause in csv.reader(f):
            assert uid not in seen and cause in causes
            seen.add(uid)
            born = int(hour) - int(age)
            if born > 0 and int(age) < year:
                young[kind].append((born, cause))
    for y, row in enumerate(rows):
        cases=[e for e in events or [] if e['elapsed']<=y*year]
        row['leanWeek']=sum(all(d.get('state',{}).get('days')==0 for d in e['days'][-7:])
                            and len(e['days'])>=7 for e in cases)
        row['nearPlants']=sum(e['diagnostics']['plantKm'] is not None and
                              e['diagnostics']['plantKm']<=3 for e in cases)
        row['nearHelp']=sum(e['diagnostics']['donorKm'] is not None and
                            e['diagnostics']['donorKm']<=10 for e in cases)
        row['summerDeaths']=sum(e['season']==1 for e in cases)
        row['autumnDeaths']=sum(e['season']==2 for e in cases)
        row['springDeaths']=sum(e['season']==0 for e in cases)
        if events is not None:
            assert len(cases)==row['hunger']==row['springDeaths']+row['summerDeaths']+row['autumnDeaths']+row['winter']
        if arm == 'AE':
            row.update(dict.fromkeys(switches, 0))
        assert row['adultHareKills'] <= row['adultHareTries']
        for kind, initial, name in [('deer', 294, 'calf'), ('boar', 315, 'piglet')]:
            assert row[kind] == initial + row[kind+'Born'] - sum(row[kind+'_'+c] for c in causes)
            eligible = rows[max(0, y-1)][kind+'Born']
            deaths = [c for born,c in young[kind] if born <= (y-1)*year]
            assert len(deaths) <= eligible
            row[name+'Cohort'] = eligible
            row[name+'Alive'] = eligible-len(deaths)
            for c in causes:
                row[name+'_'+c] = deaths.count(c)


def summary(rows, y):
    d = base.summarise(rows, y)
    for k in fields:
        d[k] = sum(r[k] for r in rows)
    for group,indices in [('roots',[3,10,12]), ('nuts',[5,8,14]), ('seeds',[13])]:
        d[group+'Delivered'] = sum(r['crop'+str(i)] for r in rows for i in indices)
    d['otherDelivered'] = d['plant']-sum(d[key+'Delivered'] for key in ['roots','nuts','seeds'])
    assert d['otherDelivered']>=0
    assert d['carcassKg']>=d['wolfToWolf']+d['wolfToHuman']+d['wolfRot']
    for name in ['calf','piglet']:
        for k in ['Cohort','Alive']+['_'+c for c in causes]:
            d[name+k] = sum(r[name+k] for r in rows)
        d[name+'Survival'] = base.ratio(d[name+'Alive'], d[name+'Cohort'], 100)
    d['deerTake'] = d['deer_human'] + d['deer_wolf']
    d['deerBalance'] = d['deerBorn'] - d['deerTake']
    d['ungulateTake'] = d['deerTake'] + d['boar_human'] + d['boar_wolf']
    d['scavengedKg'] = d['humanToWolf'] + d['naturalToWolf'] + d['foxToWolf']
    d['plantShare'] = base.ratio(d['eatenPlants'], d['kcal'], 100)
    d['meatShare'] = base.ratio(d['eatenMeat'], d['kcal'], 100)
    net = hours = 0
    for food in ['plant','meat','fish']:
        value = d[food] + d.get(food+'_field', 0) - d[food+'_cost']
        h = d[food+'_hours']
        d[food+'Net'] = base.ratio(value, h)
        net += value
        hours += h
    d['workNet'] = base.ratio(net, hours)
    return d


if __name__ == '__main__':
    base.build(Path(sys.argv[1]), Path(sys.argv[2]), arms=arms, metrics=metrics,
               summary_fn=summary, supplement=supplement)
