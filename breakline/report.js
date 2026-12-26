// BREAKLINE part: telling the player what happened (page only; reads the simulation's events, changes nothing in it).
//   - a kill line under the crosshair (who you dropped, with what; assists)
//   - a death recap: everyone who hurt you this round, with what, for how much, what they had left, what you did to them
//   - the scoreboard (hold Tab): column heads, who is standing, what your mates hold, the rounds so far
//   - the launch bay card: this round's guns and what lies on the pads
//   - the end screen: your own match, awards for everyone, and a record kept between matches (breakline-record-v1)
import { MEDALS } from './rules.js?v=e9317c6e00de';
const RECORD_KEY = 'breakline-record-v1';
const HOW = { melee: 'MELEE', back: 'BACKSTAB', pound: 'SLAM', charge: 'CHARGE', frag: 'FRAG', '': 'HIT' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function install(ctx) {
  const { game, hooks, $, TEAM, WEAPONS, settings } = ctx;
  const how = k => WEAPONS[k]?.name || HOW[k] || String(k || 'HIT').toUpperCase();
  const css = f => TEAM[f.team].css;
  const el = (id, parent = $('hud')) => { const d = document.createElement('div'); if (id) d.id = id; parent.append(d); return d; };

  // ---------------------------------------------------------------- what is counted
  // Per fighter for the match: shots, shots that landed, head kills, damage by weapon, medals, rounds lived through.
  let tally = new Map(), ledger = new Map(), dealt = new Map(), hp = new Map(), rounds = [], myMedals = {};
  const of = f => { let t = tally.get(f); if (!t) { t = { shots: 0, landed: 0, heads: 0, byWeapon: {}, frags: 0, lived: 0, firsts: 0, taken: 0 }; tally.set(f, t); } return t; };
  hooks.on('match', () => { tally = new Map(); rounds = []; myMedals = {}; });
  hooks.on('round', () => { ledger = new Map(); dealt = new Map(); hp = new Map(); firstKill = false; hideRecap(); });
  hooks.on('fire', (f, w, W, landed) => { const t = of(f); t.shots++; if (landed) t.landed++; });
  hooks.on('hit', (o, by, info) => {
    if (!by || by === o) return;
    const full = ctx.rules().shield + ctx.rules().health, now = Math.max(0, o.shield) + Math.max(0, o.health), prev = hp.get(o) ?? full; hp.set(o, now);
    const amount = prev > now ? prev - now : Math.min(info.amount || 0, full), t = of(by);   // what it really took off, not the overkill t.byWeapon[info.weapon || info.kind || ''] = (t.byWeapon[info.weapon || info.kind || ''] || 0) + amount; of(o).taken += amount;
    if (o === game.me) { let l = ledger.get(by); if (!l) ledger.set(by, l = { dmg: 0, hits: 0, with: new Set(), head: false }); l.dmg += amount; l.hits++; l.with.add(info.weapon || info.kind || ''); l.head ||= !!info.head; }
    if (by === game.me) dealt.set(o, (dealt.get(o) || 0) + amount);
  });
  let firstKill = false;
  hooks.on('died', (o, by, info = {}) => {
    if (by && by !== o) { const t = of(by); if (info.head) t.heads++; if (info.kind === 'frag' || info.weapon === 'frag') t.frags++; if (!firstKill) { firstKill = true; t.firsts++; } }
    const me = game.me;
    if (by === me && o !== me) killLine('kill', o, info);
    else if (o !== me && o.team !== me.team && (dealt.get(o) || 0) >= 25) killLine('assist', o, info);
    if (o === me) showRecap(by, info);
  });
  hooks.on('medal', (f, key) => { if (f === game.me) myMedals[key] = (myMedals[key] || 0) + 1; });
  hooks.on('roundEnd', (winner, why) => {
    for (const f of game.fighters) if (f.alive) of(f).lived++;
    rounds.push({ winner, why: /^TIME/.test(why || '') ? 'time' : /FLAG/.test(why || '') ? 'flag' : 'wipe', text: why || '' });
  });

  // ---------------------------------------------------------------- kill line
  const line = el('killline'); let lineT = 0;
  function killLine(kind, o, info) {
    const tag = info.head ? ' · HEADSHOT' : '';
    line.innerHTML = kind === 'kill' ? `<small>DROPPED</small><b style="color:${css(o)}">${esc(o.name)}</b><em>${how(info.weapon || info.kind)}${tag}</em>` : `<small>ASSIST</small><b style="color:${css(o)}">${esc(o.name)}</b><em>${Math.round(dealt.get(o) || 0)} DAMAGE</em>`;
    line.className = kind; void line.offsetWidth; line.className = kind + ' show';
    clearTimeout(lineT); lineT = setTimeout(() => { line.className = kind; }, 2200);
  }

  // ---------------------------------------------------------------- death recap
  const recap = el('recap'); let recapT = 0;
  function hideRecap() { recap.className = ''; clearTimeout(recapT); }
  function showRecap(by, info) {
    const rows = [...ledger.entries()].sort((a, b) => b[1].dmg - a[1].dmg).slice(0, 4).map(([f, l]) => {
      const left = f.alive ? `${ctx.rules().shield ? Math.ceil(f.shield) + ' SHIELD · ' : ''}${Math.ceil(f.health)} HEALTH LEFT` : 'DOWN';
      const mine = Math.round(dealt.get(f) || 0);
      return `<div class="row${f === by ? ' killer' : ''}"><b style="color:${css(f)}">${esc(f.name)}</b><span class="dmg">${Math.round(l.dmg)}</span><span class="hits">${l.hits} hit${l.hits > 1 ? 's' : ''} · ${[...l.with].map(how).join(', ')}${l.head ? ' · head' : ''}</span><span class="left">${left}${mine ? ` · you dealt ${mine}` : ''}</span></div>`;
    }).join('');
    const total = [...dealt.values()].reduce((a, b) => a + b, 0);
    recap.innerHTML = `<h4>${by && by !== game.me ? `${esc(by.name)} · ${how(info.weapon || info.kind)}${info.head ? ' · HEADSHOT' : ''}` : 'OUT'}</h4>${rows || ''}<p>YOU DEALT ${Math.round(total)} THIS ${ctx.rules().ffa ? 'LIFE' : 'ROUND'}${game.me.roundKills ? ` · ${game.me.roundKills} KILL${game.me.roundKills > 1 ? 'S' : ''}` : ''}</p>`;
    recap.className = 'show'; clearTimeout(recapT); recapT = setTimeout(hideRecap, 9000);
  }

  hooks.on('figure', (kind, f) => { if (kind === 'revive' && f === game.me) hideRecap(); });
  hooks.on('back', f => { if (f === game.me) { ledger = new Map(); dealt = new Map(); } hp.delete(f); dealt.delete(f); });   // free for all: a new life, a new account   // back on your feet (the range)

  // ---------------------------------------------------------------- scoreboard
  const acc = f => { const t = of(f); return t.shots ? Math.round(100 * t.landed / t.shots) : 0; };
  const roundPips = () => rounds.length ? `<div class="rounds">${rounds.map((r, i) => `<i class="${r.winner < 0 ? 'draw' : 't' + r.winner} ${r.why}" title="Round ${i + 1}: ${esc(r.text)}">${r.why === 'flag' ? '⚑' : r.why === 'time' ? '◷' : '✕'}</i>`).join('')}<span>ROUNDS · ✕ WIPE · ⚑ FLAG · ◷ TIME</span></div>` : '';
  ctx.boardHTML = (final = false) => {
    const me = game.me, R = ctx.rules();
    if (R.ffa) {   // everybody in one table, two columns of eight
      const all = game.ranking(), half = Math.ceil(all.length / 2), col = (list, from) => `<div class="team ffa"><div class="row head"><span>PLAYER</span><span>K</span><span>D</span><span>DMG</span><span>ACC</span></div>`
        + list.map((f, i) => `<div class="row${f === me ? ' me' : ''}${f.alive || final ? '' : ' dead'}"><span><i class="st">${from + i + 1}</i>${esc(f.name)}</span><span>${f.kills}</span><span>${f.deaths}</span><span>${Math.round(f.damage)}</span><span>${acc(f)}%</span></div>`).join('') + '</div>';
      return col(all.slice(0, half), 0) + col(all.slice(half), half);
    }
    const team = t => {
      const list = game.fighters.filter(f => f.team === t).sort((a, b) => b.kills - a.kills || b.damage - a.damage);
      return `<div class="team t${t}"><h3 style="color:${TEAM[t].css}">${TEAM[t].name} <span>${game.score[t]}<small>/${R.toWin}</small></span></h3>`
        + `<div class="row head"><span>PLAYER</span><span>K</span><span>D</span><span>DMG</span><span>ACC</span><span>⚑</span></div>`
        + list.map(f => {
          const w = f.weapons[f.slot], gun = !final && f.alive && f.team === me.team ? (f.flag ? 'FLAG' : WEAPONS[w?.kind]?.name || '') : '';
          return `<div class="row${f === me ? ' me' : ''}${f.alive || final ? '' : ' dead'}"><span><i class="st">${final ? '' : f.alive ? (f.flag ? '⚑' : '●') : '✕'}</i>${esc(f.name)}${gun ? `<em>${gun}</em>` : ''}</span><span>${f.kills}</span><span>${f.deaths}</span><span>${Math.round(f.damage)}</span><span>${acc(f)}%</span><span>${f.caps}</span></div>`;
        }).join('') + '</div>';
    };
    return team(0) + team(1) + roundPips();
  };

  // ---------------------------------------------------------------- launch bay card
  const bay = el('bay'); let bayKey = '';
  hooks.on('round', n => {
    const me = game.me, kit = me.weapons.map(w => WEAPONS[w.kind]).filter(Boolean);
    const pads = [...new Set(game.pickups.filter(p => WEAPONS[p.kind]).map(p => p.kind))].sort((a, b) => (WEAPONS[b].power ? 1 : 0) - (WEAPONS[a].power ? 1 : 0));
    bay.innerHTML = `<small>${ctx.rules().ffa ? 'FREE FOR ALL' : `ROUND ${n}`} · YOUR KIT</small><div class="kit">${kit.map(W => `<b>${W.name}<i>${W.role}</i></b>`).join('')}</div>`
      + (pads.length ? `<small>ON THE PADS</small><div class="pads">${pads.map(k => `<b class="${WEAPONS[k].power ? 'power' : ''}">${WEAPONS[k].name}<i>${WEAPONS[k].role}</i></b>`).join('')}</div>` : '');
  });
  hooks.on('frame', () => { const k = game.phase === 'intro' && !window.breaklineNet?.building ? 'show' : ''; if (k !== bayKey) bay.className = bayKey = k; });

  // ---------------------------------------------------------------- pad markers
  // For the first seconds of a round (and always on the range) the gun pads are marked in the world, power guns in gold.
  const marks = Array.from({ length: 4 }, () => { const d = el('', $('hud')); d.className = 'padgun'; d.innerHTML = '<b>◇</b><span></span>'; return d; });
  const v = new ctx.THREE.Vector3();
  hooks.on('frame', () => {
    const me = game.me, on = me?.alive && !me.launch && game.phase === 'live' && (game.practice || game.liveFor?.() < 12); let n = 0;
    if (on) for (const p of game.pickups) {
      if (n >= marks.length) break; if (!p.ready || p.dropped || !WEAPONS[p.kind]) continue;
      const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < 3) continue;
      v.set(p.x, p.y + 1.5, p.z).project(ctx.camera); if (v.z > 1 || Math.abs(v.x) > .96 || Math.abs(v.y) > .9) continue;
      const m = marks[n++];
      ctx.put(m, 'transform', `translate(${((v.x * .5 + .5) * innerWidth) | 0}px,${((-v.y * .5 + .5) * innerHeight) | 0}px)`);
      ctx.put(m.lastChild, 'text', `${WEAPONS[p.kind].name} ${d | 0}m`); ctx.put(m, 'class', WEAPONS[p.kind].power ? 'padgun show power' : 'padgun show');
    }
    for (; n < marks.length; n++) ctx.put(marks[n], 'class', 'padgun');
  });

  // ---------------------------------------------------------------- the end screen and the record
  const load = () => { try { return Object.assign({ matches: 0, wins: 0, streak: 0, bestStreak: 0, bestKills: 0, bestDamage: 0, kills: 0, medals: {} }, JSON.parse(localStorage.getItem(RECORD_KEY) || '{}')); } catch { return { matches: 0, wins: 0, streak: 0, bestStreak: 0, bestKills: 0, bestDamage: 0, kills: 0, medals: {} }; } };
  const save = r => { try { localStorage.setItem(RECORD_KEY, JSON.stringify(r)); } catch { } };
  const AWARDS = [
    ['SHARPEST', f => of(f).shots >= 12 ? acc(f) : -1, v => `${v}% of shots landed`],
    ['HEAD HUNTER', f => of(f).heads, v => `${v} headshot kill${v > 1 ? 's' : ''}`],
    ['FLAG BEARER', f => f.caps, v => `${v} flag${v > 1 ? 's' : ''} carried home`],
    ['SURVIVOR', f => ctx.rules().ffa ? 0 : of(f).lived, v => `stood at the end of ${v} round${v > 1 ? 's' : ''}`],
    ['OPENER', f => ctx.rules().ffa ? 0 : of(f).firsts, v => `first kill in ${v} round${v > 1 ? 's' : ''}`],
    ['GRENADIER', f => of(f).frags, v => `${v} grenade kill${v > 1 ? 's' : ''}`],
    ['IRON WALL', f => Math.round(of(f).taken), v => `soaked ${v} damage`],
  ];
  let box = null, note = null;
  const recordLine = r => r.matches ? `${r.matches} MATCH${r.matches > 1 ? 'ES' : ''} · ${r.wins} WON · BEST RUN ${r.bestStreak} · MOST KILLS ${r.bestKills}` : '';
  hooks.on('matchEnd', won => {
    const me = game.me, t = of(me), r = load(), news = [];
    r.matches++; if (won) { r.wins++; r.streak++; } else r.streak = 0;
    if (r.streak > r.bestStreak) { r.bestStreak = r.streak; if (r.streak > 1) news.push(`${r.streak} WINS IN A ROW`); }
    if (me.kills > r.bestKills) { if (r.bestKills) news.push(`${me.kills} KILLS · YOUR BEST`); r.bestKills = me.kills; }
    if (me.damage > r.bestDamage) { if (r.bestDamage) news.push(`${Math.round(me.damage)} DAMAGE · YOUR BEST`); r.bestDamage = Math.round(me.damage); }
    r.kills += me.kills; for (const [k, n] of Object.entries(myMedals)) r.medals[k] = (r.medals[k] || 0) + n;
    save(r);
    if (!box) { box = document.createElement('div'); box.id = 'over-you'; $('over-board').after(box); }
    const best = Object.entries(t.byWeapon).sort((a, b) => b[1] - a[1])[0];
    const medals = Object.entries(myMedals).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `<i>${MEDALS[k] || k.toUpperCase()}${n > 1 ? ` ×${n}` : ''}</i>`).join('');
    const taken = new Set(), awards = [];
    for (const [name, score, say] of AWARDS) {
      const f = [...game.fighters].filter(x => !taken.has(x)).sort((a, b) => score(b) - score(a))[0], v = f ? score(f) : 0;
      if (f && v > 0) { taken.add(f); awards.push(`<li><small>${name}</small><b style="color:${css(f)}">${esc(f.name)}</b><span>${say(v)}</span></li>`); }
      if (awards.length >= 4) break;
    }
    box.innerHTML = `<div class="you"><small>YOUR MATCH</small><div class="nums"><b>${me.kills}<i>KILLS</i></b><b>${me.deaths}<i>DEATHS</i></b><b>${Math.round(me.damage)}<i>DAMAGE</i></b><b>${acc(me)}%<i>ACCURACY</i></b><b>${t.heads}<i>HEADSHOTS</i></b><b>${t.lived}<i>ROUNDS LIVED</i></b></div>`
      + `${best && best[1] > 0 ? `<p>BEST WITH ${how(best[0])} · ${Math.round(best[1])} DAMAGE</p>` : ''}${medals ? `<div class="medals">${medals}</div>` : ''}${news.length ? `<p class="news">${news.join(' · ')}</p>` : ''}</div>`
      + (awards.length ? `<ul class="awards">${awards.join('')}</ul>` : '') + `<p class="record">${recordLine(r)}</p>`;
    $('over-board').innerHTML = ctx.boardHTML(true);
    showRecord();
  });
  function showRecord() {
    if (!note) { note = document.createElement('p'); note.id = 'menu-record'; note.className = 'note'; $('play').before(note); }
    note.textContent = recordLine(load());
  }
  showRecord();

  ctx.report = { tally: f => of(f || game.me), ledger: () => [...ledger].map(([f, l]) => [f.name, Math.round(l.dmg), l.hits]), rounds: () => rounds, record: load, medals: () => myMedals, settings };
}
