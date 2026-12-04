/* 街猫原型：底部面板。
   浅色框架首页和猫猫直播间共用，深色只在页面的 data-panel-themes 里写了 dark 时可用（猫猫直播间）。
   高度由内容撑开，最高到离视口顶 88px（CSS 里的 max-height），超出时中间的内容区自己滚动，标题区和底部按钮不动。
   数值见 app-ui-spec/SPEC.md 总则 G.4 和第二篇 3.10。 */
(function () {
  'use strict';

  var phone = document.querySelector('.phone');
  if (!phone) return;
  var THEMES = (phone.getAttribute('data-panel-themes') || 'light').split(',');
  var SLOT_NOTE = '素材图范围';
  var SLOT_MIN = 140;                                  /* 灰色素材图区域最低高度，和 panel.css 的 --panel-slot-min-height 一致 */
  var raf = window.requestAnimationFrame.bind(window);
  var caf = window.cancelAnimationFrame.bind(window);
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* 弹簧（时间单位 ms），和 motion.js 同一种积分 */
  function springParams(omega, zeta) { return { k: omega * omega, c: 2 * zeta * omega }; }
  var OPEN = springParams(0.016, 0.9);      /* 打开：周期约 390ms，几乎不过冲（面板贴着屏幕底边，过冲会露出底边） */
  var CLOSE = springParams(0.014, 1);       /* 关闭：不过冲 */
  var BACK = springParams(0.016, 0.9);      /* 拖一半松手回弹 */
  function stepSpring(s, target, p, dt) {
    var n = Math.max(1, Math.ceil(dt / 4)), h = dt / n;
    for (var i = 0; i < n; i++) { s.v += (-p.k * (s.x - target) - p.c * s.v) * h; s.x += s.v * h; }
  }
  var DRAG_CLOSE_RATIO = 0.2, DRAG_CLOSE_V = 0.5;   /* 往下拖过面板高度的 20%，或松手速度超过 0.5px/ms，关闭 */

  /* 图标：来自设计稿 */
  var ICON = {
    x22light: '<svg width="22" height="22" viewBox="0 0 22 22" fill="none"><g opacity="0.397414"><path d="M5.69623 5.69659L16.3028 16.3032" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="#242729"/><path d="M16.3038 5.69659L5.69717 16.3032" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="#242729"/></g></svg>',
    x22lightSoft: '<svg width="22" height="22" viewBox="0 0 22 22" fill="none"><g opacity="0.1"><path d="M5.69672 5.6983L16.3033 16.3049" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="#292929"/><path d="M16.3033 5.6983L5.69668 16.3049" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="#292929"/></g></svg>',
    x22dark: '<svg width="22" height="22" viewBox="0 0 22 22" fill="none"><g opacity="0.4"><path d="M5.69672 5.69671L16.3033 16.3033" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="white"/><path d="M16.3033 5.69671L5.69668 16.3033" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke="white"/></g></svg>',
    x24light: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path opacity="0.1" d="M18.3641 5.36396C18.9499 5.94975 18.9499 6.89949 18.3641 7.48528L14.1208 11.7286L18.3634 15.9713C18.949 16.5571 18.9491 17.5069 18.3634 18.0926C17.7777 18.6781 16.8278 18.6781 16.2421 18.0926L11.9994 13.8499L7.75748 18.0919C7.17169 18.6777 6.22194 18.6777 5.63616 18.0919C5.05063 17.5061 5.05047 16.5563 5.63616 15.9706L9.87811 11.7286L5.63547 7.48597C5.04976 6.90026 5.04992 5.95046 5.63547 5.36465C6.22126 4.77886 7.171 4.77887 7.75679 5.36465L11.9994 9.60729L16.2428 5.36396C16.8285 4.77826 17.7783 4.77843 18.3641 5.36396Z" fill="#292929"/></svg>',
    x24dark: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><g opacity="0.4"><path d="M18.3641 5.36396C18.9499 5.94975 18.9499 6.89949 18.3641 7.48528L14.1208 11.7286L18.3634 15.9713C18.949 16.5571 18.9491 17.5069 18.3634 18.0926C17.7777 18.6781 16.8278 18.6781 16.2421 18.0926L11.9994 13.8499L7.75748 18.0919C7.17169 18.6777 6.22194 18.6777 5.63616 18.0919C5.05063 17.5061 5.05047 16.5563 5.63616 15.9706L9.87811 11.7286L5.63547 7.48597C5.04976 6.90026 5.04992 5.95046 5.63547 5.36465C6.22126 4.77886 7.171 4.77887 7.75679 5.36465L11.9994 9.60729L16.2428 5.36396C16.8285 4.77826 17.7783 4.77843 18.3641 5.36396Z" fill="white"/></g></svg>',
    arrow: '<svg width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M10.3307 16.3773C10.1145 16.1629 9.99286 15.871 9.99286 15.5665C9.99286 15.262 10.1145 14.9702 10.3307 14.7557L14.0992 10.9986H3.14756C2.51686 10.9986 2.00558 10.4873 2.00558 9.85662C2.00558 9.22592 2.51686 8.71463 3.14756 8.71463H14.0992L10.3307 4.9575C10.041 4.66782 9.92785 4.24561 10.0339 3.84991C10.1399 3.45421 10.449 3.14513 10.8447 3.0391C11.2404 2.93307 11.6626 3.0462 11.9523 3.33588L17.6622 9.0458C17.8784 9.26023 18 9.55211 18 9.85661C18 10.1611 17.8784 10.453 17.6622 10.6674L11.9523 16.3773C11.7378 16.5935 11.446 16.7151 11.1415 16.7151C10.837 16.7151 10.5451 16.5935 10.3307 16.3773Z" fill="white"/></svg>'
  };

  /* 面板类型。slot 是设计稿里灰色素材图的高度，只是默认值，面板高度由内容决定 */
  var SPECS = {
    'tabs':           { cls: 'pn-tabs',                         slot: 528 },
    'text-action':    { cls: 'pn-text-action',                  slot: 364, btn: true },
    'notitle-action': { cls: 'pn-notitle-action',               slot: 305, btn: true },
    'hero':           { cls: 'pn-hero',                         slot: 449, glow: true, home: true },
    'hero-action':    { cls: 'pn-hero pn-hero-action',          slot: 387, glow: true, home: true, btn: true },
    'title-left':     { cls: 'pn-title-sheet',                  slot: 328, home: true },
    'title-center':   { cls: 'pn-title-sheet pn-center',        slot: 328, home: true },
    'menu':           { cls: 'pn-menu',                         dark: true, glow: true, home: true }
  };
  var KEYS_LIGHT = ['tabs', 'text-action', 'notitle-action', 'hero', 'hero-action', 'title-left', 'title-center'];
  var KEYS_DARK = ['dark-tabs', 'dark-text-action', 'dark-notitle-action', 'dark-hero', 'dark-hero-action', 'dark-hero-action-outline', 'dark-title-left', 'dark-title-center', 'dark-menu'];

  var layer = document.createElement('div');
  layer.className = 'pn-layer';
  var dim = document.createElement('div');
  dim.className = 'pn-dim';
  layer.appendChild(dim);
  phone.appendChild(layer);

  var cur = null;          /* { key, sheet, H, y, cancel } */
  var anim = null;

  function parseKey(key) {
    var dark = key.indexOf('dark-') === 0;
    var base = dark ? key.slice(5) : key;
    var btn = null;
    if (/-outline$/.test(base)) { btn = 'outline'; base = base.replace(/-outline$/, ''); }
    var spec = SPECS[base];
    if (!spec) return null;
    if (spec.dark && !dark) return null;           /* 猫屋管理只有深色 */
    var theme = dark ? 'dark' : 'light';
    if (THEMES.indexOf(theme) < 0) return null;    /* 深色只在猫猫直播间 */
    return { dark: dark, base: base, spec: spec, btn: btn || (dark ? 'gradient' : null) };
  }

  function closeBtn(dark, small, soft) {
    var icon = small === 24 ? (dark ? ICON.x24dark : ICON.x24light) : (dark ? ICON.x22dark : (soft ? ICON.x22lightSoft : ICON.x22light));
    return '<button class="pn-close" type="button" aria-label="关闭" data-pn-close>' + icon + '</button>';
  }

  function menuRows() {
    var arrow = '<span class="pn-row-right">' + ICON.arrow + '</span>';
    return '' +
      '<div class="pn-row"><span class="pn-row-label">🐱 接收猫来了通知</span><button class="pn-switch" type="button" role="switch" aria-checked="false" aria-label="接收猫来了通知"></button></div>' +
      '<div class="pn-row"><span class="pn-row-label">🪧 编辑猫屋公告</span>' + arrow + '</div>' +
      '<div class="pn-row"><span class="pn-row-label">🗒️ 编辑猫猫档案</span><span class="pn-row-right"><span class="pn-row-note">去创建</span>' + ICON.arrow + '</span></div>' +
      '<div class="pn-row"><span class="pn-row-label">🎨 设置直播间背景<i class="pn-dot"></i></span>' + arrow + '</div>' +
      '<div class="pn-row"><span class="pn-row-label">🔧 猫猫侠之家</span>' + arrow + '</div>' +
      '<div class="pn-row"><span class="pn-row-label">📢 猫屋喊话</span>' + arrow + '</div>' +
      '<div class="pn-row pn-row-dim"><span class="pn-row-label">取消猫屋订阅</span></div>';
  }

  function build(p, opts) {
    var s = p.spec, d = p.dark, b = p.base;
    var slotH = (opts && typeof opts.slotHeight === 'number') ? Math.max(SLOT_MIN, opts.slotHeight) : s.slot;   /* 小于 140 按 140 */
    var cls = 'pn-sheet ' + (d ? 'pn-dark ' : 'pn-light ') + s.cls;
    var head = '', body = '', foot = '';
    if (b === 'tabs') {
      head = '<div class="pn-head pn-grab"><i class="pn-handle"></i><button class="pn-tab is-on" type="button" style="left:26px">tab1</button><button class="pn-tab" type="button" style="left:84px">tab2</button><i class="pn-tab-line"></i><i class="pn-divider"></i>' + closeBtn(d, d ? 24 : 22) + '</div>';
    } else if (b === 'text-action') {
      head = '<div class="pn-head pn-grab"><h2 class="pn-title-xl">正文文案</h2><p class="pn-sub-xl">副标题</p></div>';
    } else if (b === 'notitle-action') {
      head = '<div class="pn-head pn-grab"><i class="pn-handle"></i></div>';
    } else if (b === 'hero' || b === 'hero-action') {
      head = '<div class="pn-head pn-grab"><i class="pn-handle"></i><h2 class="pn-title">APP的浮层标题</h2>' + closeBtn(d, 24) + '<p class="pn-sub">你的心意已经送达，小猫们离新家又近了一步～你的心意已经送达，小猫们离新家又近了一步～</p></div>';
    } else if (b === 'title-left' || b === 'title-center') {
      head = '<div class="pn-head pn-grab"><i class="pn-handle"></i><h2 class="pn-title-row">主标题</h2>' + closeBtn(d, 22, true) + '</div>';
    } else if (b === 'menu') {
      head = '<div class="pn-head pn-grab"><i class="pn-handle"></i><h2 class="pn-title-menu">猫屋管理</h2>' + closeBtn(true, 22) + '</div>';
    }
    if (b === 'menu') body = '<div class="pn-body">' + menuRows() + '</div>';
    else body = '<div class="pn-body"><div class="pn-slot" style="height:' + slotH + 'px">' + SLOT_NOTE + '</div></div>';
    if (s.btn) foot = '<div class="pn-foot"><button class="pn-btn' + (p.btn ? ' pn-btn-' + p.btn : '') + '" type="button">主按钮</button></div>';
    var html = '<section class="' + cls + '" role="dialog" aria-modal="true">' + (s.glow ? '<i class="pn-glow"></i>' : '') + head + body + foot + (s.home ? '<i class="pn-home"></i>' : '') + '</section>';
    var tpl = document.createElement('div');
    tpl.innerHTML = html;
    return tpl.firstChild;
  }

  /* ---------- 切换 tab：下划线跟着滑，内容区还是素材图范围 ---------- */
  function bindTabs(sheet) {
    var tabs = [].slice.call(sheet.querySelectorAll('.pn-tab'));
    var line = sheet.querySelector('.pn-tab-line');
    if (!tabs.length || !line) return;
    function place(t) {
      line.style.width = t.offsetWidth + 'px';
      line.style.transform = 'translateX(' + t.offsetLeft + 'px)';
    }
    line.style.transition = 'none';
    place(tabs[0]);
    line.offsetWidth;                                  /* 先落位，再开动画 */
    line.style.transition = '';
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (o) { o.classList.toggle('is-on', o === t); });
        place(t);
      });
    });
  }

  /* ---------- 开关：点一下在关（#E8E8E8）和开（#FFDB29）之间切换 ---------- */
  function bindSwitch(sheet) {
    [].forEach.call(sheet.querySelectorAll('.pn-switch'), function (sw) {
      sw.addEventListener('click', function () {
        var on = !sw.classList.contains('is-on');
        sw.classList.toggle('is-on', on);
        sw.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    });
  }

  /* ---------- 动画 ---------- */
  function setY(y) {
    if (!cur) return;
    y = Math.max(0, y);                                /* 面板底边始终贴着视口底，不会往上飘起 */
    cur.y = y;
    cur.sheet.style.transform = 'translate3d(0,' + y + 'px,0)';
    dim.style.opacity = String(clamp(1 - y / cur.H, 0, 1));
  }
  function stopAnim() { if (anim) { caf(anim); anim = null; } }
  function run(from, to, v0, params, done) {
    stopAnim();
    var st = { x: from, v: v0 || 0 }, last = performance.now();
    function tick(t) {
      var dt = Math.min(32, t - last); last = t;
      stepSpring(st, to, params, dt);
      setY(st.x);
      if (Math.abs(st.x - to) < 0.3 && Math.abs(st.v) < 0.003) { setY(to); anim = null; if (done) done(); return; }
      anim = raf(tick);
    }
    anim = raf(tick);
  }

  function finishClose() {
    if (!cur) return;
    var sh = cur.sheet;
    if (sh.parentNode) sh.parentNode.removeChild(sh);
    cur = null;
    layer.classList.remove('is-open');
    dim.style.opacity = '0';
  }

  function close(instant) {
    if (!cur) return;
    layer.classList.remove('is-open');                 /* 立刻不再拦截触摸，关闭动画期间点击会穿透到页面 */
    if (instant) { stopAnim(); finishClose(); return; }
    cur.H = cur.sheet.offsetHeight;                    /* 内容可能变过高度 */
    run(cur.y, cur.H, 0, CLOSE, finishClose);
  }

  function open(key, opts) {
    var p = parseKey(String(key || ''));
    if (!p) { if (window.console) console.warn('底部面板：这个页面没有「' + key + '」'); return false; }
    if (cur) close(true);
    var sheet = build(p, opts);
    layer.appendChild(sheet);
    layer.classList.add('is-open');
    bindTabs(sheet);
    bindSwitch(sheet);
    cur = { key: key, sheet: sheet, H: sheet.offsetHeight, y: 0 };
    setY(cur.H);
    bindDrag(sheet);
    sheet.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-pn-close]') : null;
      if (t) close();
    });
    run(cur.H, 0, 0, OPEN);
    return true;
  }

  dim.addEventListener('click', function () { close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  /* ---------- 往下拖标题区关闭 ---------- */
  var dragged = false;
  function bindDrag(sheet) {
    var grab = sheet.querySelector('.pn-grab');
    if (!grab) return;
    var drag = null;
    grab.addEventListener('pointerdown', function (e) {
      if (!cur || e.button > 0) return;
      cur.H = cur.sheet.offsetHeight;
      drag = { id: e.pointerId, y0: e.clientY, on: false, s: [{ t: e.timeStamp, y: e.clientY }], base: cur.y };
    });
    grab.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dy = e.clientY - drag.y0;
      if (!drag.on) {
        if (Math.abs(dy) < 6) return;
        drag.on = true; stopAnim();
        try { grab.setPointerCapture(e.pointerId); } catch (err) { /* 忽略 */ }
      }
      drag.s.push({ t: e.timeStamp, y: e.clientY });
      while (drag.s.length > 2 && e.timeStamp - drag.s[0].t > 120) drag.s.shift();
      setY(dy);                                        /* 往上拖不动，往下拖跟手 */
    });
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      if (!d.on) return;
      dragged = true;
      setTimeout(function () { dragged = false; }, 0);   /* 拖动结束后紧跟的那一次点击不算，之后恢复 */
      var a = d.s[0], b = d.s[d.s.length - 1];
      var v = (b.t - a.t) > 0 && e.timeStamp - b.t < 60 ? (b.y - a.y) / (b.t - a.t) : 0;
      if (cur.y > cur.H * DRAG_CLOSE_RATIO || v > DRAG_CLOSE_V) close();
      else run(cur.y, 0, v, BACK);
    }
    grab.addEventListener('pointerup', end);
    grab.addEventListener('pointercancel', end);
    grab.addEventListener('click', function (e) { if (dragged) { dragged = false; e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* 改素材图高度（用来检查面板高度自适应）。面板还开着时立刻按新内容重新撑高 */
  function setSlotHeight(h) {
    if (!cur) return false;
    var slot = cur.sheet.querySelector('.pn-slot');
    if (!slot) return false;
    slot.style.height = Math.max(SLOT_MIN, h) + 'px';
    cur.H = cur.sheet.offsetHeight;
    setY(cur.y);
    return true;
  }

  /* 某种面板的素材图默认高度（设计稿里灰块的高度）；猫屋管理没有素材图，返回 null。素材图最低高度见 slotMin */
  function defaultSlot(key) {
    var p = parseKey(String(key || ''));
    return p && p.spec.slot ? p.spec.slot : null;
  }

  window.__panel = {
    open: open,
    close: close,
    setSlotHeight: setSlotHeight,
    defaultSlot: defaultSlot,
    slotMin: SLOT_MIN,
    get key() { return cur ? cur.key : null; },
    get keys() { return KEYS_LIGHT.concat(THEMES.indexOf('dark') >= 0 ? KEYS_DARK : []); },
    get isOpen() { return !!cur; },
    get sheet() { return cur && cur.sheet; },
    get y() { return cur ? cur.y : null; },
    get height() { return cur ? cur.H : null; }
  };

  /* 地址里带 ?panel=类型 时，页面加载后自动打开，方便单独查看每一种 */
  var want = new URLSearchParams(window.location.search).get('panel');
  if (want) {
    var go = function () { setTimeout(function () { open(want); }, 200); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  }
})();
