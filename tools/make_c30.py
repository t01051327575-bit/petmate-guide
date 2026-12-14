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
title = f'🐾 {pet} · {TAG} 30일 복약·홈케어 체크표'
m, d = int(date[5:7]), int(date[8:10])
desc = f'🎉 {name}, 잘 이겨냈어요! 보호자님도 수고 많으셨어요. 처치일 {m}/{d}부터 30일 약·홈케어 체크표와 수술 후 안내사항 — 굿모닝펫동물병원'
# 미리보기 그림 1200×630 — 아이 이름 크게
F = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'; FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
im = Image.new('RGB', (1200, 630), (255, 248, 236)); g = ImageDraw.Draw(im)
g.rounded_rectangle([40, 40, 1160, 590], 36, fill=(255, 255, 255), outline=(244, 197, 120), width=6)
g.text((90, 90), '굿모닝펫동물병원 · CARE 30', font=ImageFont.truetype(FB, 40), fill=(200, 120, 40))
g.text((90, 170), f'{name}', font=ImageFont.truetype(F, 150), fill=(40, 40, 40))
g.text((90, 370), f'{TAG} 30일 복약·홈케어', font=ImageFont.truetype(FB, 62), fill=(60, 60, 60))
g.text((90, 470), f'잘 이겨냈어요! 보호자님도 수고 많으셨어요', font=ImageFont.truetype(FB, 44), fill=(120, 120, 120))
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
