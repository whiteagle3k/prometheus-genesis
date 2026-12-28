"""Paired eight-island trials. Rank before opening the long follow-up."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import json
import os
from pathlib import Path
import subprocess

panels=['L72','P72','R72','S72','S150','S300','S500']
parser=argparse.ArgumentParser()
parser.add_argument('scratch',type=Path)
parser.add_argument('--jobs',type=int,default=2)
parser.add_argument('--smoke',type=int)
parser.add_argument('--resume',action='store_true')
parser.add_argument('--reference',action='store_true',help='Extend only the original load control')
args=parser.parse_args()
root=args.scratch.resolve()
raw=root/'hourly'
out=root/('pilot' if args.smoke else 'archipelago')
out.mkdir(exist_ok=args.resume)
assert __debug__ and (raw/'mode').read_text().strip()=='1' and args.jobs>0
env={k:v for k,v in os.environ.items() if not k.startswith('EVOSIM_') or k in ('EVOSIM_PROMETHEUS','EVOSIM_DECISION_PYTHON')}
env.update(TMPDIR=str(root),EVOSIM_ENTITIES='native',EVOSIM_ROUTE_PANEL='B',EVOSIM_COHORT='holdout',
           EVOSIM_WEEKLY_STUDY='J',EVOSIM_SUPPLY='B',EVOSIM_SCALE='B',EVOSIM_GENERATION='F',
           EVOSIM_CADENCE='B',EVOSIM_PROVISIONING='B',EVOSIM_FIELD_ARM='B',EVOSIM_NETWORK_ARM='E',
           EVOSIM_RANGE_ARM='B',EVOSIM_RESIDENCE_CHECK='1',EVOSIM_DISPERSAL='millennium',
           EVOSIM_MILLENNIUM='after')

def trial(task):
    panel,rep,end=task
    name=out/f'{panel}.{rep}.{end}'
    if not (args.resume and name.exists()):
        print('Start',name.name,flush=True)
        cmd=['node','tools/archipelago-run.mjs',root,panel,str(rep),str(end),name]
        with Path(str(name)+'.log').open('wb') as log:
            subprocess.run(cmd,env=dict(env,EVOSIM_REPLICATE=str(rep)),stdout=log,stderr=log,check=True)
    data=json.loads(name.read_bytes())
    assert data['panel']==panel and data['rep']==rep and data['end']==end
    rows=data['results']
    assert len(rows)==8 and all(len(r['annual'])==end+1 for r in rows)
    if end==5000:
        short=json.loads((out/f'{panel}.{rep}.1000').read_bytes())['results']
        for a,b in zip(rows,short):
            assert a['annual'][:1001]==b['annual'] and a['initial']==b['initial']
    def active(x):
        return int(x['children']>0 and x['pairs']>0)
    score=(sum(active(r['annual'][-1]) for r in rows),
           sum(active(x) for r in rows for x in r['annual'][-100:]),
           sum(x['people']>0 for r in rows for x in r['annual'][1:]))
    print('Verified',name.name,score,flush=True)
    return score

with ThreadPoolExecutor(args.jobs) as pool:
    if args.reference:
        assert args.resume and not args.smoke
        assert all((out/f'L72.{j}.1000').exists() for j in (1,2))
        list(pool.map(trial,[('L72',j,5000) for j in (1,2)]))
    elif args.smoke:
        list(pool.map(trial,[('S72',1,args.smoke),('S500',1,args.smoke)]))
    else:
        tasks=[(p,j,1000) for j in (1,2) for p in ['S72','S150','S500','R72','S300','P72','L72']]
        scores=dict(zip(tasks,pool.map(trial,tasks)))
        def rank(p):
            return tuple(sum(values) for values in zip(*(scores[p,j,1000] for j in (1,2))))
        winners=sorted(panels[1:],key=rank,reverse=True)[:2]
        print('Selected',winners,flush=True)
        (out/'selection.json').write_text(json.dumps(winners))
        list(pool.map(trial,[(p,j,5000) for j in (1,2) for p in winners]))
