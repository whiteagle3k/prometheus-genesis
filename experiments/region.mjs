import { regionalRun, scenarios } from '../src/region.js'
const trials = 1000
console.log(
  'scenario,network,trials,mean_neanderthal_bands,p05,median,p95,no_neanderthal_bands,no_sapiens_bands,mean_neanderthal_ancestry_pct,mean_mixed_boundaries',
)
for (const local of [false, true])
  for (const setup of [
    ...scenarios,
    { name: 'Lower influx', outside: 0.05, source: 0 },
    { name: 'Lower turnover', outside: 0.1, source: 0, turnover: 6 },
    { name: 'No mixing', outside: 0.1, source: 0, mixing: 0 },
  ]) {
    const end = Array.from({ length: trials }, (_, i) => regionalRun(i + 1, { ...setup, local }).at(-1))
    const n = end.map((r) => r.n).sort((a, b) => a - b)
    const avg = (key) => (end.reduce((s, r) => s + r[key], 0) / trials).toFixed(3)
    console.log(
      [
        setup.name,
        local ? 'neighbors' : 'global',
        trials,
        avg('n'),
        n[49],
        n[499],
        n[949],
        n.filter((v) => !v).length,
        n.filter((v) => v === 100).length,
        avg('ancestry'),
        avg('boundaries'),
      ].join(','),
    )
  }
