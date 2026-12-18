# 굿모닝펫 공용 디자인 시스템 (DESIGN_SYSTEM.md)

> 2026-12-18 · 달공학당 3주차 1부 '디자인 시스템' 적용본
> 이 문서는 **실제 화면 코드에서 뽑은 값**만 담았다. 새 페이지·리포트·안내물을 만드는 Claude·Muse·GPT·H는 만들기 전에 이 문서를 먼저 읽고, 아래 토큰·규격·금지 규칙을 그대로 따른다.
> 출처: `petmate-guide/assets/g-common.css` · `assets/g-common.js` · `g30n.html` · `ghn.html` · `index.html` · `goodmorningpet-home/index.html` · `preview-v3/v3.css` · `styles.css` · `docs/G-시리즈-공통-UI규칙.md` · `publish_check/check.sh` · 구글 문서 `굿모닝펫_AI_공용규칙`

---

## 0. 30초 요약 (에이전트 필독 10줄)

1. **브랜드 이름은 `굿모닝펫`** — 화면·제목·썸네일·문서에 저장소 이름 `petmate-guide`를 쓰지 않는다. `petmate-guide`는 주소 경로일 뿐이다.
2. **화면 계열은 세 가지** — ① G-시리즈(`petmate-guide`, `g-common.css`, 760px 카드형·모바일 퍼스트) ② 공식 홈페이지(`goodmorningpet-home`, 아이보리·브라운·세리프, 1200px) ③ 가이드 랜딩(`petmate-guide/index.html`, 민트).
3. **G-시리즈 새 페이지는 공통 CSS 한 벌을 그대로 쓴다** — `assets/g-common.css?v=…` + `assets/g-common.js?v=…` + 마지막에 `assets/g-tip.js?v=…` 한 줄.
4. **모바일 퍼스트** — `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, 390px 화면에서 가로 넘침 0을 실측한다.
5. **숫자는 토큰으로** — 카드 `border-radius: 20px`, 버튼 최소 높이 `48px`(`--tap`), 본문 폭 `760px`, 여백은 8·10·12·14·16·20·24·26px.
6. **문의는 전화 대신 카카오톡** — 공식 채널 `https://pf.kakao.com/_kLQSn`(카톡 goodpet). 보호자 안내에 전화번호를 적지 않는다(응급 협력병원만 예외).
7. **카톡 문구는 400자 이내** — 공백·이모지·링크 포함. 문단 사이 빈 줄 1줄, 앞뒤 따옴표 금지, 맨 끝은 `평생 주치의와 함께 스무 살까지`.
8. **OG 썸네일은 1200×630, 아이별 전용** — `body-ghn.png`·`og-g-net.png` 같은 공통·도식 이미지를 `og:image`로 쓰면 안 된다(발행 검수에서 차단).
9. **금지 표현** — 약사법·과장광고(완치·100%·보장·부작용 없음·특효), 약물 퀵·택배·배송, `노령`·`시니어` 나이 라벨, 한글 발음 코드(`간`·`겐`), 내부용 문구(수납·직원 지시·추후 보고).
10. **외부 발송·게시·결제·삭제·권한 변경은 사전 승인 없이 하지 않는다.** 없는 값은 만들지 않고 추정은 추정이라고 표시한다.

---

## 1. 화면 계열 — 어디에 무엇을 쓰는가

| 계열 | 저장소 · 대표 파일 | 쓰는 곳 | 기준 CSS | 본문 폭 | 톤 |
|---|---|---|---|---|---|
| **G-시리즈** | `petmate-guide/` · `g30n.html`, `ghn.html`, `gkn.html`, `net.html`, `care30.html`, `g/…` | 보호자 안내 도구·진료 도구·개별 아이 안내 페이지 | `assets/g-common.css` (+ `g-common.js`, `g-tip.js`) | 760px (모바일 퍼스트) | 하늘 `#2f86b5` + 핑크 `#e2567f`, 흰 카드 |
| **공식 홈페이지 (라이브)** | `goodmorningpet-home/index.html` (인라인 `<style>`), `visit.html`, `apply.html`, `vet-apply.html` | 분당 굿모닝펫 병원 소개·진료 신청 | `index.html` 안 `:root` | `min(1200px, 92%)` | 아이보리 `#F7F4EF` + 브라운 `#7C5B38` + GMP Serif |
| **홈페이지 새 미리보기** | `goodmorningpet-home/preview-v3/v3.css` (`preview-v3.html`은 리다이렉트) | 차기 홈 개편 검토용(`noindex`) | `v3.css` | 1200px | 네이비 `#1F2A37` + 스카이 `#7EC8E3` + 핑크 `#F6B8C8` |
| **홈페이지 초기 시안 (legacy)** | `goodmorningpet-home/styles.css` | 남아 있는 초기 시안 | `styles.css` | 1160px | 아이보리 `#F7F5F0` + 딥네이비 `#1E3A5F` + 민트 `#2D7A6E` |
| **가이드 랜딩** | `petmate-guide/index.html` | 동물병원 보호자 카톡 안내 1분 가이드 첫 화면 | 인라인 `<style>` `:root` | 820px | 민트 `#0f9d8f` |

- 새로 만드는 **보호자 안내·진료 도구·아이별 페이지는 G-시리즈**를 따른다. 홈페이지 개편은 `goodmorningpet-home`의 현재 `index.html` 토큰을 기준으로 한다.
- G-시리즈 페이지는 `<body data-code="G30N">` 처럼 코드를 달고, 상단 `#g-top`·푸터 `#g-footer`를 두고 `g-common.js`가 채우게 한다.

---

## 2. 색 토큰

### 2.1 G-시리즈 기본값(하늘 테마) — `assets/g-common.css` `:root`

| 토큰 | 값 | 쓰는 곳 |
|---|---|---|
| `--ink` | `#1d2a33` | 본문 제목·진한 글자 |
| `--ink-soft` | `#465a66` | 본문 문단 |
| `--muted` | `#71858f` | 보조 설명·캡션 |
| `--line` | `#e4eef3` | 구분선·테두리 |
| `--card` | `#ffffff` | 카드 배경 |
| `--bg` | `#f6fafc` | 페이지 배경 |
| `--brand` | `#2f86b5` | 주 버튼·활성·링크 |
| `--brand-d` | `#1f6f96` | 링크 글자·제목 강조 |
| `--accent` | `#e2567f` | 포인트(핑크) |
| `--accent-d` | `#c33f68` | 포인트 진한 글자 |
| `--soft` | `#eaf7fd` | 연한 하늘 배경 |
| `--soft2` | `#fdf3f7` | 연한 핑크 배경 |
| `--hero-a` / `--hero-b` | `#eaf7fd` / `#fdf3f7` | 히어로 그라데이션 시작·끝 |
| `--badge` | `#ffffff` | 칩·배지 바탕 |
| `--badge-line` | `#d6ecf7` | 칩·배지 테두리 |
| `--ok` | `#1f8a63` | 완료·정상 |
| `--warn` | `#b46a12` | 주의 |
| `--danger` | `#c0392b` | 오류·삭제 |
| `--radius` | `20px` | 카드 모서리 |
| `--shadow` | `0 1px 2px rgba(23,58,72,.05), 0 10px 28px rgba(23,58,72,.07)` | 카드 그림자 |
| `--tap` | `48px` | 버튼 최소 터치 높이 |

- 폰트 스택: `-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "맑은 고딕", "Noto Sans KR", "Segoe UI", Roboto, sans-serif` (웹폰트 없음 · 시스템 기본).
- 본문: `line-height: 1.62`, `word-break: keep-all`, `overflow-wrap: break-word`, `-webkit-font-smoothing: antialiased`.

### 2.2 테마 5종 — `html[data-theme]` 로 즉시 변경

| 테마 id | 이름 | `--brand` | `--brand-d` | `--accent` | `--bg` | `--soft` |
|---|---|---|---|---|---|---|
| `sky` (기본) | 하늘 | `#2f86b5` | `#1f6f96` | `#e2567f` | `#f6fafc` | `#eaf7fd` |
| `mint` | 민트 | `#17957f` | `#0d7462` | `#2f9e8f` | `#f6fbf9` | `#e9f8f4` |
| `pink` | 핑크 | `#d1527c` | `#b23a64` | `#e2567f` | `#fdf8fa` | `#fdeef4` |
| `navy` | 네이비 | `#1f4f77` | `#163c5c` | `#2c6b8f` | `#f7fafc` | `#eaf1f7` |
| `cream` | 크림 | `#a97c2f` | `#8a631f` | `#c08a3e` | `#fdfaf4` | `#fbf5e8` |

### 2.3 진하기 3단 — `html[data-tone]`

| tone | 이름 | 기본 하늘 테마에서 바뀌는 값 |
|---|---|---|
| `soft` | 흐리게 | `--ink #33424c` · `--brand #63a9cd` · `--bg #fbfdfe` |
| `normal` | 보통 (기본) | 없음 |
| `strong` | 진하게 | `--ink #101b23` · `--brand #1f78aa` · `--bg #eef6fb` |

- 테마·진하기는 ⚙ 세팅에서 `G.applyTheme(id)` / `G.applyTone(id)`으로만 바꾼다. **화면 코드에 hex를 직접 박지 않는다** (OG 이미지 생성기·인쇄 전용 규칙은 예외).

### 2.4 공식 홈페이지 (라이브 `index.html` 인라인 `:root`)

| 토큰 | 값 | 쓰는 곳 |
|---|---|---|
| `--ivory` | `#F7F4EF` | 바탕 |
| `--ivory-2` | `#EFEAE1` | 보조 바탕 |
| `--paper` | `#FFFFFF` | 카드·섹션 교차 |
| `--ink` | `#2B2623` | 본문 |
| `--ink-2` | `#1F1B18` | 진한 제목 |
| `--muted` | `#7A7065` | 보조 글자 |
| `--line` | `rgba(43,38,35,.12)` | 구분선 |
| `--brown` | `#7C5B38` | kicker·강조 |
| `--brown-2` | `#5F4426` | 진한 강조·공지 띠 |
| `--dark` | `#26211D` | 어두운 띠 |
| 공지 띠 | `linear-gradient(90deg,#43301D 0%,#5F4426 50%,#43301D 100%)` | 최상단 `notice` |
| `--head-h` | `64px` | 헤더 높이 |
| `--sbh` | `35px` (JS가 실측) | 공지 띠 높이 |

- 타이틀: `분당 굿모닝펫동물병원 | 스무 살까지, 함께 걷는 병원` · `theme-color #F7F4EF` · `og:image …/assets/img/og.jpg` (1200×630).

### 2.5 홈페이지 새 미리보기 — `preview-v3/v3.css` `:root`

| 토큰 | 값 | 토큰 | 값 |
|---|---|---|---|
| `--navy` / `--ink` | `#1F2A37` | `--sky-l` | `#EEF8FC` |
| `--slate` | `#4B5563` | `--sky-m` | `#D6EEF8` |
| `--muted` | `#6B7280` | `--pink` | `#F6B8C8` |
| `--sky` | `#7EC8E3` | `--pink-d` | `#E27D9B` |
| `--sky-d` | `#2C86AE` | `--rose` | `#C9466F` |
| `--sky-dd` | `#1E6E93` | `--rose-l` / `--rose-m` | `#FDF2F5` / `#FBE1E9` |
| `--kakao` / `--kakao-ink` | `#FEE500` / `#191600` | `--bg` / `--card` / `--line` | `#FFFDFB` / `#FFFFFF` / `#E7ECF1` |
| `--r` / `--r-s` | `20px` / `14px` | `--sh` | `0 10px 30px rgba(31,42,55,.08)` |
| `--w` | `1200px` | `--fs` | `18px` |

### 2.6 홈페이지 초기 시안 — `styles.css` `:root`

`--ivory #F7F5F0` · `--ivory-2 #EFEBE3` · `--ivory-3 #E6E0D5` · `--navy #1E3A5F` · `--navy-deep #16293F` · `--navy-ink #101F31` · `--mint #2D7A6E` · `--mint-soft #E3EEEA` · `--ink #1C232B` · `--muted #6C7480` · `--line #DCD6CB` · `--shell 1160px` · `--r 6px`
(핑크 테마 `html[data-theme="pink"]`은 `--pink #F6B8C8` · `--sky #7EC8E3` 계열로 덮어쓴다.)

### 2.7 가이드 랜딩 — `petmate-guide/index.html` `:root`

`--ink #1b2a2f` · `--ink-soft #4b6068` · `--muted #6b8087` · `--line #e2ebee` · `--mint #0f9d8f` · `--mint-d #0a7a6f` · `--mint-l #e6f7f4` · `--cream #fffaf2` · `--card #ffffff` · `--radius 18px`

### 2.8 색 역할 규칙

- `brand` = 누를 것·활성·링크 / `accent` = 포인트 강조 / `ok` = 완료·정상 / `warn` = 주의 / `danger` = 삭제·오류.
- 상태는 **색만으로 구분하지 않는다** — 글자(완료·주의 등)·아이콘▪를 함께 둔다.
- 버튼 글자 대비: `brand` 배경에는 흰 글자(`#fff`), `soft` 배경에는 `accent-d` 또는 `brand-d`.

---

## 3. 타이포그래피

### 3.1 G-시리즈 크기표

| 요소 | 크기 / 굵기 | 비고 |
|---|---|---|
| `body` | 16px 기준 · `line-height 1.62` | `word-break: keep-all` |
| `.page-hero h1` | 28px / 800 · `letter-spacing -.035em` | ≤380px에서 24px |
| `h2` | 18px / 800 · `-.02em` | `h2 small` 12px / 600 muted |
| `h3` | 14.5px / 800 `brand-d` | |
| `p` | 14.5px `ink-soft` | |
| `.small` / `.note` | 12.5px | note는 `muted` |
| `.big` (숫자 결과) | 26px / 900 `brand-d` | `tabular-nums` |
| `.btn` | 14px / 800 | |
| `.field label` / `.lbl` | 12px / 800 `ink-soft` | |
| `.code-chip` / `.eng-chip` | 12.5px / 900 `letter-spacing .14em` / 11.5px / 800 | 필수 pill |
| `.num` | 12.5px / 900 | 27×27 둥근 번호 |

### 3.2 홈페이지 타이포

- 제목 서체: `"GMP Serif"` 700/800 (`assets/fonts/gmp-serif-700.ttf` · `gmp-serif-800.ttf`), 대체 `"Nanum Myeongjo", "Noto Serif KR", Batang`.
- 본문 서체: `"Pretendard Variable", Pretendard, -apple-system, …`.
- `.sec-title`: `clamp(28px, 4vw, 42px)` / 800 · `line-height 1.28` · `letter-spacing -.01em`.
- `.sec-lede`: 16.5px `muted` · `line-height 1.85`.
- `.kicker` / `.eyebrow`: 13px / 600 · `letter-spacing .14em` · `brown` (preview-v3는 18px 배지·핑크 점).
- 라이브 홈은 `word-break: keep-all`을 쓰지 않으므로 긴 문장은 `br`·`nw`로 끊는다.
- preview-v3는 `"GMP Pretendard"`( `fonts/pretendard-gmp.woff2`) · `--fs 18px` · `line-height 1.7` · 제목 `text-wrap: balance`.

---

## 4. 레이아웃 · 간격 · 반응형

### 4.1 공통 head (모든 새 페이지 필수)

```html
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```

- G-시리즈 `theme-color`는 `#eaf6fb`. 홈페이지 라이브는 `#F7F4EF`, preview-v3는 `#7EC8E3`.

### 4.2 G-시리즈 골격

| 항목 | 값 |
|---|---|
| `.wrap` | `max-width: 760px; margin: 0 auto; padding: 0 16px 64px` |
| `.page-hero` | 좌우로 꽉 찬 띠: `margin: 0 -16px 18px; padding: 26px 20px 24px; border-radius: 0 0 26px 26px` |
| `.card` | `margin: 13px 0; padding: 20px 17px 18px; border-radius: var(--radius)` |
| 카드 간격 | 13px (카드 사이), 섹션 안 블록 8~14px |
| `.g-top` | `position: sticky; top: 0; height` 자연 높이, `padding 9px 14px`, blur 배경 |
| 터치 | `.btn { min-height: var(--tap) = 48px }`, 작은 칩은 `min-height 32px`까지 |
| 브레이크포인트 | `≤340px`(좁은 폰), `≤380px`(grid 1열), `≤520px`(상단 버튼 글자 숨김), `≥600px`(히어로 확대·hexmap 6열) |

### 4.3 홈페이지 골격

- 라이브: `.wrap { width: min(1200px, 92%); margin: 0 auto }`, `.sec { padding: 104px 0 }`, 공지 띠 `35px` 고정 + 헤더 `64px` 고정 → 섹션 `scroll-margin-top: calc(--sbh + --head-h + 6px)`.
- preview-v3: `.wrap { max-width: 1200px; padding: 0 20px }`, 헤더 `72px`, `.btn { min-height: 52px; padding: 0 24px; border-radius: 999px }`.

### 4.4 여백 규칙

- 여백은 `4·8·10·12·14·16·18·20·24·26px` 안에서 고른다 (실제 코드 값).
- 모바일 390px 화면에서 **가로 넘침 0**을 스크린샷으로 확인한 뒤 배포한다.

### 4.5 인쇄 (A4)

- G-시리즈 인쇄 페이지(`g30n`, `care30`, `krsl`, `tips`, `insurance`)는 `@media print`에서 `@page { size: A4 portrait; margin: 9mm }`(care30 8mm, krsl 8/9mm, insurance 10/12mm).
- 인쇄 시 `#g-top · .page-hero · .webnav · .philo · #g-footer · .btns · #g-toast · .g-nua`를 숨기고, `.card`는 그림자·테두리·여백·라운드를 없앤다. `print-color-adjust: exact`.
- 인쇄 머리 `.g3-printhead`: 아래선 `1.2pt solid #1f6f96`, 이름 13pt / 900.

---

## 5. 컴포넌트 규격 (G-시리즈)

### 5.1 상단 바 (`#g-top`, `g-common.js`가 그림)

- `position: sticky; z-index: 40; background: rgba(255,255,255,.92); backdrop-filter: blur(10px); border-bottom: 1px solid var(--line)`.
- 로고 `.g-logo` 32×32 · radius 10px · `linear-gradient(135deg, var(--soft), var(--soft2))`.
- 이름 `.g-brand .n` 13.5px / 800, 부제 `.s` 10.5px `muted`.
- 단추 `.g-icon-btn`: pill `999px`, 12px / 800, `padding 7px 11px`, 테두리 `--badge-line`.
- 포털 단추 `.g-portal`은 `--soft` 배경 + `--brand` 테두리로 눈에 띄게.
- `≤520px`: 세팅·지도 단추 글자 숨김, `≤340px`: 지도 단추 숨김.

### 5.2 히어로 (`.page-hero`)

- 배경: `radial-gradient` 2개 + `linear-gradient(180deg, var(--hero-a), var(--hero-b))`, 오른쪽 아래 점무늬.
- 맨 위 `.hero-top`: `.code-chip`(G · 30N 등) + `.eng-chip`(한글 이름).
- `h1` 28px, `.em`은 `accent-d`, 아래 `p` 14px `ink-soft`, `.marks span`은 반투명 흰 pill.

### 5.3 카드 (`.card`)

- `background: var(--card); border-radius: var(--radius); box-shadow: var(--shadow); padding: 20px 17px 18px; margin: 13px 0`.
- 테두리만 쓰는 카드: `.card.flat { box-shadow: none; border: 1px solid var(--line) }`.
- 카드 안 섹션 머리: `.sec-head` + `.num`(27×27, radius 9px, `linear-gradient(135deg, var(--soft), var(--soft2))`).

### 5.4 버튼

| 클래스 | 배경 | 글자 | 테두리 |
|---|---|---|---|
| `.btn.primary` | `linear-gradient(135deg, var(--soft), var(--soft2))` | `accent-d` | `badge-line` |
| `.btn.solid` | `var(--brand)` | `#fff` | `var(--brand)` + `0 6px 16px rgba(47,134,181,.18)` |
| `.btn.ghost` | `var(--bg)` | `brand-d` | `var(--line)` |
| `.btn.danger` | `#fff1f0` | `danger` | `#f4d6d2` |

- 공통: `display inline-flex`, `min-height 48px`, `padding 12px 14px`, `border-radius 13px`, `font 14px/800`, `gap 6px`. `:active { transform: scale(.985) }`. `:disabled { opacity .5 }`.
- 배치: `.btns`는 2열 그리드(`gap 8px`), `.wide`는 한 줄 전체. `.btnrow`는 줄바꿈 flex.
- 홈페이지 버튼: pill `border-radius 999px`. 라이브 `.btn-primary` `#2D7A6E`(→hover `#25685D`), `.btn-navy` `#1E3A5F`, `.btn-kakao` `#FEE500`/`#3A1D1D`. preview-v3 `.btn` 높이 52px·테두리 2px, `.btn-main` navy, `.btn-kakao` `#FEE500`, `.btn-sky` `#2C86AE`, `.btn-line` 흰 바탕 `#D6DEE6`.

### 5.5 폼

- `input, select, textarea`: `font-size 16px`(iOS 확대 방지), `padding 11px 12px`, `border-radius 11px`, `border 1px solid var(--line)`, 배경 `var(--bg)`.
- 포커스: `outline: 2px solid var(--badge-line); border-color: var(--brand)`.
- `.check`: `padding 9px 2px`, 점선 아래선, 체크박스 20×20 `accent-color: var(--brand)`, 체크하면 글자 `muted` + 삭선.
- `.seg button`: pill, `padding 8px 11px`, 12.5px/800, 선택 시 `--soft` 배경 + `--brand` 테두리.

### 5.6 표 (`.tbl`)

- `.tbl-wrap`: `border-radius 14px; border 1px solid var(--line); overflow-x auto`.
- `th·td`: `padding 9px 6px`, 가운데, 아래선 `var(--line)`. `thead th`는 `--soft` 배경 · `brand-d` · 12.5px/800. `tbody th`는 `#fbfdfe` · `muted` · 12px.

### 5.7 칩 · 배지 · 개수

- `.code-chip`, `.eng-chip`, `.pill`, `.chip-link`, `.count` 모두 pill(`999px`). `.count.over`는 `danger`.
- `.pill.ok`는 `#f1fbf6`/`#d5eddf`/`ok`, `.pill.bad`는 `#fff5f4`/`#f6d9d5`/`danger`.

### 5.8 콜아웃

| 종류 | 배경 | 테두리 | 글자 |
|---|---|---|---|
| `.callout` | `linear-gradient(180deg, var(--soft), #fff)` | `var(--badge-line)` | `ink-soft` |
| `.callout.warn` | `#fffbf3` | `#f3e3c6` | `#7a5a20` |
| `.callout.bad` | `#fff5f4` | `#f6d9d5` | `#7d3b33` |
| `.callout.ok` | `#f1fbf6` | `#d5eddf` | `#2b6350` |

### 5.9 툴팁 — `assets/g-tip.js` (모든 G-시리즈 공통 · 2026-12-16 확정)

- **한 줄 붙이면 끝**: `<script src="assets/g-tip.js?v=20261216e" defer></script>` (푸터 앞). 페이지마다 손으로 `title`을 달지 않는다.
- 문장 규칙: **무엇인지 먼저, 이어서 누르면 어떻게 되는지** — `…입니다 — 누르면 …합니다`. 40자 안쪽. 되돌릴 수 없는 일(지우기·초기화)은 그 사실을 꼭 적는다.
- 엉뚱한 설명 방지 3규칙: ① 안에 단추·링크가 있는 묶음 칸에는 설명을 달지 않는다 ② 코드·사진·읽기·체험 같은 낱말로 설명을 만들 때는 그 요소의 글자가 짧을 때만 ③ 묶음 머리 단추는 `… — 누르면 이 묶음을 펼치거나 접습니다`로 통일.
- 더 정확한 설명은 `<button data-tip="…">`, 끄려면 `data-tip="none"`.

### 5.10 긴 내용은 단추로 펼친다

- 문의·코멘트·기록은 카드에 그대로 펼치지 않는다. 카드에는 이름·배지·다음 예약·한 줄 요약만 보이고, 원문·근거·사진은 `📩 문의 내용 보기`를 누르면 열린다. 답변 완료 기록은 지우지 않고 접는다.

### 5.11 마스코트 누아 카드 (`.g-nua`, `g-common.js` 자동)

- 푸터 바로 위. 72×72 영상 액자(radius 22px), `linear-gradient(135deg,#f7fcfe,#eaf6fb 58%,#f6fbf4)`, 테두리 `#d9ecf5`, 링크는 병원 카톡(`GOODPET_KAKAO`). 인쇄에서는 숨김.

### 5.12 푸터 (`#g-footer`, `g-common.js` 자동)

1. `굿모닝펫동물병원 · G-시리즈 A부터 Z까지 그물망`
2. `.mentor` — `유희진 진심경영멘토`
3. `.g-slogan` — `보호자도, 원장님도, 근무자도, 아이도 행복해지는 굿모닝펫의 G-시리즈`
4. `직원도 편하고 · 보호자도 편하고 · 병원에도 좋은 · 아이 건강에 도움되는 평생 주치의 시스템`
5. 포털 링크(`net.html`) · `G = Goodmorningpet · A부터 Z까지 = 26개 연결 · N = Net(그물망)`

- 타 병원 모드에서도 이 슬로건은 그대로 노출된다.

### 5.13 홈페이지 컴포넌트 (라이브)

- `.notice`(최상단 고정 띠) → `.site-head`(64px, blur, 스크롤 시 테두리) → `.hero` → `.sec`·`.sec-alt` 번갈아 → `.letter-band` → `.contact-band` → `.site-foot`.
- `.eyebrow`(11.5px·`letter-spacing .22em`·민트/브라운) → `.sec-title`(세리프) → `.sec-lede`.
- `.ncard`(소식 카드), `.nua`(누아 카드), `.qbar`(모바일 하단 고정 3버튼: 카카오톡 문의·진료 신청·오시는 길).

---

## 6. 카톡 공유 기준 · 문구 규격

### 6.1 규격

- **400자 이내** — 공백·이모지·링크 포함. 발송 전 실제 글자 수를 센다(`g-common.js` `msgKit` 기본 `limit: 400`, 넘으면 `count.over` 빨강).
- **문단 사이 빈 줄 1줄** — 400자에 맞출 때도 빈 줄은 빼지 않고 문장·수식어를 줄인다.
- **앞뒤 따옴표 금지** — 큰따옴표(`"`)는 문안 어디에도 쓰지 않는다.
- `■` 로 항목을 구분하고, 맨 끝은 `평생 주치의와 함께 스무 살까지`로 맺는다.
- 첫 줄은 `[굿모닝펫]` 말머리 없이 핵심부터. 인사·아이 이름 3회 이상 반복·`원장님입니다`류 직함 금지.
- **링크 순서**(2026-12-11 확정): 아이별 건강관리표(GHN 개인 링크) → 원장님 건강관리법 → 병원 안내 → 외부 기사 1건.
- 긴 주소는 `is.gd`로 줄인다. 링크마다 실제로 열리고(`HTTP 200`) 알맞은 내용(축종·아이)이 뜨는지 확인한다.
- GHN 링크는 `/staff`에서 발급한 아이별 개인 링크(`/p/…`)만. 공용 주소·`#guardian=` 해시 주소 금지.
- 주간 안부는 300자 안팎·12줄 이내, 첫머리 `🌸`.

### 6.2 금지어 · 금지 표현 (실제 공용규칙에서)

| 금지 | 대신 |
|---|---|
| 큰따옴표(`"`) | 쓰지 않는다 |
| `[굿모닝펫]` 말머리 | 첫 줄에 내용부터 |
| `원장님입니다` 류 직함 | 자연스러운 문장 |
| `드시고` | `먹고 나서` |
| `마취 하` | `FMT 장내 처치 받느라` 등 순화 |
| `오늘`·`어제` | `이번에`·`다녀가신` (시점 중립) |
| 약물 `퀵`·`택배`·`배송` | 수의사법상 금지 — 쓰지 않는다 |
| 완치·100%·보장·부작용 없음·특효 | 약사법·과장광고 금지 |
| `노령`·`시니어` | 나이 라벨을 쓰지 않는다 |
| `petmate-guide` | `굿모닝펫` |
| `간`·`겐`·`진`·`젠` (코드 한글 발음) | `GAN`·`GBN`처럼 알파벳 그대로 |
| 내부용 문구(수납·직원 지시·`추후 보고` 등) | 보호자 문구에서 뺀다 |
| 조제약 성분명 임의 추가 | 성분명 없이 효능·처방 일수만 (원무과 요청) |
| 아이 이름만으로 환자 매칭 | 반드시 **아이 이름 + 보호자명** 두 항목 일치 |
| 고양이에게 `강아지` 칼럼·링크 | 축종 확인 후 고양이/`반려동물` 칼럼만 |
| 원문에 없는 추측·상비약 소진일 | 쓰지 않는다. `확인 불가`로 표시 |

### 6.3 필수 문구

- 보호자 칭찬 한 줄 (정기검진·예방약·홈케어·경과 관찰을 챙긴 점).
- 검사 아이: `검사받느라 수고했다`는 위로 한 줄.
- 비대기 예약은 `비대기`라고만 쓰지 말고 `비예약대기(8시반~10시반 현장접수하고 대기가 필요합니다)`로 쓴다.
- 예약 안내: `약 복용 후 내원이 필요합니다`. 키오스크 안내: `원외(365일 24시간)`, 링크는 단독 줄.

---

## 7. OG 썸네일(카톡 미리보기) 규격

### 7.1 크기 · 파일

- **1200 × 630** (1.91:1), PNG(사진은 JPG 허용), 1장당 가볍게.
- G-시리즈 공용: `assets/og-*.png` (예: `og-g30n.png`, `og-g30n-haneul.png`, `og-g-net.png`, `og-gvn.png`).
- 개별 GHN 래퍼: `assets/img/ghn_og/{slug}.png` (예: `1217-15a20608.png`), 래퍼 파일은 `g/1217-*.html`.
- 홈페이지: `assets/img/og.jpg` (1200×630).

### 7.2 안전영역 (잘림 방지)

- 생성기 `work/ghn_og/build_ghn_og.py` 기준: 캔버스 1200×630, 바깥 여백 **좌우 80px · 위 58px · 아래 50px**, 왼쪽 글 영역 720px, 오른쪽 그림 영역 ~320px, 맨 위 9px 브랜드 그라데이션 띠.
- **중요 글자(아이 이름·일시·핵심 한 줄)는 좌우 80px 안쪽, 위 58px·아래 50px 안쪽에 둔다.** 카톡이 모서리를 둥글게 자르거나 비율을 바꿔도 글자가 잘리지 않게.
- 아이 이름 82px / 800 (해당 생성기 기준) 처럼 가장 크게, 한 줄 3개 이상 쌓지 않는다.
- 배경은 `linear-gradient(168deg,#ffffff 0%,#f1fafd 54%,#eaf6fb 100%)`에 하늘·복숭아 radial 두 개. 글자 `#0c3d4c`·`#12414f`, 강조 띠 `--brand #2f86b5`.
- 여백 확인 시 실제 PNG를 열어(read_file) 글자 잘림이 없는지 눈으로 검수한다.

### 7.3 필수 메타 (모든 공유 페이지)

```html
<meta property="og:type" content="website">
<meta property="og:site_name" content="굿모닝펫동물병원">
<meta property="og:title" content="… | 굿모닝펫동물병원">
<meta property="og:description" content="…">
<meta property="og:url" content="https://t01051327575-bit.github.io/petmate-guide/…">
<meta property="og:image" content="https://t01051327575-bit.github.io/petmate-guide/assets/…png?v=YYYYMMDDx">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:type" content="image/png">
<meta property="og:image:alt" content="…">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="…">
<meta name="twitter:description" content="…">
<meta name="twitter:image" content="https://…/assets/…png?v=YYYYMMDDx">
```

- **아이별 카톡 썸네일·제목은 공통 이미지 대신 전용 이미지·개별 링크로 분리**(2026-12-17 확정). `og:title`에도 아이 이름을 넣는다.
- **금지**: `assets/ghn/body-ghn.png`(흑백 도식)와 `assets/og-g-net.png`(공통 그물망)을 `g/*.html`의 `og:image`로 쓰는 것. `publish_check/check.sh`의 `OG_FALLBACK_IMAGE` 검사가 막는다. 새 래퍼를 만들면 반드시 맞춤 썸네일을 먼저 만든다.
- 이미지를 바꾸면 `?v=YYYYMMDDx`를 올려 카톡 캐시를 끊고, 링크를 새로 발급할지는 `is.gd` 캐시까지 보고 판단한다.
- 썸네일이 바뀌면 실제 PNG를 열어 확인하고, 링크는 `curl -sIL` 로 200을 확인한다.

---

## 8. 브랜드 문구 · 링크

### 8.1 이름 표기

- 공식: `굿모닝펫동물병원`, `분당 굿모닝펫동물병원`. G-시리즈 묶음은 `굿모닝펫 G-시리즈`, `굿모닝펫 A~Z 그물망 시리즈`.
- 원장님: `장봉환 대표원장`(공식 홈) · `장봉환 원장님`(내부·G-시리즈). 부원장님: `유희진 부원장님`, 서명 `유희진 진심경영멘토`.
- **`petmate-guide`·`펫메이트`를 우리 것을 부르는 이름으로 쓰지 않는다.** 저장소 경로·URL에만 나온다.

### 8.2 문의 · 링크

- 공식 카카오톡 채널: `https://pf.kakao.com/_kLQSn` (카톡 goodpet). 보호자 안내·문의는 **전화번호 대신 이 채널**로 연결한다.
- G-시리즈 `GOODPET_KAKAO`(누아 카드·g-common.js): `https://qr.kakao.com/talk/tnuityRjiEmc4cKmYpckF60vx_A-` — 채널 1:1 채팅 직행 딥링크.
- 네이버 톡톡: `https://talk.naver.com/WA91S63`. 네이버 지도: `https://map.naver.com/p/entry/place/11570703`.
- 문의 문구 기본값: `카톡 goodpet · 네이버 톡톡` (`g-common.js` `CONTACT`).
- 전화번호는 보호자 안내에 쓰지 않는다. **예외**: 응급 시 협력병원 `서현 해마루이차진료동물병원 031-781-2992` (24시간). 홈페이지 푸터의 `운영·참관·협업 문의 010-5132-7575`는 운영 전용으로만 둔다.
- 주소: `경기도 성남시 분당구 정자일로 55, 분당두산위브 108동 1층 110호 (금곡동)`.
- 슬로건: `평생 주치의와 함께 스무 살까지` · G-푸터 `보호자도, 원장님도, 근무자도, 아이도 행복해지는 굿모닝펫의 G-시리즈` · 기본 문구 `since 2003 · 평생 주치의`.
- G-시리즈 26종 코드는 알파벳 그대로 읽고 쓴다: `GAN` `GBN` `GCN` `GDN` `GEN` `GFN` `GGN` `GHN` `GIN` `GJN` `GKN` `GLN` `GMN` `GNN` `GON` `GPN` `GQN` `GRN` `GSN` `GTN` `GUN` `GVN` `GWN` `GXN` `GYN` `GZN`.

---

## 9. 새 페이지 · 리포트를 만들 때 체크리스트

- [ ] 어느 계열인지 정했다 (G-시리즈 / 홈페이지 / 가이드 랜딩). G-시리즈면 `assets/g-common.css?v=…`를 그대로 쓴다.
- [ ] `<head>`에 charset·viewport·title·description·theme-color·OG 14줄(§7.3)을 넣었다.
- [ ] `og:image`는 **1200×630 아이별 맞춤**이고 `body-ghn.png`·`og-g-net.png`이 아니다.
- [ ] 페이지 끝에 `g-common.js?v=…`와 `g-tip.js?v=…` 한 줄을 넣었다.
- [ ] 새 배지·단추 설명을 `g-tip.js` 사전 또는 `data-tip`으로 넣었고, 묶음 칸에는 달지 않았다.
- [ ] 긴 문의·코멘트는 단추(`📩`) 뒤에 접었다.
- [ ] 390px 화면에서 가로 넘침 0을 스크린샷으로 확인했다.
- [ ] 카톡 문구가 있으면 400자 이내·빈 줄 1줄·따옴표 없음·금지어 0건·링크 200을 실측했다.
- [ ] 전화번호 대신 카카오톡 채널(`https://pf.kakao.com/_kLQSn`)로 연결했다.
- [ ] 이름 표기가 `굿모닝펫`이고 `petmate-guide`가 화면 글에 없다.
- [ ] `publish_check/check.sh`(또는 같은 점검)를 통과하고, 라이브에서 연 뒤 확인했다.
- [ ] 커밋 메시지에 무엇을·왜 바꿨는지 한 줄로 남기고 `main`에 푸시했다.

---

## 10. 파일 지도

| 파일 | 역할 |
|---|---|
| `petmate-guide/assets/g-common.css` | G-시리즈 토큰·카드·버튼·폼·표·푸터·누아 카드·테마/진하기 |
| `petmate-guide/assets/g-common.js` | 병원 설정·테마 적용·상단/푸터·카톡 400자 키트·is.gd·그물망 |
| `petmate-guide/assets/g-tip.js` | 공통 툴팁 사전·자동 부착 |
| `petmate-guide/docs/G-시리즈-공통-UI규칙.md` | 툴팁·접기·체크리스트 (UI 규칙 원문) |
| `petmate-guide/docs/G-시리즈-26종-정리.md` | 26종 코드·역할·키워드 |
| `petmate-guide/g30n.html` | G-30N 하루 투약·보조제 (히어로·인쇄 머리·아이별 OG 예시) |
| `petmate-guide/ghn.html` | GHN 내원 전 건강관리표 (보호자 화면·파스텔 카드) |
| `petmate-guide/index.html` | 가이드 랜딩(민트 팔레트) |
| `petmate-guide/g/{slug}.html` | 아이별 맞춤 OG 래퍼 (예: `g/1217-…html`) |
| `work/ghn_og/build_ghn_og.py` | 1200×630 맞춤 썸네일 생성기(여백·색·서체 기준) |
| `goodmorningpet-home/index.html` | 공식 홈페이지 라이브(인라인 토큰·아이보리·브라운·GMP Serif) |
| `goodmorningpet-home/preview-v3/v3.css` · `preview-v3.html` | 새 홈 미리보기(네이비·스카이·핑크, 1200px) |
| `goodmorningpet-home/styles.css` | 초기 시안(legacy) |
| `publish_check/check.sh` · `rules.json` | 배포 전 금지 썸네일·문구 검사 |

---

*이 문서가 바뀌면(예: 테마 추가, 버튼 규격 변경) 새 페이지보다 이 문서를 먼저 고친다. 기준일 2026-12-18.*
