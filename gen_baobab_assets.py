#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""바오밥 페이지용 자산: 로고 타일·앱 아이콘(192/180)·카톡 공유 카드(1200x630).

입력: docs/baobab-logo-src.png (네이버 블로그 프로필 로고 원본)
출력: assets/baobab-logo.png, assets/baobab-icon-192.png, assets/baobab-icon-180.png, assets/og-baobab.png
"""
from PIL import Image, ImageDraw, ImageFont
import pathlib

BASE = pathlib.Path(__file__).resolve().parent
F = BASE.parent / 'fonts'                     # Pretendard (없으면 시스템 폰트로 대체)
OUT = BASE / 'assets'
LOGO_SRC = BASE / 'docs' / 'baobab-logo-src.png'
logo = Image.open(LOGO_SRC).convert('RGBA')

# 흰 배경 → 투명, 여백 정리
px = logo.load()
w, h = logo.size
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if r > 244 and g > 244 and b > 244:
            px[x, y] = (r, g, b, 0)
bbox = logo.getbbox()
logo = logo.crop(bbox)

def fit(img, box):
    r = min(box / img.width, box / img.height)
    return img.resize((max(1, int(img.width * r)), max(1, int(img.height * r))), Image.LANCZOS)

def icon(size, path):
    bg = Image.new('RGBA', (size, size), (255, 252, 244, 255))
    lg = fit(logo, int(size * 0.70))
    bg.alpha_composite(lg, ((size - lg.width) // 2, (size - lg.height) // 2))
    bg.convert('RGB').save(path, 'PNG')

icon(192, OUT / 'baobab-icon-192.png')
icon(180, OUT / 'baobab-icon-180.png')
# 페이지 안에서 쓰는 로고(흰 타일 위) — 투명 배경 PNG
lg = fit(logo, 110)
tile = Image.new('RGBA', (lg.width + 8, lg.height + 8), (0, 0, 0, 0))
tile.alpha_composite(lg, (4, 4))
tile.save(OUT / 'baobab-logo.png')

# ------------------------------------------------------------------ OG 카드
CW, CH = 1200, 630
card = Image.new('RGB', (CW, CH), (250, 247, 240))
d = ImageDraw.Draw(card, 'RGBA')
for y in range(CH):                      # 위→아래 크림 그라데이션
    t = y / CH
    r = int(246 + (250 - 246) * t); g = int(243 + (247 - 243) * t); b = int(232 + (240 - 232) * t)
    d.line([(0, y), (CW, y)], fill=(r, g, b))
d.ellipse([880, -260, 1520, 380], fill=(231, 238, 221, 200))   # 은은한 세이지 원
d.ellipse([-260, 470, 220, 950], fill=(248, 234, 211, 110))    # 따뜻한 샌드 원

# 나무 실루엣(오른쪽)
tree = Image.new('RGBA', (420, 420), (0, 0, 0, 0))
td = ImageDraw.Draw(tree, 'RGBA')
td.polygon([(176, 190), (246, 190), (268, 336), (154, 336)], fill=(46, 98, 71, 28))  # 줄기
td.ellipse([8, 4, 412, 198], fill=(46, 98, 71, 28))                                 # 수관
td.ellipse([86, 54, 306, 190], fill=(46, 98, 71, 18))
card.paste(tree, (800, 150), tree)

# 로고 타일
tile_w = 190
lg2 = fit(logo, int(tile_w * 0.78))
tile_img = Image.new('RGBA', (tile_w, tile_w), (0, 0, 0, 0))
tdr = ImageDraw.Draw(tile_img)
tdr.rounded_rectangle([0, 0, tile_w - 1, tile_w - 1], radius=34, fill=(255, 255, 255, 255),
                      outline=(227, 221, 203, 255), width=2)
tile_img.alpha_composite(lg2, ((tile_w - lg2.width) // 2, (tile_w - lg2.height) // 2))
card.paste(tile_img, (86, 84), tile_img)

def font(name, size):
    p = F / name
    if p.exists():
        return ImageFont.truetype(str(p), size)
    return ImageFont.truetype('/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf', size)

bold = str(F / 'Pretendard-Bold.otf')
xb = str(F / 'Pretendard-ExtraBold.otf')
semi = str(F / 'Pretendard-SemiBold.otf')
med = str(F / 'Pretendard-Medium.otf')
f_name = ImageFont.truetype(xb, 58)
f_sub = ImageFont.truetype(bold, 40)
f_slogan = ImageFont.truetype(med, 30)
f_pill = ImageFont.truetype(bold, 27)
f_small = ImageFont.truetype(med, 23)

x = 316
d.text((x, 104), '바오밥동물병원', font=f_name, fill=(31, 67, 48))
d.text((x, 186), '보호자 카톡 안내 · 1분 작성 도우미', font=f_sub, fill=(46, 98, 71))
d.line([(x, 258), (x + 300, 258)], fill=(214, 204, 180), width=3)
d.text((x, 280), '작은 생명을 위한 큰 나무', font=f_slogan, fill=(111, 125, 108))

pill_txt = '진료 마감 후 1분 투자'
tw = d.textlength(pill_txt, font=f_pill)
d.rounded_rectangle([x, 350, x + tw + 56, 416], radius=999, fill=(46, 98, 71))
d.text((x + 28, 365), pill_txt, font=f_pill, fill=(255, 252, 244))
d.text((x, 452), '원장님 진료 코멘트 하나로 보호자 안내문이 완성됩니다', font=f_small, fill=(72, 88, 74))

d.line([(86, 546), (1114, 546)], fill=(222, 214, 194), width=2)
d.text((86, 566), '원주 바오밥동물병원 · 강원 원주시 무실로 353-2', font=f_small, fill=(111, 125, 108))
brand = '굿모닝펫동물병원 유희진 진심경영멘토 제작'
bw = d.textlength(brand, font=f_small)
d.text((1114 - bw, 566), brand, font=f_small, fill=(111, 125, 108))

card.save(OUT / 'og-baobab.png', 'PNG')
print('assets done')
