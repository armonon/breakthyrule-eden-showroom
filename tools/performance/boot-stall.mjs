// node tools/performance/boot-stall.mjs <url>/showroom.html [runs=2] [secs=12]
// A first visit: a fresh browser profile (no shader cache) opens Eden. Reports when it says it is ready, and how long
// the page was frozen in the seconds after that, when a visitor is trying to take the first steps.
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const [url = 'http://127.0.0.1:8779/showroom.html', runs = 2, secs = 12] = process.argv.slice(2);
for (let i = 0; i < +runs; i++) {
  const p = await openPage({ width: 1440, height: 810, deviceScaleFactor: 2, flags: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  try {
    await p.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__long=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__long.push([e.startTime,e.duration]);}).observe({type:'longtask',buffered:true});
      window.__url=[0,0];const c=URL.createObjectURL.bind(URL);URL.createObjectURL=b=>{const t=performance.now(),r=c(b);__url[0]++;__url[1]+=performance.now()-t;return r;};
      (function w(){const l=document.getElementById('loading');if(window.breakThyRuleShowroom?.getState?.()?.ready&&(!l||l.hidden)){window.__ready=performance.now();return;}setTimeout(w,20);})();` });
    await p.goto(url); let ready = null; for (let k = 0; k < 600 && !ready; k++) { await sleep(250); ready = await p.evaluate('window.__ready||null').catch(() => null); }
    await sleep(+secs * 1000);
    const r = await p.evaluate(`(()=>{const L=__long.filter(e=>e[0]+e[1]>__ready&&e[0]<__ready+${+secs * 1000}).map(e=>Math.min(e[1],e[0]+e[1]-__ready));return {readyS:+(__ready/1000).toFixed(1),frozenMs:Math.round(L.reduce((a,b)=>a+b,0)),longest:Math.round(Math.max(0,...L)),over200:L.filter(x=>x>200).length,objectURLs:__url[0],objectURLms:Math.round(__url[1])};})()`);
    console.log(JSON.stringify(r), p.problems.slice(0, 3).join(' | '));
  } finally { await p.close(); }
}
process.exit(0);
