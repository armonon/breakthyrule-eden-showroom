// Studio dashboard · Commissions: Make-your-garment requests from the Garment Lab (Form Studio patterns).
// Staff open a request, see its 3D preview and pattern, download a 1:1 pattern (SVG, millimetres) and the Form
// project, quote a price and move it through its statuses. Nothing here charges the customer.
const STATUSES = [['new', 'New'], ['reviewing', 'Reviewing'], ['quoted', 'Quoted'], ['accepted', 'Accepted'], ['declined', 'Declined'], ['in-production', 'In production'], ['shipped', 'Shipped']];
const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); for (const k of kids.flat()) if (k != null && k !== false) n.append(k); return n; };
const money = c => c == null ? '—' : '$' + (c / 100).toFixed(2);
const label = id => STATUSES.find(s => s[0] === id)?.[1] || id;
let engine = null;
const loadEngine = () => engine ||= import('/site/form/form-fabric.mjs?v=6').catch(() => null);

/** The production pattern sheet (site/lab-pattern-marks.mjs): the same file the customer downloads from Make. */
const marks = () => import('./lab-pattern-marks.mjs?v=11');
export async function patternSvg(project) { const F = await loadEngine(), M = await marks(); return M.patternSvg(F, project, { size: project.size || '' }); }
async function patternFile(project, kind) { const F = await loadEngine(), M = await marks(); return kind === 'dxf' ? M.patternDxf(F, project, { size: project.size || '' }) : M.patternPdf(F, project, { size: project.size || '', paper: kind, sheets: await import('./lab-techpack.mjs?v=6').then(async T => T.sheetsFor(project, await import('./lab-blocks.mjs?v=3'), project.size || '', { cloth: M.fabricNeeded(F, project) })).catch(() => []) }); }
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
    // Shown as a picture, never as markup: a customer's design must not be able to run anything in the studio.
    if (project) patternSvg(project).then(svg => {
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), img = h('img', { alt: 'Pattern sheet' });
      img.onload = img.onerror = () => URL.revokeObjectURL(url); img.src = url; svgBox.append(img);
    }).catch(() => { svgBox.textContent = 'The pattern could not be drawn.'; });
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
      const fileBtn = (label, kind, ext, type) => { const b = h('button', { type: 'button', className: 'ghost', textContent: label }); b.onclick = async () => download(id + '-pattern' + ext, await patternFile(project, kind), type); return b; };
      files.append(svgBtn, fileBtn('DXF (AAMA)', 'dxf', '.dxf', 'application/dxf'), fileBtn('PDF · A4 tiled', 'a4', '-a4.pdf', 'application/pdf'), fileBtn('PDF · plotter', 'a0', '-plotter.pdf', 'application/pdf'), jsonBtn);
    }
    const fabric = project?.fabric;
    // Fabric to buy: the pieces nested on 150 cm and 112 cm cloth, grain down the length.
    const need = h('dd', { textContent: project ? 'Working it out…' : '—' });
    if (project) Promise.all([loadEngine(), marks()]).then(([F, M]) => { need.textContent = [1500, 1120].map(w => M.fabricNeeded(F, project, w)).filter(Boolean).join(' · ') || '—'; }).catch(() => { need.textContent = '—'; });
    detail.replaceChildren(
      h('div', { className: 'commission-head' }, h('h3', { textContent: `${c.id} · ${c.garment.name || c.garment.kind}` }), h('button', { type: 'button', className: 'link', textContent: 'Close', onclick: () => { detail.hidden = true; } })),
      h('div', { className: 'commission-body' },
        c.preview ? h('img', { src: c.preview, alt: '3D preview of the customer’s garment', className: 'commission-preview' }) : null,
        svgBox,
        h('dl', { className: 'commission-spec' },
          ...[['Customer', `${c.customer.name} · ${c.customer.email}${c.customer.phone ? ' · ' + c.customer.phone : ''}`], ['Size', c.size || '—'], ['Shown on', ({ yours: 'Their own Eden model', random: 'A random model', standard: 'Studio fit model', solo: 'Garment only' })[c.model] || c.model || '—'],
            ['Fabric', fabric ? `${fabric.name} · ${fabric.color}` : (c.fabric || '—')], ['Pattern', `${c.garment.pieces} pieces · ${c.garment.seams} seams · ${c.garment.graphics} graphics`], ['Fabric needed', need],
            ['Customer note', c.note || '—'], ['Received', new Date(c.createdAt).toLocaleString()], ['Quote', c.quote ? `${money(c.quote.cents)}${c.quote.note ? ' — ' + c.quote.note : ''}` : 'Not quoted yet']]
            .flatMap(([k, v]) => [h('dt', { textContent: k }), typeof v === 'string' ? h('dd', { textContent: v }) : v]),
          ...(c.notes || []).flatMap(n => [h('dt', { textContent: 'Note · ' + new Date(n.at).toLocaleDateString() }), h('dd', { textContent: `${n.text}${n.by ? ' — ' + n.by : ''}` })]))),
      files, form);
    detail.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  return { load, show };
}
