/* 빈티지 캘린더 무드보드 — app.js (vanilla JS, 2026-12-29 전면 개편)
   3분류(✓ 확인 완료 · ♥ 좋아요 · ✕ 건너뛰기) + 탭 연동 · 사유 칩(누적 선택순) + Undo
   · 상세: 이미지 + 핵심 메타 + 쇼핑몰 바로가기 + 3분류 + 추가 이미지 + 아이디어(일반 텍스트)
   기존 localStorage('vcb_state_v1')·DSync('vintage_calendar_board') likes/skips/skipReasons 호환 */
(function () {
  'use strict';

  var DATA = (window.VCB_DATA && window.VCB_DATA.items) || [];
  var BY_ID = {};
  DATA.forEach(function (it) { BY_ID[it.id] = it; });

  /* ── 유틸 ─────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clone(o) { return o == null ? null : JSON.parse(JSON.stringify(o)); }
  function rateStr(v) { if (v == null) return ''; var s = String(v); return s.indexOf('.') < 0 ? s + '.0' : s; }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ── 사유 칩 정의 ─────────────────────────────────── */
  var REASONS = [
    { code: 'notaste', label: '취향 아님' },
    { code: 'artwork', label: '그림·사진이 주인공' },
    { code: 'object', label: '기구물·입체 제품' },
    { code: 'plain', label: '타이포·레이아웃 평범' },
    { code: 'era', label: '시대·분위기 안 맞음' },
    { code: 'color', label: '색감 안 맞음' },
    { code: 'dup', label: '이미 있음(중복)' },
    { code: 'price', label: '가격대 벗어남' },
    { code: 'hard', label: '제작 난이도 높음' },
    { code: 'low', label: '판매성 낮음' },
    { code: 'nodeal', label: '판매 불가(품절·단종)' },
    { code: 'nodata', label: '자료 부족' }
  ];
  var REASON_BY = {};
  REASONS.forEach(function (r) { REASON_BY[r.code] = r; });
  function reasonLabel(code) { return REASON_BY[code] ? REASON_BY[code].label : code; }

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
  function mergeFlagsFallback(a, b) {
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
  function mergeMaps(a, b) { return D && D.mergeFlags ? D.mergeFlags(a, b) : mergeFlagsFallback(a, b); }

  function defaults() {
    return { likes: {}, skips: {}, skipReasons: {}, done: {}, notes: {}, picks: {}, compare: [], ui: { dark: false } };
  }
  function load() {
    var d = defaults();
    try {
      var s = JSON.parse(localStorage.getItem(LS_KEY) || '{}') || {};
      d.likes = s.likes || {}; d.skips = s.skips || {}; d.skipReasons = s.skipReasons || {};
      d.done = s.done || {}; d.notes = s.notes || {}; d.picks = s.picks || {};
      d.compare = Array.isArray(s.compare) ? s.compare : [];
      d.ui = { dark: !!(s.ui && s.ui.dark) };
    } catch (e) { /* 저장소를 못 쓰면 기본값으로 */ }
    return d;
  }
  var state = load();
  // skipReasons 정규화 (옛 단일 reason 문자열 → chips 코드로 호환)
  (function normalizeReasons() {
    Object.keys(state.skipReasons || {}).forEach(function (id) {
      var e = state.skipReasons[id]; if (!e || typeof e !== 'object') return;
      var chips = [];
      if (Array.isArray(e.chips)) {
        e.chips.forEach(function (c) { if (REASON_BY[c] && chips.indexOf(c) < 0) chips.push(c); });
      } else if (typeof e.reason === 'string' && e.reason) {
        e.reason.split(/\s*[·,]\s*/).forEach(function (lab) {
          var r = REASONS.filter(function (x) { return x.label === lab.trim(); })[0];
          if (r && chips.indexOf(r.code) < 0) chips.push(r.code);
        });
      }
      e.chips = chips;
      if (typeof e.note !== 'string') e.note = e.note || '';
      e.t = Number(e.t) || 0;
    });
  })();

  function save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        likes: state.likes, skips: state.skips, skipReasons: state.skipReasons, done: state.done,
        notes: state.notes, picks: state.picks, compare: state.compare, ui: state.ui
      }));
    } catch (e) {}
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
  function push(key) { if (dsync) { try { dsync.put(key, state[key]); } catch (e) {} } }
  function pushMany(keys) { keys.forEach(push); }

  if (dsync) {
    dsync.on(function (key, val) {
      if (!val) return;
      if (key === 'likes' || key === 'skips' || key === 'done' || key === 'picks') {
        var m = mergeMaps(state[key], val);
        if (JSON.stringify(m) !== JSON.stringify(state[key])) { state[key] = m; save(); render(); }
      } else if (key === 'skipReasons' || key === 'notes') {
        var n = mergeNotes(state[key], val);
        if (JSON.stringify(n) !== JSON.stringify(state[key])) { state[key] = n; save(); render(); }
      }
    });
  }
  function updateSync() {
    var pill = $('#syncPill'), txt = $('#syncText');
    if (!pill) return;
    pill.classList.remove('on', 'off', 'wait');
    if (!dsync) { pill.classList.add('off'); txt.textContent = '로컬 저장'; return; }
    var st = dsync.status();
    if (st === 'on') { pill.classList.add('on'); txt.textContent = '동기화됨'; }
    else if (st === 'wait') { pill.classList.add('wait'); txt.textContent = '연결 중'; }
    else { pill.classList.add('off'); txt.textContent = '로컬 저장'; }
  }

  /* ── 분류 (단일 상태 3분류) ───────────────────────── */
  function clsOf(id) {
    if (isOn(state.skips, id)) return 'skip';
    if (isOn(state.likes, id)) return 'like';
    if (isOn(state.done, id)) return 'done';
    return '';
  }
  var STATE_LABEL = { done: '확인 완료', like: '좋아요', skip: '건너뛰기' };
  var FLAG_KEY = { done: 'done', like: 'likes', skip: 'skips' };

  function snapshot(id) {
    return {
      done: state.done[id] ? clone(state.done[id]) : null,
      likes: state.likes[id] ? clone(state.likes[id]) : null,
      skips: state.skips[id] ? clone(state.skips[id]) : null,
      reason: state.skipReasons[id] ? clone(state.skipReasons[id]) : null
    };
  }
  function restore(id, snap) {
    if (!snap) return;
    var now = Date.now();
    state.done = setFlag(state.done, id, !!(snap.done && snap.done.v), now);
    state.likes = setFlag(state.likes, id, !!(snap.likes && snap.likes.v), now);
    state.skips = setFlag(state.skips, id, !!(snap.skips && snap.skips.v), now);
    if (snap.reason) state.skipReasons[id] = Object.assign({}, snap.reason, { t: now });
    else delete state.skipReasons[id];
    pushMany(['done', 'likes', 'skips', 'skipReasons']);
    save(); render();
    toast('되돌렸습니다');
  }

  /* ── toast (행동 버튼 포함) ───────────────────────── */
  var toastTimer = 0, toastFn = null;
  function hideToast() { var t = $('#toast'); if (t) t.hidden = true; toastFn = null; }
  function toast(msg, action) {
    var t = $('#toast'); if (!t) return;
    t.innerHTML = '<span class="toast-msg">' + esc(msg) + '</span>' +
      (action && action.label ? '<button type="button" id="toastAct" class="toast-act">' + esc(action.label) + '</button>' : '');
    t.hidden = false;
    clearTimeout(toastTimer);
    toastFn = (action && action.fn) || null;
    toastTimer = setTimeout(hideToast, action && action.label ? 6500 : 2600);
  }
  function undoToast(msg, id, prev) {
    toast(msg, { label: '실행 취소', fn: function () { restore(id, prev); } });
  }
  var toastEl = $('#toast');
  if (toastEl) toastEl.addEventListener('click', function (e) {
    if (!e.target.closest('#toastAct')) return;
    var fn = toastFn; hideToast(); if (fn) fn();
  });

  /* ── 탭(분류) + 필터 ──────────────────────────────── */
  var view = { tab: 'todo' };
  var TABS = [
    { k: 'todo', label: '미확인' },
    { k: 'done', label: '✓ 확인 완료' },
    { k: 'like', label: '♥ 좋아요' },
    { k: 'skip', label: '✕ 건너뛰기' },
    { k: 'all', label: '전체' }
  ];
  function tabCounts() {
    var c = { todo: 0, done: 0, like: 0, skip: 0, all: DATA.length };
    DATA.forEach(function (it) { var v = clsOf(it.id); if (v) c[v]++; else c.todo++; });
    return c;
  }
  function renderTabs() {
    var el = $('#tabs'); if (!el) return;
    var c = tabCounts();
    el.innerHTML = TABS.map(function (t) {
      return '<button type="button" role="tab" class="tab ' + t.k + '" data-tab="' + t.k + '" aria-selected="' + (view.tab === t.k) + '">' +
        esc(t.label) + ' <small class="tcnt">' + c[t.k] + '</small></button>';
    }).join('');
  }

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
  var f = { country: '전체', era: '전체', form: '전체', price: '전체', seller: '전체', best: '전체', q: '', sort: 'rank' };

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
    var c = clsOf(it.id);
    if (view.tab === 'todo' && c !== '') return false;
    if (view.tab === 'done' && c !== 'done') return false;
    if (view.tab === 'like' && c !== 'like') return false;
    if (view.tab === 'skip' && c !== 'skip') return false;
    if (view.tab === 'all' && c === 'skip') return false;
    if (f.country !== '전체' && it.groupLabel !== f.country) return false;
    if (f.era !== '전체' && it.era !== f.era) return false;
    if (f.form !== '전체' && it.forms.indexOf(f.form) < 0) return false;
    if (f.price !== '전체' && it.band !== f.price) return false;
    if (f.seller !== '전체' && it.seller !== f.seller) return false;
    if (f.best === 'best' && !it.bestseller) return false;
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

  /* ── 상단 필터 접기·펼치기 (모바일 ≤768px 기본 접힘) ───── */
  var PANEL_LS = 'vcb_filter_collapsed_v1';
  var mqMobile = window.matchMedia ? window.matchMedia('(max-width: 768px)') : null;
  var filterOpen = false;

  function isMobileView() { return mqMobile ? mqMobile.matches : (window.innerWidth <= 768); }
  function readCollapsedPref() {
    try { var v = localStorage.getItem(PANEL_LS); return v === null ? null : v === '1'; } catch (e) { return null; }
  }
  function writeCollapsedPref(c) { try { localStorage.setItem(PANEL_LS, c ? '1' : '0'); } catch (e) {} }

  function activeFilterCount() {
    var n = 0;
    ['country', 'era', 'form', 'price', 'seller', 'best'].forEach(function (k) { if (f[k] !== '전체') n++; });
    if (f.q) n++;
    if (f.sort !== 'rank') n++;
    return n;
  }
  function updateFilterToggle() {
    var n = activeFilterCount();
    var badge = $('#ftBadge'); if (badge) { badge.textContent = String(n); badge.hidden = n === 0; }
    var btn = $('#btnFilter');
    if (btn) {
      btn.setAttribute('aria-expanded', String(filterOpen));
      btn.setAttribute('aria-label', (filterOpen ? '필터 접기' : '필터 펼치기') + (n ? ' — 활성 필터 ' + n + '개' : ''));
      btn.title = filterOpen ? '필터 접기' : ('필터 펼치기' + (n ? ' (활성 ' + n + '개)' : ''));
    }
  }
  function applyFilterPanel(open, persist) {
    filterOpen = !!open;
    var ctl = $('#controls'); if (ctl) ctl.hidden = !filterOpen;
    updateFilterToggle();
    if (persist) writeCollapsedPref(!filterOpen);
  }
  function toggleFilterPanel() {
    var ctl = $('#controls'), nav = $('.tabs-wrap');
    if (!ctl) return;
    var navH = nav ? nav.offsetHeight : 0;
    if (filterOpen) {
      // 접을 때: 지금 보던 맨 위 카드가 그 자리에 남도록 스크롤 보정 (스크롤 앵커링이 없는 브라우저 포함)
      var anchorEl = null, anchorTop = 0, cards = $$('#grid .card');
      for (var i = 0; i < cards.length; i++) {
        var cr = cards[i].getBoundingClientRect();
        if (cr.bottom > navH + 8) { anchorEl = cards[i]; anchorTop = cr.top; break; }
      }
      applyFilterPanel(false, true);
      if (anchorEl) {
        var diff = anchorEl.getBoundingClientRect().top - anchorTop;
        if (Math.abs(diff) > 4) window.scrollBy(0, diff);
      }
    } else {
      applyFilterPanel(true, true);
      var r = ctl.getBoundingClientRect();
      if (r.top < navH) {
        var y = Math.max(0, (window.pageYOffset || 0) + r.top - navH);
        try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      }
    }
  }
  /* 모바일: 상단의 취향 축·조회 요약을 필터 패널 안으로 옮겨 첫 화면을 카드에 내준다 */
  function placeTopExtras() {
    var box = $('#tasteBox'), stats = $('#headStats');
    var ci = $('#controls .controls-inner'), brand = $('header.top .brand'), head = $('header.top');
    if (!ci) return;
    if (isMobileView()) {
      if (stats && stats.parentNode !== ci) { ci.insertBefore(stats, ci.firstChild); stats.classList.add('in-panel'); }
      if (box && box.parentNode !== ci) { ci.appendChild(box); box.classList.add('in-panel'); }
    } else {
      if (stats && stats.parentNode !== brand) { brand.appendChild(stats); stats.classList.remove('in-panel'); }
      if (box && box.parentNode !== head) { head.appendChild(box); box.classList.remove('in-panel'); }
    }
  }
  function onViewportChange() {
    placeTopExtras();
    if (readCollapsedPref() === null) applyFilterPanel(!isMobileView(), false);
  }
  if (mqMobile) {
    if (mqMobile.addEventListener) mqMobile.addEventListener('change', onViewportChange);
    else if (mqMobile.addListener) mqMobile.addListener(onViewportChange);
  }

  /* ── 필터 칩 렌더 ─────────────────────────────────── */
  function renderFilters() {
    var wrap = $('#filterRows'); if (!wrap) return;
    wrap.innerHTML = FILTERS.map(function (g) {
      var chips = g.opts.map(function (o) {
        var label = o.t || o.v;
        // 0건인 필터 값은 숨김(전체 제외)
        if (o.v !== '전체' && baseCount(g.key, o.v) === 0) return '';
        var count = o.v === '전체' ? DATA.length : baseCount(g.key, o.v);
        var pressed = f[g.key] === o.v;
        return '<button class="chip" type="button" data-filter="' + g.key + '" data-val="' + esc(o.v) + '" aria-pressed="' + pressed + '">' +
          esc(label) + ' <small>' + count + '</small></button>';
      }).join('');
      return '<div class="fg"><span class="fg-label">' + g.label + '</span><div class="chips">' + chips + '</div></div>';
    }).join('');
  }

  /* ── 카드 ─────────────────────────────────────────── */
  function skipReasonText(id) {
    var r = state.skipReasons[id];
    if (!r) return '';
    var labs = (r.chips || []).map(reasonLabel);
    if (!labs.length && r.reason) labs = [r.reason];
    return labs.join(' · ') + (r.note ? (labs.length ? ' — ' : '') + r.note : '');
  }
  function stateBadges(it) {
    var b = '';
    var c = clsOf(it.id);
    if (it.bestseller) b += '<span class="badge best">🏆 베스트셀러</span>';
    if (c === 'done') b += '<span class="badge done">✓ 확인 완료</span>';
    if (c === 'like') b += '<span class="badge like">♥ 좋아요</span>';
    if (c === 'skip') {
      var rt = skipReasonText(it.id);
      b += '<span class="badge skip">✕ 건너뜀' + (rt ? ' · ' + esc(rt) : '') + '</span>';
    }
    return b;
  }

  function cardHTML(it) {
    var c = clsOf(it.id);
    var note = c === 'skip' ? skipReasonText(it.id) : '';
    var cls = 'card' + (c ? ' is-' + c : '');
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
    var extraTag = (it.extras && it.extras.length) ? '<span class="tag extra">추가 이미지 ' + it.extras.length + '</span>' : '';
    return '<article class="' + cls + '" data-id="' + it.id + '">' +
      '<div class="thumb"><button class="thumb-btn" type="button" data-act="detail" data-id="' + it.id + '" aria-label="' + esc(it.name) + ' 상세 보기">' +
        '<img src="' + esc(it.img) + '" alt="' + esc(it.name) + '" loading="lazy" decoding="async">' +
      '</button><div class="badges">' + stateBadges(it) + '</div></div>' +
      '<div class="card-body">' +
        '<h3 class="c-title"><button type="button" class="title-btn" data-act="detail" data-id="' + it.id + '">' + esc(it.name) + '</button></h3>' +
        '<p class="c-maker">' + esc(it.maker) + ' · ' + esc(it.groupLabel) + '</p>' +
        '<div class="c-tags"><span class="tag era">' + esc(it.era) + '</span><span class="tag form">' + esc(it.form) + '</span>' +
          (it.archive ? '<span class="tag">아카이브</span>' : '') + sellerTag + extraTag + '</div>' +
        '<p class="c-price">' + price + review + '</p>' + rateLine +
        '<div class="c-actions">' +
          '<button class="act done' + (c === 'done' ? ' on' : '') + '" type="button" data-act="done" data-id="' + it.id + '" title="확인 완료" aria-pressed="' + (c === 'done') + '">✓ 확인 완료</button>' +
          '<button class="act like' + (c === 'like' ? ' on' : '') + '" type="button" data-act="like" data-id="' + it.id + '" title="좋아요" aria-pressed="' + (c === 'like') + '">♥ 좋아요</button>' +
          '<button class="act skip' + (c === 'skip' ? ' on' : '') + '" type="button" data-act="skip" data-id="' + it.id + '" title="건너뛰기 (사유 기록)" aria-pressed="' + (c === 'skip') + '">✕ 건너뛰기</button>' +
        '</div>' +
        (note ? '<p class="c-note skipnote">건너뜀 사유: ' + esc(note) + '</p>' : '') +
      '</div></article>';
  }

  function currentList() {
    return sortList(DATA.filter(match));
  }

  function render() {
    var list = currentList();
    var grid = $('#grid'); if (grid) grid.innerHTML = list.map(cardHTML).join('');
    var empty = $('#empty'); if (empty) empty.hidden = list.length > 0;
    var c = tabCounts();
    var rc = $('#resultCount');
    if (rc) rc.innerHTML = '<strong>' + list.length + '건</strong> 표시<span class="rc-extra"> · 전체 ' + DATA.length + '건 · 미확인 ' + c.todo +
      ' · ✓ 확인 완료 ' + c.done + ' · ♥ 좋아요 ' + c.like + ' · ✕ 건너뜀 ' + c.skip + '</span>';
    renderTabs();
    $$('#filterRows .chip').forEach(function (ch) {
      ch.setAttribute('aria-pressed', String(f[ch.dataset.filter] === ch.dataset.val));
    });
    updateFilterToggle();
    if (detailId) fillDetail(detailId);
  }

  /* ── 상세 모달 ─────────────────────────────────────── */
  var detailId = null;
  function extraGalleryHTML(it) {
    var ex = it.extras || [];
    if (!ex.length) return '';
    return '<div class="d-extra">' +
      '<h4>추가 이미지 <small>' + ex.length + '장</small></h4>' +
      '<div class="extra-grid n' + ex.length + '">' +
      ex.map(function (src, i) {
        return '<figure class="extra-item"><img src="' + esc(src) + '" alt="' + esc(it.name) + ' 추가 이미지 ' + (i + 1) + '" loading="lazy" decoding="async">' +
          '<figcaption>추가 이미지 ' + (i + 1) + ' / ' + ex.length + '</figcaption></figure>';
      }).join('') +
      '</div></div>';
  }
  function fillDetail(id) {
    var it = BY_ID[id]; if (!it) return;
    var c = clsOf(id);
    var html = '<div class="detail-img"><img src="' + esc(it.img) + '" alt="' + esc(it.name) + '"></div>' +
      '<div class="detail-body">' +
        '<div class="d-kicker">' + esc(it.groupLabel) + ' · ' + esc(it.country) + ' · ' + esc(it.era) + ' · ' + esc(it.form) + '</div>' +
        '<h2 id="detailTitle">' + esc(it.name) + '</h2>' +
        '<p class="d-maker">' + esc(it.maker) + '</p>' +
        '<dl class="d-meta">' +
          '<div><dt>가격</dt><dd>' + esc(it.price_text) + '</dd></div>' +
          (it.rating != null || it.reviews != null || it.bought || it.rank_text ?
            '<div><dt>평점·리뷰</dt><dd>' + (it.rating != null ? '★ ' + rateStr(it.rating) : '미확인') + ' · ' + (it.reviews != null ? Number(it.reviews).toLocaleString('ko-KR') + '개' : '미확인') + '</dd></div>' +
            '<div><dt>구매·순위</dt><dd>' + esc([it.bought, it.rank_text].filter(Boolean).join(' · ') || '미확인') + '</dd></div>' :
            (it.review && it.review !== '미확인' ? '<div><dt>리뷰</dt><dd>' + esc(it.review) + '</dd></div>' : '')) +
          (it.seller ? '<div class="wide"><dt>판매처</dt><dd>' + esc(it.seller) + (it.seller_detail ? ' — ' + esc(it.seller_detail) : '') + '</dd></div>' : '') +
          '<div><dt>크기</dt><dd>' + esc(it.size) + '</dd></div>' +
          '<div><dt>용지·질감</dt><dd>' + esc(it.paper) + '</dd></div>' +
          '<div class="wide"><dt>형태</dt><dd>' + esc(it.form) + ' — ' + esc(it.form_detail) + '</dd></div>' +
        '</dl>' +
        '<div class="d-actions">' +
          '<button class="d-btn done' + (c === 'done' ? ' on' : '') + '" type="button" data-act="done" data-id="' + id + '" aria-pressed="' + (c === 'done') + '">✓ 확인 완료' + (c === 'done' ? ' ✓' : '') + '</button>' +
          '<button class="d-btn like' + (c === 'like' ? ' on' : '') + '" type="button" data-act="like" data-id="' + id + '" aria-pressed="' + (c === 'like') + '">♥ 좋아요' + (c === 'like' ? ' ✓' : '') + '</button>' +
          '<button class="d-btn skip' + (c === 'skip' ? ' on' : '') + '" type="button" data-act="skip" data-id="' + id + '" aria-pressed="' + (c === 'skip') + '">✕ 건너뛰기' + (c === 'skip' ? ' ✓' : '') + '</button>' +
          (it.shop ? '<a class="shop-btn" href="' + esc(it.shop.url) + '" target="_blank" rel="noopener noreferrer" title="' + esc(it.shop.name + ' — ' + (it.shop.note || '')) + '">쇼핑몰 바로가기 ↗</a>' : '') +
        '</div>' +
        (it.shop ? '<p class="shop-line"><b>' + esc(it.shop.name) + '</b> · ' + esc(it.shop.note || '') + '</p>'
                 : (it.shop_note ? '<p class="shop-line muted">쇼핑몰 링크 미표시 — ' + esc(it.shop_note) + '</p>' : '')) +
        extraGalleryHTML(it) +
        '<div class="d-idea"><h4>판매·개편 아이디어 · 뉴랑마켓 2027</h4><p>' + esc(it.idea) + '</p></div>' +
        '<div class="d-links"><a href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">원본 상품/출처 페이지 열기 ↗</a><span>이미지 출처: ' + esc(it.img_source) + '</span></div>' +
        (it.archive ? '<p class="d-credit">아카이브: ' + esc(it.commons_artist || '작가 미상') + ' · 라이선스 ' + esc(it.license || '') + ' · Wikimedia Commons</p>' : '') +
      '</div>';
    $('#detailInner').innerHTML = html;
  }
  function openDetail(id) {
    if (!BY_ID[id]) return;
    detailId = id;
    fillDetail(id);
    openOverlay('#detailModal');
    var card = $('#detailCard'); if (card) card.scrollTop = 0;
  }

  /* ── 건너뛰기 사유 모달 ───────────────────────────── */
  var skipTarget = null, skipSel = {};
  function reasonCounts() {
    var rc = {};
    Object.keys(state.skipReasons || {}).forEach(function (id) {
      var e = state.skipReasons[id]; if (!e || !Array.isArray(e.chips)) return;
      e.chips.forEach(function (c) { if (REASON_BY[c]) rc[c] = (rc[c] || 0) + 1; });
    });
    return rc;
  }
  function sortedReasons() {
    var rc = reasonCounts();
    return REASONS.map(function (r, i) { return { r: r, i: i, n: rc[r.code] || 0 }; })
      .sort(function (a, b) { return (b.n - a.n) || (a.i - b.i); })
      .map(function (x) { return x.r; });
  }
  function renderReasonChips() {
    var box = $('#reasonChips'); if (!box) return;
    var rc = reasonCounts();
    box.innerHTML = sortedReasons().map(function (r) {
      var on = !!skipSel[r.code], n = rc[r.code] || 0;
      return '<button class="reason' + (on ? ' on' : '') + '" type="button" data-rchip="' + r.code + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(r.label) + (n ? ' · 누적 ' + n + '회' : '') + '">' +
        esc(r.label) + (n ? '<span class="rcnt">' + n + '</span>' : '') + '</button>';
    }).join('');
  }
  function openSkip(id) {
    var it = BY_ID[id]; if (!it) return;
    skipTarget = id; skipSel = {};
    var cur = state.skipReasons[id] || {};
    (cur.chips || []).forEach(function (c) { if (REASON_BY[c]) skipSel[c] = 1; });
    $('#skipWho').textContent = it.name + ' — ' + it.maker;
    $('#skipNote').value = cur.note || '';
    $('#skipUnset').hidden = clsOf(id) !== 'skip';
    renderReasonChips();
    openOverlay('#skipModal');
  }
  function confirmSkip() {
    if (!skipTarget) return;
    var id = skipTarget, now = Date.now();
    var prev = snapshot(id);
    var chips = sortedReasons().filter(function (r) { return skipSel[r.code]; }).map(function (r) { return r.code; });
    var memo = ($('#skipNote').value || '').trim().slice(0, 200);
    state.skips = setFlag(state.skips, id, true, now);
    state.likes = setFlag(state.likes, id, false, now);
    state.done = setFlag(state.done, id, false, now);
    state.skipReasons[id] = { chips: chips, reason: chips.map(reasonLabel).join(' · '), note: memo, t: now };
    pushMany(['skips', 'likes', 'done', 'skipReasons']);
    save(); closeOverlay('#skipModal'); render();
    undoToast('건너뛰기 — 목록에서 숨겼습니다' + (chips.length ? ' · 사유 ' + chips.length + '개' : '') + (memo ? ' · 메모' : ''), id, prev);
  }
  function unsetSkip() {
    if (!skipTarget) return;
    var id = skipTarget, now = Date.now();
    var prev = snapshot(id);
    state.skips = setFlag(state.skips, id, false, now);
    delete state.skipReasons[id];
    pushMany(['skips', 'skipReasons']);
    save(); closeOverlay('#skipModal'); render();
    undoToast('건너뛰기 분류를 해제했습니다 — 미확인으로 되돌림', id, prev);
  }

  /* ── 분류 동작 ─────────────────────────────────────── */
  function handleClass(k, id) {
    if (!BY_ID[id]) return;
    if (k === 'skip') { openSkip(id); return; }
    var cur = clsOf(id);
    var prev = snapshot(id);
    var now = Date.now();
    if (cur === k) {
      state[FLAG_KEY[k]] = setFlag(state[FLAG_KEY[k]], id, false, now);
      pushMany([FLAG_KEY[k]]);
      save(); render();
      undoToast('‘' + STATE_LABEL[k] + '’ 분류를 해제했습니다 — 미확인으로 되돌림', id, prev);
      return;
    }
    ['done', 'like', 'skip'].forEach(function (x) {
      var key = FLAG_KEY[x];
      state[key] = setFlag(state[key], id, x === k, now);
    });
    delete state.skipReasons[id];
    pushMany(['done', 'likes', 'skips', 'skipReasons']);
    save(); render();
    var msg = k === 'done' ? '✓ 확인 완료 — 확인한 달력으로 정리했습니다'
      : '♥ 좋아요 — 마음에 드는 레퍼런스로 담았습니다';
    undoToast(msg, id, prev);
  }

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
    if (sel === '#skipModal') skipTarget = null;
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
    var t0 = e.target;
    // 백드롭 클릭 닫기
    var ov = t0.closest ? t0.closest('.overlay') : null;
    if (ov && t0 === ov) { closeOverlay('#' + ov.id); return; }
    var cl = t0.closest ? t0.closest('[data-close]') : null;
    if (cl) { var o2 = cl.closest('.overlay'); if (o2) closeOverlay('#' + o2.id); return; }

    // 탭
    var tb = t0.closest ? t0.closest('[data-tab]') : null;
    if (tb) { view.tab = tb.dataset.tab; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }

    // 필터 칩
    var chip = t0.closest ? t0.closest('.chip[data-filter]') : null;
    if (chip) { f[chip.dataset.filter] = chip.dataset.val; render(); return; }

    // 사유 칩
    var rc = t0.closest ? t0.closest('[data-rchip]') : null;
    if (rc) {
      var code = rc.dataset.rchip;
      if (skipSel[code]) delete skipSel[code]; else skipSel[code] = 1;
      renderReasonChips();
      return;
    }

    // 카드/모달 액션
    var b = t0.closest ? t0.closest('[data-act]') : null;
    if (b) {
      var id = b.dataset.id, act = b.dataset.act;
      if (!id || !BY_ID[id]) return;
      if (act === 'detail') { openDetail(id); return; }
      if (act === 'done' || act === 'like' || act === 'skip') { handleClass(act, id); return; }
      return;
    }

    // 기타 버튼
    var t = t0.closest ? t0.closest('button') : null; if (!t) return;
    if (t.id === 'btnTheme') { toggleTheme(); }
    else if (t.id === 'btnFilter') { toggleFilterPanel(); }
    else if (t.id === 'btnReset') { resetFilters(); }
    else if (t.id === 'skipConfirm') { confirmSkip(); }
    else if (t.id === 'skipUnset') { unsetSkip(); }
  });

  function resetFilters() {
    f.country = '전체'; f.era = '전체'; f.form = '전체'; f.price = '전체'; f.seller = '전체'; f.best = '전체'; f.q = ''; f.sort = 'rank';
    $('#q').value = ''; $('#sort').value = 'rank';
    render();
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
    if (m) m.setAttribute('content', state.ui.dark ? '#141518' : '#F6F7F8');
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
    var by = { '국내': 0, '일본': 0, '해외': 0, '아카이브': 0 };
    DATA.forEach(function (it) { by[it.groupLabel] = (by[it.groupLabel] || 0) + 1; });
    var imgs = DATA.filter(function (it) { return !!it.img; }).length;
    var bs = DATA.filter(function (it) { return it.bestseller; }).length;
    var ex = DATA.reduce(function (n, it) { return n + ((it.extras || []).length); }, 0);
    var exItems = DATA.filter(function (it) { return (it.extras || []).length; }).length;
    var shops = DATA.filter(function (it) { return !!it.shop; }).length;
    $('#headStats').textContent = '국내 ' + by['국내'] + ' · 일본 ' + by['일본'] + ' · 해외 ' + by['해외'] + ' · 아카이브 ' + by['아카이브'] +
      ' = ' + DATA.length + '건 · 🏆 베스트셀러 ' + bs + '건 · 이미지 ' + imgs + '장 + 추가 ' + ex + '장(' + exItems + '건) · 쇼핑몰 링크 ' + shops + '건 · 2026-12-29 확인';
    placeTopExtras();
    var pref = readCollapsedPref();
    applyFilterPanel(pref === null ? !isMobileView() : !pref, false);
    renderFilters();
    render();
    updateSync();
    if (dsync) {
      try { dsync.start().then(updateSync).catch(updateSync); } catch (e) { updateSync(); }
      setInterval(updateSync, 4000);
    }
  }

  // 테스트/디버그용 노출
  function resetMarks() {
    var ts = Date.now();
    ['likes', 'done', 'skips'].forEach(function (k) {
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
    view: function () { return view; },
    list: currentList,
    render: render,
    clsOf: clsOf,
    openDetail: openDetail,
    openSkip: openSkip,
    handleClass: handleClass,
    resetMarks: resetMarks,
    openOverlays: function () { return overlayStack.slice(); },
    filterPanelOpen: function () { return filterOpen; },
    toggleFilter: toggleFilterPanel,
    activeFilterCount: activeFilterCount
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
