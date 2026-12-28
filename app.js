/* 빈티지 캘린더 무드보드 — app.js (vanilla JS) */
(function () {
  'use strict';

  var DATA = (window.VCB_DATA && window.VCB_DATA.items) || [];
  var BY_ID = {};
  DATA.forEach(function (it) { BY_ID[it.id] = it; });

  /* ── 상태 저장 + DSync ───────────────────────────────── */
  var LS_KEY = 'vcb_state_v1';
  var APP_KEY = 'vintage_calendar_board';
  var D = window.DSync || null;

  function plainFlag(map, id, on, t) {
    map = map || {};
    map[String(id)] = { v: on ? 1 : 0, t: t || Date.now() };
    return map;
  }
  function flagOn(map, id) { var e = map && map[String(id)]; return !!(e && e.v); }
  function mergeFlags(a, b) {
    var out = {}, k;
    a = a || {}; b = b || {};
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = a[k];
    for (k in b) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) continue;
      var x = out[k], y = b[k];
      if (!x) { out[k] = y; continue; }
      var tx = Number(x.t) || 0, ty = Number(y.t) || 0;
      if (ty > tx) out[k] = y;
      else if (ty === tx && y.v && !x.v) out[k] = y;
    }
    return out;
  }
  function setFlag(map, id, on, t) { return D && D.setFlag ? D.setFlag(map, id, on, t) : plainFlag(map, id, on, t); }
  function isOn(map, id) { return D && D.isOn ? D.isOn(map, id) : flagOn(map, id); }
  function mergeMaps(a, b) { return D && D.mergeFlags ? D.mergeFlags(a, b) : mergeFlags(a, b); }

  function defaults() {
    return { likes: {}, picks: {}, skips: {}, skipReasons: {}, notes: {}, compare: [], ui: { dark: false } };
  }
  function load() {
    var d = defaults();
    try {
      var s = JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {};
      d.likes = s.likes || {}; d.picks = s.picks || {}; d.skips = s.skips || {};
      d.skipReasons = s.skipReasons || {}; d.notes = s.notes || {};
      d.compare = Array.isArray(s.compare) ? s.compare.filter(function (id) { return BY_ID[id]; }).slice(0, 2) : [];
      d.ui = { dark: !!(s.ui && s.ui.dark) };
    } catch (e) { /* 저장소를 못 쓰면 기본값으로 */ }
    return d;
  }
  var state = load();

  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function mergeNotes(a, b) {
    var out = {}, k;
    a = a || {}; b = b || {};
    for (k in a) if (Object.prototype.hasOwnProperty.call(a, k)) out[k] = a[k];
    for (k in b) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) continue;
      var x = out[k], y = b[k];
      if (!x || (Number(y.t) || 0) > (Number(x.t) || 0)) out[k] = y;
    }
    return out;
  }

  var dsync = null;
  try { if (D && D.open) dsync = D.open(APP_KEY); } catch (e) { dsync = null; }
  if (dsync) {
    dsync.on(function (key, val) {
      if (!val) return;
      if (key === 'likes' || key === 'picks' || key === 'skips') {
        state[key] = mergeMaps(state[key], val); save(); render();
      } else if (key === 'notes' || key === 'skipReasons') {
        var m = mergeNotes(state[key], val);
        if (JSON.stringify(m) !== JSON.stringify(state[key])) { state[key] = m; save(); render(); }
      }
    });
    try { dsync.start(); } catch (e) {}
  }
  function push(key, val) { if (dsync) { try { dsync.put(key, val === undefined ? state[key] : val); } catch (e) {} } }

  /* ── 필터 정의 ─────────────────────────────────────── */
  var FILTERS = [
    { key: 'country', label: '국가', opts: [
      { v: '전체' }, { v: '국내' }, { v: '일본' }, { v: '해외' }, { v: '아카이브' }
    ]},
    { key: 'era', label: '시대', opts: [
      { v: '전체' }, { v: '19세기~1900s' }, { v: '1920~50s' }, { v: '1960~70s' }, { v: '1980~90s' }, { v: '현대 레트로' }
    ]},
    { key: 'form', label: '형태', opts: [
      { v: '전체' }, { v: '일력' }, { v: '벽걸이' }, { v: '탁상' }, { v: '포스터' }, { v: '리소그래프' }
    ]},
    { key: 'price', label: '가격대', opts: [
      { v: '전체' }, { v: 'under10', t: '1만원 이하' }, { v: '10to15', t: '1만~1.5만원' }, { v: 'over15', t: '1.5만원 초과' },
      { v: 'foreign', t: '엔화·달러 표기' }, { v: 'unknown', t: '가격 미확인·비매품' }
    ]},
    { key: 'seller', label: '판매처', opts: [
      { v: '전체' }, { v: 'Amazon US' }, { v: 'Amazon JP' }, { v: 'Rakuten' }, { v: 'Etsy' },
      { v: '공식몰' }, { v: '국내몰' }, { v: '해외숍' }, { v: '아카이브' }
    ]},
    { key: 'best', label: '인기', opts: [
      { v: '전체' }, { v: 'best', t: '🔥 인기 판매(베스트셀러)' }
    ]}
  ];
  var f = { country: '전체', era: '전체', form: '전체', price: '전체', seller: '전체', best: '전체', q: '', sort: 'rank', pickOnly: false, likeOnly: false, hideSkip: false };

  function baseCount(key, val) {
    var n = 0;
    DATA.forEach(function (it) {
      if (key === 'country' && it.groupLabel === val) n++;
      else if (key === 'era' && it.era === val) n++;
      else if (key === 'form' && it.forms.indexOf(val) >= 0) n++;
      else if (key === 'price' && it.band === val) n++;
      else if (key === 'seller' && it.seller === val) n++;
      else if (key === 'best' && val === 'best' && it.bestseller) n++;
    });
    return n;
  }

  function haystack(it) {
    return [it.name, it.maker, it.country, it.era, it.form, it.form_detail, it.size, it.paper, it.price_text,
      it.review, it.points, it.typo, it.color, it.grid, it.idea, (it.tags || []).join(' '), it.era_note || '',
      it.seller || '', it.seller_detail || '', it.rank_text || '', it.bought || ''].join(' ').toLowerCase();
  }
  DATA.forEach(function (it) { it._hay = haystack(it); });

  function match(it) {
    if (f.country !== '전체' && it.groupLabel !== f.country) return false;
    if (f.era !== '전체' && it.era !== f.era) return false;
    if (f.form !== '전체' && it.forms.indexOf(f.form) < 0) return false;
    if (f.price !== '전체' && it.band !== f.price) return false;
    if (f.seller !== '전체' && it.seller !== f.seller) return false;
    if (f.best === 'best' && !it.bestseller) return false;
    if (f.pickOnly && !isOn(state.picks, it.id)) return false;
    if (f.likeOnly && !isOn(state.likes, it.id)) return false;
    if (f.hideSkip && isOn(state.skips, it.id)) return false;
    if (f.q) {
      var words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < words.length; i++) if (it._hay.indexOf(words[i]) < 0) return false;
    }
    return true;
  }

  var ERA_ORDER = { '19세기~1900s': 0, '1920~50s': 1, '1960~70s': 2, '1980~90s': 3, '현대 레트로': 4 };
  function reviewNum(it) {
    if (typeof it.reviews === 'number') return it.reviews;
    var m = String(it.review || '').match(/(?:리뷰|좋아요|약)\s*([\d,.]+)\s*(만)?/);
    if (!m) return -1;
    var n = parseFloat(m[1].replace(/,/g, ''));
    if (m[2] === '만') n *= 10000;
    return isNaN(n) ? -1 : n;
  }
  function sortList(list) {
    var s = f.sort;
    return list.sort(function (a, b) {
      if (s === 'price_asc' || s === 'price_desc') {
        var pa = a.price_krw == null ? (a.band === 'foreign' ? 9e8 : 1e9) : a.price_krw;
        var pb = b.price_krw == null ? (b.band === 'foreign' ? 9e8 : 1e9) : b.price_krw;
        if (pa !== pb) return s === 'price_asc' ? pa - pb : pb - pa;
        return a.rank - b.rank;
      }
      if (s === 'review') {
        var ra = reviewNum(a), rb = reviewNum(b);
        if (ra !== rb) return rb - ra;
        return a.rank - b.rank;
      }
      if (s === 'era') {
        var ea = ERA_ORDER[a.era] == null ? 9 : ERA_ORDER[a.era], eb = ERA_ORDER[b.era] == null ? 9 : ERA_ORDER[b.era];
        if (ea !== eb) return ea - eb;
        return a.rank - b.rank;
      }
      return a.rank - b.rank;
    });
  }

  /* ── 유틸 ─────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rateStr(v) { if (v == null) return ''; var s = String(v); return s.indexOf('.') < 0 ? s + '.0' : s; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var toastTimer = 0;
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  /* ── 필터 칩 렌더 ─────────────────────────────────── */
  function renderFilters() {
    var wrap = $('#filterRows');
    wrap.innerHTML = FILTERS.map(function (g) {
      var chips = g.opts.map(function (o) {
        var label = o.t || o.v;
        var count = o.v === '전체' ? DATA.length : baseCount(g.key, o.v);
        var pressed = f[g.key] === o.v;
        return '<button class="chip" type="button" data-filter="' + g.key + '" data-val="' + esc(o.v) + '" aria-pressed="' + pressed + '">' +
          esc(label) + ' <small>' + count + '</small></button>';
      }).join('');
      return '<div class="fg"><span class="fg-label">' + g.label + '</span><div class="chips">' + chips + '</div></div>';
    }).join('');
  }

  /* ── 카드 ─────────────────────────────────────────── */
  function stateBadges(it) {
    var b = '';
    if (it.bestseller) b += '<span class="badge best">🏆 베스트셀러</span>';
    if (isOn(state.likes, it.id)) b += '<span class="badge like">♥ 좋아요</span>';
    if (isOn(state.picks, it.id)) b += '<span class="badge pick">★ 개편 후보</span>';
    if (state.compare.indexOf(it.id) >= 0) b += '<span class="badge cmp">⇄ 비교</span>';
    if (isOn(state.skips, it.id)) {
      var r = state.skipReasons[it.id];
      b += '<span class="badge skip">✕ 건너뜀' + (r && r.reason ? ' · ' + esc(r.reason) : '') + '</span>';
    }
    return b;
  }

  function cardHTML(it) {
    var like = isOn(state.likes, it.id), pick = isOn(state.picks, it.id), skip = isOn(state.skips, it.id);
    var cmp = state.compare.indexOf(it.id) >= 0;
    var note = state.notes[it.id];
    var sk = state.skipReasons[it.id];
    var cls = 'card' + (pick ? ' is-pick' : '') + (cmp ? ' in-compare' : '') + (skip ? ' is-skip' : '');
    var price = esc(it.price_text);
    var hasStructured = it.rating != null || it.reviews != null || !!it.bought || !!it.rank_text;
    var review = !hasStructured && it.review && it.review !== '미확인' && it.review !== '—' ? ' <small>· ' + esc(it.review) + '</small>' : '';
    var rateLine = '';
    if (hasStructured) {
      var rp = [];
      if (it.rating != null) rp.push('<span class="star">★ ' + rateStr(it.rating) + '</span>');
      if (it.reviews != null) rp.push('리뷰 ' + Number(it.reviews).toLocaleString('ko-KR'));
      if (it.bought) rp.push(esc(it.bought));
      if (rp.length) rateLine += '<p class="c-rate">' + rp.join(' <span class="sep">·</span> ') + '</p>';
      if (it.rank_text && it.rank_text.indexOf('미확인') < 0) rateLine += '<p class="c-rank">🏆 ' + esc(it.rank_text) + '</p>';
    }
    var sellerTag = it.seller && it.seller !== '아카이브' ? '<span class="tag seller">' + esc(it.seller) + '</span>' : '';
    return '<article class="' + cls + '" data-id="' + it.id + '">' +
      '<div class="thumb"><button class="thumb-btn" type="button" data-act="detail" data-id="' + it.id + '" aria-label="' + esc(it.name) + ' 상세 보기">' +
        '<img src="' + esc(it.img) + '" alt="' + esc(it.name) + '" loading="lazy" decoding="async">' +
      '</button><div class="badges">' + stateBadges(it) + '</div></div>' +
      '<div class="card-body">' +
        '<h3 class="c-title">' + esc(it.name) + '</h3>' +
        '<p class="c-maker">' + esc(it.maker) + ' · ' + esc(it.groupLabel) + '</p>' +
        '<div class="c-tags"><span class="tag era">' + esc(it.era) + '</span><span class="tag form">' + esc(it.form) + '</span>' +
          (it.archive ? '<span class="tag">아카이브</span>' : '') + sellerTag + '</div>' +
        '<p class="c-price">' + price + review + '</p>' + rateLine +
        '<div class="c-actions">' +
          '<button class="act' + (like ? ' on-like' : '') + '" type="button" data-act="like" data-id="' + it.id + '" title="좋아요" aria-pressed="' + like + '">♥ 좋아요</button>' +
          '<button class="act' + (pick ? ' on-pick' : '') + '" type="button" data-act="pick" data-id="' + it.id + '" title="개편 후보 (2027 달력 적용)" aria-pressed="' + pick + '">★ 후보</button>' +
          '<button class="act' + (skip ? ' on-skip' : '') + '" type="button" data-act="skip" data-id="' + it.id + '" title="건너뛰기 (사유 기록)" aria-pressed="' + skip + '">✕ 건너뛰기</button>' +
          '<button class="act' + (cmp ? ' on-cmp' : '') + '" type="button" data-act="compare" data-id="' + it.id + '" title="비교 담기 (최대 2개)" aria-pressed="' + cmp + '">⇄ 비교</button>' +
          '<button class="act' + (note && note.text ? ' on-like' : '') + '" type="button" data-act="memo" data-id="' + it.id + '" title="메모">✎ 메모</button>' +
        '</div>' +
        (note && note.text ? '<p class="c-note">' + esc(note.text) + '</p>' : '') +
        (skip && sk && (sk.reason || sk.note) ? '<p class="c-note skipnote">건너뜀 사유: ' + esc(sk.reason || '') + (sk.note ? ' — ' + esc(sk.note) : '') + '</p>' : '') +
      '</div></article>';
  }

  function currentList() {
    var list = DATA.filter(match);
    return sortList(list);
  }

  function render() {
    var list = currentList();
    $('#grid').innerHTML = list.map(cardHTML).join('');
    $('#empty').hidden = list.length > 0;
    var picks = 0, likes = 0, skips = 0;
    DATA.forEach(function (it) {
      if (isOn(state.picks, it.id)) picks++;
      if (isOn(state.likes, it.id)) likes++;
      if (isOn(state.skips, it.id)) skips++;
    });
    $('#resultCount').innerHTML = '<strong>' + list.length + '건</strong> 표시 · 전체 ' + DATA.length + '건 · ♥ ' + likes + ' · ★ 후보 ' + picks + ' · ✕ 건너뜀 ' + skips;
    updateCompareBar();
    // 필터 칩 pressed 상태
    $$('#filterRows .chip').forEach(function (c) {
      c.setAttribute('aria-pressed', String(f[c.dataset.filter] === c.dataset.val));
    });
    // 상세 모달이 열려 있으면 내용도 갱신
    if (detailId) fillDetail(detailId);
  }

  /* ── 비교함 ─────────────────────────────────────── */
  function updateCompareBar() {
    var ids = state.compare;
    $('#cmpCountTop').textContent = ids.length;
    var bar = $('#cmpbar');
    if (!ids.length) { bar.hidden = true; return; }
    bar.hidden = false;
    var names = ids.map(function (id) { return BY_ID[id] ? BY_ID[id].name : id; }).join('  vs  ');
    $('#cmpTxt').textContent = '비교함 ' + ids.length + '/2 · ' + names;
    $('#cmpGo').disabled = ids.length < 2;
  }
  function toggleCompare(id) {
    var i = state.compare.indexOf(id);
    if (i >= 0) state.compare.splice(i, 1);
    else {
      if (state.compare.length >= 2) {
        state.compare.shift();
        toast('비교는 2개까지 — 먼저 담은 항목을 빼고 담았습니다');
      }
      state.compare.push(id);
    }
    save(); render();
    if (detailId) fillDetail(detailId);
  }
  function clearCompare() { state.compare = []; save(); render(); }

  function openCompare() {
    if (state.compare.length < 2) { toast('비교할 항목을 2개 담아 주세요'); return; }
    var a = BY_ID[state.compare[0]], b = BY_ID[state.compare[1]];
    var rows = [
      ['', 'img'], ['제목·제작처', 'name'], ['국가·시대', function (x) { return esc(x.country) + ' · ' + esc(x.era) + (x.era_note ? ' (' + esc(x.era_note) + ')' : ''); }],
      ['형태·크기', function (x) { return esc(x.form) + ' · ' + esc(x.form_detail) + '<br><span style="color:var(--muted)">' + esc(x.size) + '</span>'; }],
      ['가격', function (x) { return '<b>' + esc(x.price_text) + '</b>'; }],
      ['리뷰', function (x) { return esc(x.review); }],
      ['판매처', function (x) { return esc(x.seller || '미확인') + (x.seller_detail ? '<br><span style="color:var(--muted)">' + esc(x.seller_detail) + '</span>' : ''); }],
      ['평점·리뷰 수', function (x) { return x.rating != null ? '★ ' + rateStr(x.rating) + ' · ' + Number(x.reviews || 0).toLocaleString('ko-KR') + '개' : (x.reviews != null ? Number(x.reviews).toLocaleString('ko-KR') + '개' : '미확인'); }],
      ['순위·구매', function (x) { return esc([x.rank_text, x.bought].filter(Boolean).join(' · ') || '미확인'); }],
      ['용지·질감', function (x) { return esc(x.paper); }],
      ['타이포', function (x) { return esc(x.typo); }],
      ['색감', function (x) { return esc(x.color); }],
      ['그리드', function (x) { return esc(x.grid); }],
      ['구성·포인트', function (x) { return esc(x.points); }],
      ['판매 개편 아이디어', function (x) { return esc(x.idea); }],
      ['원본', function (x) { return '<a href="' + esc(x.url) + '" target="_blank" rel="noopener">원본 페이지 ↗</a><br><span style="color:var(--muted)">이미지: ' + esc(x.img_source) + '</span>'; }]
    ];
    var html = '<div class="cmp-table">';
    rows.forEach(function (r) {
      var label = r[0], kind = r[1];
      if (kind === 'img') {
        html += '<div class="cmp-label">이미지</div>' +
          '<div class="cmp-img cmp-cell"><img src="' + esc(a.img) + '" alt="' + esc(a.name) + '"></div>' +
          '<div class="cmp-img cmp-cell"><img src="' + esc(b.img) + '" alt="' + esc(b.name) + '"></div>';
      } else if (kind === 'name') {
        html += '<div class="cmp-label">제목·제작처</div>' +
          '<div class="cmp-name cmp-cell">' + esc(a.name) + '<small>' + esc(a.maker) + '</small></div>' +
          '<div class="cmp-name cmp-cell">' + esc(b.name) + '<small>' + esc(b.maker) + '</small></div>';
      } else {
        html += '<div class="cmp-label">' + esc(label) + '</div>' +
          '<div class="cmp-cell">' + kind(a) + '</div><div class="cmp-cell">' + kind(b) + '</div>';
      }
    });
    html += '</div>';
    $('#cmpBody').innerHTML = html;
    $('#cmpSub').textContent = a.name + '  vs  ' + b.name;
    openOverlay('#compareModal');
  }

  /* ── 상세 모달 ─────────────────────────────────────── */
  var detailId = null;
  function fillDetail(id) {
    var it = BY_ID[id]; if (!it) return;
    var like = isOn(state.likes, id), pick = isOn(state.picks, id), skip = isOn(state.skips, id);
    var cmp = state.compare.indexOf(id) >= 0;
    var note = state.notes[id];
    var html = '<div class="detail-img"><img src="' + esc(it.img) + '" alt="' + esc(it.name) + '"></div>' +
      '<div class="detail-body">' +
        '<div class="d-kicker">' + esc(it.groupLabel) + ' · ' + esc(it.country) + ' · ' + esc(it.era) + ' · ' + esc(it.form) + '</div>' +
        '<h2 id="detailTitle">' + esc(it.name) + '</h2>' +
        '<p class="d-maker">' + esc(it.maker) + '</p>' +
        '<dl class="d-meta">' +
          '<div><dt>가격</dt><dd>' + esc(it.price_text) + '</dd></div>' +
          '<div><dt>리뷰</dt><dd>' + esc(it.review) + '</dd></div>' +
          (it.rating != null || it.reviews != null || it.bought || it.rank_text ?
            '<div><dt>평점·리뷰 수</dt><dd>' + (it.rating != null ? '★ ' + rateStr(it.rating) : '미확인') + ' · ' + (it.reviews != null ? Number(it.reviews).toLocaleString('ko-KR') + '개' : '미확인') + '</dd></div>' +
            '<div><dt>구매·순위</dt><dd>' + esc([it.bought, it.rank_text].filter(Boolean).join(' · ') || '미확인') + '</dd></div>' : '') +
          (it.seller ? '<div class="wide"><dt>판매처</dt><dd>' + esc(it.seller) + (it.seller_detail ? ' — ' + esc(it.seller_detail) : '') + '</dd></div>' : '') +
          '<div><dt>크기</dt><dd>' + esc(it.size) + '</dd></div>' +
          '<div><dt>용지·질감</dt><dd>' + esc(it.paper) + '</dd></div>' +
          '<div class="wide"><dt>형태</dt><dd>' + esc(it.form) + ' — ' + esc(it.form_detail) + '</dd></div>' +
        '</dl>' +
        '<div class="d-block"><h4>타이포 · 색감 · 그리드</h4><div class="d-feat">' +
          '<div><b>타이포</b><span>' + esc(it.typo) + '</span></div>' +
          '<div><b>색감</b><span>' + esc(it.color) + '</span></div>' +
          '<div><b>그리드</b><span>' + esc(it.grid) + '</span></div>' +
        '</div></div>' +
        '<div class="d-block"><h4>구성·디자인 포인트</h4><p>' + esc(it.points) + '</p>' +
          (it.archive ? '<p style="color:var(--muted);font-size:12.5px;margin-top:6px">' + esc(it.points === '' ? '' : '아카이브: ' + (it.commons_artist || '') + ' · 라이선스 ' + it.license + ' · Wikimedia Commons') + '</p>' : '') +
        '</div>' +
        '<div class="d-idea"><h4>판매 개편 아이디어 · 뉴랑마켓 2027</h4><p>' + esc(it.idea) + '</p></div>' +
        '<div class="d-links"><a href="' + esc(it.url) + '" target="_blank" rel="noopener">원본 상품/출처 페이지 열기 ↗</a><span>이미지 출처: ' + esc(it.img_source) + '</span></div>' +
        '<div class="d-actions">' +
          '<button class="act' + (like ? ' on-like' : '') + '" type="button" data-act="like" data-id="' + id + '">♥ 좋아요</button>' +
          '<button class="act' + (pick ? ' on-pick' : '') + '" type="button" data-act="pick" data-id="' + id + '">★ 개편 후보</button>' +
          '<button class="act' + (skip ? ' on-skip' : '') + '" type="button" data-act="skip" data-id="' + id + '">✕ 건너뛰기</button>' +
          '<button class="act' + (cmp ? ' on-cmp' : '') + '" type="button" data-act="compare" data-id="' + id + '">⇄ 비교 담기</button>' +
          '<button class="act" type="button" data-act="memo" data-id="' + id + '">✎ 메모</button>' +
        '</div>' +
        (note && note.text ? '<p class="c-note" style="margin-top:12px">메모: ' + esc(note.text) + '</p>' : '') +
      '</div>';
    $('#detailInner').innerHTML = html;
  }
  function openDetail(id) {
    if (!BY_ID[id]) return;
    if (detailId) closeOverlay('#detailModal', true);
    detailId = id;
    fillDetail(id);
    openOverlay('#detailModal');
  }

  /* ── 건너뛰기 · 메모 ─────────────────────────────── */
  var REASONS = ['취향 아님', '이미 있음(중복)', '가격대 벗어남', '제작 난이도 높음', '판매성 낮음', '자료 부족'];
  var skipTarget = null, skipReason = '';
  function openSkip(id) {
    var it = BY_ID[id]; if (!it) return;
    skipTarget = id;
    var cur = state.skipReasons[id];
    skipReason = cur && cur.reason ? cur.reason : '';
    $('#skipWho').textContent = it.name + ' — ' + it.maker;
    $('#reasonChips').innerHTML = REASONS.map(function (r) {
      return '<button class="reason" type="button" data-reason="' + esc(r) + '" aria-pressed="' + (skipReason === r) + '">' + esc(r) + '</button>';
    }).join('');
    $('#skipNote').value = cur && cur.note ? cur.note : '';
    $('#skipUnset').hidden = !isOn(state.skips, id);
    openOverlay('#skipModal');
  }
  function confirmSkip() {
    if (!skipTarget) return;
    var id = skipTarget, ts = Date.now();
    state.skips = setFlag(state.skips, id, true, ts);
    state.skipReasons[id] = { reason: skipReason, note: $('#skipNote').value.trim(), t: ts };
    push('skips'); push('skipReasons', state.skipReasons);
    save(); closeOverlay('#skipModal'); render();
    toast('건너뛰기로 표시했습니다' + (skipReason ? ' · ' + skipReason : ''));
  }
  function unsetSkip() {
    if (!skipTarget) return;
    var id = skipTarget, ts = Date.now();
    state.skips = setFlag(state.skips, id, false, ts);
    delete state.skipReasons[id];
    push('skips'); push('skipReasons', state.skipReasons);
    save(); closeOverlay('#skipModal'); render();
    toast('건너뛰기를 해제했습니다');
  }

  var noteTarget = null;
  function openNote(id) {
    var it = BY_ID[id]; if (!it) return;
    noteTarget = id;
    var cur = state.notes[id];
    $('#noteWho').textContent = it.name + ' — ' + it.maker;
    $('#noteText').value = cur && cur.text ? cur.text : '';
    openOverlay('#noteModal');
    setTimeout(function () { try { $('#noteText').focus(); } catch (e) {} }, 30);
  }
  function saveNote() {
    if (!noteTarget) return;
    var id = noteTarget, text = $('#noteText').value.trim();
    if (text) state.notes[id] = { text: text, t: Date.now() };
    else delete state.notes[id];
    push('notes', state.notes);
    save(); closeOverlay('#noteModal'); render();
    if (detailId === id) fillDetail(id);
    toast(text ? '메모를 저장했습니다' : '메모를 삭제했습니다');
  }
  function deleteNote() { $('#noteText').value = ''; saveNote(); }

  /* ── 모달 열기/닫기 (ESC · 백드롭 · 스와이프) ────── */
  var overlayStack = [];
  var lastFocus = null;
  function openOverlay(sel) {
    var el = $(sel); if (!el) return;
    if (!overlayStack.length) lastFocus = document.activeElement;
    if (overlayStack.indexOf(sel) < 0) overlayStack.push(sel);
    el.hidden = false;
    document.body.style.overflow = 'hidden';
    var c = el.querySelector('.modal-close'); if (c) { try { c.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeOverlay(sel, silent) {
    var el = $(sel); if (!el) return;
    el.hidden = true;
    overlayStack = overlayStack.filter(function (s) { return s !== sel; });
    if (sel === '#detailModal') detailId = null;
    if (!overlayStack.length) {
      document.body.style.overflow = '';
      if (!silent && lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    }
  }
  function closeTop() {
    if (!overlayStack.length) return false;
    closeOverlay(overlayStack[overlayStack.length - 1]);
    return true;
  }

  /* ── 이벤트 ─────────────────────────────────────── */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlayStack.length) { e.preventDefault(); closeTop(); }
  });

  document.addEventListener('click', function (e) {
    // 백드롭 클릭 닫기
    var ov = e.target.closest ? e.target.closest('.overlay') : null;
    if (ov && e.target === ov) { closeOverlay('#' + ov.id); return; }
    // 모달 닫기 버튼
    var cl = e.target.closest ? e.target.closest('[data-close]') : null;
    if (cl) { var o2 = cl.closest('.overlay'); if (o2) closeOverlay('#' + o2.id); return; }

    // 필터 칩
    var chip = e.target.closest('.chip[data-filter]');
    if (chip) { f[chip.dataset.filter] = chip.dataset.val; render(); return; }

    // 건너뛰기 사유 칩
    var rc = e.target.closest('.reason[data-reason]');
    if (rc) {
      skipReason = (skipReason === rc.dataset.reason) ? '' : rc.dataset.reason;
      $$('#reasonChips .reason').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.reason === skipReason)); });
      return;
    }

    // 카드/모달 액션
    var b = e.target.closest('[data-act]');
    if (b) {
      var id = b.dataset.id, act = b.dataset.act;
      if (!id || !BY_ID[id]) return;
      if (act === 'detail') { openDetail(id); return; }
      if (act === 'like') { toggleFlag('likes', id); return; }
      if (act === 'pick') { toggleFlag('picks', id); return; }
      if (act === 'skip') { openSkip(id); return; }
      if (act === 'compare') { toggleCompare(id); return; }
      if (act === 'memo') { openNote(id); return; }
      return;
    }

    // 기타 버튼
    var t = e.target.closest('button'); if (!t) return;
    if (t.id === 'btnTheme') { toggleTheme(); }
    else if (t.id === 'btnCompareTop') { if (state.compare.length >= 2) openCompare(); else { toast(state.compare.length ? '한 개 더 담으면 나란히 비교할 수 있습니다' : '비교함이 비어 있습니다 — 카드의 ⇄ 비교를 눌러 담으세요'); } }
    else if (t.id === 'cmpGo') { openCompare(); }
    else if (t.id === 'cmpClear') { clearCompare(); }
    else if (t.id === 'btnReset') { resetFilters(); }
    else if (t.id === 'tgPick') { f.pickOnly = !f.pickOnly; syncToggles(); render(); }
    else if (t.id === 'tgLike') { f.likeOnly = !f.likeOnly; syncToggles(); render(); }
    else if (t.id === 'tgHideSkip') { f.hideSkip = !f.hideSkip; syncToggles(); render(); }
    else if (t.id === 'skipConfirm') { confirmSkip(); }
    else if (t.id === 'skipUnset') { unsetSkip(); }
    else if (t.id === 'noteSave') { saveNote(); }
    else if (t.id === 'noteDelete') { deleteNote(); }
  });

  function toggleFlag(kind, id) {
    var on = !isOn(state[kind], id);
    state[kind] = setFlag(state[kind], id, on, Date.now());
    push(kind); save(); render();
  }

  function resetFilters() {
    f.country = '전체'; f.era = '전체'; f.form = '전체'; f.price = '전체'; f.seller = '전체'; f.best = '전체'; f.q = ''; f.sort = 'rank';
    f.pickOnly = false; f.likeOnly = false; f.hideSkip = false;
    $('#q').value = ''; $('#sort').value = 'rank';
    syncToggles(); render();
  }
  function syncToggles() {
    $('#tgPick').setAttribute('aria-pressed', String(f.pickOnly));
    $('#tgLike').setAttribute('aria-pressed', String(f.likeOnly));
    $('#tgHideSkip').setAttribute('aria-pressed', String(f.hideSkip));
  }

  var qTimer = 0;
  $('#q').addEventListener('input', function (e) {
    clearTimeout(qTimer);
    var v = e.target.value;
    qTimer = setTimeout(function () { f.q = v.trim(); render(); }, 120);
  });
  $('#sort').addEventListener('change', function (e) { f.sort = e.target.value; render(); });

  /* 테마 */
  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.ui.dark ? 'dark' : 'light');
    $('#btnTheme').textContent = state.ui.dark ? '☀ 라이트' : '◐ 다크';
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', state.ui.dark ? '#15120e' : '#f3ede2');
  }
  function toggleTheme() { state.ui.dark = !state.ui.dark; save(); applyTheme(); }

  /* 모바일: 상세 시트를 아래로 스와이프해 닫기 */
  (function swipeClose() {
    var startY = null, card = null;
    document.addEventListener('touchstart', function (e) {
      var o = e.target.closest ? e.target.closest('.overlay') : null;
      if (!o || e.touches.length !== 1) return;
      startY = e.touches[0].clientY; card = o.querySelector('.modal');
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (startY == null || !card) return;
      var dy = (e.changedTouches[0] ? e.changedTouches[0].clientY : startY) - startY;
      var o = card.closest('.overlay');
      if (dy > 90 && o) closeOverlay('#' + o.id);
      startY = null; card = null;
    }, { passive: true });
  })();

  /* ── 시작 ─────────────────────────────────────────── */
  function init() {
    applyTheme();
    // 헤더 통계
    var by = { '국내': 0, '일본': 0, '해외': 0, '아카이브': 0 };
    DATA.forEach(function (it) { by[it.groupLabel] = (by[it.groupLabel] || 0) + 1; });
    var imgs = DATA.filter(function (it) { return !!it.img; }).length;
    var bs = DATA.filter(function (it) { return it.bestseller; }).length;
    $('#headStats').textContent = '국내 ' + by['국내'] + ' · 일본 ' + by['일본'] + ' · 해외 ' + by['해외'] + ' · 아카이브 ' + by['아카이브'] +
      ' = ' + DATA.length + '건 · 🏆 베스트셀러 ' + bs + '건 · 실제 이미지 ' + imgs + '건 확보 · 2026-12-29 확인 기준';
    renderFilters();
    syncToggles();
    render();
  }

  // 테스트/디버그용 노출
  function resetMarks() {
    var ts = Date.now();
    ['likes', 'picks', 'skips'].forEach(function (k) {
      var o = {};
      Object.keys(state[k] || {}).forEach(function (id) { o[id] = { v: 0, t: ts }; });
      state[k] = o; push(k);
    });
    state.skipReasons = {}; push('skipReasons');
    state.notes = {}; push('notes');
    state.compare = [];
    save(); render();
  }
  window.VCB = {
    state: function () { return state; },
    filter: function () { return f; },
    list: currentList,
    render: render,
    openDetail: openDetail,
    openCompare: openCompare,
    openSkip: openSkip,
    openNote: openNote,
    toggleCompare: toggleCompare,
    toggleFlag: toggleFlag,
    resetMarks: resetMarks,
    openOverlays: function () { return overlayStack.slice(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
