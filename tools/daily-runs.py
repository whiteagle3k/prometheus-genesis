"""Run paired forecasts from private food-scale and validation checkpoints."""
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
parser.add_argument('--wait',action='store_true',help='wait for the hourly workers')
parser.add_argument('--retry',action='store_true',help='retry missing or incomplete jobs from this same batch')
args=parser.parse_args()
root=args.scratch.resolve()
assert (root/'scale').is_dir() and args.jobs>0
dest=root/'daily'
dest.mkdir(exist_ok=args.retry)
env={k:v for k,v in os.environ.items() if not k.startswith('EVOSIM_') or k in ('EVOSIM_PROMETHEUS','EVOSIM_DECISION_PYTHON')}
env.update(TMPDIR=str(root),EVOSIM_ROUTE_PANEL='B',EVOSIM_WEEKLY_STUDY='J',EVOSIM_SUPPLY='B',EVOSIM_SCALE='B',EVOSIM_GENERATION='F')


def run(k,i,end,arm):
    name=f'{k}{i}.{end}.{arm}'
    result=dest/name
    if args.retry and result.is_file() and result.stat().st_size:
        try:
            old=json.loads(result.read_bytes())
            saved=old if arm=='C' else [old]
            if len(saved)==(2 if arm=='C' else 1) and all(
                    r['cadence']==arm and len(r['annual'])==end-1 and
                    (arm not in 'BC' or r['stats'].get('closingHour')==8) for r in saved):
                return
        except (ValueError,TypeError,KeyError):
            pass
    config=dict(env,EVOSIM_CADENCE=arm)
    if k=='v':
        config['EVOSIM_COHORT']='validation'
    if end==3:
        config['EVOSIM_VALIDATE_SUPPLY']='1'
    cmd=['node','tools/weekly-study.mjs',str(i),'m' if k=='m' else 'i','B',root/'scale'/f'{k}{i}.2',str(end),'B']
    if arm=='C':
        cmd.append(root/'scale'/f'{k}{i+1}.2')
    with (dest/(name+'.err')).open('wb') as err:
        proc=subprocess.run(cmd,env=config,stdout=subprocess.PIPE,stderr=err,check=True)
    data=json.loads(proc.stdout)
    for r in data if arm=='C' else [data]:
        assert r['cadence']==arm and len(r['annual'])==end-1
        if arm in 'BC':
            assert r['stats']['closingHour']==8
    result.write_bytes(proc.stdout)


def ready(k,i):
    p=root/'scale'/f'{k}{i}.2'
    return p.is_file() and p.stat().st_size and time.time()-p.stat().st_mtime>1 and (
        root/'scale'/f'{k}{i}.2.log').read_text().splitlines()[-1]=='balance 0'


tasks=[(k,i,end,a) for i in range(12) for k in 'imv' for end in (3,200) for a in 'ATB']
tasks.extend((k,i,200,'C') for i in range(0,12,2) for k in 'iv')
tasks.sort(key=lambda t:0 if t[-1]=='C' else 1)
jobs={}
start=time.monotonic()
with concurrent.futures.ThreadPoolExecutor(args.jobs) as pool:
    while tasks:
        for t in tasks[:]:
            k,i,end,a=t
            if ready(k,i) and (a!='C' or ready(k,i+1)):
                tasks.remove(t)
                jobs[pool.submit(run,*t)]=t
        if tasks:
            if not args.wait or time.monotonic()-start>3600:
                raise RuntimeError(f'Missing hourly checkpoints for {tasks[:4]}')
            time.sleep(3)
errors=[(jobs[j],str(j.exception())) for j in jobs if j.exception()]
print(len(jobs),'jobs',len(errors),'errors',errors[:2])
assert len(jobs)==228 and not errors
