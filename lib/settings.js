import { Buffer } from 'node:buffer';
import { projectURL } from './project.js';

// Edge Functions가 주입한 기본 키를 우선 사용합니다. 운영 키는 클라이언트로 전달하지 않습니다.
function value(name) {
  return typeof Deno !== 'undefined' ? Deno.env.get(name) : process.env[name];
}
function injected(name) {
  const raw = value(name);
  if (!raw) return '';
  try {
    return JSON.parse(raw).default || '';
  } catch {
    return '';
  }
}
export function setting(name) {
  if (name === 'SUPABASE_URL') return value(name) || projectURL;
  if (name === 'SUPABASE_SECRET_KEY')
    return (
      injected('SUPABASE_SECRET_KEYS') ||
      value('SUPABASE_SECRET_KEY') ||
      value('SUPABASE_SERVICE_ROLE_KEY')
    );
  return value(name);
}
export function realtimeConfig() {
  const url = setting('SUPABASE_URL');
  const key =
    injected('SUPABASE_PUBLISHABLE_KEYS') ||
    value('SUPABASE_PUBLISHABLE_KEY') ||
    value('SUPABASE_ANON_KEY');
  if (!key || !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) return null;
  if (key.startsWith('sb_publishable_')) return { url, key };
  // 기존 anon 키가 잘못 설정되어 service_role이 노출되는 일을 방지합니다.
  // 이 확인은 공개할 키의 분류 용도입니다. 사원 인증에 사용하지 않습니다.
  try {
    const parts = key.split('.');
    if (parts.length !== 3) return null;
    const info = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    if (
      info.role === 'anon' &&
      info.iss === 'supabase' &&
      url === 'https://' + info.ref + '.supabase.co'
    )
      return { url, key };
  } catch {}
  return null;
}
