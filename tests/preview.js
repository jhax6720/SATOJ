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
async function login(id = '11111111111111111') {
  byId('main').innerHTML = '<section class="panel login">체험용 데이터베이스를 여는 중입니다…</section>';
  try {
    if (!db) {
      const [wasm, fs] = await Promise.all([inflate('wasm'), inflate('fs')]);
      db = new PGlite({ wasmModule: await WebAssembly.compile(wasm), fsBundle: new Blob([fs]) });
      await db.exec(fixture);
      await db.exec(testSchema(byId('schema').textContent));

      // 가상 사원과 예시 보고서는 이 체험판 메모리 안에서만 사용합니다.
      await db.exec(`
        update satoj_private.employees set name='체험기사',grade='수습사원' where id='11111111111111111';
        insert into satoj_private.employees(id,name,grade,route,employment,active) values
          ('33333333333333333','서지우','사원','101','재직',true),
          ('44444444444444444','한도윤','선임','101','휴직',false),
          ('55555555555555555','최윤서','사원','202','퇴직',false);
        insert into satoj_private.shifts(employee,started,stopped,submitted,memo) values
          ('33333333333333333','2026-12-30 10:00+09','2026-12-30 10:54+09','2026-12-30 10:58+09','월송항에서 회차 후 삼산터미널에 도착했습니다.'),
          ('33333333333333333','2026-12-29 15:00+09','2026-12-29 15:46+09','2026-12-29 15:52+09','차량 점검을 마쳤습니다.'),
          ('33333333333333333','2026-12-28 09:00+09','2026-12-28 09:01+09',null,''),
          ('44444444444444444','2026-12-24 13:00+09','2026-12-24 13:48+09','2026-12-24 13:52+09','특이사항 없이 운행을 마쳤습니다.');
        insert into satoj_private.trips(shift_id,route,vehicle,go_at,back_at,ended)
          select id,'101',case when employee='33333333333333333' then '2031' else '2015' end,
            started+interval '12 minutes',started+interval '24 minutes',stopped-interval '2 minutes'
          from satoj_private.shifts where submitted is not null;
        insert into satoj_private.incidents(shift_id,kind,note,created)
          select id,'특이사항','차내에서 발견한 우산을 터미널 안내소에 인계했습니다.',submitted-interval '1 minute'
          from satoj_private.shifts where started='2026-12-30 10:00+09';
      `);
      const image = document.querySelector('link[rel="icon"]').href.split(',')[1];
      const logo = Uint8Array.from(atob(image), (b) => b.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([logo], { type: 'image/png' }));
      const added = await db.query(
        `insert into satoj_private.files(shift_id,path,label,bytes)
        select id, 'demo/'||id, '삼산여객 로고 (첨부 예시).png', $1
        from satoj_private.shifts where submitted is not null returning path`,
        [logo.length],
      );
      for (const row of added.rows) files.set(row.path, url);
    }
    await call('login', { id });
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
  const result = await call(op, params).catch((err) => {
    throw Object.assign(err, { status: err.message === 'AUTH' ? 401 : 403 });
  });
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
start({ request, preview: { login, advance, leaveId: '44444444444444444' } });
