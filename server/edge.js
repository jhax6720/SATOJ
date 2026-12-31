import { Buffer } from 'node:buffer';
import login from './login.js';
import { setting } from '../lib/settings.js';
import callback from './callback.js';
import work from './work.js';
import { cookie, site, json } from '../lib/server.js';
// Supabase로 직접 들어온 요청도 동일한 세션, OAuth, 권한 검증을 거칩니다.
// 브라우저로는 이 봉투를 전달하지 않습니다. Vercel이 결과를 안전한 쿠키로 변환합니다.
function hasLoginSettings() {
  try {
    return Boolean(
      site() &&
        /^\d{17,20}$/.test(setting('DISCORD_CLIENT_ID') || '') &&
        setting('DISCORD_CLIENT_SECRET')?.trim(),
    );
  } catch {
    return false;
  }
}
export async function handleEdge(request) {
  if (request.method === 'GET') {
    return json({ status: 'SATOJ DEPLOYED', loginSettings: hasLoginSettings() ? 'SET' : 'CHECK' });
  }
  if (request.method !== 'POST' || !request.headers.get('content-type')?.startsWith('application/json'))
    return json({}, 405);
  try {
    if (+request.headers.get('content-length') > 4300000) return json({}, 413);
    const raw = await request.text();
    if (raw.length > 4300000) return json({}, 413);
    const p = JSON.parse(raw);
    if (p.origin !== site()) return json({}, 403);
    if (!['login', 'callback', 'work'].includes(p.route)) return json({}, 400);
    const url = new URL('/api/' + p.route, site());
    const headers = new Headers();
    let response;
    if (p.route === 'work') {
      if (
        !/^[a-f0-9]{64}$/.test(p.session || '') ||
        typeof p.body !== 'string' ||
        typeof p.type !== 'string' ||
        p.type.length > 255
      )
        return json({}, 403);
      headers.set('cookie', cookie('session', p.session, 86400).split(';')[0]);
      headers.set('origin', p.origin);
      headers.set('x-satoj', '1');
      headers.set('content-type', p.type);
      response = await work.fetch(
        new Request(url, { method: 'POST', headers, body: Buffer.from(p.body, 'base64') }),
      );
      return json({
        protocol: 1,
        status: response.status,
        clear: response.headers.has('set-cookie'),
        data: await response.json(),
      });
    }
    if (p.route === 'callback') {
      if (
        !/^[a-f0-9]{64}$/.test(p.state || '') ||
        typeof p.code !== 'string' ||
        p.code.length > 1000 ||
        typeof p.oauthState !== 'string'
      )
        return json({}, 400);
      headers.set('cookie', cookie('state', p.state, 600).split(';')[0]);
      url.searchParams.set('state', p.oauthState);
      url.searchParams.set('code', p.code);
      response = await callback.fetch(new Request(url, { headers }));
    } else response = await login.fetch(new Request(url));
    const all = response.headers.getSetCookie?.().join(',') || response.headers.get('set-cookie') || '';
    const token = all.match(/__Host-satoj_(?:state|session)=([a-f0-9]{64});/)?.[1];
    return json({ protocol: 1, location: response.headers.get('location'), token });
  } catch {
    return json({}, 400);
  }
}
