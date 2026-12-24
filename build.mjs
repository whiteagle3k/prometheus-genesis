import { build } from 'esbuild'
import { readFileSync as read, writeFileSync } from 'node:fs'
const js = (
  await build({
    entryPoints: ['src/entry.js'],
    bundle: true,
    loader: { '.mp3': 'base64' },
    format: 'iife',
    minify: true,
    write: false,
    target: 'es2021',
  })
).outputFiles[0].text
const html = read('src/index.html', 'utf8')
  .replace('/*CSS*/', () => ['style', 'game', 'setupLook', 'welcome', 'nature', 'cinema', 'audio'].map(name => read('src/' + name + '.css', 'utf8')).join('\n'))
  .replace('/*ISLAND_ART*/', () => read('web/island.svg').toString('base64'))
  .replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'))
writeFileSync('Genesis.html', html + '\n<!--\n' + read('THREE-LICENSE.txt','utf8') + '\n-->\n')
