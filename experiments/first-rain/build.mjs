// Run from the repository root with a destination outside the served site.
import { build } from 'esbuild'
import { readFileSync as read, writeFileSync } from 'node:fs'

const destination = process.argv[2]
if (!destination?.endsWith('.html')) throw Error('Supply a destination HTML file.')
const { outputFiles } = await build({
  entryPoints: ['experiments/first-rain/play.js'],
  bundle: true, format: 'iife', target: 'es2021', minify: true, write: false,
})
const html = read('experiments/first-rain/index.html','utf8')
  .replace('/*JS*/', () => outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
writeFileSync(destination, html + '\n<!--\n' + read('THREE-LICENSE.txt','utf8') + '\n-->\n', { flag: 'wx' })
