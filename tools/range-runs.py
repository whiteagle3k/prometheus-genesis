"""Matched experiments on two fixed island cohorts and the open mainland panel."""
import argparse
import concurrent.futures
import json
import os
from pathlib import Path
import subprocess
import time

parser=argparse.ArgumentParser()
parser.add_argument('scratch',type=Path)
parser.add_argument('--jobs',type=int,default=8)
parser.add_argument('--wait',action='store_true')
parser.add_argument('--retry',action='store_true')
parser.add_argument('--hourly',action='store_true',help='New calendar, native year-three hourly check')
parser.add_argument('--closed',action='store_true',help='Closed year three with no external camps')
parser.add_argument('--residence',action='store_true',help='Closed B replay with host selection')
parser.add_argument('--extended',action='store_true',help='Project the residence replay to year 200')
parser.add_argument('--dispersal',action='store_true',help='12 mainland C/D/E and 24 independent island A/B/C comparisons')
parser.add_argument('--millennium',choices=['before','after','mobility','area','area1000'],help='Matched island C and mainland D continuations')
parser.add_argument('--panels')
parser.add_argument('--smoke',action='store_true',help='Isolated ten-year dispersal smoke run')
parser.add_argument('--indices',nargs='+',type=int)
parser.add_argument('--replicates',type=int,default=2)
args=parser.parse_args()
if args.millennium:
    assert not (args.panels or args.indices or args.smoke or args.dispersal) and args.replicates==2
    args.dispersal=True
assert __debug__ and args.jobs>0 and args.replicates>0
assert not args.extended or (args.residence and not args.closed and not args.hourly)
if args.residence and not args.extended:
    args.closed=True
assert not (args.closed and args.hourly)
assert not args.smoke or args.dispersal
assert not args.dispersal or not (args.closed or args.hourly or args.residence)
args.panels=args.panels or ('mh' if args.dispersal else 'ivm')
assert all(k in ('mh' if args.dispersal else 'ivm') for k in args.panels)
root=args.scratch.resolve()
raw=root/'hourly'
assert (raw/'mode').read_text().strip()=='1'
dest=root/('extended' if args.extended else 'residence' if args.residence else 'validation' if args.hourly else 'paired' if args.closed else 'range')
if args.dispersal:
    dest=root/('smoke' if args.smoke else 'dispersal')
if args.millennium:
    dest=root/args.millennium
    if args.millennium!='before':
        assert (root/'before'/'complete').is_file(), 'Finish the baseline first'
dest.mkdir(exist_ok=args.retry)
base={k:v for k,v in os.environ.items() if not k.startswith('EVOSIM_') or k in ('EVOSIM_PROMETHEUS','EVOSIM_DECISION_PYTHON')}
base.update(TMPDIR=str(root),EVOSIM_ENTITIES='native',EVOSIM_ROUTE_PANEL='B')
diagnostic=args.millennium in ('area','mobility')
end=200 if diagnostic else 1000 if args.millennium else 10 if args.smoke else 3 if args.closed else 200

def run(k,i,rep,arm):
    prefix=f'{k}{i}'
    previous=raw/f'{prefix}.2'
    name=prefix if args.hourly else f'{prefix}.{rep}.{arm}'
    result=dest/name
    env=base.copy()
    if k=='h':
        env.update(EVOSIM_COHORT='holdout')
    if k=='v':
        env.update(EVOSIM_COHORT='validation')
    if args.hourly:
        if args.retry and (dest/(name+'.ok')).exists():
            return
        env.update(EVOSIM_FRONTIER='B',EVOSIM_ROUTES='B',EVOSIM_DAY_ONE='1',EVOSIM_TRIP_BIRTH='1',
                   EVOSIM_SCALE_CHECK='1',EVOSIM_RANGE_HOURLY='1')
        cmd=['node','tools/river-access.mjs',str(i),'B',result,previous,'--mainland' if k=='m' else '--camps']
        log=dest/(name+'.log')
        with log.open('wb') as f:
            subprocess.run(cmd,env=env,stdout=f,stderr=subprocess.STDOUT,check=True)
        assert log.read_text().splitlines()[-1]=='balance 0'
        assert json.loads(result.read_bytes())['time']==26288
        (dest/(name+'.ok')).touch()
        return
    policy=arm
    if args.dispersal:
        env.update(EVOSIM_DISPERSAL='smoke' if args.smoke else 'run')
        if args.millennium:
            env.update(EVOSIM_DISPERSAL='millennium',EVOSIM_MILLENNIUM=args.millennium)
        if arm in ('C','D','E'):
            env.update(EVOSIM_RESIDENCE_CHECK='1')
            arm='B'
        if policy in ('D','E'):
            env.update(EVOSIM_BANKS=policy)
    if args.retry and result.exists():
        r=json.loads(result.read_bytes())
        assert r['rangeArm']==arm and r['range']['rep']==rep and r['annual'][-1]['year']==end
        return
    env.update(EVOSIM_WEEKLY_STUDY='J',EVOSIM_SUPPLY='B',EVOSIM_SCALE='B',EVOSIM_GENERATION='F',
               EVOSIM_CADENCE='B',EVOSIM_PROVISIONING='B',EVOSIM_FIELD_ARM='B',EVOSIM_NETWORK_ARM='E',
               EVOSIM_RANGE_ARM=arm,EVOSIM_REPLICATE=str(rep),EVOSIM_PROGRESS='1')
    if args.closed:
        env.update(EVOSIM_VALIDATE_SUPPLY='1')
    if args.residence:
        env.update(EVOSIM_RESIDENCE_CHECK='1')
    if args.closed:
        env.update(EVOSIM_NETWORK_AUDIT='1',EVOSIM_FIELD_TRACE='1')
    cmd=['node','tools/weekly-study.mjs',str(i),'m' if k=='m' else 'i','B',previous,str(end),'B']
    with (dest/(name+'.log')).open('wb') as err:
        proc=subprocess.run(cmd,env=env,stdout=subprocess.PIPE,stderr=err,check=True)
    data=json.loads(proc.stdout)
    assert data['rangeArm']==arm and len(data['annual'])==end-1
    assert len(data['range']['events'])==len(data['range']['weather'])==4*(end-2)
    tmp=dest/(name+'.part')
    tmp.write_bytes(proc.stdout)
    tmp.replace(result)

def main():
    variants=[(0,'H')] if args.hourly else [(j,a) for j in range(1,args.replicates+1) for a in 'AB']
    tasks=[]
    for k in args.panels:
        count=24 if k=='h' else 12
        if args.dispersal:
            variants=[(j,a) for j in range(1,args.replicates+1) for a in ('ABC' if k=='h' else 'CDE')]
        tasks.extend((k,i,j,a) for j,a in variants for i in (args.indices or range(count)) if i<count)
    if args.residence:
        tasks=[t for t in tasks if t[3]=='B']
    if args.millennium:
        tasks=[(k,i,j,a) for k,i,j,a in tasks if (k=='m' and i in (0,2) and a=='D')
               or (k=='h' and i in (0,13) and a=='C')]
    if diagnostic or args.millennium=='area1000':
        tasks=[t for t in tasks if t[0]=='m']
    tasks.sort(key=lambda t:(t[2],t[1],t[0]!='m',t[0]))
    start=time.monotonic()
    count=len(tasks)
    with concurrent.futures.ThreadPoolExecutor(args.jobs) as pool:
        running=set()
        while tasks or running:
            for job in [r for r in running if r.done()]:
                job.result()
                running.remove(job)
            for task in tasks[:]:
                if len(running)>=args.jobs:
                    break
                k,i,_,_=task
                if (raw/f'{k}{i}.2.ok').exists():
                    tasks.remove(task)
                    running.add(pool.submit(run,*task))
            if running:
                concurrent.futures.wait(running,timeout=3,return_when=concurrent.futures.FIRST_COMPLETED)
            elif tasks:
                if not args.wait or time.monotonic()-start>7200:
                    raise RuntimeError(f'Missing hourly checkpoints for {tasks[:2]}')
                time.sleep(3)
    if args.millennium:
        assert count==(4 if diagnostic or args.millennium=='area1000' else 8)
        (dest/'complete').touch()
    print('Completed',count,dest.name,'trajectories')

if __name__=='__main__':
    main()
