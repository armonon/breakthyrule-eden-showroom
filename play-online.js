'use strict';
// One MULTIPLAYER button, the same in every game (Eden, Free World, Beyond Eden, BREAKLINE). Every game opens on its
// own (alone, from the static site); online play is a choice made from the in-game menu, never automatic.
// Pressing MULTIPLAYER on the static site checks the game host (/play-status, a no-cors fetch that follows netlify.toml's
// redirect to the host's /deployment.js: it fails only when the host can't be reached, and never runs the host's
// script here) and then goes to the same game there (/play, /play-free, /play-expedition, /play-breakline), carrying
// the page's ?options. A page the host serves itself (deployment mode 'local') is already online: go() says so and
// returns 'here', and a game that can join from the page (BREAKLINE) does that instead.
// window.btrMultiplayer: .online(), .reachable(), .go(game, say, search), .toast(text), .label(game), .note(game), .paths.
// (This file used to pop a "back online" card in the static Eden; that offer is now the menu's MULTIPLAYER entry.)
// SOLO_ONLY: the owner's switch. While true, the public site offers no online play at all: this file defines
// window.btrSolo = true instead of window.btrMultiplayer, hides every online button ([data-multiplayer] and the few named
// below) and Eden's garden chat, and the games say nothing about playing with others. To bring multiplayer back, set it
// to false and point the /play addresses in netlify.toml at the game host again (docs/MULTIPLAYER-HOSTING.md).
// A page the game host serves itself is not affected.
const SOLO_ONLY = true;
(() => {
  if (SOLO_ONLY && window.showroomDeployment?.mode !== 'local') {
    window.btrSolo = true;
    const style = document.createElement('style');
    style.textContent = '[data-multiplayer],#multiplayer,#mp,#fw-online,#social-launcher,#social-panel,.chat-touch,#night-chat-form,#night-chat [data-filter="public"]{display:none!important}';
    document.head.append(style);
    const chat = document.getElementById('social-launcher'); if (chat) chat.hidden = true; // Eden's menus skip a hidden original
    return;
  }
  const paths = { eden: '/play', free: '/play-free', beyond: '/play-expedition', breakline: '/play-breakline' };
  const NOTES = {
    eden: 'Play in the shared garden with everyone who\'s in',
    free: 'Build and break the land together with friends',
    beyond: 'Explore Nu Apple with whoever else is in',
    breakline: 'Quick join or a room code, on the game server',
  };
  const HERE = {
    eden: 'You\'re online now, in the shared garden.',
    free: 'You\'re online now: this land is shared.',
    beyond: 'You\'re online now with whoever else is in.',
    breakline: 'This page is on the game server.',
  };
  const UNREACHABLE = 'The game server can\'t be reached right now, so you stay here and play alone. Try again in a while.';
  const online = () => window.showroomDeployment?.mode === 'local';
  async function reachable() {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 6000);
    try {
      const r = await fetch('/play-status?t=' + Date.now(), { mode: 'no-cors', cache: 'no-store', credentials: 'omit', signal: stop.signal });
      // Opaque: the redirect to the host was followed and it answered. A same-origin 404 means there is no host link here.
      return r.type === 'opaque' || r.ok;
    } catch { return false; } finally { clearTimeout(timer); }
  }
  let card = null, cardTimer = 0;
  function toast(text, bad = false) {
    if (!card) {
      card = document.createElement('div'); card.id = 'play-online'; card.setAttribute('role', 'status');
      const style = document.createElement('style');
      style.textContent = '#play-online{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483000;max-width:min(440px,calc(100vw - 24px));padding:10px 14px;border:1px solid #e9d9a866;border-radius:6px;background:#0b0b0bee;color:#f1e4bd;font:13px/1.35 Georgia,serif;text-align:center;box-shadow:0 6px 18px #0008;pointer-events:none}#play-online.bad{border-color:#ff9a7a88;color:#ffd2c2}';
      document.head.append(style);
    }
    card.textContent = text; card.classList.toggle('bad', !!bad);
    // Inside an open modal dialog, so the card sits above its backdrop.
    (document.querySelector('dialog[open]') || document.body).append(card);
    clearTimeout(cardTimer); cardTimer = setTimeout(() => card.remove(), 6000);
  }
  let busy = false;
  async function go(game, say, search = location.search) {
    const tell = say || toast;
    if (online()) { tell(HERE[game] || HERE.eden); return 'here'; }
    if (busy) return 'busy';
    busy = true; tell('Finding the game server…');
    try {
      if (await reachable()) { location.assign((paths[game] || paths.eden) + search); return 'going'; }
      tell(UNREACHABLE, true); return 'unreachable';
    } finally { busy = false; }
  }
  window.btrMultiplayer = {
    paths, online, reachable, go, toast,
    label: () => (online() ? 'Multiplayer · online now' : 'Multiplayer'),
    note: game => (online() ? HERE[game] || HERE.eden : NOTES[game] || NOTES.eden),
  };
  // Kept for old console habits: check() tells whether the host answers.
  window.edenOnlineCheck = { check: () => reachable().then(ok => (toast(ok ? 'The game server is up: Multiplayer is in the menu.' : UNREACHABLE, !ok), ok)) };
})();
