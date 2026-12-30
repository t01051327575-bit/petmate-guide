/** 굿모닝펫 GFN 식이·영양 면담 공유 서버 (Google Apps Script) — 2026-12-30
 *
 *  하는 일: GFN 식이·영양 면담(gfn-diet.html)에서 [면담 저장]을 누르면 기록이 이 서버 시트에 쌓이고,
 *          GCN 🍚 식이상담 모음 · 보호자 GHN 식단 · 30일 식이표가 바로 읽어 간다.
 *          (서버가 없을 때는 저장소 파일 Gcn/diet.json · petmate-guide/assets/ghn/d/ 만 쓴다)
 *
 *  쓰는 순서 (약 10분)
 *  1) script.google.com → 새 프로젝트
 *  2) 이 코드를 통째로 붙여 넣고, 아래 STAFF_KEY 따옴표 안에 직원 키(직원끼리만 아는 말)를 넣고 저장
 *  3) 배포 → 새 배포 → 유형 '웹 앱' · 실행 계정: 나 · 액세스 권한: 모든 사용자 → 권한 허용
 *  4) 나온 웹 앱 주소(…/exec)를 petmate-guide assets/diet-common.js 의 DIET.SV = '' 안에 넣기
 *
 *  지키는 것: 저장·전체 목록은 직원 키가 있어야만 된다.
 *            보호자 GHN은 아이·보호자 이름이 맞는 한 건만, 원내용(근거·영양 수치) 없이 읽는다.
 *
 *  저장 위치: 처음 호출될 때 'GFN 식이상담' 스프레드시트를 만들어 '식이상담' 탭에 한 줄씩 기록
 */
var SHEET = '식이상담';
var STAFF_KEY = '';   /* ← 따옴표 안에 직원 키를 넣기 (비워 두면 저장·목록이 모두 막힘) */

function sh_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID'), ss = null;
  try { if (id) ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  if (!ss) { ss = SpreadsheetApp.create('GFN 식이상담'); props.setProperty('SHEET_ID', ss.getId()); }
  var sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(['저장시각', 'key', '날짜', '보호자', '아이', '기록(JSON)']); }
  return sh;
}
function norm_(s) {
  s = String(s == null ? '' : s).normalize('NFKC').replace(/\([^)]*\)/g, '');
  return s.replace(/[\s\/\\·.,\-_\[\]{}:;’'"~!?|@#$%^&*+=<>]/g, '').toLowerCase();
}
function out_(o, cb) {
  var t = JSON.stringify(o);
  if (cb && /^[\w$.]+$/.test(cb)) return ContentService.createTextOutput(cb + '(' + t + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.JSON);
}
function rows_() {
  var v = sh_().getDataRange().getValues(), L = [];
  for (var i = 1; i < v.length; i++) { try { var r = JSON.parse(v[i][5]); r._key = v[i][1]; L.push(r); } catch (e) {} }
  return L;
}
function staff_(k) { return !!STAFF_KEY && String(k || '') === STAFF_KEY; }
/* 보호자용: 원내 기록(근거·영양 수치·발송 메모·확인 체크) 빼기 */
function guard_(r) {
  var o = JSON.parse(JSON.stringify(r));
  ['basis', 'nut', 'sent', 'g30', 'chk', '_key'].forEach(function (k) { delete o[k]; });
  ['sup', 'food', 'snack'].forEach(function (k) { (o[k] || []).forEach(function (x) { delete x.nut; }); });
  return o;
}
function doGet(e) {
  var p = e.parameter || {}, st = staff_(p.k);
  if (p.action === 'diet_get') {
    if (!p.key) return out_({ ok: false }, p.callback);
    var L = rows_().filter(function (r) { return r._key === p.key; });
    return out_({ ok: true, list: st ? L : L.map(guard_) }, p.callback);
  }
  if (p.action === 'diet_list') return st ? out_({ ok: true, list: rows_() }, p.callback) : out_({ ok: false, need: 'key' }, p.callback);
  return out_({ ok: true, hello: 'GFN 식이상담' }, p.callback);
}
function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false }); }
  if (!staff_(b.k)) return out_({ ok: false, need: 'key' });
  if (b.action !== 'diet_save' || !b.rec || !b.rec.p) return out_({ ok: false });
  var r = b.rec, key = norm_(r.p) + '|' + norm_(r.g);
  var lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    var sh = sh_(), v = sh.getDataRange().getValues();
    for (var i = v.length - 1; i >= 1; i--) {             /* 같은 아이·같은 날 면담은 새 것으로 바꾼다 */
      if (v[i][1] === key && v[i][2] === r.d) sh.deleteRow(i + 1);
    }
    sh.appendRow([new Date(), key, r.d, r.g, r.p, JSON.stringify(r)]);
  } finally { lock.releaseLock(); }
  return out_({ ok: true });
}
