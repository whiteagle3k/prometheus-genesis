"""Reproduce the V vs X casebook with controls for people and seasonal timing."""
import csv
import random
import statistics
import json
import sys
from pathlib import Path
from paired_islands import seeds, save, year_hours
from winter_diet_report import audit, publish, root, years
from shortfall_report import histories, measures as previous, extra

arms = ('V', 'X')
pairs = {m: ((m,'V'),(m,'X')) for m in ['settled','wild']}
variants = [key for contrast in pairs.values() for key in contrast]
interactions = ('largeStrikes largeKills largeKg dugHours aidTrips aidCount aidKcal '
                'stays guests arrived otherMilk allMilk').split()
food = interactions + 'fishGrams driveGrams barriers trapCatch driveCatch drives crop3 crop10 crop12 plant'.split()


def measures(rows,year):
    d = previous(rows,year)
    def total(k):
        return sum(r[k] for r in rows)
    def ratio(a,b,scale=100):
        return scale*total(a)/total(b) if total(b) else None
    if rows[0]['mode']=='settled':
        for k in food:
            d[k]=total(k)
        d.update(kgPerHour=ratio('fishGrams','bankHours',.001),
                 driveKgPerHour=ratio('driveGrams','drives',.0005),
                 otherMilkShare=ratio('otherMilk','allMilk'),
                 largeSuccess=ratio('largeKills','largeStrikes'),
                 rootShare=100*sum(total(k) for k in ('crop3','crop10','crop12'))/total('plant'),
                 aidDaily=ratio('aidKcal','hours',24))
        if rows[0]['arm'] in ('X','Y','Xtime','Xbudget'):
            for k in 'runFish checks earlyTrips nursingMatches milkVisits digExpense rootPrep'.split():
                d[k]=total(k)
    if rows[0]['arm'] in ('X','Y','Xtime','Xbudget'):
        for k in ['trailTurns','packSignals','heldTargets']:
            d[k]=total(k)
    return d


def controls(data,folder):
    for seed in seeds:
        records = (folder/f'control-{seed}.jsonl').read_text().splitlines()
        assert len(records)==years+1
        for year,line in enumerate(records):
            replay=json.loads(line)
            row=data['settled','V',seed,year]
            assert replay['year']==year
            if row['hash']:
                assert row['hash']==replay['hash'],(seed,year)
            row.update({k:replay[k] for k in interactions})
            row.update(fishGrams=row['caught']*187.5,driveGrams=row['driveCatch']*187.5)
    for (mode,arm,seed,y),r in data.items():
        if mode=='wild':
            for k in food:
                r.setdefault(k,0)
        assert r['largeKills']<=r['largeStrikes'] and r['largeKills']<=r['kills']
        assert r['aidCount']<=r['aidTrips'] and r['otherMilk']<=r['allMilk']
        assert r['fishGrams']==187.5*r['caught']+82.5*r.get('runFish',0)
        assert r['driveGrams']<=r['fishGrams']


def windows(data,folder,out,variants=variants):
    all_windows, selected=[],[]
    with (root/'docs/shortfalls/last-wolves.csv').open() as f:
        baseline={int(r['seed']):r for r in csv.DictReader(f) if r['arm']=='V'}
    for mode,arm in variants:
        for seed in seeds:
            run=data[mode,arm,seed,years]
            records=json.loads((folder/f'{arm}-{mode}-{seed}.ndjson.wolves').read_text())
            last=records[-1]
            assert last['end']==(run['wolfEndHour'] or years*year_hours)
            assert all(r['end']==720*(i+1) for i,r in enumerate(records[:-1]))
            if mode=='wild' and arm=='V':
                for key,prev in [('hours','observations'),('medium','mediumInRange'),('boar','boarInRange'),
                                 ('pigs','initialBoar'),('solo','solo'),('attacks','attacks'),('kills','kills')]:
                    assert last[key]==int(baseline[seed][prev]),(seed,key)
            for r in records:
                assert r['medium']<=r['boar']<=r['hours'] and r['solo']<=r['hours']
                assert r['spent']>0
                r.update(coverage=100*r['intake']/r['spent'],visible=100*r['boar']/r['hours'],
                         preferred=100*r['medium']/r['hours'],alone=100*r['solo']/r['hours'],
                         killsPer1000=1000*r['kills']/r['hours'])
                all_windows.append(dict(mode=mode,arm=arm,seed=seed,terminal=r is last,**r))
            # Compare final month with non-overlapping periods. Take the nearest
            # 30-day block one year earlier regardless of its success.
            prior=[r for r in records if r['end']<=last['end']-720]
            success=[r for r in prior if r['coverage']>=100]
            seasonal=[r for r in prior if abs(last['end']-r['end']-year_hours)<=360]
            for label,items in [('priorYear',seasonal),('lastSurplus',success),('final',[last])]:
                if items:
                    selected.append(dict(mode=mode,arm=arm,seed=seed,window=label,**items[-1]))
    save(out/'windows.csv',all_windows)
    save(out/'comparison.csv',selected)
    return selected


def ablation(data,folder,out):
    # Post-hoc diagnostic only. The first three years of V and X are read
    # directly from the main comparison and are never treated as new trials.
    rng=random.Random(731)
    draws=[[rng.randrange(len(seeds)) for _ in seeds] for _ in range(10000)]
    rows,results=[],[]
    for seed in seeds:
        raw=(folder/f'Xroots-settled-{seed}.ndjson').read_text().splitlines()
        assert len(raw)==4
        for y,line in enumerate(raw):
            r=json.loads(line)
            assert (r['seed'],r['arm'],r['mode'],r['year'])==(seed,'Xroots','settled',y)
            assert r['digExpense']==r['rootPrep']==0
            assert r['people']==72+r['births']-r['deaths']
            if not y:
                base=data['settled','X',seed,0]
                assert all(v==base[k] for k,v in r.items() if k not in ('hash','arm'))
            rows.append(r)
    save(out/'roots.csv',rows)
    for y in (1,2,3):
        groups={a:[data['settled',a,s,y] for s in seeds] for a in arms}
        groups['Xroots']=[r for r in rows if r['year']==y]
        for a,b in [('V','X'),('V','Xroots'),('Xroots','X')]:
            left,right=groups[a],groups[b]
            for k in ('people','hunger','youngHunger','winter','hungerRate','plantNet','plantShare','aidCount'):
                diff=[measures([r],y)[k]-measures([l],y)[k] for l,r in zip(left,right)]
                boot=sorted(sum(diff[i] for i in take)/len(seeds) for take in draws)
                results.append(dict(year=y,metric=k,A=a,B=b,left=measures(left,y)[k],right=measures(right,y)[k],
                                    mean=statistics.mean(diff),low=boot[250],high=boot[9749],
                                    lower=sum(x<0 for x in diff),equal=diff.count(0),higher=sum(x>0 for x in diff)))
    save(out/'root-pairs.csv',results)


def build(folder,out):
    data=audit(folder,variants,'V','shortfalls')
    out.mkdir(parents=True,exist_ok=True)
    controls(data,folder)
    ablation(data,folder,out)
    selected=windows(data,folder,out)
    cases=histories(data,folder,out,arms)
    publish(data,out,variants,measures,pairs,extra+food,cases)
    with (out/'series.js').open('a') as f:
        f.write('trial.windows='+json.dumps(selected,separators=(',',':'))+';\n')
    print(len(data),'records,',len(cases),'histories')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
