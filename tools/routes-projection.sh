#!/usr/bin/env bash
# A/B with matched continents. C and E isolate each change, D/F restore two contacts.
set -euo pipefail
export TMPDIR="${1:?pass the same private scratch directory as the hourly step}"
test -d "$TMPDIR"
for k in i m; do
  for i in {0..11}; do
    for arm in ${ARMS:-A B C D E F}; do
      if [[ $arm == A || $arm == B || $k == m ]]; then echo "$i $k $arm"; fi
    done
  done
done | xargs -P "${JOBS:-8}" -n3 bash -ec '
  from=B
  if [[ $3 == [AEF] ]]; then from=A; fi
  trial=B
  if [[ $3 == [DF] ]]; then trial=C; fi
  export EVOSIM_ROUTE_PANEL="$3"
  p="$TMPDIR/$2$1.$from"
  out="$TMPDIR/$2$1.$3"
  grep -qx "balance 0" "$p.log"
  grep -qx "balance 0" "${p}2.log"
  node tools/weekly-study.mjs "$1" "$2" B "${p}2" 200 "$trial" >"$out.json" 2>"$out.err"
  if [[ $3 == A || $3 == B ]]; then
    node tools/weekly-study.mjs "$1" "$2" B "$p" 2 "$trial" >"$out.check" 2>>"$out.err"
  fi
' continuation
