"""Run matched island networks or independent continental landscapes."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import subprocess

parser=argparse.ArgumentParser()
parser.add_argument('scratch',type=Path)
parser.add_argument('terrain',choices=['islands','mainland'])
parser.add_argument('--jobs',type=int,default=2)
parser.add_argument('--smoke',type=int)
parser.add_argument('--positive',action='store_true',help='Test the former optimistic outer renewal over 200 years')
parser.add_argument('--resume',action='store_true')
args=parser.parse_args()
root=args.scratch.resolve()
raw=root/'hourly'
end=200 if args.positive else args.smoke or 5000
out=root/('positive' if args.positive else 'rounds'+str(end))
out.mkdir(exist_ok=True)
mainland=args.terrain=='mainland'
assert __debug__ and (raw/'mode').read_text().strip()=='1' and args.jobs>0
env={k:v for k,v in os.environ.items() if not k.startswith('EVOSIM_') or k in ('EVOSIM_PROMETHEUS','EVOSIM_DECISION_PYTHON')}
env.update(TMPDIR=str(root),EVOSIM_ENTITIES='native',EVOSIM_ROUTE_PANEL='B',
           EVOSIM_WEEKLY_STUDY='J',EVOSIM_SUPPLY='B',EVOSIM_SCALE='B',EVOSIM_GENERATION='F',
           EVOSIM_CADENCE='B',EVOSIM_PROVISIONING='B',EVOSIM_FIELD_ARM='B',EVOSIM_NETWORK_ARM='E',
           EVOSIM_RANGE_ARM='B',EVOSIM_RESIDENCE_CHECK='1',EVOSIM_DISPERSAL='millennium',
           EVOSIM_MILLENNIUM='area1000' if mainland else 'after',EVOSIM_SETTLERS='C')
if args.positive:
    assert mainland and not args.smoke
    env.update(EVOSIM_OUTER_POSITIVE='1')
if mainland:env.update(EVOSIM_BANKS='D')
else:env.update(EVOSIM_COHORT='holdout')

def trial(task):
    panel,rep,arm=task
    name=out/f'{panel}.{rep}.{arm}'
    if not (args.resume and name.exists()):
        print('Start',name.name,flush=True)
        cmd=['node','tools/archipelago-run.mjs',root,panel,str(rep),str(end),name]
        with Path(str(name)+'.log').open('wb') as log:
            subprocess.run(cmd,env=dict(env,EVOSIM_ROUNDS=arm,EVOSIM_REPLICATE=str(rep)),stdout=log,stderr=log,check=True)
    data=json.loads(name.read_bytes())
    assert (data['rounds'],data['panel'],data['rep'],data['end'])==(arm,panel,rep,end)
    rows=data['results']
    assert len(rows)==(1 if mainland else 8) and all(len(r['annual'])==end+1 for r in rows)
    last=max(x['year'] for r in rows for x in r['annual'] if x['people'])
    print('Verified',name.name,last,sum(r['annual'][-1]['people'] for r in rows),flush=True)

panels=['m0','m2'] if mainland else ['R72','S150','L72']
if args.smoke:panels=panels[:1]
with ThreadPoolExecutor(args.jobs) as pool:
    list(pool.map(trial,[(p,j,a) for j in ([1] if args.smoke else [1,2]) for p in panels for a in 'CD']))
