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
parser.add_argument('--factors',action='store_true',help='Run the one-factor trials against D')
parser.add_argument('--planned',action='store_true',help='Test a scheduled field party in P and Y')
parser.add_argument('--follow',action='store_true',help='Run the combined changes for 5,000 years')
parser.add_argument('--resume',action='store_true')
parser.add_argument('--basin', nargs='+', choices=list('DLZWMFHTYVIJR'),help='Mainland diagnostic policies')
parser.add_argument('--sites', nargs='+', choices=['m0','m1','m2','m3'],default=['m0','m2'])
parser.add_argument('--years', type=int,default=500)
parser.add_argument('--rep', type=int,choices=[1,2], help='Run one calendar of a mainland basin trial')
args=parser.parse_args()
root=args.scratch.resolve()
raw=root/'hourly'
end=200 if args.positive else args.smoke or 5000
if args.planned:assert args.factors and not args.follow
if args.factors or args.follow:
    assert not args.positive and not (args.factors and args.follow)
    end=args.smoke or (200 if args.factors else 5000)
    out=root/('factors'+str(end))
else:out=root/('positive' if args.positive else 'rounds'+str(end))
if args.basin:
    assert args.terrain=='mainland' and not (args.positive or args.factors or args.follow or args.smoke)
    assert 0<args.years<=5000
    end=args.years
    out=root/('basin'+str(end))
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
        extra=dict(EVOSIM_ROUNDS=arm,EVOSIM_REPLICATE=str(rep))
        if args.factors or args.follow:extra.update(EVOSIM_ROUNDS='D',EVOSIM_FIELD_FACTOR=arm)
        if args.basin:extra.update(EVOSIM_ROUNDS='D',EVOSIM_FIELD_FACTOR=arm,EVOSIM_BASIN_AUDIT='1')
        with Path(str(name)+'.log').open('wb') as log:
            subprocess.run(cmd,env=dict(env,**extra),stdout=log,stderr=log,check=True)
    data=json.loads(name.read_bytes())
    if args.factors or args.follow:assert data['factor']==arm and data['rounds']=='D'
    assert (data.get('factor') or data['rounds'],data['panel'],data['rep'],data['end'])==(arm,panel,rep,end)
    rows=data['results']
    assert len(rows)==(1 if mainland else 8) and all(len(r['annual'])==end+1 for r in rows)
    last=max(x['year'] for r in rows for x in r['annual'] if x['people'])
    print('Verified',name.name,last,sum(r['annual'][-1]['people'] for r in rows),flush=True)

panels=['m0','m2'] if mainland else ['R72','S150','L72']
if args.smoke or args.factors and not mainland:panels=panels[:1]
arms='PY' if args.planned else 'Y' if args.follow else 'DGLEKX' if args.factors else 'CD'
if args.basin:panels,arms=args.sites,args.basin
if args.rep:assert args.basin
reps=[args.rep] if args.rep else [1] if args.smoke else [1,2]
with ThreadPoolExecutor(args.jobs) as pool:
    list(pool.map(trial,[(p,j,a) for j in reps for p in panels for a in arms]))
