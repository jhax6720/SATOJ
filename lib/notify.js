import { setting } from '../lib/settings.js';
export function embed({ action, created, detail: d }) {
  const time = (t) =>
    new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(new Date(t));
  const title = action === 'edit' ? '배차 변경' : action === 'cancel' ? '배차 취소' : '배차 등록';
  const direction =
    d.direction === 'back' ? '삼산터미널' : d.route === '101' ? '월송항' : '월송해수욕장';
  const fields = [
    ['기사명', d.name],
    ['차량번호', d.vehicle],
    ['배정 출발 시각', time(d.time)],
  ];
  if (d.oldtime) fields.push(['변경 전', d.oldcar + ' · ' + time(d.oldtime)]);
  if (d.reason) fields.push(['사유', d.reason]);
  return {
    username: '삼산여객 SATOJ',
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: `${title}  ·  ${d.route}번 ${direction}행`,
        color: action === 'cancel' ? 0xc33437 : action === 'edit' ? 0xe58c0f : 0x2169ae,
        fields: fields.map(([name, value], i) => ({
          name,
          value: String(value).replace(/[<>`*_~|]/g, ' '),
          inline: i < 3,
        })),
        timestamp: created,
        footer: { text: '삼산여객 근무관리시스템  ·  SATOJ' },
      },
    ],
  };
}
export async function notify(hook, call) {
  let sent = false;
  try {
    const url = new URL(setting('DISCORD_WEBHOOK_URL'));
    if (
      url.origin !== 'https://discord.com' ||
      !/^\/api\/(v\d+\/)?webhooks\/\d+\/[\w.-]+$/.test(url.pathname)
    )
      throw new Error('Webhook URL');
    url.searchParams.set('wait', 'true');
    const r = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(embed(hook)),
      signal: AbortSignal.timeout(5500),
    });
    sent = r.ok;
  } catch {
    /* 전송 장애가 배차 저장 자체를 되돌리지 않도록 분리 */
  }
  try {
    await call('hook_ack', { id: hook.id, result: sent ? 'sent' : 'failed' });
  } catch {
    return 'Discord 전송 상태를 저장하지 못했습니다. 재전송 전에 Discord에서 확인하세요.';
  }
  return sent
    ? ''
    : '배차는 저장됐습니다. Discord 전송은 실패했습니다. 관리자 포털의 운행정보에서 재전송할 수 있습니다.';
}
