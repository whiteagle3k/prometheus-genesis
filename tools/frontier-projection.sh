#!/usr/bin/env bash
# From the Genesis checkout, after frontier-hourly.sh has completed for A and B.
set -euo pipefail
export TMPDIR="${1:?pass the same private scratch directory as the hourly step}"
test -d "$TMPDIR"
for k in i m; do
  for i in {0..11}; do
    for arm in ${ARMS:-A B C D E F G}; do
      if [[ $arm != C || $k == m ]]; then echo "$i $k $arm"; fi
    done
  done
done | xargs -P "${JOBS:-8}" -n3 bash -ec '
  from=B
  if [[ $3 == A || $3 == F ]]; then from=A; fi
  p="$TMPDIR/$2$1.$from"
  out="$TMPDIR/$2$1.$3"
  grep -qx "balance 0" "$p.log"
  grep -qx "balance 0" "${p}2.log"
  node tools/weekly-study.mjs "$1" "$2" B "${p}2" 200 "$3" >"$out.json" 2>"$out.err"
  if [[ $3 == A || $3 == B ]]; then
    node tools/weekly-study.mjs "$1" "$2" B "$p" 2 "$3" >"$out.check" 2>>"$out.err"
  fi
' continuation
