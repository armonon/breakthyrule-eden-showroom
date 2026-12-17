'use strict';
// Eden is multiplayer only (showroom-start.html sends everyone to the game host through /play). This static copy of the
// game is the fallback while the host is down, so it keeps asking: once /play-status answers, a card offers the way
// back to the shared garden. The check is a no-cors fetch that follows the redirect to the host's /deployment.js:
// it fails only when the host can't be reached, and it never runs the host's script on this page.
// Not on the host itself (deployment mode other than 'preview'). ?onlinecheck=0 turns it off.
(() => {
  const params = new URLSearchParams(location.search);
  if (params.get('onlinecheck') === '0' || window.showroomDeployment?.mode !== 'preview') return;
  let timer = 0, shown = false, tries = 0;
  async function check() {
    timer = 0;
    if (shown) return;
    if (document.hidden) { timer = setTimeout(check, 15000); return; }
    tries++;
    try {
      await fetch('/play-status?t=' + Date.now(), { mode: 'no-cors', cache: 'no-store', credentials: 'omit' });
      show();
    } catch {
      timer = setTimeout(check, Math.min(180000, 45000 + tries * 15000));
    }
  }
  function show() {
    shown = true;
    const card = document.createElement('div');
    card.id = 'play-online';
    card.setAttribute('role', 'status');
    card.innerHTML = '<span>The shared garden is back online.</span><a href="/play">Play online</a><button type="button" aria-label="Dismiss">×</button>';
    card.querySelector('a').href = '/play' + location.search;
    card.querySelector('button').onclick = () => card.remove();
    const style = document.createElement('style');
    style.textContent = '#play-online{position:fixed;left:16px;bottom:16px;z-index:60;display:flex;align-items:center;gap:12px;padding:10px 10px 10px 14px;border:1px solid #e9d9a866;border-radius:4px;background:#0b0b0be6;color:#f1e4bd;font:13px/1.3 Georgia,serif;box-shadow:0 6px 18px #0008}#play-online a{padding:7px 12px;border-radius:3px;background:#e6c76a;color:#14110a;font:700 11px/1 "Courier New",monospace;letter-spacing:.14em;text-transform:uppercase;text-decoration:none}#play-online button{width:28px;height:28px;border:0;background:transparent;color:#f1e4bd;font:18px/1 Arial,sans-serif;cursor:pointer}';
    document.head.append(style);
    document.body.append(card);
  }
  const start = () => { timer = setTimeout(check, 20000); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
  window.edenOnlineCheck = { check: () => { clearTimeout(timer); return check(); }, show };
})();
