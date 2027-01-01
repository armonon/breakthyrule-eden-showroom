'use strict';
/* The home page's second helping. What a visitor can use at once (menu, bag, splash, gallery, pictures) runs first;
   the 3D engine and everything that needs it stands in index.html as <script type="text/x-later" src="…"> (a module also
   carries data-module) and is fetched only once the page is ready, then run in the order written there.
   window.btrLater resolves when the last of them has run. A script that waits for DOMContentLoaded without looking at
   readyState must run straight away when window.btrLater exists (btr-belts/home.js, accessory-collection/integration.js). */
(() => {
  let done; window.btrLater = new Promise(ok => { done = ok; });
  const go = () => {
    const tags = [...document.querySelectorAll('script[type="text/x-later"]')];
    // The modules behind these modules, listed by tools/release/speed.mjs, so they are not found one after another.
    let names = []; try { names = JSON.parse(document.getElementById('later-modules')?.textContent || '[]'); } catch {}
    for (const href of names) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href }));
    let left = tags.length; const one = () => { if (!--left) done(); }; if (!left) done();
    for (const tag of tags) {
      const s = document.createElement('script'); if (tag.hasAttribute('data-module')) s.type = 'module';
      s.async = false; s.onload = s.onerror = one; s.src = tag.src; document.head.append(s);
    }
  };
  // This file is deferred, so the page is read. Before `load`, which then waits for these as it always did.
  document.addEventListener('DOMContentLoaded', go, { once: true });
})();
