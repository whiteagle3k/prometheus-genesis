# Foragers on a closed island

[Open the annual record](index.html) · [Test random transmission](drift.html) · [Compare age models](../calibration.md) · [Settlement and ancestry methods](../settlements/README.md)

The starting island, seed 731, six camps, 72 founders and 26 inherited traits match the Standard island run. Foragers introduces a separate stream for weather, a background mortality curve at all ages and a higher daily conception coefficient. Body calculations use rounded mass powers for reproducibility across engines. As in the original comparison, this world has no immigration, restocking or invention trials. Multiple rules change together. Use the matched 100-year comparisons to separate the demographic changes.

The survival panel reports outcomes by century of birth. Counts and eligible denominators are available in [summary.json](summary.json). The mean birth interval within each century omits intervals spanning two centuries. The overall interval includes all observed consecutive births to the same mother.

## Reproduce

Run from the project root with an empty working directory in `$WORK`.

```sh
node run.mjs 5000 731 "$WORK/foragers.json" forager > "$WORK/foragers.log"
node experiments/settlements.mjs "$WORK/foragers.log" "$WORK/foragers.json" "$WORK/foragers"
node experiments/drift.mjs "$WORK/foragers"
```
