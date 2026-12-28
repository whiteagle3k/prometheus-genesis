"""Run four matched projections, with closed borders for the one-year check."""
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
parser.add_argument('--wait',action='store_true',help='Wait for hourly year two')
parser.add_argument('--retry',action='store_true',help='Resume the same batch')
args=parser.parse_args()
root=args.scratch.resolve()
raw=root/'hourly'
assert raw.is_dir() and args.jobs>0
dest=root/'forecast'
dest.mkdir(exist_ok=args.retry)
env={k:v for k,v in os.environ.items() if not k.startswith('EVOSIM_') or k in ('EVOSIM_PROMETHEUS','EVOSIM_DECISION_PYTHON')}
env.update(TMPDIR=str(root),EVOSIM_ROUTE_PANEL='B',EVOSIM_WEEKLY_STUDY='J',EVOSIM_SUPPLY='B',
           EVOSIM_SCALE='B',EVOSIM_GENERATION='F',EVOSIM_CADENCE='B')


def run(k,i,end,arm):
    name=f'{k}{i}.{end}.{arm}'
    result=dest/name
    if args.retry and result.is_file():
        prior=json.loads(result.read_bytes())
        assert prior['provisioning']==arm and len(prior['annual'])==end-1
        return
    config=dict(env,EVOSIM_PROVISIONING=arm)
    if k=='v':
        config['EVOSIM_COHORT']='validation'
    if end==3:
        config['EVOSIM_VALIDATE_SUPPLY']='1'
    cmd=['node','tools/weekly-study.mjs',str(i),'m' if k=='m' else 'i','B',raw/f'{k}{i}.2',str(end),'B']
    with (dest/(name+'.err')).open('wb') as err:
        proc=subprocess.run(cmd,env=config,stdout=subprocess.PIPE,stderr=err,check=True)
    data=json.loads(proc.stdout)
    assert data['provisioning']==arm and len(data['annual'])==end-1
    tmp=dest/(name+'.part')
    tmp.write_bytes(proc.stdout)
    tmp.replace(result)


def main():
    # Keep a bounded queue so later short checks do not sit behind all the long runs.
    pending=[(k,i,end,a) for end in (3,200) for i in range(12) for k in 'ivm' for a in 'ASRB']
    start=time.monotonic()
    with concurrent.futures.ThreadPoolExecutor(args.jobs) as pool:
        running=set()
        while pending or running:
            for j in [j for j in running if j.done()]:
                j.result()
                running.remove(j)
            for t in pending[:]:
                if len(running)>=args.jobs:
                    break
                k,i,end,a=t
                if (raw/f'{k}{i}.2.ok').exists():
                    pending.remove(t)
                    running.add(pool.submit(run,*t))
            if running:
                concurrent.futures.wait(running,timeout=3,return_when=concurrent.futures.FIRST_COMPLETED)
            elif pending:
                if not args.wait or time.monotonic()-start>7200:
                    raise RuntimeError(f'Missing hourly checkpoints for {pending[:3]}')
                time.sleep(3)
    print('Completed 144 closed checks and 144 two-century trajectories')


if __name__=='__main__':
    main()
