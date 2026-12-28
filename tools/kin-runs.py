"""Paired factorial island trials on the same saved hourly histories."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import subprocess
import time

parser=argparse.ArgumentParser()
parser.add_argument('scratch',type=Path)
parser.add_argument('--jobs',type=int,default=8)
parser.add_argument('--retry',action='store_true')
parser.add_argument('--wait',action='store_true')
args=parser.parse_args()
root=args.scratch.resolve()
raw=root/'hourly'
out=root/'kin'
out.mkdir(exist_ok=args.retry)
assert __debug__ and (raw/'mode').read_text().strip()=='1' and args.jobs>0
env={k:v for k,v in os.environ.items() if not k.startswith('EVOSIM_') or k in ('EVOSIM_PROMETHEUS','EVOSIM_DECISION_PYTHON')}
env.update(TMPDIR=str(root),EVOSIM_ENTITIES='native',EVOSIM_ROUTE_PANEL='B',EVOSIM_COHORT='holdout',
           EVOSIM_WEEKLY_STUDY='J',EVOSIM_SUPPLY='B',EVOSIM_SCALE='B',EVOSIM_GENERATION='F',
           EVOSIM_CADENCE='B',EVOSIM_PROVISIONING='B',EVOSIM_FIELD_ARM='B',EVOSIM_NETWORK_ARM='E',
           EVOSIM_RANGE_ARM='B',EVOSIM_RESIDENCE_CHECK='1',EVOSIM_DISPERSAL='millennium',
           EVOSIM_MILLENNIUM='after',EVOSIM_PROGRESS='1')

def run(task):
    i,j,arm=task
    members=[i,i+1] if arm in 'CD' else [i]
    paths=[out/f'h{k}.{j}.{arm}' for k in members]
    if args.retry and all(p.exists() for p in paths):
        return
    for k in members:
        for _ in range(3600):
            if (raw/f'h{k}.2.ok').exists():
                break
            if not args.wait:
                raise RuntimeError(f'Missing checkpoint for {k}')
            time.sleep(2)
        else:
            raise TimeoutError(k)
    cmd=['node','tools/weekly-study.mjs',str(i),'i','B',raw/f'h{i}.2','1000','B']
    if len(members)==2:
        cmd.append(raw/f'h{i+1}.2')
    with Path(str(paths[0])+'.log').open('wb') as log:
        proc=subprocess.run(cmd,env=dict(env,EVOSIM_REPLICATE=str(j),EVOSIM_KIN_STUDY=arm),
                            stdout=subprocess.PIPE,stderr=log,check=True)
    data=json.loads(proc.stdout)
    results=data if len(members)==2 else [data]
    assert len(results)==len(paths)
    for path,result in zip(paths,results):
        assert result['kin']['arm']==arm and result['range']['rep']==j and len(result['annual'])==999
        tmp=Path(str(path)+'.part')
        tmp.write_text(json.dumps(result,allow_nan=False,separators=(',',':')))
        tmp.replace(path)
    print('Finished',i,j,arm,flush=True)

tasks=[(i,j,a) for j in (1,2) for i in (0,12,2,14) for a in 'DCBA']
tasks.extend((i+1,j,a) for j in (1,2) for i in (0,12,2,14) for a in 'BA')
with ThreadPoolExecutor(args.jobs) as pool:
    list(pool.map(run,tasks))
assert len(list(out.glob('h*.[ABCD]')))==64
