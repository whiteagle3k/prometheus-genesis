#!/usr/bin/env bash
set -euo pipefail
export TMPDIR="${1:?pass an empty absolute scratch directory}"
export EVOSIM_FRONTIER=B
test -d "$TMPDIR"
for k in i m; do for i in {0..11}; do echo "$i $k ${2:?use A or B}"; done; done |
xargs -P "${JOBS:-8}" -n3 bash -ec '
  p="$TMPDIR/$2$1.$3"
  export EVOSIM_ROUTES="$3"
  flag=--camps
  if [[ $2 == m ]]; then flag=--mainland; fi
  node tools/river-access.mjs "$1" B "$p" "$flag" >"$p.log" 2>&1
  node tools/river-access.mjs "$1" B "${p}2" "$p" "$flag" >"${p}2.log" 2>&1
  grep -qx "balance 0" "$p.log"
  grep -qx "balance 0" "${p}2.log"
' hourly
