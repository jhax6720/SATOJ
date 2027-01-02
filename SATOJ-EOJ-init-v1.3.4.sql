-- SATOJ | 삼산여객 근무관리시스템 | v1.3.3 EOJ 신규 설치 SQL
-- 대상 프로젝트 gxocwezuakdzzvplhjkc · EOJ / SATOJ. 다른 SQL을 먼저 실행할 필요가 없습니다.
-- Supabase SQL Editor > New query에서 postgres 역할로 파일 전체를 한 번에 실행하세요.
-- 새 프로젝트 기준 satoj_private에 업무용 테이블 11개, public에 갱신 신호 테이블 1개가 생성됩니다.
-- Table Editor에서 스키마를 satoj_private로 바꾸면 사원과 직급별 기본급을 볼 수 있습니다.
-- satoj_private를 외부 API에 공개하지 마세요. Discord 인증 정보와 웹훅 URL은 여기에 넣지 않습니다.
-- 이미 설치한 뒤 같은 파일을 다시 실행해도 기존 업무 기록과 직접 수정한 기본급은 유지합니다.

-- 1. 전용 스키마와 데이터 테이블을 먼저 만듭니다.
begin;
set local search_path = pg_catalog, pg_temp;
create schema if not exists satoj_private;
revoke all on schema satoj_private from public;

create table if not exists satoj_private.rates (
  grade text primary key, amount integer not null check(amount between 0 and 10000000)
);

create table if not exists satoj_private.employees (
  id text primary key check(id ~ '^[0-9]{17,20}$'),
  name text not null check(length(name) between 1 and 25),
  grade text not null references satoj_private.rates(grade), route text not null check(route in ('101','202','101/202')),
  active boolean not null default true,
  admin boolean generated always as (id in ('993443498227408967','1261611134071476249')) stored
);

create table if not exists satoj_private.sessions (
  digest text primary key check(length(digest)=64),
  employee text not null references satoj_private.employees, expires timestamptz not null
);

create table if not exists satoj_private.profiles (
  employee text primary key references satoj_private.employees, nickname text not null default '',
  message text not null default '', photo text not null default '',
  check (length(nickname)<=16 and length(message)<=60 and length(photo)<=16384)
);

create table if not exists satoj_private.write_limits (
  employee text primary key references satoj_private.employees, since timestamptz not null, hits integer not null
);

create table if not exists satoj_private.shifts (
  id uuid primary key default gen_random_uuid(), employee text not null references satoj_private.employees,
  started timestamptz not null default now(), stopped timestamptz,
  submitted timestamptz, memo text not null default '', admin_note text not null default '',
  check (stopped is null or stopped >= started), check (submitted is null or stopped is not null)
);
alter table satoj_private.shifts add column if not exists runs_adjustment integer not null default 0;
create unique index if not exists one_shift on satoj_private.shifts(employee) where stopped is null;
create index if not exists shift_history on satoj_private.shifts(employee,started desc);

create table if not exists satoj_private.trips (
  id uuid primary key default gen_random_uuid(), shift_id uuid not null references satoj_private.shifts,
  route text not null check(route in ('101','202')), vehicle text not null check(vehicle ~ '^[가-힣A-Za-z0-9 -]{1,16}$'),
  go_at timestamptz not null, back_at timestamptz, ended timestamptz, cancelled timestamptz,
  check(back_at is null or back_at>go_at), check(ended is null or (back_at is not null and ended>=back_at and cancelled is null))
);
create unique index if not exists one_trip on satoj_private.trips(shift_id) where ended is null and cancelled is null;
create unique index if not exists one_vehicle on satoj_private.trips(vehicle) where ended is null and cancelled is null;
create unique index if not exists go_slot on satoj_private.trips(route,go_at) where cancelled is null;
create unique index if not exists back_slot on satoj_private.trips(route,back_at) where cancelled is null;
create index if not exists trip_shift on satoj_private.trips(shift_id);
create index if not exists trip_payday on satoj_private.trips(ended) where ended is not null;

create table if not exists satoj_private.incidents (
  id uuid primary key default gen_random_uuid(), shift_id uuid not null references satoj_private.shifts,
  kind text not null check (kind in ('사고','특이사항')), note text not null check (length(note) between 1 and 1500),
  created timestamptz not null default now()
);

create table if not exists satoj_private.files (
  id uuid primary key default gen_random_uuid(), shift_id uuid not null references satoj_private.shifts,
  path text unique not null, label text not null, bytes integer not null check(bytes between 1 and 3145728)
);

create table if not exists satoj_private.payroll (
  period date not null, employee text not null references satoj_private.employees, bonus integer not null default 0 check(abs(bonus)<=10000000),
  reason text not null default '', settled_at timestamptz, paid_at timestamptz, paid_amount integer, paid_grade text, paid_base integer, paid_count integer,
  primary key(period,employee)
);

create table if not exists satoj_private.events (
  id uuid primary key default gen_random_uuid(), created timestamptz not null default now(),
  actor text not null references satoj_private.employees, target text not null, action text not null,
  detail jsonb not null default '{}', hook text check(hook in ('pending','sending','failed','sent')), attempt timestamptz
);
create index if not exists event_recent on satoj_private.events(created desc);
create index if not exists event_queue on satoj_private.events(hook) where hook <> 'sent';

-- 이 테이블에는 변경 번호만 저장합니다. 근무 정보는 사원 인증 후 API에서 가져옵니다.
create table if not exists public.satoj_signal (
  id integer primary key check (id = 1),
  rev bigint not null default 0
);

-- v1.2에서 이미 지급 확정된 건은 완료 상태를 유지합니다.
alter table satoj_private.payroll add column if not exists settled_at timestamptz;
update satoj_private.payroll set settled_at=paid_at where paid_at is not null and settled_at is null;

-- 재직 여부 열은 기존 화면과의 호환을 위해 함께 유지합니다.
alter table satoj_private.employees add column if not exists employment text;
update satoj_private.employees set employment=case when active then '재직' else '퇴직' end
where employment is null;
alter table satoj_private.employees alter column employment set default '재직',
  alter column employment set not null;
do $employment$
begin
  if not exists(select 1 from pg_catalog.pg_constraint where conrelid='satoj_private.employees'::regclass
                and conname='satoj_employment_status') then
    alter table satoj_private.employees add constraint satoj_employment_status
      check (employment in ('재직','휴직','퇴직') and active=(employment='재직'));
  end if;
end
$employment$;
create index if not exists satoj_submitted_by_employee on satoj_private.shifts(employee,submitted desc,id desc)
  where submitted is not null;

-- 2. 비어 있는 테이블에 직급별 기본급과 관리자 두 명만 등록합니다.
-- 대표이사와 사장은 같은 기본급을 쓰며, 기존 코드에서 두 직급명을 모두 인식합니다.
insert into satoj_private.rates(grade,amount) values ('대표이사',55000),('사장',55000),('반장',50000),('주임',40000),
  ('선임',30000),('사원',25000),('수습사원',20000) on conflict do nothing;
insert into satoj_private.employees(id,name,grade,route) values
  ('993443498227408967','이호선','대표이사','101/202'),
  ('1261611134071476249','오겸경','반장','202') on conflict do nothing;
insert into public.satoj_signal(id) values(1) on conflict do nothing;

-- 3. 업무 테이블에서 행 수준 보안(RLS)을 켭니다.
alter table satoj_private.rates enable row level security;
alter table satoj_private.employees enable row level security;
alter table satoj_private.sessions enable row level security;
alter table satoj_private.profiles enable row level security;
alter table satoj_private.write_limits enable row level security;
alter table satoj_private.shifts enable row level security;
alter table satoj_private.trips enable row level security;
alter table satoj_private.incidents enable row level security;
alter table satoj_private.files enable row level security;
alter table satoj_private.payroll enable row level security;
alter table satoj_private.events enable row level security;
alter table public.satoj_signal enable row level security;

-- 4. 시간표, 급여일, 급여 목록과 운행·보고서 조회 기능을 만듭니다.
-- 시각은 timestamptz로 보관합니다. 등록하는 분도 빈자리면 배정합니다.
create or replace function satoj_private.next_slot(r text, inbound boolean, earliest timestamptz)
returns timestamptz language sql stable set search_path=pg_catalog,pg_temp as $$
  select tick from generate_series(earliest,earliest+interval '1 day',interval '1 minute') tick
  where (case r when '101' then extract(minute from tick at time zone 'Asia/Seoul')::int % 12 = 0
                else extract(minute from tick at time zone 'Asia/Seoul')::int % 10 = 5 end)
    and not exists(select 1 from satoj_private.trips t where t.route=r and t.cancelled is null
                   and (case when inbound then t.back_at else t.go_at end)=tick)
  order by tick limit 1
$$;

-- 지급일은 매월 세 번째 토요일입니다. 한국 시간 00시부터 다음 정산 기간을 집계합니다.
-- 1일의 요일을 기준으로 첫 토요일까지 이동한 다음 14일을 더합니다. DOW는 일요일 0, 토요일 6입니다.
create or replace function satoj_private.payday_num(m date) returns integer
language sql immutable strict set search_path=pg_catalog,pg_temp as $$
  select 15 + (6 - extract(dow from date_trunc('month',m::timestamp))::integer)
$$;
create or replace function satoj_private.paydate(m date) returns date
language sql immutable strict set search_path=pg_catalog,pg_temp as $$
  select date_trunc('month',m::timestamp)::date + (satoj_private.payday_num(m)-1)
$$;
create or replace function satoj_private.pay_list_v13(m date)
returns table(id text,name text,grade text,active boolean,base int,runs int,bonus int,reason text,
  settled_at timestamptz,paid_at timestamptz,earned int,total int) language sql stable set search_path=pg_catalog,pg_temp as $$
  with cnt as (
    select employee,sum(n)::int n from (
    select s.employee,count(*)::int n from satoj_private.trips t join satoj_private.shifts s on s.id=t.shift_id
    where t.ended >= (satoj_private.paydate((m-interval '1 month')::date)::timestamp at time zone 'Asia/Seoul')
      and t.ended < (satoj_private.paydate(m)::timestamp at time zone 'Asia/Seoul') group by s.employee
    union all
    select s.employee,s.runs_adjustment from satoj_private.shifts s
    where s.stopped >= (satoj_private.paydate((m-interval '1 month')::date)::timestamp at time zone 'Asia/Seoul')
      and s.stopped < (satoj_private.paydate(m)::timestamp at time zone 'Asia/Seoul')
  ) counts group by employee
  ), b as (
    select e.id,e.name,coalesce(p.paid_grade,e.grade) grade,(e.employment<>'퇴직') as active,coalesce(p.paid_base,r.amount) base,
      coalesce(p.paid_count,c.n,0) runs,coalesce(p.bonus,0) bonus,coalesce(p.reason,'') reason,p.settled_at,p.paid_at,p.paid_amount
    from satoj_private.employees e join satoj_private.rates r on r.grade=e.grade left join cnt c on e.id=c.employee
    left join satoj_private.payroll p on p.employee=e.id and p.period=m
  )
  select id,name,grade,active,base,runs,bonus,reason,settled_at,paid_at,base*least(runs,10)/10,
    coalesce(paid_amount,case when runs>=10 and active then greatest(0,base+bonus) else 0 end) from b
$$;

-- 한 근무에 왕복 여러 건, 보고서 한 건
create or replace view satoj_private.report_list as
select s.id,s.employee,s.started,s.stopped,s.submitted,s.memo,s.admin_note,e.name,
  coalesce((select jsonb_agg(to_jsonb(t) order by t.go_at) from satoj_private.trips t where t.shift_id=s.id and t.cancelled is null),'[]') trips,
  coalesce((select jsonb_agg(to_jsonb(i) order by i.created) from satoj_private.incidents i where i.shift_id=s.id),'[]') incidents,
  coalesce((select jsonb_agg(jsonb_build_object('id',f.id,'label',f.label,'bytes',f.bytes)) from satoj_private.files f where f.shift_id=s.id),'[]') files
from satoj_private.shifts s join satoj_private.employees e on e.id=s.employee where s.stopped is not null
  -- 운행 없는 근태 기록은 유지하고, 이전에 작성한 내용과 증빙은 보존한다.
  and (s.submitted is not null or btrim(s.memo)<>''
    or exists(select 1 from satoj_private.trips t where t.shift_id=s.id and t.ended is not null and t.cancelled is null)
    or exists(select 1 from satoj_private.files f where f.shift_id=s.id)
    or exists(select 1 from satoj_private.incidents i where i.shift_id=s.id));
create or replace view satoj_private.live as
select t.id,t.route,t.vehicle,t.go_at,t.back_at,s.employee,e.name from satoj_private.trips t join satoj_private.shifts s on s.id=t.shift_id
join satoj_private.employees e on e.id=s.employee where t.ended is null and t.cancelled is null;

-- 5. 서버가 호출하는 사원 인증·근태·배차·보고서·정산 API
create or replace function public.satoj_api(p_key text,p_op text,p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=pg_catalog,pg_temp set timezone='Asia/Seoul' as $fn$
declare
  me satoj_private.employees%rowtype; emp satoj_private.employees%rowtype; sh satoj_private.shifts%rowtype; tr satoj_private.trips%rowtype;
  ev satoj_private.events%rowtype; pay record; stamp timestamptz:=now(); minute_now timestamptz:=date_trunc('minute',stamp);
  screen text:=p->>'page'; cur_month date:=date_trunc('month',stamp)::date;
  job_status text; report_for text;
  actual_runs int; desired_runs int; adjustment_period date; period_start timestamptz; period_end timestamptz;
  used int; avatar text; nick text; bio text;
  m date; off_n int; obj jsonb; details jsonb:='{}'; dest text; newtime timestamptz; oldtime timestamptz;
  r text:=p->>'route'; car text:=upper(regexp_replace(coalesce(p->>'vehicle',''),'[[:space:]]','','g'));
  reason text:=btrim(coalesce(p->>'reason','')); who text; hook_id uuid; sending boolean:=false; response jsonb:='{}';
begin
  if p_key is null or p_key !~ '^[0-9a-f]{64}$' or jsonb_typeof(p)<>'object' then raise exception 'AUTH'; end if;
  -- 짧은 쓰기 트랜잭션 안에서 사원 상태와 배차 빈자리를 함께 확인합니다.
  if p_op not in ('read','file_get','file_check') then
    perform pg_advisory_xact_lock(752001573);
  end if;
  if stamp::date>=satoj_private.paydate(cur_month) then cur_month:=(cur_month+interval '1 month')::date; end if;
  -- v1.2 Edge Function이 전달하는 admin_paid 요청에서 단계를 구분합니다.
  if p_op='admin_paid' then
    if p->>'step'='settle' then p_op:='admin_settle';
    elsif p->>'step' is distinct from 'complete' then raise exception '정산 단계를 확인하고 사이트를 새로고침하세요.';
    end if;
  end if;
  if p ? 'viewAs' and p_op not in ('read','file_get') then raise exception '사원 시점은 조회 전용입니다.'; end if;
  if p_op='login' then
    select * into me from satoj_private.employees where id=p->>'id' and employment in ('재직','휴직');
    if not found then raise exception '등록된 재직·휴직 사원만 로그인할 수 있습니다.'; end if;
    delete from satoj_private.sessions where expires<=stamp;
    -- 사원별 활성 세션은 최근 5개까지만 보관합니다.
    delete from satoj_private.sessions where digest in (select digest from satoj_private.sessions where employee=me.id order by expires desc offset 4);
    insert into satoj_private.sessions values(p_key,me.id,stamp+interval '24 hours');
    return '{"ok":true}';
  elsif p_op='logout' then
    delete from satoj_private.sessions where digest=p_key;
    return '{"ok":true}';
  elsif p_op='hook_ack' then
    update satoj_private.events set hook=case when p->>'result'='sent' then 'sent' else 'failed' end
      where id=(p->>'id')::uuid and hook='sending';
    return '{}';
  end if;
  select e.* into me from satoj_private.employees e join satoj_private.sessions k on e.id=k.employee
    where k.digest=p_key and k.expires>stamp and e.employment in ('재직','휴직');
  if not found then raise exception 'AUTH'; end if;
  if p ? 'viewAs' then
    if not me.admin or me.employment<>'재직' or me.id=p->>'viewAs'
       or not exists(select 1 from satoj_private.shifts where employee=me.id and stopped is null)
       or (p_op='read' and not coalesce(screen in ('home','clock','dispatch','reports','pay','status','ranking'),false)) then
      raise exception '사원 시점 권한이 없습니다.';
    end if;
    select * into me from satoj_private.employees where id=p->>'viewAs' and employment in ('재직','휴직');
    if not found then raise exception '사원 정보를 확인해 주세요.'; end if;
    me.admin:=false;
    if me.employment='재직' and not exists(select 1 from satoj_private.shifts where employee=me.id and stopped is null)
      and (p_op='file_get' or screen not in ('home','clock')) then raise exception '미출근 상태입니다.'; end if;
  end if;
  who:=me.id;
  -- 휴직 중에는 급여와 본인 보고서 및 해당 증빙만 읽을 수 있습니다.
  if me.employment='휴직' then
    me.admin:=false;
    if p_op='read' and screen='home' then screen:='pay'; end if;
    if not coalesce((p_op='read' and screen in ('pay','reports')) or p_op='file_get', false) then
      raise exception '휴직 중에는 본인 급여와 근무보고서만 조회할 수 있습니다.';
    end if;
  end if;
  if (p_op like 'admin_%' or (p_op='read' and screen like 'admin%')) and not me.admin then raise exception '관리자만 사용할 수 있습니다.'; end if;
  if p_op='logout_others' then
    delete from satoj_private.sessions where employee=me.id and digest<>p_key;
    return '{}';
  end if;
  if p_op not in ('read','file_get','file_check') then
    insert into satoj_private.write_limits as w(employee,since,hits) values(me.id,stamp,1)
      on conflict(employee) do update set
        since=case when w.since<=stamp-interval '1 minute' then stamp else w.since end,
        hits=case when w.since<=stamp-interval '1 minute' then 1 else w.hits+1 end
      returning hits into used;
    if used>40 then raise exception '요청이 너무 많습니다. 1분 후 다시 시도하세요.'; end if;
  end if;
  m:=case when p->>'month' ~ '^[0-9]{4}-(0[1-9]|1[012])$' then (p->>'month'||'-01')::date else cur_month end;
  if m>cur_month or m<date '2000-01-01' then raise exception '조회할 정산월을 확인해 주세요.'; end if;
  off_n:=least(100000,greatest(0,coalesce((p->>'offset')::int,0)));
  select * into sh from satoj_private.shifts where employee=me.id and stopped is null;
  select * into tr from satoj_private.trips where shift_id=sh.id and ended is null and cancelled is null;
  if p_op='read' then
    obj:=jsonb_build_object('apiVersion',13,'me',me,'now',stamp,'month',to_char(m,'YYYY-MM'),'current',to_char(cur_month,'YYYY-MM'),
      'shift',case when sh.id is not null then sh end,'trip',case when tr.id is not null then tr end,'runs',(select count(*) from satoj_private.trips where shift_id=sh.id and ended is not null),
      'today',(select count(*) from satoj_private.shifts where employee=me.id and stopped::date=stamp::date));
    obj:=obj||jsonb_build_object(
      'profile',coalesce((select case when screen in ('status','home') then to_jsonb(v)-'employee'
         else jsonb_build_object('nickname',v.nickname) end from satoj_private.profiles v where v.employee=me.id),'{}'::jsonb),
      'sessionCount',(select count(*) from satoj_private.sessions where employee=me.id and expires>stamp),
      'startDate',satoj_private.paydate((m-interval '1 month')::date),'endDate',satoj_private.paydate(m)-1,'payday',satoj_private.paydate(m),
      'payDayNum',satoj_private.payday_num(m),'resetAt',satoj_private.paydate(cur_month)::timestamptz);
    if screen in ('dispatch','adminTrips') then
      obj:=obj||jsonb_build_object('live',coalesce((select jsonb_agg((to_jsonb(l)-'employee')||jsonb_build_object('mine',l.employee=me.id)
        order by coalesce(l.back_at,l.go_at)) from satoj_private.live l),'[]'));
    end if;
    if screen='status' then
      obj:=obj||jsonb_build_object('periodRuns',(select a.runs from satoj_private.pay_list_v13(m) a where a.id=me.id),
        'pending',(select count(*) from satoj_private.report_list where employee=me.id and stopped is not null and submitted is null));
    elsif screen='reports' then
      obj:=obj||jsonb_build_object('pending',(select count(*) from satoj_private.report_list
        where stopped is not null and submitted is null and employee=me.id),
        'reports',coalesce((select jsonb_agg(x order by (x.submitted is null) desc,x.stopped desc,x.id desc)
          from (select * from satoj_private.report_list where employee=me.id and (not (p ? 'viewAs') or submitted is not null)
            order by (submitted is null) desc,stopped desc,id desc limit 11 offset off_n) x),'[]'));
    elsif screen='adminReports' then
      if not me.admin then raise exception '관리자만 사용할 수 있습니다.'; end if;
      report_for:=nullif(p->>'reportEmployee','');
      if report_for is null then
        -- 미제출 근무는 통계와 본문 조회에서 모두 제외합니다.
        obj:=obj||jsonb_build_object('pending',0,'reports','[]'::jsonb,'reportStaff',coalesce((
          select jsonb_agg(x order by case x.employment when '재직' then 1 when '휴직' then 2 else 3 end,
                                      x.name,x.id)
          from (select e.id,e.name,e.route,e.grade,e.employment,count(s.id) as count,max(s.submitted) as latest
              from satoj_private.employees e left join satoj_private.shifts s
              on s.employee=e.id and s.submitted is not null group by e.id) x
        ),'[]'));
      else
        select * into emp from satoj_private.employees where id=report_for;
        if not found then raise exception '등록된 사원이 없습니다.'; end if;
        obj:=obj||jsonb_build_object('pending',0,
          'reportOwner',jsonb_build_object('id',emp.id,'name',emp.name,'route',emp.route,'grade',emp.grade,
            'employment',emp.employment,'count',(select count(*) from satoj_private.shifts
                                                where employee=emp.id and submitted is not null)),
          'reports',coalesce((select jsonb_agg(x order by x.submitted desc,x.id desc) from (
            select * from satoj_private.report_list where employee=emp.id and submitted is not null
            order by submitted desc,id desc limit 11 offset off_n) x),'[]'));
      end if;
    elsif screen='pay' then
      obj:=obj||jsonb_build_object('pay',(select to_jsonb(a) from satoj_private.pay_list_v13(m) a where a.id=me.id));
    elsif screen='ranking' then
      obj:=obj||jsonb_build_object('rank',coalesce((select jsonb_agg(jsonb_build_object(
         'name',z.name,'runs',z.runs,'mine',z.id=me.id,'route',z.route,'position',z.position,'photo',z.photo)
         order by z.runs desc,z.name,z.id) from (
          select a.name,a.runs,a.id,e.route,coalesce(v.photo,'') photo,case when a.runs>0 then rank() over(order by a.runs desc) end as position
          from satoj_private.pay_list_v13(m) a join satoj_private.employees e on e.id=a.id
          left join satoj_private.profiles v on v.employee=a.id where e.active
         ) z),'[]'));
    elsif screen='adminPay' then
      obj:=obj||jsonb_build_object('list',(select jsonb_agg(to_jsonb(a)||jsonb_build_object('employment',e.employment)
        order by a.active desc,a.grade='수습사원',a.name) from satoj_private.pay_list_v13(m) a
        join satoj_private.employees e on e.id=a.id
        where a.active or a.settled_at is not null or a.runs>0),'rates',(select jsonb_object_agg(grade,amount) from satoj_private.rates));
    elsif screen='adminStaff' then
      obj:=obj||jsonb_build_object('staff',(select jsonb_agg(e order by e.active desc,e.admin desc,e.name) from satoj_private.employees e));
    elsif screen='adminTime' then
      obj:=obj||jsonb_build_object('times',coalesce((select jsonb_agg(x) from (select s.id,e.name,s.started,s.stopped,s.admin_note,
        ((select count(*) from satoj_private.trips t where t.shift_id=s.id and t.ended is not null)+s.runs_adjustment) runs,
        exists(select 1 from satoj_private.live l where l.employee=s.employee and s.stopped is null) driving
        from satoj_private.shifts s join satoj_private.employees e on e.id=s.employee order by (s.stopped is null) desc,s.started desc limit 21 offset off_n) x),'[]'));
    elsif screen='adminTrips' then
      obj:=obj||jsonb_build_object('events',coalesce((select jsonb_agg(x) from (
        select a.*,e.name operator_name,ee.name driver from satoj_private.events a join satoj_private.employees e on a.actor=e.id left join satoj_private.employees ee on ee.id=a.target
        order by a.created desc limit 21 offset off_n) x),'[]'),
        'failed',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'action',a.action,'created',a.created,'name',e.name) order by a.created)
          from satoj_private.events a join satoj_private.employees e on e.id=a.target where a.hook='failed' or (a.hook='sending' and a.attempt<stamp-interval '2 minutes')),'[]'));
    end if;
    if p ? 'viewAs' then
      obj:=obj-'sessionCount';
    end if;
    if me.employment='휴직' then
      obj:=obj-array['profile','sessionCount','shift','trip','today','runs']::text[];
    end if;
    return obj;
  end if;

  if p_op='profile' then
    if (p-array['nickname','message','photo']::text[])<>'{}'::jsonb then raise exception '개인 프로필 항목만 수정할 수 있습니다.'; end if;
    nick:=btrim(coalesce(p->>'nickname','')); bio:=btrim(coalesce(p->>'message','')); avatar:=coalesce(p->>'photo','');
    if length(nick)>16 or length(bio)>60 or nick !~ '^[가-힣A-Za-z0-9 _.-]*$' or bio ~ '[[:cntrl:]<>]' then
      raise exception '별칭 또는 상태 메시지에 사용할 수 없는 문자가 있습니다.';
    end if;
    if avatar<>'' then
      if length(avatar)>16384 or avatar !~ '^/9j/[A-Za-z0-9+/]+={0,2}$' or length(avatar)%4<>0 then raise exception '프로필 사진을 확인하세요.'; end if;
      if right(encode(decode(avatar,'base64'),'hex'),4)<>'ffd9' then raise exception '프로필 사진을 확인하세요.'; end if;
    end if;
    insert into satoj_private.profiles(employee,nickname,message,photo) values(me.id,nick,bio,avatar)
      on conflict(employee) do update set nickname=excluded.nickname,message=excluded.message,photo=excluded.photo;
    update public.satoj_signal set rev=rev+1 where id=1;
    return '{}';
  end if;
  if p_op='admin_retry' then
    update satoj_private.events set hook='sending',attempt=stamp where id=(p->>'id')::uuid
      and (hook='failed' or (hook='sending' and attempt<stamp-interval '2 minutes')) returning * into ev;
    if not found then raise exception '재전송 가능한 항목이 없습니다.'; end if;
    return jsonb_build_object('hook',jsonb_build_object('id',ev.id,'action',ev.action,'created',ev.created,'detail',ev.detail));
  end if;
  if p_op in ('edit','cancel','admin_finish','admin_close','admin_bonus','admin_time') and length(reason) not between 1 and 300 then
    raise exception '사유를 1~300자로 입력해 주세요.';
  end if;
  if p_op='clockin' then
    if sh.id is not null then raise exception '이미 출근했습니다.'; end if;
    insert into satoj_private.shifts(employee,started) values(me.id,stamp) returning * into sh;
  elsif p_op in ('clockout','admin_close') then
    if p_op='admin_close' then
      select * into sh from satoj_private.shifts where id=(p->>'id')::uuid and stopped is null;
      who:=sh.employee;
    end if;
    if sh.id is null or sh.id is distinct from (p->>'id')::uuid then raise exception '근무 상태가 변경되었습니다.'; end if;
    if exists(select 1 from satoj_private.trips where shift_id=sh.id and ended is null and cancelled is null) then
      raise exception '진행 중인 운행을 먼저 종료하거나 취소해 주세요.';
    end if;
    update satoj_private.shifts set stopped=stamp,admin_note=case when p_op='admin_close' then reason else admin_note end where id=sh.id;
    details:=jsonb_build_object('reason',reason);
  elsif p_op='outbound' then
    if sh.id is null or sh.id is distinct from (p->>'shift')::uuid then raise exception '먼저 출근해 주세요.'; end if;
    if tr.id is not null then raise exception '이미 배차가 있습니다.'; end if;
    if r is null or r not in ('101','202') or me.route not in ('101/202',r) then raise exception '담당 노선을 선택해 주세요.'; end if;
    if car !~ '^[가-힣A-Z0-9-]{1,16}$' then raise exception '차량번호를 확인해 주세요.'; end if;
    if exists(select 1 from satoj_private.live where vehicle=car) then raise exception '운행 중인 차량번호입니다.'; end if;
    newtime:=satoj_private.next_slot(r,false,minute_now);
    if newtime is null then raise exception '빈 출발 시각이 없습니다.'; end if;
    insert into satoj_private.trips(shift_id,route,vehicle,go_at) values(sh.id,r,car,newtime) returning * into tr;
    sending:=true;
  elsif p_op in ('inbound','finish','edit','cancel','admin_finish') then
    select * into tr from satoj_private.trips where id=(p->>'id')::uuid and ended is null and cancelled is null;
    if tr.id is null then raise exception '이미 변경되었거나 종료된 배차입니다.'; end if;
    select * into sh from satoj_private.shifts where id=tr.shift_id;
    if sh.employee<>me.id and not (me.admin and p_op in ('edit','cancel','admin_finish')) then raise exception '본인 배차만 처리할 수 있습니다.'; end if;
    who:=sh.employee;
    if (case when tr.back_at is null then 'go' else 'back' end) is distinct from p->>'direction' then raise exception '방면이 변경되었습니다. 새로고침해 주세요.'; end if;
    if p_op='inbound' then
      if tr.back_at is not null then raise exception '이미 삼산행에 등록했습니다.'; end if;
      if stamp<tr.go_at then raise exception '월송행 출발 시각 이후 등록할 수 있습니다.'; end if;
      newtime:=satoj_private.next_slot(tr.route,true,greatest(minute_now,tr.go_at+case when tr.route='101' then interval '12 minutes' else interval '20 minutes' end));
      if newtime is null then raise exception '빈 출발 시각이 없습니다.'; end if;
      update satoj_private.trips set back_at=newtime where id=tr.id returning * into tr;
      sending:=true;
    elsif p_op in ('finish','admin_finish') then
      if tr.back_at is null then raise exception '삼산행을 먼저 등록해 주세요.'; end if;
      if stamp<tr.back_at then raise exception '삼산행 출발 시각 이후 운행을 종료할 수 있습니다.'; end if;
      update satoj_private.trips set ended=stamp where id=tr.id;
    elsif p_op='edit' then
      oldtime:=coalesce(tr.back_at,tr.go_at);
      newtime:=(p->>'time')::timestamp at time zone 'Asia/Seoul';
      if newtime is null or newtime<>date_trunc('minute',newtime) or newtime<minute_now or newtime>stamp+interval '24 hours'
         or (tr.back_at is not null and newtime<=tr.go_at) then raise exception '현재부터 24시간 이내의 유효한 출발 시각을 입력하세요.'; end if;
      if car !~ '^[가-힣A-Z0-9-]{1,16}$' then raise exception '차량번호를 확인해 주세요.'; end if;
      if newtime=oldtime and car=tr.vehicle then raise exception '변경할 시각이나 차량번호를 입력하세요.'; end if;
      details:=jsonb_build_object('oldtime',oldtime,'oldcar',tr.vehicle);
      update satoj_private.trips set vehicle=car,go_at=case when back_at is null then newtime else go_at end,
        back_at=case when back_at is not null then newtime end where id=tr.id returning * into tr;
      sending:=true;
    else
      -- 삼산행 삭제 시 월송행으로 복구. 월송행 삭제 시 왕복 전체를 취소.
      if tr.back_at is not null then update satoj_private.trips set back_at=null where id=tr.id;
      else update satoj_private.trips set cancelled=stamp where id=tr.id; end if;
      sending:=true;
    end if;
  elsif p_op in ('incident','submit','file_check','file_add','file_remove','file_get') then
    if p_op='file_get' then
      select f.path into dest from satoj_private.files f join satoj_private.shifts s on s.id=f.shift_id
        where f.id=(p->>'id')::uuid and ((s.employee=me.id and (not (p ? 'viewAs') or s.submitted is not null)) or (me.admin and s.submitted is not null));
      if not found then raise exception '첨부파일을 볼 수 없습니다.'; end if;
      return jsonb_build_object('path',dest);
    end if;
    select * into sh from satoj_private.shifts where id=(p->>'id')::uuid and employee=me.id and stopped is not null and submitted is null
      and id in (select rl.id from satoj_private.report_list rl where rl.id=(p->>'id')::uuid);
    if not found then raise exception '본인의 미작성 보고서에서만 처리할 수 있습니다.'; end if;
    if p_op in ('file_check','file_add') then
      if (select count(*) from satoj_private.files where shift_id=sh.id)>=5 then raise exception '첨부는 보고서당 5개까지 가능합니다.'; end if;
      if p_op='file_check' then return '{}'; end if;
      insert into satoj_private.files(shift_id,path,label,bytes) values(sh.id,p->>'path',left(p->>'label',100),(p->>'bytes')::int);
    elsif p_op='file_remove' then
      delete from satoj_private.files where id=(p->>'file')::uuid and shift_id=sh.id returning path into dest;
      if not found then raise exception '첨부파일을 찾을 수 없습니다.'; end if;
      response:=jsonb_build_object('path',dest);
    elsif p_op='incident' then
      if length(btrim(coalesce(p->>'note',''))) not between 1 and 1500 or (p->>'kind') not in ('사고','특이사항') then raise exception '구분과 내용을 확인하세요.'; end if;
      insert into satoj_private.incidents(shift_id,kind,note) values(sh.id,p->>'kind',btrim(p->>'note'));
    else
      if not exists(select 1 from satoj_private.files where shift_id=sh.id) then raise exception '근무 증빙을 1개 이상 첨부하세요.'; end if;
      update satoj_private.shifts set submitted=stamp,memo=left(btrim(coalesce(p->>'memo','')),1500) where id=sh.id;
    end if;
  elsif p_op in ('admin_add','admin_update') then
    who:=p->>'id';
    if who is null or who !~ '^[0-9]{17,20}$' then raise exception 'Discord 사용자 ID를 숫자 17~20자리로 입력하세요.'; end if;
    select * into emp from satoj_private.employees where id=who for update;
    if p_op='admin_add' and found then raise exception '이미 등록된 ID입니다. 기존 사원 정보를 수정하세요.'; end if;
    if p_op='admin_update' and emp.id is null then raise exception '등록된 사원이 없습니다.'; end if;
    -- 이전 화면은 active 또는 '퇴사'를 보냅니다.
    job_status:=case
      when p->>'employment'='퇴사' then '퇴직'
      when p ? 'employment' then p->>'employment'
      when p ? 'active' then case when (p->>'active')::boolean then '재직' else '퇴직' end
      else coalesce(emp.employment,'재직') end;
    if job_status is null or job_status not in ('재직','휴직','퇴직') then
      raise exception '사원 구분은 재직, 휴직, 퇴직 중에서 선택하세요.';
    end if;
    if job_status<>'재직' and who=me.id then raise exception '본인의 재직 상태는 변경할 수 없습니다.'; end if;
    if p_op='admin_add' then
      insert into satoj_private.employees(id,name,grade,route,employment,active)
        values(who,btrim(p->>'name'),p->>'grade',r,job_status,job_status='재직');
    else
      if (job_status<>'재직' or emp.route<>r)
          and exists(select 1 from satoj_private.shifts where employee=who and stopped is null) then
        raise exception '퇴근 처리 후 휴직, 퇴직 또는 노선 변경이 가능합니다.';
      end if;
      update satoj_private.employees set name=btrim(p->>'name'),grade=p->>'grade',route=r,
        employment=job_status,active=(job_status='재직') where id=who;
      if job_status is distinct from emp.employment then delete from satoj_private.sessions where employee=who; end if;
    end if;
    details:=jsonb_build_object('grade',p->>'grade','route',r,'active',job_status='재직',
                               'previousEmployment',emp.employment,'employment',job_status);
  elsif p_op='admin_time' then
    select * into sh from satoj_private.shifts where id=(p->>'id')::uuid;
    if not found then raise exception '근무기록이 없습니다.'; end if;
    who:=sh.employee;
    oldtime:=(p->>'started')::timestamp at time zone 'Asia/Seoul';
    newtime:=case when sh.stopped is not null then (p->>'stopped')::timestamp at time zone 'Asia/Seoul' end;
    if oldtime is null or oldtime>stamp or (sh.stopped is not null and (newtime is null or newtime>stamp or newtime<oldtime))
      or exists(select 1 from satoj_private.trips where shift_id=sh.id and cancelled is null and
        (go_at<date_trunc('minute',oldtime) or date_trunc('milliseconds',ended)>newtime))
      or exists(select 1 from satoj_private.shifts where employee=who and id<>sh.id and tstzrange(started,stopped) && tstzrange(oldtime,newtime))
      then raise exception '근무 시간과 운행 기록이 맞지 않거나 다른 근무와 겹칩니다.'; end if;
    details:=jsonb_build_object('reason',reason,'before',sh.started,'after',oldtime,'beforeEnd',sh.stopped,'afterEnd',newtime);
    if p ? 'runs' or sh.runs_adjustment<>0 then
      if sh.stopped is null then raise exception '퇴근한 근무만 왕복 횟수를 정정할 수 있습니다.'; end if;
      select count(*)::int into actual_runs from satoj_private.trips where shift_id=sh.id and ended is not null;
      desired_runs:=actual_runs+sh.runs_adjustment;
      if p ? 'runs' then
        if coalesce(p->>'runs','') !~ '^[0-9]{1,4}$' then raise exception '왕복 횟수는 0~9999 정수로 입력하세요.'; end if;
        desired_runs:=(p->>'runs')::int;
      end if;
      if desired_runs<>actual_runs+sh.runs_adjustment or (sh.runs_adjustment<>0 and newtime is distinct from sh.stopped) then
        adjustment_period:=date_trunc('month',sh.stopped)::date;
        if sh.stopped::date>=satoj_private.paydate(adjustment_period) then adjustment_period:=(adjustment_period+interval '1 month')::date; end if;
        period_start:=satoj_private.paydate((adjustment_period-interval '1 month')::date)::timestamp at time zone 'Asia/Seoul';
        period_end:=satoj_private.paydate(adjustment_period)::timestamp at time zone 'Asia/Seoul';
        if newtime<period_start or newtime>=period_end or exists(select 1 from satoj_private.trips where shift_id=sh.id and ended is not null and (ended<period_start or ended>=period_end)) then
          raise exception '정산 기간을 넘는 근무는 왕복 횟수를 정정할 수 없습니다.';
        end if;
        if exists(select 1 from satoj_private.payroll where employee=who and period=adjustment_period and settled_at is not null) then
          raise exception '이미 정산이 확정된 기간입니다.';
        end if;
        details:=details||jsonb_build_object('beforeRuns',actual_runs+sh.runs_adjustment,'afterRuns',desired_runs);
        update satoj_private.shifts set runs_adjustment=desired_runs-actual_runs where id=sh.id;
      end if;
    end if;
    update satoj_private.shifts set started=oldtime,stopped=newtime,admin_note=reason where id=sh.id;
  elsif p_op='admin_payday' then
    raise exception '급여일은 매월 세 번째 토요일로 고정되어 있습니다.';
  elsif p_op='admin_rate' then
    update satoj_private.rates set amount=(p->>'amount')::int where grade=p->>'grade';
    if not found then raise exception '직급을 확인해 주세요.'; end if;
    details:=jsonb_build_object('grade',p->>'grade','amount',p->>'amount');
  elsif p_op in ('admin_bonus','admin_settle','admin_paid') then
    who:=p->>'id';
    select * into pay from satoj_private.pay_list_v13(m) a where a.id=who and a.active;
    if not found or m>cur_month then raise exception '정산 대상과 기간을 확인해 주세요.'; end if;
    if p_op in ('admin_settle','admin_paid') and (p->>'month' is null or p->>'month'<>to_char(m,'YYYY-MM')) then
      raise exception '정산월을 확인해 주세요.';
    end if;
    if pay.paid_at is not null then raise exception '이미 지급 완료된 내역입니다.'; end if;
    if p_op='admin_paid' then
      if pay.settled_at is null or m>=cur_month or pay.total is distinct from (p->>'amount')::int then
        raise exception '정산 확정 내역을 확인해 주세요.';
      end if;
      update satoj_private.payroll set paid_at=stamp where period=m and employee=who and settled_at is not null and paid_at is null;
      if not found then raise exception '지급 상태를 다시 확인하세요.'; end if;
    elsif pay.settled_at is not null then raise exception '이미 정산이 확정되었습니다.';
    elsif p_op='admin_bonus' then
      insert into satoj_private.payroll(period,employee,bonus,reason) values(m,who,(p->>'bonus')::int,reason)
        on conflict(period,employee) do update set bonus=excluded.bonus,reason=excluded.reason;
    else
      if pay.runs<10 or m>=cur_month then raise exception '정산 기간이 끝난 후 10탕 이상인 사원만 정산을 확정할 수 있습니다.'; end if;
      if pay.total is distinct from (p->>'amount')::int then raise exception '지급액이 바뀌었습니다. 다시 확인해 주세요.'; end if;
      insert into satoj_private.payroll(period,employee,settled_at,paid_amount,paid_grade,paid_base,paid_count)
      values(m,who,stamp,pay.total,pay.grade,pay.base,pay.runs)
      on conflict(period,employee) do update set settled_at=stamp,paid_amount=pay.total,paid_grade=pay.grade,paid_base=pay.base,paid_count=pay.runs;
    end if;
    details:=jsonb_build_object('period',m,'amount',coalesce(p->>'amount',p->>'bonus'),'reason',reason);
  else raise exception '알 수 없는 작업입니다.';
  end if;
  if p_op in ('outbound','inbound','finish','admin_finish','edit','cancel') then
    details:=details||jsonb_build_object('name',(select name from satoj_private.employees where id=who),
      'trip',tr.id,'route',tr.route,'direction',case when tr.back_at is null then 'go' else 'back' end,
      'vehicle',tr.vehicle,'time',coalesce(tr.back_at,tr.go_at),'reason',reason);
  end if;
  insert into satoj_private.events(created,actor,target,action,detail,hook,attempt)
    values(stamp,me.id,who,p_op,details,case when sending then 'sending' end,case when sending then stamp end)
    returning id into hook_id;
  if sending then
    response:=response||jsonb_build_object('hook',jsonb_build_object('id',hook_id,'action',p_op,'detail',details,'created',stamp));
  end if;
  if p_op in ('admin_paid','admin_settle','admin_bonus','submit','clockin','clockout','outbound','inbound','finish','cancel','edit','admin_close','admin_finish','admin_update','admin_time','admin_add') then
    update public.satoj_signal set rev=rev+1 where id=1;
  end if;
  return response;
exception when unique_violation then raise exception '같은 시간의 배차 또는 차량이 이미 등록되었습니다.';
when check_violation or foreign_key_violation or not_null_violation then raise exception '필수 입력값과 범위를 확인해 주세요.';
end $fn$;

-- 6. 직접 접근을 제한합니다. 서버는 public.satoj_api를 통해서만 업무를 처리합니다.
revoke all on all tables in schema satoj_private from public;
revoke all on all functions in schema satoj_private from public;
revoke all on function public.satoj_api(text,text,jsonb) from public;
revoke all on table public.satoj_signal from public;
drop policy if exists signal_read on public.satoj_signal;

do $access$
declare
  client_role text;
begin
  -- 설치 환경에서 제공하는 역할만 사용합니다. 사용자나 관리자 역할을 새로 만들지 않습니다.
  for client_role in select rolname from pg_roles where rolname in ('anon','authenticated') loop
    execute format('revoke all on schema satoj_private from %I',client_role);
    execute format('revoke all on all tables in schema satoj_private from %I',client_role);
    execute format('revoke all on all functions in schema satoj_private from %I',client_role);
    execute format('revoke all on function public.satoj_api(text,text,jsonb) from %I',client_role);
    execute format('revoke all on table public.satoj_signal from %I',client_role);
  end loop;
  if to_regrole('service_role') is not null then
    grant execute on function public.satoj_api(text,text,jsonb) to service_role;
  end if;
  if to_regrole('anon') is not null and to_regrole('authenticated') is not null then
    grant select on table public.satoj_signal to anon,authenticated;
    create policy signal_read on public.satoj_signal for select to anon,authenticated using(true);
  end if;
end
$access$;
notify pgrst,'reload schema';
commit;

-- 7. Supabase가 제공하는 Storage와 Realtime을 연결합니다.
-- 서비스가 아직 준비되지 않아도 위의 업무 테이블과 API는 유지됩니다.
-- 서비스가 준비된 후 이 파일 전체를 다시 실행해도 됩니다.
begin;
set local search_path = pg_catalog, pg_temp;
do $integrations$
begin
  if to_regclass('storage.buckets') is not null and to_regclass('storage.objects') is not null
     and to_regrole('anon') is not null and to_regrole('authenticated') is not null then
    insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
      values ('satoj-reports','satoj-reports',false,3145728,
              array['image/jpeg','image/png','image/webp','application/pdf'])
      on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,
                                    allowed_mime_types=excluded.allowed_mime_types;
    drop policy if exists satoj_private_evidence on storage.objects;
    create policy satoj_private_evidence on storage.objects as restrictive for all to anon,authenticated
      using(bucket_id<>'satoj-reports') with check(bucket_id<>'satoj-reports');
    if not exists(select 1 from storage.buckets where id='satoj-reports' and public=false) then
      raise exception '근무보고서 비공개 버킷을 확인할 수 없습니다.';
    end if;
  end if;
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
    and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime'
                   and schemaname='public' and tablename='satoj_signal') then
    alter publication supabase_realtime add table public.satoj_signal;
  end if;
end
$integrations$;
commit;

-- 8. 설치 결과입니다. 개인 정보나 급여 금액은 출력하지 않습니다.
-- SATOJ OK = 업무 테이블 12개, 초기 데이터와 Supabase 연동까지 확인되었습니다.
-- SATOJ CHECK = 표에서 false인 항목을 확인하세요. 테이블을 지울 필요는 없습니다.
with checks as (
  select
    (select count(*) from pg_catalog.pg_tables
       where schemaname='satoj_private' and tablename in
         ('rates','employees','sessions','profiles','write_limits','shifts','trips','incidents','files','payroll','events')
         and rowsecurity) as private_tables,
    (select count(*) from pg_catalog.pg_tables where schemaname='public'
       and tablename='satoj_signal' and rowsecurity) as public_tables,
    (select count(*) from satoj_private.rates) as grade_count,
    (select count(*) from satoj_private.employees where admin) as admin_count,
    coalesce(has_function_privilege(to_regrole('service_role')::oid,
             'public.satoj_api(text,text,jsonb)', 'EXECUTE'),false)
      and to_regrole('service_role') is not null
      and to_regrole('anon') is not null and to_regrole('authenticated') is not null as api_ready,
    to_regclass('storage.buckets') is not null and exists(
      select 1 from pg_catalog.pg_policies where schemaname='storage' and tablename='objects'
        and policyname='satoj_private_evidence' and permissive='RESTRICTIVE') as storage_ready,
    exists(select 1 from pg_catalog.pg_publication_tables pt join pg_catalog.pg_publication p on p.pubname=pt.pubname
       where pt.pubname='supabase_realtime' and pt.schemaname='public' and pt.tablename='satoj_signal' and p.pubupdate)
      and exists(select 1 from pg_catalog.pg_policies where schemaname='public'
                 and tablename='satoj_signal' and policyname='signal_read') as realtime_ready
)
select case when private_tables=11 and public_tables=1 and grade_count>=7 and admin_count=2
                 and api_ready and storage_ready and realtime_ready
            then 'SATOJ OK' else 'SATOJ CHECK' end as result, checks.*
from checks;
