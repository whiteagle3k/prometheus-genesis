"""Audit field dressing, transport, meals and aid on the paired AF islands."""
import sys
from pathlib import Path

import bottlenecks as base
import trophic

arms = ['AF','AGyield','AGhaul','AGdiet','AGwolf','AGaid','AG']
fields = """liveKg animalKills humanYield humanField humanSpoiled humanFox cutOwn
collected carried deliveredKg transit stranded cutHours haulHours loads spill grossMeat
meatPrep pantryRot storedMeat meatWaste returnTrips extraPorters expeditionDepartures
shelters fieldNights expeditionLoads protein fat mixedDays proteinDays fatDays excessDays unusedProtein
annualFood annualMeat annualProtein annualHunger annualKills
attacks wolfLive wolfDays packDays packAdultDays wolfHours requests refused unavailable
aidLost aidSent aidReturning aidTrips aidCount missed helpDepartures helpReceived helpKcal""".split()
rates = {
    # numerator, exposure, conversion to reporting units
    'annualMeatPct':('annualMeat','annualFood',100),
    'annualProteinPct':('annualProtein','annualFood',100),
    'yieldPct':('humanYield','liveKg',100),
    'cutPct':('cutOwn','humanYield',100),
    'haulPct':('deliveredKg','collected',100),
    'mealPct':('eatenMeat','grossMeat',100),
    'proteinPct':('protein','kcal',100),
    'fatPct':('fat','kcal',100),
    'lowProtein':('proteinDays','mixedDays',100),
    'lowFat':('fatDays','mixedDays',100),
    'highProtein':('excessDays','mixedDays',100),
    'attackPct':('wolfKills','attacks',100),
    'perPack':('wolfKills','packDays',1),
    'perWolf':('wolfGame','wolfHours',24),
    'dailyKg':('wolfMeat','wolfHours',24),
    'dailyEnergy':('wolfIntake','wolfHours',24),
    'aidPct':('aidCount','aidTrips',100)
}
metrics = trophic.metrics + list(rates) + """humanYield cutOwn humanSpoiled deliveredKg
eatenMeat meatPrep pantryRot aidCount aidKcal annualHunger annualKills""".split()


def supplement(folder, rows, events):
    trophic.supplement(folder,rows,events)
    for year,r in enumerate(rows):
        for name,key in [('Food','kcal'),('Meat','eatenMeat'),('Protein','protein'),
                         ('Hunger','hunger'),('Kills','animalKills')]:
            r['annual'+name]=r[key]-rows[year-1][key] if year else 0
            assert r['annual'+name]>=0
        if r['arm'] in ('AF','AGyield','AGwolf'):
            for k in ('expeditionDepartures','shelters','fieldNights','expeditionLoads','unusedProtein'):
                r.setdefault(k,0)
        assert r['animalKills']==r['kills']
        assert r['humanYield']==sum(r[k] for k in ['humanField','humanFox','humanToWolf','humanSpoiled','cutOwn'])
        assert r['collected']==r['carried']+r['deliveredKg']+r['transit']+r['stranded']
        assert r['grossMeat']==r['meat']+r['spill']
        assert r['meat']==r['storedMeat']+r['meatWaste']+r['meatRot']+r['eatenMeat']
        assert r['meatWaste']>=r['meatPrep']+r['pantryRot']
        assert r['aidSent']==r['aidLost']+r['aidKcal']+r['aidReturning']
        assert r['aidReturning']>=0
        assert r['helpKcal']<=r['aidKcal'] and r['helpReceived']<=r['helpDepartures']


def summary(rows,y):
    d=trophic.summary(rows,y)
    for k in fields:
        d[k]=sum(r[k] for r in rows)
    d['otherWaste']=d['meatWaste']-d['meatPrep']-d['pantryRot']
    d['wolfMeat']=d['wolfToWolf']+d['scavengedKg']
    d['wolfGame']=d['deer_wolf']+d['boar_wolf']
    d['otherCuts']=d['collected']-d['cutOwn']
    for name,(num,den,unit) in rates.items():
        d[name]=base.ratio(d[num],d[den],unit)
    return d


def diagnostics(windows,annual,variants=arms):
    """Match the final 30 days to a full window near the same season a year earlier."""
    result={}
    for arm in variants:
        subset={}
        for seed in base.seeds:
            end=next(r['wolfEndHour'] for r in annual
                     if r['arm']==arm and r['seed']==seed and r['year']==10)
            if not end:
                continue
            data=[r for r in windows if r['arm']==arm and r['seed']==seed]
            final=data[-1]
            target=end-base.year_hours
            prior=min(data,key=lambda r:abs(r['end']-target))
            if abs(prior['end']-target)>360:
                continue
            assert final['end']==end and final['final'] and prior['end']%720==0
            subset[seed]=[prior,final]
        result[arm]=subset
    return result


if __name__=='__main__':
    base.build(Path(sys.argv[1]),Path(sys.argv[2]),arms=arms,metrics=metrics,
               summary_fn=summary,supplement=supplement,diagnostics=diagnostics)
