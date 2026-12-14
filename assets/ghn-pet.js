/* =========================================================
   굿모닝펫 GHN · 보호자 화면 (내 아이 건강관리표)
   ---------------------------------------------------------
   주소: ghn.html#guardian=박윤아&pet=타리  (또는 ?guardian=&pet=)
   자료: assets/ghn/p/<hash>.json  ← 아이별 기록(빌드로 생성)
        assets/ghn/i/<2>.json     ← 이름 → 기록 찾기(해시 인덱스)
   원칙: 없는 자료는 지어내지 않습니다. 확인된 숫자만 이유에 씁니다.
   ========================================================= */
(function () {
  'use strict';
  var PEPPER = 'gmpet-ghn-2026';
  var BASE = location.origin + location.pathname.replace(/[^/]*$/, '');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var el = function (tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function md(s) {                       /* 2026-11-03 → 11/03 */
    s = String(s || '');
    return s.length >= 10 ? s.slice(5, 7) + '/' + s.slice(8, 10) : s;
  }
  function mdy(s) {                      /* 2026-11-03 → 2026. 11. 03 */
    s = String(s || '');
    return s.length >= 10 ? s.slice(0, 4) + '. ' + s.slice(5, 7) + '. ' + s.slice(8, 10) : s;
  }
  function yd(s) {                        /* 2026-11-03 → 26.11.03 */
    s = String(s || '');
    return s.length >= 10 ? s.slice(2, 4) + '.' + s.slice(5, 7) + '.' + s.slice(8, 10) : s;
  }
  function wd(s) {
    try {
      var d = new Date(String(s) + 'T00:00:00');
      return ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    } catch (e) { return ''; }
  }
  function norm(s) {
    s = String(s == null ? '' : s).normalize('NFKC').replace(/[（]/g, '(').replace(/[）]/g, ')');
    s = s.replace(/\([^)]*\)/g, '');
    return s.replace(/[\s\/\\·.,\-_\[\]{}:;’'"~!?|@#$%^&*+=<>]/g, '').toLowerCase();
  }
  function hex(buf) {
    return Array.prototype.map.call(new Uint8Array(buf), function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }
  function keyOf(guardian, pet) {
    var raw = PEPPER + '|' + norm(pet) + '|' + (guardian === '*' ? '*' : norm(guardian));
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('이 브라우저에서는 기록을 열 수 없습니다'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
      .then(function (b) { return hex(b).slice(0, 20); });
  }
  function jget(u) {
    return fetch(u, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  /* ---------------- 주소에서 이름 읽기 ---------------- */
  var qs = new URLSearchParams(location.search);
  var hs = new URLSearchParams(location.hash.replace(/^#/, ''));
  var PET = (qs.get('pet') || hs.get('pet') || '').trim();
  var GUARD = (qs.get('guardian') || qs.get('owner') || hs.get('guardian') || hs.get('owner') || '').trim();
  if (!PET) {                              /* 이름이 없으면 직원 화면 그대로 */
    window.addEventListener('hashchange', function () {
      if (/#.*(guardian|owner|pet)=/.test(location.hash)) location.reload();
    });
    return;
  }

  document.body.classList.add('guard');
  var staff = document.getElementById('wStaff');
  var host = document.getElementById('wGuard');
  if (staff) staff.hidden = true;
  host.hidden = false;

  var REC = null, SLUG = '', ANS = { q1: '', q1c: [], q1t: '', q2: '', q2sel: [], q3: '', q3t: '', lump: '', memo: '' };
  var PHOTOS = [];            /* 1번 '있어요' 안에서 고른 혹·피부 사진 (최대 4장) */
  var PHOTO_MAX = 4;
  var PHOTOK = 'ghn_ph_v1::';
  var K = 'ghn_ans_v1::';
  var SENTK = 'ghn_sent_v1::';
  /* 병원 접수 — GHN_실시간_수신_웹훅(GCN_실시간_데이터 시트 '예약' 탭 + 접수 메일).
     기존 /staff 접수함 API는 다른 도메인 POST를 막아(CORS) 이 경로를 씁니다. */
  var WEBHOOK = 'https://script.google.com/macros/s/AKfycbwOjKRtTmQRz7_w9b4jAnv1XjyqhSqrepfNS0BfAvVVtl7B3VgjGTi3HLqX34PPG8aAzQ/exec';
  var TEST = (qs.get('test') === '1');   /* ?test=1 — 시트에 쓰지 않는 연동 시험 */

  /* ================= 자료 찾기 ================= */
  function findRecord() {
    return keyOf(GUARD, PET).then(function (key) {
      return jget(BASE + 'assets/ghn/i/' + key.slice(0, 2) + '.json?v=20261214d')
        .then(function (m) { return m[key] || null; })
        .catch(function () { return null; })
        .then(function (slug) {
          if (!slug && GUARD) {          /* 보호자 없이 아이 이름만 보낸 경우 */
            return keyOf('*', PET).then(function (k2) {
              return jget(BASE + 'assets/ghn/i/' + k2.slice(0, 2) + '.json?v=20261214d')
                .then(function (m) { return m[k2] || null; }).catch(function () { return null; });
            });
          }
          return slug;
        })
        .then(function (slug) {
          if (!slug) return null;
          SLUG = slug;
          return jget(BASE + 'assets/ghn/p/' + slug + '.json?v=20261214d');
        });
    });
  }

  /* ================= 제품 수치·이유 ================= */
  function numOf(name) {
    if (typeof window.GHN_NUM_FIND !== 'function') return null;
    return window.GHN_NUM_FIND(name);
  }
  function formOf(name, num) {
    if (num && num.form) return num.form;
    var n = String(name || '');
    if (/캔|파우치/.test(n)) return '습식';
    if (/화식/.test(n)) return '화식';
    if (/반습식/.test(n)) return '반습식';
    if (/주사|앰플|vial|수액/.test(n)) return '주사';
    if (/G\/D|지디|화식/.test(n)) return '화식';
    if (/사상충|넥스가드|심패리카|레볼루션|하트가드|넵트라|브라벡토|접종|백신/.test(n)) return '예방';
    if (/\d(\.\d+)?kg/i.test(n) && /사료|처방식|USF|S\/O|GI\/A|\bLF|K\/F|J\/F|O\/F|A3/.test(n)) return '건식';
    if (/샴푸|물티슈|방향제|패드|칫솔|배변|세정/.test(n)) return '용품';
    if (/캡슐|정\b|포\b|시럽|액상|파우더|분말|캡|타블릿|fibor|fib|\dml/i.test(n)) return '보조제';
    if (/사료|처방식|키블/.test(n)) return '건식';
    if (/간식|껌|트릿|츄/.test(n)) return '간식';
    if (/영양제|유산균|보조|프로바이오|엑스토닌|락토|젤|겔|\d+g\b/.test(n)) return '보조제';
    return '제품';
  }
  function numLine(name, nowList) {
    var r = numOf(name);
    if (!r) return '';
    var bits = [];
    if (r.f != null) bits.push('지방 <span class="fig">' + r.f + '%</span>');
    if (r.p != null) bits.push('단백 <span class="fig">' + r.p + '%</span>');
    if (r.fib != null) bits.push('조섬유 <span class="fig">' + r.fib + '%</span>');
    if (r.moist != null) bits.push('수분 <span class="fig">' + r.moist + '%</span>');
    if (!bits.length) return '';
    /* 지금 먹는 것과 나란히 — 같은 제품은 비교하지 않습니다 */
    var cur = null;
    (nowList || []).forEach(function (f) {
      if (cur) return;
      var x = numOf(f.n || f);
      if (x && x.id !== r.id && x.f != null) cur = x;
    });
    var cmp = '';
    if (cur && r.f != null && cur.f > r.f) {
      var diff = Math.round((cur.f - r.f) * 10) / 10;
      var ratio = Math.round((cur.f / r.f) * 10) / 10;
      var pct = Math.round((r.f / cur.f) * 100);
      cmp = ' — 지금 급여 중인 ' + esc(cur.id) + '(' + cur.f + '%)의 ' +
        (pct <= 5 ? '1/20 이하' : pct + '% 수준') + (pct <= 60 ? '' : ' (' + diff + '%p 낮음)');
    }
    return bits.join(' · ') + cmp;
  }

  /* ================= 추천 목록 만들기 ================= */
  var ANIMAL = { 개: '강아지', 고양이: '고양이' };

  function tagCrit(tags) {
    if (!tags.length) return '';
    var t = G_PRODUCTS.tag(tags[0]);
    if (!t) return '';
    return '<b>' + esc(t.ko) + '</b> — ' + esc(t.explain || t.care || '');
  }
  function tagPicks(tagId, cat, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var p = G_PRODUCTS.pick(tagId, cat, i);
      if (p) out.push({ n: p.name, why: p.why || '', rank: i + 1 });
    }
    return out;
  }
  function buildPlan(rec) {
    var cur = (window.GHN_CUR || {})[SLUG] || null;
    var nowList = [];
    (rec.pu || []).forEach(function (x) {
      if ((x.k === '밥' || x.k === '간식') && nowList.length < 4) nowList.push(x);
    });
    if (cur && cur.now) nowList = cur.now.concat(nowList);
    if (cur) {
      var nowNote = cur.nowNote || '';
      /* 카테고리별 순위표(밥 1·2·3 / 보조제 1·2 / 간식 1)가 적혀 있으면 그대로 그립니다 */
      if (cur.cats && cur.cats.length) {
        var cats = [], cflat = [];
        cur.cats.forEach(function (ct) {
          var items = [];
          (ct.items || []).forEach(function (x, i) {
            var one = { n: x.n, why: x.why || '', form: x.form || '', tag: x.tag || '',
              note: x.note || '', rank: x.rank || (i + 1) };
            items.push(one); cflat.push(one);
          });
          cats.push({ icon: ct.icon || '', title: ct.title || '', items: items });
        });
        return { crit: cur.crit, diet: cflat, sup: [], now: nowList, cats: cats, nowNote: nowNote };
      }
      /* (옛 형식) 1·2·3순위 묶음이 적혀 있으면 그 순서 그대로 그립니다 */
      if (cur.steps && cur.steps.length) {
        var steps = [], flat = [];
        cur.steps.forEach(function (st) {
          var items = [];
          (st.items || []).forEach(function (x) {
            var one = { n: x.n, why: x.why || '', form: x.form || '', tag: x.tag || '' };
            items.push(one); flat.push(one);
          });
          steps.push({ n: st.n, title: st.title || '', items: items });
        });
        return { crit: cur.crit, diet: flat, sup: [], now: nowList, steps: steps, nowNote: nowNote };
      }
      var d0 = (cur.diet || []).slice(), s0 = (cur.sup || []).slice();
      d0.forEach(function (d, i) { d.rank = i + 1; });
      s0.forEach(function (x, i) { x.rank = i + 1; });
      return { crit: cur.crit, diet: d0, sup: s0, now: nowList, nowNote: nowNote };
    }
    var tags = (window.G_PRODUCTS && G_PRODUCTS.detect) ? G_PRODUCTS.detect(rec.tagsrc || '', 3) : [];
    var diet = [], sup = [];
    if (tags.length) {
      diet = tagPicks(tags[0], 'food', 3);
      if (tags[1] && diet.length < 3) {
        var extraFood = tagPicks(tags[1], 'food', 1);
        if (extraFood.length && !diet.some(function (d) { return d.n === extraFood[0].n; })) diet.push(extraFood[0]);
      }
      diet = diet.slice(0, 3);
      sup = tagPicks(tags[0], 'sup', 2);
      if (tags[1]) {
        var s2 = tagPicks(tags[1], 'sup', 1);
        if (s2.length && !sup.some(function (s) { return s.n === s2[0].n; })) sup.push(s2[0]);
      }
      /* 숫자가 확인된 제품을 앞으로 */
      diet.sort(function (a, b) { return (numOf(b.n) ? 1 : 0) - (numOf(a.n) ? 1 : 0); });
      diet.forEach(function (d, i) { d.rank = i + 1; });
      sup.forEach(function (x, i) { x.rank = i + 1; });
    }
    return { crit: tagCrit(tags), diet: diet, sup: sup, now: nowList, nowNote: '', tags: tags };
  }

  var STOP = { '처방제': 1, '처방': 1, '단품': 1, '냉장': 1, '낱개': 1, '캡슐': 1, '1달': 1, '1kg': 1, '1.5kg': 1, '100g': 1, '제품': 1 };
  function tokens(s) {
    return String(s || '').toLowerCase().split(/[^0-9a-z가-힣]+/).filter(function (t) {
      return t.length >= 3 && !STOP[t] && !/^[0-9]+$/.test(t);
    });
  }
  function againList(rec, plan) {
    var used = {};
    plan.diet.concat(plan.sup).forEach(function (x) {
      tokens(x.n).forEach(function (t) { used[t] = 1; });
      used[norm(x.n).slice(0, 6)] = 1;
    });
    var out = [], seenLabel = {};
    (rec.pu || []).forEach(function (x) {
      if (out.length >= 4) return;
      if (['밥', '간식', '보조제', '예방약'].indexOf(x.k) < 0) return;   /* 샴푸·용품은 준비 목록에서 뺀다 */
      var tk = tokens(x.n);
      if (tk.some(function (t) { return used[t]; })) return;
      var label = (String(x.n).split(' · ')[0] || '').slice(0, 12);
      if (label && seenLabel[label]) return;     /* 같은 묶음(약용샴푸 1회용 4종)은 한 번만 */
      if (label) seenLabel[label] = 1;
      out.push(x);
    });
    return out;
  }

  /* ================= 화면 그리기 ================= */
  function save() {
    try { localStorage.setItem(K + SLUG, JSON.stringify(ANS)); } catch (e) {}
  }
  function savePhotos() {
    try {
      sessionStorage.setItem(PHOTOK + SLUG, JSON.stringify(PHOTOS.map(function (p) {
        return { name: p.name, b64: p.b64 };
      })));
    } catch (e) {}
  }
  function restorePhotos() {
    try {
      var v = JSON.parse(sessionStorage.getItem(PHOTOK + SLUG) || '[]');
      if (Array.isArray(v)) {
        PHOTOS = v.filter(function (p) { return p && p.b64; }).slice(0, PHOTO_MAX).map(function (p) {
          return { name: p.name || '혹사진.jpg', b64: p.b64, url: 'data:image/jpeg;base64,' + p.b64 };
        });
      }
    } catch (e) { PHOTOS = []; }
  }
  function restore() {
    try {
      var v = JSON.parse(localStorage.getItem(K + SLUG) || 'null');
      if (v) ANS = Object.assign(ANS, v);
    } catch (e) {}
  }

  /* 오늘 날짜 YYYY-MM-DD (기기 시간 기준) */
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  /* 마지막 내원일 — 기록에 남은 날짜(lv·코멘트·구매·결과지·방문기록) 중
     오늘 이하 가장 최근 날짜. lv 가 오래된 경우(코멘트만 최신)도 바로잡습니다. */
  function lastVisitOf(rec) {
    var t = todayStr(), c = [];
    function add(d) {
      d = String(d == null ? '' : d).slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d <= t) c.push(d);
    }
    add(rec.lv);
    if (rec.cm) add(rec.cm.d);
    (rec.cmList || []).forEach(function (x) { if (x) add(x.d); });
    (rec.pu || []).forEach(function (x) { if (x) add(x.d); });
    (Array.isArray(rec.pdf) ? rec.pdf : (rec.pdf ? [rec.pdf] : [])).forEach(function (x) { if (x) add(x.d); });
    if (rec.pv) add(rec.pv.d1);
    (rec.vs || []).forEach(add);          /* 예약·내원 기록에서 확인된 방문일 */
    if (!c.length) return rec.lv || '';
    c.sort();
    return c[c.length - 1];
  }

  function renderHead(rec) {
    $('#ghWho').textContent = (rec.g || GUARD) + ' 보호자님';
    $('#ghPet').textContent = rec.p;
    var sub = [];
    if (rec.br) sub.push(rec.br);
    var lv = lastVisitOf(rec);
    if (lv) sub.push('마지막 내원 ' + mdy(lv));
    $('#ghSub').textContent = sub.join(' · ');
    var chips = [];
    if (rec.na && rec.na.d) {
      chips.push('<span>다음 예약 <b>' + mdy(rec.na.d) + '(' + wd(rec.na.d) + ')' +
        (rec.na.t ? ' ' + esc(rec.na.t) : '') + '</b></span>');
    }
    if (rec.pc) chips.push('<span>올해 구매 <b>' + rec.pc + '회</b></span>');
    $('#ghChips').innerHTML = chips.join('');
  }

  function qBlock(num, title, sub) {
    return '<div class="qcard"><div class="qh"><span class="qn">' + num + '</span><h2>' + title + '</h2></div>' +
      (sub ? '<div class="qsub">' + sub + '</div>' : '') + '<div class="qbody"></div></div>';
  }

  /* ================= 서명·안내 말풍선 ================= */
  function doctorLine() {
    var d = el('div', 'docrow');
    d.innerHTML = '<img class="face" src="' + BASE + 'assets/img/echo/doctor_jang.jpg" alt="장봉환 대표원장">' +
      '<div class="who"><b>장봉환</b><span>굿모닝펫동물병원 대표원장</span></div>' +
      '<img class="sig" src="' + BASE + 'assets/img/echo/sig_jang.png" alt="장봉환 원장 친필 사인">';
    return d;
  }
  function mentorLine(head, sub) {
    var d = el('div', 'mentor');
    d.innerHTML = '<img class="face" src="' + BASE + 'assets/img/heejin.jpg" alt="유희진 경영부원장">' +
      '<div class="bub"><b>' + esc(head) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
    return d;
  }

  function renderQuestions(rec, plan) {
    var body = $('#ghBody');
    body.innerHTML = '';

    /* ---------- 1. 자세히 보고 싶은 곳 ---------- */
    var d1 = el('div', 'anchor');
    d1.id = 'q1';
    d1.innerHTML = qBlock(1, '자세히 보고 싶은 곳 있나요?', '피부병변·혹·불편한 곳을 알려주세요');
    var b1 = $('.qbody', d1);
    var g1 = el('div', 'big2');
    g1.innerHTML = '<button type="button" data-v="no">없어요</button><button type="button" data-v="yes">있어요</button>';
    b1.appendChild(g1);
    var o1 = el('div', 'open'); o1.hidden = true;
    var ph = photoBlock(g1, o1);
    var chips = ['피부·털', '귀', '눈', '치아·입', '관절·다리', '배변·소변', '기침·호흡', '기타'];
    var ch = el('div', 'chips');
    chips.forEach(function (c) {
      var b = el('button', '', c); b.type = 'button'; b.dataset.c = c;
      b.addEventListener('click', function () {
        b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
        ANS.q1c = Array.prototype.map.call(ch.querySelectorAll('button[aria-pressed="true"]'), function (x) { return x.dataset.c; });
        save();
      });
      ch.appendChild(b);
    });
    o1.appendChild(ch);
    var ta1 = el('textarea', 'tin');
    ta1.placeholder = '예: 오른쪽 귀를 3일 전부터 자꾸 긁어요';
    ta1.style.marginTop = '9px';
    ta1.addEventListener('input', function () { ANS.q1t = ta1.value; save(); });
    o1.appendChild(ta1);
    if (rec.lb && !(rec.lumps && rec.lumps.recs && rec.lumps.recs.length)) {
      var lb = el('div', 'lumpbox');
      var parts = [];
      if (rec.lb.marks) parts.push(esc(rec.lb.marks));
      if (rec.lb.last) parts.push('최근 확인 ' + mdy(rec.lb.last));
      if (rec.lb.note) parts.push(esc(rec.lb.note.slice(0, 200)));
      else if (rec.lb.op) parts.push(esc(rec.lb.op));
      lb.innerHTML = '<b>🩺 지난번에 기록된 곳</b>' + parts.join('<br>');
      o1.appendChild(lb);
    }
    if (ph) o1.appendChild(ph);
    b1.appendChild(o1);
    [].forEach.call(g1.querySelectorAll('button'), function (b) {      b.addEventListener('click', function () {
        ANS.q1 = b.dataset.v;
        [].forEach.call(g1.querySelectorAll('button'), function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        o1.hidden = ANS.q1 !== 'yes';
        save();
      });
    });
    body.appendChild(d1);
    var lc = lumpCard(rec);
    if (lc) body.appendChild(lc);

    /* ---------- 2. 미리 준비 ---------- */
    var d2 = el('div', 'anchor');
    d2.id = 'q2';
    d2.innerHTML = qBlock(2, '미리 준비해드릴 것이 있나요?', '지난 구매내역과 이번 추천을 보고 골라주세요');
    var b2 = $('.qbody', d2);
    var g2 = el('div', 'big2');
    g2.innerHTML = '<button type="button" data-v="no">없어요</button><button type="button" data-v="yes">있어요</button>';
    b2.appendChild(g2);
    b2.insertBefore(mentorLine('곧 필요해요', '지난 구매로 보면 이번에 떨어질 때가 됐어요 · 아래에서 골라주세요'), g2);
    var o2 = el('div', 'open'); o2.hidden = true;

    if (plan.now.length) {
      var nf = el('div', 'nowfood');
      var nl = plan.now.slice(0, 4).map(function (x) {
        var nn = numOf(x.n);
        return esc(String(x.n).slice(0, 30)) + (nn && nn.f != null ? ' <span class="nv">지방 ' + nn.f + '%</span>' : '');
      });
      nf.innerHTML = '<b style="display:block;margin-bottom:3px">지금 먹고 있는 것</b>' + nl.join(' · ') +
        (plan.nowNote ? '<div class="nn">' + esc(plan.nowNote) + '</div>' : '');
      o2.appendChild(nf);
    }

    /* ---------- 제품 썸네일 (assets/prod-*.jpg) + 사진 검색 링크 ---------- */
    var PROD_IMG = {
      heartworm: 'assets/prod-heartworm.jpg', food: 'assets/prod-food.jpg',
      supplement: 'assets/prod-supplement.jpg', joint: 'assets/prod-joint.jpg',
      eye: 'assets/prod-eye.jpg', ear: 'assets/prod-ear.jpg',
      dental: 'assets/prod-dental.jpg', care: 'assets/prod-care.jpg'
    };
    var PROD_EMO = { heartworm: '💊', food: '🍽️', supplement: '🌿', joint: '🦴', eye: '👁️', ear: '🧴', dental: '🦷', care: '🏥' };
    function prodKey(name, kind) {
      var s = String(name || '');
      if (/안약|안연고|점안|결막|각막|옵티뮨/.test(s)) return 'eye';
      if (/치약|칫솔|덴탈|구강|덴톨|스케일링|치석|덴티/.test(s)) return 'dental';
      if (/사상충|넥스가드|심패리카|레볼루션|애드보킷|브라벡토|프론트라인|하트가드|구충|예방약|백신/.test(s)) return 'heartworm';
      if (/관절|리브렐라|콘드로|글루코사민|조인트|카르프로펜/.test(s)) return 'joint';
      if (/샴푸|귀\s*세정|이어|목욕|농피증|마보클린/.test(s)) return 'ear';
      if (/영양제|비타민|유산균|프로바이오|오메가|프로멕스|콤플리|엑티베이트|레날|실리마린|FMT|췌장|효소|파우더|분말|면역/.test(s)) return 'supplement';
      if (kind === 'sup') return 'supplement';   /* ■ 함께 드리면 좋은 것 */
      if (/사료|화식|습식|건식|키블|파우치|캔|지디|닥터마스터|GI\/A|시그니처바이|로얄캐닌|힐스|오리젠|아카나|USF/.test(s)) return 'food';
      if (kind === 'again') return 'care';       /* ■ 지난번에 사가신 것 */
      return 'food';                             /* ■ 식단 추천 순위 */
    }
    function photoSearch(name) {
      var clean = String(name || '').replace(/^[^·]{1,10}\s*·\s*/, '').replace(/\([^)]*\)/g, ' ').trim();
      return 'https://search.naver.com/search.naver?where=image&sm=tab_jum&query=' +
        encodeURIComponent(clean + ' 동물병원');
    }

    function makeOpt(it, kind) {
      var btn = el('button', 'opt'); btn.type = 'button';
      btn.dataset.n = it.n;
      btn.setAttribute('aria-pressed', ANS.q2sel.indexOf(it.n) >= 0 ? 'true' : 'false');
      var nm = numOf(it.n);
      var form = formOf(it.n, nm);
      var rank = kind === 'again' ? '<span class="rank again">지난 구매</span>'
        : (kind === 'sup' ? '<span class="rank">추천 ' + (it.rank || 1) + '</span>'
          : (kind === 'step' ? '' : '<span class="rank">' + (it.rank || 1) + '순위</span>'));
      var tag = it.tag ? '<span class="tag">' + esc(it.tag) + '</span>' : '';
      var disp = String(it.n).replace(new RegExp('^' + form + '\\s*·\\s*'), '');
      var whyNum = numLine(it.n, plan.now);
      var whyBits = [];
      if (whyNum) whyBits.push(whyNum);
      if (it.why) whyBits.push(esc(it.why));
      var meta = '';
      if (kind === 'again') meta = md(it.d) + ' 구매' + (it.c && it.c > 1 ? ' · ' + it.c + '회' : '') + (it.q && it.q <= 30 ? ' · ' + it.q + '개' : '');
      var pkey = prodKey(it.n, kind);
      var thumb = '<span class="pthumb"><img src="' + BASE + PROD_IMG[pkey] + '" alt="" loading="lazy" decoding="async"' +
        ' onerror="this.remove()"><span class="pfb">' + PROD_EMO[pkey] + '</span></span>';
      btn.innerHTML = '<span class="bx">✓</span>' + thumb + '<span class="tx">' +
        '<span class="nm">' + rank + tag + '<span class="form">' + esc(form) + '</span>' + esc(disp) + '</span>' +
        (whyBits.length ? '<span class="why">: ' + whyBits.join(' · ') + '</span>' : '') +
        (it.note ? '<span class="meta">' + esc(it.note) + '</span>' : '') +
        (meta ? '<span class="meta">' + meta + '</span>' : '') + '</span>';
      btn.addEventListener('click', function () {
        var on = btn.getAttribute('aria-pressed') === 'true';
        btn.setAttribute('aria-pressed', on ? 'false' : 'true');
        var i = ANS.q2sel.indexOf(it.n);
        if (i >= 0) ANS.q2sel.splice(i, 1); else ANS.q2sel.push(it.n);
        save();
      });
      /* 제품 행 + 사진 보기 링크(행 안에 안 들어가게 밖에 — 누르면 새 창) */
      var row = el('div', 'optrow');
      row.appendChild(btn);
      var foot = el('div', 'pfoot');
      var pa = el('a', 'pphoto', '🔍 사진 보기');
      pa.href = photoSearch(it.n);
      pa.target = '_blank'; pa.rel = 'noopener noreferrer';
      pa.setAttribute('aria-label', String(disp).slice(0, 24) + ' 사진 검색 (새 창)');
      foot.appendChild(pa);
      row.appendChild(foot);
      return row;
    }

    function cardWrap(title, items, kind) {
      if (!items.length) return;
      var lbl = el('div', 'sec-lbl', title); o2.appendChild(lbl);
      items.forEach(function (it) { o2.appendChild(makeOpt(it, kind)); });
    }
    if (plan.crit) {
      var cr = el('div', 'crit'); cr.innerHTML = '■ 식단 기준 · ' + plan.crit;
      o2.appendChild(cr);
    }
    if (plan.cats && plan.cats.length) {
      o2.appendChild(el('div', 'sec-lbl', '■ 이번 추천 순위 — 밥·보조제·간식 따로'));
      plan.cats.forEach(function (ct) {
        var cl = el('div', 'cat-lbl');
        cl.innerHTML = (ct.icon ? '<span class="cico">' + esc(ct.icon) + '</span>' : '') +
          '<span class="ctx">' + esc(ct.title) + '</span>';
        o2.appendChild(cl);
        ct.items.forEach(function (it) { o2.appendChild(makeOpt(it, 'rec')); });
      });
    } else if (plan.steps && plan.steps.length) {
      o2.appendChild(el('div', 'sec-lbl', '■ 이번 추천 1·2·3순위'));
      plan.steps.forEach(function (st) {
        var sl = el('div', 'step-lbl');
        sl.innerHTML = '<span class="snum">' + esc(String(st.n || '')) + '순위</span>' +
          '<span class="stx">' + esc(st.title) + '</span>';
        o2.appendChild(sl);
        st.items.forEach(function (it) { o2.appendChild(makeOpt(it, 'step')); });
      });
    } else {
      cardWrap('■ 식단 추천 순위', plan.diet, 'rec');
      cardWrap('■ 함께 드리면 좋은 것', plan.sup, 'sup');
    }
    cardWrap('■ 지난번에 사가신 것 (다시 필요하면 체크)', againList(rec, plan), 'again');
    if (!plan.diet.length && !plan.sup.length && !againList(rec, plan).length) {
      o2.appendChild(el('div', 'empty', '이번에 챙길 제품 기록이 없습니다. 필요하시면 아래에 적어 주세요.'));
    }
    b2.appendChild(o2);
    [].forEach.call(g2.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        ANS.q2 = b.dataset.v;
        [].forEach.call(g2.querySelectorAll('button'), function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        o2.hidden = ANS.q2 !== 'yes';
        save();
      });
    });
    body.appendChild(d2);

    /* ---------- 3. 차량 ---------- */
    var d3 = el('div', 'anchor');
    d3.id = 'q3';
    d3.innerHTML = qBlock(3, '차량이 바뀌었나요?', '주차 자리를 미리 잡아 두겠습니다');
    var b3 = $('.qbody', d3);
    var g3 = el('div', 'big2');
    g3.innerHTML = '<button type="button" data-v="no">변경 없어요</button><button type="button" data-v="yes">바뀌었어요</button>';
    b3.appendChild(g3);
    var o3 = el('div', 'open'); o3.hidden = true;
    var ci = el('input', 'tin');
    ci.type = 'text'; ci.placeholder = '예: 12가 3456 · 흰색 SUV'; ci.style.minHeight = '0';
    ci.addEventListener('input', function () { ANS.q3t = ci.value; save(); });
    o3.appendChild(ci);
    b3.appendChild(o3);
    [].forEach.call(g3.querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        ANS.q3 = b.dataset.v;
        [].forEach.call(g3.querySelectorAll('button'), function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        o3.hidden = ANS.q3 !== 'yes';
        save();
      });
    });
    body.appendChild(d3);

    /* ---------- 이전 검사결과 · 원장님 코멘트 ---------- */
    var d4 = el('div', 'qcard anchor');
    d4.id = 'cmt';
    var h4 = '<div class="qh"><span class="qn">＋</span><h2>이전 검사결과 · 원장님 코멘트</h2></div>' +
      '<div class="qsub">지난 진료 기록 그대로입니다. 이번에 이어서 볼 수 있게 모았습니다.</div>';
    var inner = '';
    /* 날짜별 원장님 코멘트 전체(cmList) — 최신 1건만 보이고 나머지는 '이전 코멘트 더 보기' */
    var clist = (rec.cmList && rec.cmList.length) ? rec.cmList : (rec.cm && rec.cm.t ? [rec.cm] : []);
    if (clist.length) {
      clist.forEach(function (c, i) {
        inner += '<div class="cmtbox cmitem' + (i ? ' hid' : ' cifirst') + '"' + (i ? ' hidden' : '') +
          ' data-ci="' + i + '">' +
          '<div class="d">' + mdy(c.d) + ' 원장님 코멘트</div>' +
          (c.h ? '<div class="h">' + esc(c.h) + '</div>' : '') +
          '<div class="t">' + esc(c.t) + '</div></div>';
      });
      if (clist.length > 1) {
        inner += '<button class="morebtn cm-more" type="button">이전 코멘트 더 보기 (' + (clist.length - 1) + '건)</button>';
      }
    } else {
      inner += '<div class="empty" style="margin-top:10px">최근 코멘트 기록이 없습니다. 진료 때 원장님이 직접 안내드립니다.</div>';
    }
    var due = [];
    var dueLabel = { '재검': '재검', '초음파': '초음파', '뚜아': '뚜아검사', '항체': '항체검사' };
    var today = G.today ? G.today() : '';
    Object.keys(rec.due || {}).forEach(function (k) {
      if (!rec.due[k] || String(rec.due[k]) < today) return;      /* 지난 날짜는 보여주지 않음 */
      due.push('<span>' + esc(dueLabel[k] || k) + ' <b>' + mdy(rec.due[k]) + '</b></span>');
    });
    if (due.length) inner += '<div class="duerow">' + due.join('') + '</div>';
    d4.innerHTML = h4 + inner;
    var dv = doctorLine();
    var firstCm = d4.querySelector('.cmitem');
    if (firstCm) d4.insertBefore(dv, firstCm); else d4.appendChild(dv);
    var cmMore = d4.querySelector('.cm-more');
    if (cmMore) {
      cmMore.addEventListener('click', function () {
        [].forEach.call(d4.querySelectorAll('.cmitem.hid'), function (b) {
          b.hidden = false; b.classList.remove('hid');
        });
        cmMore.remove();
      });
    }
    body.appendChild(d4);

    /* ---------- 이전 검사결과 PDF (파일명에서 아이·보호자 일치한 것만) ---------- */
    if (rec.pdf && rec.pdf.length) {
      var dP = el('div', 'qcard anchor');
      dP.id = 'pdf';
      dP.innerHTML = '<div class="qh"><span class="qn">📄</span><h2>이전 검사결과 PDF</h2></div>' +
        '<div class="qsub">병원에서 보내드린 결과지 그대로입니다 · 최신순 ' + rec.pdf.length + '건</div>';
      var plist = el('div', 'pdflist');
      rec.pdf.forEach(function (x, i) {
        var item = el('div', 'pdfitem' + (i >= 5 ? ' hid' : ''));
        if (i >= 5) item.hidden = true;
        var a = el('a', 'pdfrow');
        a.href = 'https://drive.google.com/file/d/' + encodeURIComponent(x.i) + '/view';
        a.target = '_blank'; a.rel = 'noopener noreferrer';
        var range = (x.d0 && x.d0 !== x.d) ? '<span class="rg">' + yd(x.d0) + '~</span>' : '';
        var sz = '';
        if (x.sz) sz = x.sz >= 1 ? x.sz + 'MB' : Math.round(x.sz * 1024) + 'KB';
        a.innerHTML = '<span class="pd">' + yd(x.d) + range + '</span>' +
          '<span class="px">' + esc(x.x || x.t || '검사') + '</span>' +
          (sz ? '<span class="sz">' + sz + '</span>' : '') +
          '<span class="go">열기</span>';
        item.appendChild(a);
        /* 그 결과지 날짜(±3일)의 원장님 코멘트가 있으면 바로 펼쳐 볼 수 있게 */
        var c = (x.ci != null && clist[x.ci]) ? clist[x.ci] : null;
        if (c) {
          var crow = el('div', 'cmrow');
          var cb = el('button', 'cmbtn', '💬 코멘트');
          cb.type = 'button';
          cb.setAttribute('aria-pressed', 'false');
          var panel = el('div', 'pdfcm');
          panel.hidden = true;
          panel.innerHTML = '<div class="d">' + mdy(c.d) + ' 원장님 코멘트</div>' +
            (c.h ? '<div class="h">' + esc(c.h) + '</div>' : '') +
            '<div class="t">' + esc(c.t) + '</div>';
          cb.addEventListener('click', function () {
            var open = panel.hidden;
            panel.hidden = !open;
            cb.setAttribute('aria-pressed', open ? 'true' : 'false');
            cb.textContent = open ? '💬 코멘트 접기' : '💬 코멘트';
          });
          crow.appendChild(cb);
          item.appendChild(crow);
          item.appendChild(panel);
        }
        plist.appendChild(item);
      });
      dP.appendChild(plist);
      if (rec.pdf.length > 5) {
        var pm = el('button', 'pdfmore', '결과지 더 보기 (' + rec.pdf.length + '건)');
        pm.type = 'button';
        pm.addEventListener('click', function () {
          [].forEach.call(dP.querySelectorAll('.pdfitem.hid'), function (r) { r.hidden = false; });
          pm.remove();
        });
        dP.appendChild(pm);
      }
      dP.appendChild(el('div', 'pdfnote', '결과지가 열리지 않으면 카톡 goodpet으로 알려주세요 — 바로 보내드리겠습니다.'));
      body.appendChild(dP);
    }

    /* ---------- 구매내역 ---------- */
    var d5 = el('div', 'qcard anchor');
    d5.id = 'buy';
    d5.innerHTML = '<div class="qh"><span class="qn">🧾</span><h2>구매내역</h2></div>' +
      '<div class="qsub">' + (rec.pu && rec.pu.length ? '올해 병원에서 사가신 것 · 최근 순' : '올해 구매 기록이 없습니다') + '</div>';
    d5.appendChild(mentorLine('구입 필요하세요?', '지난번에 사가신 물품이에요 · 필요하시면 그대로 알려주세요'));
    if (rec.pu && rec.pu.length) {
      var tb = el('table', 'buys');
      var rowsHtml = rec.pu.map(function (x, i) {
        return '<tr' + (i >= 8 ? ' class="hid" hidden' : '') + '><td class="dt">' + md(x.d) + '</td><td>' + esc(x.n) +
          '</td><td class="qt">' + (x.q && x.q <= 30 ? '×' + x.q : (x.c > 1 ? x.c + '회' : '')) + '</td></tr>';
      }).join('');
      tb.innerHTML = '<tbody>' + rowsHtml + '</tbody>';
      d5.appendChild(tb);
      if (rec.pu.length > 8) {
        var mb = el('button', 'morebtn', '구매내역 더 보기 (' + rec.pu.length + '건)');
        mb.type = 'button';
        mb.addEventListener('click', function () {
          [].forEach.call(tb.querySelectorAll('tr.hid'), function (r) { r.hidden = false; });
          mb.remove();
        });
        d5.appendChild(mb);
      }
    }
    body.appendChild(d5);

    /* ---------- 지난겨울(2025. 10~12) 내원 기록 ---------- */
    var pv = rec.pv;
    if (pv && pv.n) {
      var d6 = el('div', 'qcard anchor');
      d6.id = 'pv';
      d6.innerHTML = '<div class="qh"><span class="qn">🕰</span><h2>지난겨울 기록</h2></div>' +
        '<div class="qsub">2025년 10~12월에 병원에 <b>' + pv.n + '번</b> 오셨습니다 · 마지막 ' + mdy(pv.d1) + '</div>';
      if (pv.days && pv.days.length) {
        var dr = el('div', 'duerow');
        dr.innerHTML = pv.days.map(function (x) { return '<span>' + yd(x) + '(' + wd(x) + ')</span>'; }).join('') +
          (pv.n > pv.days.length ? '<span>외 ' + (pv.n - pv.days.length) + '번</span>' : '');
        d6.appendChild(dr);
      }
      body.appendChild(d6);
    }

    body.appendChild(memoCard());

    /* ---------- 보내기 ---------- */
    var bar = el('div', 'sendbar');
    var stat = el('div', 'ghstat');
    stat.hidden = true;
    var sb = el('button', 'btn solid wide', '🏥 병원에 제출하기');
    sb.type = 'button';
    sb.addEventListener('click', function () { submitAll(rec, sb, stat); });
    var hint = el('div', 'sendhint', '1·2·3번·사진·추가 메모가 그대로 병원으로 갑니다');
    var cb = el('button', 'btn ghost wide small', '📋 이 내용 그대로 복사하기');
    cb.type = 'button';
    cb.addEventListener('click', function () { copyText(rec, plan, cb); });
    bar.appendChild(stat);
    bar.appendChild(sb);
    bar.appendChild(hint);
    bar.appendChild(cb);
    body.appendChild(bar);

    /* 복원 — 화면에 없는(추천에서 빠진) 옛 체크는 지웁니다 */
    restore();
    var avail = {};
    plan.diet.concat(plan.sup, againList(rec, plan)).forEach(function (x) { if (x && x.n) avail[x.n] = 1; });
    ANS.q2sel = (ANS.q2sel || []).filter(function (n) { return avail[n]; });
    [].forEach.call(o2.querySelectorAll('.opt'), function (b) {
      b.setAttribute('aria-pressed', ANS.q2sel.indexOf(b.dataset.n) >= 0 ? 'true' : 'false');
    });
    if (ANS.q1) [].forEach.call(g1.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.v === ANS.q1 ? 'true' : 'false');
    });
    restorePhotos();
    renderPhotoGrid();
    o1.hidden = ANS.q1 !== 'yes' && !PHOTOS.length;
    ta1.value = ANS.q1t || '';
    [].forEach.call(ch.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', (ANS.q1c || []).indexOf(b.dataset.c) >= 0 ? 'true' : 'false');
    });
    if (ANS.q2) [].forEach.call(g2.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.v === ANS.q2 ? 'true' : 'false');
    });
    o2.hidden = ANS.q2 !== 'yes';
    if (ANS.q3) [].forEach.call(g3.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.v === ANS.q3 ? 'true' : 'false');
    });
    o3.hidden = ANS.q3 !== 'yes';
    ci.value = ANS.q3t || '';
    /* 추가 메모 · 혹 변화 — 저장해 둔 값 되살리기 */
    var mt = document.querySelector('#memo textarea');
    if (mt) mt.value = ANS.memo || '';
    [].forEach.call(document.querySelectorAll('.lchg button'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.v === ANS.lump ? 'true' : 'false');
    });
    var prevSent = '';
    try { prevSent = localStorage.getItem(SENTK + SLUG) || ''; } catch (e) {}
    if (prevSent && prevSent.indexOf((G.today ? G.today() : '') ) === 0 && !TEST) {
      var st = document.querySelector('.sendbar .ghstat');
      var sbtn = document.querySelector('.sendbar .btn.solid');
      if (st) {
        st.hidden = false;
        st.className = 'ghstat okst';
        st.textContent = '오늘 ' + prevSent.slice(11) + '에 제출하셨어요. 고친 내용이 있으면 다시 보내주세요.';
      }
      if (sbtn) sbtn.textContent = '🏥 고친 내용 다시 제출하기';
    }
    var sec = (qs.get('s') || hs.get('s') || '').trim();
    if (sec) {
      var target = document.getElementById(sec);
      if (target) setTimeout(function () { target.scrollIntoView({ block: 'start' }); }, 60);
    }
  }

  /* ================= 1번 '있어요' 안의 혹·피부 사진 ================= */
  function photoBlock(g1, o1) {
    var wrap = el('div', 'phup');
    wrap.id = 'q1ph';
    var lbl = el('div', 'sec-lbl', '혹·피부 사진');
    lbl.style.marginTop = '14px';
    wrap.appendChild(lbl);
    var hint = el('div', 'phhint', '병변 부위가 잘 보이게 찍어 주세요 · ' + PHOTO_MAX + '장까지');
    wrap.appendChild(hint);
    var row = el('div', 'phbtns');
    var camBtn = el('button', 'phbtn', '📷 사진 찍기'); camBtn.type = 'button';
    var galBtn = el('button', 'phbtn', '🖼 사진 고르기'); galBtn.type = 'button';
    var cam = el('input'); cam.type = 'file'; cam.accept = 'image/*'; cam.id = 'q1cam';
    cam.setAttribute('capture', 'environment'); cam.hidden = true;
    var gal = el('input'); gal.type = 'file'; gal.accept = 'image/*'; gal.multiple = true; gal.id = 'q1gal'; gal.hidden = true;
    row.appendChild(camBtn); row.appendChild(galBtn);
    wrap.appendChild(row); wrap.appendChild(cam); wrap.appendChild(gal);
    var grid = el('div', 'phgrid'); grid.id = 'q1phgrid';
    wrap.appendChild(grid);
    var note = el('div', 'phnote'); note.id = 'q1phnote';
    wrap.appendChild(note);
    camBtn.addEventListener('click', function () { cam.click(); });
    galBtn.addEventListener('click', function () { gal.click(); });
    [cam, gal].forEach(function (inp) {
      inp.addEventListener('change', function () {
        addPhotos(inp.files, g1, o1);
        inp.value = '';
      });
    });
    return wrap;
  }

  function shrinkPhoto(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var MAX = 1000;
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var sc = Math.min(1, MAX / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          var data = cv.toDataURL('image/jpeg', 0.7);
          URL.revokeObjectURL(url);
          res({ name: '혹사진.jpg', b64: data.split(',')[1], url: data });
        } catch (e) { URL.revokeObjectURL(url); rej(e); }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        rej(new Error('이 사진은 브라우저에서 열 수 없어요(HEIC 등). JPG로 찍거나 저장해서 올려 주세요.'));
      };
      img.src = url;
    });
  }

  function addPhotos(files, g1, o1) {
    var list = Array.prototype.slice.call(files || []).filter(function (f) {
      return f && /^image\//.test(f.type || '');
    });
    if (!list.length) return;
    var room = PHOTO_MAX - PHOTOS.length;
    if (room <= 0) { G.toast('사진은 ' + PHOTO_MAX + '장까지 올릴 수 있어요'); return; }
    if (list.length > room) { G.toast('사진은 ' + PHOTO_MAX + '장까지라 ' + room + '장만 담았어요'); list = list.slice(0, room); }
    var note = document.getElementById('q1phnote');
    if (note) note.textContent = '사진을 준비하고 있어요…';
    var chain = Promise.resolve();
    list.forEach(function (f) {
      chain = chain.then(function () {
        return shrinkPhoto(f).then(function (p) { PHOTOS.push(p); }).catch(function (e) {
          G.toast(e.message || '사진을 읽지 못했어요');
        });
      });
    });
    chain.then(function () {
      if (PHOTOS.length && ANS.q1 !== 'yes') {
        ANS.q1 = 'yes';
        [].forEach.call(g1.querySelectorAll('button'), function (b) {
          b.setAttribute('aria-pressed', b.dataset.v === 'yes' ? 'true' : 'false');
        });
        o1.hidden = false;
        save();
      }
      savePhotos();
      renderPhotoGrid();
    });
  }

  function renderPhotoGrid() {
    var grid = document.getElementById('q1phgrid');
    var note = document.getElementById('q1phnote');
    if (!grid) return;
    grid.innerHTML = '';
    PHOTOS.forEach(function (p, i) {
      var cell = el('div', 'phcell');
      var im = el('img'); im.src = p.url; im.alt = '혹·피부 사진 ' + (i + 1);
      var del = el('button', 'phdel', '✕'); del.type = 'button';
      del.setAttribute('aria-label', '사진 ' + (i + 1) + ' 지우기');
      del.addEventListener('click', function () {
        PHOTOS.splice(i, 1);
        savePhotos();
        renderPhotoGrid();
      });
      cell.appendChild(im); cell.appendChild(del);
      grid.appendChild(cell);
    });
    if (note) {
      note.textContent = PHOTOS.length
        ? PHOTOS.length + '장 · 병원에 접수와 함께 보내드려요'
        : '';
    }
  }

  /* ================= 혹 기록 카드 ================= */
  var LUMP_OPTS = [['same', '그대로'], ['big', '커졌어요'], ['small', '작아졌어요'], ['new', '새로 생겼어요']];
  function lumpLabel(v) {
    for (var i = 0; i < LUMP_OPTS.length; i++) if (LUMP_OPTS[i][0] === v) return LUMP_OPTS[i][1];
    return '';
  }
  function lumpCard(rec) {
    var L = rec.lumps;
    if (!L || !L.recs || !L.recs.length) return null;
    var d = el('div', 'qcard anchor');
    d.id = 'lump';
    var sub = '병원에서 찍은 사진과 그날 원장님이 남기신 소견입니다';
    if (L.last) sub += ' · 마지막 확인 ' + mdy(L.last);
    d.innerHTML = '<div class="qh"><span class="qn">🩺</span><h2>혹 · 피부병변 기록</h2></div>' +
      '<div class="qsub">' + esc(sub) + '</div>';

    var box = el('div', 'lhist');
    L.recs.forEach(function (r, idx) {
      var row = el('div', 'lrow' + (idx ? ' hid' : ''));
      if (idx) row.hidden = true;
      var ph = r.i
        ? '<a class="ph" href="' + esc(r.i) + '" target="_blank" rel="noopener"><img src="' + esc(r.i) +
          '" alt="' + esc(rec.p) + ' 병변 사진" loading="lazy" decoding="async" onerror="this.closest(\'.ph\').style.display=\'none\'"></a>'
        : '';
      var when = r.d ? yd(r.d) + '(' + wd(r.d) + ')' : '';
      var long = r.t && r.t.length > 80;
      row.innerHTML = ph + '<div class="tx">' +
        (when ? '<div class="dt">' + when + ' 병원 기록</div>' : '') +
        (r.m ? '<div class="loc">' + esc(r.m) + '</div>' : '') +
        (r.t ? '<div class="op' + (long ? ' clamp' : '') + '">' + esc(r.t) + '</div>' : '') +
        (long ? '<button class="lmore" type="button">소견 더 보기</button>' : '') +
        '</div>';
      box.appendChild(row);
      if (long) {
        var mb = row.querySelector('.lmore');
        mb.addEventListener('click', function () {
          var op = row.querySelector('.op');
          var on = op.classList.toggle('open');
          op.classList.toggle('clamp', !on);
          mb.textContent = on ? '접기' : '소견 더 보기';
        });
      }
    });
    d.appendChild(box);
    if (L.recs.length > 1) {
      var lall = el('button', 'morebtn lump-more', '이전 기록 더 보기 (' + (L.recs.length - 1) + '건)');
      lall.type = 'button';
      lall.addEventListener('click', function () {
        [].forEach.call(box.querySelectorAll('.lrow.hid'), function (r) {
          r.hidden = false; r.classList.remove('hid');
        });
        lall.remove();
      });
      d.appendChild(lall);
    }
    if (L.n && L.n > L.recs.length) {
      d.appendChild(el('div', 'pdfnote', '기록 ' + L.n + '건 중 사진·소견이 남아 있는 ' + L.recs.length + '건입니다.'));
    }

    var lbl = el('div', 'sec-lbl', '요즘 어떻게 달라졌나요?');
    d.appendChild(lbl);
    var chg = el('div', 'lchg');
    LUMP_OPTS.forEach(function (o) {
      var b = el('button', '', o[1]);
      b.type = 'button';
      b.dataset.v = o[0];
      b.setAttribute('aria-pressed', ANS.lump === o[0] ? 'true' : 'false');
      b.addEventListener('click', function () {
        ANS.lump = ANS.lump === o[0] ? '' : o[0];
        [].forEach.call(chg.querySelectorAll('button'), function (x) {
          x.setAttribute('aria-pressed', x.dataset.v === ANS.lump ? 'true' : 'false');
        });
        save();
      });
      chg.appendChild(b);
    });
    d.appendChild(chg);
    d.appendChild(el('div', 'pdfnote', '고르신 내용은 병원으로 함께 전달됩니다.'));
    return d;
  }

  /* ================= 추가 메모 ================= */
  function memoCard() {
    var d = el('div', 'qcard anchor');
    d.id = 'memo';
    d.innerHTML = '<div class="qh"><span class="qn">✍️</span><h2>병원에 함께 전할 말</h2></div>' +
      '<div class="qsub">하고 싶으신 말이 있으면 적어 주세요 · 선택</div>';
    var ta = el('textarea', 'tin');
    ta.placeholder = '예: 지난번 약을 다 먹었는데도 자꾸 긁어요';
    ta.style.marginTop = '10px';
    ta.value = ANS.memo || '';
    ta.addEventListener('input', function () { ANS.memo = ta.value; save(); });
    d.appendChild(ta);
    return d;
  }

  /* ================= 병원으로 제출 ================= */
  function buildPayload(rec) {
    var notes = [];
    var q1 = ANS.q1 === 'yes' ? '있어요' : ANS.q1 === 'no' ? '없어요' : '미선택';
    var q1line = '1. 자세히 보고 싶은 곳: ' + q1;
    if (ANS.q1 === 'yes') {
      var bits = [];
      if ((ANS.q1c || []).length) bits.push(ANS.q1c.join(', '));
      if ((ANS.q1t || '').trim()) bits.push(ANS.q1t.trim());
      if (bits.length) q1line += ' — ' + bits.join(' · ');
    }
    notes.push(q1line);
    var q2 = ANS.q2 === 'yes' ? '있어요' : ANS.q2 === 'no' ? '없어요' : '미선택';
    var q2line = '2. 미리 준비: ' + q2;
    if (ANS.q2 === 'yes' && ANS.q2sel.length) q2line += ' — ' + ANS.q2sel.join(', ');
    notes.push(q2line);
    notes.push('3. 차량: ' + (ANS.q3 === 'yes' ? '바뀌었어요' + (ANS.q3t.trim() ? ' — ' + ANS.q3t.trim() : '')
      : ANS.q3 === 'no' ? '변경 없어요' : '미선택'));
    if ((ANS.memo || '').trim()) notes.push('추가 메모: ' + ANS.memo.trim());
    if (PHOTOS.length) notes.push('혹·피부 사진 ' + PHOTOS.length + '장 첨부(보호자 화면)');

    var L = rec.lumps;
    var hasLump = !!(L && L.recs && L.recs.length) || ANS.q1 === 'yes';
    var lumpMemo = '';
    if (L && L.recs && L.recs.length) {
      var head = ANS.lump ? lumpLabel(ANS.lump) : '변화 미선택';
      lumpMemo = head + (L.last ? ' · 최근 확인 ' + mdy(L.last) : '');
      if (L.marks) lumpMemo += ' · ' + L.marks;
      if (ANS.q1 === 'yes' && (ANS.q1t || '').trim()) lumpMemo += ' · ' + ANS.q1t.trim();
    }
    var body = {
      petName: rec.p,
      guardianName: rec.g || GUARD,
      visitDate: (rec.na && rec.na.d) || '',
      visitTime: (rec.na && rec.na.t) || '',
      items: ANS.q2 === 'yes' ? ANS.q2sel : [],
      notes: notes.join(' / '),
      hasLump: hasLump,
      lumpMemo: lumpMemo.slice(0, 300),
      changeRequest: ANS.q3 === 'yes' && ANS.q3t.trim() ? '차량 변경: ' + ANS.q3t.trim() : '',
      source: 'GHN 보호자 화면'
    };
    if (PHOTOS.length) {
      body.photoN = PHOTOS.length;
      body.photos = PHOTOS.map(function (p, i) {
        return { name: '혹사진' + (i + 1) + '.jpg', type: 'image/jpeg', data: p.b64 };
      });
    }
    if (TEST) body.dryRun = true;
    return body;
  }

  function submitAll(rec, btn, stat) {
    var body = buildPayload(rec);
    if (!ANS.q1 && !ANS.q2 && !ANS.q3 && !(ANS.memo || '').trim() && !ANS.lump && !PHOTOS.length) {
      stat.hidden = false;
      stat.className = 'ghstat warnst';
      stat.textContent = '1·2·3번 중 하나만 골라도 접수됩니다. 아무것도 고르지 않으셨어요.';
      G.toast('1·2·3번 중 하나를 골라 주세요');
      return;
    }
    btn.disabled = true;
    stat.hidden = false;
    stat.className = 'ghstat';
    stat.textContent = '병원으로 보내는 중이에요… 20초쯤 걸릴 수 있어요.';
    fetch(WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); }).then(function (out) {
      if (!out || out.ok === false) throw new Error((out && out.error) || '접수되지 않았어요');
      var when = new Date();
      var hh = ('0' + when.getHours()).slice(-2), mi = ('0' + when.getMinutes()).slice(-2);
      try { if (!TEST) localStorage.setItem(SENTK + SLUG, G.today() + ' ' + hh + ':' + mi); } catch (e) {}
      stat.className = 'ghstat okst';
      stat.textContent = TEST
        ? '연동 시험 전송이 끝났어요(시트에는 기록하지 않음).'
        : '병원으로 전달했어요 · ' + hh + ':' + mi + '. 원무과에서 확인합니다.';
      btn.textContent = '✓ 전달됨';
      btn.classList.add('done');
      btn.disabled = true;
    }).catch(function (e) {
      btn.disabled = false;
      stat.className = 'ghstat warnst';
      stat.textContent = '전송이 되지 않았어요. 잠시 뒤 다시 눌러 주시거나, 아래 복사하기로 카톡 goodpet에 보내주세요.';
      G.toast('전송 실패 — 다시 시도하거나 복사해 주세요');
    });
  }

  function copyText(rec, plan, btn) {
    var L = [];
    L.push('[내원 전 건강관리표] ' + rec.p + ' / ' + (rec.g || GUARD) + ' · ' + mdy(G.today()));
    L.push('');
    L.push('1. 자세히 보고 싶은 곳: ' + (ANS.q1 === 'yes' ? '있어요' : ANS.q1 === 'no' ? '없어요' : '—'));
    if (ANS.q1 === 'yes') {
      if ((ANS.q1c || []).length) L.push('   · ' + ANS.q1c.join(', '));
      if (ANS.q1t) L.push('   · ' + ANS.q1t.trim());
      if (PHOTOS.length) L.push('   · 혹·피부 사진 ' + PHOTOS.length + '장(화면에서 첨부)');
    }
    L.push('2. 미리 준비해드릴 것: ' + (ANS.q2 === 'yes' ? '있어요' : ANS.q2 === 'no' ? '없어요' : '—'));
    if (ANS.q2 === 'yes' && ANS.q2sel.length) ANS.q2sel.forEach(function (n) { L.push('   · ' + n); });
    L.push('3. 차량: ' + (ANS.q3 === 'yes' ? '바뀌었어요' + (ANS.q3t ? ' — ' + ANS.q3t.trim() : '') : ANS.q3 === 'no' ? '변경 없어요' : '—'));
    if (rec.lumps && ANS.lump) {
      L.push('4. 혹 기록: ' + lumpLabel(ANS.lump) + (rec.lumps.last ? ' (최근 확인 ' + mdy(rec.lumps.last) + ')' : ''));
    }
    if ((ANS.memo || '').trim()) L.push('추가 메모: ' + ANS.memo.trim());
    if (rec.na && rec.na.d) {
      L.push('');
      L.push('* 다음 예약: ' + mdy(rec.na.d) + '(' + wd(rec.na.d) + ')' + (rec.na.t ? ' ' + rec.na.t : ''));
    }
    L.push('- 굿모닝펫동물병원');
    G.copy(L.join('\n')).then(function (ok) {
      G.toast(ok ? '복사했어요 — 카톡 GoodPet에 붙여넣어 주세요' : '복사가 막혔어요. 길게 눌러 직접 복사해 주세요');
    });
  }

  function notFound() {
    var body = $('#ghBody');
    $('#ghWho').textContent = GUARD ? GUARD + ' 보호자님' : '보호자님';
    $('#ghPet').textContent = PET;
    $('#ghSub').textContent = '아직 이 아이의 자료를 찾지 못했습니다';
    body.innerHTML =
      '<div class="qcard"><div class="qh"><span class="qn">?</span><h2>이름을 한 번만 확인해 주세요</h2></div>' +
      '<div class="empty" style="margin-top:8px">' +
      '보호자 이름과 아이 이름이 병원 기록과 같아야 열립니다. (예: 보호자 <b>박윤아</b> · 아이 <b>타리</b>)<br>' +
      '계속 안 열리면 카톡 <b>goodpet</b>으로 알려주세요 — 바로 확인해 드리겠습니다.</div>' +
      '<div class="grid2" style="margin-top:10px">' +
      '<div class="field"><label>보호자</label><input id="nfG" type="text" value="' + esc(GUARD) + '"></div>' +
      '<div class="field"><label>아이</label><input id="nfP" type="text" value="' + esc(PET) + '"></div></div>' +
      '<div class="btns"><button class="btn solid wide" id="nfGo" type="button">다시 열기</button></div>' +
      '<p class="note">직원이 보내드린 주소를 그대로 눌러 주시면 됩니다.</p></div>';
    $('#nfGo').addEventListener('click', function () {
      var g = $('#nfG').value.trim(), p = $('#nfP').value.trim();
      location.hash = 'guardian=' + encodeURIComponent(g) + '&pet=' + encodeURIComponent(p);
      location.reload();
    });
  }

  /* ================= 시작 ================= */
  findRecord().then(function (rec) {
    if (!rec) { notFound(); return; }
    REC = rec;
    renderHead(rec);
    var plan = buildPlan(rec);
    renderQuestions(rec, plan);
    document.title = rec.p + ' 건강관리표 | 굿모닝펫';
  }).catch(function (e) {
    notFound();
  });
})();
