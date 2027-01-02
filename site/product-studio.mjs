import { listing,prints } from './fw27-prints.mjs';
import { createGarmentGraphicsEditor } from '/site/garment-graphics-editor.mjs?v=6';
import { graphicBaseURL, prepareGraphicBase } from '/site/graphic-base.mjs?v=1';
import { offeringFor, FITS, COLORS, formatCents } from '/labkit/catalog.mjs';
import { garmentSizes, garmentSizeGuide } from '/labkit/sizing.mjs';
import { FW27_GRAPHICS, FW27_FIRST, FW27_TURN, FW27_KINDS, FW27_INKS } from '/labkit/fw27.mjs';
import { PLASTIC_NECKLACE_CENTS, PRODUCT_DESIGNS, STUDIO_PRODUCTS, HEADWEAR_WEIGHTS, DAILY_APPLE_SIZES, productDesignDefaultColor, secondPrintCents, designName } from '/labkit/product-options.mjs';
import { normalizeItem, priceItem, graphicName } from '/labkit/pricing.mjs';
import { cart, POOL, labStatus } from '/site/cart-store.mjs?v=site-audit-1';
import { tintProductDesign } from '/site/product-preview.mjs?v=1';
import { mountGarmentWall } from '/site/garment-wall-shape.mjs?v=eyes-4';
import { hasAvailability, madeToOrderLabel } from '/site/availability.mjs';
import { METAL_COLORS, METAL_COLOR_ADD_CENTS, isMetalColor, paintBelt, shadeStrap, tintMetal } from '/site/metal-color.mjs?v=colors-2';
const $=id=>document.getElementById(id);
const h=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);for(const k of kids.flat())if(k!=null)e.append(k);return e;};
const ready=document.readyState==='loading'?new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true})):Promise.resolve();
await ready;
const params=new URLSearchParams(location.search),requestedId=params.get('item'),id=requestedId==='accessory-apple-gloves-black'?'accessory-gloves-white':requestedId,design=Object.hasOwn(PRODUCT_DESIGNS,id)&&PRODUCT_DESIGNS[id].available!==false?PRODUCT_DESIGNS[id]:null,product=Object.hasOwn(STUDIO_PRODUCTS,id)&&STUDIO_PRODUCTS[id].available!==false?STUDIO_PRODUCTS[id]:null;
document.body.classList.add('silkroad-product');
const info=document.querySelector('.product-info');
// product.html carries the breadcrumb already (so the page doesn't jump when this runs); fill in its last step.
const trailKind=!design&&!product?'Collection':design?'Garments':product?.family==='necklace'?'Necklaces':product?.family==='belt'?'Belts':'Accessories';
const trail=document.querySelector('.studio-trail')||h('nav',{className:'studio-trail',ariaLabel:'Breadcrumb'},h('a',{href:'/?nocover=1',textContent:'Marketplace'}),h('span',{textContent:'/'}),h('span'));
trail.lastElementChild.textContent=trailKind;
if(!trail.isConnected)document.querySelector('.product-page').before(trail);
// product.html carries this line already (so the name under it doesn't drop when this runs); a mask's own line replaces it.
const origin=info.querySelector(':scope > .studio-origin'),seal=product?.family==='mask'?h('p',{className:'studio-origin'},'IN COLLABORATION WITH ',h('a',{href:'https://www.premenission.com',target:'_blank',rel:'noopener',textContent:'PREMENISSION'}),' / ',h('a',{href:'https://www.premenission.com',target:'_blank',rel:'noopener',textContent:'premenission.com',style:'text-transform:none'})):origin||h('p',{className:'studio-origin',textContent:'BREAK THY RULE / LOS ANGELES'});if(origin&&origin!==seal)origin.replaceWith(seal);else if(!seal.isConnected)info.prepend(seal);
(window.requestIdleCallback||(f=>setTimeout(f,200)))(()=>mountGarmentWall($('product-gallery')),{timeout:1500});// sixty cards at the foot of the page: after everything above them
// A piece with no Random version (the polo) does not explain Random; netlify/edge-functions/product-meta.js sends the page so.
if(design&&(design.only||!offeringFor({construction:'canvas',garment:design.garment,labMode:'random',productDesign:{id}})))$('product-process')?.querySelector('[data-mode=random]')?.remove();if(design?.only==='cut-sew')$('product-process')?.querySelector('[data-mode=blank]')?.remove();
if($('product-process')){$('product-process').hidden=!design;$('product-process').closest('.studio-postcard-stack').hidden=!design;}
try{if(design||product)mountOptions();}finally{info.dataset.set='1';}// the photographs' row shows once the options stand over it (product-studio.css), so it is never seen to move
function mountOptions(){
 let edit=params.get('edit'),saved=edit&&cart.get(edit)?.config;if(!saved)edit=null;
 // Every design remade in 3D comes as a tee, a hoodie and a crewneck (its own garment first when it is none of those): the boxes over the options.
 const piece=design&&window.siteGarments?.().find(x=>x.slug===id&&x.remade),KINDS={longsleeve:'Long sleeve',tee:'Tee',hoodie:'Hoodie',crewneck:'Crewneck'},kinds=piece?[...(design.garment==='longsleeve'?['longsleeve']:[]),'tee','hoodie','crewneck']:[];
 const asked=params.get('g'),garment=kinds.includes(asked)&&asked!=='longsleeve'?asked:design?.garment,construction=(garment==='longsleeve'&&!design?.core)||design?.only==='cut-sew'?'cut-sew':'canvas',defaultColor=productDesignDefaultColor(design,params.get('color'));
 // FW27 (design.core): the front's graphic, one of FW27_GRAPHICS. The page turns through them until something is pressed; the cloth is the one the graphic reads on until a colour is picked.
 const openOn=design?.core?FW27_GRAPHICS.includes(params.get('art'))?params.get('art'):FW27_FIRST[FW27_KINDS[id]]:null,openInk=design?.core&&Object.hasOwn(FW27_INKS,params.get('ink')||'')?params.get('ink'):'';let held=!!edit||!!params.get('art'),ownColor=!!edit||params.has('color'),strip=null;
 let lastMetal=startMetal(),lastPlastic=null;
 let state=design?{product:'garment',construction,labMode:construction==='cut-sew'?'cut-sew':'blank',garment,size:null,fit:construction==='cut-sew'?'regular':'blank',color:defaultColor,customColor:'#87665c',artwork:'product-design',productDesign:{id,graphic:'Red'},sourceDesign:id,graphicLayout:null,uploads:[],quantity:1,picks:{front:[],back:[]},backSize:'full'}:{product:'studio-product',productId:id,quantity:1,notes:'',options:defaultOptions(product)};
 if(design?.core && openOn && !edit && params.has('art')){
   if(params.get('mode')==='cut-sew')Object.assign(state,{construction:'cut-sew',labMode:'cut-sew',fit:'regular'});
   if(garmentSizes(state).includes(params.get('size')))state.size=params.get('size');
   if(!ownColor)state.color=listing(id,openOn)?.color||state.color;
 }
 if(saved){const n=normalizeItem(saved,{artworkPool:POOL});if(n.ok&&((design&&(n.item.garment===design.garment||kinds.includes(n.item.garment))&&(n.item.productDesign?.id===id||n.item.sourceDesign===id))||(product&&n.item.productId===id)))state={...state,...n.item};else edit=null;}
 if(design){state.picks ||= {front:[],back:[]};state.productDesign ||= {id,graphic:'Red'};if(design.core&&!FW27_GRAPHICS.includes(state.productDesign.graphic))state.productDesign={id,graphic:openOn,...(openInk?{ink:openInk}:{})};state.customColor ||= '#87665c';}
 let status=null,previewToken=0,printer=null,currentURL=design?.model,versions=null,graphicsEditor=null,previewFrame=0,modelLoading=null,printingBusy=false,previewFailed=false;
 const schedulePreview=()=>{if(!previewFrame)previewFrame=requestAnimationFrame(()=>{previewFrame=0;updatePreview();});};
 const form=h('form',{className:'studio-config',id:'product-config',noValidate:true,ariaLabel:'Customize this product'}),fields=h('div',{className:'studio-config-fields'}),feedback=h('p',{className:'studio-form-status',role:'status',ariaLive:'polite'}),previewNote=h('p',{className:'studio-preview-note',role:'status'});
 const retryPreview=h('button',{type:'button',className:'studio-preview-retry',textContent:'Retry preview',hidden:true});retryPreview.onclick=()=>updatePreview();
 const subtotal=h('strong',{className:'studio-total'}),breakdown=h('p',{className:'studio-breakdown'}),save=h('button',{type:'submit',className:'studio-save',textContent:edit?'Update saved design':'Save design'});
 const availabilityNote=h('p',{className:'studio-small',role:'status',hidden:true});
 const editorHost=h('section',{className:'studio-graphics-pane'}),artMode=h('div',{className:'studio-art-mode'}),settingsSummary=h('summary',{textContent:'Garment options'}),settings=h('details',{className:'studio-garment-settings',open:true},settingsSummary,fields);
 const total=h('div',{className:'studio-checkout'},h('div',{},h('span',{className:'studio-eyebrow',textContent:product?.packSize?'Your 3-pack / USD':'Your piece / USD'}),subtotal),save);
 const versionHost=h('div',{className:'studio-versions-host'});
 form.append(h('div',{className:'studio-config-title'},h('h2',{textContent:'Options'})), ...(design?[versionHost,artMode,settings,editorHost]:[fields]),previewNote,retryPreview,breakdown,availabilityNote,total,feedback);
 $('tagline').after(form);
 const buyBar=mountBuyBar();
 const existingHat=document.querySelector('.hat-customizer');
 if(existingHat){form.insertBefore(existingHat,previewNote);existingHat.addEventListener('btr:hat-design',e=>{state.options={...state.options,...e.detail};updatePrice();});new MutationObserver(()=>{save.disabled=!!existingHat.querySelector('.hat-shape-options[aria-busy=true]');}).observe(existingHat,{attributes:true,subtree:true,attributeFilter:['aria-busy']});}
 // Designing your own on a product page was taken out at the owner's request (December 2026): only a bag item saved with its own graphics still opens the editor.
 const designing=!!design&&state.artwork!=='product-design';
 if(designing)graphicsEditor=createGarmentGraphicsEditor({host:editorHost,viewerHost:$('viewer'),getState:()=>state,getViewer:()=>window.BTRProductMedia?.viewer,getPrinter:()=>printer,
  onActivate(){state.artwork='pick';render();schedulePreview();},
  onChange(next){state.picks=next.picks;state.graphicLayout=next.graphicLayout;state.artwork='pick';updatePrice();schedulePreview();},
  onUpload(asset){if(!state.uploads.some(a=>a.id===asset.id))state.uploads.push(asset);},
  onStatus(busy){save.disabled=busy||printingBusy||previewFailed;}
 });
 const media=window.BTRProductMedia;
 if(product?.family==='belt')paintBelt(document.querySelector('#viewer .belt-poster'),id,state.options);
 Promise.resolve(media?.ready).then(()=>updatePreview());
 labStatus().then(value=>{status=value;graphicsEditor?.setUploadAvailable(!!value);updatePrice();});
 if(piece)mountVersions();else if(design?.core){mountCore();}
 // The design's name on each garment: "Spiritual Warfare Tank" is also a Spiritual Warfare Tee, Hoodie and Crewneck.
 function versionName(item,kind){return PRODUCT_DESIGNS[item.slug]?designName(item.slug,kind):item.name;}
 async function mountVersions(){
  const {recreations}=await import('/site/recreations.mjs?v=13'),list=await recreations().catch(()=>null);if(!list)return;
  const still=(item,kind)=>{const p=list.find(i=>i.id===item.remade);return p?'/images/remade/'+p.id+'--'+(kind==='longsleeve'?'own':kind)+'.webp?v=2':null;};
  const others=window.siteGarments().filter(x=>x.remade&&x.slug!==id&&Object.hasOwn(PRODUCT_DESIGNS,x.slug)&&PRODUCT_DESIGNS[x.slug].available!==false&&list.some(i=>i.id===x.remade));
  const picture=()=>h('img',{loading:'lazy',decoding:'async',alt:'',width:120,height:136});
  const boxes=kinds.map(kind=>{const img=picture(),price=h('span',{className:'sv-price'});img.src=still(piece,kind);return {kind,price,el:h('label',{className:'sv-box'},h('input',{type:'radio',name:'version',value:kind,ariaLabel:versionName(piece,kind)}),h('span',{className:'sv-face'},img,h('strong',{textContent:KINDS[kind]}),price))};});
  const links=others.map(item=>{const img=picture(),name=h('strong');return {item,img,name,el:h('a',{className:'sv-box sv-other'},h('span',{className:'sv-face'},img,name))};});
  const track=h('div',{className:'sv-track'},...boxes.map(b=>b.el),...(links.length?[h('span',{className:'sv-more',textContent:'Other designs'}),...links.map(l=>l.el)]:[]));
  const prev=h('button',{type:'button',className:'sv-arrow sv-prev',ariaLabel:'Back',textContent:'←',hidden:true}),next=h('button',{type:'button',className:'sv-arrow sv-next',ariaLabel:'See the other designs',textContent:'→',hidden:!links.length});
  const quiet=matchMedia('(prefers-reduced-motion:reduce)').matches,move=by=>track.scrollBy({left:by*Math.max(120,track.clientWidth-90),behavior:quiet?'auto':'smooth'});
  prev.onclick=()=>move(-1);next.onclick=()=>move(1);
  let endsAt=0;const ends=()=>{endsAt ||= requestAnimationFrame(()=>{endsAt=0;measureEnds();});},measureEnds=()=>{prev.hidden=track.scrollLeft<8;next.hidden=!links.length||track.scrollLeft+track.clientWidth>track.scrollWidth-8;};track.addEventListener('scroll',ends,{passive:true});
  versionHost.append(h('fieldset',{className:'studio-versions'},h('legend',{textContent:'Garment'}),h('div',{className:'sv-row'},prev,track,next)));
  let shown=null;
  versions={sync(){
   const kind=state.garment,other=kind==='longsleeve'?'tee':kind;
   for(const b of boxes){b.el.querySelector('input').checked=b.kind===kind;const o=offeringFor({construction:b.kind==='longsleeve'?'cut-sew':state.construction,garment:b.kind,labMode:b.kind==='longsleeve'?'cut-sew':state.labMode});b.price.textContent=o?formatCents(o.priceCents+secondPrintCents(design.id,b.kind,state.labMode)):'';}
   if(shown!==other){shown=other;for(const l of links){l.img.src=still(l.item,other);l.name.textContent=versionName(l.item,other);l.el.href='/product?item='+encodeURIComponent(l.item.slug)+'&g='+other;}}
   const title=versionName(piece,kind);$('name').textContent=title;document.title=title+' | Break Thy Rule';ends();
  }};
  versions.sync();updatePrice();
  const on=boxes.find(b=>b.kind===state.garment)?.el;if(on&&on.offsetLeft+on.offsetWidth>track.clientWidth-52){track.scrollLeft=on.offsetLeft+on.offsetWidth-track.clientWidth+58;ends();} // the chosen box clear of the arrow
 }
 // The four FW27 garments as boxes, and the graphics for the front.
 function mountCore(){
  const kinds=Object.entries(FW27_KINDS).map(([to,kind])=>[to,kind==='longsleeve'?'Long sleeve':kind[0].toUpperCase()+kind.slice(1),kind]),faces=[],garments=kinds.map(([to,name,kind])=>{const c=h('canvas',{width:240,height:300,ariaHidden:'true'});faces.push(c);return h('a',{className:'sv-box sv-other'},h('span',{className:'sv-face'},h('img',{loading:'lazy',decoding:'async',alt:'',width:120,height:150,src:'/core-collection/thumbs/fw27-'+kind+'.webp'}),c,h('strong',{textContent:name})));});
  garments[kinds.findIndex(k=>k[0]===id)].setAttribute('aria-current','page');
  const name=h('span',{className:'fw-name'}),inputs=new Map(),grid=h('div',{className:'fw-graphics',role:'radiogroup',ariaLabel:'Front graphic'},...FW27_GRAPHICS.map(g=>{const input=h('input',{type:'radio',name:'graphic',value:g,ariaLabel:prints[g]?.[0]||graphicName(g)});inputs.set(g,input);return h('label',{className:'fw-graphic'},input,h('img',{loading:'lazy',decoding:'async',alt:'',...(FW27_TURN[g]&&{style:'transform:rotate('+FW27_TURN[g]+'deg)'}),src:'/images/breakthyrule/graphics/thumb/'+g+'.webp'}));}));
  // The first rows until all are asked for: nothing on a product page scrolls but the page. The graphic the page opened on (or turned to by
  // itself) leads them; one a visitor presses stays where it is, so tiles never move under the pointer.
  const all=h('button',{type:'button',className:'fw-all',textContent:'Show all '+FW27_GRAPHICS.length}),inkName=h('span',{className:'fw-name'}),inkInputs=new Map();
  const inks=h('div',{className:'fw-inks',role:'radiogroup',ariaLabel:'Graphic color'},...[['','As drawn',''],...Object.entries(FW27_INKS).map(([k,[n,c]])=>[k,n,c])].map(([k,n,c])=>{const input=h('input',{type:'radio',name:'ink',value:k,ariaLabel:n});inkInputs.set(k,input);const dot=h('span',{className:'fw-ink-dot'+(k?'':' is-own')});if(c)dot.style.background=c;return h('label',{className:'fw-ink',title:n},input,dot);}));
  // No choice of front graphics here (owner's request, 27 December 2026; do not bring the grid back): the page says which graphic it wears, and
  // under it stand Graphic color and Garment color, nothing else. The grid is still built, unseen, as the page's own turning reads it.
  const clothName=h('span',{className:'fw-name'}),clothBox=h('div',{className:'fw-cloth'});let clothKey='';
  const clothSync=()=>{const key=state.labMode+'|'+(state.color==='custom');clothName.textContent=state.labMode==='random'?'Studio\u2019s choice':state.color==='custom'?'Custom':COLORS[state.color]?.name||'';
   if(key!==clothKey){clothKey=key;clothBox.replaceChildren(...(state.labMode==='random'?[h('p',{className:'studio-small',textContent:'Random: the studio chooses your base and color.'})]:[h('div',{className:'studio-color-grid'},...['black','white','custom'].map(c=>radio('color',c,c==='custom'?'Custom +$40':COLORS[c].name,state.color===c))),...(state.color==='custom'?[h('label',{className:'studio-custom-color'},'Choose your color',h('input',{type:'color',name:'customColor',value:/^#[0-9a-f]{6}$/i.test(state.customColor)?state.customColor:'#87665c',ariaLabel:'Custom garment color'}))]:[])]));}
   else for(const i of clothBox.querySelectorAll('[name=color]'))i.checked=i.value===state.color;};
  const graphics=h('fieldset',{className:'fw-front'},h('legend',{},'Front graphic: ',name),h('p',{className:'fw-ink-head'},'Graphic color: ',inkName),inks,h('p',{className:'fw-ink-head'},'Garment color: ',clothName),clothBox);
  const lead=g=>{for(const[k,i]of inputs)i.parentNode.classList.toggle('is-lead',k===g);};
  const open=on=>{grid.classList.toggle('is-open',on);all.textContent=on?'Show fewer':'Show all '+FW27_GRAPHICS.length;all.setAttribute('aria-expanded',String(on));if(!on)lead(state.productDesign.graphic);};open(false);all.addEventListener('click',()=>open(!grid.classList.contains('is-open')));grid.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow'))open(true);});
  versionHost.append(h('fieldset',{className:'studio-versions'},h('legend',{textContent:'Garment'}),h('div',{className:'sv-row'},h('div',{className:'sv-track'},...garments))),graphics);
  const hold=()=>{held=true;};form.addEventListener('pointerdown',hold);form.addEventListener('focusin',hold);
  // The Garment boxes wear what is chosen: the bare body's picture dyed to the cloth, with the graphic laid where it is printed
  // (pictures and places from tools/site/build-fw27-thumbs.cjs). Until they are drawn the bare picture shows.
  let areas=null,bare=null,drawn='',drawing=0;const picture=src=>new Promise((ok,no)=>{const i=new Image();i.decoding='async';i.onload=()=>ok(i);i.onerror=no;i.src=src;});
  const cloth=()=>state.labMode==='random'?'#a6a28f':state.color==='white'?'#eeeae0':state.color==='custom'?state.customColor:'#151619';
  async function dress(){
   const g=state.productDesign.graphic,ink=state.productDesign.ink||'',hex=cloth(),key=g+'|'+ink+'|'+hex;if(key===drawn)return;drawn=key;const turn=++drawing;
   try{
    areas ||= fetch('/site/data/fw27-thumbs.json').then(r=>r.json());bare ||= Promise.all(kinds.map(k=>picture('/core-collection/thumbs/fw27-'+k[2]+'.webp')));
    const [where,bodies,{loadGraphic,frontArea,CUT}]=await Promise.all([areas,bare,import('/site/featured-garment-materials.mjs?v=8')]),art=await loadGraphic(g,'thumb',ink);if(turn!==drawing)return;
    kinds.forEach(([, ,kind],i)=>{const c=faces[i],x=c.getContext('2d'),W=c.width,H=c.height,[left,top,width,height]=where[kind],
     [origY,origW,origH]=CUT[kind].front,[y,wide,high,offset]=frontArea(kind,g),
     aw=width*wide/origW,ah=height*high/origH,ax=left+(width-aw)/2+offset*width/origW,ay=top+(y-origY)*height/origH,k=Math.min(aw*W/art.aspect,ah*H),w=k*art.aspect;
     x.globalCompositeOperation='source-over';x.clearRect(0,0,W,H);x.drawImage(bodies[i],0,0,W,H);x.globalCompositeOperation='multiply';x.fillStyle=hex;x.fillRect(0,0,W,H);x.globalCompositeOperation='destination-in';x.drawImage(bodies[i],0,0,W,H);
     x.globalCompositeOperation='source-over';x.drawImage(art.canvas,(ax+aw/2)*W-w/2,ay*H,w,k);c.classList.add('is-drawn');c.previousElementSibling.hidden=true;});
   }catch{drawn='';}
  }
  strip={sync(){const g=state.productDesign.graphic,ink=state.productDesign.ink||'',input=inputs.get(g);graphics.hidden=state.artwork!=='product-design';name.textContent=prints[g]?.[0]||graphicName(g);input.checked=true;(inkInputs.get(ink)||inkInputs.get('')).checked=true;inkName.textContent=ink?FW27_INKS[ink][0]:'As drawn';garments.forEach((a,i)=>{a.href='/product?item='+kinds[i][0]+'&art='+g+(ink?'&ink='+ink:'');});clothSync();dress();
   // A chosen design is in the address, so a link or a reload shows the same piece.
   if(held&&!edit){
     const page=listing(id,g);
     if(page){
       $('name').textContent=page.name; document.title=page.name+' | Break Thy Rule';
       if($('print-copy'))$('print-copy').textContent=page.copy;
       const canonical=document.querySelector('link[rel="canonical"]');
       if(canonical)canonical.href='https://breakthyrule.com'+page.path;
       const photo=$('photo');
       if(photo.getAttribute('src')!==page.image){photo.src=page.image;photo.alt=page.name;}
       document.querySelectorAll('#print-links a').forEach(a=>{const link=new URL(a.href);link.searchParams.set('art',g);a.href=link.href;});
     }
     const u=new URL(location.href);
     if(u.searchParams.has('mode') && state.labMode!=='cut-sew')u.searchParams.delete('mode');
     if(u.searchParams.has('size')){if(state.size)u.searchParams.set('size',state.size);else u.searchParams.delete('size');}
     if(u.searchParams.has('color')){if(['black','white'].includes(state.color))u.searchParams.set('color',state.color);else u.searchParams.delete('color');}
     u.searchParams.set('art',g);if(ink)u.searchParams.set('ink',ink);else u.searchParams.delete('ink');history.replaceState(history.state,'',u);}}};
  let bag=[];const turnTo=()=>{if(held||printingBusy||state.artwork!=='product-design')return;if(!bag.length)bag=FW27_GRAPHICS.filter(g=>g!==state.productDesign.graphic);state.productDesign={id,graphic:bag.splice(Math.floor(Math.random()*bag.length),1)[0]};if(!grid.classList.contains('is-open'))lead(state.productDesign.graphic);strip.sync();updatePreview();};
  if(media)media.onTurn=turnTo;lead(state.productDesign.graphic);strip.sync();
 }
 function field(label,...children){const e=h('fieldset',{},h('legend',{textContent:label}),...children);e.dataset.field=label;return e;}
 function radio(name,value,label,checked,{price='',small='',disabled=false}={}){return h('label',{className:'studio-choice'+(disabled?' is-unavailable':'')},h('input',{type:'radio',name,value,checked,disabled,ariaLabel:label}),h('span',{className:'studio-choice-face'},h('strong',{textContent:label}),...(price?[h('span',{className:'studio-choice-price',textContent:price})]:[]),...(small?[h('small',{textContent:small})]:[])));}
 // What the option fields are made from. While it stays the same only the marks in them move; building them all again for every press
 // (a size, a colour) made each press wait.
 let built='';const fieldsKey=()=>design?JSON.stringify([state.labMode,state.construction,state.garment,!design.core&&state.color==='custom',state.artwork]):'';
 function mark(){
  for(const i of fields.querySelectorAll('input[type=radio]')){const on=i.name==='size'?state.size:i.name==='color'?state.color:i.name==='fit'?state.fit:null;if(on!==null||i.name==='size')i.checked=i.value===on;}
  const q=fields.querySelector('[name=quantity]'),c=fields.querySelector('[name=customColor]');if(q)q.value=String(state.quantity);if(c&&/^#[0-9a-f]{6}$/i.test(state.customColor))c.value=state.customColor;
  settingsSummary.textContent=settingsLine();graphicsEditor?.sync();versions?.sync();strip?.sync();updatePrice();
 }
 const settingsLine=()=>(state.labMode==='cut-sew'?'Cut & Sew':state.labMode==='random'?'Random':'Blank')+' · '+(state.labMode==='random'?'studio color':state.color)+' · '+(state.size||'choose size');
 function render(){
  const key=fieldsKey();if(key&&key===built&&(!state.size||garmentSizes(state).includes(state.size)))return mark();built=key;
  const previous=document.activeElement?.closest('#product-config')?{name:document.activeElement.name,value:document.activeElement.value}:null;
  fields.replaceChildren();
  if(design){
   const sizes=garmentSizes(state),guide=garmentSizeGuide(state);
   if(state.size&&!sizes.includes(state.size))state.size=null;
   fields.append(field('How it is made',h('div',{className:'studio-mode-grid'},...['random','blank','cut-sew'].filter(mode=>design?.only?mode===design.only:mode!=='random'||offeringFor({construction:'canvas',garment:state.garment,labMode:mode,productDesign:design&&{id}})).map(mode=>{const c=mode==='cut-sew'?'cut-sew':'canvas',o=offeringFor({construction:c,garment:state.garment,labMode:mode,productDesign:design&&{id}});return radio('labMode',mode,mode==='random'?'Random':mode==='blank'?'Blank':'Cut & Sew',state.labMode===mode,{price:o?formatCents(o.priceCents+(design?secondPrintCents(design.id,state.garment,mode):0)):'—',small:mode==='random'?'Studio base + color':mode==='blank'?'Your chosen color':'Made from scratch',disabled:!o});}))));
   if(design.archiveShape&&!piece)fields.append(h('p',{className:'studio-small',textContent:'Archive silhouette shown. This design is reworked onto a '+(state.garment==='hoodie'?'hoodie':'tee')+' base in the Lab.'}));
   if(design.core){}else if(state.labMode!=='random'){
    fields.append(field('Garment color',h('div',{className:'studio-color-grid'},...['black','white','custom'].map(c=>radio('color',c,c==='custom'?'Custom +$40':COLORS[c].name,state.color===c))),...(state.color==='custom'?[h('label',{className:'studio-custom-color'},'Choose your color',h('input',{type:'color',name:'customColor',value:/^#[0-9a-f]{6}$/i.test(state.customColor)?state.customColor:'#87665c',ariaLabel:'Custom garment color'}))]:[])));
   }else fields.append(h('p',{className:'studio-small',textContent:'The studio chooses your base and color. The model is a design reference.'}));
   const sizeHelp=h('p',{className:'studio-small',id:'product-size-help'},...(guide.href?[h('a',{href:guide.href,target:'_blank',rel:'noopener',textContent:guide.label+' ↗',ariaLabel:guide.label+' (opens in a new tab)',style:'text-decoration:underline;text-underline-offset:3px'}),h('br')]:[]),h('span',{textContent:guide.note}));
   const sizeGrid=h('div',{className:'studio-size-grid',role:'radiogroup',ariaLabel:'Garment size'},...sizes.map(size=>radio('size',size,size,state.size===size)));
   sizeGrid.setAttribute('aria-describedby','product-size-help');
   fields.append(field('Size',sizeGrid,sizeHelp));
   if(state.construction==='cut-sew')fields.append(field('Fit',h('div',{className:'studio-color-grid'},...FITS['cut-sew'].map(f=>radio('fit',f.id,f.name,state.fit===f.id)))));
   if(designing)fields.append(field('Artwork',h('div',{className:'studio-art-grid'},radio('artwork','product-design','This design',state.artwork==='product-design'),radio('artwork','artists-choice','Studio surprise',state.artwork==='artists-choice'),radio('artwork','pick','Choose graphics',state.artwork==='pick'))));
   }else{
   if(product.packSize)fields.append(h('p',{className:'studio-small',textContent:product.family==='daily-apple'?'One bag contains three white Hanes tees with a red bitmap apple on the chest. The price is for all three tees.':'One pack includes '+product.packSize+' '+product.packNoun+' in your selected color. The price is for the complete pack.'}));
   if(['headband','skully'].includes(product.family))fields.append(field('Color',h('div',{className:'studio-color-grid'},...['black','white'].map(c=>radio('productColor',c,c==='white'?'White':'Black',state.options.color===c)))));
   if(product.family==='gloves')fields.append(field('Color',h('p',{className:'studio-small',textContent:'White'})));
   if(product.family==='mask')fields.append(field('Size',h('p',{className:'studio-small',textContent:product.contents?'One size · '+product.contents:'One size'})),h('p',{className:'studio-small',textContent:'$45 each · both masks $55 · $5 shipping within the United States on mask orders.'}));
   if(['headband','skully'].includes(product.family))fields.append(field('Fabric weight',h('div',{className:'studio-color-grid'},...Object.entries(HEADWEAR_WEIGHTS).map(([key,weight])=>radio('weight',key,weight.name,(state.options.weight||'thin')===key,{price:weight.addCents?'+'+formatCents(weight.addCents):'Included'})))));
   if(product.family==='daily-apple')fields.append(field('Size for all three tees',h('div',{className:'studio-size-grid'},...DAILY_APPLE_SIZES.map(size=>radio('productSize',size,size,state.options.size===size)))));
   if(['belt','necklace'].includes(product.family)){
    const necklace=product.family==='necklace',plastic=necklace&&state.options.material==='plastic';
    const metal=plastic?lastMetal:state.options.metal||'silver';
    if(necklace)fields.append(field('Pendant material',h('div',{className:'studio-mode-grid necklace-material'},
     radio('material','metal','Metal',!plastic,{price:formatCents(product.priceCents+(isMetalColor(metal)?METAL_COLOR_ADD_CENTS:0))}),
     radio('material','plastic','Plastic',plastic,{price:formatCents(PLASTIC_NECKLACE_CENTS)})
    )));
    const palette=plastic?{white:{name:'White',hex:'#ffffff'},...Object.fromEntries(Object.entries(METAL_COLORS).filter(([k])=>k!=='silver'))}:METAL_COLORS;
    const choices=Object.entries(palette).map(([key,c])=>{
     const r=radio(plastic?'pendantColor':'metal',plastic?c.hex:key,c.name,plastic?state.options.pendantColor===c.hex:metal===key,
      {price:plastic||key==='silver'?'':'+'+formatCents(METAL_COLOR_ADD_CENTS)});
     r.querySelector('.studio-choice-face').prepend(h('i',{className:'studio-metal-dot',style:'background:'+(c.hex||'linear-gradient(135deg,#f4f4f2,#8d9096)')}));
     return r;
    });
    fields.append(field(plastic?'Pendant color':necklace?'Pendant and chain color':'Buckle color',
     h('div',{className:'studio-mode-grid studio-metal-grid'},...choices),
     plastic?h('label',{className:'studio-custom-color'},h('span',{textContent:'Custom color · included'}),h('input',{type:'color',name:'customPendant',value:state.options.pendantColor,ariaLabel:'Custom pendant color'})):null,
     h('p',{className:'studio-small',textContent:plastic?'Any pendant color included. The chain stays sterling silver.':necklace?'Silver, or the pendant and chain in one solid color.':'Silver, or the buckle in one solid color.'})));
   }
   if(product.family==='belt')fields.append(field('Strap color',h('label',{className:'studio-custom-color'},h('span',{textContent:'Color · included in the complete belt'}),h('input',{type:'color',name:'strapColor',value:state.options.strapColor,ariaLabel:'Belt strap color'}))),h('p',{className:'studio-small',textContent:'Complete belt · buckle and strap included. No-hole clamp design.'}));
   if(product.family==='necklace')fields.append(field('Chain',h('p',{className:'studio-chain',textContent:'22-inch sterling silver French cable · 3.4 mm'})),h('p',{className:'studio-small',textContent:'Complete necklace · pendant and chain included.'}));
   // No notes box on shop pages (owner's choice, December 2026): notes are for pieces made in the Garment Lab.
  }
  fields.append(h('label',{className:'studio-select studio-quantity',style:product?.packSize?'max-width:100%':''},product?.packSize?'Number of 3-packs':'Quantity',h('select',{name:'quantity',ariaLabel:product?.packSize?'Number of 3-packs':'Quantity'},...[1,2,3,4,5].map(q=>h('option',{value:String(q),textContent:product?.packSize?`${q} ${q===1?'pack':'packs'} · ${q*product.packSize} ${product.packNoun}`:String(q),selected:state.quantity===q,disabled:design&&state.construction==='cut-sew'&&q>1})))));
  if(design){const artField=[...fields.querySelectorAll('fieldset')].find(f=>f.querySelector('[name=artwork]'));if(artField)artMode.replaceChildren(artField);
   const editing=state.artwork==='pick';if(settings.dataset.artwork!==state.artwork){settings.open=!editing;settings.dataset.artwork=state.artwork;}
   settingsSummary.textContent=settingsLine();
   document.body.classList.toggle('graphics-editing',editing);graphicsEditor?.sync();
  }
  versions?.sync();strip?.sync();updatePrice();
  if(previous?.name){const el=[...form.elements].find(e=>e.name===previous.name&&e.value===previous.value);el?.focus({preventScroll:true});}
 }
 // Phones: the piece, its price and the next step stay at the foot of the screen until the form's own button is in view.
 function needsSize(){return design?!state.size:product?.family==='daily-apple'&&!state.options.size;}
 function mountBuyBar(){
  const name=h('span',{className:'studio-buybar-name'}),price=h('strong',{}),go=h('button',{type:'button',className:'studio-save'});
  const bar=h('div',{className:'studio-buybar',role:'region',ariaLabel:'Your piece'},h('div',{},name,price),go);
  go.onclick=()=>{
   if(needsSize()){settings.open=true;const first=fields.querySelector('[name=size],[name=productSize]');first?.closest('fieldset')?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});first?.focus({preventScroll:true});return;}
   form.requestSubmit(save);if(feedback.textContent)feedback.scrollIntoView({block:'center'});
  };
  document.body.append(bar);
  // The form's button in sight, or already passed: the bar is not needed.
  new IntersectionObserver(([e])=>{bar.classList.toggle('is-away',e.isIntersecting||e.boundingClientRect.bottom<0);}).observe(total);
  const sync=value=>{name.textContent=$('name').textContent;price.textContent=value;go.textContent=needsSize()?'Choose size':save.textContent;go.disabled=save.disabled&&!needsSize();};
  new MutationObserver(()=>{go.disabled=save.disabled&&!needsSize();}).observe(save,{attributes:true,attributeFilter:['disabled']});
  return {sync};
 }
 function normalized(forDisplay=false){const cfg=design?{...state,size:state.size||(forDisplay?'M':null),color:state.labMode==='random'?'random':state.color,productDesign:state.artwork==='product-design'?state.productDesign:undefined}:forDisplay&&product?.family==='daily-apple'?{...state,options:{...state.options,size:state.options.size||'M'}}:state;return normalizeItem(cfg,{artworkPool:POOL});}
 function updatePrice(){
  const n=normalized(true);
  // Artwork can still be empty while the customer browses; the quote remains visible.
  const price=design?priceItem({...state,product:'garment',color:state.labMode==='random'?'random':state.color,quantity:state.quantity}):n.ok?priceItem(n.item):null;
  const value=price?formatCents(price.totalCents):'Choose options';subtotal.textContent=value;$('price').textContent=value+(price?' USD':'')+(price&&product?.packSize?` / ${state.quantity===1?'3-pack':state.quantity+' packs'}`:'');
  breakdown.textContent=price?price.lines.filter(l=>l.cents).map(l=>formatCents(l.cents)+' '+l.label).join(' + ')+(state.quantity>1?` · ${state.quantity} × ${formatCents(price.unitCents)} ${product?.packSize?'per 3-pack':'each'}`:'')+(design?' · artwork included.':product.family==='gloves'?' · white.':product.family==='mask'?' · one size.':' · selected colors included.'):'Choose the options for a live total.';
  const slot=design?`${state.construction}:${state.garment}`:`studio:${id}`,availability=status?.slots?.[slot],open=!!status?.checkout?.available&&hasAvailability(availability,state.quantity);
  availabilityNote.textContent=madeToOrderLabel(availability);availabilityNote.hidden=!availabilityNote.textContent;
  save.textContent=edit?'Update saved design':open?'Add to bag':'Save design';
  buyBar.sync(value);
 }
 async function updatePreview(){
  const token=++previewToken,media=window.BTRProductMedia;
  if(product?.family==='necklace'){
   const viewer=$('viewer');
   viewer.dataset.metal=state.options.metal||'silver';
   viewer.dataset.pendantColor=state.options.material==='plastic'?state.options.pendantColor:'';
   viewer.dispatchEvent(new Event('btr:pendant-color'));
  }
  if(product?.family==='belt')paintBelt(document.querySelector('#viewer .belt-poster'),product.id,state.options);
  if(!media)return;
  if(design){printingBusy=true;previewFailed=false;retryPreview.hidden=true;save.disabled=true;}await media.ready;if(token!==previewToken)return;
  if(!design){
   if(product.family==='belt'){
    applyMetal(state.options?.metal);
    try{
     for(const material of [].concat(media.getStrapTarget().material))shadeStrap(material);
     media.setStrapColor(state.options.strapColor);
     previewNote.textContent='Strap color is included.';
    }catch{previewNote.textContent='Strap color is included. Showing the still preview.';}
   }
   if(['headband','skully','gloves'].includes(product.family)){
    const variant=(window.BTR_ACCESSORIES||[]).find(p=>p.family===product.family&&(product.family==='gloves'?p.slug==='gloves-white':p.slug.endsWith('-'+state.options.color)));
    if(media.setVariant&&variant){await media.setVariant(variant);}
    else if(media.viewer&&product.family==='gloves'){await media.viewer.load('/accessory-collection/models/gloves-white.glb?v=quality-3');media.viewer.redraw();}
   }
   if(['headband','skully'].includes(product.family))media.setWeight?.(state.options.weight||'thin');
   return;
  }
  const viewer=media.viewer,free=()=>{printingBusy=false;save.disabled=!!graphicsEditor?.isUploading();};if(!viewer||(design.core&&!media.remade?.()))return free();// no 3D here: the choices can still be saved
  media.setPhotoMode?.(false);
  const chosen=JSON.parse(JSON.stringify(state)),keep=chosen.artwork==='product-design';
  const {BLANKS,createPrinter}=await import('/site/garment-print.mjs?v=layers-1');
  // The piece as remade from its photographs, when the page shows it (site/product.js); your own graphics go on the same garment with nothing on it.
  const remade=media.remade?.();const front=design.core?':'+chosen.productDesign.graphic+(chosen.productDesign.ink?':'+chosen.productDesign.ink:''):'';if(remade&&currentURL===design.model)currentURL='remade:'+garment+(design.core?':'+openOn+(openInk?':'+openInk:''):'');
  const url=remade?(keep?'remade:':'plain:')+chosen.garment+(keep?front:''):keep?design.model:graphicBaseURL(design.model);
  previewNote.textContent=chosen.labMode==='random'?'Design reference · the studio chooses the actual base and color.':keep?'':chosen.artwork==='artists-choice'?'The studio chooses your print; the preview shows the base.':'';
  if(!url){previewNote.textContent='Graphics are saved. Placement is confirmed by the studio for this silhouette.';return free();}
  printingBusy=true;save.disabled=true;
  try{
   if(currentURL!==url||(modelLoading&&modelLoading.url!==url)){if(modelLoading?.url!==url)modelLoading={url,promise:remade?(remade.version(chosen.garment,design.core&&chosen.productDesign.graphic,design.core&&(chosen.productDesign.ink||'')),keep?remade.show():remade.plain()):viewer.load(url)};const loading=modelLoading;await loading.promise;if(modelLoading===loading){currentURL=url;printer=null;}}
   // A newer choice is already being drawn and finishes the job. Starting again from here made two quick choices
   // (size, then fit, before the model had loaded) restart each other for ever, with the button left disabled.
   if(token!==previewToken)return;
   if(!keep&&!remade)prepareGraphicBase(viewer.model());
   if(keep&&design.core&&!ownColor&&chosen.labMode!=='random'&&remade.best()!==state.color){state.color=chosen.color=remade.best();render();}
   if(keep&&remade)media.remade().tint(chosen.labMode==='random'?'random':chosen.color,chosen.customColor);
   else if(keep)tintProductDesign(viewer.model(),chosen.labMode==='random'?'random':chosen.color,design,chosen.productDesign?.graphic,chosen.customColor);
   else{printer ||= createPrinter(viewer);const color=chosen.labMode==='random'?'#a6a28f':chosen.color==='white'?'#eeeae0':chosen.color==='custom'?chosen.customColor:'#151619';await printer.apply({kind:chosen.garment,plan:{front:chosen.artwork==='pick'&&chosen.picks.front.length?{kind:'refs',ids:chosen.picks.front,layers:chosen.graphicLayout?.front}:null,back:chosen.artwork==='pick'&&chosen.picks.back.length?{kind:'big',ids:chosen.picks.back,layers:chosen.graphicLayout?.back}:null},color:new window.THREE.Color(color),backSize:chosen.backSize,print:{x:0,y:0,scale:1},uploads:chosen.uploads||[]});}
   if(token!==previewToken)return;previewFailed=false;retryPreview.hidden=true;remade?.backdrop();viewer.redraw();graphicsEditor?.previewReady();
  }catch{if(token===previewToken){previewFailed=true;retryPreview.hidden=false;previewNote.textContent='The preview could not update. Retry before saving your design.';}}finally{if(token===previewToken){printingBusy=false;save.disabled=previewFailed||!!graphicsEditor?.isUploading();}}
 }
 form.addEventListener('change',e=>{
  const {name,value}=e.target;
  if(name==='labMode'){state.labMode=value;state.construction=value==='cut-sew'?'cut-sew':'canvas';state.fit=state.construction==='cut-sew'?'regular':'blank';state.quantity=state.construction==='cut-sew'?1:state.quantity;state.color=value==='random'?'random':state.color==='random'?defaultColor:state.color;}
  else if(name==='version'){if(!kinds.includes(value))return;const long=value==='longsleeve';if(long||state.garment==='longsleeve'){state.construction=long?'cut-sew':'canvas';state.labMode=long?'cut-sew':'blank';state.fit=long?'regular':'blank';if(long)state.quantity=1;if(state.color==='random')state.color=defaultColor;}state.garment=value;}
  else if(['color','size','fit','artwork'].includes(name)){state[name]=value;if(name==='color')ownColor=true;}
  else if(name==='graphic')state.productDesign={...state.productDesign,id,graphic:value};
  else if(name==='ink'){const{ink,...rest}=state.productDesign;state.productDesign=value&&Object.hasOwn(FW27_INKS,value)?{...rest,ink:value}:rest;}
  else if(name==='quantity')state.quantity=Number(value);
  else if(name==='productColor')state.options.color=value;
  else if(name==='weight')state.options.weight=value;
  else if(name==='productSize')state.options.size=value;
  else if(name==='strapColor')state.options.strapColor=value;
  else if(name==='material'){
   if(value==='plastic'){
    lastMetal=state.options.metal||'silver';
    state.options.pendantColor=lastPlastic||METAL_COLORS[lastMetal].hex||'#ffffff';
    state.options.metal='silver';
   }else{
    lastPlastic=state.options.pendantColor;
    delete state.options.pendantColor;
    state.options.metal=lastMetal;
   }
   state.options.material=value;
  }
  else if(name==='pendantColor'||name==='customPendant')state.options.pendantColor=value;
  else if(name==='metal')state.options.metal=value;
  else if(name==='customColor')state.customColor=value;
  else if(name==='studioNotes')state.notes=value;
  if(['metal','strapColor','material','pendantColor','customPendant'].includes(name)){
   const url=new URL(location.href);
   url.searchParams.set('metal',state.options.metal);
   if(product.family==='necklace'){
    url.searchParams.set('material',state.options.material||'metal');
    if(state.options.material==='plastic')url.searchParams.set('pendantColor',state.options.pendantColor.slice(1));
    else url.searchParams.delete('pendantColor');
   }
   if(product.family==='belt')url.searchParams.set('strapColor',state.options.strapColor.slice(1));
   history.replaceState(history.state,'',url);
  }
  feedback.textContent='';render();if(!design||!['size','fit','quantity'].includes(name))updatePreview();// those three do not change what is shown
 });
 form.addEventListener('input',e=>{
  if(e.target.name==='customPendant'){
   state.options.pendantColor=e.target.value;
   for(const swatch of form.querySelectorAll('[name=pendantColor]'))swatch.checked=swatch.value===e.target.value;
   schedulePreview();
  }
  if(e.target.name==='studioNotes')state.notes=e.target.value;if(e.target.name==='customColor'){state.customColor=e.target.value;schedulePreview();}if(e.target.name==='strapColor'){state.options.strapColor=e.target.value;schedulePreview();}});
 form.addEventListener('submit',e=>{
  e.preventDefault();
  if(previewFailed){feedback.textContent='Retry the graphic preview before saving.';return;}
  if(printingBusy||graphicsEditor?.isUploading()){feedback.textContent='Wait for the graphic preview to finish updating.';return;}
  if(existingHat?.querySelector('.hat-shape-options[aria-busy=true]')){feedback.textContent='Wait for your selected hat shape to finish loading.';return;}
  if(product?.family==='trucker'&&existingHat?.btrDesign)state.options=existingHat.btrDesign();
  const n=normalized();if(!n.ok){feedback.textContent=n.errors.join(' ');if(design&&!state.size){settings.open=true;fields.querySelector('[name=size]')?.focus();}if(product?.family==='daily-apple'&&!state.options.size)fields.querySelector('[name=productSize]')?.focus();return;}
  const result=edit&&cart.get(edit)?cart.replace(edit,n.item):cart.add(n.item);
  if(!result.ok){feedback.textContent=result.errors?.join(' ')||'Your design could not be saved.';return;}
  feedback.textContent='Your configuration is saved in your bag.';document.dispatchEvent(new CustomEvent('lab:open-cart',{detail:{added:result.id}}));
 });
 render();
}
// A preview that showed the piece in a colour opens its page in that colour (?metal=red).
function startMetal(){const m=new URLSearchParams(location.search).get('metal');return isMetalColor(m)?m:'silver';}
function applyMetal(key='silver'){try{const v=window.BTRProductMedia?.viewer;tintMetal(null,v?.model?.(),key,['BTR_Strap']);v?.redraw?.();}catch{}}
function defaultOptions(p){
 if(p.family==='gloves')return {color:'white'};
 if(p.family==='daily-apple')return {color:'white',size:null};
 if(['headband','skully'].includes(p.family))return {color:/white/.test(id)?'white':'black',weight:'thin'};
 if(p.family==='belt'){
  const strap=new URLSearchParams(location.search).get('strapColor');
  return {strapColor:/^[0-9a-f]{6}$/i.test(strap)?'#'+strap.toLowerCase():'#151619',metal:startMetal()};
 }
 if(p.family==='necklace'){
  const plastic=params.get('material')==='plastic',hex=params.get('pendantColor');
  return {chain:'22-inch sterling silver French cable · 3.4 mm',metal:plastic?'silver':startMetal(),
   material:plastic?'plastic':'metal',...(plastic?{pendantColor:/^[0-9a-f]{6}$/i.test(hex)?'#'+hex.toLowerCase():'#ffffff'}:{})};
 }
 if(p.family==='trucker'){const original=(window.BTR_ACCESSORIES||[]).find(x=>x.id===id);return {style:'trucker',colors:{front:original?.frontColor||'#f0eadf',brim:original?.brimColor||'#282828',mesh:original?.meshColor||'#f0eadf'},picks:[]};}
 return {color:/white/.test(id)||id==='apple-gloves'?'white':'black'};
}
