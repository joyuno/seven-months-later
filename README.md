# 7개월 뒤에 온 문자

알뜰폰 할인이 끝나는 날의 내가 문자를 보냅니다. 요금이 언제 얼마로 오르는지 미리 보고, 옮길 날을 캘린더에 넣습니다.

- 작품: https://seven-months-later.vercel.app
- 계산과 답변 근거: https://seven-months-later.vercel.app/evidence/
- 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/services-telecom-mvno)

![휴대폰 화면: 개통한 날 저녁, 할인이 끝나기 일주일 전, 근거 페이지](docs/phone.png)

## 누가 언제 쓰나

1. **부모님 폰을 알뜰폰으로 바꿔 드린 날 저녁**, 개통일과 요금을 적습니다. 7개월 뒤의 내가 그날부터 낼 요금을 문자로 알려 주고, 할인이 끝나기 2주 전 알람을 캘린더에 넣어 줍니다.
2. **할인이 끝나기 2주 전**, 알람에 든 주소를 엽니다. 같은 조건이 채워진 채로 그 주에 AI가 추천한 요금제를 보여 줍니다.
3. 옮긴 요금제를 누르면 다음 할인이 끝나는 날로 새 알람을 만듭니다.

## GenRank 데이터에서 찾은 것

4주치 AI 답변 119건(12/6, 12/13, 12/20, 12/27)에서 할인 요금, 할인 기간, 이후 요금이 모두 나온 요금제는 19개였습니다.

- **19개 중 14개는 2년을 그대로 쓰면, 같은 AI들이 추천한 ‘평생 할인’ 요금제보다 비쌉니다.** 데이터 양이 같거나 더 많은 평생 요금제 중 가장 싼 것과 견준 결과입니다.
- 할인이 끝나면 매달 25,300원(중앙값)이 오릅니다.
- 끝나는 날을 적거나 알람을 맞추라고 한 답변은 4건이었습니다.

요금제별 계산, 답변 120건(빈 답변 1건 포함)의 분류, 그 4건의 문장은 [근거 페이지](https://seven-months-later.vercel.app/evidence/)에 있습니다. 새 주가 들어오면 화면의 숫자는 다시 계산됩니다.

## 데이터 흐름

```
GenRank API → fetch.mjs → extract.mjs → data/날짜.json → build.mjs → dist/ (정적 페이지)
```

- `fetch.mjs`: `GET /api/v2/questions/{slug}/results?language=ko&week={일요일}` 로 알뜰폰 질문 5개의 답변을 받습니다. 받은 원문은 `raw/`에만 두고 저장소에 올리지 않습니다.
- `extract.mjs`: 답변 문장에서 요금을 뽑습니다. 할인 요금, 개월 수, 이후 요금이 이어진 문장에 다 있을 때만 받고, 연 총액이나 포인트처럼 헷갈리는 금액은 버립니다. 빈 답변은 ‘답변 없음’으로 셉니다.
- `names.json`: 문장에서 뽑은 요금제 이름을 읽기 좋게 고친 이름표입니다. 요금은 들어가지 않고, 이름표가 없는 요금제는 뽑은 이름 그대로 나옵니다.
- `.github/workflows/weekly.yml`: 매주 일요일 새 답변을 받아 위 과정을 거칩니다. 검사를 통과해야 저장소에 올리고, 올라가면 Vercel이 다시 배포합니다.

| 질문 | slug |
|---|---|
| 데이터 무제한 알뜰폰 요금제 저렴한 곳 어디야? | telecom-mvno-transactional-general |
| 알뜰폰 요금제 괜찮은 곳 추천해 줘 | telecom-best-general-4 |
| 부모님 쓰실 알뜰폰 어디가 좋아? | telecom-best-general-5 |
| 고객센터 응대 좋은 알뜰폰 통신사 추천해 줘 | telecom-mvno-best-general |
| eSIM으로 바로 개통되는 알뜰폰 뭐 있어? | telecom-mvno-best-general-2 |

## 실행

Node 20 이상. 설치할 패키지는 없습니다.

```
node build.mjs                  # data/ 로 dist/ 만들기 (키 없이 됩니다)
npx serve dist

GENRANK_API_KEY=... node fetch.mjs 2027-01-03   # 새 주 받기
node extract.mjs 2027-01-03                     # 요금 뽑기
node test.mjs                                   # 날짜, 요금, 추출 검사
python3 og.py                                   # 공유 이미지 (Playwright 필요)
```

키는 답변을 받을 때만 쓰고 화면과 저장소에는 넣지 않습니다. 자동 갱신은 GitHub Actions의 비밀값에서 읽습니다.

## 휴대폰 화면

휴대폰에서 쓰는 화면을 먼저 만들었습니다. 알람 버튼은 답장을 읽는 동안 화면 아래에 붙어 있고, 누르는 곳은 44px 안팎으로 잡았습니다. 320px부터 1440px까지 가로로 넘치지 않는지 확인했습니다. 답변을 늦게 받거나 못 받거나 비어 있으면 화면에 알리고, 기기에서 ‘동작 줄이기’를 켜면 움직임을 끕니다.

## 만든 방법

AI 코딩 도구(Claude Code)로 만들었습니다. 아이콘은 [Astryx](https://github.com/meta/astryx) 기본 아이콘(MIT)이고, 고지는 `NOTICE`에 있습니다.
