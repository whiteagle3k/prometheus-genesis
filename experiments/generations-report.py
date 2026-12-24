"""Validate and aggregate the three arms without another provider call."""
from collections import Counter
import csv
import json
from pathlib import Path
import random
from statistics import median
import sys

SEEDS = [6648,731,2089,3701,4943,5869,7949,8563,9437,10949,12011,13883]
HOURS = 365*24
T = [1,2,5,10,20,25,50,75,100,150,200]
METRICS = ['people','children','camps','occupied','withChildren','yearsLived','inhabitedYears','births','deaths',
           'hunger','invented','used','retained','active','lessons','between','phrases','shared']
EXTRA = ['expired','advised','reviews','spent','mixed','compoundUses','repairs','shortages',
         'generational','vertical','apprentices','forgotten','inferred','borrowed','mixedKnown','survivingTaught','crossTalk','crossUnderstood','forward','reverse']

def rows(path):
    return [json.loads(line) for line in path.read_text().splitlines()]

def compact(obj):
    return json.dumps(obj,separators=(',',':'),allow_nan=False)

def table(path, items):
    fields=list(dict.fromkeys(k for row in items for k in row))
    with path.open('w',newline='') as f:
        writer=csv.DictWriter(f, fieldnames=fields, lineterminator='\n')
        writer.writeheader()
        writer.writerows(items)

def census(root,out):
    data={}
    hashes=[]
    designs=[]
    choices=Counter()
    islands=[]
    for seed in SEEDS:
        for arm in 'ABC':
            path=root/f'{arm}-{seed}'
            entries=rows(path.with_suffix('.ndjson'))
            last=entries[-1]
            assert last['year']==200 or last['extinct'],(arm,seed,last['year'])
            final=json.loads(path.with_suffix('.end').read_text())
            assert final['hash']==last['hash'] and final['seed']==seed and final['arm']==arm
            assert len(final['designs'])==len(final['first'])==last['invented']
            for code,d in final['designs'].items():
                stats=final['stats'][code]
                event=final['first'][code]
                assert event['tech']==code
                designs.append(dict(arm=arm,seed=seed,design=code,task=d['task'],operations=' '.join(d['steps']),
                                    firstHour=event['at'],inventor=event['id'],camp=event['tribe'],
                                    firstUse=stats.get('firstUse',{}).get('at'),
                                    firstLesson=stats.get('firstLesson',{}).get('at'),
                                    uses=stats['uses'],lessons=stats['lessons'],discoveries=stats['discoveries']))
            assert sum(v['uses']>0 for v in final['stats'].values())==last['used']
            assert sum(v['lessons'] for v in final['stats'].values())==last['lessons']
            previous=Counter()
            for year,r in enumerate(entries):
                assert r['year']==year and r['arm']==arm and r['seed']==seed
                assert r['people']==72+r['births']-r['deaths'] and r['deaths']==sum(r['causes'].values())
                assert r['active']<=r['retained']<=r['invented']
                assert r['people']>=0 and r['camps']<=r['people']
                assert bool(r['extinct'])==(r['people']==0)
                assert r['elapsed']==(r['extinct'] or year*HOURS)
                if r['extinct']:
                    assert r is last and not r['people'] and (year-1)*HOURS < r['extinct']<=year*HOURS
                if arm!='C': assert r['teach']==r['learned']==0
                if arm!='A':
                    z=r['adaptive']
                    assert z['collected']==z['spent']+z['materials'],(seed,arm,year,z)
                    assert z['mixedKnown']<=r['retained']
                    assert z['crossUnderstood']<=z['crossTalk']
                for k in ('hours','births','deaths','invented','teach','learned','lessons','utterances','understood'):
                    assert r[k]>=previous[k]
                previous=r
                if r['hash']:hashes.append(dict(arm=arm,seed=seed,year=year,hour=r['elapsed'],hash=r['hash']))
            lastBirth=max((r['year'] for r,q in zip(entries[1:],entries) if r['births']>q['births']),default=None)
            islands.append(dict(arm=arm,seed=seed,yearsObserved=round(last['elapsed']/HOURS,4),
                                lastBirthYear=lastBirth,peakPopulation=max(r['people'] for r in entries),
                                peakKnowledge=max(r['retained'] for r in entries),generation=last['generation'],
                                **{k:last[k] for k in ('people','children','births','deaths','hunger',
                                                       'invented','used','retained','camps','lessons')}))
            if arm=='C':
                assert entries[0]['hash']==data[seed,'B',0]['hash']
                tape=dict(seed=seed,record=final['record'],hash=final['hash'],student=final['student'])
                assert sum(len(v) for v in tape['record'].values())==last['teach']>0
                for hour,decisions in tape['record'].items():
                    for who,v in decisions.items():
                        _,first,second,_,_=json.loads(v['signature'])
                        assert v['pick'] in (first,second) and .65<=v['confidence']<=1
                        role='camp' if who.startswith('c') else 'person'
                        choices[seed,role,first,second,v['pick']]+=1
                (out/f'C-{seed}.json').write_text(compact(tape)+'\n')
            for year in range(201):
                r=entries[min(year,len(entries)-1)]
                rec={k:v for k,v in r.items() if k not in ['adaptive','causes']}
                rec.update(year=year,occupied=int(r['people']>0),withChildren=int(r['children']>0),
                           yearsLived=round(r['hours']/HOURS,6),
                           inhabitedYears=round(r['elapsed']/HOURS,6),carried=int(year>=len(entries)),
                           causes=compact(r['causes']),**(r['adaptive'] or {}))
                data[seed,arm,year]=rec
        for year in range(201):
            active=[data[seed,a,year] for a in 'ABC' if data[seed,a,year]['people']]
            assert len({r['climate'] for r in active})<=1,(seed,year)
    table(out/'census.csv',list(data.values()))
    table(out/'checkpoints.csv',hashes)
    table(out/'designs.csv',designs)
    table(out/'islands.csv',islands)
    table(out/'choices.csv',[dict(seed=s,role=r,first=a,second=b,pick=p,count=n)
                             for (s,r,a,b,p),n in sorted(choices.items())])
    return data

def calls(root,out,data):
    manifest=[]
    sent=Counter()
    eligible=Counter()
    for path in (root/'queries').glob('*.receipt'):
        day=int(path.stem.split('-')[0][3:])
        reservation,result=rows(path)
        assert reservation['count']==result['count'] and result['model']=='gemini-decision-2'
        answers=result.get('answers',[])
        assert len(answers) in (0,result['count'])
        good=sum(v['confidence']>=.65 for v in answers)
        manifest.append(dict(day=day,count=result['count'],status=result.get('status',0),eligible=good,
                             returned=len(answers),tokens=result.get('tokens',0)))
        sent[day]+=result['count']
        eligible[day]+=good
    applied=Counter()
    training=[]
    for seed in SEEDS:
        obs=rows(root/f'advice-{seed}.ndjson')
        final=data[seed,'C',200]
        days=list(range(0,365,5))+[y*365+d for y in range(1,200) for d in [0,92,184,275]]
        assert [r['day'] for r in obs]==[day for day in days if day*24<final['elapsed']]
        assert sum(r['applied'] for r in obs)==final['teach']
        for r in obs:
            day=r['day']
            applied[day]+=r['applied']
            sent[day]-=r['queries']
            eligible[day]-=r['eligible']
            assert 0<=r['applied']<=r['eligible']<=r['queries']
        training.extend(obs)
    assert not any(sent.values()) and not any(eligible.values())
    table(out/'requests.csv',sorted(manifest,key=lambda x:x['day']))
    table(out/'training.csv',training)
    return dict(requests=len(manifest),success=sum(r['status']==200 for r in manifest),
                maxBatch=max(r['count'] for r in manifest),applied=sum(applied.values()),
                **{k:sum(r[k] for r in manifest) for k in ('count','eligible','returned','tokens')})

def contrasts(out,data):
    rng=random.Random(731)
    draws=[[rng.randrange(12) for _ in SEEDS]for _ in range(20000)]
    pairs=[]
    for year in T:
        for base,arm in ['AB','BC','AC']:
            for key in METRICS+(EXTRA if base=='B' else []):
                a,b=([data[s,k,year][key] for s in SEEDS] for k in (base,arm))
                dif=[j-i for i,j in zip(a,b)]
                low=high=''
                if year==200 and key in ('people','yearsLived','inhabitedYears','occupied','withChildren','hunger','retained','active'):
                    dist=sorted(sum(dif[i] for i in draw)/12 for draw in draws)
                    low,high=round(dist[500],4),round(dist[19499],4)
                pairs.append(dict(year=year,contrast=arm+'-'+base,metric=key,baseline=round(sum(a),3),
                                  treatment=round(sum(b),3),meanDelta=round(sum(dif)/12,4),median=round(median(dif),4),
                                  higher=sum(d>0 for d in dif),same=dif.count(0),lower=sum(d<0 for d in dif),
                                  low=low,high=high))
    table(out/'comparisons.csv',pairs)
    return pairs

def render(out,data,usage):
    fields=METRICS+['extinct','learned','teach','understood','utterances','generation']+EXTRA
    model=dict(seeds=SEEDS,usage=usage,series={
        a:{s:{k:[data[s,a,y].get(k) for y in range(201)] for k in fields if k in data[s,a,0]}
           for s in SEEDS} for a in 'ABC'})
    template=Path(__file__).with_name('generations.html').read_text()
    (out/'index.html').write_text(template.replace('/*DATA*/',compact(model)))

if __name__=='__main__':
    root,out=map(Path,sys.argv[1:])
    out.mkdir(exist_ok=True,parents=True)
    data=census(root,out)
    usage=calls(root,out,data)
    contrasts(out,data)
    render(out,data,usage)
    print(usage)
    for year in T:
        print(year,[[round(sum(data[s,a,year][k]for s in SEEDS),1)
                     for k in ('occupied','people','yearsLived','retained')]for a in 'ABC'])
