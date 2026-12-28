"""Paired reruns of all three long archipelago settings."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import subprocess

panels=['S150','R72','L72']
parser=argparse.ArgumentParser()
parser.add_argument('scratch',type=Path)
parser.add_argument('--jobs',type=int,default=2)
parser.add_argument('--smoke',type=int)
parser.add_argument('--audit',action='store_true')
parser.add_argument('--mechanisms',action='store_true')
parser.add_argument('--resume',action='store_true')
parser.add_argument('--arm',choices=['A','B','C','both','return'],default='both')
args=parser.parse_args()
root=args.scratch.resolve()
raw=root/'hourly'
out=root/('C' if args.arm=='C' else 'return' if args.arm=='return' else 'audit' if args.audit else 'mechanisms' if args.mechanisms else 'smoke'+str(args.smoke) if args.smoke else 'settlers')
out.mkdir(exist_ok=args.resume)
assert __debug__ and (raw/'mode').read_text().strip()=='1' and args.jobs>0
env={k:v for k,v in os.environ.items() if not k.startswith('EVOSIM_') or k in ('EVOSIM_PROMETHEUS','EVOSIM_DECISION_PYTHON')}
env.update(TMPDIR=str(root),EVOSIM_ENTITIES='native',EVOSIM_ROUTE_PANEL='B',EVOSIM_COHORT='holdout',
           EVOSIM_WEEKLY_STUDY='J',EVOSIM_SUPPLY='B',EVOSIM_SCALE='B',EVOSIM_GENERATION='F',
           EVOSIM_CADENCE='B',EVOSIM_PROVISIONING='B',EVOSIM_FIELD_ARM='B',EVOSIM_NETWORK_ARM='E',
           EVOSIM_RANGE_ARM='B',EVOSIM_RESIDENCE_CHECK='1',EVOSIM_DISPERSAL='millennium',
           EVOSIM_MILLENNIUM='after')

def trial(task):
    arm,panel,rep,end=task
    name=out/f'{arm}.{panel}.{rep}.{end}'
    if not (args.resume and name.exists()):
        print('Start',name.name,flush=True)
        cmd=['node','tools/archipelago-run.mjs',root,panel,str(rep),str(end),name]
        with Path(str(name)+'.log').open('wb') as log:
            subprocess.run(cmd,env=dict(env,EVOSIM_SETTLERS=arm,EVOSIM_REPLICATE=str(rep)),stdout=log,stderr=log,check=True)
    data=json.loads(name.read_bytes())
    assert data['arm']==arm and data['panel']==panel and data['rep']==rep and data['end']==end
    if args.audit:
        original=json.loads((root/'settlers'/name.name).read_bytes())
        assert data['results']==original['results']
        print(name.name,data['navigation'],flush=True)
    rows=data['results']
    assert len(rows)==8 and all(len(r['annual'])==end+1 for r in rows)
    def active(x):
        return int(x['children']>0 and x['pairs']>0)
    score=(sum(active(r['annual'][-1]) for r in rows),
           sum(active(x) for r in rows for x in r['annual'][-100:]),
           sum(x['people']>0 for r in rows for x in r['annual'][1:]))
    print('Verified',name.name,score,flush=True)
    return score

with ThreadPoolExecutor(args.jobs) as pool:
    arms='AB' if args.arm=='both' else args.arm
    tasks=[(a,p,r,args.smoke or 5000) for r in ([1] if args.smoke else [1,2]) for p in panels for a in arms]
    if args.arm=='return':
        assert not args.smoke and not args.audit and not args.mechanisms
        tasks=[('return','S150',j,5000) for j in (1,2)]
    if args.audit:assert args.arm=='B' and not args.smoke and not args.mechanisms
    if args.mechanisms:
        assert not args.smoke and args.arm=='both'
        tasks=[(a,p,1,15) for p in ['S150','R72'] for a in ('pooled','patches','land','effort','division')]
    list(pool.map(trial,tasks))
