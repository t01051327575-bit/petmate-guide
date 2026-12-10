/** 굿모닝펫 참관 SWOT 코칭 접수 서버 (Google Apps Script)
 *
 *  쓰는 순서
 *  1) 아래 SHEET_ID 는 미리 만들어 둔 '참관_SWOT_코칭_접수함' 스프레드시트입니다.
 *     (직접 새로 만들었다면 SHEET_ID 를 그 시트 ID 로 바꿔 주세요. 비워 두면 자동으로 만들어 씁니다.)
 *  2) script.google.com → 새 프로젝트 → 이 코드를 통째로 붙여 넣고 저장
 *  3) (선택) 접수 목록을 밖에서 읽을 때 쓸 열람 암호를 등록:
 *     프로젝트 설정 → 스크립트 속성 → 속성 추가  이름 READ_TOKEN  값 (원하는 긴 문장)
 *     ※ 등록하지 않으면 목록 읽기(doGet?action=list)는 잠깁니다. 접수 저장은 그대로 됩니다.
 *  4) 배포 → 새 배포 → 유형 '웹 앱'
 *     · 실행 계정: 나
 *     · 액세스: 모든 사용자
 *  5) 나온 웹 앱 주소(…/exec)를 petmate-guide/swot.html 의
 *     const ENDPOINT = "…";  ← 이 자리에 붙여 넣고 커밋하면, 신청자 제출이 자동으로 이 시트에 쌓입니다.
 *     (비워 두면 신청자 화면은 '복사해서 카톡 보내기' 방식으로 동작합니다.)
 *
 *  v2026-12-10: 참관 SWOT 사전 진단 접수(doPost) + 접수 목록 읽기(doGet?action=list) 신설
 */

var SHEET_ID = '1xkIVp63AbACxXPR6_LiyIdSi7aJ7xcHmo0RkZDQqfaQ';
var SHEET_NAME = '접수';
var SHEET_TITLE = '참관_SWOT_코칭_접수함';

var HEADERS = [
  '접수시각', '성함', '소속/병원', '구분', '연락처',
  '병원 S', '병원 W', '병원 O', '병원 T', '병원 메모',
  '개인 S', '개인 W', '개인 O', '개인 T', '개인 메모',
  '진짜 원하는 것', '원하는 것 직접입력', '잘하는 것', '잘하는 것 직접입력',
  '원본(JSON)'
];

function ss_() {
  var props = PropertiesService.getScriptProperties();
  var id = SHEET_ID || props.getProperty('SHEET_ID');
  var ss = null;
  try { if (id) ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  if (!ss) {
    ss = SpreadsheetApp.create(SHEET_TITLE);
    props.setProperty('SHEET_ID', ss.getId());
  }
  return ss;
}

function sh_() {
  var ss = ss_();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#e8f5ee');
  } else if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#e8f5ee');
  }
  return sh;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

function s_(v, max) {
  var t = (v === null || v === undefined) ? '' : String(v);
  t = t.replace(/\s+$/g, '');
  var lim = max || 1200;
  return t.length > lim ? t.slice(0, lim) : t;
}

function join_(arr) {
  if (!arr) return '';
  if (typeof arr === 'string') return s_(arr);
  if (Array.isArray(arr)) {
    return arr.map(function (x) { return s_(x, 200); }).filter(String).join(' | ');
  }
  return s_(arr);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    var d = {};
    if (raw) {
      try { d = JSON.parse(raw); } catch (err) { d = {}; }
    }
    if (!d || !Object.keys(d).length) {
      // 폼 전송(text/plain 아님)으로 들어온 경우 대비
      var p = (e && e.parameter) || {};
      if (p.payload) { try { d = JSON.parse(p.payload); } catch (err2) { d = {}; } }
      if (!Object.keys(d).length && p.name) d = p;
    }

    var name = s_(d.name, 60).trim();
    if (!name) return out_({ ok: false, error: 'name required' });

    var h = d.h || {}, pe = d.p || {}, want = d.want || {}, good = d.good || {};

    var row = [
      d.ts ? s_(d.ts, 40) : Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'),
      name,
      s_(d.org, 120),
      s_(d.role, 60),
      s_(d.phone, 40),
      join_(h.s), join_(h.w), join_(h.o), join_(h.t), s_(h.memo, 2000),
      join_(pe.s), join_(pe.w), join_(pe.o), join_(pe.t), s_(pe.memo, 2000),
      join_(want.sel), s_(want.memo, 2000),
      join_(good.sel), s_(good.memo, 2000),
      raw || JSON.stringify(d)
    ];

    lock.waitLock(20000);
    var sh = sh_();
    sh.appendRow(row);
    var n = sh.getLastRow();
    return out_({ ok: true, row: n });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (e2) {}
  }
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('READ_TOKEN') || '';

  if (p.action === 'list') {
    if (!token || String(p.token || '') !== token) {
      return out_({ ok: false, error: 'unauthorized' });
    }
    var sh = sh_();
    var values = sh.getDataRange().getValues();
    var list = [];
    for (var i = 1; i < values.length; i++) {
      var r = values[i];
      if (!String(r[1] || '').trim()) continue;
      var item = null;
      try { item = JSON.parse(String(r[19] || '')); } catch (err) { item = null; }
      if (!item || !item.name) {
        item = {
          ts: String(r[0] || ''), name: String(r[1] || ''), org: String(r[2] || ''),
          role: String(r[3] || ''), phone: String(r[4] || ''),
          h: { s: String(r[5] || ''), w: String(r[6] || ''), o: String(r[7] || ''), t: String(r[8] || ''), memo: String(r[9] || '') },
          p: { s: String(r[10] || ''), w: String(r[11] || ''), o: String(r[12] || ''), t: String(r[13] || ''), memo: String(r[14] || '') },
          want: { sel: String(r[15] || ''), memo: String(r[16] || '') },
          good: { sel: String(r[17] || ''), memo: String(r[18] || '') }
        };
      }
      item._row = i + 1;
      list.push(item);
    }
    return out_({ ok: true, count: list.length, list: list });
  }

  if (p.action === 'ping') {
    return out_({ ok: true, service: 'gmp-swot-sync', version: 'v2026-12-10' });
  }

  return out_({ ok: true, service: 'gmp-swot-sync', hint: 'POST 로 접수, GET ?action=list&token=… 로 목록' });
}

/** 설치 확인용: 편집기에서 한 번 실행하면 시트·머리글이 준비됩니다. */
function setup() {
  var sh = sh_();
  return sh.getParent().getUrl();
}
