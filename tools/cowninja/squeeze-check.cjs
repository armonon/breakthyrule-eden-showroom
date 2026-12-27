// How good and how quick the packed pictures are (cowninja/squeeze-worker.js): packs real ones, has the graphics card read them
// back and compares. node tools/cowninja/squeeze-check.cjs <url>
const { chromium } = require('playwright'), url = process.argv[2] || 'http://localhost:8123';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  try {
    const p = await b.newPage(); await p.goto(url + '/assets/cowninja/CREDITS.txt'); await p.evaluate(async () => { const s = await (await fetch('/cowninja/squeeze-worker.js')).text(); (0, eval)(s + ';window.squeeze=squeeze'); });
    const cases = [['tex/ground/brown_mud_leaves_01-diff.webp', 'bc7', 1, 33], ['tex/ground/brown_mud_leaves_01-diff.webp', 'bc1', 1, 27], ['tex/ground/brown_mud_leaves_01-diff.webp', 'etc', 1, 25], ['tex/ground/gravel_floor_02-nor.webp', 'bc5', 0, 36], ['tex/ground/gravel_floor_02-nor.webp', 'eac', 0, 35], ['alpha', 'bc7', 1, 30], ['alpha', 'etca', 1, 24]];
    for (const [file, kind, srgb, least] of cases) {
      const r = await p.evaluate(async ([file, kind, srgb]) => {
        let img; if (file === 'alpha') { const c = new OffscreenCanvas(256, 256), g = c.getContext('2d'); for (let i = 0; i < 300; i++) { g.fillStyle = `rgb(${40 + i % 90},${90 + i % 120},${30 + i % 50})`; g.beginPath(); g.ellipse(i * 37 % 256, i * 91 % 256, 14, 5, i, 0, 7); g.fill(); } img = await createImageBitmap(c); } else img = await createImageBitmap(await (await fetch('/assets/cowninja/' + file)).blob());
        const S = 256, c = new OffscreenCanvas(S, S), g = c.getContext('2d'); g.drawImage(img, 0, 0, S, S); const want = g.getImageData(0, 0, S, S).data; const same = await createImageBitmap(c);
        const t = performance.now(), out = squeeze({ image: same, width: S, height: S, srgb: !!srgb, cutout: true, formats: { plain: kind, alpha: kind } }), ms = performance.now() - t;
        const gl = document.createElement('canvas').getContext('webgl2'), E = n => gl.getExtension(n) || {}, F = { bc7: E('EXT_texture_compression_bptc').COMPRESSED_RGBA_BPTC_UNORM_EXT, bc1: E('WEBGL_compressed_texture_s3tc').COMPRESSED_RGB_S3TC_DXT1_EXT, bc5: E('EXT_texture_compression_rgtc').COMPRESSED_RED_GREEN_RGTC2_EXT, etc: E('WEBGL_compressed_texture_etc').COMPRESSED_RGB8_ETC2, etca: E('WEBGL_compressed_texture_etc').COMPRESSED_RGBA8_ETC2_EAC, eac: E('WEBGL_compressed_texture_etc').COMPRESSED_RG11_EAC }[kind]; if (!F) return 'not here';
        const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0,1);}'], [gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform sampler2D t;out vec4 o;void main(){o=texelFetch(t,ivec2(gl_FragCoord.xy),0);}']]) { const s2 = gl.createShader(k); gl.shaderSource(s2, s); gl.compileShader(s2); gl.attachShader(pr, s2); } gl.linkProgram(pr); gl.useProgram(pr);
        const rb = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, rb); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, S, S); gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer()); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, rb, 0); gl.viewport(0, 0, S, S);
        const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.compressedTexImage2D(gl.TEXTURE_2D, 0, F, S, S, 0, out.mips[0].data); gl.drawArrays(gl.TRIANGLES, 0, 3); const got = new Uint8Array(S * S * 4); gl.readPixels(0, 0, S, S, gl.RGBA, gl.UNSIGNED_BYTE, got);
        const ch = kind === 'bc5' || kind === 'eac' ? 2 : 3, al = kind === 'etca' || file === 'alpha'; let e = 0, n = 0, ea = 0; for (let i = 0; i < got.length; i += 4) { if (al) ea += (got[i + 3] - want[i + 3]) ** 2; if (!al || want[i + 3] > 200) for (let k = 0; k < ch; k++) { e += (got[i + k] - want[i + k]) ** 2; n++; } }
        return { db: +(10 * Math.log10(65025 / (e / n))).toFixed(1), alpha: al ? +(10 * Math.log10(65025 / (ea / S / S))).toFixed(1) : undefined, ms: +ms.toFixed(0), err: gl.getError(), mips: out.mips.length };
      }, [file, kind, srgb]);
      const ok = r.db >= least && !r.err && (r.alpha ?? 99) > 24; bad += !ok; console.log(ok ? 'ok ' : 'BAD', kind, file, JSON.stringify(r));
    }
  } finally { await b.close(); } process.exit(bad ? 1 : 0);
})();
