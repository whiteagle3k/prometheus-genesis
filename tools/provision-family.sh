#!/usr/bin/env bash
# Post-study sensitivity check for the birth on the journey in world 10949.
# Never overwrite the original A/B trajectories.
set -euo pipefail
export TMPDIR="${1:?pass the private study directory}"
test -f "$TMPDIR/hourly/i9.1.ok"
cd "$(dirname "$0")/.."
export EVOSIM_FRONTIER=B EVOSIM_ROUTES=B EVOSIM_ROUTE_PANEL=B EVOSIM_DAY_ONE=1 EVOSIM_TRIP_BIRTH=1
unset EVOSIM_LOGISTICS EVOSIM_VALIDATE_SUPPLY EVOSIM_SUPPLY EVOSIM_SCALE_CHECK EVOSIM_COHORT
p="$TMPDIR/family"
if ! test -e "$p.1.days";then ln -s "$TMPDIR/hourly/i9.1.days" "$p.1.days";fi
cmp "$TMPDIR/hourly/i9.1.days" "$p.1.days"
for y in 2 3;do
  prior="$TMPDIR/hourly/i9.1"
  if [[ $y == 3 ]];then export EVOSIM_SCALE_CHECK=1;prior="$p.2";fi
  if ! test -s "$p.$y";then
    node tools/river-access.mjs 9 B "$p.$y" "$prior" --camps >"$p.$y.log"
  fi
  grep -qx 'balance 0' "$p.$y.log"
done
export EVOSIM_WEEKLY_STUDY=J EVOSIM_SUPPLY=B EVOSIM_SCALE=B EVOSIM_GENERATION=F EVOSIM_CADENCE=B
export p
printf '%s\n' A S R B | xargs -P 4 -n1 bash -ec '
  export EVOSIM_PROVISIONING="$1"
  node tools/weekly-study.mjs 9 i B "$p.2" 200 B > "$p.200.$1"
' replay
python3 - "$TMPDIR" <<'PY'
import json
from pathlib import Path
import sys
root=Path(sys.argv[1])
for label in ['hourly/i9','family']:
    w=json.loads((root/(label+'.3')).read_bytes())
    assert w['origin']==10949 and w['time']==26288
    child=w['people'][81]
    assert child['born']==17010 and child['parents'][0]==39
    trip=next(t for t in w['movements'] if t.get('start')==16992 and 39 in t['ids'])
    assert (81 in trip['ids'])==(label=='family')
    print(label,'arrival',trip['at'],'members',trip['ids'],'died',child.get('died'))
    for arm in 'ASRB':
        prefix='forecast/i9' if label=='hourly/i9' else label
        d=json.loads((root/(prefix+'.200.'+arm)).read_bytes())
        assert d['seed']==10949 and d['provisioning']==arm and len(d['annual'])==199
        r=d['annual'][-1]
        assert r['people']==72+r['births']-r['deaths'] and r['year']==200
        print(arm,'people',r['people'],'pairs',r['pairs'],'hunger',r['hungerDeaths'])
PY
