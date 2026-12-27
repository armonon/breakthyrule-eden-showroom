// Gallery: "See it in 3D" on a photographed piece that has been remade (site/recreations.mjs). Nothing 3D is fetched
// until somebody presses it. The photo's own viewer (site/gallery-wall.js) says which photo is open.
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Could not load ' + src)); document.head.append(s); });
let engine = null, open = null, showing = false, turn = 0;
const start = () => engine ||= (async () => {
  if (!window.THREE) await script('/assets/three.min.js?v=187');
  if (!window.showroomAssets) await script('/asset-loader.js?v=hung-1');
  if (!window.createGarmentViewer?.studio) await script('/site/garment-stage.js?v=studio-3');
  return import('/site/recreations.mjs?v=13');
})().catch(e => { engine = null; throw e; });

const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let ui = null;
function build(dialog) {
  if (ui?.dialog === dialog) return ui;
  const frame = dialog.querySelector('.frame'), foot = dialog.querySelector('footer');
  const toggle = h('button', { type: 'button', className: 'g3-toggle', textContent: 'See it in 3D' });
  const flip = h('button', { type: 'button', className: 'g3-flip', textContent: 'Back', hidden: true });
  const stage = h('div', { className: 'g3-stage', hidden: true, tabIndex: 0 }); stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', 'The piece in 3D. Drag, or use the arrow keys, to turn it.');
  const say = h('p', { className: 'g3-say' }); say.setAttribute('role', 'status');
  frame.append(stage); foot.prepend(h('div', { className: 'g3-bar' }, toggle, flip, say));
  ui = { dialog, frame, stage, toggle, flip, say, viewer: null, wearer: null, back: false };
  toggle.onclick = () => showing ? photo() : piece();
  flip.onclick = () => { ui.back = !ui.back; ui.viewer?.view(ui.back ? 'back' : 'front'); flip.textContent = ui.back ? 'Front' : 'Back'; };
  // Turning the piece is not a swipe to the next photo, nor a press on the backdrop, nor an arrow to the next photo.
  for (const type of ['touchstart', 'touchend', 'click']) stage.addEventListener(type, e => e.stopPropagation(), { passive: true });
  stage.addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) e.stopPropagation(); });
  dialog.addEventListener('close', () => { photo(); clear(); });
  return ui;
}
function clear() { ui.viewer?.destroy(); ui.viewer = ui.wearer = null; ui.stage.replaceChildren(); }
function photo() {
  turn++; showing = false; if (!ui) return;
  ui.wearer?.stop(); ui.viewer?.setVisible(false); ui.stage.hidden = true; ui.flip.hidden = true; ui.say.textContent = '';
  ui.dialog.classList.remove('is-3d'); ui.toggle.textContent = 'See it in 3D'; ui.toggle.disabled = false;
}
async function piece() {
  const my = ++turn, id = open; showing = true; ui.say.textContent = 'Loading…'; window.btrApple?.(ui.say); ui.toggle.textContent = 'See the photo';
  try {
    const { createWearer, recreations, LOOK } = await start(), [name, side = 'front'] = id.split(':'), item = (await recreations()).find(i => i.id === name);
    if (my !== turn) return; if (!item) throw new Error('No such piece');
    ui.stage.hidden = false; ui.dialog.classList.add('is-3d');
    if (!ui.viewer) { ui.viewer = window.createGarmentViewer(ui.stage, { ...LOOK, wheelZoom: true }); if (!ui.viewer) throw new Error('No 3D here'); ui.wearer = createWearer(ui.viewer); }
    ui.viewer.setVisible(true);
    if (!await ui.wearer.show(item) || my !== turn) return;
    ui.back = side === 'back'; ui.flip.textContent = ui.back ? 'Front' : 'Back'; ui.flip.hidden = false; ui.viewer.setZoom(ui.wearer.zoom(ui.stage.clientWidth, ui.stage.clientHeight)); ui.viewer.view(side);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !window.btrSoftwareGL?.()) ui.viewer.setAuto(true);
    ui.say.textContent = 'Drag to turn';
  } catch (e) { if (my !== turn) return; photo(); ui.say.textContent = '3D could not be shown on this device.'; }
}
window.addEventListener('btr:gallery-photo', e => {
  const { dialog, remade } = e.detail; if (!remade && !ui) return;
  build(dialog); const keep = showing && remade; if (keep && remade === open) return;
  open = remade; photo(); ui.toggle.hidden = !remade; if (keep) piece(); // stepping through pieces stays in 3D
});
window.btrGallery3D = { state: () => ({ open, showing, loaded: Boolean(ui?.viewer?.model()), say: ui?.say.textContent }) };
