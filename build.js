import { build } from 'esbuild';
import { appendFileSync, cpSync, readFileSync, rmSync } from 'node:fs';
rmSync('dist', { recursive: true, force: true });
cpSync('public', 'dist', { recursive: true });
// Apple SD Gothic Neo가 없는 기기는 현재 화면에 필요한 글자 묶음만 같은 출처에서 받습니다.
const fontRoot = 'node_modules/pretendard/dist/';
const variable = fontRoot + 'web/variable/';
const subsets = readFileSync(variable + 'pretendardvariable-dynamic-subset.css', 'utf8')
  .replaceAll('./woff2-dynamic-subset/', './fonts/pretendard/');
cpSync(variable + 'woff2-dynamic-subset', 'dist/fonts/pretendard', { recursive: true });
cpSync(fontRoot + 'LICENSE.txt', 'dist/fonts/pretendard/LICENSE.txt');
appendFileSync('dist/style.css', '\n' + subsets);
await build({
  entryPoints: { app: 'client/main.js' },
  bundle: true,
  format: 'esm',
  splitting: true,
  minify: true,
  target: 'es2022',
  outdir: 'dist',
});
