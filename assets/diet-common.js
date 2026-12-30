/* =========================================================
   굿모닝펫 식이·영양 면담 공통 (2026-12-30)
   ---------------------------------------------------------
   GFN 식이·영양 면담 → GHN(보호자) · GCN(원장님·근무자) · G30N 식이표
   한 기록(식단)을 세 화면이 같은 방식으로 그린다.

   기록 모양 (한 번의 면담)
   { id, d:'2026-12-30', by, g:보호자, p:아이, sp, br, kg,
     why:[관리할 것], basis:[{k:'원장님 코멘트', d, t}],
     sup:[{n, a:'계속|바꾸기|추가|쉬기', from, h:1(병원 취급품)}],
     food:[{n, a, day:'하루 45~50g', dmin, dmax, times, tr:전환일수, how, h, nut(직원용)}],
     snack:[{n, a:'추천|빼기', why, h}],
     tips:[], col:{t,u}, start:'YYYY-MM-DD', ghn }

   자료가 있는 곳
   · 보호자(GHN·식이표): assets/ghn/d/<GHN 기록 번호>.json  ← tools/diet_build.py 로 만든다
   · 원장님·근무자(GCN): Gcn 저장소 diet.json
   · 공유 서버(DIET.SV)가 정해지면 면담 화면에서 [저장]한 기록도 바로 함께 보인다
   ========================================================= */
(function (w) {
  var DIET = w.DIET || {};
  /* 공유 서버 주소 — docs/gfn-diet-server.gs 를 배포한 뒤 …/exec 주소를 넣는다. 비어 있으면 저장소 자료만 쓴다 */
  DIET.SV = DIET.SV || '';
  DIET.BASE = 'https://t01051327575-bit.github.io/petmate-guide/';
  if (/^(localhost|127\.)/.test(location.hostname) && !w.DIET_KEEP_BASE) DIET.BASE = location.origin + '/';   /* 내 컴퓨터에서 미리 보기 */
  var PEPPER = 'gmpet-ghn-2026';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  DIET.esc = esc;
  DIET.norm = function (s) {
    s = String(s == null ? '' : s).normalize('NFKC').replace(/[（]/g, '(').replace(/[）]/g, ')');
    s = s.replace(/\([^)]*\)/g, '');
    return s.replace(/[\s\/\\·.,\-_\[\]{}:;’'"~!?|@#$%^&*+=<>]/g, '').toLowerCase();
  };
  DIET.pk = function (pet, guardian) { return DIET.norm(pet) + '|' + DIET.norm(guardian); };
  DIET.md = function (d) { var m = String(d || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? (+m[2]) + '/' + (+m[3]) : String(d || ''); };
  DIET.ymd = function (d) { var m = String(d || '').match(/\d{2}(\d{2})-(\d{2})-(\d{2})/); return m ? m[1] + '.' + m[2] + '.' + m[3] : String(d || ''); };
  DIET.josa = function (name, a, b) {
    var c = String(name || '').charCodeAt(String(name || '').length - 1);
    if (!(c >= 0xac00 && c <= 0xd7a3)) return b;
    return (c - 0xac00) % 28 ? a : b;
  };
  /* 받침 있는 이름은 '이'를 붙여 부른다 (백설 → 백설이) */
  DIET.call = function (name) { return String(name || '') + DIET.josa(name, '이', ''); };

  /* GHN 기록 번호 찾기 — ghn-pet.js 와 같은 방법 */
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function keyOf(guardian, pet) {
    var raw = PEPPER + '|' + DIET.norm(pet) + '|' + (guardian === '*' ? '*' : DIET.norm(guardian));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)).then(function (b) { return hex(b).slice(0, 20); });
  }
  function jget(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  DIET.jget = jget;
  DIET.slugOf = function (guardian, pet) {
    function look(k) {
      return jget(DIET.BASE + 'assets/ghn/i/' + k.slice(0, 2) + '.json?v=20261228a').then(function (m) { return m[k] || null; }).catch(function () { return null; });
    }
    return keyOf(guardian, pet).then(look).then(function (s) {
      if (s || !guardian) return s;
      var sur = String(guardian).trim().charAt(0);
      if (!sur || String(pet).charAt(0) === sur) return null;
      return keyOf(guardian, sur + pet).then(look);
    });
  };

  /* 공유 서버 (JSONP) */
  /* 직원 키 — 이 기기에만 저장 (코드·저장소에는 없음) */
  DIET.key = function () { try { return localStorage.getItem('gfnDietKey') || ''; } catch (e) { return ''; } };
  DIET.askKey = function () {
    var k = window.prompt('식이상담 직원 키를 넣어 주세요 (이 기기에 기억해요)', '');
    if (k == null) return '';
    k = String(k).trim(); try { localStorage.setItem('gfnDietKey', k); } catch (e) {}
    return k;
  };
  DIET.sv = function (params) {
    return new Promise(function (ok, no) {
      if (!DIET.SV) { ok(null); return; }
      var cb = '__diet' + Date.now() + Math.floor(Math.random() * 1000);
      var s = document.createElement('script');
      if (DIET.key() && !params.k) params.k = DIET.key();
      var q = Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
      var t = setTimeout(function () { clean(); ok(null); }, 8000);
      function clean() { clearTimeout(t); try { delete w[cb]; } catch (e) { w[cb] = undefined; } s.remove(); }
      w[cb] = function (res) { clean(); ok(res); };
      s.onerror = function () { clean(); ok(null); };
      s.src = DIET.SV + (DIET.SV.indexOf('?') < 0 ? '?' : '&') + q + '&callback=' + cb;
      document.head.appendChild(s);
    });
  };
  DIET.save = function (rec) {
    if (!DIET.SV) return Promise.resolve(false);
    return fetch(DIET.SV, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'diet_save', k: DIET.key(), rec: rec }) }).then(function () { return true; }, function () { return false; });
  };

  /* 아이 한 마리의 면담 기록 모두 (최근 것이 먼저) */
  DIET.load = function (guardian, pet) {
    var fromRepo = DIET.slugOf(guardian, pet).then(function (slug) {
      if (!slug) return [];
      return jget(DIET.BASE + 'assets/ghn/d/' + slug + '.json?v=' + Date.now()).then(function (x) { return (x && x.list) || []; }).catch(function () { return []; });
    }).catch(function () { return []; });
    var fromSv = DIET.sv({ action: 'diet_get', key: DIET.pk(pet, guardian) }).then(function (x) { return (x && x.list) || []; });
    return Promise.all([fromRepo, fromSv]).then(function (r) { return DIET.merge(r[0].concat(r[1])); });
  };
  DIET.merge = function (list) {
    var seen = {}, out = [];
    list.forEach(function (x) { if (!x) return; var k = x.id || (x.d + '|' + x.p); if (seen[k]) return; seen[k] = 1; out.push(x); });
    return out.sort(function (a, b) { return String(b.d).localeCompare(String(a.d)); });
  };

  var ACT = { '계속': 'keep', '바꾸기': 'chg', '추가': 'add', '쉬기': 'rest', '추천': 'add', '빼기': 'rest' };
  function item(x, staff) {
    var h = '<li class="dt-it dt-' + (ACT[x.a] || 'keep') + '"><span class="dt-a">' + esc(x.a || '') + '</span>' +
      (x.from ? '<span class="dt-from">' + esc(x.from) + ' →</span> ' : '') +
      '<b>' + esc(x.n) + '</b>' + (x.h ? '<span class="dt-h" title="굿모닝펫에서 준비해 드릴 수 있는 제품">🏥 병원</span>' : '') +
      (x.day ? ' <span class="dt-day">' + esc(x.day) + (x.times ? ' · ' + x.times + '번 나눠' : '') + '</span>' : '') +
      (x.why ? ' <span class="dt-why">(' + esc(x.why) + ')</span>' : '') +
      (x.how ? '<div class="dt-how">' + esc(x.how) + '</div>' : '') +
      (staff && x.nut ? '<div class="dt-nut">📊 ' + esc(x.nut) + '</div>' : '') + '</li>';
    return h;
  }
  /* 식단 한 장 — staff:true 면 근거·영양 수치까지 */
  DIET.planHtml = function (rec, o) {
    o = o || {};
    var h = '';
    if (o.staff && rec.basis && rec.basis.length) {
      h += '<div class="dt-basis"><b>근거</b>' + rec.basis.map(function (b) {
        return '<div>· ' + esc(b.k) + (b.d ? ' ' + DIET.md(b.d) : '') + ' — ' + esc(b.t) + '</div>';
      }).join('') + '</div>';
    }
    if (rec.why && rec.why.length) h += '<div class="dt-why2">관리할 것 · ' + rec.why.map(esc).join(' · ') + '</div>';
    [['sup', '① 보조제'], ['food', '② 밥'], ['snack', '③ 간식']].forEach(function (s) {
      var L = rec[s[0]] || [];
      if (!L.length) return;
      h += '<div class="dt-sec"><div class="dt-st">' + s[1] + '</div><ul class="dt-ul">' + L.map(function (x) { return item(x, o.staff); }).join('') + '</ul></div>';
    });
    if (rec.tips && rec.tips.length) h += '<div class="dt-tips">💧 ' + rec.tips.map(esc).join(' · ') + '</div>';
    return h;
  };
  DIET.css = function () {
    if (document.getElementById('diet-css')) return;
    var st = document.createElement('style'); st.id = 'diet-css';
    st.textContent =
      '.dt-card{background:#fff;border:2px solid #f3b27a;border-radius:18px;padding:16px 16px 14px;margin:12px 0 14px;box-shadow:0 4px 14px rgba(240,138,36,.12)}' +
      '.dt-card h2{margin:0 0 2px;font-size:19px;font-weight:900;color:#a8530b;letter-spacing:-.02em}' +
      '.dt-card .dt-sub{font-size:13px;color:#7a6a5c;font-weight:700;margin:0 0 10px}' +
      '.dt-why2{font-size:13.5px;font-weight:800;color:#5b4636;background:#fff6ec;border-radius:10px;padding:7px 10px;margin:0 0 8px;line-height:1.5}' +
      '.dt-basis{font-size:13px;color:#4a4a4a;background:#f4f7fa;border-left:4px solid #2f86b5;border-radius:8px;padding:8px 10px;margin:0 0 8px;line-height:1.55}' +
      '.dt-basis b{color:#1f6f96;margin-right:4px}' +
      '.dt-sec{margin:10px 0 0}.dt-st{font-weight:900;font-size:16px;color:#2f2a25;margin:0 0 4px}' +
      '.dt-ul{list-style:none;margin:0;padding:0}.dt-it{padding:7px 2px;border-bottom:1px dashed #eadfd3;font-size:15.5px;line-height:1.5}' +
      '.dt-a{display:inline-block;min-width:44px;text-align:center;font-size:12.5px;font-weight:900;border-radius:20px;padding:1px 8px;margin-right:6px;background:#e8f4ee;color:#2f7d5b}' +
      '.dt-chg .dt-a{background:#e6f0fb;color:#1d5fa8}.dt-add .dt-a{background:#fff0e0;color:#b85e00}.dt-rest .dt-a{background:#f1f1f1;color:#777}' +
      '.dt-rest b{color:#777;text-decoration:line-through;text-decoration-color:#bbb}' +
      '.dt-from{color:#8a8a8a;font-size:14px}.dt-h{display:inline-block;margin-left:5px;font-size:11.5px;font-weight:800;color:#1f6f96;background:#eaf6fb;border:1px solid #cfe6f2;border-radius:10px;padding:0 6px;vertical-align:1px}' +
      '.dt-day{font-weight:900;color:#a8530b}.dt-why{color:#6b6b6b;font-size:14px}.dt-how{font-size:13.5px;color:#5f5f5f;margin:2px 0 0 52px}' +
      '.dt-nut{font-size:12.5px;color:#1f6f96;margin:2px 0 0 52px}' +
      '.dt-tips{margin:10px 0 0;font-size:14px;font-weight:800;color:#1f6f96;background:#eaf6fb;border-radius:10px;padding:7px 10px}' +
      '.dt-btns{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}.dt-btn{flex:1 1 150px;text-align:center;text-decoration:none;font-weight:900;font-size:15px;border-radius:13px;padding:11px 12px;background:#f08a24;color:#fff}' +
      '.dt-btn.l{background:#fff;color:#a8530b;border:2px solid #f3b27a}' +
      '.dt-old{margin:12px 0 0}.dt-old summary{cursor:pointer;font-weight:800;font-size:14px;color:#7a6a5c;padding:6px 0}.dt-old .dt-ob{border-top:1px solid #f0e4d8;padding:6px 0 0}';
    document.head.appendChild(st);
  };

  /* 30일 식이표 — 하루 단위 할 일 */
  DIET.addDays = function (ymd, n) {
    var p = String(ymd).split('-'); var dt = new Date(+p[0], +p[1] - 1, +p[2] + n);
    return dt.getFullYear() + '-' + ('0' + (dt.getMonth() + 1)).slice(-2) + '-' + ('0' + dt.getDate()).slice(-2);
  };
  /* 밥 바꾸기 단계 — tr일 동안 4단계 (¼ → ½ → ¾ → 전부) */
  DIET.mixOf = function (food, day) {
    var tr = Math.max(0, +food.tr || 0);
    if (food.a !== '바꾸기' || !tr) return { pct: 100, txt: '전부' };
    var q = Math.ceil(tr / 4) || 1;
    var step = Math.min(4, Math.floor((day - 1) / q) + 1);
    if (day > tr) step = 4;
    return { pct: step * 25, txt: ['', '¼', '½', '¾', '전부'][step] };
  };
  DIET.mealG = function (food) {
    if (!food.dmin || !food.times) return '';
    var a = Math.round(food.dmin / food.times), b = Math.round((food.dmax || food.dmin) / food.times);
    return a === b ? a + 'g' : a + '~' + b + 'g';
  };
  w.DIET = DIET;
})(window);
