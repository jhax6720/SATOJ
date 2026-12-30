import { start } from './ui.js';
async function request(op, data = {}) {
  const file = op === 'upload';
  const res = await fetch('/api/work', {
    method: 'POST',
    headers: { 'X-SATOJ': '1', ...(file ? {} : { 'Content-Type': 'application/json' }) },
    body: file ? data : JSON.stringify({ op, ...data }),
    signal: AbortSignal.timeout(27000),
  });
  const result = await res.json().catch(() => ({ error: '서버 응답을 확인할 수 없습니다.' }));
  if (!res.ok) throw Object.assign(new Error(result.error), { status: res.status });
  return result;
}
async function subscribe(config, refresh, changed) {
  if (!config) return;
  const { createClient } = await import('@supabase/supabase-js');
  const db = createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const channel = db
    .channel('satoj-signal')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'satoj_signal' }, refresh)
    .subscribe((status) => {
      changed(status === 'SUBSCRIBED');
      if (status === 'SUBSCRIBED') refresh();
    });
  return () => {
    db.removeChannel(channel).finally(() => db.realtime.disconnect());
  };
}
start({ request, subscribe });
