/* =========================================================
   굿모닝펫 A부터 Z까지 그물망 시리즈 · 공통 스크립트
   G-common.js — 병원 세팅(localStorage·URL) · 카톡 400자 · is.gd · 그물망 지도
   ========================================================= */
var G = (function () {
  'use strict';

  /* ---------- 26종 그물망 목록 ---------- */
  var LIST = [
    { code:'GAN', letter:'A', eng:'Accounting', ko:'사입·정산',     href:'gan.html',      grp:'원무·운영' },
    { code:'GBN', letter:'B', eng:'Beauty',     ko:'미용·피부',     href:'gbn.html',      grp:'보호자·진료' },
    { code:'GCN', letter:'C', eng:'Care',       ko:'진료보드',      href:'gcn.html',      grp:'진료·검사실' },
    { code:'GDN', letter:'D', eng:'Diagnostic', ko:'검사 결과',     href:'gdn.html',      grp:'진료·검사실' },
    { code:'GEN', letter:'E', eng:'Education',  ko:'참관·교육',     href:'gen.html',      grp:'보호자·진료' },
    { code:'GFN', letter:'F', eng:'Feed',       ko:'맞춤 사료',     href:'gfn.html',      grp:'보호자·진료' },
    { code:'GGN', letter:'G', eng:'Guide',      ko:'이용 가이드',   href:'welcome.html',  grp:'보호자·진료' },
    { code:'GHN', letter:'H', eng:'Health',     ko:'건강관리표',    href:'ghn.html',      grp:'보호자·진료' },
    { code:'GIN', letter:'I', eng:'Import',     ko:'자료·질문수첩', href:'gin.html',      grp:'진료·검사실' },
    { code:'GJN', letter:'J', eng:'Journey',    ko:'생일 엽서·선물', href:'gjn.html',     grp:'보호자·진료' },
    { code:'GKN', letter:'K', eng:'Kit',        ko:'처방·복약',     href:'gkn.html',      grp:'보호자·진료' },
    { code:'GLN', letter:'L', eng:'Label',      ko:'라벨·재고',     href:'gln.html',      grp:'원무·운영' },
    { code:'GMN', letter:'M', eng:'Manual',     ko:'매뉴얼·온보딩', href:'gmn.html',      grp:'원무·운영' },
    { code:'GNN', letter:'N', eng:'Neural',     ko:'AI 자동화',     href:'gnn.html',      grp:'원무·운영' },
    { code:'GON', letter:'O', eng:'Origin',     ko:'개원 스토리',   href:'gon.html',      grp:'원무·운영' },
    { code:'GPN', letter:'P', eng:'Position',   ko:'자리 지도',     href:'gpn.html',      grp:'원무·운영' },
    { code:'GQN', letter:'Q', eng:'Quiz',       ko:'보고 퀴즈',     href:'gqn.html',      grp:'원무·운영' },
    { code:'GRN', letter:'R', eng:'Recruit',    ko:'채용·면접',     href:'grn.html',      grp:'원무·운영' },
    { code:'GSN', letter:'S', eng:'Stock',      ko:'재구매·주문',   href:'rebuy.html',    grp:'보호자·진료' },
    { code:'GTN', letter:'T', eng:'Talk',       ko:'카톡 안내',     href:'gtn.html',     grp:'보호자·진료' },
    { code:'GUN', letter:'U', eng:'Urgent',     ko:'응급 대처',     href:'gun.html',      grp:'보호자·진료' },
    { code:'GVN', letter:'V', eng:'Visit',      ko:'진료 신청',     href:'gvn.html',      grp:'보호자·진료' },
    { code:'GWN', letter:'W', eng:'Weight',     ko:'체중·만성질환', href:'gwn.html',      grp:'보호자·진료' },
    { code:'GXN', letter:'X', eng:'eXit',       ko:'미내원·03마감', href:'gxn.html',      grp:'원무·운영' },
    { code:'GYN', letter:'Y', eng:'Yearly',     ko:'연간 백신·검진', href:'gyn.html',     grp:'보호자·진료' },
    { code:'GZN', letter:'Z', eng:'Zero',       ko:'제로 청소',     href:'gzn.html',      grp:'진료·검사실' }
  ];

  var DEFAULTS = {
    hospital: '굿모닝펫동물병원',
    slogan: 'since 2003 · 평생 주치의',
    /* 슬로건을 직접 넣은 병원 이름 — 굿모닝펫 기본 슬로건은 그 병원에만 남긴다 */
    sloganOwn: '',
    theme: 'sky',
    tone: 'normal',
    kakao: '',
    vet: '장봉환',
    /* 소견서·진단서 하단에 찍히는 병원 정보 (INS 등 서류를 인쇄하는 페이지만 사용) */
    addr: '경기 성남시 분당구 정자일로 55 (분당두산위브아파트) 108동 110호',
    vetLic: '제 11566 호'
  };
  /* 문의 창구 — 전화 대신 카톡·톡톡으로 통일 */
  var CONTACT = '카톡 goodpet · 네이버 톡톡';
  var THEMES = [
    { id:'sky',   name:'하늘',   color:'#7cc6e8' },
    { id:'mint',  name:'민트',   color:'#5fc4ad' },
    { id:'pink',  name:'핑크',   color:'#f5a3bd' },
    { id:'navy',  name:'네이비', color:'#2b5f8a' },
    { id:'cream', name:'크림',   color:'#dcb877' }
  ];
  /* 색 진하기 — 같은 테마에서 글자·배경색을 진하게/흐리게 */
  var TONES = [
    { id:'soft',   name:'흐리게', hint:'은은하게' },
    { id:'normal', name:'보통',   hint:'기본' },
    { id:'strong', name:'진하게', hint:'또렷하게' }
  ];
  var KEY = 'gnet_settings_v1';
  var SHORT_KEY = 'gnet_short_v1';
  /* 병원 브랜딩 — ① 주소(?hospital=·?slogan=·?kakao=·?vet=·?addr=·?vetLic=)로 온 값이 가장 세고,
     ② 주소에 없으면 이 기기에서 ⚙ 세팅으로 저장해 둔 값, ③ 둘 다 없으면 굿모닝펫 기본값입니다.
     (다른 병원이 세팅을 저장한 뒤 쿼리 없는 주소로 다시 들어와도 그 병원 이름이 그대로 남습니다) */
  var BRAND_KEYS = ['hospital', 'slogan', 'sloganOwn', 'kakao', 'vet', 'addr', 'vetLic'];
  /* 굿모닝펫 병원 카톡 채널(1:1 채팅) 주소 — 비어 있으면 누아 카드는 'goodpet 검색' 안내만 */
  var GOODPET_KAKAO = 'https://qr.kakao.com/talk/tnuityRjiEmc4cKmYpckF60vx_A-';
  var ASSET_BASE = (function () { try { var sc = document.currentScript && document.currentScript.src; return sc ? sc.replace(/g-common\.js.*$/, '') : 'assets/'; } catch (e) { return 'assets/'; } })();
  /* 이 페이지가 처음 열릴 때의 검색어 — G-30N처럼 페이지 스크립트가 주소를 자기
     파라미터만 남기고 다시 쓰는 경우가 있어, 병원 브랜딩은 처음 주소를 기준으로 삼습니다. */
  var SEARCH0 = (function () { try { return String(window.location.search || ''); } catch (e) { return ''; } })();
  var TITLE0 = (typeof document !== 'undefined' && document.title) || '';

  /* ---------- 작은 도구들 ---------- */
  function q(sel, root) { return (root || document).querySelector(sel); }
  function qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  /* ---------- 검색 — 한글·영문·하이픈·띄어쓰기 모두 ----------
     "G-A-N" · "g a n" · "GAN" · "gan" · "사입" · "Accounting" 이 모두 같은 칸을 찾습니다. */
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/[\s\u00a0\-\u2010\u2011\u2012\u2013\u2014\u2015_.,·•/\\()\[\]{}:;'"’“”~!?|@#$%^&*+=<>]+/g, '');
  }
  function hayOf(x) {
    if (x && x._hay != null) return x._hay;
    var p = [x.code, x.mark, x.letter, x.eng, x.ko, x.short, x.program, x.f, x.tag,
             (x.k || []).join(' '), (x.syn || []).join(' ')];
    x._hay = norm(p.join(' '));
    return x._hay;
  }
  function hits(x, query) {
    var raw = String(query == null ? '' : query).trim();
    if (!raw) return true;
    var hay = hayOf(x);
    var nq = norm(raw);
    if (nq && hay.indexOf(nq) >= 0) return true;          /* "G-A-N" → "gan", "님 스" → "님스" */
    var toks = raw.split(/[\s,]+/).map(norm).filter(function (t) { return t.length > 1; });
    if (toks.length > 1) {                                 /* "수술 마취" 처럼 여러 낱말 */
      for (var i = 0; i < toks.length; i++) { if (hay.indexOf(toks[i]) < 0) return false; }
      return true;
    }
    return false;
  }

  function has(o, k) {
    return !!o && Object.prototype.hasOwnProperty.call(o, k) && o[k] != null;
  }
  function load() {
    var out = {}, o = {};
    for (var k in DEFAULTS) { if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) out[k] = DEFAULTS[k]; }
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) o = JSON.parse(raw) || {};
    } catch (e) { o = {}; }
    for (var p in o) {
      if (!Object.prototype.hasOwnProperty.call(o, p)) continue;
      if (o[p] == null) continue;
      /* 주소·면허번호는 일부러 비워 둘 수 있다(타 병원) */
      if (o[p] === '' && p !== 'addr' && p !== 'vetLic') continue;
      out[p] = o[p];
    }
    return out;
  }
  /* ⚙ 세팅으로 이 기기에 저장해 둔 병원 값만 골라냅니다(저장한 적 없으면 빈 객체). */
  function storedBrand() {
    var out = {}, o = {};
    try { o = JSON.parse(window.localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return out; }
    for (var i = 0; i < BRAND_KEYS.length; i++) {
      if (has(o, BRAND_KEYS[i])) out[BRAND_KEYS[i]] = o[BRAND_KEYS[i]];
    }
    return out;
  }
  /* viewOnly — 주소로 잠깐 다녀간 보기 설정(테마·색 진하기)만 남기고
     병원 이름·주소·면허는 저장하지 않습니다. */
  function save(o, viewOnly) {
    try {
      var keep = {};
      /* viewOnly — 주소로 다녀간 보기 설정만 갱신하고, 이 기기에 이미 저장된 병원 정보는 그대로 둔다 */
      if (viewOnly) {
        try {
          var prev = JSON.parse(window.localStorage.getItem(KEY) || '{}') || {};
          for (var i = 0; i < BRAND_KEYS.length; i++) {
            if (has(prev, BRAND_KEYS[i])) keep[BRAND_KEYS[i]] = prev[BRAND_KEYS[i]];
          }
        } catch (e) {}
      }
      for (var k in o) {
        if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
        if (viewOnly && BRAND_KEYS.indexOf(k) >= 0) continue;
        keep[k] = o[k];
      }
      window.localStorage.setItem(KEY, JSON.stringify(keep));
    } catch (e) {}
  }
  function readParams() {
    var out = {};
    try {
      var sp = new URLSearchParams(window.location.search);
      ['hospital', 'slogan', 'theme', 'tone', 'kakao', 'vet'].forEach(function (k) {
        var v = sp.get(k);
        if (v) out[k] = v;
      });
      /* 주소·면허번호는 ‘비움’도 뜻이 있으므로 ?addr= 처럼 빈 값도 그대로 받는다 */
      ['addr', 'vetLic'].forEach(function (k) {
        if (sp.has(k)) out[k] = sp.get(k) || '';
      });
    } catch (e) {}
    return out;
  }
  function isGoodMorning(name) {
    var n = String(name == null ? '' : name).replace(/\s+/g, '');
    return !n || n === DEFAULTS.hospital;
  }
  /* 처음 열린 주소에 실려 온 병원 브랜딩만 골라냅니다 */
  function brandParams() {
    var out = {};
    try {
      var sp = new URLSearchParams(SEARCH0);
      ['hospital', 'slogan', 'kakao', 'vet', 'addr', 'vetLic'].forEach(function (k) {
        if (!sp.has(k)) return;
        var v = sp.get(k) || '';
        /* 병원 이름·슬로건·카톡·원장님은 빈 값을 뜻으로 보지 않는다 */
        if (!v && k !== 'addr' && k !== 'vetLic') return;
        out[k] = v;
      });
    } catch (e) {}
    return out;
  }
  /* 슬로건은 굿모닝펫의 기본값이다 — 병원명이 굿모닝펫이 아니면 세팅 칸을 비워 두고
     예시(placeholder)만 보여준다. 그 병원이 직접 넣어 저장했거나(sloganOwn)
     주소(?slogan=)로 받은 값은 그대로 둔다. */
  function stripDefaultSlogan(s) {
    if (!s) return s;
    if (!isGoodMorning(s.hospital) && s.slogan === DEFAULTS.slogan && s.sloganOwn !== s.hospital) s.slogan = '';
    return s;
  }
  function settings() {
    var saved = load();
    var sb = storedBrand();
    var p = readParams();
    var bp = brandParams();
    var s = { theme: saved.theme, tone: saved.tone };
    /* 병원 브랜딩 — ① 처음 열린 주소로 온 값 ② ⚙ 세팅으로 저장해 둔 값 ③ 굿모닝펫 기본값.
       주소에 실린 값이 있으면 그 값이 이기고, 없으면 이 기기에 저장된 병원 정보를 그대로 씁니다. */
    for (var i = 0; i < BRAND_KEYS.length; i++) {
      var bk = BRAND_KEYS[i];
      if (Object.prototype.hasOwnProperty.call(bp, bk)) s[bk] = bp[bk];
      else if (has(sb, bk)) s[bk] = sb[bk];
      else s[bk] = DEFAULTS[bk];
    }
    /* 다른 병원에는 굿모닝펫 주소·면허번호·슬로건을 물려주지 않습니다 */
    if (!isGoodMorning(s.hospital)) {
      if (!Object.prototype.hasOwnProperty.call(bp, 'addr') && !has(sb, 'addr')) s.addr = '';
      if (!Object.prototype.hasOwnProperty.call(bp, 'vetLic') && !has(sb, 'vetLic')) s.vetLic = '';
      if (!Object.prototype.hasOwnProperty.call(bp, 'slogan') && !has(sb, 'slogan')) s.slogan = '';
    }
    var hasParam = false;
    for (var k in p) {
      if (!Object.prototype.hasOwnProperty.call(p, k)) continue;
      s[k] = p[k];
      hasParam = true;
    }
    /* 주소로 받은 슬로건은 그 병원이 정한 값으로 본다 */
    if (bp.slogan || p.slogan) s.sloganOwn = s.hospital;
    else if (sb.sloganOwn === s.hospital) s.sloganOwn = s.hospital;
    else s.sloganOwn = '';
    stripDefaultSlogan(s);
    /* 주소로 들어온 보기 설정(테마·색 진하기)만 이 기기에 남긴다 —
       병원 이름·주소·면허는 ⚙ 세팅에서 저장을 눌렀을 때만 남깁니다. */
    if (hasParam) save(s, true);
    if (!/^(sky|mint|pink|navy|cream)$/.test(s.theme)) s.theme = 'sky';
    if (!/^(soft|normal|strong)$/.test(s.tone)) s.tone = 'normal';
    return s;
  }

  /* ---------- 병원 설정 한 번에 적용(저장 → 주소 → 화면 → 하위 페이지) ---------- */
  function settingsUrl(h, pagePath) {
    var base;
    try {
      if (pagePath) {
        base = new URL(pagePath, window.location.href);
      } else {
        base = new URL(window.location.href);
      }
    } catch (e) { return ''; }
    var sp = new URLSearchParams();
    if (h.hospital) sp.set('hospital', h.hospital);
    if (h.slogan) sp.set('slogan', h.slogan);
    if (h.theme) sp.set('theme', h.theme);
    if (h.tone) sp.set('tone', h.tone);
    if (h.kakao) sp.set('kakao', h.kakao);
    if (h.vet) sp.set('vet', h.vet);
    /* 빈 값도 함께 담는다 — 받는 쪽에 굿모닝펫 주소가 남지 않게 */
    sp.set('addr', h.addr || '');
    sp.set('vetLic', h.vetLic || '');
    base.search = sp.toString();
    base.hash = '';
    return base.href;
  }
  function syncUrl(h) {
    try {
      var u = new URL(window.location.href);
      ['hospital', 'slogan', 'theme', 'tone', 'kakao', 'vet', 'addr', 'vetLic'].forEach(function (k) {
        if (h && h[k]) u.searchParams.set(k, h[k]);
        else u.searchParams.delete(k);
      });
      var next = u.pathname + (u.search ? u.search : '') + (u.hash || '');
      if (window.history && window.history.replaceState) window.history.replaceState({}, '', next);
      /* 우리가 주소를 바꿔 썼으면 기준 주소도 함께 갱신 — 다음 settings()가 새 값을 봅니다 */
      SEARCH0 = String(window.location.search || '');
    } catch (e) {}
  }
  function setTitle(hospital) {
    if (!TITLE0) return;
    var h = String(hospital || '').trim();
    var t = TITLE0;
    if (h && t.indexOf('굿모닝펫') >= 0) t = t.replace(/굿모닝펫(동물병원)?/g, h);
    if (document.title !== t) { try { document.title = t; } catch (e) {} }
  }
  function paintChrome(h) {
    h = h || settings();
    var nameEl = q('#g-hosp');
    if (nameEl) nameEl.textContent = h.hospital;
    setTitle(h.hospital);
    var philo = q('.philo .q');
    if (philo) philo.textContent = h.hospital + ' A부터 Z까지 그물망 시리즈 · 평생 주치의 시스템';
  }
  function applySettings(next) {
    var cur = settings();
    for (var k in next) {
      if (!Object.prototype.hasOwnProperty.call(next, k)) continue;
      if (next[k] == null) continue;
      cur[k] = next[k];
    }
    /* 슬로건을 직접 넣었으면 그 병원 것으로 표시한다(비우면 표시도 지운다).
       병원명을 굿모닝펫이 아닌 이름으로 바꿔 저장할 때는 굿모닝펫 기본 슬로건을 물려주지 않는다. */
    if (Object.prototype.hasOwnProperty.call(next, 'slogan')) {
      var sg = String(next.slogan == null ? '' : next.slogan).trim();
      if (!isGoodMorning(cur.hospital) && sg === DEFAULTS.slogan && cur.sloganOwn !== cur.hospital) sg = '';
      cur.slogan = sg;
      cur.sloganOwn = sg ? cur.hospital : '';
    }
    save(cur);
    syncUrl(cur);
    applyTheme(cur.theme);
    applyTone(cur.tone);
    paintChrome(cur);
    try { document.dispatchEvent(new CustomEvent('g-settings', { detail: cur })); } catch (e) {}
    return cur;
  }
  function resetSettings() {
    save(DEFAULTS);
    syncUrl(null);
    applyTheme(DEFAULTS.theme);
    applyTone(DEFAULTS.tone);
    paintChrome(DEFAULTS);
    try { document.dispatchEvent(new CustomEvent('g-settings', { detail: DEFAULTS })); } catch (e) {}
    return DEFAULTS;
  }
  function hasSaved() {
    try { return !!window.localStorage.getItem(KEY); } catch (e) { return false; }
  }
  /* 이 기기에 저장된 병원 세팅은 이제 화면에 그대로 이어집니다(⚙ 세팅 저장값).
     지우는 곳은 하나뿐입니다 — 세팅의 '기본값' 단추(resetSettings → save(DEFAULTS)). */
  function applyTheme(id) {
    document.documentElement.setAttribute('data-theme', id || 'sky');
    var meta = q('meta[name="theme-color"]');
    if (meta) {
      var map = { sky:'#eaf6fb', mint:'#e9f8f4', pink:'#fdeef4', navy:'#e9f1f8', cream:'#fbf4e4' };
      meta.setAttribute('content', map[id] || '#eaf6fb');
    }
  }
  /* 색 진하기(흐리게·보통·진하게) — html[data-tone]에 CSS로 적용 */
  function applyTone(id) {
    var t = (id === 'soft' || id === 'strong') ? id : 'normal';
    document.documentElement.setAttribute('data-tone', t);
    return t;
  }

  function toast(text) {
    var el = q('#g-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'g-toast';
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 2300);
  }

  function count(s) {
    s = String(s == null ? '' : s);
    if (typeof Array.from === 'function') return Array.from(s).length;
    var n = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) i++;
      n++;
    }
    return n;
  }
  function cut(s, limit) {
    s = String(s == null ? '' : s);
    if (count(s) <= limit) return s;
    var arr = typeof Array.from === 'function' ? Array.from(s) : s.split('');
    return arr.slice(0, Math.max(0, limit - 1)).join('') + '…';
  }

  /* 받침 유무에 맞춘 조사 */
  function hasBatchim(word) {
    word = String(word || '').replace(/<[^>]*>/g, ' ').trim();
    if (!word) return false;
    var ch = word.charAt(word.length - 1);
    var code = ch.charCodeAt(0);
    if (code < 0xAC00 || code > 0xD7A3) return false;
    return (code - 0xAC00) % 28 !== 0;
  }
  function josa(word, withB, withoutB) { return word + (hasBatchim(word) ? withB : withoutB); }

  function money(n) {
    if (n == null || isNaN(n)) return '0';
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function today() {
    var d = new Date();
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '-' + mm + '-' + dd;
  }
  function addDays(base, days) {
    var d = new Date(base.getTime());
    d.setDate(d.getDate() + days);
    return d;
  }
  function isoDate(d) {
    if (!(d instanceof Date) || isNaN(d.getTime())) return '';
    var mm = ('0' + (d.getMonth() + 1)).slice(-2);
    var dd = ('0' + d.getDate()).slice(-2);
    return d.getFullYear() + '-' + mm + '-' + dd;
  }
  function fmtDate(d) {
    if (!(d instanceof Date) || isNaN(d.getTime())) return '';
    return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.';
  }
  function dday(target) {
    var t = new Date(target + 'T00:00:00');
    if (isNaN(t.getTime())) return '';
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    var diff = Math.round((t - now) / 86400000);
    if (diff === 0) return '오늘';
    return diff > 0 ? 'D-' + diff : 'D+' + Math.abs(diff);
  }

  /* ---------- 복사 · 공유 ---------- */
  function copy(text) {
    var t = String(text == null ? '' : text);
    /* 1) 먼저 예전 방식(execCommand) — 사용자 클릭 안에서 가장 확실하고, 권한 거부 오류도 없습니다 */
    try { if (legacyCopy(t)) return Promise.resolve(true); } catch (e) {}
    /* 2) 안 되면 최신 클립보드 API */
    try {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return false; });
      }
    } catch (e) {}
    return Promise.resolve(false);
  }
  function legacyCopy(t) {
    try {
      var ta = document.createElement('textarea');
      ta.value = t;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, t.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function share(text) {
    if (navigator.share) {
      return navigator.share({ text: String(text) }).then(function () { return true; }, function () { return false; });
    }
    toast('이 브라우저는 공유 창을 지원하지 않아요. 문구를 복사해 붙여넣어 주세요.');
    return Promise.resolve(false);
  }

  /* ---------- is.gd 단축 (JSONP · 2.5초 제한 · 캐시) ---------- */
  var memShort = {};
  function shortCache() {
    try { return JSON.parse(window.localStorage.getItem(SHORT_KEY) || '{}'); } catch (e) { return {}; }
  }
  function saveShort(longUrl, shortUrl) {
    memShort[longUrl] = shortUrl;
    try {
      var c = shortCache();
      c[longUrl] = shortUrl;
      var keys = Object.keys(c);
      if (keys.length > 120) { delete c[keys[0]]; }
      window.localStorage.setItem(SHORT_KEY, JSON.stringify(c));
    } catch (e) {}
  }
  function shorten(longUrl, cb) {
    if (!/^https?:\/\//.test(String(longUrl || ''))) { cb(new Error('bad url')); return; }
    if (memShort[longUrl]) { cb(null, memShort[longUrl]); return; }
    var cached = shortCache()[longUrl];
    if (cached) { memShort[longUrl] = cached; cb(null, cached); return; }

    var done = false;
    var cbName = 'gShort_' + Math.random().toString(36).slice(2, 9);
    var el = document.createElement('script');
    var timer = setTimeout(function () { finish(new Error('timeout')); }, 2500);
    function finish(err, url) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { el.parentNode && el.parentNode.removeChild(el); } catch (e) {}
      try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
      if (!err && url) { saveShort(longUrl, url); cb(null, url); }
      else cb(err || new Error('no url'));
    }
    window[cbName] = function (res) {
      var u = res && (res.shorturl || res.short_url);
      if (u && /^https?:\/\//.test(u)) finish(null, u);
      else finish(new Error('no short url'));
    };
    el.onerror = function () { finish(new Error('load error')); };
    el.src = 'https://is.gd/create.php?format=json&callback=' + cbName + '&url=' + encodeURIComponent(longUrl);
    document.head.appendChild(el);
  }
  function baseUrl() {
    return window.location.origin + window.location.pathname;
  }

  /* ---------- 주소 파라미터로 입력칸 미리 채우기 (데이터 한 줄기) ----------
     다른 칸에서 ?guardian=&pet=&note=&rx=&feed=&date=… 로 넘어오면
     같은 이름의 입력칸을 채우고 input/change 이벤트를 쏘아 계산을 다시 돌립니다. */
  var PREFILL_MAP = {
    guardian: ['guardian', 'owner', 'name'],
    pet: ['pet', 'dog', 'cat'],
    species: ['species', 'kind'],
    weight: ['weight', 'kg'],
    date: ['date', 'visit', 'day'],
    next: ['next', 'nextDate'],
    nextItem: ['nextItem', 'nextWhat'],
    note: ['note', 'comment', 'opinion', 'memo', 'worry', 'abn'],
    rx: ['rx', 'med', 'meds', 'extra'],
    feed: ['feed', 'food'],
    exam: ['exam', 'test'],
    care: ['care', 'manage'],
    hospital: ['hospital'],
    slogan: ['slogan']
  };
  var PREFILL_FORCE = ['date', 'next', 'nextItem', 'species', 'weight', 'exam', 'care', 'rx', 'feed', 'note'];

  function prefill(extra) {
    var sp = null;
    try { sp = new URLSearchParams(window.location.search); } catch (e) { return {}; }
    if (!sp) return {};
    var filled = {};
    function setVal(el, v) {
      if (!el) return false;
      if (el.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
      if (el.type === 'number' && isNaN(parseFloat(v))) return false;
      el.value = v;
      try {
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } catch (e) {}
      return true;
    }
    var map = {};
    for (var k in PREFILL_MAP) { if (Object.prototype.hasOwnProperty.call(PREFILL_MAP, k)) map[k] = PREFILL_MAP[k].slice(); }
    if (extra && typeof extra === 'object') {
      for (var e in extra) {
        if (!Object.prototype.hasOwnProperty.call(extra, e)) continue;
        map[e] = [].concat(extra[e]);
      }
    }
    Object.keys(map).forEach(function (param) {
      var v = sp.get(param);
      if (!v) return;
      var force = PREFILL_FORCE.indexOf(param) >= 0;
      var ids = map[param];
      for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (!el || el.tagName === 'TEXTAREA' && el.readOnly) continue;
        if (!force && String(el.value || '').trim()) continue;
        if (setVal(el, v)) { filled[ids[i]] = v; break; }
      }
    });
    return filled;
  }

  /* ---------- 카톡 문구 키트 (400자 · 복사 · 단축 · 공유) ---------- */
  function msgKit(opts) {
    opts = opts || {};
    var ta = q(opts.msg || '#msg');
    var copyBtn = q(opts.copy || '#copy');
    var shortBtn = q(opts.short || '#short');
    var shareBtn = q(opts.share || '#share');
    var cntEl = q(opts.count || '#cnt');
    var cntWrap = q(opts.counter || '.count');
    var state = { short: '' };
    var timer = null;
    var dirty = false;

    var LIMIT = opts.limit || 400;
    function updateCount() {
      if (!ta) return;
      var n = count(ta.value);
      if (cntEl) cntEl.textContent = n;
      if (cntWrap) cntWrap.classList.toggle('over', n > LIMIT);
      return n;
    }
    function refresh(force) {
      if (!ta || typeof opts.build !== 'function') return;
      if (document.activeElement === ta && !force) { updateCount(); return; }
      ta.value = opts.build(state);
      dirty = false;
      updateCount();
      if (typeof opts.onRefresh === 'function') opts.onRefresh(state);
      if (opts.autoShort && typeof opts.link === 'function') scheduleShort();
    }
    function scheduleShort() {
      if (!opts.autoShort) return;
      if (state.short) return;
      clearTimeout(timer);
      timer = setTimeout(function () {
        var long = opts.link && opts.link(state);
        if (!long) return;
        shorten(long, function (err, url) {
          if (err) return;
          if (state.short === url) return;
          state.short = url;
          refresh(true);
        });
      }, 900);
    }
    if (ta) {
      ta.addEventListener('input', function () { dirty = true; updateCount(); });
    }
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        copy(ta.value).then(function (ok) {
          toast(ok ? '카톡에 붙여넣기 하세요 — 복사됐습니다' : '복사가 막혔어요. 문구를 길게 눌러 직접 복사해 주세요');
        });
      });
    }
    if (shortBtn) {
      shortBtn.addEventListener('click', function () {
        var long = opts.link && opts.link(state);
        if (!long) { toast(opts.shortHint || '먼저 위 내용을 채워 주세요'); return; }
        shortBtn.disabled = true;
        shorten(long, function (err, url) {
          shortBtn.disabled = false;
          if (err) { toast('단축이 지연돼요 — 긴 링크 그대로 쓰셔도 됩니다'); state.short = long; refresh(true); return; }
          state.short = url;
          refresh(true);
          toast('짧은 링크로 바꿨어요: ' + url);
        });
      });
    }
    if (shareBtn) {
      shareBtn.addEventListener('click', function () { share(ta.value); });
    }
    return {
      refresh: refresh,
      updateCount: updateCount,
      state: state,
      shortNow: function (long) {
        shorten(long, function (err, url) {
          if (err) return;
          state.short = url;
          refresh(true);
        });
      }
    };
  }

  /* ---------- 상단 바 · 설정 패널 · 그물망 지도 ---------- */
  /* 헥사 지도 아래 — 26칸 밖 신규 모듈 줄. g-tips.js는 필요할 때만 불러온다. */
  function extrasRow(hm, code) {
    if (!hm || !hm.parentNode) return;
    function paint() {
      var extra = (typeof GTIPS !== 'undefined' && GTIPS && GTIPS.EXTRA) ? GTIPS.EXTRA : [];
      if (!extra.length || hm.parentNode.querySelector('.g-extras')) return;
      var row = document.createElement('div');
      row.className = 'g-extras';
      row.innerHTML = '<span class="lb">26칸 밖 · 신규 모듈</span>' +
        extra.map(function (x) {
          var on = String(x.code) === code ? ' on' : '';
          var ext = /^https?:/i.test(x.href) ? ' target="_blank" rel="noopener"' : '';
          return '<a class="' + on + '" href="' + x.href + '"' + ext + ' title="' + esc(x.code + ' · ' + x.ko) + '">' +
            '<b>' + esc(x.mark || x.code) + '</b>' + esc(x.ko) + '</a>';
        }).join('');
      hm.parentNode.insertBefore(row, hm.nextSibling);
    }
    if (typeof GTIPS !== 'undefined') { paint(); return; }
    var s = document.createElement('script');
    s.src = 'assets/g-tips.js?v=20261209a';
    s.onload = paint;
    s.onerror = function () {};
    document.head.appendChild(s);
  }

  function header() {
    var host = q('#g-top');
    if (!host) return;
    host.className = 'g-top';
    /* 이 페이지가 포털(net.html)이면 '전체 보기' 단추는 넣지 않습니다. */
    var pageCode = String(document.body.getAttribute('data-code') || '').toUpperCase();
    var onPortal = pageCode === 'NET';
    /* 병원 주소·수의사 면허번호는 서류를 인쇄하는 INS(보험청구 소견서)에서만 세팅에 보인다 */
    var onDoc = pageCode === 'INS';
    host.innerHTML =
      '<div class="bar">' +
        '<div class="g-logo" aria-hidden="true">🐾</div>' +
        '<div class="g-brand"><span class="n" id="g-hosp"></span><span class="s">G-시리즈 A부터 Z까지 그물망 · 직원도 편하고 보호자도 편한</span></div>' +
        (onPortal ? '' :
          '<a class="g-icon-btn g-portal" href="net.html" aria-label="A부터 Z까지 전체 보기 — 26칸 벌집 포털로 돌아가기" title="A부터 Z까지 전체 보기 — 26칸 벌집 포털로 돌아가기">🐝 <span class="tx">전체 보기</span></a>') +
        '<button class="g-icon-btn g-map-btn" id="g-map-btn" type="button" aria-expanded="false" aria-label="A부터 Z까지 그물망 지도 열기">▦ <span class="tx">전체</span></button>' +
        '<button class="g-icon-btn g-set-btn" id="g-set-btn" type="button" aria-expanded="false" aria-label="병원 세팅 열기">⚙ <span class="tx">세팅</span></button>' +
      '</div>' +
      '<div class="g-panel" id="g-map">' +
        '<div class="inner">' +
          '<div class="g-field"><label>G-시리즈 A부터 Z까지 그물망 26칸</label></div>' +
          '<div class="hexmap" id="g-hexmap"></div>' +
          '<p class="g-hint">칸을 누르면 그 자리의 전용 페이지가 열립니다. 지금 보시는 칸은 테두리로 표시됩니다.</p>' +
        '</div>' +
      '</div>' +
      '<div class="g-panel" id="g-panel">' +
        '<div class="inner">' +
          '<div class="g-field"><label>병원명</label><input id="g-in-hosp" type="text" placeholder="우리 병원 이름" autocomplete="organization"></div>' +
          '<div class="g-field"><label>담당 수의사 <span class="hint">(소견서·진단서 서명란)</span></label><input id="g-in-vet" type="text" placeholder="예: 홍길동" autocomplete="name"></div>' +
          (onDoc ?
          '<div class="g-field"><label>병원 주소 <span class="hint">(소견서 하단 · 비우면 인쇄에서 빠짐)</span></label><input id="g-in-addr" type="text" placeholder="예: ○○시 ○○구 ○○로 123" autocomplete="street-address"></div>' +
          '<div class="g-field"><label>수의사 면허번호 <span class="hint">(소견서 하단 · 비우면 인쇄에서 빠짐)</span></label><input id="g-in-lic" type="text" placeholder="예: 제 12345 호"></div>' : '') +
          '<div class="g-field"><label>슬로건</label><input id="g-in-slogan" type="text" placeholder="예: ○○년부터 · 평생 주치의"></div>' +
          '<div class="g-field"><label>카톡 링크 <span class="hint">(선택 · 오픈채팅/채널 주소)</span></label><input id="g-in-kakao" type="text" placeholder="https://open.kakao.com/o/..." inputmode="url"></div>' +
          '<div class="g-field"><label>배경 테마</label><div class="themes" id="g-themes"></div></div>' +
          '<div class="g-field"><label>색 진하기 <span class="hint">(같은 테마에서 글자·배경을 진하게 / 흐리게)</span></label><div class="tones" id="g-tones"></div></div>' +
          '<div class="btnrow"><button class="btn solid" id="g-save" type="button">저장</button><button class="btn ghost" id="g-reset" type="button">기본값</button></div>' +
          '<p class="g-hint">이 기기 브라우저에 저장되고 주소에도 담깁니다. 주소 끝에 <b>?hospital=병원명&amp;vet=원장님성함&amp;slogan=슬로건&amp;theme=mint</b>를 붙여 보내면 그 값이 우선 적용됩니다.' + (onDoc ? ' 병원 주소·면허번호는 <b>&amp;addr=</b>·<b>&amp;vetLic=</b>로 담깁니다.' : '') + '</p>' +
        '</div>' +
      '</div>';

    var s = settings();
    applyTheme(s.theme);
    applyTone(s.tone);
    var nameEl = q('#g-hosp');
    if (nameEl) nameEl.textContent = s.hospital;
    var ih = q('#g-in-hosp'), isg = q('#g-in-slogan'), ik = q('#g-in-kakao'), ivt = q('#g-in-vet');
    var iad = q('#g-in-addr'), ilc = q('#g-in-lic');

    var th = q('#g-themes');
    THEMES.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sw';
      b.setAttribute('aria-pressed', t.id === s.theme ? 'true' : 'false');
      b.innerHTML = '<i style="background:' + t.color + '"></i>' + t.name;
      b.addEventListener('click', function () {
        applyTheme(t.id);
        qa('.sw', th).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        var cur = settings(); cur.theme = t.id; save(cur, true);
      });
      th.appendChild(b);
    });

    var tn = q('#g-tones');
    if (tn) {
      TONES.forEach(function (t) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'tone';
        b.setAttribute('aria-pressed', t.id === s.tone ? 'true' : 'false');
        b.innerHTML = '<i class="td td-' + t.id + '"></i><b>' + t.name + '</b><span>' + t.hint + '</span>';
        b.addEventListener('click', function () {
          applyTone(t.id);
          qa('.tone', tn).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          var cur = settings(); cur.tone = t.id; save(cur, true);
          toast(t.name + '으로 보기 — 모든 페이지에 함께 적용됩니다');
        });
        tn.appendChild(b);
      });
    }

    var panel = q('#g-panel'), map = q('#g-map');
    /* 세팅 창을 열 때마다 지금 저장된 값으로 채운다 — 병원명을 바꿔 저장한 뒤
       다시 열었을 때 예전 슬로건·병원명이 남아 있지 않게 */
    function fillFields() {
      var fs = settings();
      ih.value = fs.hospital; isg.value = fs.slogan; ik.value = fs.kakao || '';
      if (ivt) ivt.value = fs.vet || DEFAULTS.vet;
      if (iad) iad.value = fs.addr != null ? fs.addr : DEFAULTS.addr;
      if (ilc) ilc.value = fs.vetLic != null ? fs.vetLic : DEFAULTS.vetLic;
      qa('.sw', th).forEach(function (x, i) { x.setAttribute('aria-pressed', THEMES[i].id === fs.theme ? 'true' : 'false'); });
      if (tn) qa('.tone', tn).forEach(function (x, i) { x.setAttribute('aria-pressed', TONES[i].id === fs.tone ? 'true' : 'false'); });
      return fs;
    }
    function toggle(el, btn) {
      if (el === panel && !el.classList.contains('open')) fillFields();
      var open = el.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      var other = el === panel ? map : panel;
      var otherBtn = el === panel ? q('#g-map-btn') : q('#g-set-btn');
      if (open && other.classList.contains('open')) {
        other.classList.remove('open');
        otherBtn.setAttribute('aria-expanded', 'false');
      }
    }
    q('#g-set-btn').addEventListener('click', function () { toggle(panel, this); });
    q('#g-map-btn').addEventListener('click', function () { toggle(map, this); });

    q('#g-save').addEventListener('click', function () {
      var cur = settings();
      cur.hospital = ih.value.trim() || DEFAULTS.hospital;
      cur.slogan = isg.value.trim();
      cur.kakao = ik.value.trim();
      if (ivt) cur.vet = ivt.value.trim() || DEFAULTS.vet;
      var nextSet = { hospital: cur.hospital, slogan: cur.slogan, kakao: cur.kakao, vet: cur.vet };
      if (iad) nextSet.addr = iad.value.trim();
      if (ilc) nextSet.vetLic = ilc.value.trim();
      applySettings(nextSet);
      panel.classList.remove('open');
      toast('저장했습니다 — 모든 페이지에 함께 적용됩니다');
      footer();
    });
    q('#g-reset').addEventListener('click', function () {
      resetSettings();
      fillFields();
      toast('기본값으로 되돌렸습니다');
      footer();
    });

    var code = document.body.getAttribute('data-code') || '';
    var hm = q('#g-hexmap');
    if (hm) {
      hm.innerHTML = LIST.map(function (x) {
        return '<a class="hex' + (x.code === code ? ' on' : '') + '" href="' + x.href + '" title="' + esc(x.code + ' · ' + x.ko) + '">' +
          '<span class="c">' + x.code + '</span><span class="l">' + esc(x.ko) + '</span></a>';
      }).join('');
      /* 26칸 밖 신규 모듈 — 마약류 보고·수술 기록·주간 홍보·신제품 학습
         (이미 g-tips.js가 있는 페이지는 바로, 아니면 지도를 열 때 한 번만 불러온다) */
      if (typeof GTIPS !== 'undefined') extrasRow(hm, code);
      else if (q('#g-map-btn')) q('#g-map-btn').addEventListener('click', function () { extrasRow(hm, code); });
    }
  }

  function relate(code) {
    var i = -1;
    for (var k = 0; k < LIST.length; k++) { if (LIST[k].code === code) { i = k; break; } }
    if (i < 0) return null;
    return {
      self: LIST[i],
      prev: LIST[(i + 25) % 26],
      next: LIST[(i + 1) % 26]
    };
  }

  /* 🐾 고정 규칙(12/14): 누아 그림(이미지·영상)이 들어간 곳은 누르면 병원 카톡(goodpet 친구추가)으로 자동 연결 */
  function nuaLinks() {
    try {
      var kk = GOODPET_KAKAO; if (!kk) return;
      var els = document.querySelectorAll('img, video, [data-nua]');
      for (var i = 0; i < els.length; i++) {
        var e = els[i];
        var src = (e.getAttribute('src') || '') + ' ' + (e.getAttribute('poster') || '') + ' ' + ((e.querySelector && e.querySelector('source')) ? e.querySelector('source').getAttribute('src') : '') + ' ' + (e.getAttribute('alt') || '') + ' ' + (e.getAttribute('aria-label') || '');
        if (!e.hasAttribute('data-nua') && !/nua|누아/i.test(src)) continue;
        if (e.closest && e.closest('a')) continue;
        if (e.getAttribute('data-nua-linked')) continue;
        e.setAttribute('data-nua-linked', '1');
        e.style.cursor = 'pointer';
        e.setAttribute('title', '굿모닝펫 카카오톡으로 문의하기');
        e.addEventListener('click', function (ev) { ev.preventDefault(); window.open(GOODPET_KAKAO, '_blank', 'noopener'); });
      }
    } catch (err) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(nuaLinks, 300); }); else setTimeout(nuaLinks, 300);
  setTimeout(nuaLinks, 2500);

  function footer() {
    var host = q('#g-footer');
    if (!host) return;
    var s = settings();
    /* 🐾 마스코트 누아 — 병원에서 나가는 모든 안내 화면 공통, 누르면 병원 카톡으로 (12/14 지시) */
    try {
      if (isGoodMorning(s.hospital) && !q('#nuaCard') && !q('#gNua')) {
        var kk = s.kakao || GOODPET_KAKAO;
        var nua = document.createElement(kk ? 'a' : 'div');
        nua.id = 'gNua'; nua.className = 'g-nua';
        if (kk) { nua.href = kk; nua.target = '_blank'; nua.rel = 'noopener'; nua.setAttribute('aria-label', '굿모닝펫 카카오톡으로 문의하기'); }
        nua.innerHTML = '<span class="g-nua-av"><video autoplay loop muted playsinline webkit-playsinline preload="metadata" poster="' + ASSET_BASE + 'img/ghn/nua_mascot.jpg" aria-hidden="true"><source src="' + ASSET_BASE + 'img/ghn/nua_mascot.mp4" type="video/mp4"></video></span>' +
          '<span class="g-nua-tx"><span class="g-nua-badge">굿모닝펫 마스코트 누아 🐾</span>' +
          '<span class="g-nua-line">아이와 보호자님의 편안하고 따뜻한 진료를 응원해요</span>' +
          (kk ? '<span class="g-nua-go">💬 궁금한 점은 병원 카톡으로 →</span>' : '<span class="g-nua-go">💬 궁금한 점은 카톡 goodpet으로 물어 주세요</span>') + '</span>';
        host.parentNode.insertBefore(nua, host);
      }
    } catch (e) {}
    var onPortal = String(document.body.getAttribute('data-code') || '').toUpperCase() === 'NET';
    host.innerHTML =
      '<div class="b">' + esc(s.hospital) + ' · G-시리즈 A부터 Z까지 그물망</div>' +
      '<div class="mentor">유희진 진심경영멘토</div>' +
      /* 모든 G-시리즈 공통 슬로건 (2026-12-10 지시 · 굿모닝펫·타 병원 모드 모두 그대로 노출) */
      '<div class="g-slogan">보호자도, 원장님도, 근무자도, 아이도 행복해지는 <span class="hb">굿모닝펫의 G-시리즈</span></div>' +
      '직원도 편하고 · 보호자도 편하고 · 병원에도 좋은 · 아이 건강에 도움되는 평생 주치의 시스템<br>' +
      (onPortal ? '' : '<div class="portal-row"><a class="g-portal-foot" href="net.html">🐝 A부터 Z까지 전체 보기 · 26칸 벌집 포털</a></div>') +
      '<span class="small">G = Goodmorningpet · A부터 Z까지 = 26개 연결 · N = Net(그물망)</span>';
  }

  /* ---------- 결과 카드(카톡 문구) 공통 마운트 ---------- */
  function outKit(o) {
    o = o || {};
    var host = q(o.mount || '#out');
    if (!host) return null;
    host.innerHTML =
      '<section class="card">' +
        '<div class="sec-head"><span class="num">' + (o.num || '') + '</span><h2>' + (o.title || '보호자에게 보낼 카톡 문구') +
          (o.sub ? '<small>' + o.sub + '</small>' : '') + '</h2></div>' +
        (o.lead ? '<p>' + o.lead + '</p>' : '') +
        '<textarea class="msg" id="msg" spellcheck="false"></textarea>' +
        '<div class="msg-foot"><div class="count"><b id="cnt">0</b> / ' + (o.limit || 400) + '자</div>' +
          (o.extraHref ? '<a class="chip-link" id="extraLink" target="_blank" rel="noopener" style="display:none"></a>' : '') +
        '</div>' +
        '<div class="btns">' +
          '<button class="btn primary" id="copy" type="button">' + (o.copyLabel || '📋 문구 복사') + '</button>' +
          (o.noShort ? '' : '<button class="btn ghost" id="short" type="button">🔗 짧은 링크</button>') +
          '<button class="btn ghost wide" id="share" type="button">카톡으로 공유</button>' +
        '</div>' +
        (o.note ? '<p class="note">' + o.note + '</p>' : '<p class="note" id="shortNote"></p>') +
      '</section>';

    var kit = msgKit({
      build: o.build,
      link: o.link,
      autoShort: !!o.autoShort,
      shortHint: o.shortHint,
      limit: o.limit || 400
    });

    if (o.extraHref) {
      var base = kit.refresh;
      kit.refresh = function (force) {
        base(force);
        var a = q('#extraLink');
        var url = o.extraHref(kit.state);
        if (url) { a.href = url; a.textContent = o.extraLabel ? o.extraLabel(kit.state) : '열어보기'; a.style.display = ''; }
        else { a.style.display = 'none'; }
      };
    }
    var shortBtn = q('#short');
    if (shortBtn) {
      shortBtn.addEventListener('click', function () {
        setTimeout(function () {
          var n = q('#shortNote');
          if (n) n.textContent = kit.state.short
            ? '짧은 링크: ' + kit.state.short + ' — 문구에 자동으로 들어갔습니다.'
            : '링크를 줄이지 못했어요. 긴 주소 그대로도 열립니다.';
        }, 320);
      });
    }
    kit.refresh();
    return kit;
  }

  function init() {
    header();
    footer();
    paintChrome();
    document.documentElement.classList.add('js');
    /* 다른 곳(포털 상단 패널 등)에서 병원 정보를 바꾸면 상단 바·제목·꼬리말도 함께 갱신 */
    document.addEventListener('g-settings', function (e) {
      paintChrome(e && e.detail);
      footer();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return {
    LIST: LIST, THEMES: THEMES, TONES: TONES, DEFAULTS: DEFAULTS,
    q: q, qa: qa, esc: esc,
    settings: settings, save: save, applyTheme: applyTheme, applyTone: applyTone,
    applySettings: applySettings, resetSettings: resetSettings, hasSaved: hasSaved,
    paintChrome: paintChrome, settingsUrl: settingsUrl, syncUrl: syncUrl,
    toast: toast, count: count, cut: cut,
    josa: josa, hasBatchim: hasBatchim,
    money: money, today: today, addDays: addDays, fmtDate: fmtDate, isoDate: isoDate, dday: dday,
    norm: norm, hayOf: hayOf, hits: hits,
    copy: copy, share: share, shorten: shorten, baseUrl: baseUrl, prefill: prefill,
    msgKit: msgKit, outKit: outKit, relate: relate, contact: function () { return CONTACT; }
  };
})();
