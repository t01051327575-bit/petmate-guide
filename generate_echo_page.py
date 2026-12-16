#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
아이별 고정 심장초음파 리포트 페이지 생성기 (G-ECHO)

- 원본: heart-echo.html  (수치 입력·계산·애니메이션·관리법이 모두 들어 있는 한 파일)
- 데이터: echo/pets.json (아이마다 이름·보호자·검사 회차·심초 사진)
- 결과: echo/{slug}.html  ← 카톡 제목·썸네일·주소에 아이 이름이 고정으로 들어감
        heart-echo-{slug}.html (같은 주소로 넘기는 짧은 안내 페이지, 옛 링크 호환)

새 아이를 추가하려면 echo/pets.json 에 한 칸만 더 쓰고 다시 실행하세요.
  cd petmate-guide && python3 generate_echo_page.py
  python3 generate_echo_page.py --only siru      # 한 아이만 다시 만들기
"""
import argparse
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "heart-echo.html")
DATA = os.path.join(HERE, "echo", "pets.json")
SITE = "https://t01051327575-bit.github.io/petmate-guide"
BRAND = "평생주치의 굿모닝펫"


def pet_slug(name):
    """한글 이름 → 주소 조각 (국어의 로마자 표기법 축약) — 시루 → siru"""
    ini = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h']
    vow = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i']
    fin = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'l', 'l', 'l', 'l', 'l', 'l', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't']
    out = ''
    for ch in str(name or '').strip():
        c = ord(ch)
        if 0xAC00 <= c <= 0xD7A3:
            k = c - 0xAC00
            out += ini[k // 588] + vow[(k % 588) // 28] + fin[k % 28]
        elif re.match(r'[0-9a-zA-Z]', ch):
            out += ch.lower()
        elif ch in ' ._-':
            out += '-'
    return re.sub(r'-+', '-', out).strip('-')


def title_text(pet):
    nm, ow = pet.get("name") or "우리 아이", (pet.get("owner") or "").strip()
    return f"소중한 {ow} 님의 {nm} 심장이야기" if ow else f"{nm}의 심장이야기"


def meta_block(pet, slug, page_url):
    nm, ow = pet.get("name") or "우리 아이", (pet.get("owner") or "").strip()
    title = title_text(pet)
    img = pet.get("og_image") or "assets/img/echo/og_heart_echo.png"
    desc = pet.get("og_description") or (
        (f"{ow} 님의 {nm} " if ow else f"{nm} ") +
        "심장초음파 관리평가 리포트 — 굿모닝펫동물병원 장봉환 대표원장. 검사 수치·심초 사진에 "
        "집에서 하는 심장 관리법 5가지까지. 평생주치의와 함께 스무 살까지.")
    return {
        "title": f"{title} | {BRAND}",
        "og_title": pet.get("og_title") or f"{title} | {BRAND}",
        "og_desc": desc,
        "og_url": page_url,
        "og_image": img if img.startswith("http") else f"{SITE}/{img}",
        "slug": slug,
    }


def build_state(pet):
    """heart-echo.html 의 window.__GE_STATE__ 형식 — 회차는 객체 그대로 넘깁니다"""
    recs = []
    for r in pet.get("recs", []):
        f = int(r.get("flags", 0) or 0)
        recs.append({
            "date": r.get("date", ""), "wt": r.get("wt", ""), "murmur": r.get("murmur", ""),
            "la": r.get("la", ""), "lv": r.get("lv", ""), "fs": r.get("fs", ""),
            "ep": r.get("ep", ""), "vhs": r.get("vhs", ""), "nt": r.get("nt", ""),
            "mr": r.get("mr", ""), "eem": r.get("eem", ""), "note": r.get("note", ""),
            "stage": r.get("stage", ""),
            "cough": 1 if f & 1 else 0, "dyspnea": 1 if f & 2 else 0,
            "syncope": 1 if f & 4 else 0, "edema": 1 if f & 8 else 0,
        })
    echo = [{"src": e.get("src", ""), "cap": e.get("cap", ""), "tag": e.get("tag", "")}
            for e in pet.get("echo", [])]
    state = {
        "pet": {"name": pet.get("name", ""), "owner": pet.get("owner", ""),
                "breed": pet.get("breed", ""), "age": pet.get("age", ""),
                "sex": pet.get("sex", ""), "diag": pet.get("diag", ""),
                "next": pet.get("next", ""), "months": pet.get("months", ""),
                "todo": pet.get("todo", [])},
        "recs": recs, "virtual": False, "echo": echo,
        "praise": pet.get("praise", ""), "letter": pet.get("letter", ""),
    }
    # 아이별 주치의 사진을 지정했을 때만 그 사진을 씁니다 (없으면 기본 doctor_jang.jpg)
    if pet.get("doctor_photo"):
        state["assets"] = {"doc": pet["doctor_photo"]}
    return {"state": state}


def render_page(template, pet, cfg):
    slug = cfg["slug"]
    page_url = f"{SITE}/echo/{slug}.html"
    meta = meta_block(pet, slug, page_url)
    out = template

    out = re.sub(r"<title>.*?</title>", f"<title>{html.escape(meta['title'])}</title>", out, count=1, flags=re.S)
    out = re.sub(r'<meta name="description" content=".*?">',
                 f'<meta name="description" content="{html.escape(meta["og_desc"])}">', out, count=1, flags=re.S)
    for prop, key in (("og:title", "og_title"), ("og:description", "og_desc"),
                      ("og:url", "og_url"), ("og:image", "og_image")):
        out = re.sub(rf'(<meta property="{prop}" content=").*?(">)',
                     lambda m, v=meta[key]: m.group(1) + html.escape(v, quote=True) + m.group(2),
                     out, count=1, flags=re.S)

    # echo/ 안에서는 한 단계 위가 저장소 뿌리 — assets·care-heart.html 등 상대경로를 그대로 씁니다
    out = out.replace("<head>", '<head>\n<base href="../">', 1)

    state_js = ("<script>window.__GE_STATE__=" +
                json.dumps(build_state(pet), ensure_ascii=False, separators=(",", ":")) + ";</script>\n")
    out = out.replace('<body data-code="ECHO">', '<body data-code="ECHO">\n' + state_js, 1)

    return out


def render_alias(pet, cfg):
    meta = meta_block(pet, cfg["slug"], f"{SITE}/echo/{cfg['slug']}.html")
    return f"""<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8">
<title>{html.escape(meta['title'])}</title>
<meta name="description" content="{html.escape(meta['og_desc'])}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="굿모닝펫동물병원">
<meta property="og:title" content="{html.escape(meta['og_title'], quote=True)}">
<meta property="og:description" content="{html.escape(meta['og_desc'], quote=True)}">
<meta property="og:url" content="{meta['og_url']}">
<meta property="og:image" content="{meta['og_image']}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0; url=echo/{cfg['slug']}.html">
<link rel="canonical" href="echo/{cfg['slug']}.html">
<style>body{{font-family:-apple-system,'Malgun Gothic',sans-serif;padding:28px;line-height:1.7;color:#124a44}}
a{{color:#0f9d87}}</style></head>
<body>
<p><b>{html.escape(title_text(pet))}</b></p>
<p>리포트로 이동합니다. <a href="echo/{cfg['slug']}.html">바로 열기</a></p>
</body></html>
"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="이 slug만 다시 만듭니다")
    args = ap.parse_args()

    template = open(SRC, encoding="utf-8").read()
    pets = json.load(open(DATA, encoding="utf-8"))
    os.makedirs(os.path.join(HERE, "echo"), exist_ok=True)

    made = []
    for pet in pets:
        slug = pet.get("slug") or pet_slug(pet.get("name"))
        if not slug:
            print("이름이 없어 건너뜁니다:", pet, file=sys.stderr)
            continue
        if args.only and args.only != slug:
            continue
        cfg = {"slug": slug}
        page = render_page(template, pet, cfg)
        p1 = os.path.join(HERE, "echo", f"{slug}.html")
        with open(p1, "w", encoding="utf-8") as f:
            f.write(page)
        p2 = os.path.join(HERE, f"heart-echo-{slug}.html")
        with open(p2, "w", encoding="utf-8") as f:
            f.write(render_alias(pet, cfg))
        made.append((slug, title_text(pet), p1, p2))
        print(f"✓ {slug:12s} {title_text(pet)}  →  echo/{slug}.html ({os.path.getsize(p1)//1024}KB)")

    if not made:
        print("만든 페이지가 없습니다. echo/pets.json 을 확인하세요.", file=sys.stderr)
        return 1
    print("\n공개 주소")
    for slug, title, _, _ in made:
        print(f"  {SITE}/echo/{slug}.html   ← {title}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
