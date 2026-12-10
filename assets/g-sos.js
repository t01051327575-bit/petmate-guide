/* =========================================================
   🆘 G-SOS · 아이가 안 좋을 때 문진 4가지
   G-T-N(gtn.html#gsos) 안의 한 칸 + gsos.html 단독 페이지가 함께 씁니다.
   보호자에게 나가는 문구 원본은 이 파일 한 곳에만 둡니다.
   - 400자 이내 · 앞뒤 따옴표 없이 · 문단마다 빈 줄
   - 병원 이름은 페이지가 넘겨준 값(타 병원 모드 변수)으로 들어갑니다.
   ========================================================= */
var G_SOS = (function () {
  'use strict';

  var ASK = '아이 상태 확인을 위해 아래 4가지를 올려주세요.';
  var ITEMS = [
    '상태 사진이나 짧은 영상',
    '현재 먹는 사료·간식·보조제',
    '복용 중인 약과 최근 변화(새 음식·환경 등)',
    '배변 주기 및 증상 시작 시점'
  ];
  var CLOSE = '확인 후 검사·진료 기록을 대조해 맞춤 안내드리겠습니다.';
  /* 원내·AI 처리 흐름 한 줄 */
  var FLOW = ['① 보호자 4종 수신', '② 코멘트·검사결과 대조', '③ G-F-N 사료·간식 권장', '④ G-C-N 기록'];

  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  /* 4가지 안내 본문만 (인사·서명 없이) */
  function body() {
    var lines = ITEMS.map(function (t, i) { return (i + 1) + '. ' + t; });
    return ASK + '\n\n' + lines.join('\n') + '\n\n' + CLOSE;
  }

  /* 보호자 전달용 완성 문구
     o = { pet, guardian, hospital, contact, head:false, foot:false } */
  function build(o) {
    o = o || {};
    var pet = clean(o.pet), guardian = clean(o.guardian);
    var hosp = clean(o.hospital), contact = clean(o.contact);

    var head;
    if (pet && guardian) head = '🆘 ' + pet + ' (' + guardian + ' 님) — 아이가 안 좋을 때';
    else if (pet) head = '🆘 ' + pet + ' — 아이가 안 좋을 때';
    else if (guardian) head = '🆘 ' + guardian + ' 님 — 아이가 안 좋을 때';
    else head = '🆘 아이가 안 좋을 때 — 상태 확인 4가지';

    var foot = '';
    if (contact && hosp) foot = contact + '\n- ' + hosp;
    else if (contact) foot = contact;
    else if (hosp) foot = '- ' + hosp;

    var out = '';
    if (o.head !== false) out += head + '\n\n';
    out += body();
    if (o.foot !== false && foot) out += '\n\n' + foot;
    return out;
  }

  /* 화면에 보여줄 4가지 항목 */
  function items() { return ITEMS.slice(); }
  function ask() { return ASK; }
  function close() { return CLOSE; }
  function flow() { return FLOW.slice(); }
  function flowLine() { return FLOW.join(' → '); }

  return {
    ASK: ASK, ITEMS: ITEMS, CLOSE: CLOSE, FLOW: FLOW,
    ask: ask, close: close, items: items, flow: flow, flowLine: flowLine,
    body: body, build: build
  };
})();
