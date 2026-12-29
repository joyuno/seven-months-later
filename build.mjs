// data/(API 응답에서 뽑은 주별 자료) → 정적 페이지. 실행: node build.mjs  (의존성 없음)
import { readFileSync as read, readdirSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs'
import { compute, crossover, total, scale, tick, won, full, iso, season, google, link, day } from './src/message.js'
import { icon, swap } from './src/icons.js'

const SITE = (process.env.SITE_URL || 'http://localhost:4173').replace(/\/$/, ''), OUT = 'dist'
const weeks = readdirSync('data').sort().map(f => JSON.parse(read('data/' + f))), last = weeks.at(-1), EDITION = last.week
const names = JSON.parse(read('names.json')), now = new Date(), today = iso(now)
const gen = q => `https://www.genrank.com/ko-kr/q/${q}`, wk = w => { const [, m, d] = w.split('-'); return `${+m}월 ${+d}일` }
const ga = s => { const c = s.charCodeAt(s.length - 1) - 0xac00; return s + (c >= 0 && c < 11172 && c % 28 ? '이' : '가') } // 이/가
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const answers = weeks.flatMap(w => w.answers.map(a => ({ ...a, week: w.week, question: w.questions[a.q] })))

// 같은 요금(할인 요금, 개월, 이후 요금)은 한 요금제로 묶는다. 요금은 모두 API 응답에서 나온 값이고 names.json 은 이름표만 준다
const byKey = {}
for (const a of [...answers].reverse()) for (const o of a.offers) {
  const k = `${o.a}-${o.m}-${o.z}`, p = byKey[k] ??= { slug: 'p-' + k, name: esc(o.name), spec: esc(o.spec), ...names[k], a: o.a, m: o.m, z: o.z, by: [] }
  p.by.push({ week: a.week, q: a.q, ai: a.ai, text: o.text })
}
const size = s => { const g = s.match(/([\d.]+)GB/), d = s.match(/매일 (\d+)GB/); return g ? +g[1] + 30 * (d?.[1] ?? 0) : null } // 한 달 데이터(GB)
const steadyAll = Object.values(Object.fromEntries(answers.flatMap(a => a.steady.map(s => [s.name + s.p, { ...s, name: esc(s.name), week: a.week, q: a.q, ai: a.ai }])))).sort((x, y) => x.p - y.p)
const open = steadyAll.filter(s => !s.until || day(`${s.week.slice(0, 4)}-${s.until}`) >= day(today)) // 가입 기한이 지난 것은 권하지 않는다
// 견줄 상대: 데이터가 같거나 더 많은 평생 요금제 중 가장 싼 것. 데이터 양을 모르면 100GB로 본다
const rival = p => { const g = size(p.spec) ?? 100; return steadyAll.find(s => size(s.spec) >= g) ?? steadyAll.at(-1) }
const plans = Object.values(byKey).sort((x, y) => x.a - y.a)
for (const p of plans) { p.rival = rival(p); p.over = p.rival ? crossover(p.a, p.m, p.z, p.rival.p) : null }

const cur = plans.filter(p => p.by.some(b => b.week == EDITION)), best = cur[0], lead = cur.find(p => p.a >= 1000) ?? plans.find(p => p.a >= 1000)
const mid = l => [...l].sort((x, y) => x - y)[l.length >> 1], rise = mid(plans.map(p => p.z - p.a)), over = plans.filter(p => p.over)
const said = answers.filter(a => !a.empty), remind = said.filter(a => a.remind)
if (!plans.length || !steadyAll.length || !lead) throw new Error('뽑은 요금제가 없습니다. extract.mjs 를 확인하세요')
const src = (b, label) => `<a class="src" href="${gen(b.q)}" aria-label="GenRank에서 ${label} 답변 원문 보기">${icon('externalLink')}</a>`

function thread(p, w = 'me') {
  const v = { d: day(today), m: p.m, a: p.a, z: p.z, w, s: p.rival?.p }, r = compute(v, now), b = p.by[0]
  return `<section class="thread" data-slug="${p.slug}" data-name="${p.name}" data-m="${p.m}" data-a="${p.a}" data-z="${p.z}" data-s="${p.rival?.p ?? ''}"${best ? ` data-best="${esc(JSON.stringify({ name: best.name, a: best.a, m: best.m }))}"` : ''}>
<div class="now">
<p class="stamp">오늘 <span id="today">${full(now)}</span></p>
<form class="b me" id="form" autocomplete="off">
<span class="pick"><select id="w" aria-label="누구 폰"><option value="me">내 폰</option><option value="p"${w == 'p' ? ' selected' : ''}>부모님 폰</option></select>${icon('chevronDown')}</span>을
<input id="d" type="date" value="${today}" aria-label="개통한 날"> 에 개통했어.
<input id="m" type="number" inputmode="numeric" min="1" max="24" value="${p.m}" aria-label="할인 개월 수">개월 동안은
<input id="a" class="won" inputmode="numeric" maxlength="7" value="${won(p.a)}" aria-label="할인 요금">원, 끝나면
<input id="z" class="won" inputmode="numeric" maxlength="7" value="${won(p.z)}" placeholder="얼마" aria-label="할인 종료 후 요금">원이래.
</form>
<p class="sent" id="sent" data-on="1">${swap('clock', 'checkDouble')}<span>읽음</span></p>
</div>
<div class="later" id="later" data-season="${season(r.end)}">
<div class="trip" id="trip" style="--n:${r.months.length};--at:${p.m}">
<p class="read" aria-live="polite"><span class="date" id="date">${full(r.end)}</span><span class="cost" id="cost">${won(p.z)}원</span></p>
<div class="chart"><div class="bars" id="bars" aria-hidden="true">${bars(r)}</div>
<span class="pin" aria-hidden="true"><i>${icon('clock')}</i></span>
<input id="scrub" type="range" min="0" max="${r.months.length - 1}" value="${p.m}" aria-label="달별 요금 보기" aria-valuetext="${full(r.end)}"></div>
</div>
<p class="from" id="from">${r.from}</p>
<div id="reply" aria-live="polite">${r.text.map(bubble).join('')}</div>
<div class="act" id="act"><button class="go" id="cal" type="button" data-on="0">${swap('calendar', 'check')}<span>캘린더에 알람 넣기</span></button>
<div class="two"><a id="gcal" href="${google(r.alarm, w, link(SITE, v)).replace(/&/g, '&amp;')}" target="_blank" rel="noopener">${icon('calendar')}<span>구글 캘린더</span></a>
<button id="share" type="button" data-on="0">${swap('upload', 'check')}<span>가족에게 보내기</span></button></div></div>
<a class="go pick-week" id="pick" href="#week" hidden>${icon('chevronDown')}<span>이번 주 추천에서 고르기</span></a>
<details class="said" id="said" data-src="/quotes/${p.slug}.json"><summary>${icon('chevronDown')}<span id="who">${ga(b.ai)} 실제로 한 말</span></summary><div class="quote" id="quote" aria-live="polite"></div></details>
<p class="note" id="note">${wk(b.week)} 주에 ${ga(b.ai)} 추천한 ${p.name} 기준. <a href="${gen(b.q)}">GenRank에서 원문 보기</a></p>
</div></section>`
}
const bars = r => { const top = scale(r.months); return r.months.map((x, i) => `<b class="${x.price == null ? 'unknown' : i >= r.months.findIndex(y => y.price != r.months[0].price) && x.price > r.months[0].price ? 'up' : ''}" style="--h:${x.price == null ? 1 : Math.max(.02, x.price / top).toFixed(3)}"><span></span><em>${tick(r.months, i)}</em></b>`).join('') }
const bubble = ([a, big, c]) => `<p class="b they">${a}${big ? `<strong>${won(big)}원</strong>${c}` : ''}</p>`

const mini = p => `<span class="mini" aria-hidden="true"><i style="--h:${Math.max(.04, p.a / 50000)}"></i><i class="up" style="--h:${Math.min(1, p.z / 50000)}"></i></span>`
const row = p => `<li><a class="row" href="/plan/${p.slug}/" data-slug="${p.slug}">${mini(p)}<span class="n"><b>${p.name}</b><small>${p.by[0].ai}, ${p.m}개월 할인</small></span><span class="p"><span>${won(p.a)}원</span><b>${won(p.z)}원</b></span>${icon('chevronRight', 'next')}</a>${src(p.by[0], p.name)}</li>`
const strip = p => `<span class="strip" style="--m:${Math.min(p.m, (p.over ?? 25) - 1)};--o:${p.over ?? 25}" aria-hidden="true"></span>`

const lists = skip => {
  const now = cur.filter(p => p.slug != skip), old = plans.filter(p => p.slug != skip && !cur.includes(p))
  return `<div class="lists"><section class="fact"><h2>할인 요금제 ${plans.length}개 중 ${over.length}개는 2년이면 더 비쌉니다</h2><p>AI가 추천한 할인 요금제를 그대로 2년 쓰면, 같은 AI들이 추천한 ‘오르지 않는 요금제’보다 돈을 더 내게 됩니다. 할인이 끝나면 매달 <b>${won(rise)}원</b>(중앙값)이 오르는데, 끝나는 날을 적어 두라고 한 답변은 ${said.length}건 중 <b>${remind.length}건</b>이었습니다.</p>
<a class="more-link" href="/evidence/">요금제 ${plans.length}개와 답변 ${said.length}건 확인하기${icon('chevronRight')}</a></section>
<section id="steady"><h2>옮길 때 볼, 오르지 않는 요금제</h2><ul class="list">${open.slice(0, 5).map(s => `<li${s.until ? ` data-until="${s.week.slice(0, 4)}-${s.until}"` : ''}><div class="row flat"><span class="n"><b>${s.name}</b><small>${s.ai}, ${wk(s.week)} 주${s.until ? `, ${s.until.replace('-', '월 ')}일까지 가입` : ''}</small></span><span class="p"><b>${won(s.p)}원</b><small class="diff" data-p="${s.p}"></small></span></div>${src(s, s.name)}</li>`).join('')}</ul></section>
<section id="week"><h2>이번 주 AI가 추천한 할인 요금제</h2>${now.length ? `<ul class="list">${now.map(row).join('')}</ul>` : '<p class="empty">이번 주 답변에는 이후 요금까지 나온 할인 요금제가 없습니다. 아래에서 지난 추천을 보세요.</p>'}
${old.length ? `<details class="more"${now.length ? '' : ' open'}><summary>${icon('chevronDown')}<span>지난 추천 ${old.length}개 더 보기</span></summary><ul class="list">${old.map(row).join('')}</ul></details>` : ''}</section></div>`
}

const AIS = [...new Set(answers.map(a => a.ai))]
const mark = a => a.empty ? ['none', '답변 없음'] : a.remind ? ['remind', '끝나는 날을 적으라고 함'] : a.end ? ['end', '할인이 끝난다고만 함'] : ['', '할인 종료 이야기 없음']
const evidence = () => `<div class="ev"><section><h2>2년을 그대로 쓰면 언제부터 더 비싸질까</h2>
<p>막대 한 칸이 한 달입니다. 파랑은 할인 기간, 옅은 빨강은 요금이 오른 달, 진한 빨강은 오르지 않는 요금제를 쓴 것보다 낸 돈이 많아진 달입니다.</p>
<ul class="list cross">${[...plans].sort((x, y) => (x.over ?? 99) - (y.over ?? 99) || y.z - x.z).map(p => `<li><a class="row" href="/plan/${p.slug}/"><span class="n"><b>${p.name}</b><small>${won(p.a)}원, ${p.m}개월 뒤 ${won(p.z)}원</small>${strip(p)}<small>2년 ${won(total(p.a, p.m, p.z))}원. ${p.rival.name}(${won(p.rival.p)}원)는 ${won(p.rival.p * 24)}원</small></span><span class="p">${p.over ? `<b>${p.over == 1 ? '처음부터' : p.over + '개월째'}</b>` : '<span>2년 안에는<br>더 쌈</span>'}</span></a>${src(p.by[0], p.name)}</li>`).join('')}</ul>
<p class="note">데이터 양이 같거나 더 많은 ‘평생’ 요금제 중 가장 싼 것과 견줬습니다. 매일 주는 데이터는 30일치를 더했고, 데이터 양이 답변에 없으면 100GB로 봤습니다. 평생 요금제도 AI 답변에 나온 것만 썼습니다.</p></section>
<section><h2>끝나는 날을 적어 두라고 한 답변 ${remind.length}건</h2><div class="quote">${remind.map(a => `<blockquote><p>${esc(a.remind)}</p><cite>${a.ai}, ${wk(a.week)} 주. <a href="${gen(a.q)}">${a.question}</a></cite></blockquote>`).join('')}</div></section>
<section><h2>답변 ${said.length}건을 하나씩 본 표</h2><p class="key">${[['', '할인 종료 이야기 없음'], ['end', '할인이 끝난다고만 함'], ['remind', '끝나는 날을 적으라고 함'], ['none', '답변 없음']].map(([c, t]) => `<span><i class="dot ${c}"></i>${t} ${answers.filter(a => mark(a)[0] == c).length}건</span>`).join('')}</p>
${[...weeks].reverse().map(w => `<table><caption>${wk(w.week)} 주</caption><thead><tr><th scope="col">질문</th>${AIS.map(a => `<th scope="col">${a.replace('ChatGPT', 'Chat<wbr>GPT')}</th>`).join('')}</tr></thead><tbody>${Object.entries(w.questions).map(([q, t]) => `<tr><th scope="row"><a href="${gen(q)}">${t}</a></th>${AIS.map(n => { const a = w.answers.find(x => x.q == q && x.ai == n), [c, l] = a ? mark(a) : ['none', '답변 없음']; return `<td><i class="dot ${c}" role="img" aria-label="${l}" title="${l}"></i></td>` }).join('')}</tr>`).join('')}</tbody></table>`).join('')}</section></div>`

const page = ({ path, title, desc, h1, slug, body, home }) => {
  const url = SITE + path, og = `${SITE}/og/${existsSync(`og/${slug}.png`) ? slug : 'home'}.png`
  const html = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><style>@view-transition{navigation:auto}</style><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${og}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#D3E1EF"><link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;700&display=swap">
<link rel="stylesheet" href="/app.css">${slug == 'evidence' ? '' : '<script type="module" src="/app.js"></script>'}</head>
<body data-season="${season(now)}" class="${home ? 'home' : slug == 'evidence' ? 'proof' : 'plan'}"><main><header>${home ? '' : `<a class="back" href="/">${icon('chevronLeft')}<span>${slug == 'evidence' ? '처음으로' : '다른 요금제'}</span></a>`}<h1>${h1}</h1></header>
<div class="cols">${body}</div>
<footer><p>${slug == 'evidence' ? '' : '<a href="/evidence/">계산과 답변 근거</a><br>'}출처: <a href="https://www.genrank.com/ko-kr/c/services-telecom-mvno">GenRank.com 알뜰폰</a>, ${full(day(EDITION)).replace(/ .요일$/, '')} 에디션. 요금은 AI 답변에 적힌 값이라 실제와 다를 수 있습니다. 청구액은 개통일과 요금제 조건에 따라 달라지니 가입 화면에서 확인하세요.</p></footer>
</main></body></html>`
  mkdirSync(OUT + path, { recursive: true }); writeFileSync(`${OUT}${path}index.html`, html)
}

rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT + '/quotes', { recursive: true })
if (existsSync('og')) cpSync('og', OUT + '/og', { recursive: true })
for (const f of ['app.css', 'app.js', 'message.js', 'icons.js', 'icon.svg']) cpSync('src/' + f, `${OUT}/${f}`)

page({ path: '/', slug: 'home', home: true, title: '7개월 뒤에 온 문자 | 알뜰폰 할인이 끝나는 날', desc: `부모님 폰을 알뜰폰으로 바꿔 드린 날, 할인이 끝나는 날의 내가 문자를 보냅니다. AI가 추천한 할인 요금제 ${plans.length}개 중 ${over.length}개는 2년이면 오르지 않는 요금제보다 비쌉니다.`,
  h1: '알뜰폰 할인이 끝나는 날의 내가 문자를 보냅니다<small>부모님 폰을 알뜰폰으로 바꿔 드린 날 저녁, 개통일과 요금을 적으면 언제 얼마로 오르는지 답장이 옵니다.</small>', body: thread(lead, 'p') + lists() })
for (const p of plans) {
  const a = won(p.a), z = won(p.z)
  page({ path: `/plan/${p.slug}/`, slug: p.slug, title: `${p.name}, ${p.m}개월 뒤 ${z}원 | 7개월 뒤에 온 문자`,
    desc: `${p.name}${p.spec ? `(${p.spec})` : ''}: ${p.m}개월 동안 월 ${a}원, 할인이 끝나면 월 ${z}원입니다.${p.over ? ` ${p.over}개월째부터는 오르지 않는 요금제보다 더 냅니다.` : ''} 옮길 날을 캘린더에 넣어 두세요.`,
    h1: `${p.name}<small>${p.spec}</small>`, body: thread(p) + lists(p.slug) })
  writeFileSync(`${OUT}/quotes/${p.slug}.json`, JSON.stringify(p.by.map(b => ({ ai: b.ai, week: wk(b.week), text: b.text }))))
}
page({ path: '/evidence/', slug: 'evidence', title: `알뜰폰 할인 요금제 ${plans.length}개, 2년 쓰면 얼마일까 | 7개월 뒤에 온 문자`, desc: `AI가 추천한 할인 요금제 ${plans.length}개의 2년 요금을 오르지 않는 요금제와 견줬습니다. ${over.length}개는 2년 안에 더 비싸집니다. 답변 ${said.length}건을 본 표도 있습니다.`,
  h1: `AI가 추천한 할인 요금제 ${plans.length}개 중 ${over.length}개는 2년이면 더 비쌉니다<small>${wk(weeks[0].week)}부터 ${wk(EDITION)}까지 ${weeks.length}주 동안 GenRank에 모인 AI 답변 ${said.length}건으로 계산했습니다.</small>`, body: evidence() })
const urls = ['/', '/evidence/', ...plans.map(p => `/plan/${p.slug}/`)]
writeFileSync(OUT + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${EDITION}</lastmod></url>`).join('')}</urlset>`)
writeFileSync(OUT + '/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
writeFileSync(OUT + '/og.json', JSON.stringify([{ slug: 'home', m: lead.m, a: lead.a, z: lead.z, name: '' }, { slug: 'evidence', n: plans.length, over: over.length }, ...plans.map(({ slug, m, a, z, name }) => ({ slug, m, a, z, name }))]))
console.log(`페이지 ${urls.length}개, ${weeks.length}주, 답변 ${said.length}건, 할인 ${plans.length}개 중 ${over.length}개 역전, 인상 중앙값 ${won(rise)}원, 날짜 적기 ${remind.length}건`)
