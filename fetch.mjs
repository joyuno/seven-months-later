// 한 주의 AI 답변 받기: node fetch.mjs 2027-01-03   (키: 환경변수 GENRANK_API_KEY 또는 ~/.config/genrank/key)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
const week = process.argv[2]; if (!/^\d{4}-\d\d-\d\d$/.test(week)) throw new Error('주 시작일(일요일)을 적으세요. 예: node fetch.mjs 2027-01-03')
const key = (process.env.GENRANK_API_KEY || readFileSync(homedir() + '/.config/genrank/key', 'utf8')).trim()
if (!/^grk_.{64}$/.test(key)) throw new Error('GenRank 키 형식이 아닙니다. 보내지 않았습니다.')
const Q = ['telecom-mvno-transactional-general', 'telecom-best-general-4', 'telecom-best-general-5', 'telecom-mvno-best-general', 'telecom-mvno-best-general-2']
mkdirSync('raw', { recursive: true })
for (const q of Q) {
  const r = await fetch(`https://www.genrank.com/api/v2/questions/${q}/results?language=ko&week=${week}`, { headers: { Authorization: `Bearer ${key}` } })
  if (!r.ok) throw new Error(`${q}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`)
  const j = await r.json(); if (j.week_start != week) { console.error(`${q}: ${week} 답변이 아직 없습니다 (${j.week_start})`); process.exit(2) } // 2 = 아직 없음
  writeFileSync(`raw/r_${week}_${q}.json`, JSON.stringify(j)); console.log(q, j.responses.length + '개, 남은 하루 한도', r.headers.get('x-quota-remaining'))
}
