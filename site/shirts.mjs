// The shirts someone made in the Lab, kept on this device for their bag in Eden (eden-bag.js), with a small picture.
// Buying or clearing the cart does not take them away.
const KEY = 'btr-locker-v1', MAX = 24;
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
export const madeByYou = c => c?.product === 'made' || (c?.product === 'garment' && c.artwork !== 'product-design');
export const shirt = id => read().find(s => s?.id === id) || null;
export function keepShirt(id, config, image = '', prints = null) {
  if (!id || !madeByYou(config)) return;
  const { thumb, ...rest } = config, old = shirt(id), list = [{ id, at: Date.now(), config: rest, image: image || thumb || old?.image || '', ...(prints ? { prints } : {}) }, ...read().filter(s => s?.id !== id)].slice(0, MAX);
  // Storage full: give up the oldest shirts before the new one.
  while (list.length) { try { localStorage.setItem(KEY, JSON.stringify(list)); return; } catch { list.pop(); } }
}
// The garment on the Lab's 3D stage, as a small picture. It has to be read in the same frame it is drawn.
export function stagePicture(viewer) {
  return new Promise(done => {
    if (!viewer?.onGraphicsFrame || !viewer.model?.()) return done('');
    const t = setTimeout(() => { off(); done(''); }, 700);
    const off = viewer.onGraphicsFrame(() => {
      off(); clearTimeout(t);
      try { const s = viewer.graphicsCanvas, c = document.createElement('canvas'), k = Math.min(s.width / 240, s.height / 300); c.width = 240; c.height = 300; c.getContext('2d').drawImage(s, (s.width - 240 * k) / 2, (s.height - 300 * k) / 2, 240 * k, 300 * k, 0, 0, 240, 300); done(c.toDataURL('image/webp', .8)); } catch { done(''); }
    });
    if (viewer.view) viewer.view('front'); else viewer.redraw();
  });
}
