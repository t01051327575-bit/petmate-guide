/** 굿모닝펫 G-30N · 하루 투약표 가족 실시간 공유 (Google Apps Script)
 *
 *  쓰는 순서
 *  1) Google 드라이브 → 새로 만들기 → 더보기 → Apps Script
 *  2) 이 코드를 통째로 붙여 넣고 저장
 *  3) 배포 → 새 배포 → 유형 '웹 앱'
 *     · 실행 계정: 나
 *     · 액세스: 모든 사용자
 *  4) 나온 웹 앱 주소(…/exec)를 g30n.html ⚙ 시간·약 바꾸기 → '공유 서버 주소'에 붙여 넣기
 *  5) 같은 '가족 코드'가 담긴 링크를 가족에게 보내면, 한 사람이 체크할 때
 *     다른 폰에서도 몇 초 안에 같은 체크(누가·몇 시)가 보입니다.
 *
 *  v2026-12-11: 30일 한 달 체크표용 g30n_range 액션 추가 (기간 내 체크를 한 번에)
 *
 *  저장 위치: 처음 호출될 때 'G-30N 가족 공유' 스프레드시트를 만들어 그 안에 기록합니다.
 *  (시트를 직접 만들었다면 아래 SHEET_ID 를 그 시트 ID 로 바꿔도 됩니다)
 */
var SHEET = 'g30n';

function sh_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = null;
  try { if (id) ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; }
  if (!ss) {
    ss = SpreadsheetApp.create('G-30N 가족 공유');
    props.setProperty('SHEET_ID', ss.getId());
  }
  var sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.appendRow(['fk', 'date', 'key', 't', 'who', 'updated']);
  }
  return sh;
}

function doGet(e) {
  var p = e.parameter || {};
  if (p.action === 'g30n_get') {
    var sh = sh_(), data = {}, rows = sh.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(p.fk) && String(rows[i][1]) === String(p.date)) {
        data[rows[i][2]] = { t: String(rows[i][3] || ''), who: String(rows[i][4] || '') };
      }
    }
    return out_({ ok: true, checks: data }, p.callback);
  }
  if (p.action === 'g30n_range') {
    /* 30일 표: 가족 코드의 기간 내 체크를 한 번에 돌려줍니다 */
    var sh2 = sh_(), days = {}, rows2 = sh2.getDataRange().getValues();
    for (var j = 1; j < rows2.length; j++) {
      if (String(rows2[j][0]) !== String(p.fk)) continue;
      var dd = String(rows2[j][1]);
      if (p.from && dd < p.from) continue;
      if (p.to && dd > p.to) continue;
      if (!days[dd]) days[dd] = {};
      days[dd][String(rows2[j][2])] = { t: String(rows2[j][3] || ''), who: String(rows2[j][4] || '') };
    }
    return out_({ ok: true, days: days }, p.callback);
  }
  return out_({ ok: true, service: 'g30n', version: '2026-12-11' }, p.callback);
}

function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'json' }); }
  var sh = sh_(), rows = sh.getDataRange().getValues(), hit = -1;
  if (p.action === 'g30n_set') {
    for (var i = 1; i < rows.length; i++) {
      if (String(rows[i][0]) === String(p.fk) && String(rows[i][1]) === String(p.date) && String(rows[i][2]) === String(p.key)) hit = i;
    }
    if (p.t) {
      if (hit > 0) sh.getRange(hit + 1, 4, 1, 3).setValues([[p.t, p.who || '', new Date()]]);
      else sh.appendRow([p.fk, p.date, p.key, p.t, p.who || '', new Date()]);
    } else if (hit > 0) {
      sh.deleteRow(hit + 1);
    }
    return out_({ ok: true });
  }
  if (p.action === 'g30n_clear') {
    for (var j = rows.length - 1; j >= 1; j--) {
      if (String(rows[j][0]) === String(p.fk) && String(rows[j][1]) === String(p.date)) sh.deleteRow(j + 1);
    }
    return out_({ ok: true });
  }
  return out_({ ok: false, error: 'unknown' });
}

function out_(o, cb) {
  var json = JSON.stringify(o);
  if (cb) return ContentService.createTextOutput(cb + '(' + json + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
