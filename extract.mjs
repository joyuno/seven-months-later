// AI 답변 한 건에서 요금을 뽑는다. 문장 안에 근거가 다 있을 때만 받고, 애매하면 버린다.
const strip = s => s.replace(/\(\[[^\]]*\]\([^)]*\)\)|\[([^\]]*)\]\(http[^)]*\)|(?:\s*\[\d+(?:,\s*\d+)*\])+/g, (_, t) => t ?? '').replace(/\*\*|__|`/g, '').replace(/\s+([.,])/g, '$1').trim()
const PRICE = /(?<![\d,.])(\d{1,3}(?:,\d{3})+|\d{1,5})\s*원(?!\s*대)/g
const TOTAL = /(?:총|합계|합산|총액|1년|12개월간?|24개월간?|2년|평균|포인트|유심비?|배송비|절약|저렴|차이|할인받)[^원,.]{0,14}$/
const num = s => +s.replace(/,/g, '')

export function lines(text) { // 표의 줄은 "머리글 값" 꼴의 문장으로 바꾼다
  let head = null; const out = []
  for (const raw of (text || '').split('\n')) {
    if (/^\s*\|/.test(raw)) {
      const c = strip(raw).replace(/^\s*\||\|\s*$/g, '').split('|').map(x => x.trim())
      if (c.every(x => /^:?-+:?$/.test(x))) continue
      if (!head) { head = c; continue }
      out.push({ text: c.join(', '), table: true, head, cells: c })
    } else { head = null; const t = strip(raw).replace(/^[\s#>]*(?:[-*•]|\d+\.)?\s+/, ''); if (t) out.push({ text: t }) }
  }
  return out
}
const sentences = t => t.split(/(?<=[다요죠]\.)\s+|(?<=[!?])\s+/)

function tokens(s) {
  const t = []
  for (const m of s.matchAll(PRICE)) if (!TOTAL.test(s.slice(0, m.index))) t.push({ k: 'price', v: num(m[1]), i: m.index, e: m.index + m[0].length })
  for (const m of s.matchAll(/(\d{1,2})\s*개월(?!\s*(?:째|차))/g)) if (+m[1] <= 12) t.push({ k: 'month', v: +m[1], i: m.index, e: m.index + m[0].length })
  return t.sort((a, b) => a.i - b.i)
}
const AFTER = /이후|뒤|후|부터|→|종료|끝나|오르|오릅|올라/

// 다음 문장이 "다만 이후 월 33,000원"처럼 앞 문장의 요금제를 이어 말하면 붙여서 본다
const parts = t => sentences(t).reduce((o, s) => (/^(?:다만|단|하지만)?,?\s*(?:이후|할인이 끝나|할인 종료 후)/.test(s) && o.length ? o[o.length - 1] += ' ' + s : o.push(s), o), [])

// 할인 요금 a, 할인 개월 m, 이후 요금 z. 셋이 다 있어야 받는다
export function offers(text, brands = []) {
  const all = lines(text), found = [], add = (o, l) => found.push({ ...o, ...label(o, l, brands) })
  for (const l of all) for (const s of parts(l.text)) {
    const t = tokens(s), P = t.filter(x => x.k == 'price'), M = t.filter(x => x.k == 'month'); let carry = null
    for (let i = 0; i < P.length; i++) {
      const a = P[i], z = P[i + 1], from = i ? P[i - 1].e : 0, to = P[i + 2]?.i ?? s.length
      if (z && z.v > a.v && a.v <= 60000 && z.v <= 99000) {
        const mid = s.slice(a.e, z.i), inner = M.filter(x => x.i > a.e && x.i < z.i), near = inner.length ? inner : M.filter(x => x.i >= from && x.i < a.i).slice(-1)
        const same = near.length && near.every(x => x.v == near[0].v)
        const m = same && AFTER.test(mid) ? near[0].v : !near.length && carry && /^\s*요금제는\s*월?\s*$/.test(mid) ? carry : null
        if (m) { add({ a: a.v, m, z: z.v, s, from, end: Math.min(a.i, near[0]?.i ?? a.i), to }, l); carry = m; i++; continue }
      }
    }
    // 표에는 할인 요금, 설명에는 "○○는 5개월 후 월 33,000원으로 올라갑니다"
    if (P.length == 1 && M.length == 1 && M[0].e <= P[0].i && AFTER.test(s.slice(M[0].e, P[0].i)) && /오르|오릅|올라/.test(s.slice(P[0].e))) for (const r of all) {
      const cell = r.cells?.find(c => c.length > 4 && !/원$/.test(c) && s.includes(c)), p = r.cells && tokens(r.text).filter(x => x.k == 'price')
      if (cell && p.length == 1 && p[0].v < P[0].v) { const brand = brands.find(b => r.text.includes(b)); found.push({ a: p[0].v, m: M[0].v, z: P[0].v, name: cell, spec: [brand, spec(r.text)].filter(Boolean).join(', '), text: [r.text, s] }) }
    }
  }
  return found.map(o => ({ a: o.a, m: o.m, z: o.z, name: o.name, spec: o.spec, text: Array.isArray(o.text) ? o.text : [o.s] }))
}

// 할인이 끝나지 않는 "평생" 요금 p. 회사 이름과 데이터 양이 같은 구절에 있어야 받는다
export function steady(text, brands = []) {
  const found = []
  for (const l of lines(text)) for (const s of sentences(l.text)) {
    const P = tokens(s).filter(x => x.k == 'price')
    for (const m of s.matchAll(/평생/g)) {
      const p = P.map(x => ({ ...x, gap: x.i > m.index ? x.i - m.index : m.index - x.e })).sort((x, y) => x.gap - y.gap)[0]
      if (!p || p.gap > 45 || p.v < 5000) continue
      const from = P.filter(x => x.e <= p.i).at(-1)?.e ?? 0, to = P.find(x => x.i > p.i)?.i ?? s.length, o = label({ s, from, end: Math.max(p.i, Math.min(m.index, to)), to, a: p.v }, l, brands), until = l.text.match(/(\d+)월 (\d+)일까지/)
      if (o.brand && /GB/.test(o.spec) && !found.some(f => f.p == p.v)) found.push({ p: p.v, name: `${o.brand} ${o.spec.split(',')[0]}`, spec: o.spec, ...(until && { until: `${until[1]}-${until[2]}` }), text: [s] })
    }
  }
  return found
}

function spec(s) {
  const gb = s.match(/\d+(?:\.\d+)?\s*GB(?:\s*\+?\s*(?:매일|일)\s*\d+\s*GB|\s*\+\s*\d+\s*GB\s*\/\s*일)?/), sp = s.match(/(\d)\s*Mbps/)
  return [gb && gb[0].replace(/\s*GB/g, 'GB').replace(/\s*\+?\s*(?:매일|일)\s*(\d+)GB/, ' + 매일 $1GB').replace(/\s*\+\s*(\d+)GB\s*\/\s*일/, ' + 매일 $1GB'), sp && `이후 ${sp[1]}Mbps`].filter(Boolean).join(', ')
}
function label({ s, from, end, to, a }, l, brands) {
  let n = s.slice(from, end).split(/[:：]\s+/).pop(); const hit = brands.map(b => [n.lastIndexOf(b), b]).filter(x => x[0] >= 0).sort((x, y) => x[0] - y[0] || y[1].length - x[1].length)[0]
  if (hit) n = n.slice(hit[0])
  n = n.split(/\s+[—–]\s+|,\s|\s\(|\s*\+?\s*소진/)[0].replace(/['"‘’“”\[\]]/g, '').replace(/^[^가-힣A-Za-z0-9]+/, '').replace(/\s*(?:월|약|단)\s*$/, '').trim()
  for (let k = 0; k < 3; k++) n = n.replace(/(?:에서|에는|의|은|는|이|가|을|를|도)$/, '').replace(/\s*(?:\d+개월 할인|평생 ?할인|평생)?\s*(?:상품|요금제)?$/, '').trim()
  const before = l.text.slice(0, l.text.indexOf(s) + from + 1), brand = hit?.[1] ?? brands.map(b => [before.lastIndexOf(b), b]).filter(x => x[0] >= 0).sort((x, y) => y[0] - x[0])[0]?.[1]
  const sp = spec(s.slice(hit ? s.indexOf(hit[1], from) : from, to)) || spec(n)
  if (n.length < 3 || n.length > 34 || /소개|기준|자료|예를|경우|원$|^\d+GB$/.test(n) || !/[가-힣A-Za-z]{2}/.test(n)) n = brand ? `${brand} 월 ${a.toLocaleString('ko-KR')}원` : `월 ${a.toLocaleString('ko-KR')}원 요금제`
  return { name: n, spec: sp, brand: hit?.[1] }
}

export const AI = { 'openai/gpt-6-luna': 'ChatGPT', 'anthropic/claude-haiku-5.5': 'Claude', 'google/gemini-3.5-flash-lite': 'Gemini', 'serpapi/google-ai-overview': '구글 AI 개요', 'serpapi/naver-ai-mode': '네이버 AI탭', 'serpapi/naver-ai-overview': '네이버 AI 브리핑' }
const END = /할인 (종료|기간)|프로모션 (종료|기간)|할인이 끝|프로모션이 끝|\d개월 (뒤|후|이후)/, REMIND = /캘린더|알람|달력|알림을? (설정|맞)/
export function read(results) { // API 응답 5개(한 주) → 화면이 쓰는 한 주치 자료
  const brands = [...new Set(results.flatMap(j => j.responses.flatMap(r => r.entities.map(e => e.name.replace(/\s*\(.*\)$/, '')))).flatMap(b => [b, b.replace(/^(?:LG|SK|KT)\s?/, '')]))].filter(b => b.length > 1 && !/모요|허브|네이버|유튜브/.test(b))
  return results.flatMap(j => j.responses.map(r => {
    const t = r.response_text || '', remind = lines(t).flatMap(l => sentences(l.text)).find(s => REMIND.test(s) && /할인|종료/.test(s))
    return { q: j.question.slug, ai: AI[r.model_id] ?? r.model_id, empty: !t.trim(), end: END.test(t.replace(/\*\*/g, '')), ...(remind && { remind }), offers: offers(t, brands), steady: steady(t, brands) }
  }))
}

// node extract.mjs 2026-12-27 : raw/ 의 그 주 응답을 읽어 data/2026-12-27.json 을 만든다
if (process.argv[1]?.endsWith('extract.mjs')) {
  const { readFileSync, readdirSync, writeFileSync, mkdirSync } = await import('node:fs'), files = readdirSync('raw').sort(); mkdirSync('data', { recursive: true })
  for (const week of process.argv.slice(2)) {
    const res = files.filter(f => f.startsWith(`r_${week}_`)).map(f => JSON.parse(readFileSync('raw/' + f))); if (res.length != 5) throw new Error(`${week}: 응답 ${res.length}개 (5개여야 함)`)
    const answers = read(res); if (answers.filter(a => !a.empty).length < 15) throw new Error(`${week}: 본문이 있는 답변이 너무 적습니다`)
    writeFileSync(`data/${week}.json`, JSON.stringify({ week, questions: Object.fromEntries(res.map(j => [j.question.slug, j.question.text])), answers }, null, 1) + '\n')
    console.log(week, '답변', answers.length, '할인 요금제', answers.flatMap(a => a.offers).length, '평생 요금제', answers.flatMap(a => a.steady).length)
  }
}
