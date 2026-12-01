#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""바오밥동물병원 전용 1분 코멘트 페이지(baobab.html) 재생성 스크립트.

ocheon.html(검증된 G-T-N 3단계 페이지)을 바탕으로 병원 이름·슬로건·블로그(baobab_clinic)·
3단계 흐름·딥그린/크림 테마를 입혀 baobab.html을 다시 만든다.
사용: python3 build_baobab.py   (저장소 폴더 안에서 실행)"""
import re, colorsys, sys, pathlib

BASE = pathlib.Path(__file__).resolve().parent      # petmate-guide 저장소
SRC = BASE / 'ocheon.html'                          # 원본 G-T-N 페이지
OUT = BASE / 'baobab.html'                          # 바오밥동물병원 전용 결과물
s = SRC.read_text(encoding='utf-8')

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n == 0:
        print('!! NOT FOUND:', old[:90].replace('\n', '\\n'))
        sys.exit(1)
    s = s.replace(old, new, count)

# ---------------------------------------------------------------- 1) head
head_start = s.index('<title>')
head_end = s.index('<meta name="twitter:image"')
head_end = s.index('>', head_end) + 1
new_head = '''<title>🌳 바오밥동물병원 · 보호자 카톡 안내 도우미</title>
<link rel="apple-touch-icon" href="assets/baobab-icon-180.png">
<link rel="icon" href="assets/baobab-icon-192.png" sizes="192x192">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="바오밥동물병원">
<meta name="description" content="바오밥동물병원 보호자 카톡 안내 도우미 — 진료 코멘트를 파일로 올리거나 붙여넣으면 우리 병원 블로그 글 링크까지 붙은 안내문이 1분 만에 완성됩니다.">

<!-- Open Graph (카카오톡 공유 카드) -->
<meta property="og:type" content="website">
<meta property="og:site_name" content="바오밥동물병원">
<meta property="og:title" content="🌳 바오밥동물병원 · 보호자 카톡 안내 도우미">
<meta property="og:description" content="작은 생명을 위한 큰 나무, 바오밥동물병원 — 진료 마감 후 1분 투자로 보호자 안내문이 완성됩니다.">
<meta property="og:url" content="https://t01051327575-bit.github.io/petmate-guide/baobab.html">
<meta property="og:image" content="https://t01051327575-bit.github.io/petmate-guide/assets/og-baobab.png">
<meta property="og:image:secure_url" content="https://t01051327575-bit.github.io/petmate-guide/assets/og-baobab.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="바오밥동물병원 보호자 카톡 안내 1분 작성 도우미">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="🌳 바오밥동물병원 · 보호자 카톡 안내 도우미">
<meta name="twitter:description" content="바오밥동물병원 — 진료 마감 후 1분 투자로 보내는 보호자 안내문.">
<meta name="twitter:image" content="https://t01051327575-bit.github.io/petmate-guide/assets/og-baobab.png">'''
s = s[:head_start] + new_head + s[head_end:]

# ---------------------------------------------------------------- 2) 상단 3단계 + 1분 투자
rep('''  <div class="firstline">
    <b>처음이세요? 이 순서대로만 하시면 됩니다.</b>
    <ol>
      <li><b>진료 코멘트를 1번 칸에 올리기</b> — 파일 올리기 또는 직접 붙여넣기</li>
      <li><b>AI가 같은 주제의 블로그 글을 찾아 링크를 붙이기</b> — 링크는 자동으로 짧게 바뀝니다</li>
      <li><b>바로 복사해서 보내기</b></li>
      <li><b>카톡으로 발송</b></li>
    </ol>
  </div>''',
'''  <div class="firstline">
    <b>⏱️ 진료 마감 후 1분 투자! 이 순서대로만 하시면 됩니다.</b>
    <ol>
      <li><b>1단계 · 진료 코멘트를 1번 칸에 올리기</b> — 파일 올리기 또는 직접 붙여넣기</li>
      <li><b>2단계 · 문구 만들기</b> — 코멘트와 맞는 우리 블로그 글이 링크로 붙습니다(자동으로 짧게)</li>
      <li><b>3단계 · 복사해서 카톡으로 발송</b> — 400자가 넘으면 시스템이 자동으로 줄여 줍니다</li>
    </ol>
  </div>''')

rep('''  <header class="hero">
    <div class="badge">🌿 순천 오천동물의료센터 전용</div>
    <h1>보호자 카톡 안내 <span class="sep">·</span><br class="brk">1분 작성 도우미</h1>
    <p class="sub">순천 오천동물의료센터 — <strong>다시 걷는 그날까지, 곁에서 함께하겠습니다</strong></p>
    <div class="flow">
      <div><span>①</span>코멘트를<br>1번 칸에 올리기</div>
      <div><span>②</span>같은 주제 글 찾아<br>링크 붙이기</div>
      <div><span>③</span>바로 복사해서<br>보내기</div>
      <div><span>④</span>카톡으로<br>발송</div>
    </div>
  </header>''',
'''  <header class="hero">
    <div class="heroTop">
      <img class="hlogo" src="assets/baobab-logo.png" alt="바오밥동물병원" width="44" height="44">
      <span class="badge">🌳 바오밥동물병원 전용</span>
    </div>
    <h1>보호자 카톡 안내 <span class="sep">·&nbsp;</span><br class="brk">1분 작성 도우미</h1>
    <p class="sub">바오밥동물병원 — <strong>작은 생명을 위한 큰 나무</strong></p>
    <p class="heroNote">⏱️ 진료 마감 후 1분 투자 — 원장님 코멘트 하나면 끝납니다.</p>
    <div class="flow">
      <div><span>1</span>준비 자료<br>올리기</div>
      <div><span>2</span>문구 만들기<br>+ 글 자동 매칭</div>
      <div><span>3</span>복사해서<br>카톡 발송</div>
    </div>
  </header>''')

# ---------------------------------------------------------------- 3) 병원 이름 · 슬로건
rep('<label class="hosp-label" for="hospitalName">🏥 우리 병원 이름',
    '<label class="hosp-label" for="hospitalName">🏥 우리 병원 이름')
rep('placeholder="예: 순천 오천동물의료센터" value="순천 오천동물의료센터"',
    'placeholder="예: 바오밥동물병원" value="바오밥동물병원"')
rep('placeholder="예: 다시 걷는 그날까지, 곁에서 함께하겠습니다" value="다시 걷는 그날까지, 곁에서 함께하겠습니다"',
    'placeholder="예: 작은 생명을 위한 큰 나무" value="작은 생명을 위한 큰 나무"')
rep('적으면 인사말이 <b>「우리들 동물병원입니다. (since 2003)」</b>처럼 나갑니다.',
    '적으면 인사말이 <b>「바오밥동물병원입니다. (작은 생명을 위한 큰 나무)」</b>처럼 나갑니다.')

# ---------------------------------------------------------------- 4) 블로그 자동 매칭 문구
rep('블로그 주소를 넣으면 <b style="display:inline;font-size:inherit">최근 글 50개</b>를 자동으로 불러와,',
    '블로그 주소를 넣으면 <b style="display:inline;font-size:inherit">최근 글 목록</b>을 자동으로 불러와,')
rep('''              placeholder="예)&#10;노령견이 소파에 오르기 어려울 때 살펴볼 3가지 | https://blog.naver.com/goodpet7119/224496988982&#10;https://blog.naver.com/goodpet7119/224496988982"></textarea>''',
'''              placeholder="예)&#10;강아지 피부 혹, 세침흡인검사에서 비만세포종으로 진단된 사례 | https://blog.naver.com/baobab_clinic/224346418220&#10;https://blog.naver.com/baobab_clinic/224346418220"></textarea>''')
rep("showToast('블로그 주소를 확인해 주세요. 예) blog.naver.com/goodpet7119 또는 goodpet7119', '⚠️');",
    "showToast('블로그 주소를 확인해 주세요. 예) blog.naver.com/baobab_clinic 또는 baobab_clinic', '⚠️');")
rep('placeholder="instagram.com/acu__vet"', 'placeholder="instagram.com/아이디"')
rep("예) instagram.com/acu__vet", "예) instagram.com/아이디")

# ---------------------------------------------------------------- 5) 3단계 예시 (실제 바오밥 블로그 글)
sample = '''안녕하세요, 김민지 보호자님 🐱
<span id="exHosp">바오밥동물병원입니다. (작은 생명을 위한 큰 나무)</span>

오늘 진료 결과 안내드립니다.
누아 등 쪽 피부 혹, 세침흡인검사 진행했어요. 염증성 변화로 보이고 크기도 그대로라 지켜보면 되는 상태예요. 검사할 때 끝까지 잘 참았어요. 3개월 뒤 크기 한 번 더 확인해 주세요.

누아와 오늘도 건강한 하루 보내세요 🌳

궁금하신 점은 언제든 편하게 연락 주세요.

💛 누아에게 도움이 되는 건강 정보도 함께 보내드려요 👇
<span class="lnk">https://blog.naver.com/baobab_clinic/224321299909</span>'''
old_bubble_start = s.index('<div class="bubble">안녕하세요, 김민지 보호자님 🐱')
old_bubble_end = s.index('</div>', s.index('<span class="lnk">https://blog.naver.com/ocheon_amc/224496988982</span>'))
old_bubble = s[old_bubble_start:old_bubble_end]
s = s.replace(old_bubble, '<div class="bubble">' + sample + '\n')
plain_len = len(re.sub(r'<[^>]+>', '', sample).replace('&#10;', '\n'))
s = re.sub(r'공백 포함 <b>\d+자</b> / 400자 미만', '공백 포함 <b>%d자</b> / 400자 미만' % plain_len, s)

# ---------------------------------------------------------------- 6) footer
rep('''    <b>순천 오천동물의료센터</b> · 다시 걷는 그날까지, 곁에서 함께하겠습니다.<br>
    굿모닝펫동물병원 유희진 진심경영멘토가 만든 자료입니다.<br>
    이 자료에는 개인 정보가 포함되어 있습니다. 개인용으로만 사용하시고 외부 유출은 금합니다.''',
'''    <b>바오밥동물병원</b> · 작은 생명을 위한 큰 나무<br>
    굿모닝펫동물병원 유희진 진심경영멘토가 만든 자료입니다.<br>
    개인 정보가 포함된 자료입니다. 개인용으로만 사용하고 외부 유출은 금합니다.''')

# ---------------------------------------------------------------- 7) JS 기본값
rep("var HOSP_KEY      = 'petmate_hospital';", "var HOSP_KEY      = 'baobab_hospital';")
rep("var CARDS_KEY_PFX = 'petmate_cards::';", "var CARDS_KEY_PFX = 'baobab_cards::';")
rep("var BLOG_KEY_PFX  = 'petmate_blog::';", "var BLOG_KEY_PFX  = 'baobab_blog::';")
rep("var LINK_KEY_PFX  = 'petmate_links::';", "var LINK_KEY_PFX  = 'baobab_links::';")
rep("var PROFILE_KEY_PFX = 'petmate_profile::';", "var PROFILE_KEY_PFX = 'baobab_profile::';")
rep("var PASTE_KEY_PFX = 'petmate_paste::';", "var PASTE_KEY_PFX = 'baobab_paste::';")
rep("var SHORT_KEY = 'petmate_short';", "var SHORT_KEY = 'baobab_short';")
s = s.replace('petmate_blog::<병원명>', 'baobab_blog::<병원명>')
s = s.replace('petmate_links::<병원명>', 'baobab_links::<병원명>')

rep("""    mint:     { base:'#f6faf9', g1:'#d9f4ee', g2:'#fff1d8' },""",
    """    mint:     { base:'#faf7f0', g1:'#e7eedd', g2:'#f8ead3' },""")
rep("if (blogInputEl && !blogInputEl.value) blogInputEl.value = 'ocheon_amc';   /* 오천동물의료센터 기본 블로그 */",
    "if (blogInputEl && !blogInputEl.value) blogInputEl.value = 'baobab_clinic';   /* 바오밥동물병원 기본 블로그 */")

# 남은 오천 표기 정리
s = s.replace('순천 오천동물의료센터', '바오밥동물병원')
s = s.replace('오천동물의료센터', '바오밥동물병원')
s = s.replace('다시 걷는 그날까지, 곁에서 함께하겠습니다', '작은 생명을 위한 큰 나무')

# ---------------------------------------------------------------- 8) 색 (밝은 크림 + 딥 그린)
KEYMAP = {
    '#0f9d8f': '#2e6247', '#0a7a6f': '#1f4330', '#12b3a2': '#3a7051',
    '#0d9488': '#284c35', '#3fc9b0': '#6e9a7c', '#e6f7f4': '#eaf1e3',
    '#d9f4ee': '#e7eedd', '#fff1d8': '#f8ead3', '#f6faf9': '#faf7f0',
    '#fffaf2': '#fffcf4', '#1b2a2f': '#222e24', '#4b6068': '#48584a',
    '#6b8087': '#6f7d6c', '#e2ebee': '#e3ddcb', '#20282a': '#222e24',
    '#26454d': '#33422f', '#0b6ea8': '#2e6b8f', '#2b5c8a': '#2b5c8a',
    '#fef7c9': '#fef7c9', '#eaf8f4': '#eaf2e3', '#cfeae5': '#cedcc6',
}

def hexhsl(h):
    h = h.lstrip('#')
    r, g, b = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    H, L, S = colorsys.rgb_to_hls(r, g, b)
    return H * 360, S, L

def tohex(H, S, L):
    r, g, b = colorsys.hls_to_rgb(H / 360, L, S)
    return '#%02x%02x%02x' % (round(r*255), round(g*255), round(b*255))

def remap(h):
    lo = h.lower()
    if lo in KEYMAP:
        return KEYMAP[lo]
    H, S, L = hexhsl(lo)
    if S < 0.08:
        return lo
    if 128 <= H <= 216:                    # 청록·민트 → 세이지·포레스트
        if L >= 0.95:
            return '#fcfaf2'
        if L >= 0.88:
            return tohex(118, min(S, 0.26), L)
        if L >= 0.80:
            return tohex(124, min(S, 0.28), L)
        return tohex(145, min(S, 0.55), L)
    if L >= 0.93 and 20 <= H <= 65:        # 크림 계열은 그대로
        return lo
    return lo

first_style = re.search(r'<style>(.*?)</style>', s, re.S)
base_css = first_style.group(1)
mapped = re.sub(r'#[0-9a-fA-F]{6}\b', lambda m: remap(m.group(0)), base_css)
s = s[:first_style.start(1)] + mapped + s[first_style.end(1):]

# 오천 전용 테마 블록 제거
s = re.sub(r'<style id="ocheonTheme">.*?</style>', '', s, flags=re.S)

# ---------------------------------------------------------------- 9) 바오밥 테마
THEME = '''
<style id="baobabTheme">
  :root{
    --ink:#222e24; --ink-soft:#48584a; --muted:#6f7d6c; --line:#e3ddcb;
    --mint:#2e6247; --mint-d:#1f4330; --mint-l:#eaf1e3; --cream:#fffcf4;
  }
  /* ---------- 히어로 ---------- */
  header.hero{
    background:linear-gradient(150deg,#2b5138 0%,#1f3d2b 58%,#3c6a4e 100%) !important;
    box-shadow:0 12px 30px rgba(31,61,43,.26) !important;
    border:1px solid rgba(255,252,244,.10);
  }
  .heroTop{display:flex;align-items:center;gap:10px;margin-bottom:12px;position:relative;z-index:1}
  .heroTop .badge{margin-bottom:0}
  .hlogo{
    width:44px;height:44px;border-radius:12px;background:#fff;padding:4px;
    box-shadow:0 3px 10px rgba(0,0,0,.22);flex:0 0 auto;
  }
  header.hero h1{color:#fdfbf3}
  header.hero .sub{color:#e6e9dd}
  header.hero .sub strong{color:#fbf6e3;border-bottom-color:rgba(251,246,227,.55)}
  header.hero .badge{background:rgba(251,246,227,.14);border-color:rgba(251,246,227,.34);color:#f6f0da}
  .heroNote{
    margin:9px 0 0;font-size:11.8px;font-weight:700;color:#f2ecd8;
    background:rgba(251,246,227,.12);border:1px solid rgba(251,246,227,.22);
    border-radius:999px;padding:5px 11px;display:inline-block;position:relative;z-index:1;
  }
  .flow{grid-template-columns:repeat(3,1fr) !important}
  .flow div{background:rgba(251,246,227,.12);border-color:rgba(251,246,227,.24);color:#f7f2e0}

  /* ---------- 카드 ---------- */
  .firstline{background:#fffcf4;border:1px solid #e3ddcb;border-left:5px solid #2e6247;color:#3b4a3c}
  .firstline b{color:#1f4330}
  .step{background:#fffdf7;border-color:#e7e1ce}
  .step-head .num{background:#eaf1e3 !important;color:#1f4330 !important}
  .mat{background:#fcfaf2;border-color:#e7e1ce}
  .mat.blogmat{background:linear-gradient(180deg,#fdfcf6,#faf7ee)}
  .mat .tag{background:#fffdf7;border-color:#2e6247;color:#1f4330}
  .mat .tag.w2{background:#eaf1e3}

  /* ---------- 버튼 ---------- */
  .mk-go{background:linear-gradient(135deg,#356b4c,#24492f 62%,#3c6a4e) !important;box-shadow:0 8px 20px rgba(31,61,43,.30) !important}
  .pv-copy{background:#24492f !important}
  .pv-copy.done{background:linear-gradient(180deg,#4f8a63,#2f6b4c) !important}
  .linkbtn{background:#2e6247 !important}

  /* ---------- 3단계 카톡 미리보기 ---------- */
  .chatwrap{background-image:linear-gradient(180deg,#cfd9cb,#c3cec0) !important}
  .chathead{color:#33452f !important}
  .chathead .ok{background:#e9f2e3 !important;color:#2f6b4c !important}
  .metaline{color:#3d4f3c !important}
  .tip{background:#fffcf4;border-color:#eadfc4}

  /* ---------- 안내·하단 ---------- */
  .privacy{border-left-color:#2e6247 !important}
  .privacy .ptitle{color:#1f4330 !important}
  footer{color:#6f7d6c}
  footer b{color:#1f4330}
  .fixednotice{background:rgba(31,61,43,.97) !important;color:#f3eedd !important;border-top:1px solid rgba(233,224,196,.28) !important}
  .whoami{background:#f2f7ee;border-color:#dce7d5;color:#1f4330}
  .wipe{background:#fffdf7 !important;border-color:#e3ddcb !important;color:#8a5b3f !important}
  .wipe:hover{background:#f7f2e6 !important}
  .pitem.on{background:#f2f7ee;color:#1f4330}
  .pitem.blog{background:#fbfaf3}
</style>
'''
s = s.replace('</head>', THEME + '</head>')

OUT.write_text(s, encoding='utf-8')
print('written', OUT, len(s), 'bytes')
left = [w for w in ('오천', 'ocheon', 'acu__vet', '다시 걷는', 'petmate_') if w in s]
print('leftover:', left)
