/**
 * G-SOS-N · 보호자 직접 업로드 접수 웹앱 (굿모닝펫)
 * - gsosn.html(보호자 화면)이 이 웹앱으로 접수한다. 보호자가 링크에서 바로 사진·영상 + 4가지 문진을 올린다.
 * - 접수 텍스트는 먼저 시트 `G-SOS` 탭에 '정리된 요약'과 함께 저장되고, 사진·영상은 접수ID별 폴더에 따로 올린다(실패해도 텍스트는 남는다).
 * - GCN(원장님 뷰)은 시트 `G-SOS` 탭을 gviz로 읽어 그 아이 카드에 🆘 G-SOS 상자로 보여 준다.
 * 배포: 웹 앱 · 실행 주체 나 · 액세스 모든 사용자
 */
var VERSION = '2026-12-11-v4';
var SHEET_ID = '1qBrHBcGRy0LDrCrj11HS5bZr3a-T1J32nFGZOF09dG8'; // GCN_실시간_데이터
var TAB = 'G-SOS';
var MAIL_TO = 't01051327575@gmail.com';
var ROOT_NAME = 'G-SOS_접수';
var HEADERS = ['접수ID', '접수시각', '아이', '보호자', '연락처', '한 줄 상태', '사진 수', '영상 수',
  '폴더 링크', '사진 링크', '영상 링크', '먹는 것', '약·최근 변화', '배변·증상', '체크', '보호자 메모',
  '요약', '상세', '폴더ID', '원장님 확인', '원장님 메모', '제출경로', '접수일시'];
var C = { id: 1, at: 2, pet: 3, guardian: 4, phone: 5, line: 6, photoN: 7, videoN: 8,
  folder: 9, photos: 10, videos: 11, food: 12, meds: 13, toilet: 14, chips: 15, memo: 16,
  summary: 17, detail: 18, folderId: 19, docCheck: 20, docMemo: 21, via: 22, atDisp: 23 };
var MAX_MEDIA_BYTES = 14 * 1024 * 1024;

function doGet(e) {
  var p = (e && e.parameter) || {};
  var res = { ok: true, service: 'gsosn', version: VERSION, time: nowStr_() };
  if (p.action === 'find' && p.id) {
    var found = findRow_(String(p.id).trim());
    res.found = !!found;
    if (found) res.row = found.row;
  }
  return out_(res);
}

function doPost(e) {
  try {
    var b = parseBody_(e);
    var action = String(b.action || 'submit').toLowerCase();
    if (action === 'submit') return out_(submit_(b));
    if (action === 'media') return out_(media_(b));
    if (action === 'finalize') return out_(finalize_(b));
    if (action === 'ping') return out_({ ok: true, service: 'gsosn', version: VERSION });
    return out_({ ok: false, error: '알 수 없는 요청: ' + action });
  } catch (err) {
    try { notifyError_(err); } catch (e2) { }
    return out_({ ok: false, error: String((err && err.message) || err) });
  }
}

/* ================= 접수(텍스트 먼저 저장) ================= */
function submit_(b) {
  var pet = str_(b.pet || b.petName, 40);
  var guardian = str_(b.guardian || b.guardianName, 40);
  var phone = str_(b.phone, 30);
  if (!pet) throw new Error('아이 이름이 없습니다.');
  var food = str_(b.food, 400);
  var meds = str_(b.meds, 400);
  var toilet = str_(b.toilet, 400);
  var memo = str_(b.memo, 600);
  var chips = (Array.isArray(b.chips) ? b.chips : String(b.chips || '').split(/[,·]/))
    .map(function (x) { return str_(x, 30); }).filter(Boolean).slice(0, 20).join(' · ');
  var plannedPhoto = Number(b.photoN || 0) || 0;
  var plannedVideo = Number(b.videoN || 0) || 0;
  var via = str_(b.via, 20) || 'link';

  var atDate = new Date();
  var at = Utilities.formatDate(atDate, 'Asia/Seoul', 'yyyy-MM-dd HH:mm');
  /* GCN·시트에서 시간대에 흔들리지 않게 "2026-12-11(금) 22:56" 글자로도 함께 남긴다
     (시트 시간대가 UTC라 날짜 셀을 그대로 보이면 9시간 어긋나므로 표시용 글자를 따로 둔다) */
  var atDisp = kstStamp_(atDate);
  var line = makeLine_(chips, toilet, plannedPhoto, plannedVideo);
  var summary = summaryOf_({
    at: at, pet: pet, guardian: guardian, phone: phone, food: food, meds: meds,
    toilet: toilet, chips: chips, memo: memo, photoN: plannedPhoto, videoN: plannedVideo
  });
  var detail = JSON.stringify({
    food: food, meds: meds, toilet: toilet, chips: chips, memo: memo,
    photoN: plannedPhoto, videoN: plannedVideo, ua: str_(b.ua, 180), via: via
  }).slice(0, 45000);

  var id = Utilities.getUuid().replace(/-/g, '').slice(0, 10);
  var folder = makeFolder_(pet, id);
  var sh = sheet_();
  var row = Math.max(sh.getLastRow() + 1, 2);
  sh.getRange(row, 1, 1, HEADERS.length).setValues([[
    id, atDate, pet, guardian, phone, line, 0, 0,
    folder ? folder.url : '', '', '',
    food, meds, toilet, chips, memo,
    summary, detail, folder && folder.folder ? folder.folder.getId() : '', '', '', via, atDisp
  ]]);
  [C.folder, C.photos, C.videos, C.summary, C.detail, C.folderId, C.atDisp].forEach(function (c) {
    sh.getRange(row, c).setNumberFormat('@');
  });
  sh.getRange(row, C.at).setNumberFormat('yyyy-mm-dd hh:mm');
  [C.folder, C.folderId].forEach(function (c) {
    var v = sh.getRange(row, c).getValue();
    if (v) sh.getRange(row, c).setValue(String(v));
  });

  if (!plannedPhoto && !plannedVideo) {
    try { mailSubmit_(readRow_(sh, row)); } catch (e) { }
  }
  return {
    ok: true, id: id, row: row, at: at,
    folder: folder ? folder.url : '', line: line, expectMedia: plannedPhoto + plannedVideo
  };
}

/* ================= 사진·영상 1개씩 업로드 ================= */
function media_(b) {
  var id = str_(b.id, 20);
  if (!id) throw new Error('접수ID가 없습니다.');
  var found = findRow_(id);
  if (!found) throw new Error('접수ID를 찾지 못했습니다: ' + id);
  var sh = found.sh, row = found.row;
  var pet = String(sh.getRange(row, C.pet).getValue() || '아이');
  var kind = String(b.kind || 'photo').toLowerCase() === 'video' ? 'video' : 'photo';
  var data = String(b.data || '');
  var m = data.match(/^data:([^;,]+)?(?:;base64)?,(.*)$/);
  if (m) data = m[2];
  data = data.replace(/\s/g, '');
  if (!data) throw new Error('파일 내용이 비어 있습니다.');
  var bytes = Utilities.base64Decode(data);
  if (bytes.length > MAX_MEDIA_BYTES) throw new Error('파일이 너무 큽니다(' + Math.round(bytes.length / 1048576) + 'MB)');

  var folder = folderOf_(sh, row, pet, id);
  if (!folder || !folder.folder) throw new Error('저장 폴더를 만들지 못했습니다.');

  var name = str_(b.name, 60).replace(/[\\/:*?"<>|]/g, '');
  var seq = Number(b.seq || 0);
  var ext = kind === 'video' ? '.mp4' : '.jpg';
  var lower = name.toLowerCase();
  if (/\.(jpe?g|png|webp|heic|heif)$/.test(lower)) ext = name.slice(name.lastIndexOf('.')).toLowerCase();
  if (/\.(mp4|mov|webm|m4v|3gp)$/.test(lower)) ext = name.slice(name.lastIndexOf('.')).toLowerCase();
  var label = str_(b.label, 30) || '';
  var fileName = pad2_(seq || folder.folder.getFiles().length + 1) + '_' +
    (kind === 'video' ? '영상' : '사진') + (label ? '_' + label.replace(/[\\/:*?"<>|\s]/g, '') : '') + ext;

  var mime = m ? m[1] : (str_(b.mime, 60) || (kind === 'video' ? 'video/mp4' : 'image/jpeg'));
  var blob = Utilities.newBlob(bytes, mime || (kind === 'video' ? 'video/mp4' : 'image/jpeg'), fileName);
  var file = folder.folder.createFile(blob);
  var url = file.getUrl();

  var col = kind === 'video' ? C.videos : C.photos;
  var cell = sh.getRange(row, col);
  var prev = String(cell.getValue() || '');
  cell.setNumberFormat('@').setValue(prev ? prev + '\n' + url : url);
  var cntCol = kind === 'video' ? C.videoN : C.photoN;
  var cntCell = sh.getRange(row, cntCol);
  cntCell.setValue(Number(cntCell.getValue() || 0) + 1);
  writeSummary_(sh, row);

  return { ok: true, id: id, kind: kind, seq: seq, file: fileName, url: url, bytes: bytes.length };
}

function finalize_(b) {
  var id = str_(b.id, 20);
  var found = findRow_(id);
  if (!found) throw new Error('접수ID를 찾지 못했습니다: ' + id);
  var data = readRow_(found.sh, found.row);
  if (!data.mailed) { try { mailSubmit_(data); } catch (e) { } }
  return {
    ok: true, id: id, row: found.row,
    photos: Number(found.sh.getRange(found.row, C.photoN).getValue() || 0),
    videos: Number(found.sh.getRange(found.row, C.videoN).getValue() || 0),
    folder: String(found.sh.getRange(found.row, C.folder).getValue() || ''),
    line: String(found.sh.getRange(found.row, C.line).getValue() || '')
  };
}

/* ================= 정리된 한 줄·요약 ================= */
function makeLine_(chips, toilet, photoN, videoN) {
  var bits = [];
  if (chips) bits.push(chips.split(/\s*·\s*/).slice(0, 3).join(' · '));
  if (!chips) {
    var start = startPhrase_(toilet);
    if (start) bits.push(start);
  }
  if (!bits.length) bits.push('상태 확인 요청');
  var media = '';
  if (photoN || videoN) media = ' — 사진 ' + photoN + (videoN ? ' · 영상 ' + videoN : '');
  return ('🆘 ' + bits.join(' · ') + media).slice(0, 200);
}
function startPhrase_(toilet) {
  var t = String(toilet || '');
  var m = t.match(/(오늘|어제|그제|2~3일 전|3일 전|일주일|1주일)[^,.\n]{0,12}/);
  return m ? m[0].replace(/\s+/g, ' ').trim() : '';
}
function summaryOf_(o) {
  var L = [];
  L.push('🆘 G-SOS-N 접수 · ' + o.at);
  L.push('아이: ' + o.pet + (o.guardian ? ' / 보호자: ' + o.guardian : '') + (o.phone ? ' (' + o.phone + ')' : ''));
  L.push('');
  var media = (o.photoN || o.videoN)
    ? ('사진 ' + (o.photoN || 0) + '장' + (o.videoN ? ' · 영상 ' + o.videoN + '개' : ''))
    : '아직 없음';
  L.push('① 사진·영상: ' + media);
  L.push('② 먹는 것: ' + (o.food || '-'));
  L.push('③ 약·최근 변화: ' + (o.meds || '-'));
  L.push('④ 배변·증상: ' + (o.toilet || '-'));
  if (o.chips) L.push('체크: ' + o.chips);
  if (o.memo) L.push('메모: ' + o.memo);
  return L.join('\n');
}
function writeSummary_(sh, row) {
  var pet = String(sh.getRange(row, C.pet).getValue() || '');
  var guardian = String(sh.getRange(row, C.guardian).getValue() || '');
  var phone = String(sh.getRange(row, C.phone).getValue() || '');
  var food = String(sh.getRange(row, C.food).getValue() || '');
  var meds = String(sh.getRange(row, C.meds).getValue() || '');
  var toilet = String(sh.getRange(row, C.toilet).getValue() || '');
  var chips = String(sh.getRange(row, C.chips).getValue() || '');
  var memo = String(sh.getRange(row, C.memo).getValue() || '');
  var atV = sh.getRange(row, C.at).getValue();
  var at = (Object.prototype.toString.call(atV) === '[object Date]')
    ? Utilities.formatDate(atV, 'Asia/Seoul', 'yyyy-MM-dd HH:mm')
    : String(atV || '');
  var photoN = Number(sh.getRange(row, C.photoN).getValue() || 0);
  var videoN = Number(sh.getRange(row, C.videoN).getValue() || 0);
  var summary = summaryOf_({ at: at, pet: pet, guardian: guardian, phone: phone, food: food,
    meds: meds, toilet: toilet, chips: chips, memo: memo, photoN: photoN, videoN: videoN });
  var line = makeLine_(chips, toilet, photoN, videoN);
  sh.getRange(row, C.summary).setNumberFormat('@').setValue(summary);
  sh.getRange(row, C.line).setNumberFormat('@').setValue(line);
}
function readRow_(sh, row) {
  var v = sh.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  var atV = v[C.at - 1];
  return {
    id: String(v[C.id - 1] || ''),
    at: (Object.prototype.toString.call(atV) === '[object Date]')
      ? Utilities.formatDate(atV, 'Asia/Seoul', 'yyyy-MM-dd HH:mm') : String(atV || ''),
    pet: String(v[C.pet - 1] || ''),
    guardian: String(v[C.guardian - 1] || ''), phone: String(v[C.phone - 1] || ''),
    line: String(v[C.line - 1] || ''), photoN: Number(v[C.photoN - 1] || 0), videoN: Number(v[C.videoN - 1] || 0),
    folder: String(v[C.folder - 1] || ''), food: String(v[C.food - 1] || ''),
    meds: String(v[C.meds - 1] || ''), toilet: String(v[C.toilet - 1] || ''),
    chips: String(v[C.chips - 1] || ''), memo: String(v[C.memo - 1] || ''),
    summary: String(v[C.summary - 1] || ''), via: String(v[C.via - 1] || ''),
    mailed: String(v[C.detail - 1] || '').indexOf('"mailed":1') >= 0
  };
}

/* ================= 시트 ================= */
function sheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName(TAB);
  if (!sh) {
    sh = ss.insertSheet(TAB);
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setBackground('#fdeceb');
    sh.setColumnWidth(C.id, 100); sh.setColumnWidth(C.at, 130); sh.setColumnWidth(C.summary, 360);
    sh.setColumnWidth(C.food, 220); sh.setColumnWidth(C.meds, 220); sh.setColumnWidth(C.toilet, 240);
  } else if (String(sh.getRange(1, 1).getValue() || '') !== HEADERS[0] ||
    String(sh.getRange(1, C.summary).getValue() || '') !== HEADERS[C.summary - 1] ||
    String(sh.getRange(1, C.atDisp).getValue() || '') !== HEADERS[C.atDisp - 1]) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}
function findRow_(id) {
  var sh = sheet_();
  var last = sh.getLastRow();
  if (last < 2) return null;
  var ids = sh.getRange(2, C.id, last - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]).trim() === id) return { sh: sh, row: i + 2 };
  }
  return null;
}

/* ================= 드라이브 ================= */
function folderOf_(sh, row, pet, id) {
  var fid = String(sh.getRange(row, C.folderId).getValue() || '').trim();
  if (fid) {
    try { var f0 = DriveApp.getFolderById(fid); return { folder: f0, url: 'https://drive.google.com/drive/folders/' + fid }; } catch (e) { }
  }
  var made = makeFolder_(pet, id);
  if (made && made.folder) {
    try {
      sh.getRange(row, C.folderId).setNumberFormat('@').setValue(made.folder.getId());
      if (!String(sh.getRange(row, C.folder).getValue() || '')) sh.getRange(row, C.folder).setNumberFormat('@').setValue(made.url);
    } catch (e) { }
  }
  return made;
}
function makeFolder_(pet, id) {
  try {
    var props = PropertiesService.getScriptProperties();
    var rootId = props.getProperty('ROOT_FOLDER_ID');
    var root = null;
    if (rootId) { try { root = DriveApp.getFolderById(rootId); } catch (e) { root = null; } }
    if (!root) {
      var it = DriveApp.getFoldersByName(ROOT_NAME);
      root = it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_NAME);
      props.setProperty('ROOT_FOLDER_ID', root.getId());
    }
    var name = todayStr_() + '_' + (pet || '아이').replace(/[\\/:*?"<>|]/g, '');
    var sub = null;
    var s = root.getFoldersByName(name);
    while (s.hasNext()) {
      var f = s.next();
      if (f.getName() === name) { sub = f; break; }
    }
    if (!sub) sub = root.createFolder(name);
    return { folder: sub, url: 'https://drive.google.com/drive/folders/' + sub.getId() };
  } catch (e) {
    return null;
  }
}

/* ================= 메일 ================= */
function mailSubmit_(d) {
  var media = (d.photoN || d.videoN)
    ? ('사진 ' + (d.photoN || 0) + '장' + (d.videoN ? ' · 영상 ' + d.videoN + '개' : ''))
    : '없음';
  var lines = [];
  lines.push('[G-SOS-N 보호자 접수]');
  lines.push('');
  lines.push('아이: ' + d.pet + (d.guardian ? ' / 보호자: ' + d.guardian : '') + (d.phone ? ' (' + d.phone + ')' : ''));
  lines.push('접수: ' + d.at);
  lines.push('');
  lines.push('① 사진·영상: ' + media);
  lines.push('② 먹는 것: ' + (d.food || '-'));
  lines.push('③ 약·최근 변화: ' + (d.meds || '-'));
  lines.push('④ 배변·증상: ' + (d.toilet || '-'));
  if (d.chips) lines.push('체크: ' + d.chips);
  if (d.memo) lines.push('메모: ' + d.memo);
  lines.push('');
  if (d.folder) lines.push('사진·영상 폴더: ' + d.folder);
  lines.push('GCN 원장님 뷰: https://t01051327575-bit.github.io/Gcn/gcnU.html');
  lines.push('접수ID: ' + d.id);
  var subject = '[G-SOS-N] ' + d.pet + (d.guardian ? '(' + d.guardian + ')' : '') +
    (d.chips ? ' · ' + d.chips.split(/\s*·\s*/).slice(0, 3).join('·') : '') +
    ((d.photoN || d.videoN) ? ' · 사진/영상' : '');
  MailApp.sendEmail({ to: MAIL_TO, subject: subject, body: lines.join('\n') });
  try {
    var f = findRow_(d.id);
    if (f) {
      var cell = f.sh.getRange(f.row, C.detail);
      var txt = String(cell.getValue() || '{}');
      cell.setValue(txt.slice(0, Math.max(0, txt.length - 1)) + ',"mailed":1}');
    }
  } catch (e) { }
}

function notifyError_(err) {
  MailApp.sendEmail({
    to: MAIL_TO,
    subject: '[G-SOS-N 오류] ' + String((err && err.message) || err).slice(0, 80),
    body: '오류: ' + ((err && err.stack) || err) + '\n시각: ' + nowStr_()
  });
}

/* ================= 도우미 ================= */
function parseBody_(e) {
  if (e && e.postData && e.postData.contents) {
    var t = e.postData.contents;
    try { return JSON.parse(t); } catch (err) { }
    try { return JSON.parse(decodeURIComponent(t.replace(/^payload=/, ''))); } catch (err) { }
  }
  return (e && e.parameter) || {};
}
function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
function str_(v, max) {
  return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max || 200);
}
function pad2_(n) { n = Number(n) || 1; return n < 10 ? '0' + n : '' + n; }
/* "2026-12-11(금) 22:56" — 시트 시간대와 상관없이 KST 그대로 읽히는 표시용 글자 */
function kstStamp_(d) {
  var wk = ['', '월', '화', '수', '목', '금', '토', '일'];
  var dow = Number(Utilities.formatDate(d, 'Asia/Seoul', 'u'));
  return Utilities.formatDate(d, 'Asia/Seoul', 'yyyy-MM-dd') + '(' + (wk[dow] || '') + ') ' +
    Utilities.formatDate(d, 'Asia/Seoul', 'HH:mm');
}
function nowStr_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'); }
function todayStr_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'); }
