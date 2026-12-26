/* The bitmap apple on the public pages, whenever something loads (look: /loading-apple.css).
   btrApple(el)        puts a small one in front of a waiting line ("Loading…"). It is part of the line, so it goes as soon as the
                       line says something else; a line that does not end in … is left alone. Call it right after setting the text.
   btrApple.over(el)   one in the middle of a box; returns the function that takes it away.
   btrApple.image(img) the same over a picture until it has loaded.
   A link to another of our pages that takes longer than a moment shows a large one over the page until the next page comes. */
(() => {
  'use strict';
  if (window.btrApple) return;
  const make = kind => { const apple = document.createElement('span'); apple.className = 'btr-apple ' + kind; apple.setAttribute('aria-hidden', 'true'); apple.append(document.createElement('i')); return apple; };
  const btrApple = window.btrApple = el => {
    if (!el || el.querySelector('.btr-apple')) return el;
    if (/…\s*$/.test(el.textContent)) el.prepend(make('tiny'));
    return el;
  };
  btrApple.over = (el, wait = 160) => {
    if (!el) return () => {};
    let apple = null;
    const timer = setTimeout(() => { if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; el.append(apple = make('over')); }, wait);
    return () => { clearTimeout(timer); apple?.remove(); apple = null; };
  };
  const waits = new WeakMap();
  btrApple.image = img => {
    waits.get(img)?.();
    if (!img.getAttribute('src') || img.complete) return;
    const clear = btrApple.over(img.parentElement), done = () => { clear(); img.removeEventListener('load', done); img.removeEventListener('error', done); waits.delete(img); };
    waits.set(img, done); img.addEventListener('load', done); img.addEventListener('error', done);
  };

  // Between pages.
  let timer = 0, screen = null, end = 0;
  const off = () => { clearTimeout(timer); clearTimeout(end); screen?.remove(); screen = null; };
  btrApple.turning = (after = 220) => {
    off();
    timer = setTimeout(() => { screen = document.createElement('div'); screen.className = 'btr-turning'; screen.append(make('')); document.body.append(screen); end = setTimeout(off, 12000); }, after);
  };
  addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.target && link.target !== '_self' || link.hasAttribute('download')) return;
    const to = new URL(link.href, location.href);
    if (to.origin !== location.origin || to.pathname === location.pathname && to.search === location.search) return;
    if (/\.(?!html?$)[a-z0-9]{2,5}$/i.test(to.pathname) || to.pathname.startsWith('/api/')) return; // a file, not a page
    btrApple.turning();
  });
  addEventListener('pageshow', off); addEventListener('pagehide', off);
  document.addEventListener('visibilitychange', () => { if (document.hidden) off(); });

  // Lines that were already waiting before this script came.
  const sweep = () => document.querySelectorAll('[role=status],.viewer-status,.passport>.fine,#order-title,#topic-matches').forEach(btrApple);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sweep, { once: true }); else sweep();
})();
