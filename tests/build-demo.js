import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';
import { readFileSync, writeFileSync } from 'node:fs';
const read = (p) => readFileSync(p, 'utf8');
const kr = 'node_modules/pretendard/dist/';
const koreanFont = readFileSync(kr + 'web/variable/woff2/PretendardVariable.woff2').toString('base64');
const base = (p) => readFileSync('public/' + p).toString('base64');
const pg = 'node_modules/@electric-sql/pglite/';
const blob = (p) => gzipSync(readFileSync(pg + 'dist/pglite.' + p), { level: 9 }).toString('base64');
const source = read('SATOJ-init-v1.2.sql');
const seed = [...source.matchAll(/\('(\d{17,20})','([^']+)',/g)];
if (seed.length !== 2) throw Error('초기 사원 두 명을 확인해 주세요.');
const schema = seed.reduce(
  (text, [, id, name], i) =>
    text.replaceAll(id, String(i + 1).repeat(17)).replaceAll(name, i ? '체험반장' : '체험기사'),
  source,
);
const js = await build({
  entryPoints: ['tests/preview.js'],
  format: 'esm',
  bundle: true,
  write: false,
  minify: true,
  target: 'es2022',
  external: ['node:*'],
});
const script = js.outputFiles[0].text
  .replaceAll('</script', '<\\/script')
  .replaceAll('brand.webp', 'data:image/webp;base64,' + base('brand.webp'))
  .replaceAll('map.webp', 'data:image/webp;base64,' + base('map.webp'));
const data = (id, value) => '<script type="text/plain" id="' + id + '">' + value + '</script>';
const html = read('public/index.html')
  .replaceAll('favicon.png', 'data:image/png;base64,' + base('favicon.png'))
  .replace('  <script type="module" src="app.js"></script>', '')
  .replace(
    '<link rel="stylesheet" href="style.css">',
    () =>
      `<style>@font-face{font-family:'Pretendard Variable';font-weight:45 920;font-display:swap;src:url(data:font/woff2;base64,${koreanFont}) format('woff2')}` +
      read('public/style.css').replaceAll(
        'fonts/open-sans.woff2',
        'data:font/woff2;base64,' + base('fonts/open-sans.woff2'),
      ) +
      '</style>',
  )
  .replace(
    '</body>',
    () =>
      data('schema', schema) +
      data('wasm', blob('wasm')) +
      data('fs', blob('data')) +
      data('open-sans-license', read('public/fonts/OFL.txt')) +
      data('pretendard-license', read(kr + 'LICENSE.txt')) +
      data('pglite-license', read(pg + 'LICENSE')) +
      '<script type="module">' +
      script +
      '</script></body>',
  );
writeFileSync('SATOJ-demo.html', html);
