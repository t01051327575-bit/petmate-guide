/** =====================================================================
 *  📊 타병원 배포 페이지 사용량 카운터 — 서버(Apps Script 웹앱)
 *  만든 날: 2026-12-08 / 유희진 부원장님 요청
 *
 *  기록하는 것:  접수시각(한국시간) | 페이지코드 | 이벤트(open/generate/copy) | 비고(test)
 *  기록하지 않는 것: 환자 이름·보호자 연락처·입력한 진료 메모·IP·기기정보 — 아무것도.
 *  페이지가 보내는 값은 p(페이지코드)·e(이벤트)·t(비고) 세 글자뿐이다.
 *
 *  배포: 배포 → 새 배포 → 유형 '웹 앱' / 실행 '나' / 액세스 '모든 사용자'
 *        → 배포 후 나오는 /exec 주소를 assets/g-counter.js 의 ENDPOINT 에 넣는다.
 *  이 파일이 배포본과 같아야 한다.
 *  ===================================================================== */
var SHEET_ID = '1b8o68R5O61BrRyCkkkpdcAXeZEeBX2HwEHeIprrJ908';
var LOG_TAB  = '로그';
var ALLOWED_EVENTS = ['open', 'generate', 'copy'];
var MAX_PER_MIN_PER_PAGE = 90;   // 같은 페이지가 1분에 90건을 넘기면 버린다(오작동·도배 방지)

function doGet(e) {
  return handleUsage(e);
}
function doPost(e) {
  return handleUsage(e);
}

function handleUsage(e) {
  try {
    var q = (e && e.parameter) ? e.parameter : {};
    var page = clean(q.p || q.page || '', 20).toLowerCase();
    if (!page) page = 'unknown';
    var ev = clean(q.e || q.event || '', 12).toLowerCase();
    if (ALLOWED_EVENTS.indexOf(ev) < 0) ev = 'etc';
    var tag = clean(q.t || q.tag || '', 12);   // 테스트 행이면 'test'

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var ss = SpreadsheetApp.openById(SHEET_ID);
      var sh = ss.getSheetByName(LOG_TAB);
      if (!sh) sh = ss.insertSheet(LOG_TAB);

      if (overRate(sh, page)) {
        return out('skip:rate');
      }
      var now = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss');
      sh.appendRow([now, page, ev, tag]);
    } finally {
      lock.releaseLock();
    }
    return out('ok');
  } catch (err) {
    return out('err:' + err);
  }
}

/** 페이지코드만 쓰고, 숫자·영문·밑줄·붙임표·한글 외에는 버린다. */
function clean(v, max) {
  return String(v == null ? '' : v).replace(/[^0-9A-Za-z_\-가-힣]/g, '').slice(0, max);
}

/** 같은 페이지 최근 1분 기록 수가 상한을 넘으면 true */
function overRate(sh, page) {
  var last = sh.getLastRow();
  if (last < 2) return false;
  var start = Math.max(2, last - 200);
  var rows = sh.getRange(start, 1, last - start + 1, 3).getValues();
  var cut = new Date().getTime() - 60 * 1000;
  var n = 0;
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][1]) !== page) continue;
    var d = parseKst(rows[i][0]);
    if (d && d.getTime() >= cut) n++;
  }
  return n >= MAX_PER_MIN_PER_PAGE;
}

function parseKst(v) {
  if (v instanceof Date) return v;
  var s = String(v);
  var m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]));
}

function out(msg) {
  return ContentService.createTextOutput(msg).setMimeType(ContentService.MimeType.TEXT);
}

/** 편집기에서 손으로 한 번 돌려 보는 점검용 — 실제 한 줄이 들어가는지 확인한다. */
function testAppend() {
  var res = handleUsage({ parameter: { p: 'ocheon', e: 'open', t: 'test' } });
  Logger.log(res.getContent());
}

/* =====================================================================
 *  setupSheet() — 시트 모양을 한 번만 잡아 주는 함수
 *  편집기에서 이 함수를 골라 '실행'하면 로그 탭 머리글·서식과 요약 탭이 만들어진다.
 *  (여러 번 실행해도 같은 모양이 되도록 되어 있다)
 *  ===================================================================== */
var PAGES = [
  ['오천', 'ocheon'],
  ['블루베어', 'bluebear'],
  ['보성', 'boseong'],
  ['바오밥', 'baobab'],
  ['범용 안내문', 'universal'],
  ['GAN 매입 정산', 'gan'],
  ['GLN 재고', 'gln']
];

function setupSheet() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  ss.setSpreadsheetTimeZone('Asia/Seoul');   // NOW()·TODAY()가 한국시간으로 계산되게
  var log = ss.getSheetByName(LOG_TAB);
  if (!log) log = ss.insertSheet(LOG_TAB);

  /* ── 로그 탭: 머리글 4칸 + 시각을 글자로 고정 ─────────────── */
  if (String(log.getRange(1, 1).getValue()) !== '접수시각') {
    log.insertRowBefore(1);
    log.getRange(1, 1, 1, 4).setValues([['접수시각', '페이지코드', '이벤트', '비고']]);
  }
  log.getRange(1, 1, 1, 4).setFontWeight('bold').setBackground('#eef3ff');
  log.setFrozenRows(1);

  /* 접수시각은 글자로 둔다(시트가 날짜로 바꾸면 '2026-12-08*' 검색이 안 된다) */
  var last = log.getLastRow();
  log.getRange(2, 1, Math.max(last - 1, 1), 1).setNumberFormat('@');
  if (last > 1) {
    var col = log.getRange(2, 1, last - 1, 1).getValues();
    for (var i = 0; i < col.length; i++) {
      var v = col[i][0];
      if (v instanceof Date) {
        col[i][0] = Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss');
      }
    }
    log.getRange(2, 1, last - 1, 1).setValues(col);
  }
  log.getRange(1, 1, 1, 4).setHorizontalAlignment('left');
  try { log.autoResizeColumns(1, 4); } catch (e) {}

  /* 수식 도우미 — 점검용(test) 줄은 모든 숫자에서 뺀다.
     · "*" 와일드카드는 국내(ko_KR) 로케일에서 안 먹어서 '오늘'은 SUMPRODUCT+LEFT로 센다.
     · LOOKUP(2,1/(…)) 트릭은 이 시트에서 #N/A가 나서 '마지막 사용'은 INDEX/MAX로 센다. */
  function cnt(r, ev) {
    return '=COUNTIFS(로그!$B:$B,$B' + r + ',로그!$C:$C,"' + ev + '",로그!$D:$D,"<>test")';
  }
  function lastUsed(r) {
    return '=IF(COUNTIFS(로그!$B:$B,$B' + r + ',로그!$D:$D,"<>test")=0,"",' +
      'INDEX(로그!$A:$A,MAX(INDEX((로그!$B$2:$B=$B' + r + ')*(로그!$D$2:$D<>"test")*ROW(로그!$B$2:$B),0))))';
  }
  function todayCnt(r, ev) {
    return '=SUMPRODUCT((LEFT(로그!$A$2:$A,10)=TEXT(TODAY(),"yyyy-mm-dd"))*(로그!$B$2:$B=$B' + r +
      ')*(로그!$C$2:$C="' + ev + '")*(로그!$D$2:$D<>"test"))';
  }
  function dayCnt(rr, ev) {
    return '=SUMPRODUCT((LEFT(로그!$A$2:$A,10)=$A' + rr + ')*(로그!$C$2:$C="' + ev +
      '")*(로그!$D$2:$D<>"test")*ISNUMBER(MATCH(로그!$B$2:$B,$B$6:$B$12,0)))';
  }

  /* ── 요약 탭 ──────────────────────────────────────────── */
  var sum = ss.getSheetByName('요약') || ss.insertSheet('요약');
  sum.clear();
  sum.getRange('A1').setValue('📊 타병원 배포 페이지 사용량 — 페이지별 요약').setFontWeight('bold').setFontSize(14);
  sum.getRange('A2').setValue('원자료는 아래 로그 탭입니다. 숫자는 시트를 열 때마다 자동으로 다시 계산됩니다.');
  sum.getRange('A3').setValue('=\"마지막 갱신: \"&TEXT(NOW(),\"yyyy-mm-dd hh:mm\")');

  sum.getRange('A5:I5').setFontWeight('bold').setBackground('#eef3ff');
  sum.getRange('A5:I5').setValues([['페이지', '코드', '열림(누적)', '생성(누적)', '복사(누적)', '마지막 사용', '열림(오늘)', '생성(오늘)', '복사(오늘)']]);

  for (var r = 0; r < PAGES.length; r++) {
    var row = 6 + r;
    sum.getRange(row, 1).setValue(PAGES[r][0]);
    sum.getRange(row, 2).setValue(PAGES[r][1]);
    sum.getRange(row, 3).setFormula(cnt(row, 'open'));
    sum.getRange(row, 4).setFormula(cnt(row, 'generate'));
    sum.getRange(row, 5).setFormula(cnt(row, 'copy'));
    sum.getRange(row, 6).setFormula(lastUsed(row));
    sum.getRange(row, 7).setFormula(todayCnt(row, 'open'));
    sum.getRange(row, 8).setFormula(todayCnt(row, 'generate'));
    sum.getRange(row, 9).setFormula(todayCnt(row, 'copy'));
  }

  /* 일자별(최근 7일) */
  sum.getRange('A14').setValue('일자별 (최근 7일)').setFontWeight('bold');
  sum.getRange('A15:D15').setValues([['날짜', '열림', '생성', '복사']]).setFontWeight('bold').setBackground('#f4f6fa');
  for (var d = 0; d < 7; d++) {
    var rr = 16 + d;
    sum.getRange(rr, 1).setFormula('=TEXT(TODAY()-' + (6 - d) + ',\"yyyy-mm-dd\")');
    sum.getRange(rr, 2).setFormula(dayCnt(rr, 'open'));
    sum.getRange(rr, 3).setFormula(dayCnt(rr, 'generate'));
    sum.getRange(rr, 4).setFormula(dayCnt(rr, 'copy'));
  }

  sum.getRange('A25').setValue('이 표는 열림·생성·복사 횟수만 셉니다. 환자 이름·보호자 연락처·진료 메모는 이 시트에 한 칸도 들어오지 않습니다.');
  sum.getRange('A25').setFontColor('#666666').setFontSize(9);
  sum.setFrozenRows(2);
  try { sum.autoResizeColumns(1, 9); } catch (e) {}

  /* 탭 순서: 요약 → 로그 */
  try {
    ss.setActiveSheet(sum);
    ss.moveActiveSheet(1);
  } catch (e) {}
  return 'done';
}

/* =====================================================================
 *  우리 병원(GCN · G-시리즈) 페이지 사용량 — 2026-12-08 추가
 *  편집기에서 setupOurSheet() 를 골라 '실행'하면 '우리병원_요약' 탭이 만들어진다.
 *  (이미 만들어진 탭의 수식과 같은 모양이 되도록 맞춰 두었다)
 * ===================================================================== */
var OUR_PAGES = [
  ['GCN', '원장님 진료보드', 'gcn_director'],
  ['GCN', '원무과', 'gcn_desk'],
  ['GCN', '진료검사과', 'gcn_lab'],
  ['GCN', '통합본', 'gcn_all'],
  ['GCN', '혹모음', 'gcn_lumps'],
  ['G-시리즈', 'GAN 사입·정산 계산기', 'gan_calc'],
  ['G-시리즈', 'GBN 미용·피부 이상', 'gbn'],
  ['G-시리즈', 'GCN 진료보드 안내', 'gcn'],
  ['G-시리즈', 'GDN 검사 결과 해설', 'gdn'],
  ['G-시리즈', 'GEN 참관·교육 신청', 'gen'],
  ['G-시리즈', 'GFN 맞춤 사료·급여량', 'gfn'],
  ['G-시리즈', 'GHN 내원 전 건강관리표', 'ghn'],
  ['G-시리즈', 'GIN 자료 정리·질문 수첩', 'gin'],
  ['G-시리즈', 'GJN 생일 엽서·선물', 'gjn'],
  ['G-시리즈', 'GKN 처방·복약 관리', 'gkn'],
  ['G-시리즈', 'GLN 라벨·재고관리', 'gln_label'],
  ['G-시리즈', 'GMN 매뉴얼·신규 온보딩', 'gmn'],
  ['G-시리즈', 'GNN AI 자동화 루틴', 'gnn'],
  ['G-시리즈', 'GON 개원 스토리·진심 철학', 'gon'],
  ['G-시리즈', 'GPN 자리 지도·일일 마감', 'gpn'],
  ['G-시리즈', 'GQN 보고 퀴즈·행운의 7', 'gqn'],
  ['G-시리즈', 'GRN 채용 안내·면접 체크', 'grn'],
  ['G-시리즈', 'GTN 진료 코멘트→카톡·영양제', 'gtn'],
  ['G-시리즈', 'GUN 응급 대처·내원 판단', 'gun'],
  ['G-시리즈', 'GVN 진료 신청·병원 안내', 'gvn'],
  ['G-시리즈', 'GWN 체중·식이 관리', 'gwn'],
  ['G-시리즈', 'GXN 미내원 관리·03 마감', 'gxn'],
  ['G-시리즈', 'GYN 연간 백신·건강검진', 'gyn'],
  ['G-시리즈', 'GZN 수술실·마감 제로 체크', 'gzn'],
  ['공용', '조제 care 30', 'care30'],
  ['공용', '26칸 벌집 포털', 'net'],
  ['공용', '미용 전 건강관리표', 'groom'],
  ['공용', '2026 이용가이드', 'ggn'],
  ['공용', '재구매 안내', 'gsn_rebuy'],
  ['공용', '구매이력·재구매 수첩', 'gsn_order'],
  ['공용', '26종 실전 3팁', 'tips'],
  ['공용', '진심경영 멘토 소개', 'mentor']
];

function setupOurSheet() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  ss.setSpreadsheetTimeZone('Asia/Seoul');
  var sum = ss.getSheetByName('우리병원_요약') || ss.insertSheet('우리병원_요약');
  sum.clear();

  var FIRST = 6;
  var LAST = FIRST + OUR_PAGES.length - 1;   // 42
  var SUMROW = LAST + 1;                     // 43

  /* 코드는 C열에 있다 — 우리 탭 전용 도우미 */
  function cnt(r, ev) {
    return '=COUNTIFS(로그!$B:$B,$C' + r + ',로그!$C:$C,"' + ev + '",로그!$D:$D,"<>test")';
  }
  function lastUsed(r) {
    return '=IF(COUNTIFS(로그!$B:$B,$C' + r + ',로그!$D:$D,"<>test")=0,"",' +
      'INDEX(로그!$A:$A,MAX(INDEX((로그!$B$2:$B=$C' + r + ')*(로그!$D$2:$D<>"test")*ROW(로그!$B$2:$B),0))))';
  }
  function todayCnt(r, ev) {
    return '=SUMPRODUCT((LEFT(로그!$A$2:$A,10)=TEXT(TODAY(),"yyyy-mm-dd"))*(로그!$B$2:$B=$C' + r +
      ')*(로그!$C$2:$C="' + ev + '")*(로그!$D$2:$D<>"test"))';
  }
  function dayCnt(rr, ev) {
    return '=SUMPRODUCT((LEFT(로그!$A$2:$A,10)=$A' + rr + ')*(로그!$C$2:$C="' + ev +
      '")*(로그!$D$2:$D<>"test")*ISNUMBER(MATCH(로그!$B$2:$B,$C$' + FIRST + ':$C$' + LAST + ',0)))';
  }

  sum.getRange('A1').setValue('📊 우리 병원 페이지 사용량 — GCN · G-시리즈 (누가·어느 화면에서 얼마나 열었나)').setFontWeight('bold').setFontSize(14);
  sum.getRange('A2').setValue("원자료는 '로그' 탭입니다. 이 표는 열림·생성·복사 횟수만 셉니다(환자 이름·보호자 연락처·진료 메모는 한 칸도 없습니다). 시험 방문(비고=test)은 숫자에서 뺍니다.");
  sum.getRange('A3').setFormula('="마지막 갱신: "&TEXT(NOW(),"yyyy-mm-dd hh:mm")');

  sum.getRange('A5:J5').setValues([['구분', '화면', '코드', '열림(누적)', '생성(누적)', '복사(누적)', '마지막 사용', '열림(오늘)', '생성(오늘)', '복사(오늘)']])
    .setFontWeight('bold').setBackground('#eef3ff');

  for (var i = 0; i < OUR_PAGES.length; i++) {
    var r = FIRST + i;
    sum.getRange(r, 1).setValue(OUR_PAGES[i][0]);
    sum.getRange(r, 2).setValue(OUR_PAGES[i][1]);
    sum.getRange(r, 3).setValue(OUR_PAGES[i][2]);
    sum.getRange(r, 4).setFormula(cnt(r, 'open'));
    sum.getRange(r, 5).setFormula(cnt(r, 'generate'));
    sum.getRange(r, 6).setFormula(cnt(r, 'copy'));
    sum.getRange(r, 7).setFormula(lastUsed(r));
    sum.getRange(r, 8).setFormula(todayCnt(r, 'open'));
    sum.getRange(r, 9).setFormula(todayCnt(r, 'generate'));
    sum.getRange(r, 10).setFormula(todayCnt(r, 'copy'));
  }

  sum.getRange(SUMROW, 2).setValue('합계');
  sum.getRange(SUMROW, 3).setFormula('=COUNTA($C' + FIRST + ':$C' + LAST + ')');
  for (var c = 4; c <= 10; c++) {
    if (c === 7) continue;
    var L = String.fromCharCode(64 + c);
    sum.getRange(SUMROW, c).setFormula('=SUM(' + L + FIRST + ':' + L + LAST + ')');
  }
  sum.getRange(SUMROW, 1, 1, 10).setFontWeight('bold').setBackground('#f7f3e8');

  var DL = SUMROW + 2;   // 45
  sum.getRange(DL, 1).setValue('일자별 (최근 7일) — 우리 병원 전체').setFontWeight('bold');
  sum.getRange(DL + 1, 1, 1, 4).setValues([['날짜', '열림', '생성', '복사']]).setFontWeight('bold').setBackground('#f4f6fa');
  for (var d = 0; d < 7; d++) {
    var rr = DL + 2 + d;
    sum.getRange(rr, 1).setFormula('=TEXT(TODAY()-' + (6 - d) + ',"yyyy-mm-dd")');
    sum.getRange(rr, 2).setFormula(dayCnt(rr, 'open'));
    sum.getRange(rr, 3).setFormula(dayCnt(rr, 'generate'));
    sum.getRange(rr, 4).setFormula(dayCnt(rr, 'copy'));
  }

  sum.getRange('A55').setValue('이 표는 열림·생성·복사 횟수만 셉니다. 페이지가 서버로 보내는 값은 p(페이지코드)·e(이벤트)·t(비고) 세 글자뿐입니다.')
    .setFontColor('#666666').setFontSize(9);
  sum.setFrozenRows(2);
  sum.getRange(1, 7, LAST, 1).setNumberFormat('yyyy-mm-dd hh:mm');   // 마지막 사용 열
  try { sum.autoResizeColumns(1, 10); } catch (e) {}
  try { ss.setActiveSheet(sum); ss.moveActiveSheet(2); } catch (e) {}
  return 'done';
}
