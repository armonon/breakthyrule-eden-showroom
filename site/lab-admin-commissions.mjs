// Studio dashboard · Commissions: Make-your-garment requests from the Garment Lab (Form Studio patterns).
// Staff open a request, see its 3D preview and pattern, download a 1:1 pattern (SVG, millimetres) and the Form
// project, quote a price and move it through its statuses. Nothing here charges the customer.
const STATUSES = [['new', 'New'], ['reviewing', 'Reviewing'], ['quoted', 'Quoted'], ['accepted', 'Accepted'], ['declined', 'Declined'], ['in-production', 'In production'], ['shipped', 'Shipped']];
const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); for (const k of kids.flat()) if (k != null && k !== false) n.append(k); return n; };
const money = c => c == null ? '—' : '$' + (c / 100).toFixed(2);
const label = id => STATUSES.find(s => s[0] === id)?.[1] || id;
let engine = null;
const loadEngine = () => engine ||= import('/site/form/form-fabric.mjs?v=2').catch(() => null);

/** A pattern sheet: every piece's sewing line at 1:1 in millimetres, with its name, cut count, seam allowance and grainline. */
export async function patternSvg(project) {
  const F = await loadEngine(), pad = 40;
  const outline = p => { try { return F ? F.patternOutline(p).points : p.points; } catch { return p.points; } };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const pieces = project.pieces.map(p => { const pts = outline(p).map(q => ({ x: q.x + p.position.x, y: -(q.y + p.position.y) })); for (const q of pts) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } return { p, pts }; });
  const w = Math.ceil(x1 - x0 + pad * 2), hgt = Math.ceil(y1 - y0 + pad * 2), esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const body = pieces.map(({ p, pts }) => {
    const d = pts.map((q, i) => (i ? 'L' : 'M') + (q.x - x0 + pad).toFixed(1) + ' ' + (q.y - y0 + pad).toFixed(1)).join(' ') + ' Z';
    const cx = pts.reduce((a, q) => a + q.x, 0) / pts.length - x0 + pad, cy = pts.reduce((a, q) => a + q.y, 0) / pts.length - y0 + pad;
    return `<g><path d="${d}" fill="none" stroke="#000" stroke-width="0.6"/>`
      + `<text x="${cx.toFixed(1)}" y="${cy.toFixed(1)}" font-family="Arial" font-size="14" text-anchor="middle">${esc(p.name)} · cut ${p.cutQuantity || 1}${p.mirror ? ' (mirrored pair)' : ''} · add ${p.seamAllowance ?? 10} mm seam allowance</text>`
      + `<line x1="${cx.toFixed(1)}" y1="${(cy + 24).toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(cy + 124).toFixed(1)}" stroke="#000" stroke-width="0.6" marker-end="url(#g)" marker-start="url(#g)"/></g>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${hgt}mm" viewBox="0 0 ${w} ${hgt}">\n<title>${esc(project.name)} — Break Thy Rule commission pattern (1:1, millimetres; sewing lines, seam allowance not included)</title>\n<defs><marker id="g" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z"/></marker></defs>\n<rect x="${pad}" y="${pad / 3}" width="100" height="6" fill="#000"/><text x="${pad + 106}" y="${pad / 3 + 6}" font-family="Arial" font-size="10">100 mm — check your print scale</text>\n${body}\n</svg>\n`;
}
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type })); const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function mountCommissions({ api, list, detail }) {
  async function load() {
    list.replaceChildren(h('tr', {}, h('td', { colSpan: 6, className: 'fine', textContent: 'Loading…' })));
    try {
      const rows = await api('commissions');
      list.replaceChildren(...(rows.length ? rows.map(c => {
        const open = h('button', { type: 'button', className: 'link', textContent: c.id }); open.onclick = () => show(c.id);
        return h('tr', {}, h('td', {}, open), h('td', { textContent: `${c.customer.name} · ${c.customer.email}` }), h('td', { textContent: `${c.garment.name || c.garment.kind} · ${c.garment.pieces} pieces` }),
          h('td', { textContent: c.size || '—' }), h('td', { textContent: label(c.status) + (c.quote ? ' · ' + money(c.quote.cents) : '') }), h('td', { textContent: new Date(c.createdAt).toLocaleDateString() }));
      }) : [h('tr', {}, h('td', { colSpan: 6, className: 'fine', textContent: 'No commission requests yet. They arrive from Make your garment in the Lab.' }))]));
    } catch (err) { list.replaceChildren(h('tr', {}, h('td', { colSpan: 6, className: 'lab-error', textContent: err.message }))); }
  }
  async function show(id) {
    detail.hidden = false; detail.replaceChildren(h('p', { className: 'fine', textContent: 'Opening ' + id + '…' }));
    let c; try { c = await api('commissions/' + encodeURIComponent(id)); } catch (err) { detail.replaceChildren(h('p', { className: 'lab-error', textContent: err.message })); return; }
    let project = null; try { project = JSON.parse(c.project); } catch {}
    const svgBox = h('div', { className: 'commission-pattern' });
    if (project) patternSvg(project).then(svg => { svgBox.innerHTML = svg.replace(/^<\?xml[^>]*>\s*/, ''); const el = svgBox.querySelector('svg'); el.removeAttribute('width'); el.removeAttribute('height'); });
    const status = h('select', { ariaLabel: 'Status' }, ...STATUSES.map(([v, t]) => h('option', { value: v, textContent: t, selected: v === c.status })));
    const quote = h('input', { type: 'number', min: 0, step: 1, placeholder: 'Quote in dollars', value: c.quote ? c.quote.cents / 100 : '', ariaLabel: 'Quote in dollars' });
    const quoteNote = h('input', { placeholder: 'What the quote covers', maxLength: 600, value: c.quote?.note || '', ariaLabel: 'Quote note' });
    const note = h('textarea', { rows: 2, maxLength: 1500, placeholder: 'Internal note', ariaLabel: 'Internal note' });
    const msg = h('p', { className: 'fine', role: 'status' }), save = h('button', { type: 'submit', className: 'solid', textContent: 'Save' });
    const form = h('form', { className: 'commission-form' }, h('label', {}, 'Status ', status), h('label', {}, 'Quote $ ', quote), quoteNote, note, save, msg);
    form.onsubmit = async e => {
      e.preventDefault(); save.disabled = true; msg.textContent = 'Saving…';
      try {
        const body = { status: status.value }; if (quote.value !== '') { body.quoteCents = Math.round(Number(quote.value) * 100); body.quoteNote = quoteNote.value; } if (note.value.trim()) body.note = note.value.trim();
        await api('commissions/' + encodeURIComponent(id), body); msg.textContent = 'Saved.'; load(); show(id);
      } catch (err) { msg.textContent = err.message; save.disabled = false; }
    };
    const files = h('div', { className: 'commission-files' });
    if (project) {
      const svgBtn = h('button', { type: 'button', className: 'ghost', textContent: 'Download pattern (SVG, 1:1)' }); svgBtn.onclick = async () => download(id + '-pattern.svg', await patternSvg(project), 'image/svg+xml');
      const jsonBtn = h('button', { type: 'button', className: 'ghost', textContent: 'Download Form Studio project' }); jsonBtn.onclick = () => download(id + '.form-garment.json', c.project, 'application/json');
      files.append(svgBtn, jsonBtn);
    }
    const fabric = project?.fabric;
    detail.replaceChildren(
      h('div', { className: 'commission-head' }, h('h3', { textContent: `${c.id} · ${c.garment.name || c.garment.kind}` }), h('button', { type: 'button', className: 'link', textContent: 'Close', onclick: () => { detail.hidden = true; } })),
      h('div', { className: 'commission-body' },
        c.preview ? h('img', { src: c.preview, alt: '3D preview of the customer’s garment', className: 'commission-preview' }) : null,
        svgBox,
        h('dl', { className: 'commission-spec' },
          ...[['Customer', `${c.customer.name} · ${c.customer.email}${c.customer.phone ? ' · ' + c.customer.phone : ''}`], ['Size', c.size || '—'], ['Shown on', ({ yours: 'Their own Eden model', random: 'A random model', standard: 'Studio fit model', solo: 'Garment only' })[c.model] || c.model || '—'],
            ['Fabric', fabric ? `${fabric.name} · ${fabric.color}` : (c.fabric || '—')], ['Pattern', `${c.garment.pieces} pieces · ${c.garment.seams} seams · ${c.garment.graphics} graphics`],
            ['Customer note', c.note || '—'], ['Received', new Date(c.createdAt).toLocaleString()], ['Quote', c.quote ? `${money(c.quote.cents)}${c.quote.note ? ' — ' + c.quote.note : ''}` : 'Not quoted yet']]
            .flatMap(([k, v]) => [h('dt', { textContent: k }), h('dd', { textContent: v })]),
          ...(c.notes || []).flatMap(n => [h('dt', { textContent: 'Note · ' + new Date(n.at).toLocaleDateString() }), h('dd', { textContent: `${n.text}${n.by ? ' — ' + n.by : ''}` })]))),
      files, form);
    detail.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  return { load, show };
}
