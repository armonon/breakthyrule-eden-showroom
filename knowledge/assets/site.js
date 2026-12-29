(function () {
  'use strict';
  var KEY = 'kt-adult', root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var base = document.body.getAttribute('data-root') || './';

  /* ---------- 18+ mode ----------
     kt-adult in localStorage: '1' on, '0' off (saved choice). With no saved choice the page's default
     applies: on for the Break Thy Rule build (data-adult-default="1"), off elsewhere. */
  var toggle = document.querySelector('.adult-toggle'), gate = document.getElementById('gate');
  var DEF = root.getAttribute('data-adult-default') === '1';
  function loadSlots() {
    document.querySelectorAll('.adult-slot').forEach(function (slot) {
      var body = slot.querySelector('.adult-body');
      if (body.dataset.loaded) return;
      body.dataset.loaded = '1';
      fetch(slot.getAttribute('data-adult-src')).then(function (r) { if (!r.ok) throw 0; return r.text(); })
        .then(function (t) { body.innerHTML = t; })
        .catch(function () { body.innerHTML = '<p class="muted">The 18+ analysis could not be loaded. Check your connection and reload the page.</p>'; delete body.dataset.loaded; });
    });
  }
  function apply(on) {
    root.classList.toggle('adult', on);
    if (toggle) { toggle.setAttribute('aria-pressed', on ? 'true' : 'false'); toggle.querySelector('.lbl').textContent = on ? '18+ on' : '18+ off'; toggle.title = on ? 'Switch to the general view' : 'Turn on frank 18+ analysis'; }
    if (on) loadSlots();
    else document.querySelectorAll('.adult-body').forEach(function (b) { b.innerHTML = ''; delete b.dataset.loaded; });
  }
  function turnOn() { set(KEY, '1'); apply(true); hideNote(); }
  function askOn() {
    if (DEF) { turnOn(); return; }
    if (gate && gate.showModal) {
      gate.returnValue = '';
      gate.showModal();
      gate.addEventListener('close', function once() { gate.removeEventListener('close', once); if (gate.returnValue === 'yes') turnOn(); });
    } else if (window.confirm('18+ mode adds frank analysis of sex, drugs, violence, religion and other adult subjects. Are you 18 or older?')) turnOn();
  }
  var note = document.getElementById('adultNote');
  function hideNote() { if (note) note.hidden = true; }
  if (toggle) toggle.addEventListener('click', function () { if (root.classList.contains('adult')) { set(KEY, '0'); apply(false); hideNote(); } else askOn(); });
  document.addEventListener('click', function (e) {
    if (e.target.closest('.adult-open')) askOn();
    if (e.target.closest('[data-adult-off]')) { set(KEY, '0'); apply(false); hideNote(); }
    if (e.target.closest('[data-adult-keep]')) { set(KEY, '1'); hideNote(); }
  });
  var saved = get(KEY);
  apply(saved === '1' || (saved === null && DEF));
  if (note && DEF && saved === null) note.hidden = false;

  /* ---------- the tree: zoom, pan, branch focus, keyboard, ripening ---------- */
  var svg = document.getElementById('ktTree');
  if (svg) (function () {
    var narrowQ = window.matchMedia ? matchMedia('(max-width: 700px)') : { matches: false };
    /* The starting view: the phone crop or the full tree, widened if needed so every visible
       branch label fits. Worked out again when the width class changes or fonts finish loading,
       so a window opened narrow and then widened never keeps the phone crop. */
    function fitView() {
      var v = svg.getAttribute(narrowQ.matches && svg.getAttribute('data-vb-narrow') ? 'data-vb-narrow' : 'data-vb').split(' ').map(Number);
      var x0 = v[0], x1 = v[0] + v[2], pad = 14;
      svg.querySelectorAll('.blabel').forEach(function (t) {
        var b; try { b = t.getBBox(); } catch (e) { return; }
        if (!b.width || getComputedStyle(t).display === 'none') return;
        x0 = Math.min(x0, b.x - pad); x1 = Math.max(x1, b.x + b.width + pad);
      });
      var half = Math.max(v[0] + v[2] / 2 - x0, x1 - (v[0] + v[2] / 2)), w = half * 2;
      if (w <= v[2] + 0.5) return v;
      var h = w * v[3] / v[2];
      return [v[0] + v[2] / 2 - half, v[1] + v[3] / 2 - h / 2, w, h];
    }
    var full = fitView(), vb = full.slice(), anim = null;
    svg.setAttribute('viewBox', full.join(' '));
    var panel = document.getElementById('treePanel'), pbody = panel && panel.querySelector('.tp-body');
    var links = Array.prototype.slice.call(svg.querySelectorAll('.limb-link'));
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var now = Date.now();
    svg.querySelectorAll('.fruit[data-read]').forEach(function (f) {
      var d = Date.parse(f.getAttribute('data-read')); if (isNaN(d)) return;
      var days = (now - d) / 864e5;
      if (days < 2) { f.classList.add('ripening'); f.style.setProperty('--ripe', Math.max(0.35, days / 2).toFixed(2)); var t = f.querySelector('title'); if (t) t.textContent += ' · new, still ripening'; }
    });
    function setVB(v) { vb = v; svg.setAttribute('viewBox', v.map(function (x) { return x.toFixed(1); }).join(' ')); svg.classList.toggle('zoomed', v[2] < full[2] - 1); }
    function clamp(v) {
      var w = Math.min(full[2], Math.max(full[2] / 6, v[2])), h = w * full[3] / full[2];
      var x = Math.min(full[0] + full[2] - w, Math.max(full[0], v[0])), y = Math.min(full[1] + full[3] - h, Math.max(full[1], v[1]));
      return [x, y, w, h];
    }
    function go(target) {
      target = clamp(target);
      if (anim) cancelAnimationFrame(anim);
      if (reduce) { setVB(target); return; }
      var from = vb.slice(), t0 = performance.now();
      (function step(t) { var k = Math.min(1, (t - t0) / 450), e = 1 - Math.pow(1 - k, 3);
        setVB(from.map(function (a, i) { return a + (target[i] - a) * e; })); if (k < 1) anim = requestAnimationFrame(step); })(t0);
    }
    function zoomAt(f, px, py) { var w = vb[2] / f, h = vb[3] / f; return [px - (px - vb[0]) / f, py - (py - vb[1]) / f, w, h]; }
    function center() { return [vb[0] + vb[2] / 2, vb[1] + vb[3] / 2]; }
    function refit() {
      var nf = fitView();
      if (nf.join() === full.join()) return;
      var wasFull = vb[2] >= full[2] - 1 && !svg.classList.contains('dim');
      full = nf;
      if (anim) { cancelAnimationFrame(anim); anim = null; }
      setVB(wasFull ? full.slice() : clamp(vb));
    }
    if (narrowQ.addEventListener) narrowQ.addEventListener('change', refit); else if (narrowQ.addListener) narrowQ.addListener(refit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
    var rT; window.addEventListener('resize', function () { clearTimeout(rT); rT = setTimeout(refit, 150); });
    function toSvg(ev) { var r = svg.getBoundingClientRect(); return [vb[0] + (ev.clientX - r.left) / r.width * vb[2], vb[1] + (ev.clientY - r.top) / r.height * vb[3]]; }
    function closePanel(back) {
      if (!panel) return; panel.hidden = true; svg.classList.remove('dim');
      svg.querySelectorAll('.branch.on').forEach(function (g) { g.classList.remove('on'); });
      if (back) go(full);
    }
    function focusBranch(link, fromKey) {
      var g = link.parentNode, folder = link.getAttribute('data-branch'), tpl = document.getElementById('kt-br-' + folder);
      svg.querySelectorAll('.branch.on').forEach(function (x) { x.classList.remove('on'); });
      g.classList.add('on'); svg.classList.add('dim');
      var b = g.getBBox(), pad = 60, wide = svg.clientWidth > 700;
      var w = Math.max(b.width + pad * 2, (b.height + pad * 2) * full[2] / full[3], full[2] / 2.6);
      if (wide) w *= 1.45;
      var h = w * full[3] / full[2], cx = b.x + b.width / 2 + (wide ? w * 0.16 : 0), cy = b.y + b.height / 2;
      go([cx - w / 2, cy - h / 2, w, h]);
      if (panel && tpl) {
        pbody.innerHTML = ''; pbody.appendChild(tpl.content.cloneNode(true));
        panel.style.setProperty('--h', g.style.getPropertyValue('--h'));
        panel.hidden = false;
        if (!wide && !fromKey) panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
      }
    }
    links.forEach(function (l, i) {
      l.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        if (l.parentNode.classList.contains('on')) return; // second tap opens the branch page
        e.preventDefault(); focusBranch(l);
      });
      l.addEventListener('keydown', function (e) {
        var k = e.key, j = -1;
        if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + 1) % links.length;
        if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i - 1 + links.length) % links.length;
        if (j >= 0) { e.preventDefault(); links[j].focus(); if (!panel.hidden) focusBranch(links[j], true); }
        if (k === 'Escape') { closePanel(true); }
      });
    });
    if (panel) {
      panel.querySelector('.tp-close').addEventListener('click', function () { var on = svg.querySelector('.branch.on .limb-link'); closePanel(true); if (on) on.focus(); });
      panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var on = svg.querySelector('.branch.on .limb-link'); closePanel(true); if (on) on.focus(); } });
    }
    document.querySelectorAll('.tree-ctl [data-z]').forEach(function (b) {
      b.addEventListener('click', function () { var z = +b.getAttribute('data-z'), c = center();
        if (z === 0) { closePanel(false); go(full); } else go(zoomAt(z > 0 ? 1.6 : 1 / 1.6, c[0], c[1])); });
    });
    svg.addEventListener('wheel', function (e) {
      if (!e.ctrlKey && !e.metaKey && !svg.classList.contains('zoomed')) return; // let the page scroll
      e.preventDefault(); var p = toSvg(e); setVB(clamp(zoomAt(Math.exp(-e.deltaY * 0.0022), p[0], p[1])));
    }, { passive: false });
    var ptrs = {}, start = null, moved = false;
    svg.addEventListener('pointerdown', function (e) {
      ptrs[e.pointerId] = [e.clientX, e.clientY]; moved = false;
      start = { vb: vb.slice(), pts: JSON.parse(JSON.stringify(ptrs)) };
    });
    svg.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId] || !start) return;
      ptrs[e.pointerId] = [e.clientX, e.clientY];
      var ids = Object.keys(ptrs), r = svg.getBoundingClientRect(), s = start.vb[2] / r.width;
      if (ids.length === 1 && svg.classList.contains('zoomed')) {
        var p0 = start.pts[ids[0]]; if (!p0) return;
        var dx = e.clientX - p0[0], dy = e.clientY - p0[1];
        if (Math.abs(dx) + Math.abs(dy) > 6) { moved = true; svg.classList.add('dragging'); try { svg.setPointerCapture(e.pointerId); } catch (x) {} }
        if (moved) setVB(clamp([start.vb[0] - dx * s, start.vb[1] - dy * s, start.vb[2], start.vb[3]]));
      } else if (ids.length === 2) {
        var a0 = start.pts[ids[0]], b0 = start.pts[ids[1]], a1 = ptrs[ids[0]], b1 = ptrs[ids[1]]; if (!a0 || !b0) return;
        var d0 = Math.hypot(a0[0] - b0[0], a0[1] - b0[1]), d1 = Math.hypot(a1[0] - b1[0], a1[1] - b1[1]); if (!d0) return;
        moved = true; e.preventDefault();
        var mx = ((a0[0] + b0[0]) / 2 - r.left) * s + start.vb[0], my = ((a0[1] + b0[1]) / 2 - r.top) * s + start.vb[1], f = d1 / d0;
        var w = start.vb[2] / f, h = start.vb[3] / f, nx = ((a1[0] + b1[0]) / 2 - r.left) / r.width, ny = ((a1[1] + b1[1]) / 2 - r.top) / r.height;
        setVB(clamp([mx - nx * w, my - ny * h, w, h]));
      }
    });
    function up(e) { delete ptrs[e.pointerId]; svg.classList.remove('dragging'); start = Object.keys(ptrs).length ? { vb: vb.slice(), pts: JSON.parse(JSON.stringify(ptrs)) } : null; }
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    svg.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    svg.addEventListener('touchmove', function (e) { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    /* the numbered branch key under the tree on phones */
    document.querySelectorAll('.tree-key button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var l = svg.querySelector('.limb-link[data-branch="' + btn.getAttribute('data-branch') + '"]');
        if (!l) return;
        focusBranch(l);
        var st = svg.closest('.tree-stage'); if (st && st.scrollIntoView) st.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      });
    });
  })();

  /* ---------- water a bud; what's new since your last visit (all kept in this browser) ---------- */
  var readJSON = function (k, d) { try { var v = JSON.parse(get(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
  var watered = readJSON('kt-watered', {});
  var toast = function (msg) {
    var t = document.getElementById('ktToast');
    if (!t) { t = document.createElement('div'); t.id = 'ktToast'; t.className = 'kt-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2600);
  };
  var paintWater = function (root) {
    (root || document).querySelectorAll('.water').forEach(function (btn) {
      var on = !!watered[btn.getAttribute('data-water')];
      btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.classList.toggle('on', on);
      var l = btn.querySelector('.wl'), label = on ? 'Watered' : 'Water';
      // The panel observes childList changes, including text replacements.
      if (l && l.textContent !== label) l.textContent = label;
    });
    document.querySelectorAll('.bloom[data-id]').forEach(function (g) { g.classList.toggle('watered', !!watered[g.getAttribute('data-id')]); });
  };
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('.water'); if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    var id = btn.getAttribute('data-water');
    if (watered[id]) { delete watered[id]; toast('Unwatered.'); }
    else { watered[id] = { t: btn.getAttribute('data-title'), at: Date.now() }; toast('Watered. You\'ll see it here when it ripens.'); }
    set('kt-watered', JSON.stringify(watered)); paintWater();
  });
  paintWater();
  if (window.MutationObserver) { var tp = document.getElementById('treePanel'); if (tp) new MutationObserver(function () { paintWater(tp); }).observe(tp, { childList: true, subtree: true }); }
  var wn = document.getElementById('whatsnew'), fruits = Array.prototype.slice.call(document.querySelectorAll('.tree .fruit[data-id]'));
  if (wn && fruits.length) {
    var ids = fruits.map(function (f) { return f.getAttribute('data-id'); });
    var seen = readJSON('kt-seen', null);
    var name = function (f) { var t = f.querySelector('title'); return (t ? t.textContent : f.getAttribute('data-id')).replace(/ \(.*$/, ''); };
    var link = function (f) { return '<a href="' + esc(f.getAttribute('href')) + '">' + esc(name(f)) + '</a>'; };
    var lines = [];
    var ripe = fruits.filter(function (f) { return watered[f.getAttribute('data-id')]; });
    if (ripe.length) {
      lines.push('<b>A bud you watered has ripened:</b> ' + ripe.map(link).join(', '));
      ripe.forEach(function (f) { delete watered[f.getAttribute('data-id')]; f.classList.add('is-new'); });
      set('kt-watered', JSON.stringify(watered));
    }
    if (seen && seen.length) {
      var fresh = fruits.filter(function (f) { return seen.indexOf(f.getAttribute('data-id')) < 0 && ripe.indexOf(f) < 0; });
      if (fresh.length) {
        lines.push('<b>' + fresh.length + ' new since your last visit:</b> ' + fresh.slice(0, 4).map(link).join(', ') + (fresh.length > 4 ? ' and ' + (fresh.length - 4) + ' more' : ''));
        fresh.forEach(function (f) { f.classList.add('is-new'); });
      }
    }
    if (lines.length) { wn.innerHTML = lines.map(function (l) { return '<p>' + l + '</p>'; }).join(''); wn.hidden = false; }
    set('kt-seen', JSON.stringify(ids));
  }

  /* ---------- phone menu: one swipeable row; show the current page and drop the fade at the end ---------- */
  var navRow = document.querySelector('.kt-bar .nav');
  if (navRow) {
    var cur = navRow.querySelector('[aria-current]');
    if (cur && navRow.scrollWidth > navRow.clientWidth) navRow.scrollLeft = Math.max(0, cur.offsetLeft - navRow.clientWidth / 2 + cur.offsetWidth / 2);
    var navEnd = function () { navRow.classList.toggle('at-end', navRow.scrollLeft + navRow.clientWidth >= navRow.scrollWidth - 4); };
    navRow.addEventListener('scroll', navEnd, { passive: true }); window.addEventListener('resize', navEnd); navEnd();
  }

  /* ---------- Then vs Now: one old claim a day ---------- */
  // days since card #1 went up (never negative, so a visitor whose clock is a day behind still gets #1)
  function tvnDay(d) { return Math.max(0, Math.floor((Date.now() - Date.parse(d.epoch + 'T00:00:00')) / 864e5)); }
  var tvnList = document.getElementById('tvnList');
  if (tvnList && window.fetch) {
    fetch(tvnList.getAttribute('data-src')).then(function (r) { return r.json(); }).then(function (d) {
      var n = (d.cards || []).length, day = tvnDay(d); if (!n || day >= n) return;
      var later = 0;
      tvnList.querySelectorAll('.tvn-row').forEach(function (li) { if (+li.getAttribute('data-n') > day + 1) { li.hidden = true; later++; } });
      var more = document.getElementById('tvnMore');
      if (later) { more.textContent = later + ' more card' + (later > 1 ? 's' : '') + ' to come, one a day.'; more.hidden = false; }
    }, function () {});
  }
  var tvn = document.getElementById('tvn');
  if (tvn && window.fetch) {
    var V = { holds: 'Still holds', half: 'Half right', overturned: 'Overturned' };
    fetch(tvn.getAttribute('data-src')).then(function (r) { return r.json(); }).then(function (d) {
      var cards = d.cards || []; if (!cards.length) return;
      var c = cards[tvnDay(d) % cards.length];
      var answers = readJSON('kt-tvn', {});
      document.getElementById('tvnNo').textContent = '#' + c.n;
      document.getElementById('tvnThen').innerHTML = '<a href="books/' + esc(c.book) + '/">' + esc(c.title) + '</a> (' + esc(c.author) + ', ' + esc(c.year) + ' edition) says:';
      document.getElementById('tvnClaim').textContent = c.claim;
      var rev = document.getElementById('tvnReveal'), share = document.getElementById('tvnShare'), shareWrap = document.getElementById('tvnShareWrap');
      var reveal = function (g) {
        var right = g === c.v;
        rev.innerHTML = '<p><b class="v-' + c.v + '">' + (right ? 'You got it: ' : 'Not quite: ') + V[c.v].toLowerCase() + '.</b> ' + esc(c.now) + '</p><p class="muted small">Source: ' + esc(c.src) + (c.cite ? ' · The claim: ' + esc(c.cite) : '') + '</p>';
        rev.hidden = false;
        tvn.querySelectorAll('.tvn-btns button').forEach(function (b) { b.disabled = true; b.classList.toggle('picked', b.getAttribute('data-v') === g); b.classList.toggle('answer', b.getAttribute('data-v') === c.v); });
        shareWrap.hidden = false;
        share.onclick = function () {
          var txt = 'Then vs Now #' + c.n + ' · The Knowledge Tree\n' + (right ? '✅ ' : '❌ ') + c.title + ' (' + c.year + '): ' + c.claim + '\n' + location.origin + location.pathname;
          if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('Copied. Paste it anywhere.'); }, function () { toast(txt); });
        };
      };
      tvn.querySelectorAll('.tvn-btns button').forEach(function (b) {
        b.addEventListener('click', function () { var g = b.getAttribute('data-v'); answers[c.id] = g; set('kt-tvn', JSON.stringify(answers)); reveal(g); });
      });
      if (answers[c.id]) reveal(answers[c.id]);
      tvn.hidden = false;
    }, function () {});
  }

  /* ---------- today's hook line above the tree ---------- */
  var hook = document.getElementById('hook');
  if (hook) {
    try {
      var hs = JSON.parse(hook.getAttribute('data-hooks') || '[]'), hd = Math.floor(Date.now() / 864e5);
      if (hs.length) { var hh = hs[hd % hs.length], ha = hook.querySelector('a');
        ha.setAttribute('href', hh.u); ha.querySelector('.ht').textContent = hh.h; ha.querySelector('.hb').textContent = hh.b + ' →'; }
    } catch (e) {}
  }

  /* ---------- spark of the day ---------- */
  var sbox = document.getElementById('spark');
  if (sbox) {
    var sparks = JSON.parse(sbox.getAttribute('data-sparks') || '[]');
    var day = Math.floor(Date.now() / 864e5), i = sparks.length ? day % sparks.length : 0;
    var show = function () { var s = sparks[i]; if (!s) return; sbox.innerHTML = '<b>' + esc(s.t) + '</b>' + esc(s.h) + ' <a href="' + esc(s.u) + '">— ' + esc(s.b) + '</a>'; };
    show();
    var full = null;
    var pick = function () { var j; do { j = Math.floor(Math.random() * sparks.length); } while (sparks.length > 1 && j === i); i = j; show(); };
    document.getElementById('nextSpark').addEventListener('click', function () {
      // the day's list is small; the whole list loads only the first time someone asks for another
      if (full || !sbox.getAttribute('data-all') || !window.fetch) return pick();
      full = fetch(sbox.getAttribute('data-all')).then(function (r) { return r.json(); })
        .then(function (all) { if (all && all.length) { sparks = all; } pick(); }, pick);
    });
  }

  /* ---------- sparks filter ---------- */
  document.querySelectorAll('.filters [data-f]').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.getAttribute('data-f');
      document.querySelectorAll('.filters .btn').forEach(function (x) { x.classList.toggle('primary', x === b); });
      document.querySelectorAll('ul.sparks.all li').forEach(function (li) { li.hidden = f !== 'all' && li.getAttribute('data-tag') !== f; });
    });
  });

  /* ---------- search ---------- */
  var q = document.getElementById('q');
  if (q) {
    var idx = null, out = document.getElementById('results');
    var W = { Book: 3, Branch: 3, Chapter: 1, Spark: 0 }, ORDER = ['Book', 'Branch', 'Chapter', 'Spark'];
    var NAMES = { Book: 'Books', Branch: 'Branches', Chapter: 'Chapters', Spark: 'Sparks' };
    var rxEsc = function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    var mark = function (text, terms) {
      var h = esc(text);
      terms.filter(function (t) { return t.length > 1 && !/^(amp|quot|lt|gt|#?\d+;?)$/.test(t); }).forEach(function (t) { h = h.replace(new RegExp('(' + rxEsc(esc(t)) + ')', 'gi'), '<mark>$1</mark>'); });
      return h;
    };
    var score = function (d, terms) {
      var t = d.t.toLowerCase(), a = (d.a || '').toLowerCase(), x = d.x.toLowerCase(), sc = W[d.k] || 0;
      for (var i = 0; i < terms.length; i++) {
        var w = terms[i], wb = new RegExp('\\b' + rxEsc(w));
        if (t.indexOf(w) < 0 && a.indexOf(w) < 0 && x.indexOf(w) < 0) return -1;
        if (wb.test(t)) sc += 10; else if (t.indexOf(w) >= 0) sc += 5;
        if (wb.test(a)) sc += 4;
        var n = x.split(w).length - 1; sc += Math.min(n, 6);
      }
      return sc;
    };
    var run = function () {
      var terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      if (!terms.length || !idx) { out.innerHTML = ''; return; }
      var hits = [];
      idx.forEach(function (d) { var sc = score(d, terms); if (sc >= 0) hits.push({ d: d, s: sc }); });
      hits.sort(function (a, b) { return b.s - a.s; });
      var html = '';
      ORDER.forEach(function (k) {
        var g = hits.filter(function (h) { return h.d.k === k; });
        if (!g.length) return;
        html += '<li class="rgroup"><h2>' + NAMES[k] + ' <span class="muted">' + g.length + '</span></h2></li>';
        html += g.slice(0, k === 'Book' || k === 'Branch' ? 30 : 15).map(function (h) {
          var d = h.d, s = d.x, at = -1;
          terms.forEach(function (t) { var i = s.toLowerCase().indexOf(t); if (at < 0 && i >= 0) at = i; });
          var a0 = at >= 0 ? Math.max(0, at - 70) : 0, a1 = at >= 0 ? at + 130 : 160;
          if (a0) { var sp = s.indexOf(' ', a0); if (sp > 0 && sp < at) a0 = sp + 1; }  // start and end on whole words
          if (a1 < s.length) { var sp2 = s.lastIndexOf(' ', a1); if (sp2 > a0) a1 = sp2; }
          var snip = (a0 ? '…' : '') + (a1 < s.length ? s.slice(a0, a1).replace(/[\s,;:]+$/, '') + '…' : s.slice(a0));
          return '<li><a href="' + esc(d.u) + '">' + mark(d.t, terms) + '</a>' + (d.a && k !== 'Branch' ? ' <span class="k">' + esc(d.a) + '</span>' : '') +
            (s ? '<br><span class="muted">' + mark(snip, terms) + '</span>' : '') + '</li>';
        }).join('');
      });
      out.innerHTML = html || '<li class="muted">Nothing found. Try another word.</li>';
    };
    fetch('search.json').then(function (r) { return r.json(); }).then(function (d) { idx = d; var p = new URLSearchParams(location.search).get('q'); if (p) q.value = p; run(); });
    q.addEventListener('input', run);
  }

  /* ---------- page citations land on the passage; margin sparks ---------- */
  var showPage = function () {
    var m = /^#p(\d+)$/.exec(location.hash); if (!m) return;
    var pg = document.getElementById('p' + m[1]); if (!pg) return;
    var para = pg.closest('p, h3') || pg.parentNode;
    document.querySelectorAll('.page-hit').forEach(function (x) { x.classList.remove('page-hit'); });
    para.classList.add('page-hit');
    para.setAttribute('tabindex', '-1');
    setTimeout(function () { para.scrollIntoView({ block: 'center' }); try { para.focus({ preventScroll: true }); } catch (e) {} }, 60);
  };
  showPage(); window.addEventListener('hashchange', showPage);
  var wideQ = window.matchMedia ? matchMedia('(min-width: 1240px)') : null;
  var setMargins = function () { var w = wideQ && wideQ.matches; document.querySelectorAll('.mspark details').forEach(function (d) { if (w) d.setAttribute('open', ''); else d.removeAttribute('open'); }); };
  if (document.querySelector('.mspark')) { setMargins(); if (wideQ && wideQ.addEventListener) wideQ.addEventListener('change', setMargins); }

  /* ---------- chapter reader: text size + listen ---------- */
  var art = document.querySelector('.chaptertext');
  if (art) {
    var fs = parseFloat(get('kt-fs') || '1');
    art.style.setProperty('--fs', fs);
    document.querySelectorAll('[data-size]').forEach(function (b) {
      b.addEventListener('click', function () { fs = Math.min(1.6, Math.max(0.8, fs + 0.1 * +b.getAttribute('data-size'))); art.style.setProperty('--fs', fs); set('kt-fs', String(fs)); });
    });
    var lb = document.querySelector('.listen');
    if (!('speechSynthesis' in window)) { if (lb) lb.hidden = true; }
    else if (lb) {
      var paras = Array.prototype.slice.call(art.querySelectorAll('p,h3')).filter(function (p) { return !p.closest('.mspark, .scan-notes'); }), at = 0, playing = false;
      var stop = function () { playing = false; speechSynthesis.cancel(); lb.textContent = '▶ Listen'; lb.setAttribute('aria-pressed', 'false'); paras.forEach(function (p) { p.classList.remove('speaking'); }); };
      var speak = function () {
        if (!playing || at >= paras.length) { stop(); return; }
        paras.forEach(function (p) { p.classList.remove('speaking'); });
        var p = paras[at]; p.classList.add('speaking');
        var u = new SpeechSynthesisUtterance(p.textContent); u.rate = 0.95;
        u.onend = function () { at++; speak(); };
        speechSynthesis.speak(u);
      };
      lb.addEventListener('click', function () {
        if (playing) { stop(); return; }
        playing = true; lb.textContent = '■ Stop'; lb.setAttribute('aria-pressed', 'true');
        var top = window.scrollY; at = Math.max(0, paras.findIndex(function (p) { return p.getBoundingClientRect().top + window.scrollY >= top; }));
        speak();
      });
      window.addEventListener('pagehide', stop);
    }
  }
})();
