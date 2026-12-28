#!/usr/bin/env bash
# Independent hourly calibration and holdout. Private checkpoints only.
set -euo pipefail
export TMPDIR="${1:?pass an absolute path to private scratch}"
test -d "$TMPDIR"
export EVOSIM_FRONTIER=B EVOSIM_ROUTES=B EVOSIM_ROUTE_PANEL=B EVOSIM_DAY_ONE=1
unset EVOSIM_TRIP_BIRTH EVOSIM_LOGISTICS EVOSIM_VALIDATE_SUPPLY EVOSIM_SUPPLY EVOSIM_SCALE_CHECK EVOSIM_COHORT
if [[ ${EVOSIM_FIELD_DIET:-0} == 1 ]];then export EVOSIM_TRIP_BIRTH=1;fi
mkdir -p "$TMPDIR/hourly"
mode=${EVOSIM_FIELD_DIET:-0}
if [[ -f "$TMPDIR/hourly/mode" ]];then
  [[ $(cat "$TMPDIR/hourly/mode") == "$mode" ]]
elif [[ $mode == 1 && -n $(find "$TMPDIR/hourly" -name '*.ok' -print -quit) ]];then
  echo 'Use a new checkpoint directory for field diets' >&2
  exit 1
fi
echo "$mode" > "$TMPDIR/hourly/mode"
for i in ${INDICES:-0 1 2 3 4 5 6 7 8 9 10 11};do
  for k in ${PANELS:-i v m};do echo "$i $k";sleep "${STAGGER:-0}";done
done | xargs -P "${JOBS:-8}" -n2 bash -ec '
  p="$TMPDIR/hourly/$2$1"
  flag=--camps
  if [[ $2 == m ]];then flag=--mainland;fi
  if [[ $2 == h ]];then export EVOSIM_COHORT=holdout;fi
  if [[ $2 == v ]];then export EVOSIM_COHORT=validation;fi
  previous=()
  for y in 1 2 3;do
    if [[ $y == 3 && ${EVOSIM_FIT_ONLY:-0} == 1 ]];then break;fi
    if [[ $y == 3 ]];then export EVOSIM_SCALE_CHECK=1;fi
    file="$p.$y"
    if [[ ! -f $file.ok ]];then
      node tools/river-access.mjs "$1" B "$file" "${previous[@]}" "$flag" >"$file.log" 2>&1
      grep -qx "balance 0" "$file.log"
      test -s "$file"
      touch "$file.ok"
    fi
    previous=("$file")
  done
' study
