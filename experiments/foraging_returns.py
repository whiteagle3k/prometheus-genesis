"""X/Y paired returns, a timing-only diagnostic and wildlife replay checks."""
import json
import random
import statistics
import sys
from pathlib import Path
from paired_islands import seeds, save
from winter_diet_report import audit, publish, years
from shortfall_report import histories, extra
from food_access_report import measures as previous, food, windows

arms = ('X', 'Y')
pairs = {m: ((m,'X'),(m,'Y')) for m in ['settled','wild']}
variants = [key for contrast in pairs.values() for key in contrast]


def measures(rows, year):
    d = previous(rows, year)
    def total(k):
        return sum(r[k] for r in rows)
    def ratio(a,b,scale=100):
        return scale*total(a)/total(b) if total(b) else None
    if rows[0]['mode']=='settled':
        d.update(digDaily=ratio('digExpense','hours',24),
                 meatShare=ratio('eatenMeat','kcal'),fishShare=ratio('eatenFish','kcal'),
                 fishKm=total('fish_km'),fishLoss=ratio('fish_losses','fish_outings'),
                 fishYield=ratio('fishGrams','fish_hours',.001),
                 fishKcalHome=ratio('fish','troutKcal'),meatKcal=total('meat'),
                 deliveredMeatDaily=ratio('meat','hours',24),deliveredFishDaily=ratio('fish','hours',24),
                 fishKcal=total('fish'),troutKcal=total('troutKcal'),
                 infantDeaths=total('infantDeaths'),stockedDeaths=total('stockedDeaths'))
        if rows[0]['arm']=='Y':
            for k in ('missedMilk','careChanges','careFeeds','recalls','proteinHunts','repeatCasts','returnGrams'):
                d[k]=total(k)
            d['activeDig']=ratio('digTicks','dugHours',25)
    else:
        d['springShare']=ratio('springBirths','piglets')
        d['inRange']=ratio('nearby','wolfDays')
        d['visible']=ratio('visible','wolfDays')
        d['mediumPerDay']=ratio('preferred','samples',1)
    if rows[0]['arm']=='Y':
        d.update(scouts=total('scouts'),reroutes=total('reroutes'))
    return d


def wildlife(data,folder,out):
    records=[]
    for arm in arms:
        for seed in seeds:
            log=json.loads((folder/f'{arm}-{seed}.calendar').read_text())
            assert len(log['hashes'])==11 and len(log['samples'])==120
            records.extend(log['samples'])
            cumulative=dict(springBirths=0,nearby=0,visible=0,preferred=0,wolfDays=0,samples=0)
            births=0
            for y,h in enumerate(log['hashes']):
                r=data['wild',arm,seed,y]
                if r['hash']:
                    assert h==r['hash'],(arm,seed,y)
                if y:
                    block=log['samples'][12*(y-1):12*y]
                    assert sum(m['days'] for m in block)==365
                    for i,m in enumerate(block):
                        assert (m['arm'],m['seed'],m['year'],m['month'])==(arm,seed,y,i+1)
                        assert m['visible']<=m['nearby']<=m['wolves']
                        assert m['preferred']<=m['boar']
                        births+=m['born']
                        if 3<=m['month']<=5:
                            cumulative['springBirths']+=m['born']
                        for k in ('nearby','visible','preferred'):
                            cumulative[k]+=m[k]
                        cumulative['samples']+=m['days']
                        cumulative['wolfDays']+=m['wolves']
                assert births==r['piglets']
                if arm=='Y':
                    assert r['springBirths']==cumulative['springBirths']
                r.update(cumulative)
    save(out/'calendar.csv',records)
    return records


def timing(data,folder,out):
    rows=[]
    for arm in ['Xtime','Xbudget']:
        for seed in seeds:
            raw=(folder/f'{arm}-settled-{seed}.ndjson').read_text().splitlines()
            assert len(raw)==4
            for y,line in enumerate(raw):
                r=json.loads(line)
                assert (r['seed'],r['arm'],r['mode'],r['year'])==(seed,arm,'settled',y)
                assert r['people']==72+r['births']-r['deaths']
                assert r['adultTicks']<=r['digTicks']<=4*r['dugHours']
                if not y:
                    base=data['settled','X',seed,0]
                    assert all(r[k]==v for k,v in base.items() if k not in ('arm','hash','infantDeaths','stockedDeaths'))
                rows.append(r)
    save(out/'timing.csv',rows)
    rng=random.Random(731)
    draws=[[rng.randrange(len(seeds)) for _ in seeds] for _ in range(10000)]
    pairs=[]
    for y in range(1,4):
        groups={a:[data['settled',a,s,y] for s in seeds] for a in arms}
        for arm in ['Xtime','Xbudget']:
            groups[arm]=[r for r in rows if r['year']==y and r['arm']==arm]
        def metrics(g):
            d=previous(g,y)
            d['digDaily']=24*d['digExpense']/sum(r['hours'] for r in g)
            return d
        for a,b in [('X','Xtime'),('Xtime','Y'),('Xtime','Xbudget'),('X','Xbudget'),('X','Y')]:
            left,right=groups[a],groups[b]
            comparisons=[(metrics([l]),metrics([r])) for l,r in zip(left,right)]
            for k in ('people','hunger','youngHunger','hungerRate','plantNet','digDaily'):
                diff=[r[k]-l[k] for l,r in comparisons]
                boot=sorted(sum(diff[i] for i in take)/len(seeds) for take in draws)
                pairs.append(dict(year=y,metric=k,A=a,B=b,left=metrics(left)[k],right=metrics(right)[k],
                                  mean=statistics.mean(diff),low=boot[250],high=boot[9749],
                                  lower=sum(x<0 for x in diff),equal=diff.count(0),higher=sum(x>0 for x in diff)))
    save(out/'timing-pairs.csv',pairs)
    return rows


def build(folder,out):
    data=audit(folder,variants,'X','food-access',food)
    out.mkdir(parents=True,exist_ok=True)
    review=json.loads((folder/'review.json').read_text())
    retry=json.loads((folder/'retry.json').read_text())
    for y,h in enumerate(review['hashes']):
        check=data['settled','Y',13883,y]['hash']
        if check:
            assert h==check
    assert review['died']==48781 and review['rows'][-1]['hour']==48780
    assert retry['hashes'][:6]==review['hashes'][:6]
    assert [r for r in retry['rows'] if r['hour']<=48480]==[r for r in review['rows'] if r['hour']<=48480]
    observed=[]
    for label,trace in [('Y',review),('retry',retry)]:
        for i,r in enumerate(trace['rows']):
            assert r['hour']==46098+i and 0<=r['released']<=r['received']<=30
            assert 0<=r['milkUsed']<=30
            observed.append(dict(arm=label,**r))
    save(out/'nursing.csv',observed)
    records=wildlife(data,folder,out)
    selected=windows(data,folder,out,variants)
    cases=histories(data,folder,out,arms)
    for (mode,arm,seed,y),r in data.items():
        assert r['fishGrams']==187.5*r['caught']+82.5*r['runFish']
        assert r['largeKills']<=r['largeStrikes'] and r['otherMilk']<=r['allMilk']
        if arm=='Y':
            assert r['adultTicks']<=r['digTicks']<=4*r['dugHours']
            assert r['reroutes']<=r['scouts'] and r['returnGrams']<=r['fishGrams']
        group=[c for c in cases if mode=='settled' and c[:2]==[arm,seed] and c[2]<=y]
        r['infantDeaths']=sum(c[4]==0 for c in group)
        r['stockedDeaths']=sum(c[7]+c[8]>0 for c in group)
        assert len(group)==r['hunger']
    timed=timing(data,folder,out)
    publish(data,out,variants,measures,pairs,extra+food+['digExpense','stockedDeaths','infantDeaths'],cases)
    with (out/'series.js').open('a') as f:
        for key,items in [('windows',selected),('calendar',records),('timing',[
            {k:r[k] for k in ('arm','seed','year','hunger','people')} for r in timed])]:
            f.write('trial.'+key+'='+json.dumps(items,separators=(',',':'))+';\n')
    print(len(data),'records,',len(cases),'histories,',len(records),'island-months')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
