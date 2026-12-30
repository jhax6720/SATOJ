import { setting } from './settings.js';
import { randomBytes, createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

export class Fault extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}
export const secret = () => randomBytes(32).toString('hex');
export const digest = (s) => createHash('sha256').update(s).digest('hex');
export const cookie = (name, value, ttl) =>
  `__Host-satoj_${name}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${ttl}`;
export function readCookie(req, name) {
  return (req.headers.get('cookie') || '')
    .split(/;\s*/)
    .find((x) => x.startsWith('__Host-satoj_' + name + '='))
    ?.split('=')[1];
}
export function site() {
  const raw =
    setting('SITE_URL') ||
    (setting('VERCEL_PROJECT_PRODUCTION_URL')
      ? 'https://' + setting('VERCEL_PROJECT_PRODUCTION_URL')
      : '');
  if (!/^https:\/\/[a-z0-9.-]+\/?$/i.test(raw)) throw new Fault('서버의 SITE_URL을 확인해 주세요.', 503);
  return new URL(raw).origin;
}
export function json(body, status = 200) {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}
export function redirect(url, ...cookies) {
  const headers = new Headers({
    location: url,
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
  });
  cookies.forEach((c) => headers.append('Set-Cookie', c));
  return new Response(null, { status: 303, headers });
}
let client;
export function supabase() {
  const url = setting('SUPABASE_URL'),
    key = setting('SUPABASE_SECRET_KEY');
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) || !key)
    throw new Fault('Supabase 환경변수를 확인해 주세요.', 503);
  return (client ??= createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }));
}
export async function rpc(key, op, input = {}) {
  const { data, error } = await supabase().rpc('satoj_api', { p_key: key, p_op: op, p: input });
  if (error) {
    if (error.code === 'P0001') {
      if (error.message.startsWith('요청이 너무')) throw new Fault(error.message, 429);
      if (error.message === 'AUTH') throw new Fault('세션이 만료되었습니다. 다시 로그인해 주세요.', 401);
      throw new Fault(error.message, 403);
    }
    if (error.code?.startsWith('22')) throw new Fault('날짜, 번호 등 입력 형식을 확인해 주세요.');
    console.error('Supabase RPC', op, error.code || 'unavailable');
    throw new Fault(
      '데이터베이스에 연결하지 못했습니다. Supabase 설정과 SQL 실행 여부를 확인하세요.',
      503,
    );
  }
  return data;
}
export function failure(e) {
  if (e instanceof Fault) return json({ error: e.message }, e.status);
  console.error('SATOJ', e?.name || 'unexpected');
  return json({ error: '요청을 처리하지 못했습니다. 잠시 후 다시 시도하세요.' }, 500);
}
