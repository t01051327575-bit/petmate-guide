# 타병원 배포 페이지 사용량 카운터 (2026-12-08)

타 병원에 나눠 드린 `petmate-guide` 페이지가 **실제로 얼마나 쓰이는지** 알기 위한 장치다.
페이지를 열 때·안내문을 만들 때·문구를 복사할 때 — 이 세 가지만 숫자로 센다.

## 무엇을 기록하나

| 기록하는 것 | 기록하지 않는 것 |
|---|---|
| 접수시각(한국시간) · 페이지코드 · 이벤트(`open`/`generate`/`copy`) · 비고(`test`) | 환자 이름, 보호자 연락처, 입력한 진료 메모, IP, 기기정보 — **아무것도** |

페이지가 서버로 보내는 값은 `p`(페이지코드)·`e`(이벤트)·`t`(비고) 세 글자뿐이다.
전송은 `navigator.sendBeacon` → 안 되면 `fetch(no-cors, keepalive)` → 안 되면 1px 이미지 순서로 조용히 하고,
모두 실패해도 페이지 기능에는 영향이 없다(전부 try/catch, 화면 표시 없음).

## 세는 시점

| 이벤트 | 세는 때 | 중복 방지 |
|---|---|---|
| `open` | 페이지가 열렸을 때 | `sessionStorage` — 한 방문에 한 번 |
| `generate` | 「문구 만들기」를 눌러 결과가 실제로 나왔을 때 / 결과 칸이 비었다가 채워졌을 때(자동 생성 페이지) | 같은 이벤트 3초 |
| `copy` | 브라우저 복사가 **성공**했을 때(`clipboard.writeText`·`execCommand('copy')`) | 같은 이벤트 1.2초 |

## 구성 파일

| 요소 | 값 |
|---|---|
| 구글 시트 | `📊 굿모닝펫 타병원 페이지 사용량` — `https://docs.google.com/spreadsheets/d/1b8o68R5O61BrRyCkkkpdcAXeZEeBX2HwEHeIprrJ908/edit` |
| 시트 ID | `1b8o68R5O61BrRyCkkkpdcAXeZEeBX2HwEHeIprrJ908` |
| 탭 | `로그`(원본) · `요약`(타병원 페이지별 COUNTIFS) · `우리병원_요약`(원장님·원무과·진료검사과·G-시리즈 COUNTIFS) |
| 서버(Apps Script) | `docs/usage-counter-server.gs` — 프로젝트 `타병원 페이지 사용량 카운터` |
| 웹앱 URL | `https://script.google.com/macros/s/AKfycbwVNtk90J-EPbiPrAKkj-B1SQPJ8IQvm6C7IUkk4TV579iFrcoc4fly6NUKgvGXYm2R/exec` |
| 클라이언트 | `assets/g-counter.js` (모든 페이지 공통 1개) |

## 페이지별 코드 (`data-page`)

| 페이지 | 파일 | 코드 |
|---|---|---|
| 오천 | `ocheon.html` | `ocheon` |
| 블루베어 | `bluebear.html` | `bluebear` |
| 보성 | `boseong.html` | `boseong` |
| 바오밥 | `baobab.html` | `baobab` |
| 범용 안내문 | `universal.html` | `universal` |
| GAN 매입 정산 | `purchase-universal.html` | `gan` |
| GLN 재고 | `inventory-universal.html` | `gln` |

## 우리 병원 페이지 코드 (2026-12-08 추가)

우리 병원에서 쓰는 `GCN`(진료보드)과 `G-시리즈` 페이지도 같은 서버·같은 시트에 쌓는다.
시트의 `우리병원_요약` 탭이 이 코드들을 화면별로 센다.

| 화면 | 파일 | 코드 |
|---|---|---|
| GCN · 원장님 | `Gcn/site/index.html` | `gcn_director` |
| GCN · 원무과 | `Gcn/site/gcnD.html` | `gcn_desk` |
| GCN · 진료검사과 | `Gcn/site/gcnL.html` | `gcn_lab` |
| GCN · 통합본 | `Gcn/site/gcnU.html` | `gcn_all` |
| GCN · 혹모음 | `Gcn/site/lumps.html` | `gcn_lumps` |
| GAN 사입·정산 계산기 | `gan.html` | `gan_calc` |
| GLN 라벨·재고 | `gln.html` | `gln_label` |
| GBN 미용 | `gbn.html` | `gbn` |
| GCN 안내 | `gcn.html` | `gcn` |
| GDN 검사 해설 | `gdn.html` | `gdn` |
| GEN·GFN·GHN·GIN·GJN·GKN | 각 파일 | 파일 앞 글자 그대로 (`gen` … `gkn`) |
| GMN·GNN·GON·GPN·GQN·GRN·GTN·GUN·GVN·GWN·GXN·GYN·GZN | 각 파일 | 파일 앞 글자 그대로 (`gmn` … `gzn`) |
| 조제 care 30 | `care30.html` | `care30` |
| 26칸 벌집 포털 | `net.html` | `net` |
| 미용 전 건강관리표 | `groom.html` | `groom` |
| 2026 이용가이드 | `welcome.html` | `ggn` |
| 재구매 안내 | `rebuy.html` | `gsn_rebuy` |
| 재구매 수첩 | `order.html` | `gsn_order` |
| 26종 실전 팁 | `tips.html` | `tips` |
| 진심경영 멘토 | `goodmorningpet-home/mentor.html` | `mentor` |

> `gan`·`gln`은 이미 `purchase-universal.html`·`inventory-universal.html`(앱 본체)이 쓰고 있어서,
> 안내용 `gan.html`·`gln.html`은 `gan_calc`·`gln_label`로 따로 센다(같은 이름으로 두면 두 화면이 한 줄로 합쳐진다).
> GCN은 파일명이 `gcnD`(D=데스크=원무과)·`gcnL`(L=랩=진료검사과)이라 페이지 제목 그대로 코드를 맞췄다.
> 카운터 파일은 세 저장소에 같은 한 개를 둔다 — `petmate-guide/assets/g-counter.js` · `Gcn/site/assets/g-counter.js` · `goodmorningpet-home/assets/g-counter.js`.

## `우리병원_요약` 탭 (2026-12-08 추가)

`요약` 탭이 타병원 7종만 세는 것과 달리, `우리병원_요약` 탭은 위 표의 37개 코드를
`구분`(GCN/G-시리즈/공용) · `화면` · `코드` · 열림·생성·복사(누적) · 마지막 사용 · 오늘 3개로 한 표에 보여 준다.
맨 아래에는 우리 병원 페이지만 모은 `일자별(최근 7일)`이 있다.

수식은 두 가지를 피해서 짰다(이 시트는 로케일이 ko_KR이라 아래 둘 다 안 먹는다).

| 피한 것 | 이유 | 대신 쓰는 것 |
|---|---|---|
| `COUNTIFS(…, TEXT(TODAY(),"yyyy-mm-dd")&"*")` | ko_KR 로케일에서는 `*`가 와일드카드로 동작하지 않아 항상 0 | `SUMPRODUCT((LEFT(로그!$A$2:$A,10)=TEXT(TODAY(),"yyyy-mm-dd"))*…)` |
| `LOOKUP(2,1/(로그!$B:$B=$B6),로그!$A:$A)` | 정렬되지 않은 배열이라 `#N/A` | `INDEX(로그!$A:$A,MAX(INDEX((로그!$B$2:$B=$C6)*ROW(로그!$B$2:$B),0)))` (없으면 빈칸) |

- 영역은 `$B$2:$B`처럼 끝을 열어 둔다 — `$B$2:$B$5000`처럼 시트 행 수(1,001행)를 넘는 범위를 `ROW()`와 곱하면 크기가 맞지 않아 `#REF!`가 난다.
- `로그` 탭의 접수시각은 글자와 날짜가 섞여 들어간다(웹앱이 appendRow로 넣은 줄은 시트가 날짜로 바꾼다). 위 수식은 둘 다 처리한다.
- 탭을 다시 만들려면 Apps Script 편집기에서 `setupOurSheet()`를 실행한다(수식·서식이 같은 모양으로 다시 만들어진다).

## 붙이는 법 / 고치는 법

각 HTML의 `</body>` 바로 앞 한 줄:

```html
<script src="assets/g-counter.js?v=20261208c" data-page="ocheon"></script>
```

- 새 페이지에 붙일 때: 위 한 줄만 추가하고 코드(`data-page`)를 정한다.
- 세는 버튼이 다르면 `assets/g-counter.js`의 `GEN_BTNS`·`OUTS` 목록에 셀렉터를 더한다.
- 서버 코드를 고쳤을 때: Apps Script 편집기에 `docs/usage-counter-server.gs` 내용을 붙이고 **배포 → 배포 관리 → 수정 → 새 버전**으로 다시 배포한다(웹앱 주소는 그대로).
- 캐시: `?v=20261208c` 숫자를 올려야 각 병원 브라우저가 새 파일을 받는다.
- 점검: 페이지 주소 뒤에 `?gcnt=test`를 붙여 열면 그 방문은 비고 칸에 `test`로 남고 **요약 숫자에서는 빠진다**(로그 탭에는 증거로 남는다).
