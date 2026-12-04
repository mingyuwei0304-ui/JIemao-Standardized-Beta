/* 街猫原型动效：横向橡皮筋滚动、底部 tab 展开收起、纵向翻页。
   375 × 812 手机视口，触控优先；鼠标拖拽只是为了在桌面浏览器里也能看到同样的效果。
   参数说明见 SPEC.md「动效」一节。 */
(function () {
  'use strict';

  var raf = window.requestAnimationFrame.bind(window);
  var caf = window.cancelAnimationFrame.bind(window);
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---------- 橡皮筋：越界位移映射成较小的显示位移，上限 RB_DIM ---------- */
  var RB_DIM = 110, RB_C = 0.55;
  function rubber(d) { return (1 - 1 / (d * RB_C / RB_DIM + 1)) * RB_DIM; }
  function band(raw, min, max) {
    if (raw < min) return min - rubber(min - raw);
    if (raw > max) return max + rubber(raw - max);
    return raw;
  }

  /* ---------- 弹簧：时间单位 ms ---------- */
  function springStep(s, target, k, c, dt) {
    var n = Math.max(1, Math.ceil(dt / 4)), h = dt / n;
    for (var i = 0; i < n; i++) {
      s.v += (-k * (s.x - target) - c * s.v) * h;
      s.x += s.v * h;
    }
  }
  function springParams(omega, zeta) { return { k: omega * omega, c: 2 * zeta * omega }; }

  var HS_SPRING = springParams(0.014, 0.72);   /* 横向回弹：周期约 450ms，轻微过冲 */
  var HS_TAU = 325;                            /* 横向惯性衰减时间常数 ms */
  var TAB_SPRING = springParams(0.018, 0.62);  /* tab 展开收起：周期约 350ms，过冲约 9% */
  var TAB_FADE = 0.45;                         /* 文字在进度 0 到 0.45 内淡出 */
  var SEL_SPRING = HS_SPRING;                  /* 选中块滑向被点入口：和横向回弹同一组弹簧，周期约 450ms，轻微过冲 */
  var PG_SPRING = springParams(0.015, 0.9);    /* 翻页吸附：周期约 420ms，几乎不过冲 */
  var COLLAPSE_DOWN = 8, EXPAND_UP = 6;       /* 向下累计 8px 收起；向上累计 6px 展开；收起后保持，不会自动展开 */
  var TAB_ARRIVE_DELAY = 120;                 /* 收起状态下点 tab 切页：新页先以收起样式出现，停 120ms 再弹性展开 */

  /* 松手速度（px/ms）：只看松手前 100ms 内的采样，手指停住再松开则为 0 */
  function releaseVelocity(samples, tEnd, axis) {
    var recent = samples.filter(function (p) { return tEnd - p.t <= 100; });
    if (recent.length < 2) return 0;
    var a = recent[0], b = recent[recent.length - 1], dtm = b.t - a.t;
    if (dtm <= 0 || tEnd - b.t > 60) return 0;
    return (b[axis] - a[axis]) / dtm;
  }

  /* ---------- 横向可拖动，两端橡皮筋 ---------- */
  function initHScroll(root) {
    var track = root.querySelector('.hs-track');
    var hit = root.querySelector('.hs-hit');
    var endEl = root.querySelector('[data-h-end]');
    var pad = parseFloat(root.getAttribute('data-pad')) || 12;
    var rr = root.getBoundingClientRect();
    var viewW = rr.width || 375;
    var max = Math.max(0, endEl.getBoundingClientRect().right - rr.left + pad - viewW);
    var raw = 0, v = 0, rafId = 0, last = 0, drag = null, mode = 'inertia', target = 0;

    function render() { track.style.transform = 'translate3d(' + (-band(raw, 0, max)) + 'px,0,0)'; }
    function stop() { caf(rafId); rafId = 0; }
    function enterSpring() { mode = 'spring'; target = raw < 0 ? 0 : max; }
    function tick(t) {
      var dt = Math.min(32, t - last); last = t;
      if (mode === 'inertia') {
        v *= Math.exp(-dt / HS_TAU); raw += v * dt;
        if (raw < 0 || raw > max) { enterSpring(); }
        else if (Math.abs(v) < 0.01) { v = 0; render(); rafId = 0; return; }
      } else {
        var s = { x: raw, v: v };
        springStep(s, target, HS_SPRING.k, HS_SPRING.c, dt);
        raw = s.x; v = s.v;
        if (Math.abs(raw - target) < 0.1 && Math.abs(v) < 0.005) { raw = target; v = 0; render(); rafId = 0; return; }
      }
      render(); rafId = raf(tick);
    }
    function launch() {
      stop(); last = performance.now();
      if (raw < 0 || raw > max) { v = 0; enterSpring(); } else mode = 'inertia';
      rafId = raf(tick);
    }

    hit.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stop();
      drag = { id: e.pointerId, x0: e.clientX, raw0: raw, s: [{ t: e.timeStamp, x: e.clientX }] };
      try { hit.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    hit.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      raw = drag.raw0 - (e.clientX - drag.x0);
      drag.s.push({ t: e.timeStamp, x: e.clientX });
      while (drag.s.length > 2 && e.timeStamp - drag.s[0].t > 200) drag.s.shift();
      render();
    });
    function release(e) {
      if (!drag || e.pointerId !== drag.id) return;
      v = -releaseVelocity(drag.s, e.timeStamp, 'x');
      v = clamp(v, -3, 3);
      if (raw < 0 || raw > max) v = 0;
      drag = null; launch();
    }
    hit.addEventListener('pointerup', release);
    hit.addEventListener('pointercancel', release);
    root.addEventListener('dragstart', function (e) { e.preventDefault(); });
    render();
    root.__hs = {
      get x() { return band(raw, 0, max); },
      get raw() { return raw; },
      get max() { return max; },
      set: function (r) { stop(); raw = r; v = 0; render(); },
      release: function () { v = 0; launch(); }
    };
  }

  /* ---------- 底部 tab：展开 / 收起，弹簧驱动进度 p（0 展开，1 收起） ---------- */
  function initTab(root) {
    var parts = [];
    function add(el, spec) {
      var props = {};
      spec.split(';').forEach(function (kv) {
        if (!kv.trim()) return;
        var pv = kv.split(':');
        props[pv[0].trim()] = pv[1].split(',').map(Number);
      });
      parts.push({ el: el, props: props });
    }
    [].forEach.call(root.querySelectorAll('[data-morph]'), function (el) { add(el, el.getAttribute('data-morph')); });
    [].forEach.call(root.querySelectorAll('.tab-item'), function (it) {
      var label = it.getAttribute('data-label');
      [].forEach.call(it.querySelectorAll('p'), function (p) {
        if (p.textContent.trim() === label) add(p, 'opacity:1,0');
      });
    });

    function apply(p) {
      parts.forEach(function (part) {
        var tx = 0, ty = 0, moved = false;
        for (var k in part.props) {
          var ab = part.props[k];
          if (k === 'opacity') {
            part.el.style.opacity = String(ab[0] + (ab[1] - ab[0]) * clamp(p / TAB_FADE, 0, 1));
          } else if (k === 'tx') {
            tx = ab[0] + (ab[1] - ab[0]) * p; moved = true;
          } else if (k === 'ty') {
            ty = ab[0] + (ab[1] - ab[0]) * p; moved = true;
          } else {
            part.el.style[k] = (ab[0] + (ab[1] - ab[0]) * p) + 'px';
          }
        }
        /* tx / ty：整体平移，用来让角标跟着各自的图标走 */
        if (moved) part.el.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
      });
    }

    /* 五个入口按固定顺序编号。选中块的位置用「入口序号」表示（小数 = 在两个入口之间），弹簧驱动它滑向被点的入口 */
    var ORDER = ['首页', '猫猫直播间', '猫友圈', '赚币', '我的'];
    var ITEM_HALF = 12;                                  /* 入口框宽 24 */
    var items = ORDER.map(function (label) {
      var el = root.querySelector('.tab-item[data-label="' + label + '"]');
      var lm = /left:\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)/.exec(el.getAttribute('data-morph'));
      return { el: el, c0: +lm[1] + ITEM_HALF, c1: +lm[2] + ITEM_HALF };
    });
    var selEl = root.querySelector('.tab-sel');
    var selPart = null;
    parts.forEach(function (pt) { if (pt.el === selEl) selPart = pt; });
    var sl0 = selPart.props.left[0], sl1 = selPart.props.left[1];
    var sw0 = selPart.props.width ? selPart.props.width[0] : parseFloat(selEl.style.width);
    var selIdx = 0, bestD = 1e9;                         /* 这个页面当前选中的入口：展开样式下离选中块中心最近的那个 */
    items.forEach(function (it, i) { var d = Math.abs(it.c0 - (sl0 + sw0 / 2)); if (d < bestD) { bestD = d; selIdx = i; } });
    function cxAt(si, p) {
      var i0 = clamp(Math.floor(si), 0, items.length - 2), f = si - i0, a = items[i0], b = items[i0 + 1];
      var ca = a.c0 + (a.c1 - a.c0) * p, cb = b.c0 + (b.c1 - b.c0) * p;
      return ca + (cb - ca) * f;
    }
    var capPart = null;
    parts.forEach(function (pt) { if (pt.el.classList && pt.el.classList.contains('tab-capsule')) capPart = pt; });
    var SEL_INSET = 3;                                   /* 选中块离胶囊左右边缘至少 3px，滑到最两端或过冲时不会探出胶囊 */
    var baseApply = apply;
    apply = function (p) {
      baseApply(p);
      var left = sl0 + (sl1 - sl0) * p + cxAt(ss.x, p) - cxAt(selIdx, p);
      var capL = capPart.props.left[0] + (capPart.props.left[1] - capPart.props.left[0]) * p;
      var capW = capPart.props.width[0] + (capPart.props.width[1] - capPart.props.width[0]) * p;
      var selW = selPart.props.width ? selPart.props.width[0] + (selPart.props.width[1] - selPart.props.width[0]) * p : sw0;
      selEl.style.left = clamp(left, capL + SEL_INSET, capL + capW - SEL_INSET - selW) + 'px';
    };

    var st = { x: 0, v: 0 }, target = 0, rafId = 0, last = 0, collapsed = false;
    var ss = { x: selIdx, v: 0 }, starget = selIdx, selFrom = selIdx;
    var busy = false, reachedCb = null;                  /* busy：点击入口后的整段动画期间，不响应滚动和翻页对 tab 的展开收起 */
    function tick(t) {
      var dt = Math.min(32, t - last); last = t;
      springStep(st, target, TAB_SPRING.k, TAB_SPRING.c, dt);
      springStep(ss, starget, SEL_SPRING.k, SEL_SPRING.c, dt);
      apply(st.x);
      if (reachedCb) {                                   /* tab 稳在当前状态、选中块滑到被点的入口：判断目标页面 */
        var dir = starget > selFrom ? 1 : starget < selFrom ? -1 : 0;
        if (Math.abs(st.x - target) < 0.02 && (dir === 0 || (ss.x - starget) * dir >= -0.04)) { var cb = reachedCb; reachedCb = null; cb(); }
      }
      if (Math.abs(st.x - target) < 0.0008 && Math.abs(st.v) < 0.00002 && Math.abs(ss.x - starget) < 0.0005 && Math.abs(ss.v) < 0.00001) {
        st.x = target; st.v = 0; ss.x = starget; ss.v = 0; apply(target); rafId = 0; return;
      }
      rafId = raf(tick);
    }
    function run() { if (!rafId) { last = performance.now(); rafId = raf(tick); } }
    function go(to) { target = to; run(); }

    /* 点击任意入口：选中块用弹簧滑到被点的入口，到位后判断目标页面。tab 本身的展开/收起状态不因点击而改变：
       展开时点：tab 一直保持展开，只有选中块在滑；有页面就跳转，新页同样是展开样式。
       收起时点：选中块在收起样式里滑；有页面就跳转，新页以收起样式出现，停一下再弹性展开；没有页面（含当前页）则选中块回到原位，tab 弹性展开。 */
    function tapItem(idx) {
      if (busy) return;
      var href = items[idx].el.getAttribute('data-href');
      var wasCollapsed = collapsed;
      busy = true; starget = idx; selFrom = ss.x;
      reachedCb = function () {
        if (href) { window.location.href = wasCollapsed ? href + (href.indexOf('?') < 0 ? '?' : '&') + 'tab=collapsed' : href; return; }
        setTimeout(function () { starget = selIdx; if (wasCollapsed) { target = 0; collapsed = false; } busy = false; run(); }, TAB_ARRIVE_DELAY);
      };
      run();
    }
    root.addEventListener('click', function (e) {
      var it = e.target.closest ? e.target.closest('.tab-item') : null;
      if (!it) return;
      var idx = ORDER.indexOf(it.getAttribute('data-label'));
      if (idx >= 0) tapItem(idx);
    });
    apply(0);
    var api = {
      setCollapsed: function (b) { b = !!b; if (busy || b === collapsed) return; collapsed = b; go(b ? 1 : 0); },
      jump: function (p) { caf(rafId); rafId = 0; st.x = p; st.v = 0; target = p; collapsed = p >= 0.5; ss.x = selIdx; ss.v = 0; starget = selIdx; reachedCb = null; busy = false; apply(p); },
      tap: function (label) { var i = ORDER.indexOf(label); if (i >= 0) tapItem(i); },
      get collapsed() { return collapsed; },
      get busy() { return busy; },
      get p() { return st.x; },
      get sel() { return ss.x; }
    };

    /* 点击入口切页过来（或从浏览器历史返回到本页）：先停在收起样式，页面加载完再弹性展开 */
    function arriveCollapsed() {
      api.jump(1);
      var open = function () { setTimeout(function () { api.setCollapsed(false); }, TAB_ARRIVE_DELAY); };
      if (document.readyState === 'complete') open(); else window.addEventListener('load', open);
    }
    if (/[?&]tab=collapsed(&|$)/.test(window.location.search)) {
      arriveCollapsed();
      try {
        var q = window.location.search.replace(/([?&])tab=collapsed(&|$)/, function (m, a, b) { return b ? a : ''; });
        window.history.replaceState(null, '', window.location.pathname + q + window.location.hash);
      } catch (err) { /* 个别环境不允许改地址，刷新时会再弹一次，不影响功能 */ }
    }
    window.addEventListener('pageshow', function (e) { if (e.persisted) arriveCollapsed(); });
    return api;
  }

  /* ---------- 页面纵向滚动 → tab：向下滚动收起并保持，向上滚动才展开 ---------- */
  function bindScrollTab(scrollEl, tab) {
    var lastY = scrollEl.scrollTop, acc = 0;
    scrollEl.addEventListener('scroll', function () {
      var y = scrollEl.scrollTop, d = y - lastY; lastY = y;
      if (d > 0) {
        acc = Math.max(0, acc) + d;
        if (acc >= COLLAPSE_DOWN && y > 0) tab.setCollapsed(true);
      } else if (d < 0) {
        acc = Math.min(0, acc) + d;
        if (-acc >= EXPAND_UP) tab.setCollapsed(false);
      }
    }, { passive: true });
  }

  /* ---------- 纵向翻页（直播间切换），首尾橡皮筋 ---------- */
  function initPager(root, tab) {
    var track = root.querySelector('.pg-track');
    var hit = root.querySelector('.pg-hit');
    var n = parseInt(root.getAttribute('data-count'), 10) || 1;
    var H = root.getBoundingClientRect().height || 812;
    var maxY = (n - 1) * H, idx = 0, raw = 0, v = 0, rafId = 0, last = 0, drag = null;

    function render() { track.style.transform = 'translate3d(0,' + (-band(raw, 0, maxY)) + 'px,0)'; }
    function stop() { caf(rafId); rafId = 0; }
    function tick(t) {
      var dt = Math.min(32, t - last); last = t;
      var target = idx * H, s = { x: raw, v: v };
      springStep(s, target, PG_SPRING.k, PG_SPRING.c, dt);
      raw = s.x; v = s.v;
      if (Math.abs(raw - target) < 0.3 && Math.abs(v) < 0.01) { raw = target; v = 0; render(); rafId = 0; return; }
      render(); rafId = raf(tick);
    }
    function launch() { stop(); last = performance.now(); rafId = raf(tick); }

    hit.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stop();
      drag = { id: e.pointerId, y0: e.clientY, raw0: raw, s: [{ t: e.timeStamp, y: e.clientY }] };
      try { hit.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    hit.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dy = e.clientY - drag.y0;
      raw = drag.raw0 - dy;
      drag.s.push({ t: e.timeStamp, y: e.clientY });
      while (drag.s.length > 2 && e.timeStamp - drag.s[0].t > 200) drag.s.shift();
      if (tab) { if (dy < -6) tab.setCollapsed(true); else if (dy > 6) tab.setCollapsed(false); }
      render();
    });
    function release(e) {
      if (!drag || e.pointerId !== drag.id) return;
      v = -releaseVelocity(drag.s, e.timeStamp, 'y');
      v = clamp(v, -4, 4);
      var d = raw - idx * H, dir = 0;
      if (v > 0.4 || d > H * 0.2) dir = 1; else if (v < -0.4 || d < -H * 0.2) dir = -1;
      idx = clamp(idx + dir, 0, n - 1);
      if (tab) { if (dir === 1) tab.setCollapsed(true); else if (dir === -1) tab.setCollapsed(false); }
      drag = null; launch();
    }
    hit.addEventListener('pointerup', release);
    hit.addEventListener('pointercancel', release);
    render();
    root.__pg = {
      get index() { return idx; },
      get y() { return band(raw, 0, maxY); },
      get count() { return n; },
      go: function (i) { var to = clamp(i, 0, n - 1); if (tab) { if (to > idx) tab.setCollapsed(true); else if (to < idx) tab.setCollapsed(false); } idx = to; launch(); }
    };
  }

  function boot() {
    [].forEach.call(document.querySelectorAll('[data-hscroll]'), initHScroll);
    var tabEl = document.querySelector('[data-tab]');
    var tab = tabEl ? initTab(tabEl) : null;
    var sc = document.querySelector('.scroll');
    if (sc && tab) bindScrollTab(sc, tab);
    var pg = document.querySelector('[data-pager]');
    if (pg) initPager(pg, tab);
    window.__motion = { tab: tab, pager: pg && pg.__pg, hs: (function () { var o = {}; [].forEach.call(document.querySelectorAll('[data-hscroll]'), function (r) { o[r.getAttribute('data-hscroll')] = r.__hs; }); return o; })() };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
