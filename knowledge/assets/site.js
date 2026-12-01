(function () {
  'use strict';
  var KEY = 'kt-adult', root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var base = document.body.getAttribute('data-root') || './';

  /* ---------- 18+ mode ---------- */
  var toggle = document.querySelector('.adult-toggle'), gate = document.getElementById('gate');
  function loadSlots() {
    document.querySelectorAll('.adult-slot').forEach(function (slot) {
      var body = slot.querySelector('.adult-body');
      if (body.dataset.loaded) return;
      body.dataset.loaded = '1';
      fetch(slot.getAttribute('data-adult-src')).then(function (r) { if (!r.ok) throw 0; return r.text(); })
        .then(function (t) { body.innerHTML = t; })
        .catch(function () { body.innerHTML = '<p class="muted">The 18+ analysis could not be loaded. If you opened this file directly from disk, run it through a local web server.</p>'; delete body.dataset.loaded; });
    });
  }
  function apply(on) {
    root.classList.toggle('adult', on);
    if (toggle) { toggle.setAttribute('aria-pressed', on ? 'true' : 'false'); toggle.querySelector('.lbl').textContent = on ? '18+ on' : '18+ mode'; }
    if (on) loadSlots();
    else document.querySelectorAll('.adult-body').forEach(function (b) { b.innerHTML = ''; delete b.dataset.loaded; });
  }
  function askOn() {
    if (gate && gate.showModal) {
      gate.returnValue = '';
      gate.showModal();
      gate.addEventListener('close', function once() {
        gate.removeEventListener('close', once);
        if (gate.returnValue === 'yes') { set(KEY, '1'); apply(true); }
      });
    } else if (window.confirm('18+ mode adds frank analysis of sex, drugs, violence, religion and other adult subjects. Are you 18 or older?')) { set(KEY, '1'); apply(true); }
  }
  if (toggle) toggle.addEventListener('click', function () { if (root.classList.contains('adult')) { set(KEY, null); apply(false); } else askOn(); });
  document.addEventListener('click', function (e) { if (e.target.closest('.adult-open')) askOn(); });
  apply(get(KEY) === '1');

  /* ---------- spark of the day ---------- */
  var sbox = document.getElementById('spark');
  if (sbox) {
    var sparks = JSON.parse(sbox.getAttribute('data-sparks') || '[]');
    var day = Math.floor(Date.now() / 864e5), i = sparks.length ? day % sparks.length : 0;
    var show = function () { var s = sparks[i]; if (!s) return; sbox.innerHTML = '<b>' + esc(s.t) + '</b>' + esc(s.h) + ' <a href="' + esc(s.u) + '">— ' + esc(s.b) + '</a>'; };
    show();
    document.getElementById('nextSpark').addEventListener('click', function () { i = Math.floor(Math.random() * sparks.length); show(); });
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
    var run = function () {
      var terms = q.value.toLowerCase().split(/\s+/).filter(Boolean);
      if (!terms.length || !idx) { out.innerHTML = ''; return; }
      var hits = idx.filter(function (d) { var s = (d.t + ' ' + d.x).toLowerCase(); return terms.every(function (t) { return s.indexOf(t) >= 0; }); });
      hits.sort(function (a, b) { var o = { Book: 0, Branch: 1, Chapter: 2, Spark: 3 }; return o[a.k] - o[b.k]; });
      out.innerHTML = hits.slice(0, 60).map(function (d) {
        var s = d.x, at = s.toLowerCase().indexOf(terms[0]), snip = at >= 0 ? s.slice(Math.max(0, at - 70), at + 130) : s.slice(0, 160);
        return '<li><span class="k">' + d.k + '</span><a href="' + esc(d.u) + '">' + esc(d.t) + '</a>' + (snip ? '<br><span class="muted">…' + esc(snip) + '…</span>' : '') + '</li>';
      }).join('') || '<li class="muted">Nothing found. Try another word.</li>';
    };
    fetch('search.json').then(function (r) { return r.json(); }).then(function (d) { idx = d; var p = new URLSearchParams(location.search).get('q'); if (p) q.value = p; run(); });
    q.addEventListener('input', run);
  }

  /* ---------- quiz ---------- */
  var qz = document.getElementById('quiz');
  if (qz) {
    var all = JSON.parse(qz.getAttribute('data-q')), authors = JSON.parse(qz.getAttribute('data-authors'));
    var shuffle = function (a) { for (var k = a.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = a[k]; a[k] = a[j]; a[j] = t; } return a; };
    var round = 0, score = 0, deck = shuffle(all.slice()).slice(0, 10);
    var ask = function () {
      if (round >= deck.length) {
        qz.innerHTML = '<p class="claim">You scored ' + score + ' out of ' + deck.length + '.</p><p>' + (score > 7 ? 'You know your shelves.' : 'Every claim links back to its book, so the next round is a reading list.') + '</p><button class="btn primary" id="again">Play again</button>';
        document.getElementById('again').onclick = function () { round = 0; score = 0; deck = shuffle(all.slice()).slice(0, 10); ask(); };
        return;
      }
      var c = deck[round], opts = shuffle(authors.filter(function (a) { return a !== c.a; })).slice(0, 3).concat([c.a]);
      shuffle(opts);
      qz.innerHTML = '<p class="muted">Round ' + (round + 1) + ' of ' + deck.length + ' · score ' + score + '</p><p class="claim">“' + esc(c.c) + '”</p><div class="opts">' +
        opts.map(function (o) { return '<button class="btn" data-a="' + esc(o) + '">' + esc(o) + '</button>'; }).join('') + '</div><div class="after"></div>';
      qz.querySelectorAll('.opts button').forEach(function (b) {
        b.onclick = function () {
          var ok = b.getAttribute('data-a') === c.a; if (ok) score++;
          qz.querySelectorAll('.opts button').forEach(function (x) { x.disabled = true; if (x.getAttribute('data-a') === c.a) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
          qz.querySelector('.after').innerHTML = '<p>' + (ok ? 'Right: ' : 'It was ') + '<a href="' + esc(c.u) + '">' + esc(c.a) + ', <i>' + esc(c.t) + '</i> (' + esc(c.y) + ')</a>.</p><button class="btn primary" id="next">Next</button>';
          document.getElementById('next').onclick = function () { round++; ask(); };
        };
      });
    };
    ask();
  }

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
      var paras = Array.prototype.slice.call(art.querySelectorAll('p,h3')), at = 0, playing = false;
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
