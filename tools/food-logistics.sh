#!/usr/bin/env bash
# Run from the project root with an empty private scratch directory.
set -euo pipefail
export TMPDIR="${1:?pass an absolute scratch directory}"
test -d "$TMPDIR"
export EVOSIM_FRONTIER=B EVOSIM_ROUTES=B EVOSIM_ROUTE_PANEL=B
unset EVOSIM_LOGISTICS
case ${2:?use control, hourly, carry or long} in
  control)
    mkdir -p "$TMPDIR/A"
    bash tools/routes-hourly.sh "$TMPDIR/A" B
    ;;
  hourly)
    mkdir -p "$TMPDIR/B" "$TMPDIR/C"
    for i in {0..11}; do
      for k in i m; do
        for arm in C B; do echo "$i $k $arm"; done
      done
    done | xargs -P "${JOBS:-8}" -n3 bash -ec '
      original="$TMPDIR/A/$2$1.B"
      grep -qx "balance 0" "$original.log"
      flag=--camps
      if [[ $2 == m ]]; then flag=--mainland; fi
      out="$TMPDIR/$3/$2$1.B2"
      export EVOSIM_LOGISTICS=travel
      if [[ $3 == B ]]; then export EVOSIM_LOGISTICS=combined; fi
      node tools/river-access.mjs "$1" B "$out" "$original" "$flag" >"$out.log" 2>&1
      grep -qx "balance 0" "$out.log"
    ' hourly
    ;;
  carry)
    mkdir -p "$TMPDIR/F"
    for i in {0..11}; do for k in i m; do echo "$i $k"; done; done |
    xargs -P "${JOBS:-8}" -n2 bash -ec '
      original="$TMPDIR/A/$2$1.B"
      grep -qx "balance 0" "$original.log"
      flag=--camps
      if [[ $2 == m ]]; then flag=--mainland; fi
      out="$TMPDIR/F/$2$1.B2"
      EVOSIM_LOGISTICS=carry node tools/river-access.mjs "$1" B "$out" "$original" "$flag" >"$out.log" 2>&1
      grep -qx "balance 0" "$out.log"
    ' carry
    ;;
  long)
    export EVOSIM_WEEKLY_STUDY=J
    for i in {0..11}; do for k in i m; do
      for arm in ${ARMS:-A B C D E F}; do echo "$i $k $arm"; done
    done; done | xargs -P "${JOBS:-8}" -n3 bash -ec '
      source=$3
      if [[ $3 == D ]]; then source=B; fi
      if [[ $3 == E ]]; then source=A; fi
      export EVOSIM_SUPPLY=$3
      p="$TMPDIR/$source/$2$1.B2"
      out="$TMPDIR/$3/$2$1"
      mkdir -p "$TMPDIR/$3"
      grep -qx "balance 0" "$p.log"
      node tools/weekly-study.mjs "$1" "$2" B "$p" 200 B >"$out.200.json" 2>"$out.err"
    ' long
    ;;
  *) exit 2 ;;
esac
