# 7개월 뒤에 온 문자

알뜰폰 할인이 끝나는 날의 내가 문자를 보냅니다. 요금이 얼마나 오르는지 미리 보고, 옮길 날을 캘린더에 넣습니다.

작품 주소: https://seven-months-later.vercel.app

데이터 출처: [GenRank.com](https://www.genrank.com/ko-kr/c/services-telecom-mvno)

## 실행

Node 20 이상. 설치할 패키지는 없습니다.

```
node fetch.mjs 2026-12-27        # 그 주의 AI 답변 받기 (GENRANK_API_KEY 필요)
node test.mjs                    # 날짜·요금 계산 검사
SITE_URL=https://seven-months-later.vercel.app node build.mjs   # dist/ 생성
python3 og.py                    # 공유 이미지 (Playwright 필요)
npx serve dist
```

`build.mjs`는 `raw/`에 받아 둔 답변으로 `plans.json`의 요금을 하나씩 대조하고, 원문에 없는 요금이 있으면 멈춥니다. 요금제 네 주치(12/6, 12/13, 12/20, 12/27)를 쓰므로 처음에는 주마다 `fetch.mjs`를 실행합니다.

## GenRank API

`GET /api/v2/questions/{slug}/results?language=ko&week={일요일}`: 알뜰폰 질문 5개에 대한 AI 답변 원문

| 질문 | slug |
|---|---|
| 데이터 무제한 알뜰폰 요금제 저렴한 곳 어디야? | telecom-mvno-transactional-general |
| 알뜰폰 요금제 괜찮은 곳 추천해 줘 | telecom-best-general-4 |
| 부모님 쓰실 알뜰폰 어디가 좋아? | telecom-best-general-5 |
| 고객센터 응대 좋은 알뜰폰 통신사 추천해 줘 | telecom-mvno-best-general |
| eSIM으로 바로 개통되는 알뜰폰 뭐 있어? | telecom-mvno-best-general-2 |

키는 받을 때만 쓰고 화면과 저장소에는 넣지 않습니다. 새 답변은 매주 일요일에 나옵니다.

## 만든 방법

AI 코딩 도구(Claude Code)로 만들었습니다. 답변에서 요금을 옮겨 적는 일도 Claude가 했고, `build.mjs`가 원문과 대조합니다.

아이콘은 [Astryx](https://github.com/meta/astryx) 기본 아이콘(MIT)입니다. 고지는 `NOTICE`에 있습니다.
