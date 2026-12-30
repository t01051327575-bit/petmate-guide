/** 굿모닝펫 GFN 식이·영양 면담 공유 서버 (Google Apps Script) — 2026-12-30
 *
 *  하는 일: GFN 식이·영양 면담(gfn-diet.html)에서 [면담 저장]을 누르면 기록이 이 서버 시트에 쌓이고,
 *          GCN 🍚 식이상담 모음 · 보호자 GHN 식단 · 30일 식이표가 바로 읽어 간다.
 *          (서버가 없을 때는 저장소 파일 Gcn/diet.json · petmate-guide/assets/ghn/d/ 만 쓴다)
 *
 *  쓰는 순서 (5분)
 *  1) Google 드라이브 → 새로 만들기 → 더보기 → Apps Script
 *  2) 이 코드를 통째로 붙여 넣고 저장
 *  3) 배포 → 새 배포 → 유형 '웹 앱' · 실행 계정: 나 · 액세스: 모든 사용자
 *  4) 나온 웹 앱 주소(…/exec)를 petmate-guide assets/diet-common.js 의 DIET.SV = '' 안에 넣기
 *
 *  저장 위치: 처음 호출될 때 'GFN 식이상담' 스프레드시트를 만들어 '식이상담' 탭에 한 줄씩 기록
 */
var SHEET = '식이상담';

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
function doGet(e) {
  var p = e.parameter || {};
  if (p.action === 'diet_get') return out_({ ok: true, list: rows_().filter(function (r) { return r._key === p.key; }) }, p.callback);
  if (p.action === 'diet_list') return out_({ ok: true, list: rows_() }, p.callback);
  return out_({ ok: true, hello: 'GFN 식이상담' }, p.callback);
}
function doPost(e) {
  var b = {};
  try { b = JSON.parse(e.postData.contents); } catch (x) { return out_({ ok: false }); }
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
