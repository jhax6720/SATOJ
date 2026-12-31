import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
const version = JSON.parse(readFileSync('package.json')).dependencies['@supabase/supabase-js'];
await build({
  entryPoints: ['server/edge.js'],
  bundle: true,
  platform: 'neutral',
  format: 'esm',
  target: 'es2022',
  external: ['node:*', 'npm:*'],
  alias: { '@supabase/supabase-js': 'npm:@supabase/supabase-js@' + version },
  banner: { js: '// SATOJ v1.2.0 · Supabase Edge Function · 서버 전용 · npm run edge 로 재생성' },
  footer: { js: 'Deno.serve(handleEdge);' },
  outfile: 'supabase/functions/satoj/index.js',
});
