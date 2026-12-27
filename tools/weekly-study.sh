#!/usr/bin/env bash
# Run from the Genesis root. Use an empty task directory on first run.
set -euo pipefail
export TMPDIR="${1:?supply an absolute scratch directory}"
test -d "$TMPDIR"
cases_for_study(){
  for kind in i m; do
    for i in {0..11}; do
      for arm in B C A D; do
        if [[ ($arm != C || $kind == m) && ($arm != D || $kind == i) ]]; then echo "$i $kind $arm"; fi
      done
    done
  done
}
if [[ ${REUSE_HOURLY:-0} != 1 ]]; then
  cases_for_study | awk '$3=="A"{print $1,$2}' | xargs -P "${JOBS:-8}" -n2 bash -ec '
    p="$TMPDIR/$2$1"
    flag=--camps
    if [[ $2 == m ]]; then flag=--mainland; fi
    node tools/river-access.mjs "$1" B "$p" "$flag" >"$p.log" 2>&1
    node tools/river-access.mjs "$1" B "${p}2" "$p" "$flag" >"${p}2.log" 2>&1
  ' hourly
fi
cases_for_study | xargs -P "${JOBS:-8}" -n3 bash -ec '
  p="$TMPDIR/$2$1"
  node tools/weekly-study.mjs "$1" "$2" "$3" "${p}2" >"$p.$3.json" 2>"$p.$3.err"
  node tools/weekly-study.mjs "$1" "$2" "$3" "$p" 2 >"$p.$3.check" 2>>"$p.$3.err"
' continuation
python3 tools/weekly-report.py "$TMPDIR"
