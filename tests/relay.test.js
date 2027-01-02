import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleEdge } from '../server/edge.js';
import { realtimeConfig } from '../lib/settings.js';
import login from '../api/login.js';
import callback from '../api/callback.js';
import work from '../api/work.js';
import { projectURL } from '../lib/project.js';
const origin = 'https://satoj.example.org',
  url = origin + '/api/';
test('Vercel 환경변수 없이 Edge 경유 로그인, 쿠키, 권한과 로그아웃 검증', async (t) => {
  const saved = global.fetch;
  t.after(() => {
    global.fetch = saved;
    delete global.Deno;
  });
  delete process.env.SUPABASE_SECRET_KEY;
  const config = {
    SITE_URL: origin,
    DISCORD_CLIENT_ID: '123',
    DISCORD_CLIENT_SECRET: 'fake',
    SUPABASE_SECRET_KEYS: '{"default":"sb_secret_MOCK"}',
    SUPABASE_PUBLISHABLE_KEYS: '{"default":"sb_publishable_MOCK"}',
  };
  const post = (sid, body, extra = {}) =>
    work.fetch(
      new Request(url + 'work', {
        method: 'POST',
        headers: { origin, 'x-satoj': '1', 'content-type': 'application/json', cookie: sid, ...extra },
        body: JSON.stringify(body),
      }),
    );
  let keys,
    lastRequest,
    reads = 0;
  global.fetch = async (u, o) => {
    const location = new URL(u.url || u);
    if (location.pathname === '/functions/v1/satoj') {
      assert.equal(location.origin, projectURL);
      global.Deno = { env: { get: (k) => config[k] } };
      try {
        return await handleEdge(new Request(u, o));
      } finally {
        delete global.Deno;
      }
    }
    if (location.pathname.endsWith('oauth2/token')) return Response.json({ access_token: 'fake' });
    if (location.pathname.endsWith('users/@me')) return Response.json({ id: '111222333444555666' });
    if (location.pathname.endsWith('/satoj_api')) {
      const b = JSON.parse(o.body);
      if (b.p_op === 'login') keys = b.p_key;
      else assert.equal(b.p_key, keys);
      lastRequest = b;
      if (b.p_op === 'read') reads++;
      if (b.p_op === 'file_get') return Response.json({ path: 'mock/receipt.png' });
      return Response.json({ ok: true });
    }
    if (location.pathname === '/storage/v1/object/sign/satoj-reports/mock/receipt.png') {
      return Response.json({ signedURL: '/object/sign/satoj-reports/mock/receipt.png?token=fixture' });
    }
    throw Error('unexpected endpoint');
  };
  assert.equal((await post('', { op: 'read' })).status, 401);
  const start = await login.fetch(new Request(url + 'login'));
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const cookie = start.headers.get('set-cookie').split(';')[0];
  assert.ok(!cookie.includes(state));
  const good = await callback.fetch(
    new Request(url + 'callback?state=' + state + '&code=test', { headers: { cookie } }),
  );
  assert.equal(good.headers.get('location'), '/');
  const token = good.headers.getSetCookie().find((s) => s.startsWith('__Host-satoj_session='));
  assert.ok(token.includes('HttpOnly') && token.includes('SameSite=Lax'));
  const sid = token.split(';')[0];
  assert.equal((await post(sid, { op: 'profile', id: '3', grade: '사장' })).status, 403);
  assert.equal((await post(sid, { op: 'hook_ack' })).status, 403);
  assert.equal((await post(sid, { op: 'clockin' }, { origin: 'https://other.example.org' })).status, 403);
  assert.equal((await post(sid, { op: 'profile', message: 'a'.repeat(33000) })).status, 413);
  const read = await post(sid, { op: 'read', page: 'status' });
  assert.equal(reads, 1);
  assert.equal(read.status, 200);
  const answer = await read.text();
  assert.ok(
    answer.includes('sb_publishable_MOCK') && !answer.includes('sb_secret_') && !answer.includes(keys),
  );
  const emp = '44444444444444444';
  const page = { page: 'adminReports', reportEmployee: emp, offset: 10 };
  assert.equal((await post(sid, { op: 'read', ...page })).status, 200);
  assert.deepEqual(lastRequest.p, page);
  const change = {
    id: emp,
    grade: '사원',
    name: '가상사원',
    route: '101',
    employment: '휴직',
    active: false,
  };
  assert.equal((await post(sid, { op: 'admin_update', ...change })).status, 200);
  assert.deepEqual(lastRequest.p, change);
  for (const body of [
    { op: 'read', page: 'status', viewAs: emp },
    { op: 'admin_paid', step: 'settle', id: emp, month: '2026-12', amount: 25000 },
    { op: 'admin_paid', step: 'complete', id: emp, month: '2026-12', amount: 25000 },
  ]) {
    const { op, ...payload } = body;
    assert.equal((await post(sid, body)).status, 200);
    assert.deepEqual(lastRequest.p, payload);
    assert.equal(lastRequest.p_op, op);
  }
  const file = await post(sid, { op: 'file_get', id: 'file', viewAs: emp });
  assert.equal(file.status, 200);
  assert.equal(
    (await file.json()).url,
    projectURL + '/storage/v1/object/sign/satoj-reports/mock/receipt.png?token=fixture',
  );
  assert.equal(lastRequest.p.viewAs, emp);
  const out = await post(sid, { op: 'logout' });
  assert.match(out.headers.get('set-cookie'), /Max-Age=0/);
});
test('공개 키 오설정 시 서버 키를 실시간 채널로 반환하지 않음', () => {
  const jwt = (role) =>
    'a.' +
    Buffer.from(
      JSON.stringify({ role, iss: 'supabase', ref: new URL(projectURL).hostname.split('.')[0] }),
    ).toString('base64url') +
    '.test';
  for (const v of ['sb_secret_NOTPUBLIC', jwt('service_role'), 'invalid']) {
    process.env.SUPABASE_PUBLISHABLE_KEY = v;
    assert.equal(realtimeConfig(), null);
  }
  process.env.SUPABASE_PUBLISHABLE_KEY = jwt('anon');
  assert.equal(realtimeConfig().key, jwt('anon'));
});
