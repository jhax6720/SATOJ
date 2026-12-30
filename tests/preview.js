// 이 파일은 로컬 체험판 전용이며 Vercel 배포에는 포함되지 않습니다.
import { PGlite } from '@electric-sql/pglite';
import { start } from '../client/ui.js';
import { fixture, testSchema, rpc } from './fixture.js';
const byId = (id) => document.getElementById(id);
const inflate = async (id) => {
  const bin = Uint8Array.from(atob(byId(id).textContent.trim()), (c) => c.charCodeAt(0));
  const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
};
let db,
  active = false;
const key = 'd'.repeat(64),
  files = new Map();
const call = (op, params) => rpc(db, key, op, params);
async function login() {
  byId('main').innerHTML = '<section class="panel login">체험용 데이터베이스를 여는 중입니다…</section>';
  try {
    if (!db) {
      const [wasm, fs] = await Promise.all([inflate('wasm'), inflate('fs')]);
      db = new PGlite({ wasmModule: await WebAssembly.compile(wasm), fsBundle: new Blob([fs]) });
      await db.exec(fixture);
      await db.exec(testSchema(byId('schema').textContent));
      await db.exec(
        "update satoj_private.employees set name='체험기사',grade='수습사원' where id='11111111111111111'",
      );
    }
    await call('login', { id: '11111111111111111' });
    active = true;
  } catch (e) {
    db = null;
    byId('main').textContent = '체험판을 열지 못했습니다. PC에서 최신 Chrome 또는 Edge로 열어 주세요.';
    throw e;
  }
}
async function advance(time) {
  await db.query(
    "update satoj_private.test_time set value=case when $1::timestamptz>value then $1::timestamptz else value+interval '1 minute' end",
    [time || null],
  );
}
async function request(op, params = {}) {
  if (!active) throw Object.assign(new Error('로그인이 필요합니다.'), { status: 401 });
  if (op === 'logout') active = false;
  if (op === 'upload') {
    const f = params.get('file'),
      id = params.get('id');
    if (!/^(image\/(jpeg|webp|png)|application\/pdf)$/.test(f.type))
      throw new Error('파일 형식을 확인하세요.');
    const path = crypto.randomUUID();
    await call('file_add', { id, label: f.name, bytes: f.size, path });
    files.set(path, URL.createObjectURL(f));
    return {};
  }
  const result = await call(op, params);
  if (op === 'file_get') return { url: files.get(result.path) };
  if (op === 'file_remove') {
    URL.revokeObjectURL(files.get(result.path));
    files.delete(result.path);
  }
  if (result.hook) {
    await call('hook_ack', { id: result.hook.id, result: 'sent' });
    return { time: result.hook.detail.time };
  }
  return result;
}
start({ request, preview: { login, advance } });
