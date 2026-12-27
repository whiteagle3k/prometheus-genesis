#!/usr/bin/env bash
# Year three validation stays closed. Two-century mainland projections
# have the same finite neighbours as the published logistics study.
set -euo pipefail
export TMPDIR="${1:?pass absolute scratch directory}"
test -d "$TMPDIR/scale"
export EVOSIM_ROUTE_PANEL=B EVOSIM_WEEKLY_STUDY=J EVOSIM_SUPPLY=B
unset EVOSIM_VALIDATE_SUPPLY
case ${2:?use short or long} in
  short) export EVOSIM_VALIDATE_SUPPLY=1 END_YEAR=3; arms="A L R S B M";;
  long) export END_YEAR=200; arms="A B M";;
  *) exit 2 ;;
esac
for i in ${INDICES:-0 1 2 3 4 5 6 7 8 9 10 11}; do
  for k in ${TERRAINS:-i m}; do
    for a in ${ARMS:-$arms}; do echo "$i $k $a"; done
  done
done | xargs -P "${JOBS:-8}" -n3 bash -ec '
  export EVOSIM_SCALE="$3"
  base="$TMPDIR/scale/$2$1"
  checkpoint="$base.2"
  if [[ $3 == M ]];then checkpoint="$base.M";fi
  grep -qx "balance 0" "$checkpoint.log"
  node tools/weekly-study.mjs "$1" "$2" B "$checkpoint" "$END_YEAR" B >"$base.$3.$0" 2>"$base.$3.$0.err"
' "$2"
