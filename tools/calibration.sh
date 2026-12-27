#!/usr/bin/env bash
# First regenerate the hourly reference with routes-hourly.sh "$scratch" B.
set -euo pipefail
export TMPDIR="${1:?pass the same private task directory}"
export EVOSIM_ROUTE_PANEL=B
case ${2:?use validation or long} in
  validation) suffix=''; years=2; arms="A B C D E F H J" ;;
  long) suffix=2; years=200; arms="A B C D E F G H J" ;;
  *) exit 2 ;;
esac
export suffix years
for k in i m; do
  for i in {0..11}; do
    for a in ${ARMS:-$arms}; do echo "$i $k $a"; done
  done
done | xargs -P "${JOBS:-8}" -n3 bash -ec '
  p="$TMPDIR/$2$1.B$suffix"
  out="$TMPDIR/$2$1.$3.$years"
  grep -qx "balance 0" "$p.log"
  export EVOSIM_WEEKLY_STUDY="$3"
  node tools/weekly-study.mjs "$1" "$2" B "$p" "$years" B >"$out.json" 2>"$out.err"
' calibration
