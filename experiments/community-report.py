"""Paired community trials, read only. No imports from the provider client."""
from pathlib import Path
import csv
import json
import random
import runpy
import sys
from statistics import median
from collections import Counter

previous=runpy.run_path(str(Path(__file__).with_name('generations-report.py')))
SEEDS,HOURS,rows,table,compact=[previous[k] for k in ('SEEDS','HOURS','rows','table','compact')]
ARCHIVE=Path(__file__).resolve().parents[1]/'docs'/'generations'
ARMS='BCDE'
COMMON=['people','children','occupied','withChildren','yearsLived','inhabitedYears','births','deaths',
        'hunger','hunts','camps','retained','invented','lessons','teach','learned','used','between',
        'phrases','shared','utterances','understood','generational','inferred','borrowed']
SURVEY=['weeks','women','waiting','strained','noMatch','awayOnly','noBond','far','near',
        'emptyWeeks','residentWeeks','separatedWeeks','intervals','months','aidTrips','delivered',
        'deliveries','raids','visits','refused','cacheAid','gifts','trades']
NEW=['strike','track','retreat','scoutOverrides','scoutTeacher','promises','returnedAid',
     'brokenTies','emergencyTrips','cacheReports','routes','hazards','stories','storyVisits',
     'repeatVisits','visitingPairs','laterConceptions','otherCamp','conceptions',
     'weekReviews','monthReviews','policyPicks','policyChanges','adviceReviewed']


def archive():
    with (ARCHIVE/'census.csv').open() as f:
        return {(r['arm'],int(r['seed']),int(r['year'])):r for r in csv.DictReader(f) if r['arm'] in 'BC'}


def validate(root,out):
    old=archive()
    data={}
    summaries=[]
    cases=[]
    examples=json.loads((ARCHIVE.parents[1]/'src'/'scoutRecords.json').read_text())
    for seed in SEEDS:
        for arm in ARMS:
            if arm=='B':
                entries=[old[arm,seed,y] for y in range(201) if old[arm,seed,y]['carried']=='0']
                entries=[{k:(r[k] if k=='hash' else int(r[k] or 0)) for k in
                          ['elapsed','extinct','hours','generation','year','climate','hash']+
                          [k for k in COMMON if k not in ['inhabitedYears','yearsLived']]} for r in entries]
            else:
                entries=rows(root/f'{arm}-{seed}.ndjson')
                final=json.loads((root/f'{arm}-{seed}.end').read_text())
                assert final['hash']==entries[-1]['hash'] and final['arm']==arm and final['seed']==seed
                assert len(final['designs'])==len(final['first'])==entries[-1]['invented']
                assert sum(v['uses']>0 for v in final['stats'].values())==entries[-1]['used']
                assert sum(v['lessons'] for v in final['stats'].values())==entries[-1]['lessons']
                for r in entries:
                    assert r['arm']==arm and r['seed']==seed
                    assert r['women']==sum(r[k] for k in ['waiting','strained','noMatch','awayOnly','noBond','far','near'])
                    assert r['separatedWeeks']<=r['emptyWeeks']<=r['residentWeeks']
                    assert r['weeks']==r['elapsed']//168
                    z=r['adaptive']
                    for field in ('generational','inferred','borrowed'):
                        r[field]=z[field]
                    assert z['collected']==z['materials']+z['spent']
                    assert sum(r['causes'].values())==r['deaths']
                    if arm=='C':
                        source=old[arm,seed,r['year']]
                        for key in ['people','hours','elapsed','births','deaths','hunger','teach','learned','retained','climate']:
                            assert r[key]==int(source[key]),(key,seed,r['year'])
                        assert (r['hash'] or '')==source['hash']
                    else:
                        assert r['scoutTeacher']<=r['teach'] and r['scoutOverrides']<=r['scoutTeacher']
                        assert r['policyChanges']<=r['policyPicks']
                        assert r['monthReviews']<=r['weekReviews']
                        if arm=='D':assert r['learned']==r['teach']==0
                if arm=='E':
                    assert data['D',seed,0]['hash']==entries[0]['hash']
                    assert sum(map(len,final['record'].values()))==entries[-1]['teach']
                    tape={k:final[k] for k in ('seed','hash','record','student')}
                    if str(seed) in examples:
                        assert {k:v for k,v in tape['record'].items() if int(k)<=32}==examples[str(seed)]
                    count=0
                    for hour,items in tape['record'].items():
                        for actor,choice in items.items():
                            assert .65<=choice['confidence']<=1
                            if not actor.startswith('s'):continue
                            _,options,facts,*_=json.loads(choice['signature'])
                            assert choice['pick'] in options
                            count+=1
                            cases.append(dict(seed=seed,hour=int(hour),actor=int(actor[1:]),pick=choice['pick'],
                                              confidence=choice['confidence'],**facts))
                    assert count==entries[-1]['scoutTeacher']
                    (out/f'E-{seed}.json').write_text(compact(tape)+'\n')
            last=entries[-1]
            assert last['year']==200 or last['extinct']
            last_birth=0
            for y in range(201):
                r=entries[min(y,len(entries)-1)]
                if y<len(entries):
                    assert y==r['year'] and r['elapsed']==(r['extinct'] or y*HOURS)
                    assert bool(r['extinct'])==(r['people']==0)
                    assert r['people']==72+r['births']-r['deaths']
                    if r['extinct']:assert r is last and (y-1)*HOURS<r['extinct']<=y*HOURS
                    if y and r['births']>entries[y-1]['births']:last_birth=y
                base=dict(arm=arm,seed=seed,year=y,elapsed=r['elapsed'],carried=int(y>=len(entries)),
                          hours=r['hours'],yearsLived=round(r['hours']/HOURS,6),
                          inhabitedYears=round(r['elapsed']/HOURS,6),occupied=int(r['people']>0),
                          withChildren=int(r['children']>0),generation=r['generation'],
                          climate=r['climate'],hash=(r['hash'] or '') if y<len(entries) else '')
                base.update({k:r[k] for k in COMMON+SURVEY+NEW if k in r and k not in base})
                data[arm,seed,y]=base
            summaries.append(dict(lastBirthYear=last_birth,**data[arm,seed,200]))
        for y in range(201):
            assert len({data[a,seed,y]['climate']for a in ARMS if data[a,seed,y]['people']})<=1
    table(out/'islands.csv',summaries)
    table(out/'census.csv',list(data.values()))
    return data,cases


def reports(root,out,data,cases):
    calls=[]
    individual={}
    scheduled=Counter()
    panels=Counter()
    for path in sorted(root.glob('**/queries/*.receipt')):
        reservation,response=rows(path)
        key,offset=path.stem[3:].split('-')
        count=response['count']
        assert count==reservation['count'] and response['model']=='gemini-decision-2'
        answers=response.get('answers',[])
        assert len(answers) in (0,count)
        questions=json.loads(path.with_name('day'+key+'.json').read_text())[int(offset):int(offset)+count]
        assert len(questions)==count
        direct='h' in key
        day=int(key.split('h')[1])-9 if direct else int(key)*24
        seed,hour=map(int,key.split('h')) if direct else (None,None)
        high=sum(a['confidence']>=.65 for a in answers)
        if direct:
            assert count==1 and questions[0]['role']=='scout'
            individual[seed,hour]=(high,answers[0] if answers else None)
        else:
            scheduled[int(key)]+=count
            for q,a in zip(questions,answers):
                if q['role']=='scout' and a['confidence']>=.65:
                    panels[int(key),compact(q['facts']),a['pick'],a['confidence']]+=1
        boar=Counter()
        for q,a in zip(questions,answers):
            if q['role']=='scout' and q['facts']['prey']=='Wild boar':
                boar[a['pick']]+=1
                if a['confidence']>=.65:
                    boar[a['pick']+'Eligible']+=1
        calls.append(dict(kind='individual' if direct else 'panel',seed=seed,hour=hour,day=day//24,
                          count=count,status=response.get('status',0),tokens=response.get('tokens',0),
                          returned=len(answers),eligible=high,
                          **{'boar'+k[0].upper()+k[1:]:boar[k] for k in
                             ('track','strike','retreat','trackEligible','strikeEligible','retreatEligible')},
                          scoutQuestions=sum(q['role']=='scout' for q in questions),
                          scoutEligible=sum(q['role']=='scout' and a['confidence']>=.65 for q,a in zip(questions,answers))))
    days=list(range(0,365,5))+[y*365+d for y in range(1,200) for d in [0,92,184,275]]
    for s in SEEDS:
        obs=rows(root/f'advice-{s}.ndjson')
        last=data['E',s,200]
        assert [r['day'] for r in obs]==[day for day in days if day*24<last['elapsed']]
        for r in obs:
            scheduled[r['day']]-=r['queries']
            assert 0<=r['applied']<=r['eligible']<=r['queries']
        direct=sum(v[0]for (seed,_),v in individual.items()if seed==s)
        assert sum(r['applied'] for r in obs)+direct==last['teach']
    assert not any(scheduled.values())
    for case in cases:
        key=case['seed'],case['hour']
        if key in individual:
            good,answer=individual[key]
            assert good and answer['pick']==case['pick'] and answer['confidence']==case['confidence']
        else:
            facts={k:v for k,v in case.items() if k not in ('seed','hour','actor','pick','confidence')}
            k=((case['hour']-9)//24,compact(facts),case['pick'],case['confidence'])
            assert panels[k]>0,k
            panels[k]-=1
        case['kind']='individual' if key in individual else 'panel'
    assert sum(x['kind']=='individual' for x in cases)==sum(v[0]for v in individual.values())
    table(out/'encounters.csv',cases)
    table(out/'requests.csv',calls)
    early=[c for c in calls if c['day']<365*20]
    assert sum(c['boarTrack'] for c in early)==669 and sum(c['boarTrackEligible'] for c in early)==0
    assert sum(c['boarStrike']+c['boarTrack']+c['boarRetreat'] for c in early)==2970
    return dict(requests=len(calls),ok=sum(r['status']==200 for r in calls),individual=len(individual),
                used=sum(data['E',s,200]['teach'] for s in SEEDS),
                fieldUsed=sum(v[0]for v in individual.values()),
                **{k:sum(r[k]for r in calls)for k in ('count','tokens','returned','eligible','scoutQuestions','scoutEligible')})


def branches(path,out,cases):
    expected={(c['seed'],c['hour'],c['actor']):c for c in cases if c['hour']<=20*HOURS+8}
    pairs=[]
    for s in SEEDS:
        for r in rows(path/f'{s}.ndjson'):
            assert r['seed']==s
            c=expected.pop((s,r['hour'],r['actor']))
            assert r['advised']==c['pick'] and r['withheld'] in ('strike','track','retreat')
            for field in ('advised','withheld'):
                assert r[field+'SpeciesWound']<=r[field+'Wound']
                assert r[field+'SpeciesHunt']<=r[field+'Hunt']
            pairs.append(dict(**r,kind=c['kind'],prey=c['prey']))
    assert not expected
    table(out/'branches.csv',pairs)
    boar=[r for r in pairs if r['prey']=='Wild boar']
    counts={tag+metric:sum(p[tag+metric] for p in boar) for tag in ('advised','withheld')
            for metric in ('SpeciesWound','SpeciesHunt')}
    return dict(n=len(pairs),boar=counts,changed=sum(p['advised']!=p['withheld'] for p in pairs),
                direct=sum(p['kind']=='individual' for p in pairs),
                directChanged=sum(p['kind']=='individual' and p['advised']!=p['withheld'] for p in pairs),
                **{tag+metric:sum(p[tag+metric] for p in pairs)
                   for tag in ('advised','withheld') for metric in ('Wound','Hunt','Death')})


def periods(out,data):
    bins=[]
    for arm in ARMS:
        for x,y in [(0,5),(5,20),(20,50),(50,75),(75,100),(100,150),(150,200)]:
            def delta(k):
                return sum(data[arm,s,y][k]-data[arm,s,x][k] for s in SEEDS)
            lived=delta('hours')/HOURS
            d=dict(arm=arm,start=x,end=y,personYears=round(lived,3),
                   residents=sum(data[arm,s,y]['people'] for s in SEEDS),
                   children=sum(data[arm,s,y]['children'] for s in SEEDS))
            for k in ('births','deaths','hunger','invented','lessons','generational'):
                d[k]=delta(k)
                d[k+'Per1000']=round(1000*d[k]/lived,3) if lived else ''
            if arm!='B':
                for k in SURVEY:
                    d[k]=round(delta(k),3)
                d['noMatchPct']=round(100*d['noMatch']/d['women'],3) if d['women'] else ''
                d['surplusElsewherePct']=round(100*d['separatedWeeks']/d['residentWeeks'],3) if d['residentWeeks'] else ''
            bins.append(d)
    table(out/'periods.csv',bins)


def compare(out,data):
    rng=random.Random(3701)
    draws=[[rng.randrange(len(SEEDS))for _ in SEEDS]for _ in range(20000)]
    pairs=[]
    for year in [1,5,10,20,50,75,100,125,150,175,200]:
        for first,second in ['BD','CE','DE']:
            keys=COMMON+(SURVEY if first!='B' else [])+(NEW if first=='D' else [])
            for k in keys:
                a,b=([data[arm,s,year][k]for s in SEEDS]for arm in (first,second))
                dif=[y-x for x,y in zip(a,b)]
                lo=hi=''
                if year==200 and k in ('people','yearsLived','inhabitedYears','births','hunger','delivered','retained'):
                    dist=sorted(sum(dif[i]for i in draw)/12 for draw in draws)
                    lo,hi=round(dist[500],3),round(dist[19499],3)
                pairs.append(dict(year=year,contrast=second+'-'+first,metric=k,
                                  baseline=round(sum(a),3),treatment=round(sum(b),3),
                                  mean=round(sum(dif)/12,3),median=round(median(dif),3),
                                  higher=sum(v>0 for v in dif),same=dif.count(0),lower=sum(v<0 for v in dif),
                                  low=lo,high=hi))
    table(out/'comparisons.csv',pairs)


def render(out,data,usage):
    fields=COMMON+['residentWeeks','separatedWeeks','delivered','visits','noMatch','women',
                   'weekReviews','monthReviews','policyChanges','stories','scoutTeacher','scoutOverrides',
                   'strike','track','retreat','laterConceptions']
    series={a:{s:{k:[data[a,s,y][k] for y in range(201)]for k in fields if k in data[a,s,0]}
               for s in SEEDS}for a in ARMS}
    html=Path(__file__).with_name('community.html').read_text()
    (out/'index.html').write_text(html.replace('/*DATA*/',compact(dict(series=series,usage=usage,seeds=SEEDS))))


if __name__=='__main__':
    root,out,paired=map(Path,sys.argv[1:])
    out.mkdir(exist_ok=True,parents=True)
    data,cases=validate(root,out)
    usage=reports(root,out,data,cases)
    usage['paired']=branches(paired,out,cases)
    raka=json.loads((paired/'7949.json').read_text())
    assert raka['name']=='Raka' and raka['id']==63 and raka['at']==113923
    assert raka['hours'][18]['withheld']['events']==['Fall while collecting wood']
    usage['hours']=[{key:[v['reason'],round(v['hp']),round(v['energy'])] for key,v in t.items()}
                    for t in raka['hours']]
    compare(out,data)
    periods(out,data)
    render(out,data,usage)
    print({k:v for k,v in usage.items() if k!='hours'})
    for year in (5,20,50,100,150,200):
        print(year,[[round(sum(data[a,s,year][k]for s in SEEDS),1)
                     for k in ('people','children','occupied','yearsLived')]for a in ARMS])
