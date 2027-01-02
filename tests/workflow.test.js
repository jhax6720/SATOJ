import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { fixture, testSchema, rpc } from './fixture.js';
import { embed } from '../lib/notify.js';
import { fileType } from '../lib/file.js';
const db = new PGlite(),
  adminKey = 'a'.repeat(64),
  key = 'b'.repeat(64),
  other = 'c'.repeat(64);
const call = (op, p = {}, k = key) => rpc(db, k, op, p);
const boss = (op, p) => call(op, p, adminKey);
const read = (page = 'dispatch', k = key) => call('read', { page }, k);
const setTime = (t) => db.query('update satoj_private.test_time set value=$1', [t]);
const driver = { id: '111222333444555666', name: '운전원', grade: '수습사원', route: '101/202' };
const driver2 = { ...driver, id: '222333444555666777', name: '두번째', route: '101' };
let shift, shift2, trip, bossID;
const outbound = (route = '101', vehicle = '2031') => call('outbound', { route, vehicle, shift });
const reg = (id, direction = 'go') => ({ id, direction });
before(async () => {
  const sql = testSchema(readFileSync(new URL('../SATOJ-EOJ-init-v1.3.4.sql', import.meta.url), 'utf8'));
  await db.exec(fixture);
  await db.exec(sql);
  await db.exec(sql);
  bossID = (await db.query('select id from satoj_private.employees where admin order by id limit 1')).rows[0]
    .id;
  await boss('login', { id: bossID });
});
after(async () => await db.close());
test('직원 전용 로그인, Discord ID, 관리자 권한과 SQL 접근 제한', async () => {
  await assert.rejects(call('login', { id: driver.id }), /등록된/);
  await assert.rejects(call('read'), /AUTH/);
  assert.equal((await boss('read', { page: 'adminStaff' })).staff.filter((x) => x.admin).length, 2);
  await boss('admin_add', driver);
  await boss('admin_add', driver2);
  await call('login', driver);
  await call('login', driver2, other);
  await assert.rejects(call('admin_add', driver), /관리자/);
  await assert.rejects(read('adminReports'), /관리자/);
  const {
    rows: [r],
  } = await db.query(
    "select has_function_privilege('anon','public.satoj_api(text,text,jsonb)','execute') a,has_schema_privilege('authenticated','satoj_private','usage') b,has_function_privilege('service_role','public.satoj_api(text,text,jsonb)','execute') c",
  );
  assert.deepEqual(r, { a: false, b: false, c: true });
});
test('무운행 퇴근과 배차 취소 후 퇴근은 근태만 저장하고 보고서와 탕수는 남기지 않는다', async () => {
  for (const cancel of [false, true]) {
    await call('clockin');
    shift = (await read()).shift.id;
    if (cancel) {
      await outbound();
      const id = (await read()).trip.id;
      await assert.rejects(call('clockout', { id: shift }), /진행 중/);
      await call('cancel', { ...reg(id), reason: '배차 취소' });
    }
    await call('clockout', { id: shift });
    assert.equal((await read()).shift, null);
    assert.ok((await db.query('select stopped from satoj_private.shifts where id=$1',[shift])).rows[0].stopped);
    assert.equal((await read('reports')).reports.length, 0);
    assert.equal((await read('reports')).pending, 0);
    assert.equal((await read('status')).pending, 0);
    assert.equal((await read('pay')).pay.runs, 0);
    for (const op of ['file_check','submit','incident'])
      await assert.rejects(call(op, { id: shift }), /미작성/);
  }
});
test('미출근·퇴근 제한, 101번 배차, 차량 및 시각 중복 방지', async () => {
  assert.equal((await read()).shift, null);
  await assert.rejects(outbound(), /출근/);
  await call('clockin');
  await call('clockin', {}, other);
  await assert.rejects(call('clockin'), /이미/);
  shift = (await read()).shift.id;
  shift2 = (await read('dispatch', other)).shift.id;

  assert.equal((await read()).trip, null);
  const v = await outbound();
  assert.match(v.hook.detail.time, /02:00:00/);
  assert.match(embed(v.hook).embeds[0].title, /101번 월송항행/);
  trip = (await read()).trip.id;
  await assert.rejects(call('inbound', reg(trip)), /출발 시각/);
  await assert.rejects(call('outbound', { route: '202', shift: shift2, vehicle: '1234' }, other), /담당/);
  await assert.rejects(call('outbound', { route: '101', shift: shift2, vehicle: '2031' }, other), /차량/);
  const w = await call('outbound', { route: '101', shift: shift2, vehicle: '2032' }, other);
  assert.match(w.hook.detail.time, /02:12:00/);
  await assert.rejects(call('cancel', { ...reg(trip), reason: '변경' }, other), /본인/);
  await assert.rejects(
    call('edit', { ...reg(trip), time: '2026-12-31T02:12', vehicle: '2031', reason: '조정' }),
    /같은 시간/,
  );
  const t2 = (await read('dispatch', other)).trip;
  await call('edit', { ...reg(t2.id), time: '2026-12-31T02:16', vehicle: '2035', reason: '지연' }, other);
  await call('cancel', { ...reg(t2.id), reason: '취소' }, other);
  await boss('admin_close', { id: shift2, reason: '오출근' });
  assert.equal((await read()).live.length, 1);
  await boss('hook_ack', { id: v.hook.id, result: 'failed' });
  const retry = await boss('admin_retry', { id: v.hook.id });
  assert.equal(retry.hook.id, v.hook.id);
  await boss('hook_ack', { id: v.hook.id, result: 'sent' });
  await assert.rejects(boss('admin_retry', { id: v.hook.id }), /재전송/);
});
test('삼산행 차량 승계와 취소 복구, 운행종료 전 퇴근 차단, 중복 종료 차단', async () => {
  await setTime('2026-12-31T02:01:00+09:00');
  let x = await call('inbound', reg(trip));
  assert.match(x.hook.detail.time, /02:12:00/);
  assert.equal(x.hook.detail.vehicle, '2031');
  const d = await read();
  assert.equal(d.live.length, 1);
  assert.ok(d.live[0].back_at);
  await assert.rejects(call('cancel', { ...reg(trip), reason: '이전 요청' }), /방면/);
  await call('cancel', { ...reg(trip, 'back'), reason: '등록 실수' });
  assert.equal((await read()).trip.back_at, null);
  await call('inbound', reg(trip));
  await assert.rejects(call('clockout', { id: shift }), /진행 중/);
  await assert.rejects(call('finish', reg(trip, 'back')), /출발 시각/);
  await setTime('2026-12-31T02:26:00+09:00');
  await call('finish', reg(trip, 'back'));
  await assert.rejects(call('finish', reg(trip, 'back')), /종료/);
  assert.equal((await read()).runs, 1);
});
test('202번 재운행, 자정·연도 경계, 정산 진행액과 실제 지급액 구분', async () => {
  for (const [a, b, c] of [
    ['2026-12-31T02:26:00+09:00', '02:35', '02:55'],
    ['2026-12-31T23:53:00+09:00', '23:55', '00:15'],
  ]) {
    await setTime(a);
    const x = await outbound('202');
    assert.ok(x.hook.detail.time.includes(b));
    await setTime(x.hook.detail.time);
    const y = await call('inbound', reg(x.hook.detail.trip));
    assert.ok(y.hook.detail.time.includes(c));
    await setTime(y.hook.detail.time);
    await call('finish', reg(x.hook.detail.trip, 'back'));
  }
  const { pay, month } = await read('pay');
  assert.equal(month, '2027-01');
  assert.equal(pay.runs, 3);
  assert.equal(pay.earned, 6000);
  assert.equal(pay.total, 0);
  assert.equal((await read('ranking')).rank[0].runs, 3);
});
test('퇴근 1회당 보고서 1건, 첨부 접근권한, 제출 잠금과 사고 기록', async () => {
  assert.equal((await read('reports')).reports.length, 0);
  await call('clockout', { id: shift });
  assert.equal((await read('reports')).reports[0].trips.length, 3);
  await assert.rejects(call('submit', { id: shift }), /첨부/);
  await call('incident', { id: shift, note: '정차 위치', kind: '특이사항' });
  await call('file_check', { id: shift });
  await call('file_add', { id: shift, path: 'private/test.png', bytes: 980, label: 'test.png' });
  const f = (await read('reports')).reports[0].files[0];
  await assert.rejects(call('file_get', { id: f.id }, other), /볼 수 없/);
  await assert.rejects(boss('file_get', { id: f.id }), /볼 수 없/);
  await call('submit', { id: shift, memo: '도착' });
  assert.equal((await boss('file_get', { id: f.id })).path, 'private/test.png');
  await assert.rejects(call('file_remove', { id: shift, file: f.id }), /미작성/);
  await assert.rejects(call('incident', { id: shift, note: 'test', kind: '사고' }), /미작성/);
  const q = await read('reports');
  assert.equal(q.pending, 0);
  assert.equal(q.reports[0].incidents.length, 1);
  await boss('admin_time', {
    id: shift,
    started: '2026-12-31T01:55:00',
    stopped: '2027-01-01T00:15:00',
    reason: '근태 정정',
  });
});
test('10탕 지급요건, 셋째 토요일 초기화, 지급 확정, 퇴사 후 세션 폐기 및 과거 기록 보존', async () => {
  await call('clockin');
  shift = (await read()).shift.id;
  for (let i = 0; i < 7; i++) {
    const x = await outbound();
    await setTime(x.hook.detail.time);
    const y = await call('inbound', reg(x.hook.detail.trip));
    await setTime(y.hook.detail.time);
    await call('finish', reg(x.hook.detail.trip, 'back'));
  }
  await call('clockout', { id: shift });
  assert.equal((await read('pay')).pay.runs, 10);
  const p = { id: driver.id, month: '2027-01', amount: 22000, step: 'settle' };
  await boss('admin_bonus', { id: p.id, month: p.month, bonus: 2000, reason: '우수' });
  await assert.rejects(boss('admin_paid', p), /정산 기간/);
  await setTime('2027-01-15T23:59:59+09:00');
  await call('login', driver);
  assert.equal((await read('pay')).pay.total, 22000);
  await setTime('2027-01-16T00:00:00+09:00');
  await boss('login', { id: bossID });
  assert.equal((await read('pay')).pay.runs, 0);
  await assert.rejects(boss('admin_paid', { ...p, step: 'complete' }), /정산 확정/);
  await assert.rejects(boss('admin_paid', { ...p, step: undefined }), /정산 단계/);
  await assert.rejects(boss('admin_paid', { ...p, amount: 1 }), /지급액/);
  await boss('admin_paid', p);
  const locked = (await call('read', { page: 'pay', month: p.month })).pay;
  assert.ok(locked.settled_at && !locked.paid_at);
  await assert.rejects(boss('admin_bonus', { ...p, bonus: 0, reason: 'test' }), /이미/);
  await assert.rejects(boss('admin_paid', p), /이미/);
  await boss('admin_rate', { grade: driver.grade, amount: 25000 });
  await assert.rejects(boss('admin_paid', { ...p, step: 'complete', amount: 25000 }), /정산 확정/);
  await boss('admin_paid', { ...p, step: 'complete' });
  await assert.rejects(boss('admin_paid', { ...p, step: 'complete' }), /이미/);
  await boss('admin_rate', { grade: driver.grade, amount: 21000 });
  const paid = await call('read', { page: 'pay', month: p.month });
  assert.equal(paid.pay.base, 20000);
  assert.equal(paid.pay.total, 22000);
  await boss('admin_update', { ...driver, active: false });
  await assert.rejects(read(), /AUTH/);
  await assert.rejects(call('login', driver), /등록된/);
  assert.ok(
    (await boss('read', { page: 'adminPay', month: p.month })).list.find((x) => x.id === p.id).paid_at,
  );
});
test('파일 형식 검사', () => {
  assert.throws(() => fileType(Buffer.from('<html>')));
  assert.equal(fileType(Buffer.from('%PDF-1.7'))[0], 'application/pdf');
});

test('프로필은 본인만 변경하며 직급·권한은 차단, 내 상태에는 본인만 반환', async () => {
  const profile = { nickname: '삼산_1', message: '정시 운행', photo: '' };
  await boss('profile', profile);
  await assert.rejects(boss('profile', { ...profile, id: driver.id }), /개인 프로필/);
  await assert.rejects(boss('profile', { ...profile, grade: '주임' }), /개인 프로필/);
  await assert.rejects(boss('profile', { ...profile, message: '<script>' }), /사용할 수 없는/);
  await assert.rejects(boss('profile', { ...profile, photo: 'data:text/html;base64,abc' }), /사진/);
  assert.deepEqual((await boss('read', { page: 'home' })).profile, profile);
  await call('login', driver2, other);
  const state = await read('status', other);
  assert.equal(state.working, undefined);
  assert.equal(state.me.id, driver2.id);
  assert.equal(JSON.stringify(state).includes(profile.nickname), false);
  assert.equal((await boss('read', { page: 'status' })).profile.message, profile.message);
  assert.ok(!state.me.admin);
  await assert.rejects(call('profile', { ...profile, admin: true }, other), /개인 프로필/);
  assert.deepEqual((await read('home', other)).profile, {});
  await call('clockin', {}, other);
  const s = await read('status', other);
  assert.ok(s.shift.started);
  await boss('admin_close', { id: s.shift.id, reason: '근무 취소' });
  assert.equal((await read('status', other)).shift, null);
});
test('다른 기기만 로그아웃하고 현재 세션을 보존', async () => {
  const alt = 'f'.repeat(64);
  await call('login', driver2, alt);
  assert.equal((await read('home', other)).sessionCount, 2);
  await call('logout_others', {}, other);
  await assert.rejects(read('home', alt), /AUTH/);
  assert.equal((await read('home', other)).sessionCount, 1);
});
test('셋째 토요일 고정, 공동 순위, 한국 시간 0시 초기화와 이전 순위 보존', async () => {
  await assert.rejects(call('admin_payday', { day: 21, month: '2027-02' }, other), /관리자/);
  await assert.rejects(boss('admin_payday', { day: 21, month: '2027-02' }), /토요일로 고정/);
  const history = await boss('read', { page: 'pay', month: '2027-01' });
  assert.equal(history.payday, '2027-01-16');
  await setTime('2027-02-19T23:59:59+09:00');
  await boss('login', { id: bossID });
  await call('login', driver2, other);
  for (const [idx, id] of [bossID, driver2.id].entries()) {
    const at = '2027-02-19 22:0' + idx + ':00+09';
    const shiftId = (
      await db.query(
        "insert into satoj_private.shifts(employee,started,stopped) values($1,$2::timestamptz,$2::timestamptz+interval '40 min') returning id",
        [id, at],
      )
    ).rows[0].id;
    await db.query(
      "insert into satoj_private.trips(shift_id,route,vehicle,go_at,back_at,ended) values($1,'101',$2,$3::timestamptz,$3::timestamptz+interval '12 min',$3::timestamptz+interval '27 min')",
      [shiftId, '300' + idx, at],
    );
  }
  const prev = await read('ranking', other);
  assert.equal(prev.startDate, '2027-01-16');
  assert.equal(prev.endDate, '2027-02-19');
  assert.deepEqual(
    prev.rank.slice(0, 2).map((x) => x.position),
    [1, 1],
  );
  await setTime('2027-02-20T00:00:00+09:00');
  const current = await read('ranking', other);
  assert.equal(current.month, '2027-03');
  assert.ok(current.rank.every((x) => !x.runs && x.position === null));
  assert.equal((await read('pay', other)).pay.runs, 0);
  assert.equal((await boss('read', { page: 'ranking', month: '2027-02' })).rank[0].runs, 1);
  assert.equal(current.startDate, '2027-02-20');
  assert.equal(current.payday, '2027-03-20');
  await setTime('2027-04-01T00:00:00+09:00');
  await boss('login', { id: bossID });
  assert.equal((await boss('read', { page: 'pay' })).payday, '2027-04-17');
});

test('400년간 매월 세 번째 토요일에 지급하며 기간 경계가 이어짐', async () => {
  const { rows } = await db.query(`
    select to_char(m, 'YYYY-MM') as month, to_char(satoj_private.paydate(m::date),'YYYY-MM-DD') as payday
    from generate_series(timestamp '2000-01-01', timestamp '2399-12-01',interval '1 month') m order by m`);
  assert.equal(rows.length, 4800);
  let previous;
  for (const { month, payday } of rows) {
    const d = new Date(month + '-01T00:00:00Z');
    let count = 0;
    while (true) {
      if (d.getUTCDay() === 6 && ++count === 3) break;
      d.setUTCDate(d.getUTCDate() + 1);
    }
    assert.equal(d.toISOString().slice(0, 10), payday);
    if (previous) assert.ok([28, 35].includes((d - previous) / 86400000));
    previous = d;
  }
});
