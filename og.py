"""공유 이미지 만들기. build 뒤에 실행: python3 og.py  (Playwright 필요). 이미 있는 것은 건너뛰고, --all 이면 모두 다시 만든다"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright
D = pathlib.Path(__file__).parent; (D / 'og').mkdir(exist_ok=True)
won = lambda n: f'{n:,}원'
T = """<link rel=stylesheet href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;700&display=swap"><style>
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:#F9E39B;color:#10203A;font:500 38px/1.4 'IBM Plex Sans KR';word-break:keep-all;display:flex;flex-direction:column}
.t{background:#D3E1EF;padding:34px 64px 30px;display:flex;justify-content:flex-end}.t p{background:#1C4FC4;color:#fff;border-radius:40px 40px 10px 40px;padding:18px 34px}
.l{flex:1;padding:30px 64px;display:flex;flex-direction:column;justify-content:center;align-items:flex-start}.l p{background:#fff;border-radius:40px 40px 40px 10px;padding:24px 40px 28px}
p{margin:0}b{display:block;font-size:118px;line-height:1.12;letter-spacing:-.02em;color:#B3261A}.s{font-size:30px;margin-bottom:12px;color:#3B4C68}</style>
<div class=t><p>%s</p></div><div class=l><span class=s>%d개월 뒤의 나</span><p>%s</p></div>"""
E = T.split("<div class=t>")[0].replace("%", "%%") + "<div class=l><span class=s>AI가 추천한 알뜰폰 할인 요금제</span><p>%d개 중<b>%d개는</b>2년이면 더 비쌉니다</p></div>"
with sync_playwright() as p:
    b = p.chromium.launch(); g = b.new_page(viewport={'width': 1200, 'height': 630})
    for x in json.loads((D / 'dist/og.json').read_text()):
        if (D / 'og' / f"{x['slug']}.png").exists() and '--all' not in sys.argv and x['slug'] != 'evidence': continue
        if 'over' in x:
            g.set_content(E % (x['n'], x['over']), wait_until='networkidle'); g.evaluate('document.fonts.ready'); g.screenshot(path=D / 'og/evidence.png'); continue
        me = f"{x['name'] or '알뜰폰'}, {x['m']}개월 동안 {won(x['a'])}이래"
        they = f"요금이 오늘부터<b>{won(x['z'])}</b>이야. 어제까지는 {won(x['a'])}이었는데."
        g.set_content(T % (me, x['m'], they), wait_until='networkidle'); g.evaluate('document.fonts.ready'); g.screenshot(path=D / 'og' / f"{x['slug']}.png")
    b.close()
