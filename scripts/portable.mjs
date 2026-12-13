// Inline the production bundle and its locally licensed textures for file:// play.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../dist/', import.meta.url))
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8')
let html = read('index.html')
const assets = fs.readdirSync(path.join(root, 'art'))
const dataURL = (file) =>
  'data:' +
  {
    '.svg': 'image/svg+xml',
    '.jpg': 'image/jpeg',
    '.woff2': 'font/woff2',
    '.mp3': 'audio/mpeg',
    '.mp4': 'video/mp4',
    '.bin': 'application/octet-stream',
    '.hdr': 'application/octet-stream',
  }[path.extname(file)] +
  ';base64,' +
  fs.readFileSync(path.join(root, file)).toString('base64')
const images = Object.fromEntries(assets.map((file) => ['./art/' + file, dataURL('art/' + file)]))
images['./music/high-walk.mp3'] = dataURL('music/high-walk.mp3')
html = html
  .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, src) => {
    const bundle = read(src).replaceAll('</script', '<\\/script')
    return (
      '<script type="module">/*' +
      read('ART-CREDITS.txt') +
      read('THREE-LICENSE.txt') +
      read('title/Cinzel-LICENSE.txt') +
      read('title/Lora-LICENSE.txt') +
      '*/window.vigilAssets=' +
      JSON.stringify(images) +
      ';\n' +
      bundle +
      '</script>'
    )
  })
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, src) => '<style>' + read(src).replaceAll('../title/', './title/') + '</style>',
  )
for (let svg of ['sigil.svg', 'flask.svg', 'ash.svg']) html = html.replaceAll('./' + svg, dataURL(svg))
for (const file of fs.readdirSync(path.join(root, 'title'))) {
  if (file.endsWith('.txt')) continue
  const url = './title/' + file
  if (!html.includes(url)) throw Error('Missing title asset ' + url)
  html = html.replaceAll(url, dataURL('title/' + file))
}
if (html.includes('.data:font')) throw Error('Invalid inline font path')
if (html.includes('crossorigin src') || !html.includes('window.vigilAssets'))
  throw Error('Unexpected Vite HTML')
fs.writeFileSync(new URL('../Vigil of Ash.html', import.meta.url), html)
console.log('Standalone edition built · ' + (Buffer.byteLength(html) / 1048576).toFixed(1) + ' MiB')
