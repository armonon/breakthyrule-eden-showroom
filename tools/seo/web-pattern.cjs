// The pattern files are drawn at 1:1 in millimetres, with lines half a millimetre thick: right on paper, invisible in a picture
// 90 times smaller. For the guide pages: thicker lines, only the pieces' names, larger, and no print-scale box.
module.exports = svg => svg.replace(/<g id="test-square"[\s\S]*?<\/g>\s*/, '').replace(/stroke-width="(\.\d+)"/g, (_, w) => `stroke-width="${(Number(w) * 6).toFixed(1)}"`)
  .replace(/stroke-dasharray="([\d. ]+)"/g, (_, d) => `stroke-dasharray="${d.trim().split(/\s+/).map(n => +(n * 3).toFixed(1)).join(' ')}"`)
  .replace(/<text([^>]*)>([^<]*)<\/text>/g, (all, a, t) => /font-weight="bold"/.test(a) ? `<text${a.replace(/font-size="[^"]*"/, 'font-size="24"')}>${t}</text>` : '');
