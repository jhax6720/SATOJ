const $ = (q) => document.querySelector(q);
const main = $('#main'),
  header = $('#header'),
  popup = $('#popup'),
  notice = $('#notice');
const esc = (x) =>
  String(x ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const pad = (x) => String(x).padStart(2, '0');
const kst = (t) => new Date(+new Date(t) + 32400000).toISOString().slice(0, 19);
const date = (t) => kst(t).slice(0, 10),
  hhmm = (t) => kst(t).slice(11, 16),
  md = (t) => kst(t).slice(5, 10).replace('-', '/') + ' ' + hhmm(t);
const when = (t) => (t ? date(t) + ' ' + hhmm(t) : '–');
const day = (t) => date(t).replace(/^(\d+)-(\d+)-(\d+)$/, (_, y, m, d) => y + '년 ' + +m + '월 ' + +d + '일');
const won = (n) => Number(n).toLocaleString('ko-KR') + '원';
const duration = (s) => {
  const n = Math.floor((new Date(s.stopped) - new Date(s.started)) / 60000);
  return Math.floor(n / 60) + 'h' + (n % 60) + 'm';
};
const routeName = (r) => (r === '101' ? '월송항' : '월송해수욕장');
const dest = (t) => (t.back_at ? '삼산터미널' : routeName(t.route));
const grades = ['대표이사', '사장', '반장', '주임', '선임', '사원', '수습사원'];
const pages = {
  clock: '출퇴근',
  dispatch: '배차관리',
  reports: '보고서관리',
  pay: '급여확인',
  status: '상태',
  ranking: '순위',
};
const admins = {
  adminStaff: '사원관리',
  adminPay: '급여관리',
  adminTrips: '운행정보',
  adminTime: '근태관리',
  adminReports: '근무보고서',
};
const labels = {
  clockin: '출근',
  clockout: '퇴근',
  outbound: '월송행 등록',
  inbound: '삼산행 등록',
  finish: '운행종료',
  edit: '배차 수정',
  cancel: '배차 삭제',
  admin_finish: '관리자 운행종료',
  admin_close: '관리자 퇴근',
  admin_time: '근태 정정',
  admin_add: '사원 추가',
  admin_update: '사원 변경',
  admin_payday: '이전 급여일 변경 기록',
  admin_rate: '기본급 변경',
  admin_paid: '지급 확정',
  admin_bonus: '급여 조정',
  file_add: '증빙 첨부',
  file_remove: '증빙 삭제',
  incident: '사고·특이사항 등록',
  submit: '보고서 제출',
};
const icons = {
  clock: 'M2 3h20v14H2z M12 17v4 M7 21h10',
  dispatch: 'M10 2h4 M12 2v3 M19 5l2 2 M12 9v5l3 2 M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z',
  reports: 'M4 2h10l6 6v14H4z M14 2v6h6 M7 11h10 M7 14h10 M7 17h10 M7 8h3',
  pay: 'M1 9h22v11H1z M4 6l13-4 1 4 M8 7l12-2 M14 14.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M4 14h1 M19 14h1',
  status: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M10 8l6 4-6 4Z',
  ranking: 'M2 10h3v10H2z M8 10l4-5 1-4q4 0 2 8h6q2 0 1 4l-2 6q-.5 2-3 2H8Z',
};
const icon = (k) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const brand = (small) =>
  `<svg role="img" aria-label="삼산여객" viewBox="${small ? '14 2 200 180' : '0 0 224 247'}" overflow="hidden"><image width="224" height="247" href="brand.webp"/></svg>`;
const button = (action, label, style = '', id = '', disabled = false) =>
  `<button type="button" class="btn ${style}" data-action="${action}" data-id="${esc(id)}" ${disabled ? 'disabled' : ''}>${label}</button>`;
const empty = (msg) => `<div class="empty">${msg}</div>`;
const table = (columns, rows, msg = '표시할 내역이 없습니다.') =>
  `<div class="table-wrap"><table><thead><tr>${columns
    .split('|')
    .map((c) => '<th>' + c + '</th>')
    .join(
      '',
    )}</tr></thead><tbody>${rows.join('') || `<tr><td class="empty" colspan="${columns.split('|').length}">${msg}</td></tr>`}</tbody></table></div>`;
const row = (...cells) => '<tr>' + cells.map((x) => '<td>' + x + '</td>').join('') + '</tr>';
const field = (name, label, value = '', type = 'text', attrs = '') =>
  `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" required ${attrs}></label>`;
const area = (name, label, limit = 300, required = true) =>
  `<label>${label}<textarea name="${name}" maxlength="${limit}" ${required ? 'required' : ''}></textarea></label>`;
const options = (list, selected) =>
  list.map((s) => `<option ${s === selected ? 'selected' : ''}>${esc(s)}</option>`).join('');
const select = (name, label, list, selected) =>
  `<label>${label}<select name="${name}">${options(list, selected)}</select></label>`;
const month = () =>
  `<input type="month" id="month" aria-label="정산월" value="${data.month}" max="${data.current}">`;
const period = () => {
  const [y, m] = data.month.split('-');
  return `${y}년 ${+m}월`;
};
const bar = (title, actions = '') =>
  `<div class="toolbar"><h2>${title}</h2><div class="actions">${actions}</div></div>`;
const pager = (list, limit) =>
  off || list.length > limit
    ? `<div class="actions push">${button('previous', '이전', 'plain sm', limit, !off)}<small>${off / limit + 1} 페이지</small>${button('next', '다음', 'plain sm', limit, list.length <= limit)}</div>`
    : '';
let api,
  preview,
  subscribe,
  data,
  screen = 'home',
  line,
  off = 0,
  reportEmployee = '',
  monthKey = '',
  tick = 0,
  version = 0,
  connected = false,
  connecting = false,
  loading = false;
let disconnect,
  toastTimer,
  closing = false,
  busy = false,
  loadTimer,
  previewTime;
const now = () => previewTime ?? Date.now() + tick;
const progress = $('#progress');
let inFlight = 0,
  finishTimer;
function beginLoad() {
  clearTimeout(finishTimer);
  if (++inFlight === 1) {
    progress.hidden = false;
    progress.className = 'running';
  }
}
function endLoad() {
  if (--inFlight > 0) return;
  progress.className = 'done';
  finishTimer = setTimeout(() => {
    progress.hidden = true;
    progress.className = '';
  }, 270);
}
async function withProgress(work) {
  beginLoad();
  try {
    return await work();
  } finally {
    endLoad();
  }
}
function toast(text, warn = false) {
  clearTimeout(toastTimer);
  notice.querySelector('span').textContent = text;
  notice.className = warn ? 'warn' : 'success';
  notice.hidden = false;
  toastTimer = setTimeout(() => (notice.hidden = true), warn ? 9500 : 4000);
}
function nav(me) {
  const limited = me?.employment === '휴직';
  const visible = limited ? { pay: pages.pay, reports: '보고서 조회' } : pages;
  const login = preview
    ? '<button data-action="login">체험 계정으로 로그인</button>'
    : '<a href="/api/login">Discord로 로그인</a>';
  header.innerHTML = `<a class="brand" href="#${limited ? 'pay' : 'home'}" aria-label="홈">${brand(true)}</a><nav${limited ? ' class="limited"' : ''}>${Object.entries(
    visible,
  )
    .map(
      ([key, label]) =>
        `<a href="#${key}" ${screen === key ? 'aria-current="page"' : ''}>${icon(key)}${label}</a>`,
    )
    .join('')}</nav>
    <div class="account"><button data-action="account" aria-expanded="false">${me ? '<span class="login-name">' + esc(me.name) + '(' + esc(me.grade) + ')</span>' : '로그인'}<i class="caret"></i></button>
    <div class="menu" hidden>${limited ? '<small>휴직 · 본인 기록 조회</small><button data-action="logout">로그아웃</button>' : me ? `<small>${esc(data?.profile?.nickname || me.name)} · ${me.route}번</small><button data-action="profile">프로필 설정</button>${me.admin ? '<a href="#adminStaff">관리자 포털</a>' : ''}<button data-action="logout">로그아웃</button>` : login}</div></div>`;
}
function loggedOut(message = '') {
  clearTimeout(toastTimer);
  notice.hidden = true;
  notice.querySelector('span').textContent = '';
  reportEmployee = '';
  if (disconnect) {
    disconnect();
    disconnect = null;
  }
  connected = false;
  connecting = false;

  data = null;
  line = null;
  nav(null);
  main.setAttribute('aria-busy', 'false');
  const link = preview
    ? '<button data-action="login">디스코드 계정으로 로그인하십시오.</button>'
    : '<a href="/api/login">디스코드 계정으로 로그인하십시오.</a>';
  main.innerHTML = `<section class="panel login">${link}${message ? `<p class="error">${esc(message)}</p>` : ''}</section>`;
  if (preview) previewControls();
}
function clock() {
  return '<h1 class="clock"><span>서버 시간</span><time></time></h1>';
}
function clockTick() {
  const el = $('.clock time');
  if (el) el.textContent = day(now()) + ' ' + kst(now()).slice(11);
}
function attendance() {
  const on = !!data.shift;
  return `<section class="panel clock-panel">${clock()}<div class="clock-actions"><div>현재 상태: ${on ? '근무중' : data.today ? '근무완료 ' + data.today + '회' : '미근무'}</div>
    <div class="actions">${button('in', '출근', 'green', '', on)}${button('out', '퇴근', 'red', '', !on)}</div></div>
    ${on ? '<div class="center muted push">' + hhmm(data.shift.started) + ' 출근　·　왕복 ' + data.runs + '탕　·　<a href="#dispatch">' + (data.trip ? dest(data.trip) + '행 배차 보기' : '배차관리로 이동') + '</a></div>' : ''}</section>`;
}
function board(back) {
  const trip = data.trip,
    own = trip && trip.route === line && !!trip.back_at === back;
  const rows = data.live.filter((t) => t.route === line && !!t.back_at === back);
  const canRegister = data.shift && (back ? trip && !trip.back_at && trip.route === line : !trip);
  const target = back ? '삼산터미널' : routeName(line);
  const tableRows = Array.from({ length: Math.max(rows.length, 6) }, (_, i) => {
    const t = rows[i];
    if (!t) return '<tr aria-hidden="true"><td></td><td></td><td></td></tr>';
    const at = t.back_at || t.go_at;
    return `<tr class="${t.mine ? 'mine' : ''}"><td>${esc(t.name)}</td><td>${esc(t.vehicle)}</td><td>${date(at) !== date(now()) ? '<small>' + date(at) + '</small>' : ''}${hhmm(at)}</td></tr>`;
  }).join('');
  return `<section class="board"><h2>${line}번 ${target}행</h2><div class="actions">
      ${button(back ? 'back' : 'go', '신규등록', 'cyan', '', !canRegister)}${button('editMenu', '수정/삭제', '', trip?.id, !own)}
      ${own && back ? button('finish', '운행종료', 'red', trip.id) : ''}
    </div><table><thead><tr><th>기사명</th><th>차량번호</th><th>출발시각</th></tr></thead><tbody>${tableRows}</tbody></table></section>`;
}
function dispatch() {
  const { me, trip, shift } = data;
  const assigned =
    me.route === '101/202' && !trip
      ? `<select aria-label="배정 노선" id="line">${options(['101', '202'], line)}</select>`
      : line;
  const hint = !shift
    ? '<a href="#clock">출근</a> 후 배차를 등록하세요.'
    : trip?.back_at
      ? '삼산터미널에 도착하면 운행종료를 눌러 주세요.'
      : trip
        ? '월송에 도착하면 삼산터미널행 신규등록을 눌러 주세요.'
        : data.runs
          ? '왕복 ' +
            data.runs +
            '탕 완료　·　월송행을 다시 등록하거나 <a href="#clock">퇴근</a>할 수 있습니다.'
          : '월송행 신규등록부터 시작하세요.';
  return `<section class="panel dispatch">${clock()}<h1><span class="blue">${esc(me.name)}</span> 사원의 담당 배정 노선은 <span class="blue">${assigned}</span>번입니다.</h1>
  <div class="boards">${board(false)}${board(true)}</div><div class="center muted push">${hint}</div></section>`;
}
function reports(admin = false) {
  const count = data.pending;
  const sections = data.reports
    .slice(0, 10)
    .map((s) => {
      const editable = !admin && !s.submitted && data.me.employment !== '휴직';
      const legs = s.trips
        .map(
          (t) =>
            `<span class="leg">[${t.route}번 ${routeName(t.route)}행] ${hhmm(t.go_at)}</span>　<span class="leg">[${t.route}번 삼산터미널행] ${hhmm(t.back_at)}</span>　<span class="leg">차량 ${esc(t.vehicle)}</span>`,
        )
        .join('<br>');
      return `<article class="report"><h2 class="dot">${admin ? esc(s.name) + ' · ' : ''}${day(s.started)} ${s.trips.length}회 운행 ${s.submitted ? '<span class="tag ok">제출완료</span>' : ''}</h2>
      <p>근무시간: ${hhmm(s.started)}~${date(s.started) === date(s.stopped) ? hhmm(s.stopped) : md(s.stopped)} (${duration(s)})</p>
      <p>배차: ${legs || '완료한 운행 없음'}</p>
      ${s.incidents.map((i) => `<p class="record">${esc(i.kind)} · ${esc(i.note)}</p>`).join('')}
      ${s.memo ? `<p class="record">보고 내용 · ${esc(s.memo)}</p>` : ''}
      ${s.files.length ? `<div class="filelist">${s.files.map((f) => `<span><button class="link" data-action="file" data-id="${f.id}">${esc(f.label)}</button>${editable ? `<button class="error" data-action="remove" data-id="${s.id}:${f.id}" aria-label="첨부 삭제">×</button>` : ''}</span>`).join('')}</div>` : ''}
      ${editable ? `<div class="actions">${button('upload', '근무사진 첨부', 'attach', s.id, s.files.length >= 5)}${button('incident', '사고/특이사항등록', '', s.id)}${button('submit', '보고서제출', '', s.id)}</div>` : s.submitted ? `<div class="muted push">제출 시각　${when(s.submitted)}</div>` : ''}</article>`;
    })
    .join('');
  if (admin) return sections + pager(data.reports, 10);
  if (data.me.employment === '휴직')
    return (
      '<h1>나의 근무보고서</h1>' + (sections || empty('근무보고서가 없습니다.')) + pager(data.reports, 10)
    );
  return `<h1>미작성 보고서 ${count}건${count ? ' 있습니다.' : '입니다.'}</h1>${sections || empty('퇴근하면 근무보고서가 자동으로 생성됩니다.')}${pager(data.reports, 10)}`;
}
function openReportFolder(id) {
  if (id && !data.reportStaff?.some((e) => e.id === id)) return;
  history.pushState(id ? { reportEmployee: id } : null, '', '#adminReports');
  route();
}
function adminReports() {
  if (!data.reportStaff && !data.reportOwner)
    return empty('사원별 보고서 조회를 사용하려면 SATOJ v1.2 SQL 업데이트가 필요합니다.');
  if (data.reportOwner) {
    const owner = data.reportOwner;
    return (
      bar(esc(owner.name) + ' · 근무보고서', button('reportFolder', '← 사원 목록', 'plain sm')) +
      `<div class="report-meta"><span>${esc(owner.grade)} · ${esc(owner.route)}번 · ${esc(owner.employment)}</span><b>제출 ${owner.count}건</b></div>` +
      (data.reports.length ? reports(true) : empty('제출한 근무보고서가 없습니다.'))
    );
  }
  const list = data.reportStaff;
  const total = list.reduce((sum, e) => sum + e.count, 0);
  const counts = new Map();
  for (const person of list) counts.set(person.name, (counts.get(person.name) || 0) + 1);
  const nameOf = (e) =>
    esc(e.name) + (counts.get(e.name) > 1 ? ' <small>· ' + esc(e.id.slice(-4)) + '</small>' : '');
  return (
    bar('사원별 근무보고서', `<span class="muted">사원 ${list.length}명 · 제출 ${total}건</span>`) +
    `<div class="report-directory"><div class="dir-header" aria-hidden="true"><span>사원명</span><span>구분</span><span>제출 건수</span><span>최근 제출</span></div>` +
    (list
      .map(
        (e) =>
          `<button type="button" class="dir-row" data-action="reportFolder" data-id="${esc(e.id)}">
        <span><strong>${nameOf(e)}</strong><small class="sub">${esc(e.grade)} · <span class="leg">${esc(e.route)}번</span></small></span>
        <span>${employmentBadge(e)}</span><b>${e.count}건</b>
        <span>${e.latest ? date(e.latest) : '–'}</span><span class="dir-arrow" aria-hidden="true">›</span>
      </button>`,
      )
      .join('') || empty('등록된 사원이 없습니다.')) +
    '</div>'
  );
}
function salary() {
  const p = data.pay,
    rate = Math.min(100, p.runs * 10),
    ok = rate >= 100;
  return `<section class="panel"><h1>${period()} 정기급여 [~${data.endDate}]</h1><div class="salary"><div>
    <h2 class="dot">${esc(p.grade)} 기본급 ${won(p.base)}</h2><h2 class="dot">지급요건 ${ok ? '충족' : '미충족'} (${rate}%)</h2>
    <p>나의 근무탕수: ${p.runs}탕<br>최소 근무탕수: 10탕</p>${p.bonus ? `<p>조정액 ${won(p.bonus)} · ${esc(p.reason)}</p>` : ''}
    </div><div class="right"><strong>${won(ok ? p.total : p.earned)}</strong>
    <div class="muted">${p.paid_at ? '지급 확정 · ' + when(p.paid_at) : ok ? '지급 예정액' : '진행액 · 지급 예정액 0원'}</div></div></div>
    <div class="toolbar muted">${data.startDate} ~ ${data.endDate} · 지급일 ${data.payday} (매월 셋째 토요일) ${month()}</div></section>`;
}
const portrait = (p, name) =>
  p?.photo && /^\/9j\/[a-zA-Z0-9+/]+=*$/.test(p.photo)
    ? '<img alt="" src="data:image/jpeg;base64,' + p.photo + '">'
    : '<span>' + esc(Array.from(name)[0]) + '</span>';
function statusView(t) {
  if (!t.started) return [t.finished ? '퇴근' : '미출근', 'off'];
  if (!t.vehicle) return ['배차 대기', 'ready'];
  if (+new Date(t.departure) > now()) return ['출발 대기', 'waiting'];
  return ['운행 중', 'driving'];
}
function status() {
  const count = data.working.filter((t) => t.started).length;
  const driving = data.working.filter((t) => statusView(t)[1] === 'driving').length;
  return `<section class="panel stack roster">${bar('사원 상태', button('map', '노선도 / 시간표', 'plain sm') + button('reload', '새로고침', 'sm'))}
    <div class="status-count">재직 <b>${data.working.length}명</b>　근무 중 <b>${count}명</b>　운행 중 <b>${driving}명</b></div>
    <div class="presence">${table(
      '사원명|현재 상태|담당 노선|출근 시각|차량번호|운행 방면 · 출발 시각',
      data.working.map((t) => {
        const [label, style] = statusView(t);
        return row(
          `<span class="who">${esc(t.name)}${t.mine ? ' <span class="tag">나</span>' : ''}</span>${t.nickname ? '<small class="sub">' + esc(t.nickname) + '</small>' : ''}${t.message ? '<small class="sub bio">' + esc(t.message) + '</small>' : ''}`,
          '<span class="duty ' + style + '">' + label + '</span>',
          t.line || t.route,
          t.started ? md(t.started) : '–',
          esc(t.vehicle) || '–',
          t.vehicle ? (t.back ? '삼산터미널' : routeName(t.line)) + '행 · ' + hhmm(t.departure) : '–',
        );
      }),
      '등록된 사원이 없습니다.',
    )}</div>
    <h2>방면별 출발 시각</h2>
    ${table('노선|월송 방향|삼산터미널 방향|간격', [row('101번', '00　12　24　36　48', '12　24　36　48　00', '12분'), row('202번', '05　15　25　35　45　55', '25　35　45　55　05　15', '10분')])}
    <p class="muted">매시 출발 분 기준 · 101번은 월송항, 202번은 월송해수욕장까지 운행합니다.</p></section>`;
}
function ranking() {
  const people = data.rank;
  const sum = people.reduce((total, item) => total + item.runs, 0);
  const avg = people.length ? sum / people.length : 0;
  const own = people.find((t) => t.mine);
  const fmt = (n) => n.toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '탕';
  return `<section class="panel rank">${bar(period() + ' 운행 순위', month())}
    <div class="summary"><div><b>${data.startDate} ~ ${data.endDate}</b><small class="sub">${data.payday} 00:00 새 순위 시작 · 매월 셋째 토요일, 한국 시간</small></div>
    <div class="your-rank">전체 평균 <b>${fmt(avg)}</b>　나의 기록 <b>${own?.position ? own.position + '위' : '순위 없음'} · ${own?.runs || 0}탕</b></div></div>
    ${table(
      '순위|사원명|담당 노선|왕복 운행|평균 대비 편차',
      people.map((a) => {
        const deviation = (a.runs * people.length - sum) / people.length;
        const dir = Math.sign(deviation);
        return row(
          a.position ? '<span class="place p' + a.position + '">' + a.position + '위</span>' : '–',
          `<span class="rank-person"><span class="portrait" aria-hidden="true">${portrait(a, a.name)}</span><span>${esc(a.name)}</span>${a.mine ? '<span class="tag">나</span>' : ''}</span>`,
          esc(a.route),
          '<b>' + a.runs + '탕</b>',
          `<span class="difference ${dir > 0 ? 'above' : dir < 0 ? 'below' : ''}">${dir > 0 ? '+' : dir < 0 ? '−' : ''}${fmt(Math.abs(deviation))}</span>`,
        );
      }),
    )}
    <p class="muted push">편차는 개인 왕복 횟수에서 전체 재직 사원의 평균을 뺀 값입니다. 0탕도 평균에 포함하며 순위는 부여하지 않습니다. 같은 횟수는 공동 순위입니다.</p></section>`;
}
async function photoData(file) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024)
    throw new Error('3MB 이하 JPG, PNG, WebP 사진을 선택하세요.');
  const image = await createImageBitmap(file);
  try {
    const n = Math.min(image.width, image.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 112;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, 112, 112);
    ctx.drawImage(image, (image.width - n) / 2, (image.height - n) / 2, n, n, 0, 0, 112, 112);
    for (const quality of [0.86, 0.72, 0.54]) {
      const uri = canvas.toDataURL('image/jpeg', quality).split(',')[1];
      if (uri.length <= 16384) return uri;
    }
    throw new Error('사진의 크기를 줄여 주세요.');
  } finally {
    image.close();
  }
}
function editProfile() {
  const { me, profile: p = {}, sessionCount } = data;
  let photo = p.photo || '',
    seq = 0;
  modal(
    '프로필 설정',
    `<div class="identity">
      <div class="badge-photo">${portrait(p, me.name)}</div><div><strong>${esc(me.name)}</strong> · ${esc(me.grade)}<small class="sub">${me.route}번 담당</small>
      <small class="sub">Discord ID　${esc(me.id)}</small></div>
    </div>
    <div class="photo-row"><label class="btn plain sm" for="picture">사진 선택</label>
    <input type="file" id="picture" accept="image/jpeg,image/webp,image/png" hidden>
    <button type="button" id="clear-photo" class="link">기본 사진으로 변경</button></div>
    <label>별칭 <small>선택 · 한글, 영문, 숫자, 공백, 점, 밑줄, 하이픈</small><input name="nickname" maxlength="16" value="${esc(p.nickname)}" placeholder="최대 16자"></label>
    <label>상태 메시지 <small>선택</small><input name="message" maxlength="60" value="${esc(p.message)}" placeholder="최대 60자"></label>
    <small class="sub">별칭과 메시지는 상태 메뉴에서 재직 사원에게 보입니다. 프로필 사진은 운행 순위에서 재직 사원에게 보입니다. 사원명과 직급, 노선은 관리자만 변경할 수 있습니다.</small>
    <div class="session-line"><small>로그인한 세션 ${sessionCount}개</small><button class="link" type="button" data-action="others" ${sessionCount < 2 ? 'disabled' : ''}>다른 기기 로그아웃</button></div>`,
    '저장',
    async (v) => {
      await api('profile', { nickname: v.nickname.trim(), message: v.message.trim(), photo });
      return { text: '프로필을 저장했습니다.' };
    },
    '',
  );
  const pic = $('#picture'),
    save = $('#popup [type=submit]'),
    msg = $('#popup .error'),
    face = $('#popup .badge-photo');
  pic.onchange = async () => {
    if (!pic.files.length) return;
    const id = ++seq;
    save.disabled = true;
    msg.textContent = '';
    try {
      const result = await photoData(pic.files[0]);
      if (id === seq) {
        photo = result;
        face.innerHTML = portrait({ photo }, me.name);
      }
    } catch {
      if (id === seq) msg.textContent = '3MB 이하의 정상적인 JPG, PNG, WebP 사진을 선택해 주세요.';
    } finally {
      if (id === seq) save.disabled = false;
    }
  };
  $('#clear-photo').onclick = () => {
    seq++;
    photo = '';
    pic.value = '';
    save.disabled = false;
    msg.textContent = '';
    face.innerHTML = portrait({}, me.name);
  };
}
function employmentBadge(e) {
  const status = e.employment || (e.active ? '재직' : '퇴직');
  const state = status === '재직' ? 'working' : status === '휴직' ? 'leave' : 'retired';
  return `<span class="employment ${state}">${esc(status)}</span>`;
}
function staff() {
  return (
    bar('사원관리', button('staffAdd', '사원 추가', 'cyan')) +
    '<div class="staff-list">' +
    table(
      '사원명|Discord ID|직급|담당 노선|구분|관리',
      data.staff.map((e) =>
        row(
          esc(e.name) + (e.admin ? ' <small>관리자</small>' : ''),
          e.id,
          esc(e.grade),
          e.route,
          employmentBadge(e),
          button('staffEdit', '수정', 'sm', e.id),
        ),
      ),
    ) +
    '</div>'
  );
}
function adminPay() {
  const active = data.list.filter((p) => p.active),
    total = active.reduce((n, p) => n + p.total, 0);
  return (
    bar(period() + ' 정산', month() + button('rate', '기본급 설정', 'sm plain')) +
    `<div class="hint">지급일 ${data.payday} (매월 셋째 토요일)　·　지급 대상 중 요건 충족 ${active.filter((p) => p.runs >= 10).length} / ${active.length}명　·　총 지급액 ${won(total)}</div>` +
    ['일반 사원', '수습사원', '휴직 사원', '퇴직 사원 기록']
      .map((title, index) => {
        const people = data.list.filter(
          (p) => (!p.active ? 3 : p.employment === '휴직' ? 2 : p.grade === '수습사원' ? 1 : 0) === index,
        );
        if (!people.length) return '';
        return (
          `<h3 class="spaced">${title}</h3>` +
          table(
            '사원명|직급|왕복|기본급|조정액|지급액|관리',
            people.map((p) =>
              row(
                esc(p.name),
                esc(p.grade),
                p.runs + '탕',
                won(p.base),
                `<span title="${esc(p.reason)}">${won(p.bonus)}</span>`,
                won(p.total),
                p.paid_at
                  ? '<span class="tag ok">지급 확정</span>'
                  : !p.active
                    ? '–'
                    : `<div class="actions">${button('bonus', '조정', 'sm plain', p.id)}${button('paid', '지급 확정', 'sm', p.id, p.runs < 10 || data.month >= data.current)}</div>`,
              ),
            ),
          )
        );
      })
      .join('') +
    '<p class="muted push">지급 확정은 정산 기간이 끝난 뒤 가능합니다. 실제 송금은 별도로 진행하세요.</p>'
  );
}
function adminTrips() {
  const list = data.live.map((t) =>
    row(
      t.route + '번',
      esc(t.name),
      esc(t.vehicle),
      dest(t) + '행',
      md(t.back_at || t.go_at),
      `<div class="actions">${button('editMenu', '수정/삭제', 'sm', t.id)}${t.back_at ? button('forceFinish', '운행종료', 'red sm', t.id) : ''}</div>`,
    ),
  );
  return (
    bar('운행정보', button('reload', '새로고침', 'sm plain')) +
    table('노선|기사명|차량|방면|출발|관리', list, '현재 배차된 차량이 없습니다.') +
    (data.failed.length
      ? '<h3 class="spaced error">Discord 미전송 · 중복 전송 전 채널을 확인하세요.</h3>' +
        table(
          '시각|기사명|작업|재전송',
          data.failed.map((e) =>
            row(md(e.created), esc(e.name), labels[e.action], button('retry', '재전송', 'sm', e.id)),
          ),
        )
      : '') +
    '<h3 class="spaced">변경 이력</h3>' +
    table(
      '처리 시각|처리자|대상|작업|내용 및 사유|Discord',
      data.events.slice(0, 20).map((e) => {
        const d = e.detail;
        const info = [
          d.route ? d.route + '번' : '',
          d.direction ? dest({ route: d.route, back_at: d.direction === 'back' }) + '행' : '',
          d.oldcar ? d.oldcar + ' →' : '',
          d.vehicle,
          d.oldtime ? md(d.oldtime) + ' →' : '',
          d.time ? md(d.time) : '',
          d.grade,
          d.amount ? won(d.amount) : '',
          d.before ? when(d.before) + ' → ' + when(d.after) : '',
          d.beforeEnd ? when(d.beforeEnd) + ' → ' + when(d.afterEnd) : '',
          d.reason,
        ]
          .filter(Boolean)
          .join(' ');
        return row(
          md(e.created),
          esc(e.operator_name),
          esc(e.driver),
          esc(labels[e.action] || e.action),
          esc(info) || '–',
          { failed: '실패', sending: '전송 중', sent: '완료' }[e.hook] || '–',
        );
      }),
    ) +
    pager(data.events, 20)
  );
}
function adminTime() {
  return (
    bar('근태관리', button('reload', '새로고침', 'sm plain')) +
    table(
      '사원명|출근|퇴근|왕복|처리 사유|관리',
      data.times
        .slice(0, 20)
        .map((t) =>
          row(
            esc(t.name),
            when(t.started),
            t.stopped ? when(t.stopped) : t.driving ? '운행 중' : '근무 중',
            t.runs + '탕',
            esc(t.admin_note) || '–',
            `<div class="actions">${button('correct', '정정', 'sm plain', t.id)}${!t.stopped ? button('closeShift', '퇴근 처리', 'red sm', t.id, t.driving) : ''}</div>`,
          ),
        ),
    ) +
    pager(data.times, 20)
  );
}
function admin() {
  const view = { adminStaff: staff, adminPay, adminTrips, adminTime, adminReports };
  return `<section class="panel"><div class="tabs">${Object.entries(admins)
    .map(([key, label]) => `<a href="#${key}" class="${screen === key ? 'active' : ''}">${label}</a>`)
    .join('')}</div>${view[screen]()}</section>`;
}
function render() {
  const me = data.me;
  if (data.trip) line = data.trip.route;
  else if (!line || me.route !== '101/202') line = me.route.split('/')[0];
  if (!$('.menu') || $('.menu').hidden) nav(me);
  const views = {
    clock: attendance,
    dispatch,
    reports: () => '<section class="panel">' + reports() + '</section>',
    pay: salary,
    status,
    ranking,
    home: () => '<section class="panel home">' + brand(false) + '</section>',
  };
  main.innerHTML =
    (me.employment === '휴직'
      ? '<p class="leave-notice">휴직 중에는 본인 급여와 근무보고서만 조회할 수 있습니다.</p>'
      : '') + (Object.hasOwn(admins, screen) ? admin() : views[screen]());

  main.setAttribute('aria-busy', 'false');
  clockTick();
  if (preview) previewControls();
}
function scheduleReload() {
  clearTimeout(loadTimer);
  loadTimer = setTimeout(() => {
    if (!document.hidden && !busy && data && !loading) load(true);
  }, 250);
}
async function load(quiet = false) {
  const v = ++version;
  loading = true;
  try {
    const payload = { page: screen, offset: off, month: monthKey };
    if (screen === 'adminReports') payload.reportEmployee = reportEmployee;
    if (!quiet) main.setAttribute('aria-busy', 'true');
    const result = await api('read', payload, quiet);
    if (v !== version) return;
    data = result;
    if (data.me.employment === '휴직' && screen === 'home') {
      screen = 'pay';
      history.replaceState(null, '', '#pay');
    }
    if (data.payday === undefined) throw new Error('SATOJ 데이터베이스 업데이트가 필요합니다.');
    tick = +new Date(data.now) - Date.now();
    if (preview) previewTime = +new Date(data.now);
    render();
    if (subscribe && !connecting && data.realtime && data.me.employment !== '휴직') {
      connecting = true;
      subscribe(data.realtime, scheduleReload, (b) => (connected = b))
        .then((stop) => {
          if (data) disconnect = stop;
          else stop?.();
        })
        .catch(() => {
          connecting = false;
          connected = false;
        });
    }
  } catch (e) {
    if (v !== version) return;
    if (e.status === 401) {
      if (popup.open) popup.close();
      loggedOut(errorText());
    } else if (e.status === 403 && e.message?.startsWith('휴직 중') && screen !== 'pay') {
      location.replace('#pay');
    } else if (e.status === 403 && Object.hasOwn(admins, screen)) {
      toast(e.message, true);
      location.hash = 'home';
    } else {
      main.innerHTML = `<section class="panel center"><p class="error">정보를 불러오지 못했습니다. ${esc(e.message)}</p><div class="push">${button('reload', '다시 시도')}</div></section>`;
    }
  } finally {
    if (v === version) {
      loading = false;
      main.setAttribute('aria-busy', 'false');
    }
  }
}
function route() {
  if (popup.open && !busy) popup.close();
  const name = location.hash.slice(1);
  reportEmployee =
    name === 'adminReports' && /^\d{17,20}$/.test(history.state?.reportEmployee || '')
      ? history.state.reportEmployee
      : '';
  screen = Object.hasOwn(pages, name) || Object.hasOwn(admins, name) ? name : 'home';
  monthKey = '';
  off = 0;
  window.scrollTo(0, 0);
  if ($('.menu')) $('.menu').hidden = true;
  load();
}
function errorText() {
  const errors = {
    config: '로그인 설정 또는 데이터베이스를 확인해 주세요.',
    denied: '등록된 재직·휴직 사원만 이용할 수 있습니다. 관리자에게 Discord 사용자 ID 등록을 요청하세요.',
    cancel: '인증을 취소했거나 인증 시간이 만료되었습니다.',
    oauth: 'Discord 인증을 완료할 수 없습니다. 다시 시도해 주세요.',
  };
  return errors[new URLSearchParams(location.search).get('error')] || '';
}
function closeModal() {
  if (busy || closing || !popup.open) return;
  closing = true;
  popup.classList.add('closing');
  setTimeout(
    () => {
      popup.close();
      popup.classList.remove('closing');
      closing = false;
    },
    matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 225,
  );
}
function modal(title, content, label, handler, style = 'green') {
  if (busy || closing) return;
  popup.className = label === 'wide' ? 'wide' : '';
  popup.innerHTML = `<form><div class="modal-head"><h2 id="modal-title">${esc(title)}</h2><button type="button" class="x" aria-label="닫기" data-action="close">×</button></div>
    <div class="modal-body">${content}<div role="alert" class="error"></div></div>
    <div class="modal-foot">${button('close', handler ? '취소' : '닫기', 'plain')}${handler ? `<button type="submit" class="btn ${style}">${esc(label)}</button>` : ''}</div></form>`;
  if (!popup.open) popup.showModal();
  popup.querySelector('input,textarea,select,button[type=submit]')?.focus();
  popup.querySelector('form').onsubmit = async (e) => {
    e.preventDefault();
    if (!handler || busy || closing) return;
    const form = e.currentTarget,
      btn = form.querySelector('[type=submit]');
    const values = Object.fromEntries(new FormData(form));
    busy = true;
    btn.disabled = true;
    btn.textContent = '처리 중…';
    try {
      const msg = await handler(values, form);
      busy = false;
      closeModal();
      if (msg?.warning) toast(msg.warning, true);
      else if (msg?.text) toast(msg.text);
      if (msg?.page && location.hash !== '#' + msg.page) location.hash = msg.page;
      else await load();
    } catch (err) {
      busy = false;
      if (err.status === 401) {
        popup.close();
        loggedOut('세션이 만료되었습니다. 다시 로그인해 주세요.');
        return;
      }
      form.querySelector('.error').textContent =
        err.message || '처리에 실패했습니다. 상태를 다시 확인해 주세요.';
      btn.disabled = false;
      btn.textContent = label;
    }
  };
}
const confirmBox = (title, description, op, input, text, page, style = 'green') =>
  modal(
    title,
    '<p>' + esc(description) + '</p>',
    '확인',
    async () => {
      const res = await api(op, input);
      return {
        text: text + (res.time && ['outbound', 'inbound'].includes(op) ? ' · 출발 ' + md(res.time) : ''),
        warning: res.warning,
        page,
      };
    },
    style,
  );
const doSave = (op, input, text) => async (values) => {
  const res = await api(op, { ...input, ...values });
  return { text: text + (res.time ? ' · ' + md(res.time) : ''), warning: res.warning };
};
const vehicle = (v) =>
  field('vehicle', '차량번호', v, 'text', 'maxlength="16" autocomplete="off" placeholder="예) 2031"');
const reason = () => area('reason', '사유');
const trInput = (t) => ({ id: t.id, direction: t.back_at ? 'back' : 'go' });
const trDesc = (t) =>
  `${t.route}번 ${dest(t)}행 · 차량 ${t.vehicle}\n출발 예정 ${when(t.back_at || t.go_at)}`;
function openTrip(action, id) {
  const t = data.live.find((t) => t.id === id);
  if (!t) return toast('배차가 변경되었습니다. 다시 확인해 주세요.', true);
  const info = trInput(t),
    desc = '<p>' + esc(trDesc(t)) + '</p>';
  switch (action) {
    case 'editMenu':
      return modal(
        '배차 수정/삭제',
        desc +
          `<div class="actions">${button('edit', '배차 수정', '', t.id)}${button('cancelTrip', '배차 삭제', 'red', t.id)}</div>`,
      );
    case 'edit':
      return modal(
        '배차 수정',
        desc +
          vehicle(t.vehicle) +
          field(
            'time',
            '변경 출발시각 · 한국 시간',
            kst(t.back_at || t.go_at).slice(0, 16),
            'datetime-local',
          ) +
          reason(),
        '변경 저장',
        doSave('edit', info, '배차를 변경했습니다.'),
      );
    case 'cancelTrip':
      return modal(
        '배차를 삭제하시겠습니까?',
        desc +
          '<div>' +
          (t.back_at
            ? '삼산행을 삭제하고 월송행으로 복구합니다.'
            : '이 운행을 취소합니다. 왕복 횟수에 포함되지 않습니다.') +
          '</div>' +
          reason(),
        '배차 삭제',
        doSave('cancel', info, '배차를 삭제했습니다.'),
        'red',
      );
    case 'finish':
      return confirmBox(
        '운행을 종료하시겠습니까?',
        trDesc(t) + '\n삼산터미널 도착 후 종료하면 왕복 1탕이 기록됩니다.',
        'finish',
        info,
        '왕복 1탕 완료 · 재운행하거나 퇴근할 수 있습니다.',
      );
    case 'forceFinish':
      return modal(
        '관리자 운행종료',
        desc + '<div>실제 도착 여부를 확인하세요. 왕복 1탕이 기록됩니다.</div>' + reason(),
        '운행종료',
        doSave('admin_finish', info, '운행을 종료했습니다.'),
        'red',
      );
  }
}
function adminAction(action, id) {
  if (!data.me.admin) return;
  switch (action) {
    case 'staffAdd':
    case 'staffEdit': {
      const e = data.staff.find((x) => x.id === id);
      return modal(
        e ? '사원정보 수정' : '사원 추가',
        (e
          ? '<p>Discord ID　' + e.id + '</p>'
          : field(
              'id',
              'Discord 사용자 ID',
              '',
              'text',
              'pattern="[0-9]{17,20}" inputmode="numeric" maxlength="20"',
            )) +
          field('name', '사원명', e?.name || '', 'text', 'maxlength="25"') +
          select('grade', '직급', grades, e?.grade || '수습사원') +
          select('route', '담당 노선', ['101', '202', '101/202'], e?.route) +
          (e?.id === data.me.id
            ? '<label>구분<select disabled><option>재직</option></select></label><small>본인의 구분은 다른 관리자가 변경할 수 있습니다.</small>'
            : select(
                'employment',
                '구분',
                ['재직', '휴직', '퇴직'],
                e?.employment || (e?.active === false ? '퇴직' : '재직'),
              ) +
              '<small>휴직 중에는 본인 급여와 보고서만 조회할 수 있습니다. 퇴직 시 로그인이 차단됩니다. 구분이 바뀌면 다시 로그인해야 합니다.</small>'),
        e ? '저장' : '사원 추가',
        async (v) => {
          const employment = v.employment || '재직';
          if (!data.me.employment && employment !== '재직')
            throw new Error('구분 변경에는 SATOJ v1.2 SQL 업데이트가 필요합니다.');
          await api(e ? 'admin_update' : 'admin_add', {
            id,
            ...v,
            employment,
            active: employment === '재직',
          });
          return { text: '사원 정보를 저장했습니다.' };
        },
      );
    }
    case 'rate': {
      modal(
        '직급별 기본급 설정',
        '<p>지급 확정 전인 모든 기간에 적용됩니다.</p>' +
          select('grade', '직급', grades, grades[0]) +
          field('amount', '기본급 (원)', data.rates[grades[0]], 'number', 'min="0" max="10000000"'),
        '저장',
        doSave('admin_rate', {}, '기본급을 변경했습니다.'),
      );
      popup.querySelector('select').onchange = (e) =>
        (popup.querySelector('input').value = data.rates[e.target.value]);
      return;
    }
    case 'bonus':
    case 'paid': {
      const p = data.list.find((x) => x.id === id);
      if (action === 'bonus')
        return modal(
          '급여 조정',
          `<p>${period()} · ${esc(p.name)} · ${p.runs}탕\n기존 사유　${esc(p.reason) || '없음'}</p>` +
            field(
              'bonus',
              '총 조정액 (원) · 감액은 음수로 입력',
              p.bonus,
              'number',
              'min="-10000000" max="10000000"',
            ) +
            reason(),
          '적용',
          doSave('admin_bonus', { id, month: data.month }, '급여를 조정했습니다.'),
        );
      return confirmBox(
        '지급 내역을 확정하시겠습니까?',
        period() +
          ' · ' +
          p.name +
          ' · ' +
          won(p.total) +
          '\n확정 후 금액을 수정할 수 없습니다. 실제 송금은 별도로 진행하세요.',
        'admin_paid',
        { id, month: data.month, amount: p.total },
        '지급 내역을 확정했습니다.',
      );
    }
    case 'closeShift':
      return modal(
        '관리자 퇴근 처리',
        '<p>오출근 또는 미퇴근 건을 종료합니다. 운행 횟수는 추가되지 않습니다.</p>' + reason(),
        '퇴근 처리',
        doSave('admin_close', { id }, '퇴근 처리했습니다.'),
        'red',
      );
    case 'correct': {
      const s = data.times.find((x) => x.id === id);
      const stamp = (t) =>
        kst(t) +
        (new Date(t).getUTCMilliseconds()
          ? '.' + String(new Date(t).getUTCMilliseconds()).padStart(3, '0')
          : '');
      return modal(
        '근무 시각 정정',
        '<p>' +
          esc(s.name) +
          ' · 한국 시간 기준</p>' +
          field('started', '출근 시각', stamp(s.started), 'datetime-local', 'step="any"') +
          (s.stopped ? field('stopped', '퇴근 시각', stamp(s.stopped), 'datetime-local', 'step="any"') : '') +
          reason(),
        '정정 저장',
        doSave('admin_time', { id }, '근무 시간을 정정했습니다.'),
      );
    }
    case 'retry':
      return confirmBox(
        'Discord에 다시 전송하시겠습니까?',
        '이미 게시된 임베드가 없는지 확인하세요.',
        'admin_retry',
        { id },
        'Discord에 전송했습니다.',
      );
  }
}
async function act(action, id) {
  if (action === 'dismiss') {
    notice.hidden = true;
    return;
  }
  if (action === 'close') return closeModal();
  if (action === 'reload') return load();
  if (action === 'login' && preview) {
    await withProgress(() => preview.login(id || undefined));
    if (location.hash !== '#home') location.hash = 'home';
    else await load();
    return;
  }
  if (!data) return;
  if (data.me.employment === '휴직' && !['file', 'next', 'previous', 'logout'].includes(action)) return;
  const { shift, trip } = data;
  switch (action) {
    case 'reportFolder':
      if (data.me.admin && screen === 'adminReports') return openReportFolder(id);
      return;
    case 'profile':
      return editProfile();
    case 'others':
      return confirmBox(
        '다른 기기에서 로그아웃하시겠습니까?',
        '현재 세션을 제외한 모든 접속을 종료합니다. 저장하지 않은 프로필 변경사항은 취소됩니다.',
        'logout_others',
        {},
        '다른 세션을 종료했습니다.',
        null,
        'red',
      );
    case 'logout':
      return modal(
        '로그아웃하시겠습니까?',
        '<p>근무 중이라면 출근 상태는 유지됩니다.</p>',
        '로그아웃',
        async () => {
          await api('logout');
          loggedOut();
          monthKey = '';
          line = null;
          return { page: 'home' };
        },
        'red',
      );
    case 'in':
      return confirmBox(
        '출근하시겠습니까?',
        '사원명　' + data.me.name + '\n담당 노선　' + data.me.route + '번',
        'clockin',
        {},
        '출근 처리했습니다.',
      );
    case 'out':
      if (trip || !data.runs)
        return modal(
          '퇴근할 수 없습니다.',
          '<p>' +
            (trip
              ? '운행 중인 배차가 있습니다. 삼산터미널에 도착한 후 운행종료를 눌러 주세요.'
              : '왕복 운행을 종료한 뒤 퇴근할 수 있습니다. 잘못 출근했다면 관리자에게 문의하세요.') +
            '</p><div class="center"><a href="#dispatch">배차관리로 이동</a></div>',
        );
      return confirmBox(
        '퇴근하시겠습니까?',
        hhmm(shift.started) +
          ' 출근 · 왕복 ' +
          data.runs +
          '탕\n퇴근하면 미작성 근무보고서 1건이 생성됩니다.',
        'clockout',
        { id: shift.id },
        '퇴근 처리했습니다. 근무보고서를 작성해 주세요.',
        'reports',
        'red',
      );
    case 'go':
      return modal(
        '월송행 배차등록',
        `<p>${line}번 삼산터미널 → ${routeName(line)}\n시간표에서 가장 가까운 빈 출발 시각을 배정합니다.</p>` +
          vehicle(''),
        '신규등록',
        doSave('outbound', { route: line, shift: shift.id }, '월송행 배차를 등록했습니다.'),
      );
    case 'back':
      return confirmBox(
        '삼산행을 등록하시겠습니까?',
        trip.route +
          '번 ' +
          routeName(trip.route) +
          ' → 삼산터미널\n차량번호 ' +
          trip.vehicle +
          '를 그대로 사용하고 월송행을 종료합니다.',
        'inbound',
        trInput(trip),
        '삼산행 배차를 등록했습니다.',
      );
    case 'editMenu':
    case 'edit':
    case 'cancelTrip':
    case 'finish':
    case 'forceFinish':
      return openTrip(action, id);
    case 'upload':
      return modal(
        '근무사진 및 파일 첨부',
        '<p>JPG, PNG, WebP, PDF · 파일당 3MB 이하\n보고서 1건당 최대 5개까지 첨부할 수 있습니다.</p><label>증빙 파일<input type="file" name="file" accept="image/png,image/jpeg,image/webp,application/pdf" required></label>',
        '첨부하기',
        async ({ file }) => {
          if (!file.size || file.size > 3145728)
            throw new Error('파일 크기를 확인해 주세요. 최대 3MB입니다.');
          const form = new FormData();
          form.set('file', file);
          form.set('id', id);
          await api('upload', form);
          return { text: '증빙을 첨부했습니다.' };
        },
      );
    case 'file': {
      const { url } = await api('file_get', { id });
      if (!/^(https:|blob:)/.test(url)) throw new Error('파일 주소를 확인할 수 없습니다.');
      return modal(
        '근무 증빙',
        '<p>아래 링크로 첨부파일을 확인하세요.</p><div class="center"><a class="btn" href="' +
          esc(url) +
          '" target="_blank" rel="noopener noreferrer">새 창에서 열기</a></div>',
      );
    }
    case 'remove': {
      const [s, file] = id.split(':');
      return confirmBox(
        '첨부파일을 삭제하시겠습니까?',
        '삭제한 파일은 복구할 수 없습니다.',
        'file_remove',
        { id: s, file },
        '첨부파일을 삭제했습니다.',
        null,
        'red',
      );
    }
    case 'incident':
      return modal(
        '사고/특이사항 등록',
        '<p>등록 후 내용을 수정할 수 없습니다. 사진은 근무사진 첨부에서 추가하세요.</p>' +
          select('kind', '구분', ['사고', '특이사항'], '특이사항') +
          area('note', '내용', 1500),
        '등록',
        doSave('incident', { id }, '등록했습니다.'),
      );
    case 'submit':
      return modal(
        '근무보고서를 제출하시겠습니까?',
        '<p>근무 증빙을 1개 이상 첨부해 주세요. 제출 후에는 수정할 수 없습니다.</p>' +
          area('memo', '보고 내용 (선택)', 1500, false),
        '보고서 제출',
        doSave('submit', { id }, '근무보고서를 제출했습니다.'),
      );
    case 'next':
    case 'previous':
      if (screen === 'adminReports') window.scrollTo(0, 0);
      off = Math.max(0, off + (action === 'next' ? 1 : -1) * Number(id));
      return load();
    case 'map':
      return modal(
        '삼산면 농어촌버스 종합노선도',
        '<a href="map.webp" target="_blank" rel="noopener"><img class="map" src="map.webp" alt="101번과 202번 전체 노선도 및 출발 시간표"></a>',
        'wide',
      );
    case 'advance':
      await preview.advance(trip?.back_at || trip?.go_at);
      return load();
    default:
      return adminAction(action, id);
  }
}
function previewControls() {
  const t = data?.trip,
    at = t?.back_at || t?.go_at;
  let controls = '';
  if (!data) {
    controls =
      button('login', '관리자 체험', 'sm plain') +
      button('login', '휴직 사원 체험', 'sm plain', preview.leaveId);
  } else if (data.me.employment !== '휴직') {
    controls = button(
      'advance',
      at && new Date(at) > now() ? '출발 시각으로 이동' : '시간 1분 이동',
      'plain sm',
    );
  }
  $('#demo').innerHTML = '<span>체험판 · 가상 데이터는 새로고침하면 초기화됩니다.</span>' + controls;
}
export function start(config) {
  api = (op, input, quiet = false) =>
    quiet ? config.request(op, input) : withProgress(() => config.request(op, input));
  preview = config.preview;
  subscribe = config.subscribe;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-action]'),
      menu = $('.menu'),
      toggle = $('[data-action="account"]');
    if (e.target.closest('a[href="#adminReports"]') && screen === 'adminReports' && reportEmployee) {
      e.preventDefault();
      openReportFolder('');
      return;
    }
    if (menu) {
      menu.hidden = b === toggle ? !menu.hidden : true;
      toggle.setAttribute('aria-expanded', String(!menu.hidden));
    }
    if (b && b !== toggle && !busy)
      act(b.dataset.action, b.dataset.id).catch((err) => toast(err.message, true));
    if (e.target === popup && popup.open) {
      const r = popup.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        closeModal();
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('.menu')) {
      $('.menu').hidden = true;
      $('[data-action="account"]').setAttribute('aria-expanded', 'false');
    }
  });
  popup.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeModal();
  });
  main.addEventListener('change', (e) => {
    if (e.target.id === 'line') {
      line = e.target.value;
      render();
    }
    if (e.target.id === 'month' && e.target.value) {
      monthKey = e.target.value;
      off = 0;
      load();
    }
  });
  window.addEventListener('hashchange', route);
  window.addEventListener('popstate', () => {
    if (screen === 'adminReports' && location.hash === '#adminReports') route();
  });
  if (!preview)
    window.addEventListener('pageshow', (ev) => {
      if (ev.persisted) {
        loggedOut();
        route();
      }
    });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && data) scheduleReload();
  });
  setInterval(clockTick, 1000);
  let cycles = 0;
  let lastCheck = 0;
  if (!preview)
    setInterval(() => {
      if (!data || document.hidden || busy || loading || popup.open || now() - lastCheck < 2500) return;
      if (now() >= +new Date(data.resetAt) && ['pay', 'ranking', 'adminPay'].includes(screen)) {
        lastCheck = now();
        if (monthKey === data.current) monthKey = '';
        load(true);
      } else if (screen === 'status' && data.working) {
        const crossed = data.working.some(
          (t) => t.departure && new Date(t.departure) > new Date(data.now) && +new Date(t.departure) <= now(),
        );
        if (crossed || date(now()) !== date(data.now)) {
          lastCheck = now();
          load(true);
        }
      }
    }, 1000);
  if (!preview)
    setInterval(() => {
      cycles++;
      if (
        data &&
        !document.hidden &&
        !busy &&
        !loading &&
        ((!connected &&
          ['dispatch', 'status', 'adminTrips', 'adminTime', 'clock', 'ranking'].includes(screen)) ||
          cycles % 12 === 0)
      )
        load(true);
    }, 10000);
  nav(null);
  route();
}
