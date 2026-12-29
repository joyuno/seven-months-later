import assert from 'node:assert'
import { compute, add, iso, day, season, ics, google } from './src/message.js'
const now = day('2026-12-29'), v = (o = {}) => ({ d: now, m: 7, a: 3000, z: 36300, w: 'me', ...o })
assert.equal(iso(add(day('2027-01-31'), 1)), '2027-02-28'); assert.equal(iso(add(day('2028-01-31'), 1)), '2028-02-29'); assert.equal(iso(add(day('2026-12-31'), 2)), '2027-02-28')
let r = compute(v(), now); assert.deepEqual([r.state, r.year, iso(r.end), iso(r.alarm), r.months.length], ['ok', 202500, '2027-07-29', '2027-07-15', 12])
assert.equal(r.months.reduce((s, x) => s + x.price, 0), r.year) // 막대 합 = 말풍선의 1년 합계
assert.deepEqual(['2026-12-01', '2027-03-01', '2027-08-31', '2027-11-30'].map(s => season(day(s))), ['winter', 'spring', 'summer', 'autumn'])
r = compute(v({ m: 12 }), now); assert(r.text[1][0].includes('매달 33,300원')); assert.equal(r.months.length, 15)
assert.equal(compute(v({ z: null }), now).state, 'noprice'); assert.equal(compute(v({ z: 0, a: 0 }), now).state, 'flat')
r = compute(v({ d: day('2026-01-01') }), now); assert.deepEqual([r.state, r.alarm], ['past', null])
r = compute(v({ d: day('2026-06-05') }), now); assert.equal(iso(r.alarm), '2026-12-30') // 2주 전이 지났으면 내일
assert(!JSON.stringify(compute(v({ z: null, d: day('2026-01-01') }), now).text).includes('null'))
assert(ics(day('2027-07-15'), 'p').includes('DTSTART:20270715T100000\r\n')); assert(google(day('2027-07-15'), 'me').includes('20270715T100000%2F20270715T103000'))
console.log('계산 통과')
