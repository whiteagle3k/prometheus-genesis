#!/usr/bin/env bash
# From the Genesis root, after or alongside food-scale.sh initial.
set -euo pipefail
export TMPDIR="${1:?absolute private scratch directory}"
test -d "$TMPDIR"
export EVOSIM_FRONTIER=B EVOSIM_ROUTES=B EVOSIM_ROUTE_PANEL=B
unset EVOSIM_LOGISTICS EVOSIM_VALIDATE_SUPPLY EVOSIM_SUPPLY EVOSIM_SCALE_CHECK EVOSIM_COHORT
mkdir -p "$TMPDIR/scale"
if [[ $2 == validation ]];then
  export EVOSIM_COHORT=validation
  printf '%s\n' ${INDICES:-0 1 2 3 4 5 6 7 8 9 10 11} | xargs -P "${JOBS:-8}" -n1 bash -ec '
    p="$TMPDIR/scale/v$1"
    node tools/river-access.mjs "$1" B "$p.1" --camps >"$p.1.log" 2>&1
    grep -qx "balance 0" "$p.1.log"
    EVOSIM_LOGISTICS=combined node tools/river-access.mjs "$1" B "$p.2" "$p.1" --camps >"$p.2.log" 2>&1
    grep -qx "balance 0" "$p.2.log"
  ' initial
  exit
fi
if [[ $2 == hourly ]];then
  export EVOSIM_COHORT=validation EVOSIM_SCALE_CHECK=1
  printf '%s\n' ${INDICES:-0 1 2 3 4 5 6 7 8 9 10 11} | xargs -P "${JOBS:-8}" -n1 bash -ec '
    p="$TMPDIR/scale/v$1"
    node tools/river-access.mjs "$1" B "$p.3" "$p.2" --camps >"$p.3.log" 2>&1
    grep -qx "balance 0" "$p.3.log"
  ' reference
  exit
fi
export EVOSIM_WEEKLY_STUDY=J EVOSIM_SUPPLY=B EVOSIM_SCALE=B
case "$2" in
  long) export horizon=200 ;;
  short) export horizon=3 EVOSIM_VALIDATE_SUPPLY=1 ;;
  *) exit 2 ;;
esac
for i in ${INDICES:-0 1 2 3 4 5 6 7 8 9 10 11};do
  for kind in ${GROUPS_TO_RUN:-m i v};do
    for arm in ${ARMS:-A B F K};do echo "$i $kind $arm";done
  done
done | xargs -P "${JOBS:-8}" -n3 bash -ec '
  p="$TMPDIR/scale/$2$1"
  kind=$2
  if [[ $2 == v ]];then export EVOSIM_COHORT=validation; kind=i;fi
  out="$p.$horizon.$3"
  EVOSIM_GENERATION="$3" node tools/weekly-study.mjs "$1" "$kind" B "$p.2" "$horizon" B >"$out" 2>"$out.err"
' study
