#!/usr/bin/env bash
# Run from the Genesis root. Use a fresh private scratch directory.
set -euo pipefail
export TMPDIR="${1:?pass absolute scratch directory}"
test -d "$TMPDIR"
export EVOSIM_FRONTIER=B EVOSIM_ROUTES=B EVOSIM_ROUTE_PANEL=B
unset EVOSIM_LOGISTICS EVOSIM_VALIDATE_SUPPLY EVOSIM_SUPPLY EVOSIM_SCALE_CHECK
mkdir -p "$TMPDIR/scale"
for i in {0..11}; do for kind in i m; do echo "$i $kind"; done; done |
  xargs -P "${JOBS:-8}" -n2 bash -ec '
    flag=--camps
    if [[ $2 == m ]];then flag=--mainland;fi
    p="$TMPDIR/scale/$2$1"
    case "$0" in
      initial)
        node tools/river-access.mjs "$1" B "$p.1" "$flag" >"$p.1.log" 2>&1
        grep -qx "balance 0" "$p.1.log"
        EVOSIM_LOGISTICS=combined node tools/river-access.mjs "$1" B "$p.2" "$p.1" "$flag" >"$p.2.log" 2>&1
        grep -qx "balance 0" "$p.2.log"
        ;;
      *) exit 2 ;;
    esac
  ' "${2:?use initial}"
