import { Buffer } from 'node:buffer';
import { realtimeConfig } from '../lib/settings.js';
import { fileType } from '../lib/file.js';
import { readCookie, site, cookie, json, Fault, digest, supabase, rpc, failure } from '../lib/server.js';
import { notify } from '../lib/notify.js';
import { randomUUID } from 'node:crypto';
const operations = new Set(
  'read profile logout_others logout clockin clockout outbound inbound finish edit cancel incident submit file_get file_remove admin_add admin_update admin_time admin_close admin_finish admin_rate admin_bonus admin_paid admin_retry'.split(
    ' ',
  ),
);
const bucket = () => supabase().storage.from('satoj-reports');
async function upload(req, call) {
  const form = await req.formData(),
    file = form.get('file'),
    id = form.get('id');
  if (!file?.size || file.size > 3145728 || !/^[-a-f0-9]{36}$/.test(id))
    throw new Fault('파일은 1개당 3MB까지 올릴 수 있습니다.');
  await call('file_check', { id });
  const buf = Buffer.from(await file.arrayBuffer()),
    [contentType, ext] = fileType(buf);
  const path = id + '/' + randomUUID() + '.' + ext;
  const { error } = await bucket().upload(path, buf, { contentType, upsert: false, cacheControl: '0' });
  if (error) throw new Fault('업로드에 실패했습니다. 저장공간과 버킷 설정을 확인해 주세요.', 503);
  try {
    await call('file_add', { id, path, label: file.name, bytes: file.size });
  } catch (e) {
    if (e instanceof Fault && e.status < 500) await bucket().remove([path]);
    throw e;
  }
  return json({ ok: true });
}
export default {
  async fetch(req) {
    try {
      if (req.method !== 'POST') throw new Fault('POST만 허용합니다.', 405);
      const token = readCookie(req, 'session');
      if (!token || !/^[a-f0-9]{64}$/.test(token)) throw new Fault('로그인이 필요합니다.', 401);
      if (
        new URL(req.url).origin !== site() ||
        req.headers.get('origin') !== site() ||
        req.headers.get('x-satoj') !== '1'
      )
        throw new Fault('등록된 사이트 주소에서 로그인해 주세요.', 403);
      const key = digest(token),
        call = (op, p) => rpc(key, op, p);
      const type = req.headers.get('content-type') || '';
      if (type.startsWith('multipart/form-data')) return await upload(req, call);
      if (!type.startsWith('application/json') || Number(req.headers.get('content-length')) > 32000)
        throw new Fault('요청 형식을 확인하세요.');
      const text = await req.text();
      if (Buffer.byteLength(text) > 32000) throw new Fault('요청이 너무 큽니다.', 413);
      let obj;
      try {
        obj = JSON.parse(text);
      } catch {
        throw new Fault('올바른 JSON이 필요합니다.');
      }
      if (!obj || Array.isArray(obj) || typeof obj !== 'object')
        throw new Fault('요청 형식을 확인하세요.');
      const { op, ...input } = obj;
      if (
        op === 'profile' &&
        Object.keys(input).some(
          (k) => !['nickname', 'message', 'photo'].includes(k) || typeof input[k] !== 'string',
        )
      )
        throw new Fault('개인 프로필 항목만 변경할 수 있습니다.', 403);
      if (
        op === 'read' &&
        ![
          'home',
          'clock',
          'dispatch',
          'reports',
          'pay',
          'status',
          'ranking',
          'adminStaff',
          'adminPay',
          'adminTrips',
          'adminTime',
          'adminReports',
        ].includes(input.page)
      )
        throw new Fault('등록되지 않은 화면입니다.');
      if (!operations.has(op)) throw new Fault('허용되지 않은 요청입니다.', 403);
      const data = await call(op, input);
      if (op === 'logout') {
        const res = json({ ok: true });
        res.headers.append('Set-Cookie', cookie('session', '', 0));
        return res;
      }
      if (op === 'read') {
        data.realtime = realtimeConfig();
        return json(data);
      }
      if (op === 'file_get') {
        const { data: signed, error } = await bucket().createSignedUrl(data.path, 60);
        if (error) throw new Fault('첨부파일을 열 수 없습니다.');
        return json({ url: signed.signedUrl });
      }
      let warning = '';
      if (op === 'file_remove') {
        const { error } = await bucket().remove([data.path]);
        if (error) warning = '목록에서 제외했으나 저장소 정리에 실패했습니다. 관리자에게 문의하세요.';
      }
      if (data.hook) warning = await notify(data.hook, call);
      return json({ ok: true, warning, time: data.hook?.detail.time });
    } catch (e) {
      return failure(e);
    }
  },
};
