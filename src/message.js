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

// 오르지 않는 요금 s를 처음부터 쓴 것보다 낸 돈이 많아지는 첫 달. 2년 안에 없으면 null
export const crossover = (a, m, z, s) => { for (let n = 1, sum = 0; n <= 24; n++) { sum += n <= m ? a : z; if (sum > s * n) return n } return null }
export const total = (a, m, z, n = 24) => a * Math.min(m, n) + z * Math.max(0, n - m)

// v = {d: Date 개통일, m: 할인 개월, a: 할인 요금, z: 이후 요금|null, w: 'me'|'p', s: 견줄 평생 요금}
// best = 이번 주 AI가 추천한 할인 요금제 중 가장 싼 것 {name, a, m}
export function compute(v, now, best) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const end = add(v.d, v.m), whose = v.w == 'p' ? '부모님 폰 요금' : '요금'
  const months = Array.from({ length: Math.max(12, v.m + 3) }, (_, i) => ({ date: add(v.d, i), price: i < v.m ? v.a : v.z }))
  const left = Math.round((end - today) / 864e5) // 2주 안으로 들어오면 알람 대신 옮길 요금제를 보여 준다
  const state = left <= 0 && v.z != null && v.z > v.a ? 'past' : v.z != null && v.z <= v.a ? 'flat' : left <= 14 ? 'due' : v.z == null ? 'noprice' : 'ok'
  const alarm = left > 14 ? shift(end, -14) : null
  const move = v.w == 'p' ? '부모님께 말씀드리고 네가 옮겨 드려.' : '그날부터 옮길 요금제를 찾으면 돼.'
  const set = alarm && `${md(alarm)}에 알람 맞춰 둬. ${move}`
  const year = v.a * v.m + v.z * (12 - v.m)
  const n = v.s && v.z != null ? crossover(v.a, v.m, v.z, v.s) : null
  const over = n > v.m ? ` ${n}개월째부터는 안 오르는 ${won(v.s)}원짜리를 쓴 것보다 더 낸 셈이고.` : ''
  const cost = (v.m < 12 ? `그냥 두면 첫 1년에 ${won(year)}원이야.` : `그냥 두면 그때부터 매달 ${won(v.z - v.a)}원을 더 내.`) + over
  const pick = best && best.a < (v.z ?? Infinity) && `이번 주 AI가 추천한 것 중에는 ${best.name}이(가) ${best.m}개월 동안 ${won(best.a)}원으로 제일 싸.`.replace(/(.)이\(가\)/, (_, c) => c + ((c.charCodeAt(0) - 0xac00) % 28 > 0 ? '이' : '가'))
  const again = '아래에서 골라 옮기고, 그 요금제를 눌러 새 알람을 맞춰 둬.'
  const text = {
    ok: [[`나 ${v.m}개월 뒤의 너야. ${whose}이 오늘부터`, v.z, `이야. 어제까지는 ${won(v.a)}원이었는데.`], [cost], [set]],
    due: [v.z == null ? [`할인이 ${left > 0 ? left + '일 뒤에 끝나' : '이미 끝났어'}. 얼마로 오르는지 가입 화면에서 확인해.`] : [`할인이 ${left}일 뒤에 끝나. ${whose}이`, v.z, '이 돼.'], [pick], [again]],
    past: [[`${whose}이 이미`, v.z, `으로 올랐어. 할인은 ${md(end)}에 끝났어.`], [pick], [again]],
    flat: [[`나 ${v.m}개월 뒤의 너야. ${whose}이 할인 뒤에도 안 올랐어. 그대로 써도 돼.`]],
    noprice: [[`나 ${v.m}개월 뒤의 너야. 할인은 끝났는데, 얼마로 오르는지 네가 안 적어 놨어.`], ['가입 화면에서 ‘할인 종료 후 요금’을 찾아서 위에 적어 줘.'], [set]],
  }[state].filter(([t]) => t)
  return { state, end, left, alarm: state == 'flat' ? null : alarm, months, text, year, from: `${v.m}개월 뒤의 ${v.w == 'p' ? '나 (부모님 폰)' : '나'}` }
}

// 캘린더 파일은 한 줄이 75바이트를 넘으면 접어야 한다(RFC 5545)
const fold = s => { let out = '', n = 0; for (const c of s) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1 } out += c; n += b } return out }
// 알람에 넣는 주소. 그날 열면 같은 조건으로 '이번 주 추천'을 보여 준다
export const link = (origin, v) => `${origin}/?` + new URLSearchParams({ d: iso(v.d), m: v.m, a: v.a, z: v.z ?? '', w: v.w })
export function ics(alarm, w, url) {
  const c = iso(alarm).replace(/-/g, '')
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//7months//KO', 'BEGIN:VEVENT', `UID:${c}-${w}@7months`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${c}T100000`, `DTEND:${c}T103000`, `SUMMARY:${title(w)}`,
    `DESCRIPTION:2주 뒤 할인이 끝납니다. 이번 주 AI 추천 요금제 보기: ${url}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', 'DESCRIPTION:알뜰폰 할인이 곧 끝납니다', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n')
}
export const title = w => `${w == 'p' ? '부모님 폰' : '내 폰'} 알뜰폰 옮기기 (곧 할인 종료)`
export const google = (alarm, w, url) => {
  const c = iso(alarm).replace(/-/g, '')
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title(w), dates: `${c}T100000/${c}T103000`, ctz: 'Asia/Seoul', details: `2주 뒤 할인이 끝납니다. 이번 주 AI 추천 요금제 보기: ${url}` })
}
// 막대 아래 달 이름: 분기 첫 달과 첫 막대. 바로 다음이 분기 첫 달이면 겹치므로 첫 막대는 비운다
export const tick = (months, i) => { const q = k => months[k]?.date.getMonth() % 3 == 0; return q(i) || (i == 0 && !q(1)) ? months[i].date.getMonth() + 1 + '월' : '' }
