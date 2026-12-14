"""care30 아이별 공유 페이지 만들기 — 카톡 미리보기 카드에 아이 이름이 나오게 (12/14 지시)
사용: python3 make_c30.py SLUG "아이 (보호자)" TYPE DATE [SITE] [DAYS]
결과: c30/SLUG.html (og:title·og:image에 아이 이름) → 열면 care30.html?…로 바로 넘어감"""
import sys, html, urllib.parse as up, os
from PIL import Image, ImageDraw, ImageFont
slug, pet, typ, date = sys.argv[1:5]
site = sys.argv[5] if len(sys.argv) > 5 else ''
days = sys.argv[6] if len(sys.argv) > 6 else '5'
T1 = {'dental': '치과', 'neuter': '중성화수술', 'mass': '혹 제거', 'gut': '장내', 'endo': '내시경', 'joint': '관절', 'stone': '결석'}
ORDER = ['dental', 'neuter', 'mass', 'gut', 'endo', 'joint', 'stone']
parts = [x for x in ORDER if x in typ.replace('dentalmass', 'dental_mass').split('_')]
TAG = '·'.join(T1[x] for x in parts) + (' 처치 후' if parts in (['dental'], ['gut'], ['joint'], ['stone']) else ' 후')
typ = '_'.join(parts)
next_ = sys.argv[7] if len(sys.argv) > 7 else ''
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(os.path.join(root, 'c30'), exist_ok=True)
q = {'type': typ, 'pet': pet, 'date': date, 'days': days}
if site: q['site'] = site
if next_: q['next'] = next_
target = '../care30.html?' + up.urlencode(q, quote_via=up.quote)
name = pet.split(' (')[0]
_ow = pet.split(' (')[1].rstrip(')') if ' (' in pet else ''
title = f'🐾 {name}({_ow} 님)를 위한 한 달 건강관리 플랜' if _ow else f'🐾 {name}를 위한 한 달 건강관리 플랜'
m, d = int(date[5:7]), int(date[8:10])
desc = f'{TAG} 30일 복약·홈케어 체크표 | 잘 이겨냈어요! 보호자님도 수고 많으셨어요 — 평생주치의 굿모닝펫'
# 미리보기 그림 1200×630 — 'G-CARE 30 · 소중한 ○○ 님의 ○○ 한 달 건강관리' (12/14 희진 선택 디자인)
F = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'; FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'; FM = '/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'
if not os.path.exists(FM): FM = FB
owner = pet.split(' (')[1].rstrip(')') if ' (' in pet else ''
TEAL = (24, 128, 122); DARK = (20, 52, 58); MUTE = (90, 110, 112)
im = Image.new('RGB', (1200, 630), (236, 247, 244)); g = ImageDraw.Draw(im)
g.ellipse([760, 60, 1180, 480], fill=(222, 241, 236))
g.rounded_rectangle([60, 52, 260, 96], 22, fill=TEAL)
g.text((82, 54), 'G-CARE 30', font=ImageFont.truetype(F, 30), fill=(255, 255, 255))
g.text((280, 58), '평생주치의 · 굿모닝펫 동물병원', font=ImageFont.truetype(FM, 28), fill=MUTE)
g.text((64, 140), f'소중한 {owner} 님의' if owner else '소중한 우리 아이의', font=ImageFont.truetype(FB, 46), fill=TEAL)
sz = 96
while sz > 56:
    fbig = ImageFont.truetype(F, sz)
    if g.textlength(name + ' 한 달 건강관리', font=fbig) <= 690: break
    sz -= 4
x = 64; y = 205 + (96 - sz) // 2
for part, col in ((name + ' ', DARK), ('한 달', TEAL), (' 건강관리', DARK)):
    g.text((x, y), part, font=fbig, fill=col)
    x += g.textlength(part, font=fbig)
WHAT = {'dental': '치과 처치', 'neuter': '중성화 수술', 'mass': '혹 제거', 'gut': '장내 처치', 'endo': '내시경 검사', 'joint': '관절 처치', 'stone': '결석 처치'}
g.text((64, 350), f'{date} {" · ".join(WHAT[k] for k in parts)} 후', font=ImageFont.truetype(FB, 36), fill=DARK)
g.text((64, 402), '약 먹은 날 ✓ 체크 · 수술 후 안내사항 함께', font=ImageFont.truetype(FM, 32), fill=MUTE)
g.line([64, 470, 700, 470], fill=(200, 226, 220), width=3)
g.text((64, 500), '잘 이겨냈어요! 보호자님도 수고 많으셨어요', font=ImageFont.truetype(FB, 34), fill=TEAL)
g.text((64, 556), '평생주치의 굿모닝펫', font=ImageFont.truetype(F, 30), fill=DARK)
# 오른쪽 아이콘 — 치과면 치아, 아니면 하트
cx, cy = 970, 270
if 'dental' in parts:
    g.rounded_rectangle([cx - 120, cy - 130, cx + 120, cy + 20], 70, fill=(255, 255, 255), outline=TEAL, width=10)
    g.polygon([(cx - 115, cy - 10), (cx - 90, cy + 150), (cx - 40, cy + 150), (cx, cy + 40), (cx + 40, cy + 150), (cx + 90, cy + 150), (cx + 115, cy - 10)], fill=(255, 255, 255), outline=TEAL)
    g.line([(cx - 115, cy - 10), (cx - 90, cy + 150), (cx - 40, cy + 150), (cx, cy + 40), (cx + 40, cy + 150), (cx + 90, cy + 150), (cx + 115, cy - 10)], fill=TEAL, width=10, joint='curve')
    g.rectangle([cx - 108, cy - 20, cx + 108, cy + 8], fill=(255, 255, 255))
elif 'gut' in parts:
    # 장(腸) — 바깥 대장(ㄇ자) + 안쪽 꼬불꼬불 소장
    import math
    g.ellipse([cx - 160, cy - 180, cx + 160, cy + 120], fill=(255, 255, 255), outline=TEAL, width=10)
    colon = [(cx - 95, cy + 70), (cx - 110, cy - 30), (cx - 95, cy - 105), (cx - 40, cy - 125), (cx + 40, cy - 125), (cx + 95, cy - 105), (cx + 110, cy - 30), (cx + 95, cy + 40), (cx + 40, cy + 70), (cx + 10, cy + 95)]
    g.line(colon, fill=(232, 140, 128), width=34, joint='curve')
    g.line(colon, fill=(248, 190, 178), width=18, joint='curve')
    sm = []
    for row in range(4):
        y0 = cy - 75 + row * 32
        xs = range(-60, 61, 4) if row % 2 == 0 else range(60, -61, -4)
        for xx in xs:
            sm.append((cx + xx, y0 + 7 * math.sin(xx / 9)))
    g.line(sm, fill=(232, 140, 128), width=16, joint='curve')
    g.line(sm, fill=(250, 205, 195), width=7, joint='curve')
else:
    g.ellipse([cx - 130, cy - 120, cx + 10, cy + 20], fill=(255, 255, 255), outline=TEAL, width=10)
    g.ellipse([cx - 10, cy - 120, cx + 130, cy + 20], fill=(255, 255, 255), outline=TEAL, width=10)
    g.polygon([(cx - 124, cy - 20), (cx, cy + 140), (cx + 124, cy - 20)], fill=(255, 255, 255))
    g.line([(cx - 124, cy - 20), (cx, cy + 140), (cx + 124, cy - 20)], fill=TEAL, width=10)
ck = (cx + 105, cy - 120) if 'gut' in parts else (cx, cy - 50)
g.ellipse([ck[0] - 45, ck[1] - 45, ck[0] + 45, ck[1] + 45], fill=(255, 255, 255), outline=(230, 90, 90), width=8)
g.line([(ck[0] - 22, ck[1]), (ck[0] - 5, ck[1] + 18), (ck[0] + 25, ck[1] - 18)], fill=(230, 90, 90), width=9, joint='curve')
g.rounded_rectangle([cx - 150, cy + 190, cx + 150, cy + 240], 25, fill=TEAL)
g.text((cx - 128, cy + 193), '30일 · 하루 한 번 ✓', font=ImageFont.truetype(FB, 30), fill=(255, 255, 255))
im.save(os.path.join(root, 'c30', slug + '.png'))
base = 'https://t01051327575-bit.github.io/petmate-guide/c30/'
e = html.escape
open(os.path.join(root, 'c30', slug + '.html'), 'w', encoding='utf8').write(f'''<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)}</title>
<meta name="robots" content="noindex">
<meta property="og:type" content="website"><meta property="og:site_name" content="굿모닝펫동물병원">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{base}{slug}.html"><meta property="og:image" content="{base}{slug}.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url={e(target)}">
</head><body><script>location.replace({target!r});</script>
<p><a href="{e(target)}">{e(name)} 30일 체크표 열기</a></p></body></html>''')
print(base + slug + '.html')
