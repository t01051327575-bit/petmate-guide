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
