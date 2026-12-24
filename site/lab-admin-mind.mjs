// Studio: the shelves the archive would like to open (tools/mind/night.mjs proposes them; the Library opens one the night
// after a yes here). The answer goes to /api/mind with the studio's own sign-in.
const h = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.filter(child => child != null)); return node; };
export function mountMind({ list, note, token }) {
  async function load() {
    note.textContent = 'Loading…';
    try {
      const state = await (await fetch('/site/data/mind/state.json', { cache: 'no-cache' })).json(), said = await fetch('/api/mind', { cache: 'no-store' }).then(answer => answer.json()).catch(() => ({ decisions: {} }));
      const shelves = state.shelves.filter(item => item.status !== 'thin'); note.textContent = shelves.length ? `Last read on ${new Date(state.at).toLocaleString()}.` : 'No new shelf to decide on.';
      list.replaceChildren(...await Promise.all(shelves.map(item => row(item, said.decisions?.[item.id]))));
    } catch { note.textContent = 'This could not be loaded. Try again in a moment.'; }
  }
  async function row(item, decided) {
    const books = await fetch(`/site/data/mind/shelves/${item.id}.json`).then(answer => answer.ok ? answer.json() : []).catch(() => []);
    const status = h('td', { textContent: item.status === 'open' ? 'Open' : item.status === 'declined' ? 'Declined' : decided === 'yes' ? 'Opens tonight' : decided === 'no' ? 'Dropped tonight' : 'Waiting for you' });
    const decide = async (yes, button) => { button.disabled = true; try { const answer = await fetch('/api/mind', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token() }, body: JSON.stringify({ kind: 'decide', id: item.id, yes }) }); if (!answer.ok) throw new Error((await answer.json().catch(() => ({}))).error); status.textContent = yes ? 'Opens tonight' : 'Dropped tonight'; } catch (error) { note.textContent = error.message || 'That was not saved. Try again.'; } button.disabled = false; };
    const act = (label, yes) => { const button = h('button', { type: 'button', className: yes ? 'solid' : 'link', textContent: label }); button.onclick = () => decide(yes, button); return button; };
    return h('tr', {}, h('td', {}, h('strong', { textContent: item.title }), h('p', { className: 'fine', textContent: item.why })), h('td', {}, h('details', {}, h('summary', { textContent: `${item.n} books` }), h('ul', {}, ...books.map(([id, title, author, year]) => h('li', {}, h('a', { href: 'https://archive.org/details/' + encodeURIComponent(id), target: '_blank', rel: 'noopener', textContent: title }), ` ${[author, year].filter(Boolean).join(', ')}`))))), status, h('td', {}, ...(item.status === 'waiting' ? [act('Open this shelf', true), ' ', act('No', false)] : [])));
  }
  return { load };
}
