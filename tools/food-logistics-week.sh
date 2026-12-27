#!/usr/bin/env bash
# Same local boundary as the hourly validation, including on the mainland.
set -euo pipefail
export TMPDIR="${1:?pass the same scratch directory}"
export EVOSIM_ROUTE_PANEL=B EVOSIM_WEEKLY_STUDY=J EVOSIM_SUPPLY=B EVOSIM_VALIDATE_SUPPLY=1
for i in {0..11}; do for k in i m; do echo "$i $k"; done; done |
  xargs -P "${JOBS:-8}" -n2 bash -ec '
    path="$TMPDIR/B/$2$1.B2"
    grep -qx "balance 0" "$path.log"
    node tools/weekly-study.mjs "$1" "$2" B "$path" 3 B >"$path.week" 2>"$path.week.err"
  ' validate
