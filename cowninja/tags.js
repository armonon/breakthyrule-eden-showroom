// Names over the cows: the few nearest you, and any cow on a rope wherever she is, with the seconds she has left.
import * as THREE from 'three/webgpu';
import { temperOf } from '/cowninja/names.js';

export function createTags({ root, camera, herd, world }) {
  const host = document.createElement('div'); host.className = 'cn-tags'; root.appendChild(host);
  const pool = [], v = new THREE.Vector3(); let list = [], pickedAt = -9;
  const tag = i => pool[i] ||= (() => { const el = document.createElement('div'), name = document.createElement('b'), note = document.createElement('i'); el.className = 'cn-tag'; el.hidden = true; el.append(name, note); host.append(el); return { el, name, note }; })();
  const put = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  function update({ actor, roped = [], width, height, time, live, reach = 9, most = 4 }) {
    if (time - pickedAt > .25 || !live) { pickedAt = time; const d = c => Math.hypot(c.p.x - actor.x, c.p.z - actor.z);
      list = !live ? [] : herd.cows.filter(c => (c.state === 'free' || c.state === 'penned') && d(c) < reach && !world.sightBlocked(actor.x, actor.z, c.p.x, c.p.z)).sort((a, b) => d(a) - d(b)).slice(0, most); }
    let n = 0; const used = [];
    const show = (c, hot, text) => {
      v.set(c.p.x + Math.sin(c.yaw) * .9, 1.95 * temperOf(c).scale, c.p.z - Math.cos(c.yaw) * .9).project(camera); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) return;
      const px = (v.x * .5 + .5) * width, py = (-v.y * .5 + .5) * height; if (!hot && used.some(u => Math.abs(u[0] - px) < 86 && Math.abs(u[1] - py) < 32)) return; used.push([px, py]);   // never one over another
      const t = tag(n++); t.el.hidden = false; t.el.dataset.hot = hot ? '1' : '0'; put(t.name, c.name); put(t.note, text);
      t.el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
    };
    if (live) { for (const r of roped) show(r.cow, true, `${Math.ceil(r.eta)} s`); for (const c of list) if (c.state !== 'led') show(c, false, temperOf(c).label); }
    for (let i = n; i < pool.length; i++) pool[i].el.hidden = true;
  }
  return { update };
}
