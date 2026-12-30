// 로컬 테스트 DB에만 외부 서버 없이 Supabase의 빈 스키마를 흉내 냅니다.
export const fixture = `
create role anon;
create role authenticated;
create role service_role;
create schema storage;
create table storage.objects (bucket_id text);
alter table storage.objects enable row level security;
create table storage.buckets (id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create schema satoj_private;
create table satoj_private.test_time (value timestamptz);
insert into satoj_private.test_time values('2026-12-31 01:56:13+09');
create function satoj_private.test_now() returns timestamptz language sql stable as
$$select value from satoj_private.test_time$$;
`;
export const testSchema = (sql) => sql.replaceAll('now()', 'satoj_private.test_now()');
export async function rpc(db, key, op, data = {}) {
  return (
    await db.query('select public.satoj_api($1,$2,$3::jsonb) as result', [key, op, JSON.stringify(data)])
  ).rows[0].result;
}
