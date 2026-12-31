/* Opening the site lands on the splash (site/splash.js) every time.
   A fresh opening is a visit that did not come from another page of this site: a typed address, a bookmark, a new
   tab, a search result, a shared link, or a reload of one of those. Back/Forward and moving between our own pages
   never show it again. Deep pages send a fresh opening here with ?then=<the page> (site/shared-header.js), and the
   splash then offers "Continue to the page you opened", so shared links still arrive where they point.
   ?nocover skips it. Sets window.btrLanding = { splash, then } for arrival.js and the splash. */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  // The old cover had an About of its own at /?about; that is a page now.
  if (params.has('about')) { location.replace('/about'); return; }
  const nav = window.performance?.getEntriesByType?.('navigation')?.[0]?.type;
  let fromSite = false;
  try { fromSite = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch {}
  const robot = /bot|crawl|spider|slurp|lighthouse|preview/i.test(navigator.userAgent || '');
  // Only a path on this site, never the home page itself.
  let then = null;
  try {
    const raw = params.get('then');
    if (raw && raw.startsWith('/') && !raw.startsWith('//')) {
      const url = new URL(raw, location.origin);
      // "/.//other.site" is a path here whose pathname, "//other.site", would be read as another site when followed.
      if (url.origin === location.origin && !url.pathname.startsWith('//') && !/^\/(index\.html)?$/.test(url.pathname)) then = url.pathname + url.search + url.hash;
    }
  } catch {}
  const fresh = nav !== 'back_forward' && !fromSite && window.top === window && !robot;
  const splash = !params.has('nocover') && (!!then || fresh);
  if (splash) {
    // Land at the top: no remembered scroll spot from an earlier visit.
    try { history.scrollRestoration = 'manual'; } catch {}
    if (!location.hash) addEventListener('load', () => scrollTo(0, 0), { once: true });
  }
  window.btrLanding = { splash, then };
})();
