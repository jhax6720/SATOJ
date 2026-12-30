import { test } from 'node:test';
import assert from 'node:assert/strict';
import login from '../api/login.js';
import callback from '../api/callback.js';
import work from '../api/work.js';
import { notify } from '../lib/notify.js';
import { digest } from '../lib/server.js';
const origin = 'https://satoj.example.org';
const url = origin + '/api/';
const headers = { origin, 'content-type': 'application/json', 'x-satoj': '1' };
const post = (cookie, body, x = {}) =>
  work.fetch(
    new Request(url + 'work', {
      method: 'POST',
      headers: { ...headers, cookie, ...x },
      body: JSON.stringify(body),
    }),
  );
test('OAuth state, 사용자 식별, 쿠키, API 작업 허용 목록, CSRF, Discord 전송 실패 기록 (모의 서버)', async (t) => {
  const original = global.fetch;
  t.after(() => (global.fetch = original));
  Object.assign(process.env, {
    SITE_URL: origin,
    SUPABASE_URL: 'https://example.supabase.co',
    SUPABASE_SECRET_KEY: 'sb_secret_TEST_ONLY',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_TEST_ONLY',
    DISCORD_CLIENT_ID: '1234',
    DISCORD_CLIENT_SECRET: 'test',
  });
  let identity, ack, webhook;
  global.fetch = async (input, options = {}) => {
    const u = new URL(input.url || input);
    if (u.pathname.endsWith('oauth2/token')) return Response.json({ access_token: 'local-test' });
    if (u.pathname.endsWith('/users/@me')) return Response.json({ id: '123456789012345678' });
    if (u.pathname.endsWith('/rpc/satoj_api')) {
      const b = JSON.parse(options.body);
      if (b.p_op === 'login') identity = b;
      if (b.p_op === 'read') return Response.json({ me: { name: '테스트' } });
      return Response.json({ ok: true });
    }
    if (u.pathname.includes('/webhooks/')) {
      webhook = JSON.parse(options.body);
      return new Response(null, { status: 429 });
    }
    throw Error('unexpected request');
  };
  const start = await login.fetch(new Request(url + 'login'));
  assert.equal(start.status, 303);
  const auth = new URL(start.headers.get('location'));
  assert.equal(auth.searchParams.get('scope'), 'identify');
  assert.equal(auth.searchParams.get('redirect_uri'), url + 'callback');
  const state = auth.searchParams.get('state'),
    cookie = start.headers.get('set-cookie').split(';')[0];
  const bad = await callback.fetch(
    new Request(url + 'callback?code=test&state=bad', { headers: { cookie } }),
  );
  assert.match(bad.headers.get('location'), /cancel/);
  assert.equal(identity, undefined);
  const good = await callback.fetch(
    new Request(url + 'callback?code=test&state=' + state, { headers: { cookie } }),
  );
  const session = good.headers.getSetCookie().find((v) => v.startsWith('__Host-satoj_session='));
  assert.ok(session && session.includes('HttpOnly') && session.includes('Secure'));
  const sid = session.split(';')[0];
  assert.equal(identity.p.id, '123456789012345678');
  assert.equal(identity.p_key, digest(sid.split('=')[1]));
  assert.equal((await post('', { op: 'read' })).status, 401);
  assert.equal((await post(sid, { op: 'login' })).status, 403);
  assert.equal((await post(sid, { op: 'file_add' })).status, 403);
  assert.equal((await post(sid, { op: 'hook_ack' })).status, 403);
  assert.equal((await post(sid, { op: 'clockin' }, { origin: 'https://invalid.test' })).status, 403);
  const r = await post(sid, { op: 'read', page: 'home' });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).realtime.key, process.env.SUPABASE_PUBLISHABLE_KEY);
  process.env.DISCORD_WEBHOOK_URL = ['https://discord.com/api', 'webhooks', '1234', 'test-only'].join(
    '/',
  );
  const warning = await notify(
    {
      action: 'outbound',
      id: 'event',
      created: new Date().toISOString(),
      detail: { name: '테스트', route: '202', time: new Date().toISOString(), vehicle: '3344' },
    },
    async (op, v) => (ack = v),
  );
  assert.equal(ack.result, 'failed');
  assert.match(warning, /재전송/);
  assert.deepEqual(webhook.allowed_mentions.parse, []);
  assert.match(webhook.embeds[0].title, /월송해수욕장/);
});
