/* =========================================================
   굿모닝펫 GHN · 보호자 화면 (내 아이 건강관리표)
   ---------------------------------------------------------
   주소: ghn.html#guardian=홍길동&pet=초코  (또는 ?guardian=&pet=)
   자료: assets/ghn/p/<hash>.json  ← 아이별 기록(빌드로 생성)
        assets/ghn/i/<2>.json     ← 이름 → 기록 찾기(해시 인덱스)
        시트 G-SOS 탭(gviz)        ← 보호자가 gsosn.html로 올린 최근 상태(7일)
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
  /* 원장님 코멘트 본문 — 줄바꿈 그대로 + 번호 항목·';' 결과 줄을 눈에 띄게 (2026-12-16) */
  function cmtHtml(t) {
    return String(t == null ? '' : t).split('\n').map(function (ln) {
      if (/^\s*\d{1,2}\s*[.)]\s*\S/.test(ln)) return '<b class="cmit">' + esc(ln) + '</b>';
      if (/^\s*;/.test(ln)) return '<span class="cmsemi">' + esc(ln) + '</span>';
      if (/^\s*[-•·▪◦]\s/.test(ln)) return '<span class="cmbul">' + esc(ln) + '</span>';
      return esc(ln);
    }).join('\n');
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
  initNuaMascot();

  var REC = null, SLUG = '', ANS = { q1: '', q1c: [], q1t: '', q1m: [], q2: '', q2sel: [], q3: '', q3t: '', lump: '', memo: '' };
  var PHOTOS = [];            /* 1번 '있어요' 안에서 고른 혹·피부 사진 (최대 4장) */
  var PHOTO_MAX = 4;
  var VIDEOS = [];            /* 1번 '있어요' 안에서 고른 혹·피부 영상 (1개, 8MB까지) */
  var VIDEO_MAX = 1;
  var VIDEO_LIMIT = 8 * 1024 * 1024;
  var MARK_MAX = 10;          /* 부위 그림에 찍는 번호 핀 */
  var MARKIMG = '';           /* 번호 핀을 그림에 합성한 JPEG(base64) — 보낼 때 함께 */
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
      return jget(BASE + 'assets/ghn/i/' + key.slice(0, 2) + '.json?v=20261228a')
        .then(function (m) { return m[key] || null; })
        .catch(function () { return null; })
        .then(function (slug) {
          if (!slug && !GUARD) {         /* 보호자 없이 아이 이름만 보낸 경우에만 — 보호자 이름이 있는 링크는 다른 집 같은 이름 아이로 넘어가지 않는다 (0104-gomi 차단) */
            return keyOf('*', PET).then(function (k2) {
              return jget(BASE + 'assets/ghn/i/' + k2.slice(0, 2) + '.json?v=20261228a')
                .then(function (m) { return m[k2] || null; }).catch(function () { return null; });
            });
          }
          return slug;
        })
        .then(function (slug) {
          /* 병원 기록은 '박희동'처럼 보호자 성이 붙어 있는 경우가 많아, 못 찾으면 성을 붙여 한 번 더 찾기 */
          var sur = String(GUARD || '').trim().charAt(0);
          if (slug || !sur || String(PET).charAt(0) === sur) return slug;
          return keyOf(GUARD, sur + PET).then(function (k3) {
            return jget(BASE + 'assets/ghn/i/' + k3.slice(0, 2) + '.json?v=20261228a')
              .then(function (m) { return m[k3] || null; }).catch(function () { return null; });
          });
        })
        .then(function (slug) {
          if (!slug) return null;
          SLUG = slug;
          return jget(BASE + 'assets/ghn/p/' + slug + '.json?v=20261228a');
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
        return { crit: cur.crit, critLabel: cur.critLabel || '', diet: cflat, sup: [], now: nowList, cats: cats, nowNote: nowNote };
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
      var t0 = window.G_PRODUCTS ? G_PRODUCTS.tag(tags[0]) : null;
      var t0ko = (t0 && t0.ko) ? t0.ko : '';
      diet = tagPicks(tags[0], 'food', 3);
      if (tags[1] && diet.length < 3) {
        var extraFood = tagPicks(tags[1], 'food', 1);
        if (extraFood.length && !diet.some(function (d) { return d.n === extraFood[0].n; })) diet.push(extraFood[0]);
      }
      diet = diet.slice(0, 3);
      sup = tagPicks(tags[0], 'sup', 2);
      if (tags[1]) {
        var s2 = tagPicks(tags[1], 'sup', 1);
        var t1 = window.G_PRODUCTS ? G_PRODUCTS.tag(tags[1]) : null;
        if (s2.length && !sup.some(function (s) { return s.n === s2[0].n; })) {
          s2[0].tagKo = (t1 && t1.ko) ? t1.ko : '';
          sup.push(s2[0]);
        }
      }
      /* 보조제는 '왜 이걸 권하는지'를 소견 이름으로 함께 달아 둔다 */
      sup.forEach(function (x) { if (!x.tagKo) x.tagKo = t0ko; });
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
    var imgs = PHOTOS.map(function (p) { return { name: p.name, b64: p.b64 }; });
    var vids = VIDEOS.map(function (v) {
      return { name: v.name, type: v.type, size: v.size, b64: v.b64 || '' };
    });
    try {
      sessionStorage.setItem(PHOTOK + SLUG, JSON.stringify({ img: imgs, vid: vids }));
    } catch (e) {
      /* 영상까지 담으면 용량이 넘칠 때 — 사진만 남긴다 */
      try { sessionStorage.setItem(PHOTOK + SLUG, JSON.stringify({ img: imgs, vid: [] })); } catch (e2) {}
    }
  }
  function restorePhotos() {
    try {
      var raw = JSON.parse(sessionStorage.getItem(PHOTOK + SLUG) || 'null');
      var imgs = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.img) ? raw.img : []);
      var vids = (raw && Array.isArray(raw.vid)) ? raw.vid : [];
      PHOTOS = imgs.filter(function (p) { return p && p.b64; }).slice(0, PHOTO_MAX).map(function (p) {
        return { name: p.name || '혹사진.jpg', b64: p.b64, url: 'data:image/jpeg;base64,' + p.b64 };
      });
      VIDEOS = vids.filter(function (v) { return v && v.b64; }).slice(0, VIDEO_MAX).map(function (v) {
        var t = v.type || 'video/mp4';
        return { name: v.name || '혹영상.mp4', type: t, size: v.size || 0, b64: v.b64,
          url: 'data:' + t + ';base64,' + v.b64 };
      });
    } catch (e) { PHOTOS = []; VIDEOS = []; }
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
  /* 한국시간 지금 {d:'YYYY-MM-DD', hm:'HH:MM'} — 예약 시각이 지났는지 판단용 */
  function kstNow() {
    try {
      var p = {};
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      var hh = String(p.hour === '24' ? '00' : (p.hour || ''));
      if (/^\d{4}$/.test(p.year || '') && /^\d{2}$/.test(p.month || '') && /^\d{2}$/.test(p.day || '') && /^\d{2}$/.test(hh)) {
        return { d: p.year + '-' + p.month + '-' + p.day, hm: hh + ':' + String(p.minute || '00').slice(-2) };
      }
    } catch (e) {}
    var n = new Date();
    return { d: todayStr(), hm: ('0' + n.getHours()).slice(-2) + ':' + ('0' + n.getMinutes()).slice(-2) };
  }
  /* 한국시간 오늘 YYYY-MM-DD — 해외·기기 시간대와 무관하게 방어 코드가 같은 날을 보게 */
  function kstToday() {
    return kstNow().d;
  }
  /* 예약 1건이 지금(한국시간) 기준으로 아직 남았는가.
     날짜가 지났으면 아니오. 오늘이면 예약 시각이 지나기 전이어야 보여 준다.
     시각이 없는 당일 예약(비예약 대기 등)은 그날이 끝날 때까지 보여 준다. */
  function naUpcoming(a, now) {
    if (!a || !a.d) return false;
    var d = String(a.d).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    if (d !== now.d) return d > now.d;
    var m = String(a.t || '').match(/^(\d{1,2}):(\d{2})/);
    if (!m) return true;
    return (('0' + m[1]).slice(-2) + ':' + m[2]) >= now.hm;
  }
  /* 다음 예약 — 동기화 사이 지난 날짜·시각이 남아 있으면 내려보내지 않는다.
     자료의 naList(앞으로의 예약들) · na(그중 첫 1건)에서 한국시간 지금 이후에
     남은 가장 가까운 1건을 고른다. 예약 시각이 지나면 다음 예약으로 저절로
     넘어간다 (2026-12-16 날짜 방어 → 2026-12-28 시각까지 비교). */
  function liveNa(rec) {
    if (!rec) return null;
    var now = kstNow(), list = [], seen = {};
    function add(a) {
      if (!a || !a.d) return;
      var d = String(a.d).slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
      var t = String(a.t || '').trim();
      var key = d + '|' + t;
      if (seen[key]) return;
      seen[key] = 1;
      list.push({ d: d, t: t, w: a.w || '' });
    }
    if (Array.isArray(rec.naList)) rec.naList.forEach(add);
    add(rec.na);
    list.sort(function (x, y) {
      var a = x.d + ' ' + (x.t || '99:99'), b = y.d + ' ' + (y.t || '99:99');
      return a < b ? -1 : (a > b ? 1 : 0);
    });
    for (var i = 0; i < list.length; i++) {
      if (naUpcoming(list[i], now)) return list[i];
    }
    return null;
  }
  /* '평생주치의와 함께 금동이 스무 살까지' — 받침 있으면 '이', 없으면 이름 그대로 */
  function petI(name) {
    var s = String(name == null ? '' : name).trim();
    if (!s) return '';
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return s;
    return ((c - 0xac00) % 28) ? s + '이' : s;
  }
  /* 마지막 내원일 — 기록에 남은 날짜(lv·코멘트·구매·결과지·방문기록) 중
     오늘 이하 가장 최근 날짜. lv 가 오래된 경우(코멘트만 최신)도 바로잡습니다. */
  function lastVisitOf(rec) {
    var t = kstToday(), c = [];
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

  /* 예정일 이름 — 재검·초음파 등 */
  var DUE_LABEL = { '재검': '재검', '초음파': '초음파', '뚜아': '뚜아검사', '항체': '항체검사', '약 소진': '약 소진' };

  /* ================= 상단 히어로 영상·사진 =================
     아이별 자료에 heroVideo·heroPoster가 있으면 이름 옆 액자에 넣습니다.
     아이폰 사파리·카톡 인앱은 muted + playsinline 이어야 자동 재생됩니다. */
  function renderHero(rec) {
    var box = document.getElementById('ghPhoto');
    if (!box) return;
    box.innerHTML = '';
    box.hidden = true;
    var vs = rec.heroVideo ? BASE + rec.heroVideo : '';
    var ps = rec.heroPoster ? BASE + rec.heroPoster : '';
    if (!vs && !ps) return;
    if (vs) {
      var v = document.createElement('video');
      v.muted = true;
      v.defaultMuted = true;
      v.loop = true;
      v.autoplay = true;
      v.playsInline = true;
      v.setAttribute('muted', '');
      v.setAttribute('loop', '');
      v.setAttribute('autoplay', '');
      v.setAttribute('playsinline', '');
      v.setAttribute('webkit-playsinline', '');
      v.setAttribute('preload', 'auto');
      v.setAttribute('disablepictureinpicture', '');
      v.setAttribute('aria-label', (rec.p || '아이') + ' 영상');
      if (ps) v.poster = ps;
      v.src = vs;
      box.appendChild(v);
      var go = function () { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); };
      v.addEventListener('loadedmetadata', go);
      v.addEventListener('canplay', go);
      go();
      /* 카톡 인앱·저전력 모드에서 첫 재생이 막히면 화면을 한 번 짚을 때 다시 */
      document.addEventListener('touchstart', go, { once: true });
    } else {
      var im = document.createElement('img');
      im.src = ps;
      im.alt = (rec.p || '아이') + ' 사진';
      im.decoding = 'async';
      box.appendChild(im);
    }
    box.hidden = false;
    try {
      var hd = box.closest('.gh-head');
      if (hd) hd.classList.add('has-hero');
    } catch (e) {}
  }

  /* ================= 하단 마스코트 '누아' =================
     모든 보호자 화면 공통(정적 마크업 .nua-card). 아이 영상과 별개로
     항상 무한 반복합니다. 카톡 인앱·저전력 모드에서 첫 재생이 막히면
     화면을 한 번 짚을 때 다시 재생합니다. */
  function initNuaMascot() {
    var v = document.querySelector('.nua-v');
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    var go = function () {
      var pr = v.play();
      if (pr && pr.catch) pr.catch(function () {});
    };
    go();
    v.addEventListener('loadeddata', go);
    v.addEventListener('canplay', go);
    document.addEventListener('touchstart', go, { once: true });
    document.addEventListener('click', go, { once: true });
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) go();
    });
  }

  function renderHead(rec) {
    renderHero(rec);
    $('#ghWho').textContent = (rec.g || GUARD) + ' 보호자님';    $('#ghPet').textContent = rec.p;
    var sub = [];
    if (rec.br) sub.push(rec.br);
    var lv = lastVisitOf(rec);
    if (lv) sub.push('마지막 내원 ' + mdy(lv));
    $('#ghSub').textContent = sub.join(' · ');
    var tagEl = document.getElementById('ghTag');
    if (tagEl) tagEl.textContent = '평생주치의와 함께 ' + petI(rec.p || PET) + ' 스무 살까지 건강하게';
    var na = liveNa(rec);
    var rawW = String((na && na.w) || '').replace(/\s+/g, ' ').trim();
    /* '비' = 비예약 대기 — 보호자는 '비'만 보면 모르므로 풀어서 표기 (2026-12-14) */
    var w = rawW.replace(/비대기/g, '비').replace(/(^|[\s·,\/(\[])비(?:\)\s*|\s+(?=\S)|(?=[·,\/\])]|$))/g, function (m, p1) {
      return p1 + '비예약 대기 · ';
    }).replace(/·\s*·/g, '·').replace(/·\s*,/g, ',').replace(/\s+,/g, ',').replace(/[\s·]+$/, '').trim();
    var isWaitlist = /비예약 대기/.test(w);
    var chips = [];
    if (na) {
      chips.push('<span>다음 예약 <b>' + mdy(na.d) + '(' + wd(na.d) + ')' +
        (isWaitlist ? ' · 비예약 대기(08:30~10:30 현장접수)' : (na.t ? ' ' + esc(na.t) : '')) + '</b></span>');
    }
    if (rec.pc) { /* 올해 구매 횟수 칩은 보호자 요청으로 표시하지 않음(2026-12-14) */ }
    $('#ghChips').innerHTML = chips.join('');

    /* 다음 일정 안내 — 예약 내용(수술·검사 준비)과 그다음 예정(재검·초음파·뚜아·항체·약 소진) */
    var nx = [];
    if (w) {
      nx.push('<div class="nxrow"><span class="nxk">예약 내용</span><span class="nxv">' + esc(w) + '</span></div>');
      if (isWaitlist) {
        nx.push('<div class="nxrow nxnote" style="margin-top:-2px"><span class="nxk" style="visibility:hidden">예약 내용</span>' +
          '<span class="nxv" style="font-weight:600;opacity:.92">(아쉽게도 자리가 나지 않아, 원내 대기접수가 필요합니다).</span></div>');
      }
    }
    var t0 = G.today ? G.today() : '';
    var later = [];
    Object.keys(rec.due || {}).forEach(function (k) {
      var d = String(rec.due[k] || '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < t0) return;
      later.push({ k: k, d: d });
    });
    later.sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); });
    if (later.length) {
      nx.push('<div class="nxrow"><span class="nxk">다음 예정</span><span class="nxv">' +
        later.slice(0, 4).map(function (x) { return esc(DUE_LABEL[x.k] || x.k) + ' ' + mdy(x.d); }).join(' · ') +
        '</span></div>');
    }
    var nxBox = document.getElementById('ghNext');
    if (nxBox) nxBox.innerHTML = nx.join('');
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

  /* ===== '곧 필요해요' 말풍선 — 이 아이에게 실제로 뜨는 추천 품목과 그 이유 ===== */
  /* 받침에 맞춰 조사 고르기 — 별이를 / 칸을, 별이가 / 칸이 */
  function josa(word, withJong, noJong) {
    var s = String(word || '').trim();
    if (!s) return noJong;
    var c = s.charCodeAt(s.length - 1);
    if (c < 0xac00 || c > 0xd7a3) return noJong;      /* 한글 음절이 아니면 뒤에 붙는 꼴 */
    return ((c - 0xac00) % 28) ? withJong : noJong;
  }
  function shortName(n) {
    var s = String(n || '');
    var nm = numOf(s), form = formOf(s, nm);
    s = s.replace(new RegExp('^' + form + '\\s*·\\s*'), '');
    s = s.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    return s;
  }
  /* 보호자 화면에 나가는 소견 이름 — '종양·암' 낱말은 지운다 (2026-12-14 희진 님 지시) */
  function plainKo(s) {
    return String(s || '').replace(/면역\s*[·,]\s*종양/g, '면역 관리')
      .replace(/\s*[·,]\s*종양/g, '').replace(/종양/g, '')
      .replace(/(^|[\s·,(])암(?=[\s·,)]|$)/g, '$1').trim();
  }
  function reasonOf(plan) {
    var t = (window.G_PRODUCTS && plan.tags && plan.tags[0]) ? G_PRODUCTS.tag(plan.tags[0]) : null;
    if (t && t.ko) return plainKo(t.ko);
    var c = String(plan.crit || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    c = c.replace(/^[■\s]+/, '').replace(/식단\s*기준/g, '').replace(/^[\s·—]+/, '');
    return plainKo(c.split(/[·—]/)[0].trim().slice(0, 24));
  }
  function recLine(rec, plan) {
    var items = [];
    if (plan.cats && plan.cats.length) {
      items = (plan.cats[0].items || []).slice(0, 3);
    } else if (plan.steps && plan.steps.length) {
      items = (plan.steps[0].items || []).slice(0, 3);
    } else {
      items = (plan.diet || []).slice(0, 1).concat((plan.sup || []).slice(0, 2));
      if (!items.length) items = againList(rec, plan).slice(0, 3);
    }
    var names = [], len = 0;
    items.forEach(function (x) {
      if (names.length >= 3) return;
      var nm = x && x.n ? shortName(x.n) : '';
      if (!nm || nm.length > 26) return;
      if (names.length >= 2 && len + nm.length > 34) return;
      names.push(nm);
      len += nm.length;
    });
    if (!names.length) return '지난 구매로 보면 이번에 떨어질 때가 됐어요 · 아래에서 골라주세요';
    var reason = reasonOf(plan);
    var who = String(rec.p || '아이') + josa(rec.p, '을', '를');
    var why = reason ? (/(관리|케어)$/.test(reason) ? reason + '에 필요한 ' : reason + ' 관리에 필요한 ') : '';
    return who + ' 위해 ' + (why || '지금 챙기면 좋은 ') +
      '「' + names.join(' · ') + '」를 추천해 두었어요. 아래 [있어요]를 누르면 바로 고르실 수 있어요.';
  }

  function renderQuestions(rec, plan) {
    var body = $('#ghBody');
    body.innerHTML = '';

    /* ---------- 1. 자세히 보고 싶은 곳 ---------- */
    var d1 = el('div', 'anchor');
    d1.id = 'q1';
    d1.innerHTML = qBlock(1, '자세히 보고 싶은 곳 있나요?', '이미지에 위치를 체크하고 사진·영상을 첨부해 주세요');
    var b1 = $('.qbody', d1);
    var g1 = el('div', 'big2');
    g1.innerHTML = '<button type="button" data-v="no">없어요</button><button type="button" data-v="yes">있어요</button>';
    b1.appendChild(g1);
    var o1 = el('div', 'open'); o1.hidden = true;
    var ph = photoBlock(g1, o1);
    var bm = bodyBlock(g1, o1);
    o1.appendChild(bm);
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
    d2.innerHTML = qBlock(2, '미리 준비해드릴 것이 있나요?',
      String(rec.p || '아이') + josa(rec.p, '을', '를') + ' 위해 미리 준비할 것과 추천을 함께 안내드려요');
    var b2 = $('.qbody', d2);
    var g2 = el('div', 'big2');
    g2.innerHTML = '<button type="button" data-v="no">없어요</button><button type="button" data-v="yes">있어요</button>';
    b2.appendChild(g2);
    var m2 = mentorLine('곧 필요해요', recLine(rec, plan));
    b2.insertBefore(m2, g2);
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
      if (it.why && kind !== 'sup') whyBits.push(esc(it.why));
      /* 보조제는 어떤 이유로 권하는지 한 줄로 분명하게 */
      var reasonLine = '';
      if (kind === 'sup') {
        var rr = [];
        var rk = it.tagKo || it.tag || '';
        if (rk) rr.push('<b>' + esc(rk) + '</b>');
        if (it.why) rr.push(esc(it.why));
        if (!rr.length) rr.push('이번 진료 기록에 맞춰 고른 보조제예요');
        reasonLine = '<span class="supwhy"><span class="rtag">추천 이유</span>' + rr.join(' · ') + '</span>';
      }
      var meta = '';
      if (kind === 'again') meta = md(it.d) + ' 구매' + (it.c && it.c > 1 ? ' · ' + it.c + '회' : '') + (it.q && it.q <= 30 ? ' · ' + it.q + '개' : '');
      var pkey = prodKey(it.n, kind);
      var thumb = '<span class="pthumb"><img src="' + BASE + PROD_IMG[pkey] + '" alt="" loading="lazy" decoding="async"' +
        ' onerror="this.remove()"><span class="pfb">' + PROD_EMO[pkey] + '</span></span>';
      btn.innerHTML = '<span class="bx">✓</span>' + thumb + '<span class="tx">' +
        '<span class="nm">' + rank + tag + '<span class="form">' + esc(form) + '</span>' + esc(disp) + '</span>' +
        (whyBits.length ? '<span class="why">: ' + whyBits.join(' · ') + '</span>' : '') +
        reasonLine +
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
      var cr = el('div', 'crit'); cr.innerHTML = '■ ' + (plan.critLabel || '식단 기준') + ' · ' + plan.crit;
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
      cardWrap('■ ' + (rec.p || '아이') + josa(rec.p, '이', '가') + ' 함께 먹으면 좋은 것', plan.sup, 'sup');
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
        if (m2) m2.hidden = ANS.q2 === 'no';   /* 없어요를 고르면 '곧 필요해요' 말풍선도 접는다 (2026-12-28) */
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
    /* 날짜별 원장님 코멘트 전체(cmList) — 최근 코멘트 묶음만 보이고 나머지는 '이전 코멘트 더 보기'
       긴 코멘트는 서버에서 항목 경계로 여러 장(pi/pn)으로 나눠 두었으므로, 이어지는 장은 함께 펼친다. */
    var clist = (rec.cmList && rec.cmList.length) ? rec.cmList : (rec.cm && rec.cm.t ? [rec.cm] : []);
    var visN = clist.length ? 1 : 0;
    while (visN < clist.length) {
      var a0 = clist[visN - 1], b0 = clist[visN];
      if (a0 && b0 && a0.pn && b0.pn && a0.pn === b0.pn && b0.pi === a0.pi + 1) visN++;
      else break;
    }
    if (clist.length) {
      clist.forEach(function (c, i) {
        var hid = i >= visN;
        var ptag = (c.pi && c.pn) ? ' <span class="cmpt">' + c.pi + '/' + c.pn + '</span>' : '';
        inner += '<div class="cmtbox cmitem' + (hid ? ' hid' : ' cifirst') + '"' + (hid ? ' hidden' : '') +
          ' data-ci="' + i + '">' +
          '<div class="d">' + mdy(c.d) + ' 원장님 코멘트' + ptag + '</div>' +
          (c.h ? '<div class="h">' + esc(c.h) + '</div>' : '') +
          '<div class="t">' + cmtHtml(c.t) + '</div></div>';
      });
      if (clist.length > visN) {
        inner += '<button class="morebtn cm-more" type="button">이전 코멘트 더 보기 (' + (clist.length - visN) + '건)</button>';
      }
    } else {
      inner += '<div class="empty" style="margin-top:10px">최근 코멘트 기록이 없습니다. 진료 때 원장님이 직접 안내드립니다.</div>';
    }
    var due = [];
    var today = G.today ? G.today() : '';
    Object.keys(rec.due || {}).forEach(function (k) {
      if (!rec.due[k] || String(rec.due[k]) < today) return;      /* 지난 날짜는 보여주지 않음 */
      due.push('<span>' + esc(DUE_LABEL[k] || k) + ' <b>' + mdy(rec.due[k]) + '</b></span>');
    });
    if (due.length) inner += '<div class="duerow">' + due.join('') + '</div>';
    d4.innerHTML = h4 + inner;
    var dv = doctorLine();
    var firstCm = d4.querySelector('.cmitem');
    if (firstCm) d4.insertBefore(dv, firstCm); else d4.appendChild(dv);
    var cmMore = d4.querySelector('.cm-more');
    if (cmMore) {
      var cmRest = [].slice.call(d4.querySelectorAll('.cmitem')).slice(visN);
      var cmMoreText = cmMore.textContent;
      cmMore.addEventListener('click', function () {
        var collapsed = cmRest.every(function (b) { return b.hidden; });
        cmRest.forEach(function (b) { b.hidden = !collapsed; });
        cmMore.textContent = collapsed ? '이전 코멘트 접기' : cmMoreText;
        cmMore.setAttribute('aria-expanded', collapsed ? 'true' : 'false');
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
          panel.innerHTML = '<div class="d">' + mdy(c.d) + ' 원장님 코멘트' +
            ((c.pi && c.pn) ? ' <span class="cmpt">' + c.pi + '/' + c.pn + '</span>' : '') + '</div>' +
            (c.h ? '<div class="h">' + esc(c.h) + '</div>' : '') +
            '<div class="t">' + cmtHtml(c.t) + '</div>';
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
          var extras = [].slice.call(dP.querySelectorAll('.pdfitem')).slice(5);
          var collapsed = extras.every(function (r) { return r.hidden; });
          extras.forEach(function (r) { r.hidden = !collapsed; });
          pm.textContent = collapsed ? '결과지 접기' : '결과지 더 보기 (' + rec.pdf.length + '건)';
          pm.setAttribute('aria-expanded', collapsed ? 'true' : 'false');
        });
        dP.appendChild(pm);
      }
      dP.appendChild(el('div', 'pdfnote', '결과지가 열리지 않으면 카톡 goodpet으로 알려주세요 — 바로 보내드리겠습니다.'));
      body.appendChild(dP);
    }

    /* ---------- 심장초음파 관리평가 리포트 (G-ECHO · echo/pets.json에 있는 아이만) ---------- */
    (function () {
      var slot = el('div', 'qcard anchor');
      slot.id = 'echo'; slot.hidden = true;
      body.appendChild(slot);
      jget(BASE + 'echo/pets.json').then(function (list) {
        var np = norm(PET), ng = norm(GUARD);
        var hit = (list || []).filter(function (p) {
          var nn = norm(p.name);
          var nameOk = nn === np || (np.length >= 2 && nn.slice(-np.length) === np) || (nn.length >= 2 && np.slice(-nn.length) === nn);
          var ownOk = !ng || !p.owner || norm(p.owner) === ng;
          return p.slug && nameOk && ownOk;
        })[0];
        if (!hit) return;
        var last = (hit.recs || []).slice(-1)[0] || {};
        var dt = last.date ? last.date.replace(/^20(\d\d)-(\d\d)-(\d\d)$/, '$1.$2.$3') : '';
        slot.innerHTML = '<div class="qh"><span class="qn">🫀</span><h2>심장초음파 관리평가</h2></div>' +
          '<div class="qsub">' + (dt ? dt + ' 검사 · ' : '') + '수치·실제 초음파 사진·원장님 편지가 함께 담겨 있어요</div>';
        var a = el('a', 'pdfrow');
        a.href = BASE + 'echo/' + encodeURIComponent(hit.slug) + '.html';
        a.target = '_blank'; a.rel = 'noopener';
        a.innerHTML = '<span class="pd">' + esc(dt || '최근') + '</span><span class="px">' +
          esc((hit.name || PET) + ' 심장이야기 리포트') + '</span><span class="go">열기</span>';
        var wrap = el('div', 'pdflist'); wrap.appendChild(a);
        slot.appendChild(wrap);
        slot.hidden = false;
      }).catch(function () {});
    })();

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
          var extras = [].slice.call(tb.querySelectorAll('tr')).slice(8);
          var collapsed = extras.every(function (r) { return r.hidden; });
          extras.forEach(function (r) { r.hidden = !collapsed; });
          mb.textContent = collapsed ? '구매내역 접기' : '구매내역 더 보기 (' + rec.pu.length + '건)';
          mb.setAttribute('aria-expanded', collapsed ? 'true' : 'false');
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
    renderMarks();
    o1.hidden = ANS.q1 !== 'yes' && !PHOTOS.length && !VIDEOS.length && !(ANS.q1m || []).length;
    ta1.value = ANS.q1t || '';
    [].forEach.call(ch.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', (ANS.q1c || []).indexOf(b.dataset.c) >= 0 ? 'true' : 'false');
    });
    if (ANS.q2) [].forEach.call(g2.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.v === ANS.q2 ? 'true' : 'false');
    });
    o2.hidden = ANS.q2 !== 'yes';
    if (m2) m2.hidden = ANS.q2 === 'no';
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

  /* ================= 1번 '있어요' 안의 부위 그림 체크 ================= */
  var BODY_SRC = 'assets/ghn/body-ghn.png';
  var BODY_SRC_CAT = 'assets/ghn/body-ghn-cat.png';
  var BODY_VER = '20261218a';     /* 그림 파일 캐시 버전 — 동화풍 강아지·고양이 일러스트(2026-12-18) */
  /* 환자 종 — 기록의 sp(종)·br(품종)에 고양이·cat·묘가 있으면 고양이 그림, 그 밖에는 강아지 그림.
     보호자·직원이 그림 옆 작은 버튼으로 바꾸면 그 선택(ANS.bodySp)을 먼저 따릅니다. */
  function bodySpecies() {
    if (ANS.bodySp === 'dog' || ANS.bodySp === 'cat') return ANS.bodySp;
    var t = String((REC && REC.sp) || '') + ' ' + String((REC && REC.br) || '');
    return /고양|cat|feline|묘|야옹|냥/i.test(t) ? 'cat' : 'dog';
  }
  function bodySrc() {
    return (bodySpecies() === 'cat' ? BODY_SRC_CAT : BODY_SRC) + '?v=' + BODY_VER;
  }
  var NUMC = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
  /* 그림 위 세로 위치 → 부위 이름 (등쪽·배쪽 따로) */
  var ZONE_D = [[13, '머리'], [22, '귀·목'], [32, '어깨'], [50, '등'], [66, '허리'], [80, '엉덩이'], [101, '뒷다리·꼬리']];
  var ZONE_V = [[13, '머리'], [22, '얼굴·목'], [32, '앞가슴'], [50, '배'], [66, '옆구리'], [80, '사타구니·골반'], [101, '뒷다리·꼬리']];

  /* 그림 좌표(0~100%)를 병원에서 읽을 수 있는 말로 — 그림 방향 그대로 왼쪽/오른쪽 */
  function markParts(m) {
    var dorsal = m.x < 50;
    var lx = dorsal ? (m.x / 48.5) * 100 : ((m.x - 51.5) / 48.5) * 100;
    var side = lx < 36 ? '왼쪽' : lx > 64 ? '오른쪽' : '가운데';
    var bands = dorsal ? ZONE_D : ZONE_V, zone = '몸통';
    for (var i = 0; i < bands.length; i++) { if (m.y <= bands[i][0]) { zone = bands[i][1]; break; } }
    return { panel: dorsal ? '등쪽' : '배쪽', side: side, zone: zone };
  }
  function markText(m) {
    var p = markParts(m);
    return p.panel + ' ' + (p.side === '가운데' ? p.zone : p.side + ' ' + p.zone);
  }

  function bodyBlock(g1, o1) {
    var wrap = el('div', 'bodymap');
    var lbl = el('div', 'sec-lbl', '부위 그림에 번호로 표시');
    lbl.style.marginTop = '10px';
    wrap.appendChild(lbl);
    wrap.appendChild(el('div', 'bmhint', '아이 몸 그림을 누르면 ①②③ 번호가 찍혀요 · 다시 누르면 지워져요 · ' +
      MARK_MAX + '곳까지'));
    /* 그림 종류(강아지·고양이) — 환자 종으로 자동으로 고르고, 다르면 작은 버튼으로 바로 바꿈 */
    var spRow = el('div', 'bmspec');
    spRow.setAttribute('role', 'group');
    spRow.setAttribute('aria-label', '아이 그림 종류');
    spRow.appendChild(el('span', 'bmspec-lbl', '그림'));
    var img = el('img', 'bmimg');
    [['dog', '🐶 강아지'], ['cat', '🐱 고양이']].forEach(function (it) {
      var b = el('button', 'bmspec-btn', it[1]);
      b.type = 'button'; b.dataset.sp = it[0];
      b.setAttribute('aria-pressed', bodySpecies() === it[0] ? 'true' : 'false');
      b.addEventListener('click', function () {
        if (bodySpecies() === it[0] && ANS.bodySp === it[0]) return;
        ANS.bodySp = it[0];
        MARKIMG = '';
        save();
        img.src = BASE + bodySrc();
        [].forEach.call(spRow.querySelectorAll('button'), function (x) {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
      });
      spRow.appendChild(b);
    });
    wrap.appendChild(spRow);
    var cols = el('div', 'bmcols');
    cols.innerHTML = '<span>등쪽</span><span>배쪽</span>';
    wrap.appendChild(cols);
    var stage = el('div', 'bmstage'); stage.id = 'q1bmstage';
    img.src = BASE + bodySrc();
    img.alt = '아이 몸 그림 — 등쪽과 배쪽';
    img.draggable = false;
    stage.appendChild(img);
    stage.addEventListener('click', function (ev) {
      if (ev.target && ev.target.classList && ev.target.classList.contains('bmpin')) return;
      var r = img.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var x = (ev.clientX - r.left) / r.width * 100;
      var y = (ev.clientY - r.top) / r.height * 100;
      if (x < 0 || x > 100 || y < 0 || y > 100) return;
      if (x > 47.5 && x < 52.5) return;         /* 가운데 점선은 빈 자리 */
      addMark(x, y, g1, o1);
    });
    wrap.appendChild(stage);
    var list = el('div', 'bmlist'); list.id = 'q1bmlist';
    wrap.appendChild(list);
    return wrap;
  }

  /* 그림을 누르면 '있어요'도 함께 켜 둔다 — 번호만 있고 1번이 '없어요'로 남는 일이 없게 */
  function markYes(g1, o1) {
    if (ANS.q1 === 'yes') return;
    ANS.q1 = 'yes';
    [].forEach.call(g1.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.dataset.v === 'yes' ? 'true' : 'false');
    });
    if (o1) o1.hidden = false;
  }

  function addMark(x, y, g1, o1) {
    ANS.q1m = ANS.q1m || [];
    if (ANS.q1m.length >= MARK_MAX) { G.toast('표시는 ' + MARK_MAX + '곳까지 할 수 있어요'); return; }
    ANS.q1m.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
    MARKIMG = '';
    markYes(g1, o1);
    save();
    renderMarks();
  }

  function removeMark(i) {
    if (!(ANS.q1m || [])[i]) return;
    ANS.q1m.splice(i, 1);
    MARKIMG = '';
    save();
    renderMarks();
  }

  function renderMarks() {
    var stage = document.getElementById('q1bmstage');
    var list = document.getElementById('q1bmlist');
    if (!stage || !list) return;
    [].forEach.call(stage.querySelectorAll('.bmpin'), function (p) { p.parentNode.removeChild(p); });
    var marks = ANS.q1m || [];
    marks.forEach(function (m, i) {
      var pin = el('button', 'bmpin', NUMC[i] || String(i + 1));
      pin.type = 'button';
      pin.style.left = m.x + '%';
      pin.style.top = m.y + '%';
      pin.setAttribute('aria-label', markText(m) + ' — 지우기');
      pin.addEventListener('click', function (ev) { ev.stopPropagation(); removeMark(i); });
      stage.appendChild(pin);
    });
    list.innerHTML = '';
    if (!marks.length) {
      list.innerHTML = '<div class="bmempty">그림을 누르면 그 자리에 번호가 찍혀요.</div>';
      return;
    }
    marks.forEach(function (m, i) {
      var row = el('div', 'bmrow');
      row.innerHTML = '<span class="bmmark">' + NUMC[i] + '</span>' +
        '<span class="bmwhere">' + esc(markText(m)) + '</span>';
      var x = el('button', 'bmx', '✕');
      x.type = 'button';
      x.setAttribute('aria-label', markText(m) + ' 지우기');
      x.addEventListener('click', function () { removeMark(i); });
      row.appendChild(x);
      list.appendChild(row);
    });
    var cl = el('button', 'bmclear', '표시 전체 지우기');
    cl.type = 'button';
    cl.addEventListener('click', function () {
      ANS.q1m = []; MARKIMG = ''; save(); renderMarks();
    });
    list.appendChild(cl);
  }

  /* 번호 핀을 그림에 합성한 한 장 — 병원이 그림째로 볼 수 있게 payload에 함께 넣는다 */
  function drawPin(ctx, x, y, i, r) {
    r = Math.max(14, Math.round(r));
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#dc2626'; ctx.fill();
    ctx.lineWidth = Math.max(2, r / 6); ctx.strokeStyle = '#991b1b'; ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '900 ' + Math.round(r * 1.25) + 'px system-ui, -apple-system, "Malgun Gothic", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), x, y + r * 0.06);
  }
  function ensureMarkImage() {
    var marks = ANS.q1m || [];
    if (!marks.length) return Promise.resolve('');
    if (MARKIMG) return Promise.resolve(MARKIMG);
    return new Promise(function (res) {
      var img = new Image();
      img.onload = function () {
        try {
          var W = img.naturalWidth, H = img.naturalHeight;
          var cv = document.createElement('canvas');
          cv.width = W; cv.height = H;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
          ctx.drawImage(img, 0, 0, W, H);
          marks.forEach(function (m, i) { drawPin(ctx, m.x / 100 * W, m.y / 100 * H, i, W / 494 * 13); });
          MARKIMG = cv.toDataURL('image/jpeg', 0.85).split(',')[1];
          res(MARKIMG);
        } catch (e) { res(''); }
      };
      img.onerror = function () { res(''); };
      img.src = BASE + bodySrc();
    });
  }

  /* ================= 1번 '있어요' 안의 혹·피부 사진 ================= */
  function photoBlock(g1, o1) {
    var wrap = el('div', 'phup');
    wrap.id = 'q1ph';
    var lbl = el('div', 'sec-lbl', '혹·피부 사진 · 영상');
    lbl.style.marginTop = '14px';
    wrap.appendChild(lbl);
    var hint = el('div', 'phhint', '병변 부위가 잘 보이게 찍어 주세요 · 사진 ' + PHOTO_MAX + '장, 영상 ' +
      Math.round(VIDEO_LIMIT / 1048576) + 'MB까지 ' + VIDEO_MAX + '개');
    wrap.appendChild(hint);
    var row = el('div', 'phbtns');
    var camBtn = el('button', 'phbtn', '📷 사진 찍기'); camBtn.type = 'button';
    var vidBtn = el('button', 'phbtn', '🎥 영상 찍기'); vidBtn.type = 'button';
    row.appendChild(camBtn); row.appendChild(vidBtn);
    var row2 = el('div', 'phbtns'); row2.style.marginTop = '8px';
    var galBtn = el('button', 'phbtn', '🖼 사진·영상 고르기'); galBtn.type = 'button';
    galBtn.style.flex = '1 1 100%';
    row2.appendChild(galBtn);
    var cam = el('input'); cam.type = 'file'; cam.accept = 'image/*'; cam.id = 'q1cam';
    cam.setAttribute('capture', 'environment'); cam.hidden = true;
    var vid = el('input'); vid.type = 'file'; vid.accept = 'video/*'; vid.id = 'q1vid';
    vid.setAttribute('capture', 'environment'); vid.hidden = true;
    var gal = el('input'); gal.type = 'file'; gal.accept = 'image/*,video/*'; gal.multiple = true; gal.id = 'q1gal'; gal.hidden = true;
    wrap.appendChild(row); wrap.appendChild(row2);
    wrap.appendChild(cam); wrap.appendChild(vid); wrap.appendChild(gal);
    var grid = el('div', 'phgrid'); grid.id = 'q1phgrid';
    wrap.appendChild(grid);
    var note = el('div', 'phnote'); note.id = 'q1phnote';
    wrap.appendChild(note);
    camBtn.addEventListener('click', function () { cam.click(); });
    vidBtn.addEventListener('click', function () { vid.click(); });
    galBtn.addEventListener('click', function () { gal.click(); });
    cam.addEventListener('change', function () {
      addPhotos(cam.files, g1, o1);
      cam.value = '';
    });
    vid.addEventListener('change', function () {
      addVideos(vid.files, g1, o1);
      vid.value = '';
    });
    gal.addEventListener('change', function () {
      var fs = Array.prototype.slice.call(gal.files || []);
      var imgs = fs.filter(function (f) { return f && /^image\//.test(f.type || ''); });
      var vids = fs.filter(function (f) { return f && /^video\//.test(f.type || ''); });
      if (imgs.length) addPhotos(imgs, g1, o1);
      if (vids.length) addVideos(vids, g1, o1);
      if (!imgs.length && !vids.length && fs.length) G.toast('사진이나 영상 파일만 올릴 수 있어요');
      gal.value = '';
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
      if (PHOTOS.length) { markYes(g1, o1); save(); }
      savePhotos();
      renderPhotoGrid();
    });
  }

  function mbSz(n) {
    n = Number(n) || 0;
    return n >= 1048576 ? (Math.round(n / 104857.6) / 10) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
  }
  function fileB64(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () {
        var s = String(fr.result || '');
        res(s.slice(s.indexOf(',') + 1));
      };
      fr.onerror = function () { rej(new Error('영상을 읽지 못했어요. 다른 영상으로 해봐 주세요.')); };
      fr.readAsDataURL(file);
    });
  }

  function addVideos(files, g1, o1) {
    var list = Array.prototype.slice.call(files || []).filter(function (f) {
      return f && /^video\//.test(f.type || '');
    });
    if (!list.length) return;
    var room = VIDEO_MAX - VIDEOS.length;
    if (room <= 0) { G.toast('영상은 ' + VIDEO_MAX + '개까지 올릴 수 있어요'); return; }
    list = list.slice(0, room);
    var note = document.getElementById('q1phnote');
    list.forEach(function (f) {
      if (f.size > VIDEO_LIMIT) {
        G.toast('영상은 ' + Math.round(VIDEO_LIMIT / 1048576) + 'MB까지 보낼 수 있어요 · 짧게 찍어 주세요');
        return;
      }
      if (note) note.textContent = '영상을 준비하고 있어요…(' + mbSz(f.size) + ')';
      fileB64(f).then(function (b64) {
        VIDEOS.push({ name: f.name || '혹영상.mp4', type: f.type || 'video/mp4', size: f.size,
          b64: b64, url: URL.createObjectURL(f) });
        markYes(g1, o1);
        save();
        savePhotos();
        renderPhotoGrid();
      }).catch(function (e) {
        G.toast(e.message || '영상을 읽지 못했어요');
        renderPhotoGrid();
      });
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
    VIDEOS.forEach(function (v, i) {
      var cell = el('div', 'phcell vid');
      var vd = document.createElement('video');
      vd.src = v.url;
      vd.muted = true;
      vd.playsInline = true;
      vd.setAttribute('playsinline', '');
      vd.setAttribute('muted', '');
      vd.preload = 'metadata';
      vd.addEventListener('click', function () {
        if (vd.paused) { var pr = vd.play(); if (pr && pr.catch) pr.catch(function () {}); }
        else vd.pause();
      });
      var play = el('span', 'phvplay', '▶');
      var cap = el('span', 'phvcap', '영상 ' + mbSz(v.size));
      var del = el('button', 'phdel', '✕'); del.type = 'button';
      del.setAttribute('aria-label', '영상 ' + (i + 1) + ' 지우기');
      del.addEventListener('click', function () {
        VIDEOS.splice(i, 1);
        savePhotos();
        renderPhotoGrid();
      });
      cell.appendChild(vd); cell.appendChild(play); cell.appendChild(cap); cell.appendChild(del);
      grid.appendChild(cell);
    });
    if (note) {
      var bits = [];
      if (PHOTOS.length) bits.push('사진 ' + PHOTOS.length + '장');
      if (VIDEOS.length) bits.push('영상 ' + VIDEOS.length + '개');
      note.textContent = bits.length ? bits.join(' · ') + ' · 병원에 접수와 함께 보내드려요' : '';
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
        var extras = [].slice.call(box.querySelectorAll('.lrow')).slice(1);
        var collapsed = extras.every(function (r) { return r.hidden; });
        extras.forEach(function (r) { r.hidden = !collapsed; });
        lall.textContent = collapsed ? '이전 기록 접기' : '이전 기록 더 보기 (' + (L.recs.length - 1) + '건)';
        lall.setAttribute('aria-expanded', collapsed ? 'true' : 'false');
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
    if ((ANS.q1m || []).length) {
      notes.push('부위 표시: ' + ANS.q1m.map(function (m, i) { return NUMC[i] + ' ' + markText(m); }).join(' · '));
    }
    var q2 = ANS.q2 === 'yes' ? '있어요' : ANS.q2 === 'no' ? '없어요' : '미선택';
    var q2line = '2. 미리 준비: ' + q2;
    if (ANS.q2 === 'yes' && ANS.q2sel.length) q2line += ' — ' + ANS.q2sel.join(', ');
    notes.push(q2line);
    notes.push('3. 차량: ' + (ANS.q3 === 'yes' ? '바뀌었어요' + (ANS.q3t.trim() ? ' — ' + ANS.q3t.trim() : '')
      : ANS.q3 === 'no' ? '변경 없어요' : '미선택'));
    if ((ANS.memo || '').trim()) notes.push('추가 메모: ' + ANS.memo.trim());
    if (PHOTOS.length) notes.push('혹·피부 사진 ' + PHOTOS.length + '장 첨부(보호자 화면)');
    if (VIDEOS.length) notes.push('혹·피부 영상 ' + VIDEOS.length + '개 첨부(보호자 화면)');

    var L = rec.lumps;
    var hasLump = !!(L && L.recs && L.recs.length) || ANS.q1 === 'yes';
    var lumpMemo = '';
    if (L && L.recs && L.recs.length) {
      var head = ANS.lump ? lumpLabel(ANS.lump) : '변화 미선택';
      lumpMemo = head + (L.last ? ' · 최근 확인 ' + mdy(L.last) : '');
      if (L.marks) lumpMemo += ' · ' + L.marks;
      if (ANS.q1 === 'yes' && (ANS.q1t || '').trim()) lumpMemo += ' · ' + ANS.q1t.trim();
    }
    var naNow = liveNa(rec);
    var body = {
      petName: rec.p,
      guardianName: rec.g || GUARD,
      visitDate: (naNow && naNow.d) || '',
      visitTime: (naNow && naNow.t) || '',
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
    if (VIDEOS.length) {
      body.videoN = VIDEOS.length;
      body.videos = VIDEOS.map(function (v, i) {
        return { name: v.name || ('혹영상' + (i + 1) + '.mp4'), type: v.type || 'video/mp4',
          size: v.size || 0, data: v.b64 || '' };
      });
    }
    if ((ANS.q1m || []).length) {
      body.marks = ANS.q1m.map(function (m, i) {
        var p = markParts(m);
        return { no: i + 1, panel: p.panel, side: p.side, zone: p.zone, x: m.x, y: m.y, label: markText(m) };
      });
      if (MARKIMG) body.markImage = MARKIMG;
    }
    if (TEST) body.dryRun = true;
    return body;
  }

  function submitAll(rec, btn, stat) {
    var any = ANS.q1 || ANS.q2 || ANS.q3 || (ANS.memo || '').trim() || ANS.lump ||
      PHOTOS.length || VIDEOS.length || (ANS.q1m || []).length;
    if (!any) {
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
    /* 부위 번호를 그림에 합성해 한 장으로 — 합성 전에는 보내지 않는다 */
    ensureMarkImage().then(function () {
      var body = buildPayload(rec);
      return fetch(WEBHOOK, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(body)
      });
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
      if ((ANS.q1m || []).length) L.push('   · 부위 ' + ANS.q1m.map(function (m, i) { return NUMC[i] + ' ' + markText(m); }).join(' / '));
      if (ANS.q1t) L.push('   · ' + ANS.q1t.trim());
      if (PHOTOS.length) L.push('   · 혹·피부 사진 ' + PHOTOS.length + '장(화면에서 첨부)');
      if (VIDEOS.length) L.push('   · 혹·피부 영상 ' + VIDEOS.length + '개(화면에서 첨부)');
    }
    L.push('2. 미리 준비해드릴 것: ' + (ANS.q2 === 'yes' ? '있어요' : ANS.q2 === 'no' ? '없어요' : '—'));
    if (ANS.q2 === 'yes' && ANS.q2sel.length) ANS.q2sel.forEach(function (n) { L.push('   · ' + n); });
    L.push('3. 차량: ' + (ANS.q3 === 'yes' ? '바뀌었어요' + (ANS.q3t ? ' — ' + ANS.q3t.trim() : '') : ANS.q3 === 'no' ? '변경 없어요' : '—'));
    if (rec.lumps && ANS.lump) {
      L.push('4. 혹 기록: ' + lumpLabel(ANS.lump) + (rec.lumps.last ? ' (최근 확인 ' + mdy(rec.lumps.last) + ')' : ''));
    }
    if ((ANS.memo || '').trim()) L.push('추가 메모: ' + ANS.memo.trim());
    var naCopy = liveNa(rec);
    if (naCopy) {
      L.push('');
      L.push('* 다음 예약: ' + mdy(naCopy.d) + '(' + wd(naCopy.d) + ')' + (naCopy.t ? ' ' + naCopy.t : ''));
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
      '보호자 이름과 아이 이름이 병원 기록과 같아야 열립니다. (예: 보호자 <b>홍길동</b> · 아이 <b>초코</b>)<br>' +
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

  /* ================= 🆘 G-SOS-N — 보호자가 링크에서 올린 상태 (gsosn.html) =================
     gsosn.html → Apps Script(G-SOS-N_보호자_접수) → 시트 GCN_실시간_데이터 › G-SOS 탭.
     원장님 GCN 뷰가 읽는 것과 같은 gviz 주소를 읽어, 이 화면의 보호자·아이 이름과 맞는
     최근 접수(GSOS_DAYS일)만 골라 이 아이 카드 맨 위에 보여 준다.
     이름이 맞지 않는 다른 아이 접수는 화면에 그리지 않는다(전체 목록 비공개). */
  var GSOS_GVIZ = 'https://docs.google.com/spreadsheets/d/1qBrHBcGRy0LDrCrj11HS5bZr3a-T1J32nFGZOF09dG8/gviz/tq?tqx=out:json&headers=1&sheet=G-SOS';
  var GSOS_DAYS = 7;
  function gvizRows(txt) {
    var s = String(txt || '');
    var a = s.indexOf('('), b = s.lastIndexOf(')');
    if (a < 0 || b <= a) return [];
    var j;
    try { j = JSON.parse(s.slice(a + 1, b)); } catch (e) { return []; }
    var t = j && j.table;
    if (!t || !t.rows) return [];
    var cols = (t.cols || []).map(function (c) { return String((c && c.label) || ''); });
    return t.rows.map(function (r) {
      var o = {};
      (r.c || []).forEach(function (c, i) {
        if (cols[i]) o[cols[i]] = (c && c.v != null) ? String(c.v) : '';
      });
      return o;
    });
  }
  /* 접수일시 "2026-12-28(월) 09:37" 그대로. 없으면 접수시각(UTC Date)을 KST 날짜로. */
  function sosWhen(r) {
    var s = String((r && r['접수일시']) || '').trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s;
    var m = String((r && r['접수시각']) || '').match(/^Date\((\d+),(\d+),(\d+)(?:,(\d+),(\d+))?/);
    if (!m) return '';
    var d = new Date(Date.UTC(+m[1], +m[2], +m[3], +m[4] || 0, +m[5] || 0) + 9 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
  function sosDayMinus(n) {
    var dt = new Date(kstToday() + 'T00:00:00Z');
    dt.setUTCDate(dt.getUTCDate() - n);
    return dt.toISOString().slice(0, 10);
  }
  function sosRecent(r) {
    var d = sosWhen(r).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    return d >= sosDayMinus(GSOS_DAYS) && d <= kstToday();
  }
  function sosMatch(r) {
    var rp = norm(r['아이']), rg = norm(r['보호자']);
    var p = norm(PET), g = norm(GUARD);
    if (!rp || !p) return false;
    if (!(rp === p || rp.indexOf(p) === 0 || p.indexOf(rp) === 0)) return false;
    if (g && rg) return rg === g || rg.indexOf(g) === 0 || g.indexOf(rg) === 0;
    return true;                      /* 보호자 칸을 비워 보낸 접수는 아이 이름으로만 확인 */
  }
  function fetchSos() {
    return fetch(GSOS_GVIZ, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(gvizRows)
      .catch(function () { return []; })
      .then(function (rows) {
        return rows.filter(function (r) { return sosMatch(r) && sosRecent(r); })
          .sort(function (a, b) { return sosWhen(b).localeCompare(sosWhen(a)); });
      });
  }
  function sosTimeShort(r) {
    var t = sosWhen(r);
    var m = t.match(/^(\d{4})-(\d{2})-(\d{2})(?:\(([^)]+)\))?\s*(.*)$/);
    if (!m) return t;
    return m[2] + '/' + m[3] + (m[4] ? '(' + m[4] + ')' : '') + (m[5] ? ' ' + m[5] : '');
  }
  function driveLinks(txt) {
    var out = [], seen = {};
    String(txt || '').split(/\s+/).forEach(function (u) {
      var m = String(u).match(/\/d\/([-\w]{20,})/);
      if (!m || seen[m[1]]) return;
      seen[m[1]] = 1;
      out.push({ id: m[1], url: String(u) });
    });
    return out;
  }
  function sosCard(list) {
    if (!list || !list.length) return null;
    var s = list[0];
    var d = el('div', 'qcard soscard anchor');
    d.id = 'gsos';
    var head = el('div', 'soshead');
    head.innerHTML = '<span class="sosbadge">🆘 G-SOS</span><span>최근에 올려 주신 상태</span>' +
      '<span class="sostime">' + esc(sosTimeShort(s)) + ' 접수</span>';
    d.appendChild(head);
    var line = String(s['한 줄 상태'] || '').trim();
    if (line) d.appendChild(el('div', 'sosline', line));
    var p = Number(s['사진 수'] || 0) || 0, v = Number(s['영상 수'] || 0) || 0;
    var rows = [
      ['①', '사진·영상', (p || v) ? ((p ? '사진 ' + p + '장' : '') + (v ? (p ? ' · ' : '') + '영상 ' + v + '개' : '')) : '없음'],
      ['②', '먹는 것', String(s['먹는 것'] || '').trim() || '-'],
      ['③', '약·최근 변화', String(s['약·최근 변화'] || '').trim() || '-'],
      ['④', '배변·증상', String(s['배변·증상'] || '').trim() || '-']
    ];
    if (String(s['체크'] || '').trim()) rows.push(['✔', '체크', String(s['체크']).trim()]);
    if (String(s['보호자 메모'] || '').trim()) rows.push(['📝', '메모', String(s['보호자 메모']).trim()]);
    rows.forEach(function (L) {
      var rw = el('div', 'sosrow');
      rw.appendChild(el('span', 'k', L[0] + ' ' + L[1]));
      rw.appendChild(el('span', 'v', L[2]));
      d.appendChild(rw);
    });
    var media = el('div', 'sosmedia');
    driveLinks(s['사진 링크']).slice(0, 4).forEach(function (ph) {
      var a = document.createElement('a');
      a.href = ph.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      var im = document.createElement('img');
      im.src = 'https://drive.google.com/thumbnail?id=' + ph.id + '&sz=w320';
      im.alt = (s['아이'] || PET) + ' 상태 사진'; im.loading = 'lazy';
      im.addEventListener('error', function () { a.style.display = 'none'; });
      a.appendChild(im); media.appendChild(a);
    });
    driveLinks(s['영상 링크']).slice(0, 2).forEach(function (vd, i) {
      var a = document.createElement('a');
      a.className = 'vid'; a.href = vd.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.textContent = '🎥 상태 영상' + (i ? ' ' + (i + 1) : '') + ' 보기';
      media.appendChild(a);
    });
    if (media.childNodes.length) d.appendChild(media);
    var id6 = String(s['접수ID'] || '').slice(0, 6).toUpperCase();
    d.appendChild(el('div', 'sosfoot',
      '병원에 전달되었습니다' + (id6 ? ' · 접수번호 ' + id6 : '') + ' · 병원에서 확인합니다'));
    if (list.length > 1) {
      d.appendChild(el('div', 'sosmore', '최근 ' + GSOS_DAYS + '일 접수 ' + list.length + '건 · 이전: ' +
        list.slice(1, 4).map(function (x) { return sosTimeShort(x); }).join(' · ')));
    }
    return d;
  }
  function mountSos(list) {
    if (!list || !list.length) return;
    var body = document.getElementById('ghBody');
    var card = sosCard(list);
    if (body && card) body.insertBefore(card, body.firstChild);
  }

  /* ================= 시작 ================= */
  var SOSP = fetchSos();          /* 🆘 G-SOS-N — 올린 상태가 있으면 맨 위에 붙인다 */
  findRecord().then(function (rec) {
    if (!rec) { notFound(); return; }
    REC = rec;
    renderHead(rec);
    var plan = buildPlan(rec);
    renderQuestions(rec, plan);
    document.title = rec.p + ' 건강관리표 | 굿모닝펫';
    /* 🍚 식이·영양 면담 기록이 있으면 assets/ghn-diet.js 가 맨 위에 식단을 붙인다 (12/30) */
    try {
      window.GHN_READY = { slug: SLUG, guardian: GUARD, pet: PET, rec: rec };
      document.dispatchEvent(new CustomEvent('ghn:ready', { detail: window.GHN_READY }));
    } catch (e) {}
  }).catch(function (e) {
    notFound();
  }).then(function () {
    return SOSP;
  }).then(mountSos).catch(function () {});
})();
