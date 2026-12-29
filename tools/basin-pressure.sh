#!/usr/bin/env bash
set -euo pipefail
export TMPDIR="${1:?pass an absolute study path}"
export EVOSIM_FRONTIER=B EVOSIM_ROUTES=B EVOSIM_ROUTE_PANEL=B EVOSIM_DAY_ONE=1
export EVOSIM_FIELD_DIET=1 EVOSIM_TRIP_BIRTH=1 EVOSIM_CROP_AUDIT=1 EVOSIM_SCALE_CHECK=1
mkdir -p "$TMPDIR/pressure"
for index in 0 2 1 3;do
  p="$TMPDIR/hourly/m$index"
  test -f "$p.3.ok"
  echo "$index"
done | xargs -P 4 -n1 bash -ec '
  p="$TMPDIR/hourly/m$1"
  out="$TMPDIR/pressure/m$1"
  export EVOSIM_BASIN_REMOVALS="$p.3.days"
  node tools/river-access.mjs "$1" B "$out" "$p.2" --mainland >"$out.log" 2>&1
  grep -qx "balance 0" "$out.log"
' study
