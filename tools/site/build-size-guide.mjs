#!/usr/bin/env node
// Writes the supplier size charts into size-guide.html itself, between the two marker comments, so the page
// arrives with them and nothing below jumps when a script adds them. Run by tools/ship.sh; run it after
// changing labkit/sizing.mjs. site/size-guide.mjs still draws them if the page has none.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHAKA_CHARTS, GARMENT_CHART_IDS } from '../../labkit/sizing.mjs';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../size-guide.html');
const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const NAMES = { tee: 'Tees', hoodie: 'Hoodies', crewneck: 'Crewnecks', sweatpants: 'Sweatpants', longsleeve: 'Long sleeves', shorts: 'Sweat shorts' };
const byId = new Map(SHAKA_CHARTS.map(chart => [chart.id, chart]));

export function chartsHTML() {
  let out = '';
  for (const [garment, ids] of Object.entries(GARMENT_CHART_IDS)) {
    out += `<section id="${esc(garment)}" class="size-guide-section"><h2>${esc(NAMES[garment] || garment)}</h2>`;
    for (const id of ids) {
      const chart = byId.get(id);
      out += `<div class="size-chart-scroll" tabindex="0" role="region" aria-label="${esc(chart.title)} measurements"><table><caption>${esc(chart.title)} · inches</caption>`
        + `<thead><tr><th scope="col">Measurement</th>${chart.sizes.map(s => `<th scope="col">${esc(s)}</th>`).join('')}</tr></thead>`
        + `<tbody>${chart.rows.map(r => `<tr><th scope="row">${esc(r.label)}</th>${r.values.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
        + `<p class="fine"><a href="${esc(chart.source)}" target="_blank" rel="noopener">Shaka Wear source and measuring instructions ↗</a></p>`;
      if (chart.note) out += `<p class="fine">${esc(chart.note)}</p>`;
    }
    out += '</section>\n';
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = fs.readFileSync(file, 'utf8');
  const next = html.replace(/(<div id="supplier-charts">)[\s\S]*?(<\/div><!--\/supplier-charts-->)/, (_, a, b) => `${a}<!--made by tools/site/build-size-guide.mjs-->\n${chartsHTML()}${b}`);
  if (next === html && !/<!--\/supplier-charts-->/.test(html)) { console.error('size-guide.html has no supplier-charts markers'); process.exit(1); }
  if (next !== html) fs.writeFileSync(file, next);
  console.log(next !== html ? 'size-guide.html: charts written' : 'size-guide.html: charts already current');
}
