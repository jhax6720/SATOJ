import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { fixture, rpc } from './fixture.js';

const db = new PGlite();
const admin = (op, p) => rpc(db, '1'.repeat(64), op, p);
const user = (op, p) => rpc(db, '2'.repeat(64), op, p);
const driver = { id: '55555555555555555', name: '한운행', route: '101', grade: '사원' };
const other = { ...driver, id: '66666666666666666' };
const folder = (id, offset = 0) => admin('read', { page: 'adminReports', reportEmployee: id, offset });
const change = (employment) => admin('admin_update', { ...driver, employment });
let boss, otherAdmin;

before(async () => {
  const sql = readFileSync(new URL('../SATOJ-EOJ-init-v1.3.4.sql', import.meta.url), 'utf8');
  await db.exec(fixture);
  await db.exec(sql);
  [boss, otherAdmin] = (
    await db.query('select id,name,grade,route from satoj_private.employees where admin order by name')
  ).rows;
  await admin('login', boss);
  await admin('admin_add', driver);
  await admin('admin_add', other);
  await user('login', driver);
  await db.exec(`
    insert into satoj_private.shifts(employee,started,stopped,submitted,memo)
    select '55555555555555555',now()-interval '2 hour'-i*interval '1 day',now()-interval '1 hour'-i*interval '1 day',
    now()-i*interval '1 day','운행일지 '||i from generate_series(1,12) i;
    insert into satoj_private.shifts(employee,started,stopped,memo)
      values('55555555555555555',now()-interval '40 min',now()-interval '1 min','개인 작성 중');
    insert into satoj_private.shifts(employee,started,stopped,submitted,memo)
      values('66666666666666666',now()-interval '2 hour',now()-interval '1 hour',now(),'다른 사원');
    insert into satoj_private.files(shift_id,path,label,bytes) select id,'a/'||id,'근무 증빙.png',500 from satoj_private.shifts;
    insert into satoj_private.incidents(shift_id,kind,note) select id,'특이사항','우회' from satoj_private.shifts where memo='운행일지 1';
  `);
});
after(async () => db.close());
test('관리자 사원 목록, 동명이인 구분, 제출본만 최신순으로 끝까지 조회', async () => {
  const dir = await folder('');
  assert.equal(dir.reportStaff.length, 4);
  assert.equal(dir.reportStaff.find((e) => e.id === driver.id).count, 12);
  assert.equal(dir.reportStaff.find((e) => e.id === other.id).count, 1);
  assert.deepEqual(dir.reports, []);
  const a = await folder(driver.id),
    b = await folder(driver.id, 10);
  assert.equal(a.reportOwner.count, 12);
  const all = a.reports.slice(0, 10).concat(b.reports);
  assert.equal(all.length, 12);
  assert.ok(all.every((r) => r.submitted && r.employee === driver.id));
  assert.deepEqual(
    all.map((r) => r.memo),
    Array.from({ length: 12 }, (_, i) => '운행일지 ' + (i + 1)),
  );
  assert.equal(all[0].incidents[0].note, '우회');
  assert.equal(all[0].files[0].label, '근무 증빙.png');
  assert.deepEqual((await folder(boss.id)).reports, []);
  assert.equal((await folder(other.id)).reports[0].memo, '다른 사원');
  await assert.rejects(user('read', { page: 'adminReports', reportEmployee: other.id }), /관리자/);
  await assert.rejects(folder('**'), /등록된/);
  const own = await user('read', { page: 'reports', reportEmployee: other.id });
  assert.equal(own.pending, 1);
  assert.equal(own.reports[0].memo, '개인 작성 중');
  await assert.rejects(admin('file_get', { id: own.reports[0].files[0].id }), /볼 수 없/);
});
test('순위 화면의 공개 사진과 사원 식별 정보 분리', async () => {
  const photo = '/9j/2Q==';
  await user('profile', { photo, nickname: '', message: '' });
  const ranks = (await admin('read', { page: 'ranking' })).rank;
  assert.equal(ranks.filter((e) => e.photo === photo).length, 1);
  assert.ok(ranks.every((e) => !('id' in e) && !('employee' in e)));
  assert.equal((await admin('read', { page: 'status' })).working, undefined);
});
test('휴직자는 본인 급여·보고서·증빙만 조회하고 근무와 변경, 권한 상승 불가', async () => {
  await assert.rejects(change('기타'), /사원 구분/);
  await change('휴직');
  await assert.rejects(user('read', { page: 'pay' }), /AUTH/);
  await user('login', driver);
  const own = await user('read', { page: 'home' });
  assert.equal(own.pay.id, driver.id);
  assert.equal(own.me.employment, '휴직');
  for (const key of ['profile', 'sessionCount', 'shift', 'trip', 'today', 'runs', 'staff', 'rank'])
    assert.ok(!(key in own));
  assert.equal((await user('read', { page: 'pay', id: other.id })).pay.id, driver.id);
  const reports = await user('read', { page: 'reports', reportEmployee: other.id });
  assert.ok(reports.reports.every((r) => r.employee === driver.id));
  assert.ok((await user('file_get', { id: reports.reports[1].files[0].id })).path);
  const foreign = (await folder(other.id)).reports[0].files[0].id;
  await assert.rejects(user('file_get', { id: foreign }), /볼 수 없/);
  for (const page of ['adminReports', 'status', 'ranking', 'adminStaff', 'dispatch', 'clock', 'adminPay'])
    await assert.rejects(user('read', { page }), /휴직/);
  for (const op of [
    'profile',
    'clockin',
    'outbound',
    'submit',
    'incident',
    'file_check',
    'file_add',
    'file_remove',
    'admin_add',
    'admin_update',
  ])
    await assert.rejects(user(op, { id: reports.reports[0].id }), /휴직/);
  assert.equal((await admin('read', { page: 'ranking' })).rank.length, 3);
  assert.equal((await folder(driver.id)).reportOwner.count, 12);
  await change('재직');
  await assert.rejects(user('read', { page: 'pay' }), /AUTH/);
  await user('login', driver);
  assert.equal((await user('read', { page: 'clock' })).me.active, true);
  await change('퇴직');
  await assert.rejects(user('read', { page: 'pay' }), /AUTH/);
  await assert.rejects(user('login', driver), /등록된/);
  assert.equal((await folder(driver.id)).reportOwner.employment, '퇴직');
  assert.equal((await folder(driver.id)).reportOwner.count, 12);
});
test('휴직한 관리자의 권한 차단과 본인의 상태 변경 금지', async () => {
  await assert.rejects(admin('admin_update', { ...boss, employment: '휴직' }), /본인의/);
  await admin('admin_update', { ...otherAdmin, employment: '휴직' });
  await user('login', otherAdmin);
  assert.equal((await user('read', { page: 'home' })).me.admin, false);
  await assert.rejects(user('read', { page: 'adminReports' }), /휴직/);
  await assert.rejects(user('file_get', { id: (await folder(other.id)).reports[0].files[0].id }), /볼 수 없/);
});

test('근무 중 휴직·퇴직 전환 금지, 퇴근 처리 후 전환 가능', async () => {
  const k = '8'.repeat(64);
  await rpc(db, k, 'login', other);
  await rpc(db, k, 'clockin');
  for (const employment of ['휴직', '퇴직']) {
    await assert.rejects(admin('admin_update', { ...other, employment }), /퇴근 처리 후/);
  }
  const current = await rpc(db, k, 'read', { page: 'clock' });
  assert.equal(current.me.employment, '재직');
  await admin('admin_close', { id: current.shift.id, reason: '운행 전 근무 취소' });
  await admin('admin_update', { ...other, employment: '휴직' });
  await assert.rejects(rpc(db, k, 'read', { page: 'clock' }), /AUTH/);
  assert.equal((await folder(other.id)).reportOwner.employment, '휴직');
});
test('관리자 시점은 근무 중 조회 전용이며 대상의 보고서 제출본과 사원 권한만 허용', async () => {
  const k = '7'.repeat(64),
    viewAs = '70000000000000001';
  const target = { ...driver, id: viewAs, name: '시점검증' };
  await admin('admin_add', target);
  await rpc(db, k, 'login', target);
  const read = (page) => admin('read', { page, viewAs });
  await assert.rejects(read('home'), /시점/);
  await admin('clockin');
  assert.equal((await read('home')).shift, null);
  await assert.rejects(read('reports'), /미출근/);
  await rpc(db, k, 'clockin');
  await db.query(
    "insert into satoj_private.shifts(employee,started,stopped,memo) values($1,now()-interval '1 hour',now(),'draft')",
    [viewAs],
  );
  await db.query(
    "insert into satoj_private.files(shift_id,path,label,bytes) select id,'x.png','x.png',5 from satoj_private.shifts where employee=$1 and stopped is not null",
    [viewAs],
  );
  const draft = (await rpc(db, k, 'read', { page: 'reports' })).reports[0];
  const info = await read('status');
  assert.equal(info.me.id, viewAs);
  assert.equal(info.me.admin, false);
  assert.equal(info.sessionCount, undefined);
  assert.equal((await read('pay')).pay.id, viewAs);
  assert.equal((await read('reports')).reports.length, 0);
  await assert.rejects(admin('file_get', { viewAs, id: draft.files[0].id }), /볼 수 없/);
  await rpc(db, k, 'submit', { id: draft.id, memo: 'submitted' });
  assert.equal((await read('reports')).reports.length, 1);
  assert.equal((await admin('file_get', { viewAs, id: draft.files[0].id })).path, 'x.png');
  await assert.rejects(
    admin('file_get', { viewAs, id: (await folder(other.id)).reports[0].files[0].id }),
    /볼 수 없/,
  );
  for (const op of ['profile', 'clockout', 'admin_update', 'admin_paid', 'file_remove', 'logout', 'outbound'])
    await assert.rejects(admin(op, { viewAs }), /조회 전용|정산 단계/);
  await assert.rejects(read('adminStaff'), /시점/);
  await assert.rejects(rpc(db, k, 'read', { page: 'home', viewAs: boss.id }), /시점/);
  assert.equal((await admin('read', { page: 'home' })).me.id, boss.id);
  await admin('admin_close', { id: info.shift.id, reason: '정리' });
  await admin('admin_update', { ...target, employment: '휴직' });
  assert.equal((await read('home')).pay.id, viewAs);
  await assert.rejects(read('ranking'), /휴직/);
  await admin('admin_update', { ...target, employment: '퇴직' });
  await assert.rejects(read('home'), /사원 정보/);
});
