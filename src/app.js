import { compute, scale, tick, won, day, iso, full, season, ics, google, link as url } from './message.js'
const $ = id => document.getElementById(id), root = document.querySelector('.thread'), calm = matchMedia('(prefers-reduced-motion:reduce)')
const num = id => { const s = $(id).value.replace(/\D/g, ''); return s === '' ? null : +s }
const wait = ms => new Promise(r => setTimeout(r, ms))
let result, turn = 0
const best = root.dataset.best && JSON.parse(root.dataset.best)

const values = () => ({ d: day($('d').value), m: Math.min(24, Math.max(1, Math.round(+$('m').value) || 1)), a: num('a') ?? 0, z: num('z'), w: $('w').value, s: +root.dataset.s || null })
const bubble = ([a, big, c]) => { const p = document.createElement('p'); p.className = 'b they'; p.append(a); if (big) { const s = document.createElement('strong'); s.textContent = won(big) + '원'; p.append(s, c) } return p }

// 막대는 다시 그리지 않고 높이만 옮긴다. 달 수가 바뀔 때만 새로 만든다.
function chart(r) {
  const box = $('bars'), top = scale(r.months), n = r.months.length
  while (box.children.length > n) box.lastChild.remove()
  while (box.children.length < n) box.append(box.firstChild.cloneNode(true))
  r.months.forEach((x, i) => {
    const b = box.children[i]
    b.className = x.price == null ? 'unknown' : x.price > r.months[0].price ? 'up' : ''
    b.style.setProperty('--h', x.price == null ? 1 : Math.max(.02, x.price / top))
    b.lastChild.textContent = tick(r.months, i)
  })
  $('trip').style.setProperty('--n', n); $('scrub').max = n - 1
}
function point(i) {
  const x = result.months[i], cost = x.price == null ? '요금 모름' : won(x.price) + '원'
  $('trip').style.setProperty('--at', i); $('scrub').value = i; $('scrub').setAttribute('aria-valuetext', `${full(x.date)}, ${cost}`)
  $('date').textContent = full(x.date); $('cost').textContent = cost
  ;[...$('bars').children].forEach((b, k) => b.classList.toggle('at', k == i))
}
function steady(z) { document.querySelectorAll('.diff').forEach(e => { const d = z == null ? 0 : z - e.dataset.p; e.textContent = d > 0 ? `매달 ${won(d)}원 덜 냄` : '' }) }

function paint(v) {
  result = compute(v, new Date(), best); chart(result); point(v.m); steady(v.z)
  $('later').dataset.season = season(result.end); document.body.dataset.season = season(v.d)
  $('from').textContent = result.from
  $('act').hidden = !result.alarm; $('pick').hidden = result.state != 'due' && result.state != 'past'; $('cal').dataset.on = 0; $('cal').lastElementChild.textContent = '캘린더에 알람 넣기'
  if (result.alarm) $('gcal').href = google(result.alarm, v.w, url(location.origin, v))
}
const say = () => $('reply').replaceChildren(...result.text.map(bubble))

// 값을 고치면: 막대가 먼저 움직이고, 답장은 쓰는 중(최종 말풍선 크기의 스켈레톤)을 거쳐 도착한다
async function change() {
  const me = ++turn; await wait(350); if (me != turn || !$('d').value) return
  const v = values(); paint(v); link(v)
  const r = root.dataset, own = v.m == r.m && v.a == r.a && String(v.z ?? '') == r.z
  $('said').hidden = $('note').hidden = !own
  if (!calm.matches) {
    const h = $('reply').firstElementChild?.offsetHeight || 90, s = document.createElement('div'); s.className = 'b they typing'; s.style.setProperty('--th', h + 'px'); s.innerHTML = '<span class="sk"></span><span class="sk"></span><span class="sk"></span>'
    $('reply').style.minHeight = $('reply').offsetHeight + 'px'; $('reply').replaceChildren(s); $('reply').classList.remove('arrive'); $('sent').dataset.on = 0; $('sent').lastElementChild.textContent = '보내는 중'
    await wait(480); if (me != turn) return
    $('reply').classList.add('arrive')
  }
  say(); $('reply').style.minHeight = ''; $('sent').dataset.on = 1; $('sent').lastElementChild.textContent = '읽음'
}
function link(v) { history.replaceState(null, '', location.pathname + new URL(url(location.origin, v)).search) }

function flash(b, text, back) { b.dataset.on = 1; const t = b.lastElementChild; t.textContent = text; clearTimeout(b.t); b.t = setTimeout(() => { b.dataset.on = 0; t.textContent = back }, 4000) }

// 주소로 받은 값(가족이 보낸 링크) → 없으면 오늘 개통한 것으로
const q = new URLSearchParams(location.search), given = /^\d{4}-\d\d-\d\d$/.test(q.get('d')) && !isNaN(day(q.get('d')))
$('today').textContent = full(new Date()); $('d').value = given ? q.get('d') : iso(new Date())
if (given) {
  for (const k of ['a', 'z']) { const n = (q.get(k) || '').replace(/\D/g, '').slice(0, 6); $(k).value = n && won(+n) }
  $('m').value = Math.min(24, Math.max(1, parseInt(q.get('m')) || 7)); $('w').value = q.get('w') == 'p' ? 'p' : 'me'
}
{ const v = values(), r = root.dataset; paint(v); say(); if (given && (v.m != r.m || v.a != r.a || String(v.z ?? '') != r.z)) $('said').hidden = $('note').hidden = true }
document.querySelectorAll('[data-until]').forEach(e => { if (day(e.dataset.until) < day(iso(new Date()))) e.remove() }) // 가입 기한이 지난 요금제
root.classList.add('load')

$('form').onsubmit = e => e.preventDefault()
$('form').oninput = e => {
  const t = e.target
  if (t.classList.contains('won')) { // 쉼표를 넣어도 커서는 치던 자리에 둔다
    const right = t.value.slice(t.selectionEnd).replace(/\D/g, '').length, n = t.value.replace(/\D/g, '').slice(0, 6)
    t.value = n && won(+n); let i = t.value.length, k = right; while (k && i) if (/\d/.test(t.value[--i])) k--
    if (t.value[i - 1] == ',') i--; t.setSelectionRange(i, i)
  }
  change()
}
const home = () => { $('scrub').value = values().m; point(values().m) }
$('scrub').oninput = e => point(+e.target.value)
$('scrub').onblur = home; $('scrub').onpointerup = e => { if (e.pointerType == 'touch') setTimeout(home, 1500) }; $('scrub').onpointerleave = e => { if (e.pointerType == 'mouse' && !e.buttons) home() }
$('scrub').onpointermove = e => { if (e.pointerType == 'mouse' && !e.buttons) { const b = e.target.getBoundingClientRect(), n = result.months.length; point(Math.min(n - 1, Math.max(0, Math.floor((e.clientX - b.left) / b.width * n)))) } }

$('cal').onclick = () => {
  const u = URL.createObjectURL(new Blob([ics(result.alarm, $('w').value, url(location.origin, values()))], { type: 'text/calendar' })), a = document.createElement('a')
  a.href = u; a.download = '알뜰폰-옮기는-날.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9000)
  flash($('cal'), '받은 파일을 열면 캘린더에 들어가요', '캘린더에 알람 넣기')
}
$('share').onclick = async () => {
  link(values())
  try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: document.title, text: `${$('w').value == 'p' ? '부모님 폰' : '내 폰'} 할인이 ${full(result.end)}에 끝나요.`, url: location.href }); else { await navigator.clipboard.writeText(location.href); flash($('share'), '복사했어요', '가족에게 보내기') } }
  catch (e) { if (e.name != 'AbortError') flash($('share'), '주소창에서 복사', '가족에게 보내기') }
}

// AI 답변 원문: 펼칠 때 실제로 받아 온다. 기다리는 동안 글줄 크기의 스켈레톤.
async function quote() {
  const box = $('quote'); if (box.dataset.ok) return
  box.innerHTML = '<div><span class="sk"></span><span class="sk"></span><span class="sk"></span></div>'
  const late = setTimeout(() => { const p = document.createElement('p'); p.textContent = '조금 오래 걸리고 있어요.'; box.append(p) }, 3000)
  try {
    const res = await fetch($('said').dataset.src, { signal: AbortSignal.timeout(10000) }); if (!res.ok) throw 0
    const list = await res.json(); if (!list.length) { const p = document.createElement('p'); p.textContent = '이 요금제는 저장된 답변이 없어요. 아래 GenRank 링크에서 확인하세요.'; box.replaceChildren(p); return }
    box.replaceChildren(...list.map(x => { const b = document.createElement('blockquote'); for (const t of x.text) { const p = document.createElement('p'); p.textContent = t; b.append(p) } const c = document.createElement('cite'); c.textContent = `${x.ai}, ${x.week} 주 답변`; b.append(c); return b })); box.dataset.ok = 1
  } catch { const p = document.createElement('p'), b = document.createElement('button'); p.textContent = '답변을 받지 못했어요. 인터넷 연결을 확인하세요.'; b.textContent = '다시 받기'; b.type = 'button'; b.onclick = quote; box.replaceChildren(p, b) }
  finally { clearTimeout(late) }
}
$('said').ontoggle = () => $('said').open && quote()

// 페이지 전환: 누른 줄이 다음 화면의 말풍선으로 이어진다
const name = (row, me) => { document.querySelector('.me').style.viewTransitionName = me; if (row) row.style.viewTransitionName = me == 'none' ? 'plan' : '' }
document.addEventListener('click', e => { const row = e.target.closest?.('a.row'); if (row && !e.metaKey && !e.ctrlKey) name(row, 'none') })
addEventListener('pageshow', e => { if (e.persisted) document.querySelectorAll('a.row').forEach(r => name(r, '')) })
addEventListener('pagereveal', e => {
  const s = e.viewTransition && window.navigation?.activation?.from?.url?.match(/\/plan\/([^/]+)\//)?.[1], row = s && document.querySelector(`a.row[data-slug="${s}"]`)
  if (row && document.body.classList.contains('home') && row.offsetParent) { name(row, 'none'); e.viewTransition.finished.finally(() => name(row, '')) }
})
