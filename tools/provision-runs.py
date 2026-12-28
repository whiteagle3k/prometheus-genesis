"""Run matched projections, with closed borders for the one-year check."""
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
parser.add_argument('--field',action='store_true',help='A/T/B and a fish-only continuation without harvest')
parser.add_argument('--trace',action='store_true',help='Replay the closed checks and verify their original outcomes')
parser.add_argument('--visits',action='store_true',help='Cross extra visits with both island food policies')
parser.add_argument('--network',action='store_true',help='Matched catchment, meetings and relief study')
parser.add_argument('--network-audit',action='store_true',help='Replay the full closed policy with passive loss diagnostics')
parser.add_argument('--clock',action='store_true',help='Closed year three, E/M/F/B/G/P/S/T/U/V from the same network handoff')
args=parser.parse_args()
if args.clock:
    assert not (args.network or args.network_audit)
    args.network=True
if args.network_audit:
    args.network=True
if args.network:
    assert not (args.field or args.trace or args.visits)
    args.field=True
assert not args.visits or (args.field and not args.trace)
assert not args.trace or args.field
root=args.scratch.resolve()
raw=root/'hourly'
assert raw.is_dir() and args.jobs>0
mode=(raw/'mode').read_text().strip() if (raw/'mode').exists() else '0'
assert mode==('1' if args.field else '0')
dest=root/('clock' if args.clock else 'network-audit' if args.network_audit else 'network' if args.network else 'trace' if args.trace else 'visits' if args.visits else 'forecast')
dest.mkdir(exist_ok=args.retry)
env={k:v for k,v in os.environ.items() if not k.startswith('EVOSIM_') or k in ('EVOSIM_PROMETHEUS','EVOSIM_DECISION_PYTHON')}
env.update(TMPDIR=str(root),EVOSIM_ROUTE_PANEL='B',EVOSIM_WEEKLY_STUDY='J',EVOSIM_SUPPLY='B',
           EVOSIM_SCALE='B',EVOSIM_GENERATION='F',EVOSIM_CADENCE='B')


def valid(data,end,arm):
    key='clockArm' if args.clock else 'networkArm' if args.network else 'fieldArm' if args.field else 'provisioning'
    return data.get(key)==arm and len(data['annual'])==end-1


def run(k,i,end,arm):
    name=f'{k}{i}.{end}.{arm}'
    result=dest/name
    if args.retry and result.is_file():
        prior=json.loads(result.read_bytes())
        assert valid(prior,end,arm)
        return
    config=dict(env,EVOSIM_PROVISIONING='B' if args.field else arm)
    if args.network_audit:
        config['EVOSIM_NETWORK_AUDIT']='1'
    if args.network:
        config.update(EVOSIM_FIELD_ARM='B',EVOSIM_NETWORK_ARM=arm)
        if end==3:
            config['EVOSIM_FIELD_TRACE']='1'
    elif args.field:
        config['EVOSIM_FIELD_ARM']=arm
    if args.clock:
        config.update(EVOSIM_NETWORK_ARM='E',EVOSIM_CLOCK_ARM=arm,EVOSIM_NETWORK_AUDIT='1')
    if args.trace:
        config['EVOSIM_FIELD_TRACE']='1'
    if k=='v':
        config['EVOSIM_COHORT']='validation'
    if end==3:
        config['EVOSIM_VALIDATE_SUPPLY']='1'
    cmd=['node','tools/weekly-study.mjs',str(i),'m' if k=='m' else 'i','B',raw/f'{k}{i}.2',str(end),'B']
    if arm=='N':
        cmd=['node','tools/field-river.mjs',raw/f'{k}{i}.2']
    with (dest/(name+'.err')).open('wb') as err:
        proc=subprocess.run(cmd,env=config,stdout=subprocess.PIPE,stderr=err,check=True)
    data=json.loads(proc.stdout)
    assert valid(data,end,arm)
    if args.network_audit:
        assert len(data['detail'])==len(data['lossTrace'])
        assert {k:v for k,v in data.items() if k!='detail'}==json.loads((root/'network'/name).read_bytes())
    if args.trace:
        prior=json.loads((root/'forecast'/name).read_bytes())
        assert len(data['lossTrace'])==data['annual'][-1]['hungerDeaths']-data['annual'][0]['hungerDeaths']
        assert prior=={k:v for k,v in data.items() if k!='lossTrace'}
    tmp=dest/(name+'.part')
    tmp.write_bytes(proc.stdout)
    tmp.replace(result)


def main():
    # Keep a bounded queue so later short checks do not sit behind all the long runs.
    pending=[(k,i,end,a) for end in (3,200) for i in range(12) for k in 'ivm' for a in
             (('ATB' if end==3 else 'ATBN') if args.field else 'ASRB')]
    if args.network:
        pending=[(k,i,end,a) for end in (3,200) for i in range(12) for k in 'ivm'
                 for a in 'ACDBE']
    if args.network_audit:
        pending=[entry for entry in pending if entry[2]==3 and entry[3] in 'BE']
    if args.clock:
        pending=[(k,i,3,a) for i in range(12) for k in 'ivm' for a in 'EMFBGPSTUV']
    if args.visits:
        pending=[(k,i,200,a) for i in [1,0,*range(2,12)] for k in 'iv' for a in 'VL']
    if args.trace:
        pending=[entry for entry in pending if entry[2]==3]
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
    if args.clock:
        print('Completed 360 closed year-three clock comparisons')
    elif args.network_audit:
        print('Reproduced 72 closed checks')
    elif args.network:
        print('Completed 180 closed checks and 180 two-century trajectories')
    elif args.visits:
        print('Completed 48 matched visit controls')
    elif args.trace:
        print('Verified all 108 passive replays')
    elif args.field:
        print('Completed 108 closed checks, 108 two-century trajectories and 36 unharvested rivers')
    else:
        print('Completed 144 closed checks and 144 two-century trajectories')


if __name__=='__main__':
    main()
