import assert from 'node:assert'
import { compute, crossover, add, iso, day, season, ics, google, link } from './src/message.js'
import { offers, steady, read } from './extract.mjs'
import { readdirSync, readFileSync } from 'node:fs'
const now = day('2026-12-29'), v = (o = {}) => ({ d: now, m: 7, a: 3000, z: 36300, w: 'me', ...o })
assert.equal(iso(add(day('2027-01-31'), 1)), '2027-02-28'); assert.equal(iso(add(day('2028-01-31'), 1)), '2028-02-29'); assert.equal(iso(add(day('2026-12-31'), 2)), '2027-02-28')
let r = compute(v(), now); assert.deepEqual([r.state, r.year, iso(r.end), iso(r.alarm), r.months.length], ['ok', 202500, '2027-07-29', '2027-07-15', 12])
assert.equal(r.months.reduce((s, x) => s + x.price, 0), r.year) // 막대 합 = 말풍선의 1년 합계
assert.deepEqual(['2026-12-01', '2027-03-01', '2027-08-31', '2027-11-30'].map(s => season(day(s))), ['winter', 'spring', 'summer', 'autumn'])
r = compute(v({ m: 12 }), now); assert(r.text[1][0].includes('매달 33,300원')); assert.equal(r.months.length, 15)
assert.equal(compute(v({ z: null }), now).state, 'noprice'); assert.equal(compute(v({ z: 0, a: 0 }), now).state, 'flat')
r = compute(v({ d: day('2026-01-01') }), now); assert.deepEqual([r.state, r.alarm], ['past', null])
// 할인 종료 2주 안: 알람 대신 이번 주 추천에서 고르게 한다
r = compute(v({ d: day('2026-06-05') }), now, { name: 'A 넥스트', a: 3000, m: 7 }); assert.deepEqual([r.state, r.left, r.alarm], ['due', 7, null]); assert(r.text[1][0].includes('A 넥스트가 7개월 동안 3,000원'))
assert.equal(compute(v({ d: day('2026-06-13') }), now).state, 'ok') // 15일 전이면 아직 알람
assert(!JSON.stringify(compute(v({ z: null, d: day('2026-01-01') }), now).text).includes('null'))
// 3,000원 7개월 뒤 36,300원 대 23,900원: 14개월까지 275,100 < 334,600, 19개월째 456,600 > 454,100
assert.equal(crossover(3000, 7, 36300, 23900), 19); assert.equal(crossover(100, 7, 8700, 20900), null); assert.equal(crossover(32900, 6, 44900, 26000), 1)
assert(compute(v({ s: 23900 }), now).text[1][0].includes('19개월째부터는'))
const url = link('https://x.kr', v()), file = ics(day('2027-07-15'), 'p', url)
assert(file.includes('DTSTART:20270715T100000\r\n')); assert(file.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75)); assert(file.replace(/\r\n /g, '').includes('URL:' + url))
assert(google(day('2027-07-15'), 'me', url).includes('20270715T100000%2F20270715T103000'))

// 추출: 형태마다 하나씩 (문장은 만든 예시)
const one = (s, b) => offers(s, b).map(o => [o.a, o.m, o.z, o.name])
assert.deepEqual(one('- **최저가:** 가나다라 요금제 — SKT망, 월 **3,000원**, 7개월 뒤 **36,300원**.'), [[3000, 7, 36300, '가나다라']])
assert.deepEqual(one("다라모바일 '알뜰 15GB'은 8개월간 1,900원, 이후 28,000원입니다.", ['다라모바일']), [[1900, 8, 28000, '다라모바일 알뜰 15GB']])
assert.deepEqual(one('다라모바일은 7개월간 월 100원, 8개월째부터 월 8,700원이에요.', ['다라모바일']).map(x => x.slice(0, 3)), [[100, 7, 8700]])
assert.deepEqual(one('다라모바일 5GB, 월 990원(7개월)이에요. 다만 이후 월 33,000원이에요.', ['다라모바일']).map(x => x.slice(0, 3)), [[990, 7, 33000]])
assert.deepEqual(one('| 회사 | 요금제 | 월 요금 |\n|---|---|---|\n| 다라모바일 | 마바 15GB | 7,700원 |\n\n다라모바일 마바 15GB는 5개월 후 월 33,000원으로 올라갑니다.', ['다라모바일']).map(x => x.slice(0, 3)), [[7700, 5, 33000]])
for (const s of ['1년 242,500원, 7개월 후 42,900원으로 소개됩니다.', '월 9,000원~1만 원, 7개월 뒤 확인하세요.', '가나는 월 20,000원, 다라는 월 30,000원입니다.', '24개월간 총 180,700원입니다.', '']) assert.deepEqual(one(s), [], s)
assert.deepEqual(steady('다라모바일 100GB, 월 25,900원 평생. 12월 31일까지 가입', ['다라모바일']).map(x => [x.p, x.name, x.until]), [[25900, '다라모바일 100GB', '12-31']])
assert.equal(read([{ question: { slug: 'q' }, responses: [{ model_id: 'm', response_text: null, entities: [] }] }])[0].empty, true) // 빈 답변
// 받아 둔 자료: 이름표가 붙은 요금제는 추출기를 고쳐도 계속 나와야 한다
const got = new Set(readdirSync('data').flatMap(f => JSON.parse(readFileSync('data/' + f)).answers.flatMap(a => a.offers.map(o => `${o.a}-${o.m}-${o.z}`))))
for (const k of Object.keys(JSON.parse(readFileSync('names.json')))) assert(got.has(k), k)
console.log('계산과 추출 통과')
