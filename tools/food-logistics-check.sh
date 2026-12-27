#!/usr/bin/env bash
set -euo pipefail
export TMPDIR="${1:?pass the same scratch directory}"
for i in {0..11}; do for k in i m; do echo "$i $k"; done; done |
  xargs -P "${JOBS:-8}" -n2 bash -ec '
    path="$TMPDIR/B/$2$1.B2"
    grep -qx "balance 0" "$path.log"
    node tools/food-logistics-check.mjs "$path" "$2" "$1" >"$path.check" 2>"$path.check.err"
  ' check
