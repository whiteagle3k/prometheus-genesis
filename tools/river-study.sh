#!/usr/bin/env bash
# Run from the Genesis checkout with a private scratch directory.
set -euo pipefail
export TMPDIR="${1:?Pass an existing private scratch directory}"
test -d "$TMPDIR"
export EVOSIM_ENTITIES=native
export REUSE_HOURLY="${REUSE_HOURLY:-0}"
for i in {0..11}; do
  printf '%sA\n%sB\n' "$i" "$i"
done | xargs -P "${JOBS:-4}" -n 1 bash -ec '
  i=${1%?}
  arm=${1#"$i"}
  file="$TMPDIR/$1"
  if [[ "$REUSE_HOURLY" != 1 ]]; then
    node tools/river-access.mjs "$i" "$arm" "$file" > "$file.log"
    node tools/river-access.mjs "$i" "$arm" "${file}2" "$file" > "${file}2.log"
  fi
  grep -qx "balance 0" "$file.log"
  grep -qx "balance 0" "${file}2.log"
  node tools/river-follow.mjs "$i" "$arm" "$file" access > "$file.csv"
  node tools/river-follow.mjs "$i" "$arm" "${file}2" access > "${file}2.csv"
  node tools/river-follow.mjs "$i" "$arm" "${file}2" closed > "${file}2closed.csv"
' run
node tools/river-fit.mjs "$TMPDIR"
node tools/river-validation.mjs "$TMPDIR" > "$TMPDIR/validation.csv"
python3 tools/river-report.py "$TMPDIR"
