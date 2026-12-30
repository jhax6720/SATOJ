import { Buffer } from 'node:buffer';
import { projectURL } from './project.js';
import { json, readCookie, redirect, cookie } from './server.js';
// Vercel에 기존 운영 키가 있는 경우 서버 코드를 직접 사용합니다.
// 그 외에는 고정된 Supabase 프로젝트의 SATOJ 함수만 호출합니다.
export function endpoint(route, local) {
  return {
    async fetch(req) {
      if (process.env.SUPABASE_SECRET_KEY) return local.fetch(req);
      const url = new URL(req.url),
        origin = url.origin;
      const reject = (status, text) => json({ error: text }, status);
      if (req.method !== (route === 'work' ? 'POST' : 'GET')) return reject(405, '메서드를 확인하세요.');
      const packet = { route, origin };
      if (route === 'work') {
        if (req.headers.get('origin') !== origin || req.headers.get('x-satoj') !== '1')
          return reject(403, '출처를 확인할 수 없습니다.');
        packet.session = readCookie(req, 'session');
        if (!/^[a-f0-9]{64}$/.test(packet.session || '')) return reject(401, '로그인이 필요합니다.');
        const type = req.headers.get('content-type') || '';
        if (!/^(multipart\/form-data;|application\/json\b)/i.test(type) || type.length > 255)
          return reject(400, '잘못된 형식입니다.');
        const bytes = Buffer.from(await req.arrayBuffer());
        if (bytes.length > (type.includes('multipart') ? 3200000 : 32000))
          return reject(413, '업로드 크기를 확인하세요.');
        packet.type = type;
        packet.body = bytes.toString('base64');
      } else if (route === 'callback') {
        packet.state = readCookie(req, 'state');
        packet.oauthState = url.searchParams.get('state');
        packet.code = url.searchParams.get('code');
        if (
          !packet.code ||
          packet.code.length > 1000 ||
          !/^[a-f0-9]{64}$/.test(packet.state || '') ||
          !/^[a-f0-9]{64}$/.test(packet.oauthState || '')
        )
          return redirect('/?error=cancel', cookie('state', '', 0));
      }
      try {
        const r = await fetch(projectURL + '/functions/v1/satoj', {
          method: 'POST',
          redirect: 'error',
          cache: 'no-store',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(packet),
          signal: AbortSignal.timeout(23500),
        });
        if (!r.ok) throw new Error('edge');
        const reply = await r.json();
        if (reply.protocol !== 1) throw new Error('version');
        if (route === 'work') {
          if (![200, 400, 401, 403, 404, 409, 413, 429, 500, 503].includes(reply.status))
            throw Error('status');
          const res = json(reply.data, reply.status);
          if (reply.clear || reply.status === 401)
            res.headers.append('Set-Cookie', cookie('session', '', 0));
          return res;
        }
        if (
          route === 'login' &&
          /^https:\/\/discord\.com\/oauth2\/authorize\?/.test(reply.location) &&
          /^[a-f0-9]{64}$/.test(reply.token)
        )
          return redirect(reply.location, cookie('state', reply.token, 600));
        if (route === 'callback' && reply.location === '/' && /^[a-f0-9]{64}$/.test(reply.token))
          return redirect('/', cookie('state', '', 0), cookie('session', reply.token, 86400));
        if (/^\/\?error=(denied|cancel|config|oauth)$/.test(reply.location))
          return redirect(reply.location, cookie('state', '', 0));
        throw new Error('settings');
      } catch {
        if (route !== 'work') return redirect('/?error=config', cookie('state', '', 0));
        return reject(503, 'Supabase의 satoj 함수 배포와 설정을 확인하세요.');
      }
    },
  };
}
