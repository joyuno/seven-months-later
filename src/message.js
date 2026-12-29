// 브라우저와 build.mjs 가 함께 쓰는 계산·문구. 여기 한 곳만 고치면 두 쪽이 같이 바뀐다.
export const won = n => n.toLocaleString('ko-KR')
export const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const md = d => `${d.getMonth() + 1}월 ${d.getDate()}일`
export const full = d => `${d.getFullYear()}년 ${md(d)} ${'일월화수목금토'[d.getDay()]}요일`
export const season = d => ['winter', 'spring', 'summer', 'autumn'][Math.floor(((d.getMonth() + 1) % 12) / 3)]
// 1월 31일 + 1개월 = 2월 28일: 없는 날짜는 그달 말일로 맞춘다
export const add = (d, n) => {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last))
}
const shift = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

// 이후 요금을 모르면 할인 요금 막대를 1/3 높이로 두어 빈칸이 더 높을 수 있음을 남긴다
export const scale = months => Math.max(...months.map(x => x.price ?? months[0].price * 3), 1)

// v = {d: Date 개통일, m: 할인 개월, a: 할인 요금, z: 이후 요금|null, w: 'me'|'p'}
export function compute(v, now) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const end = add(v.d, v.m), whose = v.w == 'p' ? '부모님 폰 요금' : '요금'
  const months = Array.from({ length: Math.max(12, v.m + 3) }, (_, i) => ({ date: add(v.d, i), price: i < v.m ? v.a : v.z }))
  const state = v.z == null ? 'noprice' : v.z <= v.a ? 'flat' : end <= today ? 'past' : 'ok'
  let alarm = shift(end, -14); if (alarm <= today) alarm = shift(today, 1)
  if (end <= today) alarm = null
  const move = v.w == 'p' ? '부모님께 말씀드리고 네가 옮겨 드려.' : '그날부터 옮길 요금제를 찾으면 돼.'
  const set = alarm && `${md(alarm)}에 알람 맞춰 둬. ${move}`
  const year = v.a * v.m + v.z * (12 - v.m)
  const cost = v.m < 12 ? `그냥 두면 첫 1년에 ${won(year)}원, 한 달 평균 ${won(Math.round(year / 12))}원이야.` : `그냥 두면 그때부터 매달 ${won(v.z - v.a)}원을 더 내.`
  const text = {
    ok: [[`나 ${v.m}개월 뒤의 너야. ${whose}이 오늘부터`, v.z, `이야. 어제까지는 ${won(v.a)}원이었는데.`], [cost], [set]],
    past: [[`${whose}이 이미`, v.z, `으로 올랐어. 할인은 ${md(end)}에 끝났어.`], ['지금 바로 옮겨도 돼. 오르지 않는 요금제부터 봐.']],
    flat: [[`나 ${v.m}개월 뒤의 너야. ${whose}이 할인 뒤에도 안 올랐어. 그대로 써도 돼.`]],
    noprice: [[`나 ${v.m}개월 뒤의 너야. 할인은 끝났는데, 얼마로 오르는지 네가 안 적어 놨어.`], ['가입 화면에서 ‘할인 종료 후 요금’을 찾아서 위에 적어 줘.'], [set]],
  }[state].filter(([t]) => t)
  return { state, end, alarm: state == 'flat' ? null : alarm, months, text, year, from: `${v.m}개월 뒤의 ${v.w == 'p' ? '나 (부모님 폰)' : '나'}` }
}

export function ics(alarm, w) {
  const c = iso(alarm).replace(/-/g, '')
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//7months//KO', 'BEGIN:VEVENT', `UID:${c}-${w}@7months`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${c}T100000`, `DTEND:${c}T103000`, `SUMMARY:${title(w)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', 'DESCRIPTION:알뜰폰 할인이 곧 끝납니다', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
}
export const title = w => `${w == 'p' ? '부모님 폰' : '내 폰'} 알뜰폰 옮기기 (곧 할인 종료)`
export const google = (alarm, w) => {
  const c = iso(alarm).replace(/-/g, '')
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title(w), dates: `${c}T100000/${c}T103000`, ctz: 'Asia/Seoul' })
}
// 막대 아래 달 이름: 분기 첫 달과 첫 막대. 바로 다음이 분기 첫 달이면 겹치므로 첫 막대는 비운다
export const tick = (months, i) => { const q = k => months[k]?.date.getMonth() % 3 == 0; return q(i) || (i == 0 && !q(1)) ? months[i].date.getMonth() + 1 + '월' : '' }
