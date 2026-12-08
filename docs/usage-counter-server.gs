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

  var NT = ',로그!$D:$D,\"<>test\"';   // 점검용(test) 줄은 숫자에서 뺀다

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
    sum.getRange(row, 3).setFormula('=COUNTIFS(로그!$B:$B,$B' + row + ',로그!$C:$C,\"open\"' + NT + ')');
    sum.getRange(row, 4).setFormula('=COUNTIFS(로그!$B:$B,$B' + row + ',로그!$C:$C,\"generate\"' + NT + ')');
    sum.getRange(row, 5).setFormula('=COUNTIFS(로그!$B:$B,$B' + row + ',로그!$C:$C,\"copy\"' + NT + ')');
    sum.getRange(row, 6).setFormula('=IFERROR(LOOKUP(2,1/(로그!$B:$B=$B' + row + '),로그!$A:$A),\"—\")');
    sum.getRange(row, 7).setFormula('=COUNTIFS(로그!$A:$A,TEXT(TODAY(),\"yyyy-mm-dd\")&\"*\",로그!$B:$B,$B' + row + ',로그!$C:$C,\"open\"' + NT + ')');
    sum.getRange(row, 8).setFormula('=COUNTIFS(로그!$A:$A,TEXT(TODAY(),\"yyyy-mm-dd\")&\"*\",로그!$B:$B,$B' + row + ',로그!$C:$C,\"generate\"' + NT + ')');
    sum.getRange(row, 9).setFormula('=COUNTIFS(로그!$A:$A,TEXT(TODAY(),\"yyyy-mm-dd\")&\"*\",로그!$B:$B,$B' + row + ',로그!$C:$C,\"copy\"' + NT + ')');
  }

  /* 일자별(최근 7일) */
  sum.getRange('A14').setValue('일자별 (최근 7일)').setFontWeight('bold');
  sum.getRange('A15:D15').setValues([['날짜', '열림', '생성', '복사']]).setFontWeight('bold').setBackground('#f4f6fa');
  for (var d = 0; d < 7; d++) {
    var rr = 16 + d;
    sum.getRange(rr, 1).setFormula('=TEXT(TODAY()-' + (6 - d) + ',\"yyyy-mm-dd\")');
    sum.getRange(rr, 2).setFormula('=COUNTIFS(로그!$A:$A,$A' + rr + '&\"*\",로그!$C:$C,\"open\"' + NT + ')');
    sum.getRange(rr, 3).setFormula('=COUNTIFS(로그!$A:$A,$A' + rr + '&\"*\",로그!$C:$C,\"generate\"' + NT + ')');
    sum.getRange(rr, 4).setFormula('=COUNTIFS(로그!$A:$A,$A' + rr + '&\"*\",로그!$C:$C,\"copy\"' + NT + ')');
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
