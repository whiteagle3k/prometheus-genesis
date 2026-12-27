#!/usr/bin/env bash
set -euo pipefail
export TMPDIR="${1:?pass absolute scratch directory}"
test -d "$TMPDIR/scale"
export EVOSIM_FRONTIER=B EVOSIM_ROUTES=B EVOSIM_ROUTE_PANEL=B
unset EVOSIM_LOGISTICS EVOSIM_VALIDATE_SUPPLY EVOSIM_SUPPLY EVOSIM_SCALE_CHECK
for i in ${INDICES:-0 1 2 3 4 5 6 7 8 9 10 11}; do for kind in ${TERRAINS:-i m}; do echo "$i $kind"; done; done |
  xargs -P "${JOBS:-8}" -n2 bash -ec '
    flag=--camps
    if [[ $2 == m ]];then flag=--mainland;fi
    p="$TMPDIR/scale/$2$1"
    case "$0" in
      mobility) start=1;end=M;export EVOSIM_LOGISTICS=mobility ;;
      check) start=2;end=3;export EVOSIM_SCALE_CHECK=1 ;;
      *) exit 2 ;;
    esac
    grep -qx "balance 0" "$p.$start.log"
    # Concurrent requests for a seed in the same private batch share a
    # single continuation. The completed marker follows all ledger writes.
    if ! mkdir "$p.$end.running" 2>/dev/null;then
      for n in {1..1200};do
        [[ -d "$p.$end.running" ]] || break
        sleep 2
      done
      test ! -d "$p.$end.running"
      test -s "$p.$end"
      test "$p.$end.ready" -nt "$p.$start"
      grep -qx "balance 0" "$p.$end.log"
      exit
    fi
    release_scale_slot(){ rmdir "$p.$end.running"; }
    trap release_scale_slot EXIT
    if [[ -s "$p.$end" && "$p.$end.ready" -nt "$p.$start" ]]; then
      grep -qx "balance 0" "$p.$end.log"
      exit
    fi
    node tools/river-access.mjs "$1" B "$p.$end" "$p.$start" "$flag" >"$p.$end.log" 2>&1
    grep -qx "balance 0" "$p.$end.log"
    touch "$p.$end.ready"
  ' "${2:?use mobility or check}"
