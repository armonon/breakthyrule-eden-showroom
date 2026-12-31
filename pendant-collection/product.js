import { frames } from './frames.mjs?v=2';
import { METAL_COLORS } from '../labkit/product-options.mjs';
import './transparent-spin.js?v=site-audit-1';

const byId = id => document.getElementById(id);
const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
};

function loadPlayerStyles() {
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(link =>
    new URL(link.href, location.href).pathname === '/pendant-collection/transparent-spin.css')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/pendant-collection/transparent-spin.css?v=1';
  document.head.append(link);
}

function showMessage(viewer, title, message) {
  document.title=title+' | Break Thy Rule';
  byId('name').textContent = title;
  byId('price').textContent = '';
  byId('description').textContent = message;
  const status = element('p', 'pendant-product-status', title);
  status.setAttribute('role', 'status');
  viewer.replaceChildren(status);
  viewer.style.removeProperty('min-height');
}

export async function renderPendantProduct(slug) {
  const viewer = byId('viewer');
  if (!viewer) return false;
  // Hold the viewer's height while the necklace loads, so the details below don't jump up and back down.
  viewer.style.setProperty('min-height', Math.round(viewer.getBoundingClientRect().height) + 'px', 'important');
  document.body.classList.add('pendant-product');
  viewer.classList.remove('viewer', 'card-media');
  viewer.classList.add('pendant-product-viewer');
  viewer.removeAttribute('tabindex');
  viewer.removeAttribute('aria-label');
  for (const id of ['numeral', 'chapter', 'tagline', 'model-note']) byId(id).textContent = '';
  byId('thumbs').hidden = true;
  byId('showcase')?.closest('section')?.remove();
  const buy = byId('buy');
  buy.textContent = 'Back to necklaces';
  buy.href = '/?nocover=1#necklaces';
  buy.removeAttribute('target');
  buy.removeAttribute('rel');
  buy.parentElement.querySelector('a[href="/showroom"]')?.remove();
  const loading = element('p', 'pendant-product-status', 'Loading necklace…');
  loading.setAttribute('role', 'status');
  viewer.replaceChildren(loading); window.btrApple?.(loading);

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    showMessage(viewer, 'Product not found', 'This necklace is not in the collection.');
    return false;
  }

  let item;
  try {
    const response = await fetch('/pendant-collection/catalog.json?v=names-3');
    if (!response.ok) throw new Error('Catalog unavailable');
    const items = await response.json();
    if (!Array.isArray(items)) throw new Error('Invalid catalog');
    item = items.find(candidate => candidate.slug === slug);
  } catch {
    showMessage(viewer, 'Necklace unavailable', 'The collection could not load. Please try again or return to the collection.');
    return false;
  }
  if (!item) {
    showMessage(viewer, 'Product not found', 'This necklace is not in the collection.');
    return false;
  }

  loadPlayerStyles();
  document.title=item.name+' | Break Thy Rule';
  byId('name').textContent = item.name;
  if(!document.body.dataset.productStudio) byId('price').textContent = new Intl.NumberFormat('en-US', {
    style: 'currency', currency: item.currency, maximumFractionDigits: 0
  }).format(item.price) + ' ' + item.currency;
  const includes = Array.isArray(item.priceIncludes) ? item.priceIncludes : [];
  byId('description').textContent = includes.length
    ? 'Includes ' + includes.join(' and ') + '.'
    : '';
  if (Number.isFinite(item.widthMm) && Number.isFinite(item.heightMm)) {
    byId('model-note').textContent = 'Pendant dimensions: ' + item.widthMm + ' × ' + item.heightMm + ' mm.';
  }

  const stage = element('div', 'pendant-product-stage');
  stage.dataset.view = 'full';
  const views = element('div', 'pendant-product-views');
  views.setAttribute('role', 'group');
  views.setAttribute('aria-label', 'Choose necklace view');
  const buttons = new Map();
  // The film keeps the same vertical axis through a turn. Split at the
  // mounting ring, accounting for the letterbox above and below the artwork.
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('aria-hidden','true');
  svg.style.cssText='position:absolute;width:0;height:0;pointer-events:none';
  svg.innerHTML='<filter id="necklace-finish" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">'+
    '<feColorMatrix in="SourceGraphic" type="matrix" result="chain"/>'+
    '<feColorMatrix in="SourceGraphic" type="matrix" result="pendant"/>'+
    '<feMerge><feMergeNode in="chain"/><feMergeNode in="pendant"/></feMerge></filter>';
  document.body.append(svg);
  const [chain,pendant]=svg.querySelectorAll('feColorMatrix');
  const identity=[1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0];
  function matrix(hex,plastic=false){
    if(!hex)return identity;
    // A softer contrast curve for colored plastic, with neutral highlights.
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
    return rgb.flatMap(c=>{
      const gain=plastic?.75*c+.12:1.35*c;
      return [.3*gain,.59*gain,.11*gain,0,c*(plastic?.29:.04)];
    }).concat([0,0,0,1,0]);
  }
  let frame,colors;
  function finish(){
    const dye=viewer.dataset.pendantColor;
    const metal=matrix(METAL_COLORS[viewer.dataset.metal]?.hex);
    const target=[metal,dye?matrix(dye,true):metal],from=colors;
    cancelAnimationFrame(frame);
    const start=performance.now();
    function draw(now){
      const t=!from||matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,Math.max(0,(now-start)/210));
      const mix=t*t*(3-2*t);
      colors=target.map((m,i)=>m.map((v,j)=>from?from[i][j]+(v-from[i][j])*mix:v));
      chain.setAttribute('values',colors[0].join(' '));
      pendant.setAttribute('values',colors[1].join(' '));
      if(t<1)frame=requestAnimationFrame(draw);
    }
    draw(start);
  }
  function align(){
    const player=stage.firstElementChild;
    if(!player||!player.clientHeight)return;
    const full=stage.dataset.view==='full',ratio=(full?640:1220)/900;
    const height=Math.min(player.clientHeight,player.clientWidth/ratio);
    const bands=frames[slug][full?0:1];
    const edge=f=>Math.round(player.clientHeight/2+(f-.5)*height);
    const filter=chain.parentElement;
    while(pendant.nextSibling)pendant.nextSibling.remove();
    // Overlapping rectangles keep the center of the chain silver while
    // allowing the sides of tall designs to rise above the hanging point.
    const boxes=bands.map(([,y],i)=>{
      const half=bands[i+1]?Math.round(bands[i+1][0]*height):player.clientWidth/2;
      return `<feFlood result="band${i}" x="${player.clientWidth/2-half}" y="0" width="${half*2}" height="${edge(y)}"/>`;
    });
    filter.insertAdjacentHTML('beforeend',boxes.join('')+
      '<feMerge result="silverArea">'+boxes.map((_,i)=>`<feMergeNode in="band${i}"/>`).join('')+'</feMerge>'+
      '<feComposite in="chain" in2="silverArea" operator="in" result="links"/>'+
      '<feComposite in="pendant" in2="silverArea" operator="out" result="art"/>'+
      '<feMerge><feMergeNode in="links"/><feMergeNode in="art"/></feMerge>');
  }
  const observer=new ResizeObserver(align);
  viewer.addEventListener('btr:pendant-color',finish);
  finish();
  let revision=0;
  async function render(view) {
    const ticket=++revision;
    const switching=!!stage.firstElementChild;
    const poster=new Image();
    poster.src=`${item.media}${item.slug}-${view === 'full' ? 'hung' : 'close'}-poster.webp`;
    if(switching){
      if(view===stage.dataset.view)return;
      // Keep the current frame visible during the fetch. A later tap wins.
      await poster.decode().catch(()=>{});
      if(ticket!==revision)return;
    }
    stage.dataset.view = view;
    for (const [name, button] of buttons) button.setAttribute('aria-pressed', String(name === view));
    const player = document.createElement('transparent-spin');
    player.setAttribute('src', `${item.media}${item.slug}-${view === 'full' ? 'hung' : 'close'}-packed.mp4`);
    player.setAttribute('poster',poster.src);
    player.setAttribute('width', view === 'full' ? '640' : '1220');
    player.setAttribute('height', '900');
    player.setAttribute('label', item.name + (view === 'full' ? ' necklace with chain' : ' pendant detail'));
    player.setAttribute('autoplay', '');
    observer.disconnect();
    stage.replaceChildren(player);
    if(switching&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
      player.animate([{opacity:.5,transform:'scale(.98)'},{opacity:1,transform:'scale(1)'}],{duration:200,easing:'ease-out'});
    observer.observe(player);
    align();
  }
  for (const [view, label] of [['full', 'Full necklace'], ['detail', 'Pendant detail']]) {
    const button = element('button', 'ghost', label);
    button.type = 'button';
    button.addEventListener('click', () => render(view));
    buttons.set(view, button);
    views.append(button);
  }
  viewer.replaceChildren(stage, views);
  render('full');
  viewer.style.removeProperty('min-height');
  return true;
}
