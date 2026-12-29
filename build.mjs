// 원문 대조 → 정적 페이지 생성. 실행: node build.mjs  (의존성 없음)
import { readFileSync as read, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs'
import { compute, scale, won, full, iso, season, google, day } from './src/message.js'
import { icon, swap } from './src/icons.js'

const SITE = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/$/, ''), OUT = 'dist', EDITION = '12-27'
const AI = { G: ['ChatGPT', 'openai/gpt-6-luna', '가'], C: ['Claude', 'anthropic/claude-haiku-5.5', '가'], N: ['네이버 AI탭', 'serpapi/naver-ai-mode', '이'] }
const Q = { d: 'telecom-mvno-transactional-general', g: 'telecom-best-general-4', e: 'telecom-mvno-best-general-2' }
const plans = JSON.parse(read('plans.json')), steady = JSON.parse(read('steady.json'))
const gen = q => `https://www.genrank.com/ko-kr/q/${Q[q]}`, wk = w => w.replace(/^0?(\d+)-0?(\d+)$/, '$1월 $2일')
const need = (ok, what) => { if (!ok) throw new Error('원문과 다름: ' + what) }

const raw = {}
const answer = ([w, q, ai]) => {
  const j = raw[w + q] ??= JSON.parse(read(`raw/r_2026-${w}_${Q[q]}.json`))
  return j.responses.find(r => r.model_id == AI[ai][1]).response_text.replace(/\*\*/g, '')
}
const clean = l => l.replace(/\(\[[^\]]*\]\([^)]*\)\)|\[[^\]]*\]\([^)]*\)|\[[\d, ]+\]/g, '').replace(/^\s*(?:[-*]|\d+\.)\s+/, '').replace(/^\||\|\s*$/g, '').replace(/\s*\|\s*/g, ', ').replace(/\s+([.,])/g, '$1').trim()

// 화면에 나가는 요금은 전부 여기서 원문과 맞춰 본다. 하나라도 없으면 빌드가 멈춘다.
for (const p of plans) {
  p.quotes = p.by.map(b => {
    const lines = answer(b).split('\n'), at = n => { const r = new RegExp(`(?<![\\d,])${won(n)}\\s*원`); return l => r.test(l) } // 990원이 32,990원에 걸리지 않게
    const A = at(p.a), Z = p.z ? at(p.z) : () => false; need(lines.some(A) && lines.some(l => l.includes(p.m + '개월')), p.slug + b)
    const best = l => (Z(l) ? 4 : 0) + (l.includes(p.m + '개월') ? 2 : 0) + (/^\s*\|/.test(l) ? 0 : 1)
    const one = lines.filter(A).sort((x, y) => best(y) - best(x))[0], pick = [one]
    if (!Z(one)) { const l = lines.find(Z); if (l) pick.push(l) }
    if (p.key) { const l = lines.find(l => l.includes(p.key)); need(l, p.slug + ' ' + p.key); if (l != one) pick.push(l) }
    return { ai: AI[b[2]][0], week: wk(b[0]), url: gen(b[1]), z: lines.some(Z), text: pick.map(clean) }
  })
  need(!p.z || p.quotes.some(q => q.z), p.slug + ' 이후 요금')
}
for (const s of steady) { const t = answer(s.by).split('\n'); need(t.some(l => l.includes(won(s.p) + '원') || l.includes(won(s.p) + ' 원')) && t.some(l => l.includes(s.find)), s.name) }

const priced = plans.filter(p => p.z), rise = priced.map(p => p.z - p.a).sort((a, b) => a - b), median = rise[rise.length >> 1]
need(priced.length == 19 && median == 25300, `요약 수치 ${priced.length} ${median}`)

const now = new Date(), today = iso(now)
const src = (b, label) => `<a class="src" href="${gen(b[1])}" aria-label="GenRank에서 ${label} 답변 원문 보기">${icon('externalLink')}</a>`

function thread(p) {
  const v = { d: day(today), m: p.m, a: p.a, z: p.z, w: 'me' }, r = compute(v, now), b = p.by[0]
  return `<section class="thread" data-slug="${p.slug}" data-name="${p.name}" data-m="${p.m}" data-a="${p.a}" data-z="${p.z ?? ''}">
<div class="now">
<p class="stamp">오늘 <span id="today">${full(now)}</span></p>
<form class="b me" id="form" autocomplete="off">
<span class="pick"><select id="w" aria-label="누구 폰"><option value="me">내 폰</option><option value="p">부모님 폰</option></select>${icon('chevronDown')}</span>을
<input id="d" type="date" value="${today}" aria-label="개통한 날"> 에 개통했어.
<input id="m" type="number" inputmode="numeric" min="1" max="24" value="${p.m}" aria-label="할인 개월 수">개월 동안은
<input id="a" class="won" inputmode="numeric" maxlength="7" value="${won(p.a)}" aria-label="할인 요금">원, 끝나면
<input id="z" class="won" inputmode="numeric" maxlength="7" value="${p.z ? won(p.z) : ''}" placeholder="얼마" aria-label="할인 종료 후 요금">원이래.
</form>
<p class="sent" id="sent" data-on="1">${swap('clock', 'checkDouble')}<span>읽음</span></p>
</div>
<div class="later" id="later" data-season="${season(r.end)}">
<div class="trip" id="trip" style="--n:${r.months.length};--at:${p.m}">
<p class="read" aria-live="polite"><span class="date" id="date">${full(r.end)}</span><span class="cost" id="cost">${p.z ? won(p.z) + '원' : '요금 모름'}</span></p>
<div class="chart"><div class="bars" id="bars" aria-hidden="true">${bars(r)}</div>
<span class="pin" aria-hidden="true"><i>${icon('clock')}</i></span>
<input id="scrub" type="range" min="0" max="${r.months.length - 1}" value="${p.m}" aria-label="달별 요금 보기" aria-valuetext="${full(r.end)}"></div>
</div>
<p class="from" id="from">${r.from}</p>
<div id="reply" aria-live="polite">${r.text.map(bubble).join('')}</div>
<div class="act" id="act"><button class="go" id="cal" type="button" data-on="0">${swap('calendar', 'check')}<span>캘린더에 알람 넣기</span></button>
<div class="two"><a id="gcal" href="${google(r.alarm, 'me').replace(/&/g, '&amp;')}" target="_blank" rel="noopener">${icon('calendar')}<span>구글 캘린더</span></a>
<button id="share" type="button" data-on="0">${swap('upload', 'check')}<span>가족에게 보내기</span></button></div></div>
<details class="said" id="said" data-src="/quotes/${p.slug}.json"><summary>${icon('chevronDown')}<span id="who">${AI[b[2]][0]}${AI[b[2]][2]} 실제로 한 말</span></summary><div class="quote" id="quote" aria-live="polite"></div></details>
<p class="note" id="note">${wk(b[0])} 주에 ${AI[b[2]][0]}${AI[b[2]][2]} 추천한 ${p.name} 기준. <a href="${gen(b[1])}">GenRank에서 원문 보기</a></p>
</div></section>`
}
const bars = r => { const top = scale(r.months); return r.months.map((x, i) => `<b class="${x.price == null ? 'unknown' : i >= r.months.findIndex(y => y.price != r.months[0].price) && x.price > r.months[0].price ? 'up' : ''}" style="--h:${x.price == null ? 1 : Math.max(.02, x.price / top).toFixed(3)}"><span></span><em>${i == 0 || x.date.getMonth() % 3 == 0 ? x.date.getMonth() + 1 + '월' : ''}</em></b>`).join('') }
const bubble = ([a, big, c]) => `<p class="b they">${a}${big ? `<strong>${won(big)}원</strong>${c}` : ''}</p>`

const mini = p => `<span class="mini" aria-hidden="true"><i style="--h:${Math.max(.04, p.a / 50000)}"></i><i class="${p.z ? 'up' : 'unknown'}" style="--h:${p.z ? p.z / 50000 : 1}"></i></span>`
const row = p => `<li><a class="row" href="/plan/${p.slug}/" data-slug="${p.slug}">${mini(p)}<span class="n"><b>${p.name.replace(/ \(?월 [\d,]+원\)?$/, '')}</b><small>${AI[p.by[0][2]][0]} · ${p.m}개월 할인</small></span><span class="p"><span>${won(p.a)}원</span>${p.z ? `<b>${won(p.z)}원</b>` : '<small>이후 요금 없음</small>'}</span>${icon('chevronRight', 'next')}</a>${src(p.by[0], p.name)}</li>`.replace(' · ', ', ')

const lists = (skip) => {
  const cur = plans.filter(p => p.slug != skip && p.by.some(b => b[0] == EDITION)), old = plans.filter(p => p.slug != skip && !cur.includes(p))
  return `<div class="lists"><section id="steady"><h2>옮길 때 볼, 오르지 않는 요금제</h2><ul class="list">${steady.map(s => `<li><div class="row flat"><span class="n"><b>${s.name}</b><small>${AI[s.by[2]][0]}, ${wk(s.by[0])} 주${s.note ? ', ' + s.note : ''}</small></span><span class="p"><b>${won(s.p)}원</b><small class="diff" data-p="${s.p}"></small></span></div>${src(s.by, s.name)}</li>`).join('')}</ul></section>
<section><h2>이번 주 AI가 추천한 할인 요금제</h2><ul class="list">${cur.map(row).join('')}</ul>
<details class="more"><summary>${icon('chevronDown')}<span>지난 3주 추천 ${old.length}개 더 보기</span></summary><ul class="list">${old.map(row).join('')}</ul></details></section>
<section class="fact"><h2>AI가 말해 주지 않는 하루</h2><p>4주 동안 AI가 이후 요금까지 알려 준 할인 요금제 ${priced.length}개는 할인이 끝나면 매달 <b>${won(median)}원</b>(중앙값) 오릅니다. 그런데 끝나는 날을 적어 두라고 한 답변은 119건 중 <b>4건</b>이었습니다.</p></section></div>`
}

const page = ({ path, title, desc, h1, slug, body, home }) => {
  const url = SITE + path, og = `${SITE}/og/${slug}.png`
  const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><style>@view-transition{navigation:auto}</style><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${og}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#D3E1EF"><link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;700&display=swap">
<link rel="stylesheet" href="/app.css"><script type="module" src="/app.js"></script></head>
<body data-season="${season(now)}" class="${home ? 'home' : 'plan'}"><main><header>${home ? '' : `<a class="back" href="/">${icon('chevronLeft')}<span>다른 요금제</span></a>`}<h1>${h1}</h1></header>
<div class="cols">${body}</div>
<footer><p>출처: <a href="https://www.genrank.com/ko-kr/c/services-telecom-mvno">GenRank.com 알뜰폰</a>, 2026년 12월 27일 에디션. 요금은 AI 답변에 적힌 값이라 실제와 다를 수 있습니다. 청구액은 개통일과 요금제 조건에 따라 달라지니 가입 화면에서 확인하세요.</p></footer>
</main></body></html>`
  mkdirSync(OUT + path, { recursive: true }); writeFileSync(`${OUT}${path}index.html`, html)
}

const keepOg = existsSync(OUT + '/og'); if (keepOg) cpSync(OUT + '/og', '.og', { recursive: true })
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT + '/quotes', { recursive: true })
if (keepOg) { cpSync('.og', OUT + '/og', { recursive: true }); rmSync('.og', { recursive: true }) }
for (const f of ['app.css', 'app.js', 'message.js', 'icons.js', 'icon.svg']) cpSync('src/' + f, `${OUT}/${f}`)

page({ path: '/', slug: 'home', home: true, title: '7개월 뒤에 온 문자 | 알뜰폰 할인이 끝나는 날', desc: '알뜰폰 할인이 끝나는 날의 내가 문자를 보냅니다. 오르는 요금을 미리 보고 옮길 날을 캘린더에 넣으세요.', h1: '알뜰폰 할인이 끝나는 날의 내가 문자를 보냅니다', body: thread(plans[0]) + lists() })
for (const p of plans) {
  const a = won(p.a), z = p.z && won(p.z)
  page({ path: `/plan/${p.slug}/`, slug: p.slug, title: z ? `${p.name}, ${p.m}개월 뒤 ${z}원 | 7개월 뒤에 온 문자` : `${p.name}, ${p.m}개월 뒤 요금은? | 7개월 뒤에 온 문자`,
    desc: `${p.name}(${p.spec})은 ${p.m}개월 동안 월 ${a}원${z ? `, 할인이 끝나면 월 ${z}원입니다` : '입니다. AI 답변에는 할인이 끝난 뒤의 요금이 없었습니다'}. 옮길 날을 캘린더에 넣어 두세요.`,
    h1: `${p.name}<small>${p.spec}</small>`, body: thread(p) + lists(p.slug) })
  writeFileSync(`${OUT}/quotes/${p.slug}.json`, JSON.stringify(p.quotes))
}
const urls = ['/', ...plans.map(p => `/plan/${p.slug}/`)]
writeFileSync(OUT + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('')}</urlset>`)
writeFileSync(OUT + '/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
writeFileSync(OUT + '/og.json', JSON.stringify([{ slug: 'home', m: 7, a: plans[0].a, z: plans[0].z, name: '' }, ...plans.map(({ slug, m, a, z, name }) => ({ slug, m, a, z, name }))]))
console.log(`페이지 ${urls.length}개, 요금 원문 대조 통과`)
