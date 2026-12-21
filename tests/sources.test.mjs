import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const root = new URL('../', import.meta.url)
test('The website and offline register cover the citations in the research notes', () => {
  execFileSync('python3', ['tools/sources.py', '--check'], { cwd: root })
  const rows = JSON.parse(readFileSync(new URL('docs/sources.json', root)))
  assert.equal(new Set(rows.map(r => r.url)).size, rows.length)
  for (const row of rows) {
    assert.equal(new URL(row.url).protocol, 'https:')
    assert.ok(row.title && row.topics.length && row.usedIn.length)
    for (const file of row.usedIn) assert.ok(existsSync(new URL(file, root)), file)
  }
})
