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
  status: '내 상태',
  ranking: '순위',
  faq: '자주 묻는 질문',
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
  admin_settle: '정산 확정',
  admin_paid: '급여 지급 완료',
  admin_bonus: '급여 조정',
  file_add: '증빙 첨부',
  file_remove: '증빙 삭제',
  incident: '사고·특이사항 등록',
  submit: '보고서 제출',
};
const icons = {
  faq: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2.3Q12 12.5 12 14 M12 17h.1',
  clock: 'M2 3h20v14H2z M12 17v4 M7 21h10',
  dispatch: 'M10 2h4 M12 2v3 M19 5l2 2 M12 9v5l3 2 M21 14a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z',
  reports: 'M4 2h10l6 6v14H4z M14 2v6h6 M7 11h10 M7 14h10 M7 17h10 M7 8h3',
  pay: 'M1 9h22v11H1z M4 6l13-4 1 4 M8 7l12-2 M14 14.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M4 14h1 M19 14h1',
  status: 'M15.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M5 21v-2a7 6 0 0 1 14 0v2Z',
  ranking: 'M6 3h12v5a6 6 0 1 1-12 0Z M6 5H2q0 7 5 7 M18 5h4q0 7-5 7 M12 14v4 M9 18h6l2 3H7Z',
  navStatus: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M10 8l6 4-6 4Z',
  navRank: 'M2 10h3v10H2z M8 10l4-5 1-4q4 0 2 8h6q2 0 1 4l-2 6q-.5 2-3 2H8Z',
  arrow: 'm9 5 7 7-7 7',
  reload: 'M21 11a9 9 0 1 0-2 7 M21 4v7h-7',
  time: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  map: 'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3z M9 3v15 M15 6v15',
  bus: 'M5 19v2 M19 19v2 M4 5q0-3 8-3t8 3v12q0 2-2 2H6q-2 0-2-2Z M4 6h16 M4 13h16 M8 16h.1 M16 16h.1',
  eye: 'M2 12q10-16 20 0-10 16-20 0Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  exit: 'M11 4H3v16h8 M10 12h12m-5-5 5 5-5 5',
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
const shiftMonth = (key, by) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};
const month = () => screen!=='ranking' ? `<input type="month" id="month" aria-label="정산월" value="${data.month}" max="${data.current}">` :
  `<div class="month-pick"><button data-action="prevMonth" aria-label="이전 달" ${data.month <= '2000-01' ? 'disabled' : ''}>${icon('arrow')}</button><label class="month-label">${period()}<input type="month" id="month" aria-label="정산월" value="${data.month}" min="2000-01" max="${data.current}"></label><button data-action="nextMonth" aria-label="다음 달" ${data.month >= data.current ? 'disabled' : ''}>${icon('arrow')}</button></div>`;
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
  loadTimer;
const now = () => Date.now() + tick;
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
let lastReport = '',
  greeting = '',
  viewAs = '';
function scene(number = '101') {
  return `<svg class="coast" viewBox="0 0 580 230" fill="none" aria-hidden="true">
<defs>
<linearGradient id="water" x2="0" y2="1"><stop stop-color="#90ceeb"/><stop offset="1" stop-color="#c7edfa"/></linearGradient>
<linearGradient id="road" x2="1" y2="0"><stop stop-color="#c1d8f4"/><stop offset="1" stop-color="#82a2d1"/></linearGradient>
<linearGradient id="glass" x2=".8" y2="1"><stop stop-color="#305587"/><stop offset="1" stop-color="#102e56"/></linearGradient>
</defs>
<circle cx="435" cy="80" r="39" fill="#fff6d8"/>
<path fill="white" d="M151 64q0-10 16-11c1-24 36-26 43-4q24-3 25 15ZM460 42q2-7 10-7c0-13 21-14 23-2q13-1 14 9Z"/>
<path stroke="#6893cc" stroke-width="2.5" stroke-linecap="round" d="M317 43q8 0 12 6 4-6 11-6m9-13q6 0 9 5 2-5 9-5"/>
<path fill="#aad4f0" d="M0 144L95 110Q137 91 173 114L215 130 289 95Q319 79 348 89L428 119 552 82 580 91V169H0"/>
<path fill="#81b8e2" d="M0 153L119 120Q154 106 190 123L246 149 434 141Q465 103 523 96L580 70V176H0"/>
<path fill="url(#water)" d="M0 140H580V210H0z"/>
<path stroke="#f6feff" stroke-width="3" stroke-linecap="round" d="M61 151h70m15 0h25m-92 10h21m-2 11h51m290-23h40m-7 11h58m-53 13h28"/>
<path fill="#f4faff" d="M496 131l5-48h14l6 48Z"/><path fill="#f36564" d="M494 85h28v-4h-28zm5 21h18l-1-10h-16zm-2-35 11-9 11 9Z"/>
<path fill="#4476ad" d="M500 71h16v10h-16zM506 114h5v9h-5z"/><path fill="#fff6ce" d="M504 72h8v8h-8z"/>
<path fill="#569caa" d="M458 143q5-15 21-12 7-12 25-6 8-5 18 0 15-26 31-19 9-14 27-13v50Z"/>
<path fill="#89c6bc" d="M0 204v-21q18-25 42-15 2-31 35-28 12-34 48-6 29-7 39 23 18-8 32 12l40 35Zm455 0q9-33 38-26 7-23 34-15 7-28 30-21 5-19 23-16v78Z"/>
<path fill="url(#road)" d="M0 201H580V230H0z"/><path stroke="#f6fbff" stroke-width="3" stroke-dasharray="40 28" d="M0 219H580"/>
<path d="M139 199V103" stroke="#5473a2" stroke-width="5"/><rect x="120" y="69" width="38" height="46" rx="9" fill="#fff" stroke="#547aaa" stroke-width="2"/>
<g transform="translate(126 75) scale(1.1)" fill="none" stroke="#195dbc" stroke-width="2"><path d="${icons.bus}"/></g>
<path d="M131 107h16" stroke="#37bfbf" stroke-width="3"/>
<ellipse cx="321" cy="204" rx="155" ry="6" fill="#466fa1" opacity=".35"/>
<g transform="translate(182 77)">
<path fill="#9eafc8" d="M41 11l8-9h76l9 9Zm127 0 6-6h35l8 6Z"/>
<path fill="#fefefe" stroke="#acc8e8" d="M2 28Q2 11 17 11h221q17 0 21 17l8 45v39q0 5-8 5H6q-4 0-4-5Z"/>
<path fill="#1154b9" d="M2 28q0-17 15-17h221q17 0 21 17Z"/>
<path fill="url(#glass)" d="M2 25h218v44H2Zm221 0h35l9 49h-44Z"/>
<path stroke="#0e2549" stroke-width="4" d="M34 25v44m33-44v44m32-44v44m38-44v44m34-44v44m18-44v44"/>
<path fill="#aedafa" opacity=".18" d="M13 28H31L6 59V40Zm61 0H95L69 62V35zm73 0H166l-25 32V36zm82 8h16l-19 28V42z"/>
<path fill="#308fe6" d="M2 73h51q22 0 42 15l35 20h137v9H2Z"/>
<path fill="#1054b8" d="M2 83h57q19 0 47 15l29 14h86V89h46v25q0 3-7 3H2Z"/>
<path fill="#33cdbd" d="M2 91h65q22 0 38 11l19 11-21-7q-23-8-45-8H2Z"/>
<path fill="#163256" d="M97 29h41v85H97zm90 0h32v85h-32Z"/>
<path fill="#35577c" d="M101 34h14v70h-14zm19 0h14v70h-14zm71 0h10v70h-10zm14 0h10v70h-10Z"/>
<path stroke="#153154" stroke-width="4" stroke-linecap="round" d="M258 31h16v12"/><rect x="271" y="41" width="7" height="15" rx="3" fill="#183051"/>
<rect x="223" y="25" width="35" height="14" fill="#0b2347"/><text x="241" y="36" fill="#ffdc7f" font-size="12" font-weight="800" text-anchor="middle">${number}</text>
<path fill="#fffacd" d="M225 94h12v6h-12zm36 0h6v6h-6Z"/><path stroke="#97abc1" stroke-width="4" d="M222 111h45"/>
<rect x="241" y="105" width="13" height="6" rx="1" fill="#ffc549"/>
<text x="162" y="89" fill="#1250a9" font-size="10" font-weight="850" text-anchor="middle">삼산여객</text>
${[47, 164].map((cx) => `<circle cx="${cx}" cy="112" r="16" fill="#142846"/><circle cx="${cx}" cy="112" r="9" fill="#d1dfef"/><circle cx="${cx}" cy="112" r="5" fill="#667d9c"/>`).join('')}
</g></svg>`;
}

function welcome(){
 const h = +hhmm(now()).slice(0,2);
 const messages = h<5 ? ['늦은 시간에도 안전운전 부탁드려요!', '야간 운행도 조심히 다녀오세요!'] : h<11 ? ['좋은 아침입니다!', '오늘도 기분 좋은 하루 보내세요!'] : h<17 ? ['안녕하세요!', '오늘도 안전운전 해주세요!', '오늘도 즐겁게 운행하세요!'] : ['안녕하세요!', '오늘도 안전운전 해주세요!', '저녁 운행도 조심히 다녀오세요!'];
 if(!greeting) greeting=messages[Math.floor(Math.random()*messages.length)];
 const quick = [['dispatch',data.trip?'배차관리':'배차등록'],['pay','급여정산'],['reports','근무보고서'],['status','내 상태'],['ranking','운행 순위'],['faq','자주 묻는 질문'],['clock','퇴근']];
 return `<section class="panel welcome"><h1><span class="blue">${esc(data.me.name)}님,</span> ${greeting}</h1>
 <div class="homebrand">${brand(false)}</div>
 <div class="actions">${quick.map(([k,v])=>`<a href="#${k}" class="btn ${k==='dispatch'?'cyan':k==='clock'?'red':''}">${v}</a>`).join('')}</div></section>`;
}
function faq() {
  const link = (k, label = pages[k]) => `<a href="#${k}">${label}</a>`;
  const rows = [
    [
      '출근은 어떻게 하나요?',
      '로그인하면 미출근 화면이 열립니다. 초록색 <b>출근</b> 버튼을 누르고 사원명과 담당 노선을 확인한 뒤 <b>확인</b>을 누르세요. 위쪽 삼산여객 로고를 누르면 근무 중 언제든 메인으로 돌아옵니다.',
    ],
    [
      '첫 배차는 어떻게 등록하나요?',
      link('dispatch') +
        '에서 담당 노선을 확인하세요. 두 노선을 맡았다면 노선을 먼저 선택합니다. 월송 방향의 <b>신규등록</b>을 누르고 차량번호를 입력하면 시간표에서 가장 가까운 빈 출발 시각이 배정됩니다.',
    ],
    [
      '노선별 출발 시각은 어떻게 되나요?',
      '아래 표는 매시 출발 분입니다. ' +
        link('status') +
        '에서 <b>노선도 / 시간표</b>를 누르면 정류장도 볼 수 있습니다.<div class="faq-scroll"><table><thead><tr><th>노선</th><th>월송 방향</th><th>삼산터미널 방향</th><th>간격</th></tr></thead><tbody><tr><td>101번 · 월송항</td><td>00 12 24 36 48</td><td>12 24 36 48 00</td><td>12분</td></tr><tr><td>202번 · 월송해수욕장</td><td>05 15 25 35 45 55</td><td>25 35 45 55 05 15</td><td>10분</td></tr></tbody></table></div>',
    ],
    [
      '월송에 도착하면 어떻게 하나요?',
      link('dispatch') +
        '에서 삼산터미널행 <b>신규등록</b>을 누르고 확인하세요. 월송행은 자동으로 종료되며 같은 차량번호가 이어집니다. 월송행 출발 시각 전에는 등록할 수 없습니다.',
    ],
    [
      '삼산터미널에 돌아왔습니다. 다시 운행할 수 있나요?',
      '삼산터미널행의 <b>운행종료</b>를 눌러야 왕복 1탕이 기록됩니다. 계속 운행하려면 퇴근하지 않고 월송 방향부터 새로 등록하세요.',
    ],
    [
      '잘못 등록한 배차를 바꾸거나 취소하려면요?',
      link('dispatch') +
        '에서 현재 운행 방향의 <b>수정/삭제</b>를 누르세요. 수정할 때는 차량번호와 출발 시각을 확인하고 사유를 적습니다. 삼산행을 삭제하면 월송행으로 돌아가고, 월송행을 삭제하면 해당 배차가 취소됩니다.',
    ],
    [
      '퇴근은 어떻게 하나요?',
      link('clock') +
        '에서 빨간색 <b>퇴근</b> 버튼을 누르고 확인하세요. 운행하지 않아도 퇴근할 수 있습니다. 진행 중인 배차가 있으면 먼저 종료하거나 취소하세요.',
    ],
    [
      '근무보고서는 언제 제출하나요?',
      '왕복 운행을 완료한 근무만 퇴근 후 보고서가 열립니다. 운행이 없으면 제출하지 않아도 됩니다. <b>근무사진 첨부</b>로 증빙을 올리고 <b>보고서제출</b>을 누르세요. JPG, PNG, WebP, PDF를 파일당 3MB 이하로 최대 5개까지 첨부할 수 있습니다. 이전 기록은 다음 출근 후 ' +
        link('reports') +
        '에서 확인할 수 있습니다.',
    ],
    [
      '사고나 특이사항은 어디에 기록하나요?',
      '보고서를 제출하기 전에 <b>사고/특이사항등록</b>을 눌러 구분과 내용을 입력하세요. 등록 후에는 수정할 수 없으므로 저장 전에 내용을 확인하세요.',
    ],
    [
      '급여는 언제 정산되나요?',
      '매월 셋째 토요일이 지급일입니다. 해당 기간에 왕복 10탕을 채우면 기본급 지급 요건을 충족합니다. ' +
        link('pay') +
        '에서 월을 선택하면 기본급과 운행 실적, 지급 예정액을 볼 수 있습니다.',
    ],
    [
      '순위와 편차는 어떻게 계산하나요?',
      link('ranking') +
        '는 매월 셋째 토요일 한국 시간 0시에 새로 시작합니다. 왕복 횟수가 같으면 공동 순위입니다. 0탕도 재직 사원 평균에 포함되지만 순위는 없습니다. 편차는 내 왕복 횟수에서 전체 평균을 뺀 값입니다.',
    ],
    [
      '프로필 사진과 별칭은 어디에서 바꾸나요?',
      '근무 중 오른쪽 위의 이름을 누르고 <b>프로필 설정</b>을 선택하세요. 사진은 ' +
        link('ranking') +
        '에, 별칭과 상태 메시지는 ' +
        link('status') +
        '에 표시됩니다.',
    ],
    [
      '업무 메뉴가 보이지 않아요.',
      '미출근 상태에서는 출근 후 업무 메뉴가 열립니다. 휴직 중에는 본인의 급여와 보고서만 조회할 수 있습니다. 재직 정보나 담당 노선이 다르면 관리자에게 문의하세요.',
    ],
    [
      '정산 확정과 지급 완료는 어떻게 다른가요?',
      '관리자가 정산을 확정하면 해당 월의 지급액이 고정됩니다. 지급 처리가 끝나면 ' +
        link('pay') +
        '에 <b>지급 완료</b>가 표시됩니다.',
    ],
    [
      '로그아웃하면 퇴근도 되나요?',
      '로그아웃해도 근무는 이어집니다. 다시 로그인해 운행을 마치고 ' + link('clock') + '에서 퇴근하세요.',
    ],
  ];
  return (
    '<section class="panel faq"><h1>SATOJ FAQ</h1>' +
    rows
      .map(([q, a]) => `<article><h3><span>Q</span> ${q}</h3><div><span>A</span> ${a}</div></article>`)
      .join('') +
    '</section>'
  );
}

function nav(me) {
  const limited = me?.employment === '휴직';
  const visible = !me
    ? {}
    : limited
      ? { pay: pages.pay, reports: '보고서 조회' }
      : data.shift
        ? pages
        : { clock: '출근' };
  const login = '<a href="/api/login">Discord로 로그인</a>';
  header.innerHTML = `<a class="brand" href="#${limited ? 'pay' : 'home'}" aria-label="홈">${brand(true)}</a><nav${limited ? ' class="limited"' : !me ? ' class="empty-nav"' : data.shift ? ' class="full-nav"' : ' class="clock-nav"'}>${Object.entries(
    visible,
  )
    .map(
      ([key, label]) =>
        `<a href="#${key}" ${screen === key ? 'aria-current="page"' : ''}>${icon(key==='status'?'navStatus':key==='ranking'?'navRank':key)}${label}</a>`,
    )
    .join('')}</nav>
    <div class="account"><button data-action="account" aria-expanded="false">${me ? '<span class="login-name">' + esc(me.name) + '(' + esc(me.grade) + ')</span>' : '로그인'}<i class="caret"></i></button>
    <div class="menu" hidden>${viewAs ? '<button data-action="leaveView">관리자로 돌아가기</button>' : limited ? '<small>휴직 · 조회 전용</small><button data-action="logout">로그아웃</button>' : me && !data.shift ? '<button data-action="logout">로그아웃</button>' : me ? `<small>${esc(data?.profile?.nickname || me.name)} · ${me.route}번</small><button data-action="profile">프로필 설정</button>${me.admin ? '<a href="#adminStaff">관리자 포털</a>' : ''}<button data-action="logout">로그아웃</button>` : login}</div></div>`;
}
function loggedOut(message = '') {
  lastReport = '';
  greeting = '';
  viewAs = '';
  evidenceCache.clear();
  $('#watch').hidden = true;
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
  adminSnapshot = null;
  photos.disconnect();
  line = null;
  nav(null);
  main.setAttribute('aria-busy', 'false');
  const link = '<a class="entry" href="/api/login">디스코드 계정으로 로그인하십시오.</a>';
  main.innerHTML = `<section class="panel login">${link}${message ? `<p class="error">${esc(message)}</p>` : ''}</section>`;
}
function clock() {
  return '<h1 class="clock"><span>서버 시간</span><time></time></h1>';
}
function clockTick() {
  const el = $('.clock time');
  const elapsed = $('#elapsed');
  if (elapsed && data?.shift) {
    const mins = Math.max(0, Math.floor((now() - new Date(data.shift.started)) / 60000));
    elapsed.textContent = (mins >= 60 ? Math.floor(mins / 60) + '시간 ' : '') + (mins % 60) + '분';
  }
  if (el) el.textContent = day(now()) + ' ' + kst(now()).slice(11);
}
function attendance() {
  const on = !!data.shift;
  if(!on) return `<section class="panel clock-panel before">${clock()}<div class="center">현재 상태　<b>미출근</b></div><div class="clock-actions"><div class="actions">${button('in','출근','green')}</div></div></section>`;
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
  const clockLink = !shift
    ? '<a href="#clock">출근</a>'
    : !trip && data.runs
      ? `왕복 ${data.runs}탕　·　<a href="#clock">퇴근</a>`
      : '';
  return `<section class="panel dispatch">${clock()}<h1><span class="blue">${esc(me.name)}</span>　·　담당 노선 <span class="blue">${assigned}</span>번</h1>
  <div class="boards">${board(false)}${board(true)}</div>${clockLink ? `<div class="center muted push">${clockLink}</div>` : ''}</section>`;
}
function reports(admin = false) {
  const count = data.pending;
  const sections = data.reports
    .slice(0, 10)
    .map((s) => {
      const editable = !viewAs && !admin && !s.submitted && data.me.employment !== '휴직';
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
      ${s.files.length ? `<div class="evidence">${s.files.map((f) => `<div class="attachment"><button class="photo" data-action="file" data-id="${esc(f.id)}" data-label="${esc(f.label)}" aria-label="${esc(f.label)}"><span>불러오는 중…</span></button>${editable ? `<button type="button" class="remove" data-action="remove" data-id="${s.id}:${f.id}" aria-label="첨부 삭제">×</button>` : ''}</div>`).join('')}</div>` : ''}
      ${editable ? `<div class="actions">${button('upload', '근무사진 첨부', 'attach', s.id, s.files.length >= 5)}${button('incident', '사고/특이사항등록', '', s.id)}${button('submit', '보고서제출', '', s.id)}</div>` : s.submitted ? `<div class="muted push">제출 시각　${when(s.submitted)}</div>` : ''}</article>`;
    })
    .join('');
  if (admin) return sections + pager(data.reports, 10);
  if (data.me.employment === '휴직' || viewAs)
    return (
      '<h1>나의 근무보고서</h1>' + (sections || empty('근무보고서가 없습니다.')) + pager(data.reports, 10)
    );
  return `<h1>근무보고서${count ? ' <small>미작성 ' + count + '건</small>' : ''}</h1>${sections || empty('근무보고서가 없습니다.')}${pager(data.reports, 10)}`;
}
// 비공개 버킷의 단기 서명 URL만 사용. 사원 시점 변경 및 로그아웃 시 캐시 폐기.
const evidenceCache = new Map();
async function getEvidence(id, fresh = false) {
  const key = (viewAs || data.me.id) + ':' + id;
  const saved = evidenceCache.get(key);
  if (!fresh && saved && saved.until > Date.now()) return saved.promise;
  const promise = api('file_get', { id }, true).then(({ url }) => {
    const signed = new URL(url);
    if (signed.protocol !== 'https:' || !signed.pathname.startsWith('/storage/v1/object/sign/satoj-reports/'))
      throw new Error('첨부파일 주소를 확인하세요.');
    return { url, type: /[.]pdf$/i.test(signed.pathname) ? 'application/pdf' : 'image' };
  });
  for (const [k, v] of evidenceCache) if (v.until < Date.now()) evidenceCache.delete(k);
  evidenceCache.set(key, { promise, until: Date.now() + 45000 });
  try {
    return await promise;
  } catch (e) {
    evidenceCache.delete(key);
    throw e;
  }
}
const photos = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        photos.unobserve(entry.target);
        if (entry.target.isConnected) showEvidence(entry.target);
      }
  },
  { rootMargin: '480px 0px' },
);
async function showEvidence(el) {
  const { id, label } = el.dataset;
  try {
    const { url, type } = await getEvidence(id);
    if (!el.isConnected) return;
    if (type === 'application/pdf') {
      el.classList.add('pdf');
      el.textContent = 'PDF · ' + label;
      return;
    }
    const im = new Image();
    im.alt = label;
    im.decoding = 'async';
    im.onerror = () => {
      el.textContent = '이미지를 열 수 없습니다.';
    };
    im.src = url;
    el.replaceChildren(im);
  } catch {
    el.textContent = '첨부 다시 보기';
  }
}
function openReportFolder(id) {
  if (id && !data.reportStaff?.some((e) => e.id === id)) return;
  history.pushState(id ? { reportEmployee: id } : null, '', '#adminReports');
  route();
}
function adminReports() {
  if (!data.reportStaff && !data.reportOwner)
    return empty('사원별 보고서 조회를 사용하려면 SATOJ v1.3.1 SQL 업데이트가 필요합니다.');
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
    <div class="muted">${p.paid_at ? '급여 지급 완료 · ' + when(p.paid_at) : p.settled_at ? '정산 확정 · 지급 대기' : ok ? '지급 예정액' : '진행액 · 지급 예정액 0원'}</div></div></div>
    <div class="toolbar muted">${data.startDate} ~ ${data.endDate} · 지급일 ${data.payday} ${month()}</div></section>`;
}
const portrait = (p, name) =>
  p?.photo && /^\/9j\/[a-zA-Z0-9+/]+=*$/.test(p.photo)
    ? '<img alt="" src="data:image/jpeg;base64,' + p.photo + '">'
    : '<span>' + esc(Array.from(name)[0]) + '</span>';
function status() {
  const { me, profile, trip: t, shift } = data;
  const depart = t?.back_at || t?.go_at;
  const state = !t ? '배차 대기' : new Date(depart) > now() ? '출발 대기' : '운행 중';
  const mins = Math.max(0, Math.floor((now() - new Date(shift.started)) / 60000));
  const route = t?.route || me.route;
  const metrics = [
    ['time', '출근 시각', hhmm(shift.started)],
    ['clock', '근무 시간', (mins >= 60 ? Math.floor(mins / 60) + '시간 ' : '') + (mins % 60) + '분'],
    ['dispatch', '이번 근무', data.runs + '탕'],
    ['ranking', '정산 기간 누적', data.periodRuns + '탕'],
  ];
  return `<section class="roster">
    <div class="page-title"><h1>내 상태</h1><div class="tools">${button('map', icon('map') + '노선도 / 시간표', 'plain sm')}${button('reload', icon('reload') + '<span>새로고침</span>', 'plain sm')}</div></div>
    <div class="paper personal">
      <div class="scenic">${scene(t?.route || me.route.split('/')[0])}
        <div class="identity-row">
          <div class="face">${portrait(profile, me.name)}</div>
          <div><h2>${esc(me.name)} <small>${esc(me.grade)}</small></h2>
            <div class="id-sub">${esc(profile.nickname) ? esc(profile.nickname) + ' · ' : ''}${route.split('/').join('번 · ')}번</div>
          </div>
        </div>
        ${profile.message ? '<div class="personal-note">' + esc(profile.message) + '</div>' : ''}
        <div class="live-tags"><strong>근무 중</strong><b>${state}</b></div>
      </div>
      <div class="metrics">${metrics.map(([key, label, value]) => `<div><span>${icon(key)}${label}</span><strong ${key === 'clock' ? 'id="elapsed"' : ''}>${value}</strong></div>`).join('')}</div>
    </div>
    <div class="pair">
      <section class="paper route-box">
        <div class="box-title"><h2>현재 배차</h2><a href="#dispatch">${t ? '배차관리' : '배차등록'} ${icon('arrow')}</a></div>
        ${
          t
            ? `<div class="trip-info"><b class="line-no line${t.route}">${t.route}</b> 차량 ${esc(t.vehicle)}<span>${hhmm(depart)} 출발</span></div>
        <div class="station-line">${t.back_at ? routeName(t.route) : '삼산터미널'}<div>${icon('bus')}</div>${dest(t)}</div>`
            : `<div class="empty-line">${icon('bus')}<b>배차 대기 중</b></div>`
        }
      </section>
      <section class="paper work-links">
        <a href="#reports"><span>${icon('reports')}근무보고서</span><b>미작성 ${data.pending}건${icon('arrow')}</b></a>
        <a href="#pay"><span>${icon('pay')}급여 지급일</span><b>${data.payday.replaceAll('-', '. ')}${icon('arrow')}</b></a>
        <a href="#clock"><span>${icon('clock')}출퇴근</span><b>${hhmm(shift.started)} 출근${icon('arrow')}</b></a>
      </section>
    </div>
  </section>`;
}
function medal(n) {
  if (!n || n > 3) return `<span class="num">${n || '–'}</span>`;
  return `<svg class="medal m${n}" viewBox="0 0 34 39" role="img" aria-label="${n}위"><path fill="var(--ribbon)" d="M8 21L3 37l7-3 4 5 4-15 4 15 4-5 6 3-6-16Z"/><circle cx="17" cy="16" r="15" fill="var(--ring)"/><circle cx="17" cy="16" r="11.9" fill="var(--coin)" stroke="white" stroke-width="1.2"/><text x="17" y="22" fill="var(--ink)" text-anchor="middle" font-weight="850" font-size="17">${n}</text></svg>`;
}
function ranking() {
  const people = data.rank;
  const sum = people.reduce((total, item) => total + item.runs, 0);
  const avg = people.length ? sum / people.length : 0;
  const own = people.find((t) => t.mine);
  const fmt = (n) => n.toLocaleString('ko-KR', { maximumFractionDigits: 2 }) + '탕';
  const gap = (runs) => {
    const d = (runs * people.length - sum) / people.length;
    return `<span class="delta ${d > 0 ? 'plus' : d < 0 ? 'minus' : ''}">${d > 0 ? '+' : d < 0 ? '−' : ''}${fmt(Math.abs(d))}</span>`;
  };
  const max = people[0]?.runs || 1;
  return `<section class="rank">
    <div class="page-title"><h1>운행 순위</h1>${month()}</div>
    <div class="rank-top paper">
      <div class="my-place"><div class="cup">${icon('ranking')}</div><div><span>내 순위</span><strong>${own?.position ? own.position + '위' : '순위 없음'}</strong></div></div>
      <div><span>내 왕복 운행</span><strong>${fmt(own?.runs || 0)}</strong></div>
      <div><span>전체 평균</span><strong>${fmt(avg)}</strong></div>
      <div><span>평균 대비 편차</span><strong>${gap(own?.runs || 0)}</strong></div>
    </div>
    <div class="paper leaders">
      <div class="box-title"><h2>전체 순위 <small>${people.length}명</small></h2><time>${data.startDate.replaceAll('-', '.')} – ${data.endDate.replaceAll('-', '.')}</time></div>
      <table aria-label="운행 순위"><thead><tr><th>순위</th><th>사원명</th><th>담당 노선</th><th>왕복 운행</th><th>평균 대비 편차</th></tr></thead>
        <tbody>${people
          .map(
            (p, i) => `<tr class="${p.mine ? 'me-row' : ''}">
          <td>${medal(p.position)}</td>
          <td><div class="driver"><div class="face tint${i % 5}">${portrait(p, p.name)}</div><div><b>${esc(p.name)}</b>${p.mine ? '<i>나</i>' : ''}<small>${p.route}번</small></div></div></td>
          <td>${p.route
            .split('/')
            .map((n) => '<b class="line-no line' + n + '">' + n + '</b>')
            .join(' ')}</td>
          <td><div class="distance"><progress class="track" aria-hidden="true" max="${max}" value="${p.runs}"></progress><b>${p.runs}탕</b></div></td>
          <td>${gap(p.runs)}</td></tr>`,
          )
          .join('')}</tbody>
      </table>
    </div>
  </section>`;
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
    <label>별칭 <small>선택</small><input name="nickname" maxlength="16" value="${esc(p.nickname)}" placeholder="최대 16자"></label>
    <label>상태 메시지 <small>선택</small><input name="message" maxlength="60" value="${esc(p.message)}" placeholder="최대 60자"></label>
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
          `<div class="staff-tools">${e.id !== data.me.id && e.employment !== '퇴직' ? button('seeAs', icon('eye') + '사원 시점', 'plain sm', e.id) : ''}${button('staffEdit', '수정', 'sm', e.id)}</div>`,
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
    `<div class="hint">지급일 ${data.payday}　·　지급 대상 중 요건 충족 ${active.filter((p) => p.runs >= 10).length} / ${active.length}명　·　총 지급액 ${won(total)}</div>` +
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
                  ? '<span class="tag ok">지급 완료</span>'
                  : !p.active
                    ? '–'
                    : `<div class="actions">${p.settled_at ? button('paid', '급여지급완료', 'green sm', p.id) : button('bonus', '조정', 'sm plain', p.id) + button('settle', '정산확정', 'sm', p.id, p.runs < 10 || data.month >= data.current)}</div>`,
              ),
            ),
          )
        );
      })
      .join('')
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
      ? '<h3 class="spaced error">Discord 미전송</h3>' +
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
    status: () => '<div class="personal-view">'+status()+'</div>',
    ranking: () => '<div class="personal-view">'+ranking()+'</div>', 
    home: welcome,
    faq,
  };
  main.innerHTML = Object.hasOwn(admins, screen) ? admin() : views[screen]();
  const picker = $('.rank #month');
  if (picker && typeof picker.showPicker === 'function')
    picker.onclick = () => {
      try {
        picker.showPicker();
      } catch {}
    };

  $('#watch').hidden = !viewAs;
  if (viewAs) {
    $('#watch').innerHTML =
      `<div>${icon('eye')} ${esc(me.name)} 시점 · 읽기 전용</div>${button('leaveView', '관리자로 돌아가기', 'sm plain')}`;
    main.querySelectorAll('button[data-action]').forEach((b) => {
      if (!viewActions.has(b.dataset.action)) b.disabled = true;
    });
  }
  photos.disconnect();
  main.querySelectorAll('.photo').forEach((e) => photos.observe(e));
  main.setAttribute('aria-busy', 'false');
  clockTick();
}
function scheduleReload() {
  clearTimeout(loadTimer);
  loadTimer = setTimeout(() => {
    if (!document.hidden && !busy && data && !loading && !popup.open) load(true);
  }, 250);
}
async function load(quiet = false) {
  const v = ++version;
  loading = true;
  try {
    if (!data) screen = 'home';
    if (data?.me.employment === '휴직' && !['home', 'reports', 'pay'].includes(screen)) {
      screen = 'pay';
      history.replaceState(null, '', '#pay');
    }
    if (viewAs && Object.hasOwn(admins, screen)) {
      screen = 'home';
      history.replaceState(null, '', '#home');
    }
    if (screen === 'adminPay' && !monthKey && data?.current) monthKey = shiftMonth(data.current, -1);
    if (
      data &&
      data.me.employment !== '휴직' &&
      !data.shift &&
      screen !== 'home' &&
      !(lastReport && screen === 'reports')
    ) {
      screen = 'clock';
      history.replaceState(null, '', '#clock');
    }
    const payload = { page: screen === 'faq' ? 'home' : screen, offset: off, month: monthKey };
    if (screen === 'adminReports') payload.reportEmployee = reportEmployee;
    if (!quiet) main.setAttribute('aria-busy', 'true');
    const result = await api('read', payload, quiet);
    if (v !== version) return;
    if (result.apiVersion !== 13) throw new Error('SATOJ v1.3.1 SQL 업데이트가 필요합니다.');
    data = result;
    if (data.me.employment !== '휴직' && !data.shift) {
      if (screen === 'reports' && lastReport) {
        data.reports = data.reports.filter((x) => x.id === lastReport && !x.submitted);
        data.pending = data.reports.length;
        if (!data.pending) lastReport = '';
      }
      if (!lastReport || screen !== 'reports') {
        screen = 'clock';
        history.replaceState(null, '', '#clock');
      }
    }
    if (data.me.employment === '휴직' && screen === 'home') {
      screen = 'pay';
      history.replaceState(null, '', '#pay');
    }

    tick = +new Date(data.now) - Date.now();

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
    } else if (viewAs && e.status === 403 && !e.message?.startsWith('휴직 중')) {
      viewAs = '';
      evidenceCache.clear();
      data = adminSnapshot;
      adminSnapshot = null;
      $('#watch').hidden = true;
      nav(data.me);
      toast(e.message, true);
      history.replaceState(null, '', '#home');
      route();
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
      if (!data) {
        history.replaceState(null, '', '#home');
        return;
      }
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
      if (op === 'clockout') lastReport = page === 'reports' ? input.id : '';
      if (op === 'clockin') {
        greeting = '';
        lastReport = '';
      }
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
      return confirmBox('운행을 종료하시겠습니까?', trDesc(t), 'finish', info, '왕복 1탕 완료');
    case 'forceFinish':
      return modal(
        '관리자 운행종료',
        desc + reason(),
        '운행종료',
        doSave('admin_finish', info, '운행을 종료했습니다.'),
        'red',
      );
  }
}
async function finishPayment(p) {
  busy = true;
  const m = data.month;
  try {
    await api('admin_paid', { id: p.id, month: m, amount: p.total, step: 'complete' });
    toast(p.name + ' · ' + won(p.total) + ' 지급 완료');
    await load();
  } finally {
    busy = false;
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
            ? '<label>구분<select disabled><option>재직</option></select></label>'
            : select(
                'employment',
                '구분',
                ['재직', '휴직', '퇴직'],
                e?.employment || (e?.active === false ? '퇴직' : '재직'),
              )),
        e ? '저장' : '사원 추가',
        async (v) => {
          const employment = v.employment || '재직';
          if (!data.me.employment && employment !== '재직')
            throw new Error('구분 변경에는 SATOJ v1.3.1 SQL 업데이트가 필요합니다.');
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
        '직급별 기본급 설정 · 미확정 기간',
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
    case 'settle':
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
      if (!p || p.paid_at) return;
      if (action === 'paid') {
        if (!p.settled_at) return;
        return finishPayment(p);
      }
      return confirmBox(
        '정산을 확정하시겠습니까?',
        period() + ' · ' + p.name + ' · ' + won(p.total) + '\n확정 후에는 금액을 변경할 수 없습니다.',
        'admin_paid',
        { id, month: data.month, amount: p.total, step: 'settle' },
        '정산을 확정했습니다.',
      );
    }
    case 'closeShift':
      return modal(
        '관리자 퇴근 처리',
        reason(),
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
        '근태 정정',
        '<p>' +
          esc(s.name) +
          ' · KST</p>' +
          field('started', '출근 시각', stamp(s.started), 'datetime-local', 'step="any"') +
          (s.stopped ? field('stopped', '퇴근 시각', stamp(s.stopped), 'datetime-local', 'step="any"') : '') +
          (s.stopped ? field('runs', '왕복 운행횟수', s.runs, 'number', 'min="0" max="9999" step="1" required') : '') +
          reason(),
        '정정 저장',
        doSave('admin_time', { id }, '근태를 정정했습니다.'),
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
let adminSnapshot = null;
const viewActions = new Set(['next', 'previous', 'file', 'map', 'reload', 'prevMonth', 'nextMonth']);
async function switchView(id) {
  if (busy || loading) return;
  busy = true;
  try {
    viewAs = id;
    lastReport = '';
    greeting = '';
    off = 0;
    monthKey = '';
    line = null;
    reportEmployee = '';
    notice.hidden = true;
    screen = id ? 'home' : 'adminStaff';
    history.replaceState(null, '', '#' + screen);
    main.innerHTML = '';
    window.scrollTo(0, 0);
    evidenceCache.clear();
    if (!id) {
      $('#watch').hidden = true;
      data = adminSnapshot;
      adminSnapshot = null;
      nav(data.me);
    } else {
      adminSnapshot = data;
      $('#watch').hidden = false;
      $('#watch').innerHTML = button('leaveView', '관리자로 돌아가기', 'plain sm');
    }
    await load();
  } finally {
    busy = false;
  }
}
async function act(action, id) {
  if (action === 'dismiss') {
    notice.hidden = true;
    return;
  }
  if (action === 'close') return closeModal();
  if (action === 'reload') return load();

  if (!data) return;
  if (viewAs && action === 'leaveView') return switchView('');
  if (viewAs && !viewActions.has(action)) return;
  if (
    !viewAs &&
    action === 'seeAs' &&
    data.me.admin &&
    data.shift &&
    screen === 'adminStaff' &&
    data.staff?.some((e) => e.id === id && id !== data.me.id && e.employment !== '퇴직')
  )
    return switchView(id);
  if (
    !data.shift &&
    data.me.employment !== '휴직' &&
    !['in', 'logout'].includes(action) &&
    !(
      screen === 'reports' &&
      lastReport &&
      ['file', 'upload', 'incident', 'remove', 'submit'].includes(action)
    )
  )
    return;
  if (
    data.me.employment === '휴직' &&
    !['file', 'next', 'previous', 'logout', 'prevMonth', 'nextMonth'].includes(action)
  )
    return;
  const { shift, trip } = data;
  switch (action) {
    case 'prevMonth':
    case 'nextMonth': {
      const next = shiftMonth(data.month, action === 'prevMonth' ? -1 : 1);
      if (next > data.current || next < '2000-01') return;
      monthKey = next;
      off = 0;
      return load();
    }
    case 'reportFolder':
      if (data.me.admin && screen === 'adminReports') return openReportFolder(id);
      return;
    case 'profile': {
      // 사진은 내 상태와 홈에서만 전송. 다른 탭에서는 편집 시에만 가져옵니다.
      const revision=version;
      const current=await api('read',{page:'home'});
      if(revision!==version || viewAs || current.me.id!==data?.me?.id || !current.shift) return;
      data.profile=current.profile;
      data.sessionCount=current.sessionCount;
      return editProfile();
    }
    case 'others':
      return confirmBox(
        '다른 기기에서 로그아웃하시겠습니까?',
        '저장하지 않은 변경사항은 사라집니다.',
        'logout_others',
        {},
        '다른 세션을 종료했습니다.',
        null,
        'red',
      );
    case 'logout':
      return modal(
        '로그아웃하시겠습니까?',
        `<p>${esc(data.me.name)} · ${esc(data.me.grade)}</p>`,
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
        '',
        'home',
      );
    case 'out':
      if (trip)
        return modal(
          '퇴근할 수 없습니다.',
          '<p>' +
            '진행 중인 운행을 먼저 종료하거나 취소해 주세요.' +
            '</p><div class="center"><a href="#dispatch">배차관리로 이동</a></div>',
        );
      return confirmBox(
        '퇴근하시겠습니까?',
        hhmm(shift.started) + ' 출근 · 왕복 ' + data.runs + '탕',
        'clockout',
        { id: shift.id },
        '퇴근 처리했습니다.',
        data.runs > 0 ? 'reports' : 'clock',
        'red',
      );
    case 'go':
      return modal(
        '월송행 배차등록',
        `<p>${line}번 삼산터미널 → ${routeName(line)}</p>` + vehicle(''),
        '신규등록',
        doSave('outbound', { route: line, shift: shift.id }, '월송행 배차를 등록했습니다.'),
      );
    case 'back':
      return confirmBox(
        '삼산행을 등록하시겠습니까?',
        trip.route + '번 ' + routeName(trip.route) + ' → 삼산터미널\n차량번호 ' + trip.vehicle,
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
        '<p>JPG, PNG, WebP, PDF · 파일당 3MB 이하 · 최대 5개</p><label>증빙 파일<input type="file" name="file" accept="image/png,image/jpeg,image/webp,application/pdf" required></label>',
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
      const rev = version;
      const { url, type } = await getEvidence(id, true);
      if (rev !== version) return;

      const pdf = type === 'application/pdf';
      return modal(
        '근무 증빙',
        pdf
          ? `<div class="center"><a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">PDF 열기</a></div>`
          : `<img class="zoom" src="${esc(url)}" alt="근무 증빙">`,
        'wide',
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
        '<p>등록 후 수정 불가</p>' +
          select('kind', '구분', ['사고', '특이사항'], '특이사항') +
          area('note', '내용', 1500),
        '등록',
        doSave('incident', { id }, '등록했습니다.'),
      );
    case 'submit':
      return modal(
        '근무보고서를 제출하시겠습니까?',
        '<p>증빙 1개 이상 필수 · 제출 후 수정 불가</p>' + area('memo', '보고 내용 (선택)', 1500, false),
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

    default:
      return adminAction(action, id);
  }
}

export function start(config) {
  api = (op, input, quiet = false) => {
    if (viewAs && !['read', 'file_get'].includes(op)) throw new Error('읽기 전용입니다.');
    const params = viewAs ? { ...input, viewAs } : input;
    return quiet ? config.request(op, params) : withProgress(() => config.request(op, params));
  };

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
  setInterval(() => {
    if (!data || document.hidden || busy || loading || popup.open || now() - lastCheck < 2500) return;
    if (now() >= +new Date(data.resetAt) && ['pay', 'ranking', 'adminPay'].includes(screen)) {
      lastCheck = now();
      if (monthKey === data.current) monthKey = '';
      load(true);
    } else if (screen === 'status') {
      const dep = data.trip?.back_at || data.trip?.go_at;
      const crossed = dep && new Date(dep) > new Date(data.now) && new Date(dep) <= now();
      if (crossed || date(now()) !== date(data.now)) {
        lastCheck = now();
        load(true);
      }
    }
  }, 1000);
  setInterval(() => {
    cycles++;
    if (
      data &&
      !document.hidden &&
      !busy &&
      !loading &&
      ((!connected &&
        (['dispatch', 'adminTrips'].includes(screen) ||
           (cycles % 6 === 0 && ['status', 'adminTime', 'clock', 'ranking'].includes(screen)))) ||
        cycles % 12 === 0)
    )
      load(true);
  }, 10000);
  nav(null);
  route();
}
