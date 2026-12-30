/* =========================================================
   굿모닝펫 · 원장님 건강관리법 7종 (G-CARE7) 공통 런타임
   ---------------------------------------------------------
   각 페이지는 <script>window.HC = { ... }</script> 로 데이터만 넣고,
   이 파일이 ① 7종 탭 ② 상태 판정 ③ 관리포인트 ④ 오늘 할 일
   ⑤ 보호자 카톡 400자 를 그립니다.
   · 문구는 400자 이내 · 앞뒤 따옴표 없이 · 문단마다 빈 줄
   · 나이 라벨(노령·시니어·고령)은 쓰지 않습니다 (2026-12-11 확정)
   ========================================================= */
(function () {
  'use strict';
  var D = window.HC || null;
  if (!D || typeof G === 'undefined') return;
  var $ = G.q, $$ = G.qa;

  var NAV = [
    { k: 'heart', n: '심장', e: 'HEART', href: 'care-heart.html' },
    { k: 'kidney', n: '신장', e: 'KIDNEY', href: 'ckd.html' },
    { k: 'joint', n: '관절', e: 'JOINT', href: 'care-joint.html' },
    { k: 'skin', n: '피부', e: 'SKIN', href: 'care-skin.html' },
    { k: 'dental', n: '치과', e: 'DENTAL', href: 'care-dental.html' },
    { k: 'weight', n: '체중', e: 'WEIGHT', href: 'care-weight.html' },
    { k: 'cond', n: '컨디션', e: 'CONDITION', href: 'care-condition.html' }
  ];

  var state = { stage: 0, weight: null, target: null };

  /* ---------- 7종 탭 ---------- */
  (function nav() {
    var host = $('#hc-nav');
    if (!host) return;
    var h = '<a class="hub" href="care.html"><span class="n">7종</span><span class="k">전체</span></a>';
    h += NAV.map(function (x) {
      var on = x.k === D.key ? ' class="on"' : '';
      return '<a href="' + x.href + '"' + on + '><span class="n">' + x.n + '</span><span class="k">' + x.e + '</span></a>';
    }).join('');
    host.innerHTML = h;
  })();

  /* ---------- 1. 지금 상태 ---------- */
  var segHost = $('#hc-seg');
  if (segHost && D.grades) {
    segHost.innerHTML = D.grades.map(function (g) {
      return '<button type="button" data-s="' + g.k + '" aria-pressed="false">' + g.label + '</button>';
    }).join('');
    $$('#hc-seg button').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = parseInt(b.getAttribute('data-s'), 10);
        state.stage = state.stage === v ? 0 : v;
        $$('#hc-seg button').forEach(function (x) {
          x.setAttribute('aria-pressed', String(parseInt(x.getAttribute('data-s'), 10) === state.stage));
        });
        paint();
      });
    });
  }

  function grade() {
    if (!state.stage || !D.grades) return null;
    for (var i = 0; i < D.grades.length; i++) if (D.grades[i].k === state.stage) return D.grades[i];
    return null;
  }

  function paintStage() {
    var host = $('#hc-stage');
    if (!host) return;
    var g = grade();
    if (!g) {
      var staff = document.body.classList.contains('staff-mode');
      host.innerHTML = '<div class="callout"><b>위에서 지금 상태를 하나 고르세요.</b> 고른 단계에 맞는 관리포인트·오늘 할 일' + (staff ? '·보호자 문구' : '') + '가 함께 바뀝니다. ' +
        (D.stageHint ? D.stageHint : '') + '</div>';
      return;
    }
    host.innerHTML = '<div class="stg"><div class="no"><b>' + g.k + '</b><span>STEP</span></div>' +
      '<div class="tx"><div class="t1">' + g.label + '</div>' +
      '<div class="t2">' + (g.note || '') + '</div></div></div>' +
      (g.check ? '<div class="callout" style="margin-top:10px">' + g.check + '</div>' : '');
  }

  /* ---------- 2. 관리포인트 ---------- */
  var filter = 'on';
  var fseg = $('#hc-fseg');
  if (fseg) {
    $$('#hc-fseg button').forEach(function (b) {
      b.addEventListener('click', function () {
        filter = b.getAttribute('data-f');
        $$('#hc-fseg button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        paintPoints();
      });
    });
  }
  function on(p) { return state.stage > 0 && p.stages && p.stages.indexOf(state.stage) >= 0; }
  function range(p) {
    var a = p.stages || [];
    if (!a.length) return '';
    return a.length > 1 ? (a[0] + '~' + a[a.length - 1] + '단계') : (a[0] + '단계');
  }
  function paintPoints() {
    var host = $('#hc-points');
    if (!host || !D.points) return;
    var list = D.points.slice();
    if (filter === 'on' && state.stage > 0) list = list.filter(on);
    host.innerHTML = list.map(function (p) {
      var isOn = on(p);
      return '<article class="ckp' + (isOn ? ' on' : '') + '">' +
        '<div class="ckp-h"><span class="ckp-ic" aria-hidden="true">' + (p.ic || '•') + '</span>' +
        '<div class="nm"><b>' + p.nm + '</b><span class="act">' + p.act + '</span></div></div>' +
        (p.q ? '<div class="ckp-q"><b>원장님 코멘트</b>' + p.q + '</div>' : '') +
        (p.d ? '<p class="ckp-d">' + p.d + '</p>' : '') +
        '<div class="ckp-t"><span class="pill">' + range(p) + '</span>' +
        (isOn ? '<span class="pill now2">지금 단계</span>' : '') +
        (p.qd ? '<span class="tiny" style="align-self:center">' + p.qd + '</span>' : '') +
        '</div></article>';
    }).join('');
  }
  var pcopy = $('#hc-pcopy');
  if (pcopy) {
    pcopy.addEventListener('click', function () {
      var st = state.stage;
      var lines = (D.points || []).filter(function (p) { return !st || (p.stages || []).indexOf(st) >= 0; })
        .map(function (p) { return '■ ' + p.nm + ' << ' + p.act; });
      var head = '[' + D.name + ' 관리포인트' + (st ? ' · ' + st + '단계' : '') + ']\n';
      G.copy(head + lines.join('\n')).then(function (ok) {
        toast(ok ? '관리포인트를 복사했습니다' : '복사가 막혔어요. 길게 눌러 직접 복사해 주세요');
      });
    });
  }

  /* ---------- 3. 오늘 할 일 · 재검 ---------- */
  function paintTodo() {
    var t = $('#hc-todo');
    if (t) {
      var list = state.stage && D.todo ? (D.todo[state.stage] || []) : [];
      if (!list.length) {
        t.innerHTML = '<div class="callout">단계를 고르면 <b>오늘 집에서 할 일</b>이 여기에 나옵니다. 지금은 전체 원칙만 보여드립니다.' +
          '<ul class="tdl" style="margin-top:8px">' + (D.todoAll || []).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
      } else {
        t.innerHTML = '<ul class="tdl">' + list.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>';
      }
    }
    var r = $('#hc-recheck');
    if (r) {
      var rc = state.stage && D.recheck ? D.recheck[state.stage] : (D.recheckAll || '');
      r.innerHTML = rc || '';
    }
    var rf = $('#hc-redflag');
    if (rf && D.redflag) {
      rf.innerHTML = '<div class="rf"><b>이럴 땐 기다리지 말고 병원에 연락하세요</b><ul>' +
        D.redflag.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
    }
  }

  /* ---------- 3-1. 체중 계산기 (체중 페이지 전용) ---------- */
  function paintWeight() {
    if (!$('#hc-wres') && !$('#hc-w')) return;  /* 체중 페이지에만 있는 칸 */
    var w = parseFloat(($('#hc-w') || {}).value);
    var tg = parseFloat(($('#hc-wt') || {}).value);
    state.weight = isFinite(w) && w > 0 ? w : null;
    state.target = isFinite(tg) && tg > 0 ? tg : null;
    var out = '';
    if (state.weight) {
      var rer = 70 * Math.pow(state.weight, 0.75);
      var keep = rer * 1.2;
      var diet = (state.target ? 70 * Math.pow(state.target, 0.75) : rer) * 1.0;
      out += '지금 체중 <b>' + state.weight + ' kg</b> · 하루 필요 열량(RER) <b>' + Math.round(rer) + ' kcal</b><br>';
      out += '현재 체중 유지 급여량 기준 <b>' + Math.round(keep) + ' kcal</b> (활동량에 따라 조정)<br>';
      if (state.target) {
        out += '목표 <b>' + state.target + ' kg</b> 까지 줄일 때 <b>' + Math.round(diet) + ' kcal</b> 안에서 나눠 주세요.';
      } else {
        out += '목표 체중을 넣으면 <b>감량 급여량</b>까지 계산합니다.';
      }
    } else {
      out = '체중을 넣으면 하루 열량과 급여량 기준이 나옵니다. 간식 양은 이 안에 포함해서 계산하세요.';
    }
    var res = $('#hc-wres');
    if (res) res.innerHTML = out;
  }
  ['hc-w', 'hc-wt'].forEach(function (id) {
    var el = $('#' + id);
    if (el) el.addEventListener('input', paintWeight);
  });

  /* ---------- 4. 보호자 카톡 ---------- */
  function build(st) {
    var s = G.settings();
    var g = (($('#guardian') || {}).value || '').trim() || '보호자';
    var p = (($('#pet') || {}).value || '').trim() || '우리 아이';
    var n = state.stage;
    var head = '🐾 ' + g + ' 님, ' + p + ' ' + D.kakao.title + ' 관리 안내입니다.';
    if (!n) {
      return head + '\n\n' + D.kakao.ready + '\n\n' +
        '궁금한 점은 카톡으로 편하게 물어보세요. 늘 굿모닝을 위해 함께하겠습니다.\n- ' + s.hospital;
    }
    var gd = grade();
    var today = (D.kakao.today && D.kakao.today[n]) || [];
    var rc = (($('#recheck') || {}).value || '').trim() ||
      (D.recheckShort && D.recheckShort[n]) || D.recheckShortAll || '';
    var paras = [head];
    var step = gd ? ('지금은 ' + n + '단계 · ' + gd.label + '에 해당합니다. ') : '';
    paras.push(step + (D.kakao.stage && D.kakao.stage[n] ? D.kakao.stage[n] : gd ? gd.note : ''));
    if (today.length) paras.push('오늘부터 챙겨 주세요.\n' + today.map(function (x) { return '· ' + x; }).join('\n'));
    if (D.recheckLine && D.recheckLine[n]) paras.push(D.recheckLine[n]);
    else if (rc) paras.push(rc + ' 뒤에 다시 확인하겠습니다.');
    paras.push('궁금한 점은 카톡으로 편하게 물어보세요. 늘 굿모닝을 위해 함께하겠습니다.\n- ' + s.hospital);
    var text = paras.join('\n\n');
    if (G.count(text) > 400) { paras.splice(2, 1); text = paras.join('\n\n'); }
    if (G.count(text) > 400) { paras.splice(1, 1); text = paras.join('\n\n'); }
    if (G.count(text) > 400) text = G.cut(text, 400);
    return text;
  }

  var kit = null;
  if ($('#out')) {
    kit = G.outKit({
      num: 4,
      title: '보호자 안내 문구',
      sub: '400자 이내 · 앞뒤 따옴표 없이 · 문단마다 빈 줄',
      mount: '#out',
      noShort: true,
      build: build,
      note: '앞뒤 따옴표 없이 그대로 붙여넣으면 됩니다. 병원 이름·카톡 주소는 병원 설정 값을 따릅니다. 이 페이지에는 원장님 기준 표가 같이 있어서 <b>링크는 보내지 않습니다</b>.'
    });
  }

  ['guardian', 'pet', 'recheck'].forEach(function (id) {
    var el = $('#' + id);
    if (el) el.addEventListener('input', function () { if (kit) kit.refresh(); });
  });

  function toast(msg) {
    try {
      var d = document.createElement('div');
      d.textContent = msg;
      d.style.cssText = 'position:fixed;left:50%;bottom:26px;transform:translateX(-50%);background:#173240;color:#fff;' +
        'padding:10px 16px;border-radius:12px;font-size:13px;font-weight:800;z-index:9999;opacity:.96';
      document.body.appendChild(d);
      setTimeout(function () { d.remove(); }, 1800);
    } catch (e) {}
  }

  function paint() {
    paintStage();
    paintPoints();
    paintTodo();
    if (kit) kit.refresh();
    var rcEl = $('#recheck');
    if (rcEl && state.stage && D.recheckHint && !rcEl.getAttribute('data-ph')) {
      rcEl.setAttribute('data-ph', '1');
      rcEl.placeholder = D.recheckHint[state.stage] || rcEl.placeholder;
    }
  }

  try { G.prefill(); } catch (e) {}
  try {
    var q = new URLSearchParams(window.location.search);
    var wv = q.get('weight');
    if (wv && $('#hc-w')) { $('#hc-w').value = wv; }
  } catch (e) {}
  paint();
  paintWeight();
})();
