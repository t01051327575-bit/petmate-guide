/* =========================================================
   GHN · 🍚 우리 아이 맞춤 식단 (2026-12-30)
   식이·영양 면담(GFN)을 한 아이는 보호자 건강관리표 맨 위에
   ① 보조제 ② 밥 ③ 간식 + 30일 식이표 · 원장님 칼럼 링크가 보인다.
   지난 면담은 날짜 단추로 접어 둔다.
   ========================================================= */
(function () {
  if (!window.DIET) return;
  var D = window.DIET;
  function mount(g, p) {
    D.load(g, p).then(function (list) {
      if (!list.length) return;
      D.css();
      var r = list[0], name = D.call(r.p || p);
      var card = document.createElement('section');
      card.className = 'dt-card'; card.id = 'dietCard';
      var t30 = D.BASE + 'diet30.html#guardian=' + encodeURIComponent(g) + '&pet=' + encodeURIComponent(p);
      var h = '<h2>🍚 ' + D.esc(name) + ' 맞춤 식단</h2>' +
        '<p class="dt-sub">' + D.ymd(r.d) + ' 식이 상담 · ' + D.esc(r.by || '굿모닝펫') + '</p>' +
        D.planHtml(r, {}) +
        '<div class="dt-btns"><a class="dt-btn" href="' + t30 + '">📅 30일 식이표 열기</a>' +
        (r.col && r.col.u ? '<a class="dt-btn l" href="' + D.esc(r.col.u) + '" target="_blank" rel="noopener">📖 원장님 칼럼' + (r.col.t ? ' · ' + D.esc(r.col.t) : '') + '</a>' : '') +
        '</div>';
      if (list.length > 1) {
        h += '<div class="dt-old">' + list.slice(1).map(function (o) {
          return '<details><summary>📅 ' + D.ymd(o.d) + ' · 지난 식이 상담</summary><div class="dt-ob">' + D.planHtml(o, {}) + '</div></details>';
        }).join('') + '</div>';
      }
      card.innerHTML = h;
      var body = document.getElementById('ghBody');
      if (body) body.insertBefore(card, body.firstChild);
      if (/(^|[#&])diet=1/.test(location.hash)) setTimeout(function () { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 300);
    });
  }
  function go(e) {
    var d = (e && e.detail) || window.GHN_READY;
    if (!d || !d.pet || go.done) return;
    go.done = 1;
    mount(d.guardian || '', d.pet);
  }
  document.addEventListener('ghn:ready', go);
  if (window.GHN_READY) go();
})();
