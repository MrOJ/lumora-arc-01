import { readFileSync, writeFileSync, unlinkSync } from 'node:fs'
const file = 'dist/index.html'
const html = readFileSync(file, 'utf8')
const asset = html.match(/<script type="module"[^>]*src="\.\/(assets\/[\w.-]+\.js)"[^>]*><\/script>/)
if (!asset) throw Error('Vite entry missing')
const js = readFileSync('dist/' + asset[1], 'utf8').replaceAll('</script', '<\\/script')
const license = readFileSync('node_modules/three/LICENSE', 'utf8')
writeFileSync(
  file,
  html.replace(asset[0], () => '<script type="module">/*\n' + license + '\n*/\n' + js + '</script>'),
)
unlinkSync('dist/' + asset[1])
