'use strict';
(async () => {
const $=id=>document.getElementById(id), dialog=$('product-dialog');
const posterDialog=$('poster-dialog');
const bookDialog=$('book-dialog');
const librarianDialog=$('librarian-dialog');
const uploadDialog=$('upload-dialog');
const residentDialog=$('resident-dialog');
function pageActive(){return window.showroomPageActive?.()??!document.hidden;}
// Asked many times a frame. The document query reruns only when a dialog opens or closes
// (watched below), with a half-second safety refresh, instead of every few milliseconds.
let modalAnswer=false,modalAsked=-1e9,modalDirty=true;
new MutationObserver(()=>{modalDirty=true;}).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']});
function modalOpen(){if(!pageActive())return true;const t=performance.now();if(modalAnswer/* a menu that closes as it starts a game must not still count as open */||modalDirty||t-modalAsked>500){modalDirty=false;modalAsked=t;modalAnswer=!!document.querySelector('dialog[open]');}return modalAnswer;}
let posterTurns=0,currentPoster=null;
const posterView=posterDialog.querySelector('.poster-view');
function fitPoster(){
 const image=$('poster-image');if(!posterDialog.open||image.hidden||!image.naturalWidth)return;
 const styles=getComputedStyle(posterView),width=posterView.clientWidth-parseFloat(styles.paddingLeft)-parseFloat(styles.paddingRight),height=posterView.clientHeight-parseFloat(styles.paddingTop)-parseFloat(styles.paddingBottom);
 const turned=Math.abs(posterTurns)%2===1,w=image.naturalWidth,h=image.naturalHeight;
 const scale=Math.max(0,Math.min(width/(turned?h:w),height/(turned?w:h)));
 image.style.width=w*scale+'px';image.style.height=h*scale+'px';image.style.transform='rotate('+posterTurns*90+'deg)';
}
$('poster-image').addEventListener('load',fitPoster);
new ResizeObserver(fitPoster).observe(posterView);
function posterSeries(poster){return poster?.instagram?window.showroomInstagramPosts:poster?.lookbook?window.showroomArtwork.filter(item=>item.lookbook):[];}
function showPoster(poster){
 keys.clear();currentPoster=poster;posterTurns=poster.quarterTurns||0;
 const series=posterSeries(poster);
 $('poster-title').textContent=series.length?poster.name+' OF '+series.length:poster.name;
 $('poster-navigation').hidden=!series.length;
 $('poster-previous').disabled=poster.page===1;
 $('poster-next').disabled=poster.page===series.length;
 const mediaVideo=$('poster-video'),isVideo=poster.type==='video';
 mediaVideo.pause();mediaVideo.removeAttribute('src');mediaVideo.load();mediaVideo.hidden=!isVideo;
 $('poster-image').hidden=isVideo;
 $('poster-image').src=poster.file;$('poster-image').alt=poster.alt||(poster.lookbook?'Lookbook photograph '+poster.page:poster.name+' poster');
 if(isVideo){mediaVideo.poster=poster.file;mediaVideo.src=poster.videoFile;mediaVideo.setAttribute('aria-label',poster.alt||poster.name);mediaVideo.load();mediaVideo.play().catch(()=>{});}
 if(!posterDialog.open)posterDialog.showModal();fitPoster();
}
function stepPoster(direction){
 if(!currentPoster?.lookbook&&!currentPoster?.instagram)return;
 const series=posterSeries(currentPoster),next=series[series.indexOf(currentPoster)+direction];
 if(next)showPoster(next);
}
$('poster-previous').onclick=()=>stepPoster(-1);
$('poster-next').onclick=()=>stepPoster(1);
posterDialog.addEventListener('keydown',event=>{
 if(event.target!==$('poster-video')&&(currentPoster?.lookbook||currentPoster?.instagram)&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){
  event.preventDefault();stepPoster(event.key==='ArrowLeft'?-1:1);
 }
});
posterDialog.addEventListener('close',()=>{const video=$('poster-video');video.pause();video.removeAttribute('src');video.load();});
$('close-poster').onclick=()=>posterDialog.close();
posterDialog.addEventListener('click',event=>{if(event.target===posterDialog)posterDialog.close();});
const state={view:'spawn',side:'front',mode:'photo',ready:false,selected:0},keys=new Set();
let hoops=null,multiplayer=null,pendingMultiplayerSpawn=false,expedition=null,arena=null,combat=null,battle=null,fists=null,lastSkinCheck=0,secrets=null,extras=null,ambience=null;
let residents=null,followResident=null,lastResidentShadow=0;
function renderResidents(){
 const entries=residents?.inspect()||window.gardenResidentDefinitions.map(d=>({...d,status:'loading'}));
 $('resident-list').replaceChildren(...entries.map(entry=>{
  const row=document.createElement('li'),image=document.createElement('img'),description=document.createElement('div'),name=document.createElement('strong'),region=document.createElement('small'),status=document.createElement('small'),button=document.createElement('button');
  image.src='/residents/'+entry.id+'.jpg?v='+(entry.assetVersion||3);image.alt='';description.className='resident-description';name.textContent=entry.name;region.textContent=entry.region;
  status.className='resident-status';status.setAttribute('role','status');status.textContent=entry.status==='error'?'Model unavailable':entry.status==='loading'?'Loading...':'';
  description.append(name,region,status);button.className='icon-button';button.disabled=entry.status==='loading';button.dataset.resident=entry.id;
  const retry=entry.status==='error';button.title=retry?'Retry '+entry.name:'Find '+entry.name;button.setAttribute('aria-label',button.title);
  button.innerHTML=retry?'<i data-lucide="refresh-cw"></i>':'<i data-lucide="locate-fixed"></i>';
  button.onclick=()=>retry?residents.retry(entry.id):focusResident(entry.id);
  row.append(image,description,button);return row;
 }));window.lucide?.createIcons();
}
$('open-residents').onclick=()=>{keys.clear();renderResidents();residentDialog.showModal();};
$('close-residents').onclick=()=>residentDialog.close();
residentDialog.addEventListener('close',()=>{keys.clear();requestDraw();});
residentDialog.addEventListener('click',event=>{if(event.target===residentDialog){const r=residentDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)residentDialog.close();}});
$('resident-concepts').onclick=()=>{residentDialog.close();showPoster({name:'Garden residents / full-body concepts',file:'/residents/full-body-concepts.png',alt:'Front and back concept designs for Violet Trickster, Azure Oracle and Gilded Sentinel.'});};
let selectedBook=0,gardenLibrary=null,librarianNPC=null,gardenProps=null,vaultLedge=null;
const conversation=createLibrarianConversation({onOpen(){keys.clear();if(bookDialog.open)bookDialog.close();go('librarian');librarianNPC?.setTalking(true);$('npc-prompt').hidden=true;requestDraw();},onClose(){librarianNPC?.setTalking(false);go('library');requestDraw();}});
$('npc-prompt').onclick=$('talk-librarian').onclick=$('ask-from-books').onclick=()=>conversation.open();
function showBook(index=selectedBook){
 selectedBook=Math.max(0,Math.min(window.showroomBooks.length-1,index));keys.clear();
 const book=window.showroomBooks[selectedBook];
 bookDialog.querySelector('.archive-source').hidden=!!book.uploaded||book.tag==='Atlas pick';
 $('book-cover').src=book.cover;$('book-cover').alt=book.title+' cover';
 $('book-cover').onerror=()=>{$('book-cover').onerror=null;$('book-cover').src=window.communityLibrary.cover(book.title);};
 $('book-title').textContent=book.title;$('book-author').textContent=book.author;
 $('book-category').textContent=book.tag.toUpperCase();$('book-format').textContent=book.sizeMB!=null?'PDF / '+(book.sizeMB<1?'<1':Math.round(book.sizeMB))+' MB':'Librarian Atlas';
 $('read-book').href=book.url;$('read-book').setAttribute('aria-label','Read '+book.title+' (opens in a new tab)');$('read-book').firstChild.textContent=book.sizeMB!=null?'READ PDF ':'OPEN BOOK ';
 $('book-number').textContent=String(selectedBook+1).padStart(2,'0')+' / '+String(window.showroomBooks.length).padStart(2,'0');
 $('previous-book').disabled=selectedBook===0;$('next-book').disabled=selectedBook===window.showroomBooks.length-1;
 [...$('book-list').children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===selectedBook)));
 if(!bookDialog.open)bookDialog.showModal();
}
function renderBookList(){$('book-list').replaceChildren(...window.showroomBooks.map((book,index)=>{
 const button=document.createElement('button'),cover=document.createElement('img'),text=document.createElement('span'),title=document.createElement('strong'),author=document.createElement('small');
 cover.src=book.cover;cover.alt='';title.textContent=book.title;author.textContent=book.author;text.append(title,author);button.append(cover,text);button.onclick=()=>showBook(index);button.setAttribute('aria-pressed','false');return button;
}));$('library-title').textContent='THE OPEN LIBRARY / '+window.showroomBooks.length+' TEXTS';}
renderBookList();
function setShelfPage(page){
 if(!gardenLibrary)return;
 gardenLibrary.setPage(page);
 syncLibraryPickables();
 const count=gardenLibrary.getPageCount(),current=gardenLibrary.getPage();
 $('shelf-page').textContent=(current+1)+' / '+count;
 for(const id of ['shelf-page','previous-shelf','next-shelf'])$(id).hidden=count<=1;
 $('previous-shelf').disabled=current===0;$('next-shelf').disabled=current===count-1;
 if(state.ready){renderer.shadowMap.needsUpdate=true;requestDraw();}
}
function syncLibraryPickables(){
 for(let i=pickables.length-1;i>=0;i--)if(pickables[i].userData.libraryItem||Number.isInteger(pickables[i].userData.bookIndex))pickables.splice(i,1);
 for(const item of gardenLibrary.pickables){item.userData.libraryItem=true;pickables.push(item);}
}
window.communityLibrary=createCommunityLibrary({onChange(data){
 const previousURL=$('read-book').getAttribute('href');
 selectedBook=Math.max(0,window.showroomBooks.findIndex(book=>book.url===previousURL));renderBookList();
 if(gardenLibrary){gardenLibrary.setShared(data);setShelfPage(gardenLibrary.getPage());}
 if(bookDialog.open)showBook();
}});
const updateLibraryStatus=()=>{$('library-shared-status').textContent=window.communityLibrary.availability().reason;};
window.addEventListener('community-library-change',updateLibraryStatus);updateLibraryStatus();
$('read-book').addEventListener('click',()=>{const book=window.showroomBooks[selectedBook];window.communityLibrary.read(book).then(()=>{$('library-shared-status').textContent='On the shared stand: '+book.title;}).catch(error=>{$('library-shared-status').textContent=error.message;});});
$('previous-shelf').onclick=()=>setShelfPage(gardenLibrary.getPage()-1);
$('next-shelf').onclick=()=>setShelfPage(gardenLibrary.getPage()+1);
const uploads=createLibraryUploads({
 onOpen(){keys.clear();if(bookDialog.open)bookDialog.close();if(librarianDialog.open)librarianDialog.close();$('shelf-actions').hidden=true;$('npc-prompt').hidden=true;},
 onClose(){if(state.ready)requestDraw();},
 onBooksChanged(index){renderBookList();if(Number.isInteger(index)&&index>=0)selectedBook=index;const book=window.showroomBooks[selectedBook],uploads=window.showroomBooks.filter(item=>item.uploaded);setShelfPage(book?.uploaded?uploads.findIndex(item=>item.url===book.url):gardenLibrary?.getPage()||0);if(bookDialog.open)showBook();if(state.view==='library')document.querySelector('.world-caption .edition').textContent='THE OPEN LIBRARY / '+window.showroomBooks.length+' TEXTS';}
});
$('open-library').onclick=$('browse-library').onclick=()=>showBook();
$('close-library').onclick=()=>bookDialog.close();
$('previous-book').onclick=()=>showBook(selectedBook-1);$('next-book').onclick=()=>showBook(selectedBook+1);
bookDialog.addEventListener('click',event=>{if(event.target===bookDialog){const r=bookDialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)bookDialog.close();}});
bookDialog.addEventListener('close',()=>{keys.clear();requestDraw();});
const collection=window.showroomCollection,models=new Map(),modelJobs=new Map(),rackModels=new Map(),rackFailures=new Set();
let productGeneration=0,wants3D=false,rackLoading=false;
const shop=createGarmentShop({collection,onOpen(){keys.clear();if(dialog.open)dialog.close();},onSelect:index=>{inspect('front',index);if(!$('show-3d').disabled)$('show-3d').click();},onClose(){keys.clear();if(state.ready)requestDraw();}});
let collectionRack=null,pockets=null,museum=null,museumFall=null;
let spinViewer=null,wallFilm=null,instagramSlideshow=null;
let filmHint='Loading the video…',filmStatus='loading';
function updateFilmStatus(status){
 filmStatus=status;
 filmHint=status==='loading'?'Loading the video…':status==='unavailable'?"The video couldn’t load. Try again or watch on YouTube.":status==='blocked'?'Press Play on the video to begin.':'Use the video controls for volume, pause or fullscreen.';
 $('retry-film').hidden=state.view!=='film'||status!=='unavailable';
 if(state.view==='film')$('world-hint').textContent=filmHint;
}
function showSide(side){wants3D=false;state.mode='photo';spinViewer?.hide();$('garment-viewer').hidden=true;imageScroll.hidden=false;$('auto-spin').hidden=true;$('model-status').hidden=true;$('retry-model').hidden=true;$('show-3d').classList.remove('active');$('show-3d').setAttribute('aria-pressed','false');const item=collection[state.selected],images=item.images||[item.image].filter(Boolean),sideIndex=side==='back'?Math.min(1,images.length-1):0;state.side=sideIndex===1?'back':'front';$('detail-image').src=images[sideIndex];$('detail-image').alt=item.imageAlt||item.name+' product photograph';$('image-caption').textContent=String(sideIndex+1).padStart(2,'0')+' / '+item.name.toUpperCase();for(const name of ['front','back']){$('show-'+name).classList.toggle('active',state.side===name);$('show-'+name).setAttribute('aria-pressed',String(state.side===name));}$('show-back').disabled=images.length<2;setZoom(100);}
const imageScroll=$('image-scroll');let zoom=100,imageDrag=null,imageClickUntil=0;
function setZoom(value){
 value=Math.max(100,Math.min(250,Number(value)));const factor=value/zoom;
 const left=(imageScroll.scrollLeft+imageScroll.clientWidth/2)*factor-imageScroll.clientWidth/2;
 const top=(imageScroll.scrollTop+imageScroll.clientHeight/2)*factor-imageScroll.clientHeight/2;
 zoom=value;if(state.mode==='3d')spinViewer?.setZoom(value);$('zoom').value=value;$('zoom-output').textContent=value+'%';$('zoom-surface').style.width=value+'%';$('zoom-surface').style.height=value+'%';
 imageScroll.classList.toggle('zoomed',value>100);$('image-help').textContent=state.mode==='3d'?'DRAG TO ROTATE':value>100?'DRAG TO EXPLORE':'ZOOM TO EXPLORE';$('zoom-out').disabled=value===100;$('zoom-in').disabled=value===250;
 imageScroll.scrollTo({left:value===100?0:left,top:value===100?0:top});
}
function show3D(){if(!spinViewer||!models.has(state.selected))return;state.mode='3d';imageScroll.hidden=true;$('garment-viewer').hidden=false;$('auto-spin').hidden=false;$('model-status').hidden=false;for(const name of ['front','back']){$('show-'+name).classList.remove('active');$('show-'+name).setAttribute('aria-pressed','false');}$('show-3d').classList.add('active');$('show-3d').setAttribute('aria-pressed','true');spinViewer.show();setZoom(100);updateSpinButton();}
function request3D(){
 if(!spinViewer||!collection[state.selected].model)return;
 const generation=productGeneration,index=state.selected;wants3D=true;$('model-status').hidden=false;$('model-status').textContent='Loading Ghost Studio model...';$('retry-model').hidden=true;$('show-3d').disabled=true;
 loadCollectionModel(index).then(model=>{if(model&&generation===productGeneration&&wants3D&&dialog.open)show3D();}).catch(()=>{}).finally(()=>{if(generation===productGeneration)$('show-3d').disabled=!spinViewer;});
}
function updateSpinButton(){const active=spinViewer?.isAuto()||false;$('auto-spin').setAttribute('aria-pressed',String(active));$('auto-spin').textContent=active?'PAUSE SPIN Ⅱ':'START SPIN ↻';}
function updateProduct(side='front'){
 ++productGeneration;wants3D=false;
 spinViewer?.reset();
 const item=collection[state.selected];
 $('collection-select').replaceChildren(...collection.flatMap((entry,index)=>{if(shop.isOpen()&&!(entry.images||[]).some(src=>src.startsWith('/products/')))return [];const option=document.createElement('option');option.value=index;option.textContent=entry.name;return [option];}));
 $('collection-select').value=String(state.selected);
 $('product-title').textContent=item.name;$('piece-number').textContent='PIECE '+(state.selected+1)+' / '+collection.length;
 document.querySelector('.product-description').textContent=item.description||'';
 $('model-status').textContent=item.modelNote||'';
 $('retry-model').hidden=true;$('show-3d').disabled=!spinViewer||!item.model;
 showSide(side);
 // Off the rack: straight to the shop's own page for this piece (price, sizes, bag). From the shop you are there already.
 $('product-buy').hidden=shop.isOpen()||!shop.has(state.selected);
 $('return-product-label').textContent=shop.isOpen()?'BACK TO SHOP':'RETURN TO SHOWROOM';
 $('show-front').textContent=item.photoViews?.[0]||'FRONT';$('show-back').textContent=item.photoViews?.[1]||'BACK';
}
function inspect(side='front',index=state.selected){
 keys.clear();state.selected=index;if(!dialog.open)dialog.showModal();updateProduct(side);
}
$('collection-select').replaceChildren(...collection.map((item,index)=>{const option=document.createElement('option');option.value=index;option.textContent=item.name;return option;}));
$('collection-select').onchange=event=>inspect('front',Number(event.target.value));
$('retry-model').onclick=request3D;
$('product-buy').onclick=()=>shop.openPiece(state.selected);
function loadCollectionModel(index){
 const item=collection[index];if(!item.model||!window.ShowroomGLTFLoader)return Promise.resolve(null);
 function display(model){if(state.selected===index){spinViewer?.setModel(model);$('show-3d').disabled=!spinViewer;$('model-status').textContent=item.modelNote;$('retry-model').hidden=true;}return model;}
 if(models.has(index))return Promise.resolve(display(models.get(index)));
 if(modelJobs.has(index))return modelJobs.get(index).then(display);
 const job=edenGarment(THREE,item).then(model=>{
  models.set(index,model);
  return display(model);
 }).catch(error=>{if(state.selected===index&&wants3D&&dialog.open){$('model-status').textContent='The 3D model could not load. Product photos are still available.';$('retry-model').hidden=false;}throw error;}).finally(()=>modelJobs.delete(index));
 modelJobs.set(index,job);return job;
}
function rackStatus(){
 $('collection-status').textContent=rackModels.size+'/'+collection.length+' 3D MODELS'+(rackFailures.size?' / '+rackFailures.size+' UNAVAILABLE':' / GHOST STUDIO');
 $('retry-rack').hidden=!rackFailures.size||rackLoading;
}
const nearMuseumDoor=(r=12)=>{if(!museum?.toReal||museum.inside(camera.position))return false;const l=museum.toReal(camera.position);return Math.hypot(l.x,l.z)<r;};
const isUnder=(o,root)=>{for(;o;o=o.parent)if(o===root)return true;return false;};
async function loadRackModels(){
 if(rackLoading||!collectionRack)return;rackLoading=true;rackStatus();
 const queue=collection.map((_,i)=>i).filter(i=>!rackModels.has(i));
 const near=()=>camera.position.distanceTo(collectionRack.rack.getWorldPosition(new T.Vector3()))<18||state.view==='approach'||nearMuseumDoor();
 async function worker(){while(queue.length&&near()){const index=queue.shift(),item=collection[index];try{
  const model=await edenGarment(THREE,item,mobileDevice?512:1024);
  for(const map of model.userData.maps||[]){await new Promise(r=>setTimeout(r,0));renderer.initTexture(map);}
  // Rack pieces occupy a small part of the screen. Keep their detailed mesh,
  // but upload display-sized maps; the separate inspection model keeps originals.
  await window.prepareWorldModel?.(THREE,model,{renderer,camera,scene,maxTextureSize:mobileDevice?512:1024,toneMapping:museum?.far&&collectionRack.rack.parent&&isUnder(collectionRack.rack,museum.far)?gradeFor(true)[0]:null});
  rackModels.set(index,model);rackFailures.delete(index);const placed=collectionRack.place(index,model);placed?.traverse(n=>{if(n.isMesh)pickables.push(n);});
  renderer.shadowMap.needsUpdate=true;requestDraw();
 }catch{rackFailures.add(index);}rackStatus();await new Promise(resolve=>setTimeout(resolve,35));}}
 await worker();rackLoading=false;rackStatus();
}
$('retry-rack').onclick=loadRackModels;
window.addEventListener('online',()=>{if(rackFailures.size)loadRackModels();});
$('show-front').addEventListener('click',()=>{wants3D=false;});$('show-back').addEventListener('click',()=>{wants3D=false;});
$('show-3d').onclick=request3D;$('auto-spin').onclick=()=>{spinViewer?.setAuto(!spinViewer.isAuto());updateSpinButton();};$('garment-viewer').addEventListener('garmentzoom',event=>setZoom(event.detail));
$('garment-viewer').addEventListener('viewerfailed',()=>{showSide(state.side);spinViewer=null;$('show-3d').disabled=true;});
dialog.addEventListener('close',()=>{wants3D=false;spinViewer?.hide();updateSpinButton();});
function close(){dialog.close();}
$('view-product').onclick=$('inspect-jacket').onclick=$('fallback-inspect').onclick=shop.open;$('show-front').onclick=()=>showSide('front');$('show-back').onclick=()=>showSide('back');$('close-product').onclick=close;$('return-room').onclick=close;$('zoom').oninput=event=>setZoom(event.target.value);
if(new URLSearchParams(location.search).get('shop')==='1')shop.open();
$('zoom-out').onclick=()=>setZoom(zoom-25);$('zoom-in').onclick=()=>setZoom(zoom+25);$('zoom-reset').onclick=()=>setZoom(100);
imageScroll.addEventListener('pointerdown',event=>{if(zoom===100||event.pointerType==='touch'||event.button!==0)return;imageDrag={id:event.pointerId,x:event.clientX,y:event.clientY,left:imageScroll.scrollLeft,top:imageScroll.scrollTop,moved:false};imageScroll.setPointerCapture(event.pointerId);});
imageScroll.addEventListener('pointermove',event=>{if(!imageDrag)return;const dx=event.clientX-imageDrag.x,dy=event.clientY-imageDrag.y;if(Math.abs(dx)+Math.abs(dy)>4)imageDrag.moved=true;if(imageDrag.moved){imageScroll.classList.add('panning');imageScroll.scrollLeft=imageDrag.left-dx;imageScroll.scrollTop=imageDrag.top-dy;}});
function endImageDrag(event){if(imageDrag?.moved)imageClickUntil=performance.now()+300;if(imageScroll.hasPointerCapture(event.pointerId))imageScroll.releasePointerCapture(event.pointerId);imageDrag=null;imageScroll.classList.remove('panning');}
imageScroll.addEventListener('pointerup',endImageDrag);imageScroll.addEventListener('pointercancel',endImageDrag);
imageScroll.addEventListener('click',()=>{if(performance.now()>imageClickUntil)setZoom(zoom===100?200:100);});
imageScroll.addEventListener('keydown',event=>{if(event.key==='Enter'){setZoom(zoom===100?200:100);event.preventDefault();}});
$('spawn').disabled=true;$('approach').disabled=true;$('wall-view').disabled=true;$('film-view').disabled=true;$('film-view').hidden=true;
dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)close();}});
dialog.addEventListener('keydown',event=>{if(!['INPUT','SELECT','BUTTON'].includes(event.target.tagName)&&event.target!==imageScroll&&event.target!==$('garment-viewer')&&(event.key==='ArrowLeft'||event.key==='ArrowRight')){showSide(state.side==='front'?'back':'front');event.preventDefault();}});
// A failed download (the game host restarting, a dropped request) reloads once instead of leaving the flat fallback up.
function retryLoad(){try{const key='eden-load-retry',last=Number(sessionStorage.getItem(key))||0;if(Date.now()-last<60000)return false;sessionStorage.setItem(key,String(Date.now()));}catch{return false;}console.warn('Eden failed to load; retrying.');setTimeout(()=>location.reload(),4000);return true;}
function fallback(retry){if(retry&&retryLoad())return;instagramSlideshow?.destroy();instagramSlideshow=null;wallFilm?.destroy();wallFilm=null;$('film-link').hidden=false;state.ready=false;$('loading').hidden=true;$('fallback').hidden=false;$('scene').hidden=true;$('spawn').disabled=true;$('approach').disabled=true;$('wall-view').disabled=true;$('film-view').disabled=true;$('movement-hint').textContent='EXPLORE THE PRODUCT PHOTOS';$('world-hint').textContent='Select the vault to inspect product photography.';}
if(!window.THREE){fallback(true);return;}
const T=THREE,stage=$('scene');let renderer;
const renderProfile=edenRenderProfile({width:stage.clientWidth}),mobileDevice=renderProfile.mobile;
// After a lost graphics context (see webglcontextlost below) the reloaded page draws a little lighter for a while.
const recoveringGL=(()=>{try{return Date.now()-(Number(sessionStorage.getItem('eden-gl-lost'))||0)<10*60000;}catch{return false;}})();
if(recoveringGL&&mobileDevice)renderProfile.max=Math.min(renderProfile.max,.75);
// Layout reads belong to resize observers, not to every projected HUD label.
const viewport={width:stage.clientWidth,height:stage.clientHeight};let shelfWidth=160;
new ResizeObserver(entries=>{const entry=entries[0];if(entry.contentRect.width>0)shelfWidth=entry.contentRect.width;}).observe($('shelf-actions'));
// The renderer and the lights are the shared engine's (eden-quality.js).
try{renderer=window.edenCreateRenderer(T,{alpha:true,antialias:renderProfile.antialias,ratio:renderProfile.max,width:stage.clientWidth,height:stage.clientHeight,mobile:mobileDevice});}catch{fallback();return;}
renderer.setClearColor(0xc7d9b8,0);stage.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','Garden of Eden with a sunlit fruit tree, wildflowers, a reflective pond, stone paths and the Break Thy Rule collection in an open garden pavilion.');renderer.domElement.setAttribute('role','img');
window.showroomEnableKTX2(renderer);
window.edenBaked=window.createEdenBakedLight(T,{beyondUrl:'/assets/beyond-night/',onShadowChange:()=>{renderer.shadowMap.needsUpdate=true;}}); // before any material compiles
const scene=new T.Scene();scene.background=null;
// The world root never moves. Left on, its own matrix update marked every object in the scene as changed every
// frame, so all ~4,600 objects re-multiplied their world matrices (frozen scenery included); now only what moved does.
scene.matrixAutoUpdate=false;scene.updateMatrix();
// World roots whose still objects stop recomposing their matrices every frame (static-freeze.js).
const staticFreeze=window.createStaticFreeze?.(T,scene,['Beyond Eden / the old civilization','Garden of Eden','Pyramid at the end of the road','Parkour grips','Eden sky box']);window.__staticFreeze=staticFreeze;
// Phones skip drawing objects only a few pixels across (eden-quality.js); combat effects always draw.
const smallCull=renderProfile.mobile&&!/[?&]cull=0/.test(location.search)?window.createSmallCull?.(T,{ratio:.011,keep:['Combat effects']}):null;smallCull?.set(true);window.__smallCull=smallCull;const twins=smallCull&&window.createTwins?window.edenTwins=window.createTwins(T,scene):null;
const camera=new T.PerspectiveCamera(44,stage.clientWidth/stage.clientHeight,.05,220),aim=new T.Vector3(0,1.2,-1.4),targetAim=aim.clone(),targetPosition=new T.Vector3();
renderer.domElement.tabIndex=-1;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const {hemi,sun:light,fill}=window.edenLightRig(T,scene);Object.assign(light.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:110});light.shadow.radius=3;
const lighting=createEdenLighting(T,renderer,scene,{sun:light,hemi,camera,mobile:mobileDevice});window.edenLighting=lighting;window.edenScene=scene;window.edenCamera=camera;
const post=createEdenPost(T,renderer,scene,camera,{enabled:!mobileDevice});window.edenPost=post;window.edenFollowStyle?.(post,()=>{try{requestDraw();}catch{}});
// Slow frames lower the pixel ratio first; still slow at the floor, the post effects step down: the realism extras
// (wet ground, motion blur, depth of field, cloud shadows, haze, eye adaptation, air particles), then ambient occlusion,
// then light shafts and lens flare, then bloom.
const postSteps=window.edenGraphics.shed;let postStep=0;
const quality=createAdaptiveResolution(renderer,{...renderProfile,remember:renderProfile.mobile?'btr-sharpness':null,place:'eden',onFloor(){shadowsGivenUp=true;if(postStep<postSteps.length){const step=postSteps[postStep++];post.set(step);if('air' in step){realism={clouds:0,dof:0};realismShown='';atmosphere?.set({dust:0,fireflies:0,cones:0,life:0});}requestDraw();}}});window.edenQuality=quality;
// Graphics setting (PLAY menu): Low keeps laptops and phones smooth, High turns everything on. The first visit picks
// one from the device (phones and small or low-memory machines: Low; integrated GPUs: Medium; otherwise High).
const GRAPHICS=window.edenGraphics.levels;   // eden-quality.js: one table for Eden, Nu Apple, Beyond Eden and the Free World
function autoGraphics(){
 if(mobileDevice||(navigator.deviceMemory&&navigator.deviceMemory<=4))return 'low';
 try{const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info'),name=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'';if(/intel|uhd|iris|mali|adreno|powervr|swiftshader|llvmpipe/i.test(name))return 'medium';}catch{}
 return 'high';
}
const pushFeet=new T.Vector3(),ambienceFacing=new T.Vector3(),ambienceFlock=new T.Vector3();
let graphics='high',photoreal=null,atmosphere=null,realism={clouds:0,dof:0},realismShown='';
function setGraphics(level,{save=true}={}){
 const q=GRAPHICS[level]||GRAPHICS.medium;graphics=GRAPHICS[level]?level:'medium';postStep=0;realismShown='';
 post.set({enabled:q.post,samples:q.samples,ao:q.ao,bloom:q.bloom,rays:q.rays,flare:q.flare,glare:q.glare,exposure:q.exposure,haze:q.haze,wet:q.wet,motionBlur:reduced?0:q.motionBlur});realism={clouds:q.clouds,dof:q.dof};atmosphere?.set({dust:q.air,fireflies:q.air,cones:q.air,life:q.air});
 quality.setMax(Math.min(devicePixelRatio,q.ratio,mobileDevice?renderProfile.max:Infinity));lighting.set({shadowSize:q.shadow});renderer.shadowMap.needsUpdate=true;photoreal?.set(q.photo||false);
 if(save){try{localStorage.setItem('eden-graphics',graphics);}catch{}requestDraw();}
}
{let saved=null;try{saved=localStorage.getItem('eden-graphics');}catch{}setGraphics(GRAPHICS[saved]?saved:autoGraphics(),{save:false});}
try{const response=await fetch('/night-layout.json?v=3');if(!response.ok)throw new Error('Night district unavailable');window.nightLayout=await response.json();}catch(error){fallback(true);return;}
const garden=createEdenGarden(T,scene,{reduced,mobile:mobileDevice,onChange:requestDraw});
photoreal=window.edenPhotorealGarden=createEdenPhotoreal(T,{renderer,scene,camera,garden,lighting,post,requestDraw});
// Lens flare and god rays from the sky's sun; glare from the night district's lanterns while it is on screen.
post.setLights({sky:garden.sky,lamps:()=>garden.nightBuilt()&&garden.district.root.visible?garden.district.lamps:null,air:()=>garden.altar?.group.visible?garden.altar.air:null});
// Dust by day, fireflies and lantern light cones at night (eden-atmosphere.js); off on Low.
atmosphere=window.createEdenAtmosphere?.(T,scene,camera,{getNight:()=>post.night(),getLamps:()=>garden.nightBuilt()&&garden.district.root.visible?garden.district.lamps:null,isGarden:p=>p.z>-21&&!pockets?.inside(p),calm:()=>!!hoops?.playing(),reduced})||null;
atmosphere?.set({dust:GRAPHICS[graphics].air,fireflies:GRAPHICS[graphics].air,cones:GRAPHICS[graphics].air,life:GRAPHICS[graphics].air});
// Koi in the garden pond (eden-koi.js): one instanced draw, shaded and swimming in the shader.
const koi=window.createEdenKoi?.(T,garden.pond?.water,{mobile:mobileDevice})||null;
const nightLaunch=document.createElement('button');nightLaunch.id='night-launch';nightLaunch.textContent='NU APPLE';nightLaunch.title='Night expeditions';$('amphitheater-view').after(nightLaunch);
const arenaLaunch=document.createElement('button');arenaLaunch.id='arena-launch';arenaLaunch.textContent='ARENA';arenaLaunch.title='PvP arena: swords and crossbows';arenaLaunch.hidden=!window.showroomDeployment?.realtime;nightLaunch.after(arenaLaunch);arenaLaunch.onclick=()=>{if(battle?.active())battle.exit();arena?.enter();};
const rangeLaunch=document.createElement('button');rangeLaunch.id='range-launch';rangeLaunch.textContent='RANGE';rangeLaunch.title='Firing range · 1–4 to draw a weapon';arenaLaunch.after(rangeLaunch);rangeLaunch.onclick=()=>{if(!state.ready)return;if(battle?.active())battle.exit();if(arena?.active())arena.leave?.();combat?.enterRange();};
// Offline battle mode (battle-arena.js): the player and 7 test bots in The Commons of Beyond Eden. ARENA above is the online PvP arena.
const battleLaunch=document.createElement('button');battleLaunch.id='battle-launch';battleLaunch.textContent='OPEN MATCH';battleLaunch.title='Nu Apple: the open match';rangeLaunch.after(battleLaunch);battleLaunch.onclick=()=>{if(state.ready&&battle){if(expedition?.active())expedition.leave();combat?.leaveRange?.();if(arena?.active())arena.leave?.();garden.skybox.open?.();window.breakThyRuleShowroom.teleport(garden.road.x,garden.road.door-2.6,Math.PI);battle.enter();}};
const amphitheater=createAmphitheater(T,scene,{reduced});
const music=createGardenMusic({requestDraw,onOpen(){keys.clear();}});
residents=createGardenResidents(T,scene,{reduced,renderer,sky:garden.sky,onChange(){if(residentDialog.open)renderResidents();if(state.ready){renderer.shadowMap.needsUpdate=true;requestDraw();}}});
const chrome=new T.MeshStandardMaterial({color:0xaeb0b2,metalness:.45,roughness:.3});
const rails=[],garments=[],pickables=[...amphitheater.pickables,...garden.skybox.pickables];let posterMeshes=[];
librarianNPC=createLibrarianNPC(T,scene,{reduced,onLoad(){pickables.push(...librarianNPC.pickables);renderer.shadowMap.needsUpdate=true;requestDraw();}});
function rod(parent,from,to,r=.014,material=chrome){const a=new T.Vector3(...from),b=new T.Vector3(...to),d=b.clone().sub(a);const mesh=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),16),material);mesh.position.copy(a.add(b).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());mesh.castShadow=true;parent.add(mesh);return mesh;}
const loader=new T.TextureLoader();
const texturePaths=[collection[0].images[0],collection[0].images[1]||collection[0].images[0],...window.showroomArtwork.map(poster=>poster.textureFile||poster.file),'/logo.png'];
Promise.resolve(texturePaths.map(path=>{const texture=showroomAssets.texture(T,path,requestDraw);texture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return texture;})).then(async allTextures=>{
garden.ready.then(requestDraw);
gardenLibrary=createGardenLibrary(T,scene,requestDraw);
// Batch hand-built static scenery once it has loaded (draw calls, not triangles, dominate these groups).
Promise.allSettled([garden.ready,gardenLibrary.ready]).then(()=>{
 const stats={};
 // The Photoreal setting may already have hidden these; they still merge, for when it is switched off.
 const swapped=[garden.stones,garden.pond.lilies],shown=swapped.map(o=>o.visible);for(const o of swapped)o.visible=true;
 for(const [name,options] of [['Garden of Eden',{skip:o=>o.name==='Endless road section'||o.name==='Eden stones'||o.name==='Eden lilies'}],['Eden stones',{}],['Eden lilies',{}],['Eden amphitheater',{}],['Museum',{skip:o=>o.layers.mask===4}],['Break Thy Rule garden pavilion',{}],['Open library beside the apple tree',{skip:o=>o.userData.dynamic}]])stats[name]=mergeStaticMeshes(T,scene.getObjectByName(name),options);
 // Things under about a hand's width are smaller than a texel of the sun's shadow map: they add a draw each time the
 // shadows are redrawn and nothing to the picture, so they stop casting (knobs, brass fittings, small plaques).
 {let small=0;const ball=new T.Sphere();scene.updateMatrixWorld(true);scene.traverse(o=>{if(!o.isMesh||!o.castShadow||o.isSkinnedMesh||o.isInstancedMesh||!o.geometry?.attributes?.position)return;
   if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);if(ball.radius<.16){o.castShadow=false;small++;}});stats.smallShadows=small;}
 swapped.forEach((o,i)=>{o.visible=shown[i];});
 window.edenBatching=stats;renderer.shadowMap.needsUpdate=true;requestDraw();
});
gardenProps=createGardenProps(T,scene,{camera,renderer,flora:()=>garden.flora,onChange(){renderer.shadowMap.needsUpdate=true;requestDraw();}});
// A low stone ledge by the white pavilion, more than 4 m from the Trickster's patrol (residents.js; his fists take
// over the body within 3.5 m): run at it and jump to vault it (player-movement.js tryVault).
vaultLedge=(()=>{
 const W=2.6,D=.42,H=.72,cx=-8.6,cz=10.3,base=groundHeight(new T.Vector3(cx,0,cz)),g=new T.Group();g.name='Vault ledge';
 // The garden's own scanned stone, laid in metres so it is not stretched; two courses of blocks, a cap and a foot.
 const own=color=>{const m=garden.stone.clone();m.color.set(color);return m;},stone=own(0xb9b4a6),cap=own(0xd2ccbc);
 const metres=(w,h,d)=>{const b=new T.BoxGeometry(w,h,d),p=b.attributes.position,n=b.attributes.normal,u=b.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i))*.8,(Math.abs(n.getY(i))>.5?p.getZ(i):p.getY(i))*.8);return b;};
 const wall=new T.Mesh(metres(W-.05,H-.08,D-.05),stone);wall.position.y=(H-.08)/2;const blocks=[];
 for(let r=0;r<2;r++)for(let k=0,n=r?4:5;k<n;k++){const w=r?(k===0||k===3?.52:.76):(k===0||k===4?.32:.64),x=r?[-1.04,-.4,.4,1.04][k]:[-1.13,-.65,0,.65,1.13][k],b=new T.Mesh(metres(w-.022,.29,D),stone);b.position.set(x,.09+.15+r*.305,0);blocks.push(b);}
 const foot=new T.Mesh(metres(W+.06,.1,D+.06),cap);foot.position.y=.04;
 const top=new T.Mesh(metres(W+.08,.08,D+.08),cap);top.position.y=H-.04;
 for(const m of [wall,top,foot,...blocks]){m.castShadow=m.receiveShadow=true;g.add(m);}
 g.position.set(cx,base,cz);scene.add(g);
 return {blocks:p=>g.visible&&Math.abs(p.x-cx)<W/2+.25&&Math.abs(p.z-cz)<D/2+.25,group:g};// hidden (and not solid) outside Eden: worlds.js hides unclaimed scene roots
})();
gardenLibrary.ready.then(requestDraw);
setShelfPage(0);
const textures=allTextures.slice(0,2);
const roomData=createWhiteRoom(T,scene,allTextures.slice(2,2+window.showroomArtwork.length),allTextures[allTextures.length-1]);
posterMeshes=roomData.posterMeshes;
// The black box (in the valley) and the museum (beside the library) are bigger inside: see pocket-worlds.js.
pockets=createPocketWorlds(T,scene,renderer,camera);pockets.grade=gradeFor;worlds=window.createWorlds?.({T,scene,renderer,camera,requestDraw});createBlackBox(T,pockets);museum=createMuseum(T,pockets,{onChange:requestDraw,camera,stage});pickables.push(...museum.pickables);
// The door at the end of the museum's Gallery Two drops you out of the sky over the spawn (museum-fall.js).
museumFall=window.createMuseumFall?.(T,{museum,stage,camera,targetPosition,targetAim,motion,walkVelocity,keys,viewport,reduced,finePointer,playerBody,fallDown,groundHeight,blocked:obstacle,modalOpen,requestDraw,whoosh:k=>footsteps?.whoosh?.(k),
 canUse:()=>state.ready&&['free','spawn'].includes(state.view)&&!expedition?.active()&&!battle?.active()&&!arena?.active(),leave:()=>{go('spawn',true);freeView();},
 landing:()=>{const p=window.showroomCameraView(stage.clientWidth/stage.clientHeight,'spawn');return {position:new T.Vector3(...p.position),aim:new T.Vector3(...p.aim)};}})||null;
if(museumFall)museum.onEndDoor=()=>museumFall.open();
pickables.push(...posterMeshes);
const galleryLinks=[window.showroomArtwork.find(poster=>poster.lookbook),window.showroomInstagramPosts[0],...window.showroomArtwork.filter(poster=>!poster.lookbook)].filter(Boolean);
const wallSwitch=document.createElement('button');wallSwitch.id='gallery-shop-photos';wallSwitch.textContent='SHOP PHOTOS';wallSwitch.onclick=shop.open;
$('poster-links').replaceChildren(wallSwitch,...galleryLinks.map(poster=>{const button=document.createElement('button');button.textContent=poster.lookbook?'PHOTOS · '+collection.length:poster.label;button.setAttribute('aria-label',poster.lookbook?'View all '+collection.length+' product photographs':'View '+poster.name);button.onclick=()=>showPoster(poster);return button;}));
collectionRack=createCollectionRack(T,scene,chrome,rod);museum.adopt(roomData.room,collectionRack.rack);rails.push(collectionRack.rack);collectionRack.rack.traverse(node=>{if(Number.isInteger(node.userData.collectionIndex))pickables.push(node);});
$('collection-status').textContent=collection.length+' GARMENTS / GHOST STUDIO';
try{spinViewer=createSpinViewer({element:$('garment-viewer'),textures,onAngle:degrees=>{$('image-caption').textContent='360° / '+String(degrees).padStart(3,'0')+'°';},onInteraction:updateSpinButton});$('show-3d').disabled=!collection[state.selected].model;}catch(error){console.warn('360 viewer unavailable; photographs remain available.');}
if(GRAPHICS[graphics]?.photo)photoreal.set(GRAPHICS[graphics].photo);state.ready=true;window.edenUploadPacer?.attach(renderer,{onUpload:requestDraw});$('spawn').disabled=false;$('approach').disabled=false;$('wall-view').disabled=false;$('loading').hidden=true;go('spawn',true);requestDraw();
$('library-view').disabled=false;
$('open-residents').disabled=false;
$('amphitheater-view').disabled=false;
if(pendingMultiplayerSpawn)enterMultiplayer();
}).catch(()=>fallback(true));
let frame=0,previous=0,drag=null,suppressClickUntil=0;
const motion=createPlayerMotion(),walkVelocity=new T.Vector3(),sway=createCameraSway(T,{reduced});
const moveKeys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);
const finePointer=matchMedia('(pointer: fine)').matches;
$('movement-hint').textContent=finePointer?'W A S D TO MOVE / CLICK TO LOOK · C CROUCH':'DRAG TO LOOK / TAP TO EXPLORE';
function requestDraw(){if(!frame&&pageActive())frame=requestAnimationFrame(draw);}
// Hit-stop: on a solid hit the picture holds for a few hundredths of a second, which is what sells the impact.
let hitStopUntil=0;function hitStop(ms){if(!reduced)hitStopUntil=Math.max(hitStopUntil,performance.now()+ms);}
// F9: frame rate, frame times and draw calls, to see what the game is doing on this machine.
let lastShiftShown=null,socialShift=null,perfBox=null,perfOn=false;const perf={n:0,sum:0,worst:0,at:0};
function perfFrame(raw){if(!perfOn||!raw)return;perf.n++;perf.sum+=raw;perf.worst=Math.max(perf.worst,raw);const now=performance.now();if(now-perf.at<500)return;perf.at=now;
 const i=renderer.info.render;perfBox.textContent=`${Math.round(perf.n/perf.sum)} FPS · ${(perf.sum/perf.n*1000).toFixed(1)} ms avg · ${(perf.worst*1000).toFixed(0)} ms worst · ${i.calls} draws · ${Math.round(i.triangles/1000)}k tris · ${graphics.toUpperCase()} · ×${renderer.getPixelRatio().toFixed(2)}`;perf.n=perf.sum=perf.worst=0;}
document.addEventListener('keydown',e=>{if(e.key!=='F9')return;e.preventDefault();perfOn=!perfOn;if(!perfBox){perfBox=document.createElement('div');perfBox.id='perf-hud';perfBox.style.cssText='position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:80;background:rgba(0,0,0,.6);color:#9effa8;font:600 11px monospace;padding:4px 10px;pointer-events:none;letter-spacing:.04em';document.body.append(perfBox);}perfBox.hidden=!perfOn;perfBox.textContent='measuring…';requestDraw();});
// ?slowmo=0.25 runs the whole game clock at a quarter speed, for checking animations frame by frame.
const SLOWMO=Math.min(1,Math.max(.05,+new URLSearchParams(location.search).get('slowmo')||1));
// One frame that throws must not freeze the game: log it, draw again, and give up only after 30 failures in a row.
let drawErrors=0,hiddenAt=0,nightFetched=false;
// A phone that cannot keep up leaves out more of what is small and far (eden-quality.js); loading does not count.
const loadShed=smallCull&&window.createLoadShed?window.edenLoadShed=window.createLoadShed({onLevel(n){smallCull.scale([1,1.45,2,2.7][n]);}}):null;
function draw(time){try{const began=performance.now();drawFrame(time);if(!worlds?.loading()){const ms=performance.now()-began;loadShed?.frame(time,ms);quality.worked(ms);}drawErrors=0;}catch(e){frame=0;previous=0;if(++drawErrors<=30){console.error('Eden frame failed; carrying on.',e);requestDraw();}else if(drawErrors===31)console.error('Eden stopped drawing after 30 failed frames in a row.',e);}}
function drawFrame(time){frame=0;if(!pageActive()){previous=0;quality.pause();return;}if(!state.ready)return;window.edenUploadPacer?.tick();
 // Behind the opaque loading screen the world only has to keep moving along, not run at 60 steps a second: those hidden
 // frames took a third of the way into Nu Apple.
 if(worlds?.covered?.()){if(time-hiddenAt<140){requestDraw();return;}hiddenAt=time;}
 staticFreeze?.update(time);smallCull?.eye(camera.position);twins?.sync();if(lookLocked&&modalOpen())document.exitPointerLock?.();if(worlds?.loading()){quality.pause();if(worlds.covered?.())quality.place(worlds.world());}else quality.frame(time,!!previous);const melee=window.EdenMelee?.timeScale?.()??1,cineScale=cine?.timeScale?.()??1,raw=Math.min((time-(previous||time))/1000,.25)*SLOWMO*melee*cineScale*faithScale(),dt=Math.min(raw,.05);previous=time;if(melee<1||cineScale<1)requestDraw();perfFrame(raw);
 // Movement and the match run in steps of at most 50 ms, so a long frame catches up instead of slowing the game down
 // and snapping back (what reads as rubber banding when the frame rate dips).
 const steps=Math.max(1,Math.ceil(raw/.05-1e-6)),sdt=(raw||.016)/steps;
 // A match waits behind a loading screen: its clock stands still and no bot moves or shoots until you can see it.
 const matchWaits=!!worlds?.loading()&&!!battle?.active();
 for(let i=0;i<steps;i++){if(playerBail?.active){playerBail.update(sdt);const delta=playerBail.cameraTarget.clone().sub(targetPosition);targetPosition.add(delta);targetAim.add(delta);}else{if(modalOpen()||worlds?.loading())walkVelocity.set(0,0,0);else if(garden.city?.driving?.()||hoops?.playing())walkVelocity.set(0,0,0);else if(movement.needsStep())movement.move(sdt);movement.updateJump(sdt);/* landings are judged every step, so a slow frame cannot skip one */movement.updateAir(sdt,Math.hypot(walkVelocity.x,walkVelocity.z),motion.inspect().airborne);}if(i<steps-1&&!matchWaits)battle?.update(time/1000,sdt);}
 {const dc=!expedition?.active()&&garden.city?.driving?.()&&garden.city.driveCamera();if(dc){targetPosition.copy(dc.pos);targetAim.copy(dc.aim);}}/* at the wheel: the city's chase camera */
 const shiftDown=keys.has('shift');if(shiftDown!==lastShiftShown){lastShiftShown=shiftDown;socialShift??=$('social-move').querySelector('[data-key="shift"]');socialShift?.setAttribute('aria-pressed',String(shiftDown));}residents.update();if(followResident)frameResident();cine?.remove(camera);removeThird();sway.remove(camera);if(!matchWaits)battle?.update(time/1000,steps>1?sdt:dt||.016);combat?.update(time/1000,(dt||.016)*(time<hitStopUntil?.15:1));const follow=reduced||combat?.armed()||state.view==='free',factor=follow?1:1-Math.exp(-7*(dt||.016));if(camera.position.distanceToSquared(targetPosition)>4e4){camera.position.copy(targetPosition);aim.copy(targetAim);}if(follow){const y=camera.position.y;camera.position.copy(targetPosition);aim.copy(targetAim);if(Math.abs(targetPosition.y-y)<.6&&!motion.inspect().airborne)camera.position.y=y+(targetPosition.y-y)*(1-Math.exp(-28*(dt||.016)));}else{camera.position.lerp(targetPosition,factor);aim.lerp(targetAim,factor);}const leap=pockets?.cross(camera.position);if(leap){camera.position.add(leap);aim.add(leap);targetPosition.add(leap);targetAim.add(leap);}const feel=updateFeel(dt||.016);updateDust(dt||.016);updateMoveFeel(dt||.016,feel);if(sway.apply(camera,aim,dt||.016,{velocity:walkVelocity,airborne:motion.inspect().airborne,walkSpeed:motion.speed(false),crouch:feel.drop,lean:feel.lean,slide:feel.slide,sprint:feel.sprint,weight:feel.weight,ads:feel.ads,effects:expeditionPrefs(),perspective:thirdK,bodyBob:playerBody?.bob?.()??null,bodyRide:playerBody?.ride?.()??null,stride:!combat?.armed()&&!fistsEngaged()&&!feel.ads?playerBody?.stridePose?.():null,move:movement.traversal(),flip:flip.angle,chest:bodycam.chest&&bodycam.active()?1:0,chestDrop:.25*(1-.5*T.MathUtils.clamp(feel.drop/.75,0,1))/* a folded body brings the chest nearer the eyes */,turnLag:combat?.freeAimOn?.()?1:.35})&&!movement.slide)strideLanded(feel.speed*(movement.crouchAmount>.5?.5:1));window.beyondAudio?.update(dt||.016,{active:!pockets?.inside(camera.position)&&worlds?.world()==='beyond'&&!expedition?.active(),camera,velocity:walkVelocity,grounded:!motion.inspect().airborne});playerBody?.update(dt||.016,{aiming:(combat?.ads?.()||0)>.15||fistsEngaged()||performance.now()-lastTrigger<1200,aim,position:targetPosition,sprint:feel.sprint,effects:expeditionPrefs(),velocity:walkVelocity,airborne:motion.inspect().airborne,crouch:Math.min(feel.drop,.55),fovKick:feel.fov,afterPose:battle?.active?.()?d=>battle.afterPlayerPose?.(d):null,hideArms:!!combat?.armed?.()||fistsEngaged()||!!combat?.worldHands?.(),hands:parkour?.hands?.()||null,pose:{verticalSpeed:motion.inspect().velocity,comfort:reduced,windup:windupPose(dt||.016),balance:balancePose(dt||.016),skim:!movement.traversal()?(k=>k&&{...k,armed:!!heldWeapon})(pk()?.skim?.())||null:null,traversal:movement.traversal(),dive:movement.dive?Math.min(1,movement.dive.t*4):movement.proneT>0?Math.min(1,movement.proneT/.4):0,slide:movement.slide?.kind==='slide'&&!movement.slide.belly?1-movement.slide.t/movement.slide.dur:0}});applyThird(dt||.016);applyFovSetting();updateCine();hoops?.update(time/1000,dt||.016);/* on the court the game's own camera is the view */garden.worldProps?.setEnabled(!expedition?.active());garden.setAltar?.(!expedition?.active());if(!pockets?.inside(camera.position))garden.update(time/1000,camera,!modalOpen());nuAppleUpdate(time/1000,dt);expedition?.update(time/1000,dt||.016);updateRoadCaption();amphitheater.update(time/1000,music.playing);music.update(camera);librarianNPC.update(time/1000,camera);const movingVisitors=multiplayer?.update(time/1000,dt||.016);lighting.update();worlds?.syncLights();const covered=!!(worlds?.covered?.()||worlds?.crossing?.());const fighting=arena?.update(time/1000,dt||.016);if(!covered)pockets?.render();const brawling=fists?.update(time/1000,dt||.016);const exploring=secrets?.update(time/1000,dt||.016);const extrasBusy=extras?.update(time/1000,dt||.016);ambience?.update(targetPosition,{night:garden.nightRoad?.amount||0,theater:window.showroomAmphitheaterPosition,facing:camera.getWorldDirection(ambienceFacing),flock:atmosphere?.flock?.(ambienceFlock)||null,lamps:garden.nightBuilt()?garden.district.lamps:null});if(fists&&time-lastSkinCheck>2000){lastSkinCheck=time;const character=multiplayer?.inspect().character;if(character?.skinTone)fists.setSkin(character);}photoreal?.update();updateGrade();updateRealism();atmosphere?.update(time/1000);pushFeet.copy(targetPosition);pushFeet.y-=1.75;window.edenPush?.update(pushFeet,time/1000);combat?.syncAim?.();const shotOn=!!cine?.active();post.setOverlay(!shotOn&&bodycam.active()&&combat?.armed()?combat.renderOverlay:null);if(!covered){withHitEffects(()=>post.render());if(!shotOn)combat?.render();}perfHud??=window.createPerfHud?.({renderer,quality})||null;perfHud?.frame(time);wallFilm?.update(camera);updateNPCPrompt();updateShelfActions();updateMusicPrompt();updateDoorPrompt();if(brawling||exploring||extrasBusy||hoops?.busy()||garden.animating||combat?.busy()||motion.inspect().airborne||expedition?.active()||movingVisitors||(!reduced&&(!modalOpen()||librarianDialog.open))||fighting||cine?.busy()||keys.size||walkVelocity.lengthSq()>0||camera.position.distanceTo(targetPosition)>.001||aim.distanceTo(targetAim)>.001||post.settling())requestDraw();else previous=0;}
let roadCaption='';
// Beyond Eden is seen through a body camera: a wide lens, light hanging in damp air, hard blacks (eden-post.js).
// The camera itself: exposure that hunts (fast to close against light, slow to open in the dark, a steady gain toward a
// key level inside limits so shadow never goes to mud and the chest light on a near wall does not stay white), blur from
// turning, sensor noise that rises in the dark, compression blocks, and the clip of a muzzle flash. Low has no post pass
// at all, so there it is only the chest-mounted view and free aim (camera-sway.js, combat.js).
let shadowsGivenUp=false;
// Firing ends a sprint until Shift is pressed again (combat.js cancelSprint).
let lastTrigger=-1e9;addEventListener('pointerdown',e=>{if(e.button===0&&combat?.armed?.())lastTrigger=performance.now();},true);let sprintNow=false,sprintCut=false;addEventListener('keyup',e=>{if(e.key==='Shift')sprintCut=false;});addEventListener('keydown',e=>{if(e.key==='Shift'&&!e.repeat)sprintCut=false;});
const {night:BODYCAM,nightLight:BODYCAM_NIGHT,day:BODYCAM_OFF}=window.edenGraphics;
// Live shadows from the lamps nearest you (night-district.js): desktop High only. Decided by the graphics setting alone,
// never per frame or per world, since the number of shadowed lights is part of every material's program.
const LAMP_SHADOWS=2;
// Body-camera switches. The chest-mounted view and free aim apply in Beyond Eden on foot in first person (not in the
// expedition, a pocket world or the online arena). Free aim is the setting `bodycamAim` (window.edenSettings, on unless
// set to false): off, the weapon stays centred and the crosshair returns. `chest` is a debug switch for the view alone.
const bodycam=window.bodycam={chest:true,
 active:()=>worlds?.world()==='beyond'&&!expedition?.active()&&!arena?.active()&&state.view==='free'&&!followResident&&!pockets?.inside(camera.position),
 aim:()=>window.edenSettings?.get?.('bodycamAim')!==false,
 setAim(on){window.edenSettings?.set?.('bodycamAim',!!on);requestDraw();},
 look(dx,dy){combat?._debug.look(dx,dy);},flash(strength=1){post.flash(strength);requestDraw();},
 inspect:()=>({active:bodycam.active(),aimSetting:bodycam.aim(),chest:bodycam.chest,reduced,graphics,view:sway.inspect(),freeAim:combat?.freeAim?.()||null,exposure:post.exposureState?.()||null,post:(({exposure,exposureUp,exposureDown,exposureAuto,exposureKey,exposureMin,exposureMax,turnBlur,sensor,block,flashClip,turnSpeed,flash})=>({exposure,exposureUp,exposureDown,exposureAuto,exposureKey,exposureMin,exposureMax,turnBlur,sensor,block,flashClip,turnSpeed,flash}))(post.inspect())})};
// The light on your chest (L). It lags the view a little, as a lamp on a body does. Always in the scene, so switching it never changes the light count.
const bodyLight=(()=>{const l=new T.SpotLight(0xe9f2ff,0,34,.5,.75,.5),aimAt=new T.Vector3(),dir=new T.Vector3(),held=new T.Vector3(0,0,-1);l.name='Body light';l.userData.bodyLight=true;scene.add(l,l.target);let on=true;try{on=localStorage.getItem('eden-body-light')!=='off';}catch{}
 document.addEventListener('keydown',e=>{if(e.code!=='KeyL'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')||e.target?.isContentEditable||worlds?.world()!=='beyond')return;on=!on;try{localStorage.setItem('eden-body-light',on?'on':'off');}catch{}requestDraw();});
 return {update(active){if(!active||!on){l.intensity=0;return;}l.intensity=mobileDevice?4.2:5.2;camera.getWorldDirection(dir);held.lerp(dir,.22).normalize();l.position.copy(camera.position).lerp(targetPosition,thirdK).addScaledVector(held,.75);l.position.y-=.22; /* ahead of your own hands, which would glare */ aimAt.copy(l.position).addScaledVector(held,8);l.target.position.copy(aimAt);l.target.updateMatrixWorld();},get on(){return on;}};})();
// What lights the weapon in your hands in Beyond Eden: the bake at the hands (sky and bounce), the lamps and altar lights near
// them behind the bake's own shadow, the moon, and a little of the chest light coming back off whatever is ahead.
const viewLight=(()=>{const at=new T.Vector3(),probe={color:new T.Color(),direction:new T.Vector3(),lamps:1,moon:1},to=new T.Vector3(),key=new T.Vector3(),sum=new T.Vector3(),lampAt=new T.Vector3(),LAMP=new T.Color(0xffc68c),c=new T.Color();
 return out=>{if(!bodycam.active())return false;camera.getWorldDirection(key);at.copy(camera.position).addScaledVector(key,.35);at.y-=.2;
  if(!window.edenBaked?.sampleBeyond?.(at,probe))return false;
  sum.set(0,0,0);out.key.setRGB(0,0,0);out.sky.copy(probe.color);out.ground.copy(probe.color).multiplyScalar(.45);let total=0;
  const add=(p,color,intensity,reach,decay)=>{to.copy(p).sub(at);const d=Math.max(1.4,to.length());if(d>reach)return;const w=1-(d/reach)**4,e=intensity*d**-decay*w*w*probe.lamps;if(e<.002)return;sum.addScaledVector(to,e/d);out.key.r+=color.r*e;out.key.g+=color.g*e;out.key.b+=color.b*e;total+=e;};
  if(garden.nightBuilt())for(const p of garden.district.lamps)if(Math.abs(p.x-at.x)<13&&Math.abs(p.z-at.z)<13)add(p,LAMP,14.3,13,1.7);
  if(garden.altar?.group.visible)for(const l of garden.altar.lights)add(l.getWorldPosition(lampAt),l.color,l.intensity,l.distance,l.decay);
  // Lamps on opposite sides cancel: what does not add up to a direction is soft light from all round.
  const whole=sum.length(),part=total>0?whole/total:0;if(total>0){c.copy(out.key).multiplyScalar(1-part);out.sky.add(c);out.ground.add(c.multiplyScalar(.5));out.key.multiplyScalar(part);out.keyDir.copy(sum).normalize();}
  to.copy(light.position).sub(light.target.position).normalize();out.rimDir.copy(to);out.rim.copy(light.color).multiplyScalar(light.intensity*probe.moon*.5);
  if(total<=0)out.keyDir.copy(to);
  if(bodyLight.on){out.sky.r+=.30;out.sky.g+=.31;out.sky.b+=.33;out.ground.r+=.22;out.ground.g+=.22;out.ground.b+=.22;}
  out.env=T.MathUtils.clamp((out.sky.r+out.sky.g+out.sky.b)*.09+total*.02,.05,.6);return true;};})();
// Clothes are for sale: inside a pocket world (museum, vault, black box) colour has to match the product photos, so those
// rooms use Neutral tone mapping without the film LUT. The garden keeps AgX and the grade.
let interiorGrade=false;
// Cloud shadows only outdoors (not inside pocket worlds); depth of field only while inspecting something (not walking).
let whitePlace=false;
function updateRealism(){const pocket=pockets?.inside(camera.position)||null,inside=!!pocket;
 const white=inside||!!window.edenWhiteRoom;if(white!==whitePlace)document.body.classList.toggle('white-place',whitePlace=white); // dark ink for the captions on white walls
 // Room acoustics follow where you are: the white world, the museum's halls, stone interiors, the night courtyard, open air.
 window.edenAcoustics?.setSpace(pocket?(pocket.name==='Black box'?'blackbox':pocket.name==='Museum'?'museum':'stone'):garden.nightBuilt()&&garden.pyramid?.gathering?.inspect?.().inside?'stone':camera.position.z<-21?'courtyard':'garden');
 const beyond=!inside&&worlds?.world()==='beyond';bodyLight.update(beyond&&!expedition?.active());
 // Only in Beyond Eden (switched as the world changes, behind its loading screen), and never after slow frames gave them up.
 const lampShadows=beyond&&!shadowsGivenUp&&!mobileDevice&&(graphics==='high'||graphics==='photo')?LAMP_SHADOWS:0;window.edenLampShadows=lampShadows;if(garden.nightBuilt())garden.district.setLampShadows?.(lampShadows);
 const key=graphics+(inside?'i':'o')+(beyond?'b':'')+state.view;if(key===realismShown)return;realismShown=key;window.edenBaked?.tune?.(beyond?BODYCAM_NIGHT:{});const B=BODYCAM[graphics]||BODYCAM.low;atmosphere?.set({cones:postStep>0?0:beyond?GRAPHICS[graphics].air*.35:GRAPHICS[graphics].air}); // the post pass draws Beyond's lamp light in the air
 post.set(beyond?B:{...BODYCAM_OFF,haze:GRAPHICS[graphics].haze,bloom:GRAPHICS[graphics].bloom,grain:photoreal?.active?.022:.028});
 // Slow frames may have switched eye adaptation and blur off (postSteps); the body camera does not switch them back on. Reduced motion: no blur.
 post.set(postStep>0?{exposure:0,turnBlur:0,haze:0}:beyond?(reduced?{turnBlur:0}:{}):{exposure:GRAPHICS[graphics].exposure});post.set({clouds:inside?0:realism.clouds,dof:state.view!=='free'&&state.view!=='spawn'?realism.dof:0});}
// gradeFor(inside) is also what a doorway draws the other side with (pocket-worlds.js), so a room seen through its door
// already has the colour it will have once you step in, and its shaders are compiled once, with the grade they keep.
function gradeFor(inside){return inside?[T.NeutralToneMapping,.9]:[T.AgXToneMapping,window.edenGraphics.exposure[worlds?.world()==='beyond'?'night':photoreal?.level==='full'?'photo':photoreal?.active?'lite':'garden']];}
let lutShown=1,gradeAt=0;
function updateGrade(){const inside=!!pockets?.inside(camera.position),[tone,exposure]=gradeFor(inside);interiorGrade=inside;renderer.toneMapping=tone;renderer.toneMappingExposure=exposure;
 // The film LUT covers the whole screen, the doorway too: ease it over a third of a second so the threshold never snaps.
 const now=performance.now(),dt=Math.min(.1,gradeAt?(now-gradeAt)/1000:1);gradeAt=now;const want=inside?0:1;
 if(lutShown!==want){lutShown=Math.abs(want-lutShown)<.01?want:lutShown+(want-lutShown)*(1-Math.exp(-9*dt));post.set({lut:lutShown});}}
// Fist-fight hits shake, roll and drop the view only for this frame; the walking camera underneath is untouched.
const savedCameraPosition=new T.Vector3(),savedCameraQuaternion=new T.Quaternion();
function withHitEffects(render){
 const fx=fists?.cameraEffect();
 if(!fx||(!fx.drop&&!fx.roll&&!fx.pitch&&!fx.yaw&&!fx.offset.lengthSq())){render();return;}
 savedCameraPosition.copy(camera.position);savedCameraQuaternion.copy(camera.quaternion);
 camera.position.add(fx.offset);camera.position.y-=fx.drop;camera.rotateY(fx.yaw||0);camera.rotateZ(fx.roll);camera.rotateX(fx.pitch);camera.updateMatrixWorld(true);
 render();camera.position.copy(savedCameraPosition);camera.quaternion.copy(savedCameraQuaternion);camera.updateMatrixWorld(true);
}
// The hidden door in the sky box behind the "where is god ?" sign (eden-skybox.js).
const doorPrompt=document.createElement('button');doorPrompt.id='sky-door-prompt';doorPrompt.hidden=true;stage.after(doorPrompt);
doorPrompt.onclick=()=>{toggleDoor();renderer.domElement.focus({preventScroll:true});requestDraw();};
// Opening goes through the Gilded Sentinel; closing is always allowed.
function toggleDoor(){if(garden.skybox.isOpen()||!secrets||secrets.tryDoor())garden.skybox.toggle();requestDraw();}
function updateDoorPrompt(){
 const sky=garden.skybox,near=sky.distance(targetPosition);if(near>3.8){if(!doorPrompt.hidden)doorPrompt.hidden=true;return;}const point=sky.marker.clone().project(camera);
 doorPrompt.hidden=modalOpen()||!['free','spawn'].includes(state.view)||near>3.8||point.z< -1||point.z>1||Math.abs(point.x)>.9||Math.abs(point.y)>.85;
 if(!doorPrompt.hidden){const label=(sky.isOpen()?'CLOSE THE DOOR':'OPEN THE DOOR')+(finePointer?'  (E)':'');if(doorPrompt.textContent!==label)doorPrompt.textContent=label;doorPrompt.style.left=T.MathUtils.clamp((point.x+1)*viewport.width/2,110,viewport.width-110)+'px';doorPrompt.style.top=Math.max(125,(1-point.y)*viewport.height/2-10)+'px';}
}
function updateRoadCaption(){if(state.view!=='free'){roadCaption='';return;}const pocket=pockets?.inside(camera.position),place=pocket?pocket.name:garden.nightBuilt()&&garden.pyramid.gathering.inspect().inside?'gathering':camera.position.z<garden.road.door-.5?'road':'garden';if(place===roadCaption)return;roadCaption=place;document.querySelector('.world-caption h1').textContent=pocket?pocket.caption[0]:place==='gathering'?'THE GATHERING':place==='road'?'THE LONG BRICK ROAD':'GARDEN OF EDEN';document.querySelector('.world-caption .edition').textContent=pocket?pocket.caption[1]:place==='gathering'?'BREAKTHYRULE / WITHIN THE PYRAMID':place==='road'?'BREAKTHYRULE / BEYOND THE SIGN':'BREAKTHYRULE / IN THE BEGINNING';}
function updateMusicPrompt(){const point=amphitheater.marker.clone().project(camera),button=$('music-prompt');button.hidden=modalOpen()||pockets?.enclosed(camera.position)||!['amphitheater','free'].includes(state.view)||point.z< -1||point.z>1||Math.abs(point.x)>.9||Math.abs(point.y)>.8||camera.position.distanceTo(amphitheater.marker)>26;if(!button.hidden){button.style.left=T.MathUtils.clamp((point.x+1)*viewport.width/2,90,viewport.width-90)+'px';button.style.top=T.MathUtils.clamp((1-point.y)*viewport.height/2,245,viewport.height-170)+'px';}}
function updateShelfActions(){
 const controls=$('shelf-actions');if(!gardenLibrary){controls.hidden=true;return;}
 const point=gardenLibrary.marker.clone().project(camera);
 controls.hidden=modalOpen()||!['library','spawn','free'].includes(state.view)||point.z< -1||point.z>1||Math.abs(point.x)>.96||Math.abs(point.y)>.9||camera.position.distanceTo(gardenLibrary.marker)>24;
 if(!controls.hidden){const margin=shelfWidth/2+12;controls.style.left=T.MathUtils.clamp((point.x+1)*viewport.width/2,margin,viewport.width-margin)+'px';controls.style.top=T.MathUtils.clamp((1-point.y)*viewport.height/2,145,viewport.height-170)+'px';}
}
function updateNPCPrompt(){loadNearbyAssets();if(camera.position.distanceTo(librarianNPC.marker)>22){const b=$('npc-prompt');if(!b.hidden)b.hidden=true;return;}const point=librarianNPC.marker.clone().project(camera),button=$('npc-prompt');button.hidden=modalOpen()||pockets?.enclosed(camera.position)||state.view==='film'||point.z< -1||point.z>1||Math.abs(point.x)>.85||Math.abs(point.y)>.78||camera.position.distanceTo(librarianNPC.marker)>22;if(!button.hidden){button.style.left=T.MathUtils.clamp((point.x+1)*viewport.width/2,105,viewport.width-105)+'px';button.style.top=Math.max(125,(1-point.y)*viewport.height/2-20)+'px';}}
// Lazy loads near the librarian and the rack: checked four times a second, not every frame.
let nearbyCheckedAt=-1e9;
function loadNearbyAssets(){
 {const t=performance.now();if(t-nearbyCheckedAt<250)return;nearbyCheckedAt=t;}
 if(worlds?.loading())return;
 if(camera.position.distanceTo(librarianNPC.marker)<16)librarianNPC.load();
 // The rack hangs in the museum's Hall A: its garments load in the last 12 m to the door, not after you step in (not
 // from the 40 m walk-up preview: Eden's spawn, 15 m away, is within that, and a rack of garments to parse would land in the first steps).
 if(collectionRack&&(camera.position.distanceTo(collectionRack.rack.getWorldPosition(new T.Vector3()))<12||nearMuseumDoor())&&!rackLoading&&rackModels.size<collection.length&&!rackFailures.size)loadRackModels();
}
function markView(){const libraryView=state.view==='library'||state.view==='librarian',musicView=state.view==='amphitheater';stage.classList.toggle('watching-film',state.view==='film');wallFilm?.setInteractive(state.view==='film');$('browse-library').hidden=!libraryView;$('talk-librarian').hidden=!libraryView;$('inspect-jacket').hidden=libraryView||musicView;$('open-music').hidden=!musicView;for(const [id,view]of[['spawn','spawn'],['library-view','library'],['approach','approach'],['wall-view','wall'],['film-view','film'],['amphitheater-view','amphitheater']]){const selected=state.view===view||(view==='wall'&&state.view==='lookbook')||(view==='library'&&state.view==='librarian');$(id).classList.toggle('selected',selected);$(id).setAttribute('aria-pressed',String(selected));}}
let edenNavigation=0,returningToEden=false;
function go(view,instant=false){
 // Returning to a garden destination must restore Eden before moving the camera.
 // Otherwise a Museum pocket can stay hidden after a visit to Beyond Eden.
 const navigation=++edenNavigation;
 if(worlds&&(worlds.loading()||worlds.world()!=='eden')){
  returningToEden=true;
  return (async()=>{
   try{
   while(worlds.loading()){
    await new Promise(resolve=>requestAnimationFrame(resolve));
    if(navigation!==edenNavigation)return;
   }
   if(navigation!==edenNavigation)return;
   if(worlds.world()!=='eden')await worlds.enter('eden',{title:'GARDEN OF EDEN',sub:view==='wall'?'THE LOST EDEN ARCHIVE':'BACK TO THE GARDEN',kicker:'RETURNING FROM NU APPLE',min:400});
   if(navigation===edenNavigation)return go(view,instant);
   }finally{if(navigation===edenNavigation)returningToEden=false;}
  })();
 }
 returningToEden=false;
 if(view==='film'||view==='lookbook')view='wall';
 if(expedition?.active())expedition.leave();
 if(battle?.active())battle.suspend();
 combat?.leaveRange?.();
 combat?.holster();
 followResident=null;stage.classList.remove('resident-view');
 playerBail?.cancel();if(view==='free')view='spawn';state.view=view;keys.clear();walkVelocity.set(0,0,0);markView();if(!state.ready)return;motion.reset();
 if(view==='approach')loadRackModels();
 if(view==='library'||view==='librarian')librarianNPC.load();
 $('poster-links').hidden=view!=='wall'&&view!=='lookbook';if($('gallery-wall-switch'))$('gallery-wall-switch').textContent=view==='lookbook'?'ART WALL':'PHOTO WALL';$('film-link').hidden=view!=='film';$('retry-film').hidden=view!=='film'||filmStatus!=='unavailable';document.querySelector('.world-caption h1').textContent=view==='spawn'?'GARDEN OF EDEN':view==='film'?'THE SCREEN':view==='lookbook'?'THE PHOTO WALL':view==='wall'?'THE LOST EDEN ARCHIVE':'THE VAULT';document.querySelector('.world-caption .edition').textContent=view==='spawn'?'BREAKTHYRULE / IN THE BEGINNING':view==='film'?'MOVING SIGNAL / BREAKTHYRULE':view==='lookbook'?'BREAKTHYRULE / '+collection.length+' PHOTOGRAPHS':view==='wall'?'MUSEUM / EXHIBITION, SCULPTURE & THE DAILY APPLE':'BREAKTHYRULE / '+collection.length+' 3D GARMENTS';
 if(view==='library'){document.querySelector('.world-caption h1').textContent='THE OPEN LIBRARY';document.querySelector('.world-caption .edition').textContent='THE OPEN LIBRARY / '+window.showroomBooks.length+' TEXTS';}
 if(view==='librarian'){document.querySelector('.world-caption h1').textContent='THE LIBRARIAN';document.querySelector('.world-caption .edition').textContent='THE GARDEN KEEPER';}
 if(view==='amphitheater'){document.querySelector('.world-caption h1').textContent='THE AMPHITHEATER';document.querySelector('.world-caption .edition').textContent='EDEN / SOUND GARDEN';}
 const preset=window.showroomCameraView(stage.clientWidth/stage.clientHeight,view);
 camera.fov=preset.fov;camera.updateProjectionMatrix();
 targetPosition.set(...preset.position);targetAim.set(...preset.aim);
 $('world-hint').textContent=view==='film'?filmHint:'';
 if(instant||reduced){camera.position.copy(targetPosition);aim.copy(targetAim);}requestDraw();
}
function freeView(){followResident=null;stage.classList.remove('resident-view');if(state.view!=='free'){state.view='free';markView();$('film-link').hidden=true;$('retry-film').hidden=true;$('poster-links').hidden=true;document.querySelector('.world-caption h1').textContent='GARDEN OF EDEN';document.querySelector('.world-caption .edition').textContent='BREAKTHYRULE / IN THE BEGINNING';$('world-hint').textContent='';}}
function frameResident(){
 const entry=residents.get(followResident);if(!entry?.root)return;
 const mobile=stage.clientWidth<700,position=entry.root.position;
 // This path borders the pavilion and a tree; keep its follow camera in the clear southeast area.
 const jester=entry.def.id==='violet-trickster',angle=jester ? .40 : entry.root.rotation.y+.22,distance=mobile?(jester?7.1:6.2):4.25;
 targetPosition.set(position.x+Math.sin(angle)*distance,1.55,position.z+Math.cos(angle)*distance);
 targetAim.set(position.x,mobile?.72:1.10,position.z);
}
function focusResident(id){
 const entry=residents.get(id);if(!state.ready||!entry?.root)return;
 residentDialog.close();freeView();keys.clear();motion.reset();followResident=id;state.view='resident';markView();stage.classList.add('resident-view');
 camera.fov=44;camera.updateProjectionMatrix();frameResident();camera.position.copy(targetPosition);aim.copy(targetAim);
 document.querySelector('.world-caption h1').textContent=entry.def.name.toUpperCase();document.querySelector('.world-caption .edition').textContent=entry.def.region.toUpperCase();requestDraw();
}
function obstacle(next){
 const pond=((next.x-5.7)/4.1)**2+((next.z-3.5)/5.9)**2<1;const trunk=Math.hypot(next.x-.5,next.z+7)<.75;
 return !!(pond||trunk||pockets?.blocks(next)||amphitheater.blocks(next)||gardenLibrary?.blocks(next)||gardenProps?.blocks(next)||garden.gardenModels?.blocks(next)||vaultLedge?.blocks(next)||combat?.blocks(next)||extras?.blocks(next)||hoops?.blocks(next));
}
// The jester's punches and tackles shove the visitor through the same collision rules as walking.
function shove({direction,distance}){
 if(!state.ready||expedition?.active())return;prepareWalking();walkVelocity.set(0,0,0);
 for(let i=0;i<6;i++){const next=garden.constrain(targetPosition.clone().addScaledVector(direction,distance/6),targetPosition);if(obstacle(next))break;next.y=targetPosition.y;const actual=next.clone().sub(targetPosition);targetPosition.copy(next);targetAim.add(actual);}
 requestDraw();
}
// F jab/cross, G haymaker and Q block go to the fists only while squaring up with the Violet Trickster, and never with
// a weapon drawn or inside the arena, a battle, a pocket world or an expedition. Otherwise F is the body punch (player-body.js).
function fistsReady(){return !!fists&&state.ready&&!modalOpen()&&!combat?.armed()&&!arena?.active()&&!battle?.active()&&!expedition?.active()&&!pockets?.inside(camera.position);}
function fistsEngaged(){return fistsReady()&&fists.engaged();}
// Ground under the player: the amphitheatre's tiers and the valley around the black box.
function groundHeight(p){return amphitheater.groundHeight(p)+window.edenValley.height(p.x,p.z);}
// Nu Apple life (nu-apple-life.js): crowds, cars, shop fronts, the NU APPLE signs and street sound in the night district,
// a browser-only ambient layer made the first time the district stands. ?life=0 leaves it out.
let nuApple=null,nuAppleBuild=null;const nuAppleGround=new T.Vector3();
function nuAppleUpdate(t,dt){
 // the city's named residents, lived on the game server (nu-apple-residents.js); none on a page without one
 if(!window.nuAppleResidents&&window.createNuAppleResidents&&garden.nightBuilt?.())window.nuAppleResidents=window.createNuAppleResidents({T,camera,mobile:mobileDevice,stage,active:()=>worlds?.world()==='beyond'&&!pockets?.inside(camera.position)&&!expedition?.active?.(),name:()=>{const m=multiplayer?.inspect?.();return m?.name||m?.character?.name||'';}})||false;
 if(window.nuAppleResidents)try{window.nuAppleResidents.update(dt||.016,garden.city?.driving?.()?null:camera.position);}catch(e){console.warn('Nu Apple residents',e);}
 if(!nuApple){if(!garden.nightBuilt?.()||!window.createNuAppleLife||!window.nightLayout||/[?&]life=0\b/.test(location.search))return;
  nuApple=window.createNuAppleLife({T,scene,camera,district:garden.district,layout:window.nightLayout,mobile:mobileDevice,renderer,
   ground:(x,z)=>groundHeight(nuAppleGround.set(x,0,z)),covers:(x,z)=>!!(garden.worldProps?.covers?.(x,z,.3)||garden.castle?.covers?.(x,z,1)),
   bots:()=>battle?.active?.()?battle._debug?.bots:null,active:()=>worlds?.world()==='beyond'&&!pockets?.inside(camera.position),armed:()=>combat?.armed?.()?(combat.ads?.()>.5?2:1):0,
   moonLight:()=>light,carsOn:()=>!garden.city,/* city-life.js draws the traffic, and the near people as full bodies (nuAppleLife.handover) */
   onBystander:({fine,heat})=>{const f=window.EdenWallet?.format?.(fine)||'$'+fine;battle?.announce?.(heat>=3?'NU APPLE REMEMBERS · −'+f:'A BYSTANDER · −'+f);}});window.nuAppleLife=nuApple;}
 // what its residents build (nu-apple-works.js, nu-apple-build.js); without a city on the server, the same timetable for everybody
 if(!nuAppleBuild&&window.createNuAppleBuild&&!/[?&]works=0\b/.test(location.search)){const city=()=>window.nuAppleResidents||null,chip=window.nuAppleChip=window.createNuAppleChip?.({T,build:()=>nuAppleBuild,city,life:()=>garden.city,name:()=>{const m=multiplayer?.inspect?.();return m?.name||m?.character?.name||(()=>{try{return localStorage.getItem('btr-name')||'';}catch{return '';}})();}})||null;nuAppleBuild=window.nuAppleBuild=window.createNuAppleBuild({T,district:garden.district,mobile:mobileDevice,ground:(x,z)=>groundHeight(nuAppleGround.set(x,0,z)),clock:()=>chip?.alone()?chip.city.clock():city()?.cityDay()??null,works:()=>chip?.alone()?chip.city.works():city()?.city()?.works||null,waiting:()=>!!city()&&city().available()&&!city().city()});}
 try{window.nuAppleChip?.update(t,dt||.016,camera.position);}catch(e){console.warn('Nu Apple chipping in stopped.',e);window.nuAppleChip=null;}
 try{nuAppleBuild?.update(t,camera);}catch(e){console.warn('Nu Apple works stopped.',e);nuAppleBuild.group.visible=false;nuAppleBuild.update=()=>{};}
 // A fault in the city layer must never stop the game's frame: it switches itself off instead.
 try{nuApple.update(t,dt);}catch(e){console.warn('Nu Apple life stopped.',e);nuApple.group.visible=false;nuApple.update=()=>{};nuApple.shotHook=()=>null;}
}
// Where feet go (character-motion.js natural feet): the floor under any character, rooftops and crates included.
const groundProbe=new T.Vector3();
if(window.GardenCharacterMotion)GardenCharacterMotion.ground=(x,z,maxTop=Infinity)=>{if(arena?.active?.()||pockets?.inside(groundProbe.set(x,1,z)))return NaN;const P=(inPractice(targetPosition)&&inPractice({x,z})||!inPractice(targetPosition)&&garden.nightBuilt?.()&&z<garden.road.door-.2)?makeParkour():null;return P?P.floorAt(x,z,maxTop):groundHeight(groundProbe.set(x,0,z));};
function shiftHeight(delta){targetPosition.y+=delta;targetAim.y+=delta;}
function prepareWalking(){
 if(state.view==='amphitheater'){const origin=amphitheater.root.position;targetPosition.set(origin.x,1.75,origin.z+9.4);targetAim.set(origin.x,1.55,origin.z);camera.position.copy(targetPosition);aim.copy(targetAim);}
 // Match the movement solver's body-footprint support. A center-point query
 // drops the player before their feet leave an edge, bypassing the fall/grace jump.
 const P=pk(),h=motion.inspect().height,floor=P?P.supportAt(targetPosition.x,targetPosition.z,targetPosition.y-1.75-h+.45):groundHeight(targetPosition);
 freeView();shiftHeight(1.75+floor+h-targetPosition.y);
}
// Feel: crouch / slide eye drop, sprint widening, landing thuds and footsteps by surface (footsteps.js).
// Parkour (parkour.js): roofs, crate staircases and walls with height beyond the door; wall-runs, climbs, hangs.
// West garden practice lane. Geometry and collision use the same measurements.
const practice={walls:[],group:new T.Group(),enabled:false};
practice.group.name='West garden • freerun';scene.add(practice.group);
function openPractice(){
 if(!state.ready||battle?.active()||hoops?.playing()||arena?.active()||expedition?.active()||worlds?.loading())return;
 if(!practice.enabled){
  const stone=garden.stone.clone(),rim=garden.stone.clone(),gold=new T.MeshStandardMaterial({color:0xd69a45,roughness:.52});
  stone.color.set(0x827c71);rim.color.set(0xdcd3bb);
  function piece(x,y,z,w,h,d,m){
   const geo=new T.BoxGeometry(w,h,d),p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;
   for(let i=0;i<p.count;i++)u.setXY(i,Math.abs(n.getX(i))>.5?p.getZ(i):p.getX(i),Math.abs(n.getY(i))>.5?p.getZ(i):p.getY(i));
   const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;practice.group.add(obj);
  }
  for(const [x,z,w,d,h] of [[-18.6,9.6,.7,9,4.8],[-15.6,10.3,2.65,.42,.76],[-15.6,5.7,2.65,2,1.95]]){
   const y=groundHeight(new T.Vector3(x,0,z));
   practice.walls.push([x,z,w,d,y+h,y-.25]);
   piece(x,y+h/2-.09,z,w-.04,h-.02,d-.04,stone);
   piece(x,y+h-.06,z,w,.12,d,rim);
   piece(x,y+h-.15,z,w,.06,d,gold);
   if(h>3)for(let j=0;j<6;j++)piece(x+w/2,y+1.05+j*.07,z+3.6-j*1.35,.014,.045,.72,gold);
  }
  practice.enabled=true;
 }
 keys.clear();movement.cancelTraversal();parkour?.reset();walkVelocity.set(0,0,0);
 window.breakThyRuleShowroom.place(-15.6,13.1,-15.6,4);pk();setThird(true);requestDraw();
}
const inPractice=(p)=>practice.enabled&&p.x>-19.9&&p.x<-13.4&&p.z>2&&p.z<16;
const parkourOn=()=>(inPractice(targetPosition)||garden.nightBuilt()&&targetPosition.z<garden.road.door-.2)&&!arena?.active()&&!pockets?.inside(targetPosition);
let parkour=null,playerBail=null,bailLoading=false;
let worlds=null,lastPocket=null,pendingMuseumEntry=false,officeSeen=false;
// Pocket worlds (the museum, the black box) are compiled with their own grade while you walk up to their doors (in
// idle time, before the doorway starts drawing them at 30 m) and again whenever content joins them (pictures,
// sculptures, graffiti), so neither the view through the door nor the step across it compiles a shader in a frame.
const pocketWarm=new Map(),warmedMaterials=new WeakSet();let pocketWarmAt=0;
function warmPockets(){const now=performance.now();if(now-pocketWarmAt<500||!pockets?.list||!renderer.compileAsync)return;pocketWarmAt=now;
 for(const p of pockets.list()){if(camera.position.distanceTo(p.real.position)>48&&!p.inside(camera.position))continue;
  let n=0;p.far.traverse(o=>{if(o.material)n++;});if(pocketWarm.get(p)===n)continue;pocketWarm.set(p,n);
  // Only what has not been compiled yet, one mesh per material: compiling the whole museum again costs ~28 ms even
  // when every shader is already there. compile() walks its root with traverse() for meshes and traverseVisible() for
  // lights, so a stand-in root hands it just the new meshes (the scene's lights still come from the scene).
  const run=()=>{const list=[];p.far.traverse(o=>{if(!(o.isMesh||o.isLine||o.isPoints||o.isSprite))return;const ms=[].concat(o.material||[]);if(ms.every(m=>warmedMaterials.has(m)))return;ms.forEach(m=>warmedMaterials.add(m));list.push(o);});
   // In slices of 64 meshes (a few ms each), one idle moment apiece.
   const slice=()=>{const part=list.splice(0,64);if(!part.length)return;const root={traverse:f=>part.forEach(f),traverseVisible:()=>{}},was=renderer.toneMapping;renderer.toneMapping=gradeFor(true)[0];
    try{renderer.compileAsync(root,camera,scene).catch(()=>{});}catch{}finally{renderer.toneMapping=was;}if(list.length)idle(slice);};slice();};
  idle(run);}}
const idle=fn=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:300}):setTimeout(fn,0);
function museumFlash(){let f=document.getElementById('museum-flash');if(!f){f=document.createElement('div');f.id='museum-flash';f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;inset:0;background:#fff;pointer-events:none;z-index:40;opacity:0;transition:opacity .35s ease-out';document.body.append(f);}
 f.style.transition='none';f.style.opacity='1';requestAnimationFrame(()=>requestAnimationFrame(()=>{f.style.transition='opacity .45s ease-out';f.style.opacity='0';}));}let gripsView=null,momentumHud=null,prewarm=null,rootCount=0,perfHud=null;
const expeditionPreferences=window.createExpeditionPreferences?.({onChange:()=>{movement.crouchHeld=false;keys.clear();requestDraw();}});
window.edenControls?.setContext(()=>expedition?.active()?'expedition':arena?.active()?'arena':horror?.interactionActive()?'horror':battle?.active()?'battle':combat?.armed()?'combat':fistsEngaged()?'fists':'walk');
const expeditionPrefs=()=>expedition?.active()?expeditionPreferences?.get():null;
const parkourProbe=new T.Vector3();
// Jump assist: the player's setting, and never while aiming (a gun raised, down the sights or the aim held), so a
// jump made while aiming goes exactly where it is pointed. Only this page decides it: the Eden showroom's movement
// is never re-run on a server (the online expedition builds its own parkour with the default, always on).
function jumpAssistOn(){if(window.edenSettings?.get?.('jumpAssist')===false)return false;return !(combat?.armed?.()&&((combat.ads?.()||0)>.15||(combat.zoom?.()||0)>.5));}
function makeParkour(){if(parkour||!window.createParkour)return parkour;parkour=window.createParkour({freerun:true,assist:jumpAssistOn,T,walls:()=>inPractice(targetPosition)?practice.walls:garden.nightBuilt()?garden.district.walls:[],revision:()=>inPractice(targetPosition)?'west':garden.nightBuilt()?garden.district.walls.revision||0:0,surfaces:()=>!inPractice(targetPosition)&&garden.nightBuilt()?garden.district.surfaces:[],ground:(x,z)=>groundHeight(parkourProbe.set(x,0,z)),
 player:{pos:targetPosition,aim:targetAim,vel:walkVelocity,motion,keys,bodyDimensions:()=>playerBody?.bodyDimensions()||window.playerBodyProfile(),crouchHeld:()=>movement.crouchHeld,sway,footsteps:window.createFootsteps?{step:(...a)=>footsteps?.step(...a),land:(...a)=>footsteps?.land(...a)}:null,surface:()=>surfaceAt(targetPosition),requestDraw,onFall:d=>battle?.fallDamage?.(d)}});return parkour;}
const pk=()=>parkourOn()?makeParkour():null;
const baseSteps=window.createFootsteps?.(),footsteps=window.beyondAudio?.wrapFootsteps(baseSteps)||baseSteps;window.beyondAudio?.setSurfaceQuery((x,z,y)=>y>2.6?null:({earth:'dirt',stone:'paving',brick:'paving'})[window.edenMatrix?.groundType(x,z)]||window.edenMatrix?.groundType(x,z)||null);
let fovKick=0;
const movement=window.createPlayerMovement({analog:()=>window.edenPad?.analog?.()||window.edenTouchStick?.analog?.()||window.edenGardenStick?.analog?.()||null,freerun:true,momentumEnabled:()=>inPractice(targetPosition)||!!battle?.active()||!!arena?.active(),bodyDimensions:()=>playerBody?.bodyDimensions()||window.playerBodyProfile(),T,targetPosition,targetAim,walkVelocity,motion,keys,sway,footsteps,surfaceAt,puff,hitStop,requestDraw,obstacle,groundHeight,prepareWalking,shiftHeight,kick:n=>{fovKick+=n;},state,modalOpen,fistsEngaged,parkour:()=>parkour,pk,parkourOn,
 get garden(){return garden;},get combat(){return combat;},get battle(){return battle;},get fists(){return fists;},get expedition(){return expedition;},get arena(){return arena;},get pockets(){return pockets;},get playerBody(){return playerBody;}});
// What is underfoot: the brick road beyond the door, stone paths, the library deck and the amphitheatre, else grass.
const segmentDistance=(p,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=T.MathUtils.clamp(((p.x-ax)*dx+(p.z-az)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(p.x-ax-dx*t,p.z-az-dz*t);};
function surfaceAt(p){
 if(pk()?.board?.(p.x,p.z,p.y-1.75))return 'wood';// the timber walkways between roofs
 if(pockets?.inside(p)||window.edenCourt?.covers(p.x,p.z))return 'stone';
 if(p.z<garden.road.door-.2)return Math.abs(p.x-garden.road.x)<2.1?'brick':'grass';
 const a=window.showroomAmphitheaterPosition;if(a&&Math.hypot(p.x-a.x,p.z-a.z)<8.6)return 'stone';
 if(Math.hypot(p.x-3.1,p.z+5.7)<4.6)return 'wood';
 if(p.z>-6&&p.z<22&&Math.abs(p.x-Math.sin((p.z-3)*.15)*1.5)<.95)return 'stone';
 if(segmentDistance(p,6.8,-7.4,9.6,-8.1)<.8||segmentDistance(p,9.6,-8.1,11.7,-10.8)<.8||segmentDistance(p,-1.1,-3.5,-5.7,-1)<.7)return 'stone';
 return 'grass';
}
// Dust kicked up by slides, hard landings and wall hits: a small pool of soft puffs tinted by the surface underfoot.
const dustPuffs=[];let dustTex=null,dustClock=0;
const DUST_COLOR={grass:0x8d7b55,stone:0xd8d2c0,brick:0xc98a62,wood:0xb79a74};
function puff(at,count=3,spread=.4,surface=surfaceAt(at)){
 if(reduced)return;
 if(!dustTex){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,.75)');r.addColorStop(.5,'rgba(255,255,255,.3)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);dustTex=new T.CanvasTexture(c);}
 for(let i=0;i<count;i++){
  let d=dustPuffs.find(x=>!x.alive);
  if(!d){if(dustPuffs.length>=48)return;const sprite=new T.Sprite(new T.SpriteMaterial({map:dustTex,transparent:true,depthWrite:false}));sprite.raycast=()=>{};scene.add(sprite);d={sprite};dustPuffs.push(d);}
  d.alive=true;d.t=0;d.life=.55+Math.random()*.5;d.sprite.visible=true;d.sprite.material.color.set(DUST_COLOR[surface]||DUST_COLOR.grass);
  d.sprite.position.set(at.x+(Math.random()-.5)*spread,at.y+.08+Math.random()*.1,at.z+(Math.random()-.5)*spread);
  d.vel=new T.Vector3((Math.random()-.5)*.8,.35+Math.random()*.5,(Math.random()-.5)*.8);d.size=.25+Math.random()*.25;
 }
}
// A stride at a run kicks a little dust off loose ground; the step's sound follows the surface.
function strideLanded(speed){const surface=surfaceAt(targetPosition);footsteps?.step(surface,speed);if(speed>5.6&&(surface==='grass'||surface==='brick')&&!motion.inspect().airborne){const feet=targetPosition.clone();feet.y-=1.72;puff(feet,1,.25,surface);}}
// The feel of moving that is not the simulation: wind and breath (footsteps.js), a whoosh as the body leaves the
// ground in a vault, roll, dive or flip, speed lines at the screen's edge (speed-lines.js), all scaled by momentum.
let lastTravKind=null,speedLines=null,assistSeen=null,assistTick=null,assistCues=0;
// Jump assist made visible: when parkour.js bends a jump (the gap leap's sideways tries, or airAssist steering an
// ordinary jump onto a roof) its counters move, and the page answers with a soft whoosh, a short burst of speed lines
// and a small chevron under the crosshair. Page side only; the shared simulation knows nothing of it.
function assistCue(off){
 const p=parkourOn()?parkour:null,st=p?.inspect?.();if(!st)return;const n=(st.stats?.assists||0)+(st.airAssists||0);
 if(assistSeen===null||n<assistSeen){assistSeen=n;return;}if(n===assistSeen)return;assistSeen=n;assistCues++;
 footsteps?.whoosh?.(.45);if(!off)speedLines?.pulse?.(.55);
 if(!assistTick){assistTick=document.createElement('div');assistTick.className='assist-tick';assistTick.setAttribute('aria-hidden','true');
  Object.assign(assistTick.style,{position:'fixed',left:'50%',top:'calc(50% + 34px)',width:'14px',height:'14px',marginLeft:'-7px',pointerEvents:'none',zIndex:'5',opacity:'0',
   borderLeft:'2px solid rgba(255,255,255,.85)',borderTop:'2px solid rgba(255,255,255,.85)',transform:'rotate(45deg)',filter:'drop-shadow(0 0 3px rgba(0,0,0,.6))'});
  document.body.appendChild(assistTick);}
 const t=assistTick;t.style.transition='none';t.style.opacity='.9';t.style.transform='translateY(4px) rotate(45deg)';
 // drawn once where it starts, then let go on the frame after: measuring it here laid the whole page out mid-frame
 requestAnimationFrame(()=>requestAnimationFrame(()=>{t.style.transition='opacity .45s ease-out, transform .45s ease-out';t.style.opacity='0';t.style.transform='translateY(-6px) rotate(45deg)';}));
}
function updateMoveFeel(dt,feel){
 const air=motion.inspect().airborne,mom=movement.momentum?.()||0,trav=movement.traversal?.()?.kind||null;
 footsteps?.motion?.({speed:feel.speed,fall:air?Math.max(0,-(motion.inspect().velocity||0)):0,momentum:mom,sprinting:!!sprintNow,armed:!!combat?.armed?.(),dt});
 if(trav!==lastTravKind){if(['vault','roll','dive','warp','wallrun','hangdrop'].includes(trav))footsteps?.whoosh?.(trav==='dive'||trav==='roll'?.8:.6);lastTravKind=trav;}
 const fx=expeditionPrefs(),off=reduced||fx?.cameraEffects===false||fx?.speedFov===false||thirdK>.5||!!battle?.dead?.()||modalOpen?.();
 speedLines??=window.createSpeedLines?.({host:document.body})||null;
 const fall=air?Math.max(0,-(motion.inspect().velocity||0)):0,v=Math.max(feel.speed,fall*.9);
 assistCue(reduced||fx?.cameraEffects===false||!!battle?.dead?.()||modalOpen?.());/* the cue's burst shows in third person too */
 speedLines?.update(off?0:Math.max(0,Math.min(1,(v-5.8)/4))*(.65+.35*mom)+(movement.slide?.kind==='slide'||movement.dive?.15:0),dt);
}
function updateDust(dt){
 if(movement.slide?.kind==='slide'){dustClock+=dt;if(dustClock>.035){dustClock=0;const feet=targetPosition.clone();feet.y-=1.72;feet.addScaledVector(movement.slide.dir,-.3);puff(feet,2,.5);}}
 for(const d of dustPuffs){if(!d.alive)continue;d.t+=dt;const k=d.t/d.life;if(k>=1){d.alive=false;d.sprite.visible=false;continue;}
  d.sprite.position.addScaledVector(d.vel,dt);d.vel.multiplyScalar(1-dt*2.2);const s=d.size*(1+k*2.2);d.sprite.scale.set(s,s,s);d.sprite.material.opacity=.55*(1-k)*Math.min(1,k*8);}
}
// The open match lives beyond the hidden door: stepping through starts or resumes it, stepping back into the garden
// (or starting an expedition, the range, the online arena or a pocket world) pauses it.
function updateMatchGate(){
 if(!battle||!state.ready||returningToEden)return;
 const elsewhere=expedition?.active()||combat?.inRange()||arena?.active()||pockets?.inside(camera.position);
 // Eden and Beyond Eden are separate worlds: crossing the door loads Beyond Eden behind a loading screen (building
 // it, starting the match and compiling its shaders up front); stepping back brings the garden back.
 if(worlds&&!worlds.loading()&&!pockets?.inside(camera.position)){
  const there=targetPosition.z<garden.road.door-.8,home=targetPosition.z>garden.road.door+.3;
  // On the way to the door: its landmarks start downloading, a few seconds of the loading screen saved on most lines.
  if(!nightFetched&&worlds.world()==='eden'&&targetPosition.z<garden.road.door+22&&!mobileDevice&&!navigator.connection?.saveData){nightFetched=true;for(const url of window.nightLandmarkFiles?.()||[])window.showroomPrefetchModel?.(url);}
  if(there&&worlds.world()==='eden'){walkVelocity.set(0,0,0);worlds.enter('beyond',{title:'NU APPLE',sub:'THE OLD CIVILIZATION · EIGHT PAGES ARE WAITING',kicker:'THROUGH THE HIDDEN DOOR',
   steps:[async report=>{const d=garden.district,ids=nightLayout.landmarks.filter(s=>Math.hypot(s.x-garden.road.x,s.z-garden.road.door)<(mobileDevice?60:72)).map(s=>s.id);garden.pyramid;d.prefetch?.(ids);await (window.edenBaked?.loadBeyond?.()??window.edenBaked?.beyondReady);d.prepare(ids);const start=performance.now();
    // Only the landmarks near enough to be drawn from the door (beyond 72 m the stand-ins show) are waited for; on a
    // computer the rest follow one at a time once you are in. Phones wait at most 25 s; the rest stream in (and out) as the player
    // walks (night-district.js). The bar moves with each landmark that arrives.
    const cap=mobileDevice?25000:90000;
    while(ids.some(id=>['waiting','loading'].includes(d.inspect().models[id]))){if(performance.now()-start>cap)break;d.update(performance.now()/1000,camera,0);const m=d.inspect().models;report?.(ids.filter(id=>!['waiting','loading'].includes(m[id])).length/Math.max(1,ids.length));await new Promise(r=>setTimeout(r,50));}},async()=>{if(!battle.busy()&&!expedition?.active()&&!combat?.inRange()&&!arena?.active()&&state.view==='free')await battle.enter();}]}).then(()=>{if(worlds.world()==='beyond'&&!mobileDevice)garden.district.prepare(nightLayout.landmarks.map(s=>s.id));if(worlds.world()!=='beyond'||!window.edenMatrix)return;const d=garden.district.root,list=d.children.filter(c=>c.visible&&c.userData.landmarkModel);
    // Everything already standing crystallises out of the dark as the loading screen lifts, nearest first.
    edenMatrix.wave(T,[...list,...(garden.worldProps?.root.children||[]),garden.altar?.group,...(battle._debug?.chests||[]).map(c=>c.group)].filter(Boolean),camera.position);requestDraw();});return;}
  if(home&&worlds.world()==='beyond'){if(battle.active())battle.suspend();worlds.enter('eden',{title:'GARDEN OF EDEN',sub:'IN THE BEGINNING',kicker:'BACK THROUGH THE DOOR',min:500});return;}
 }
 // The office: once the eight pages are in, walking into the pyramid starts the office (locked for good).
 if(!officeSeen&&window.edenStory?.has('pages')&&garden.nightBuilt()&&garden.pyramid.gathering.inspect().inside&&!battle.soul?.()&&(battle.hall?.().state||'idle')==='idle'){officeSeen=true;window.edenStory.set('office');
  worlds?.chapter('office').then(c=>worlds.card('THE OFFICE',c.status==='live'?'A CROWD OF MASKS SURROUNDS THE ALTAR':c.sealed||'',"INSIDE THE PYRAMID",3800));}
 if(battle.active()){if(elsewhere||targetPosition.z>garden.road.door+.3)battle.suspend();}
 else if(!battle.busy()&&!elsewhere&&state.view==='free'&&targetPosition.z<garden.road.door-.8)battle.enter();
}
// Clips on your own character for what you are doing (seen in third person, and on your body in first person):
// jumps, slides, dives, rolls, landings, climbs, tackles. T plays an emote (wave, cheer, clap, dance...).
const bodyWeapons=new Map();let heldBodyWeapon=null;
const bodyAnim={slide:false,dive:false,air:false,climb:false,prone:false,emote:null,emoteAt:0};
const EMOTES=['wave','cheer','clap','danceCool','dance','nod'];let emoteIndex=0;
function playEmote(){if(!playerBody?.anim||!state.ready)return;const id=EMOTES[emoteIndex++%EMOTES.length];if(bodyAnim.emote)playerBody.stopAnim(bodyAnim.emote,.2);bodyAnim.emote=playerBody.anim(id,{fade:.25,loop:id==='danceCool'||id==='dance'})?id:null;bodyAnim.emoteAt=performance.now();}
function updateBodyAnim(){
 const B=playerBody;if(!B?.anim)return;
 const weapon=combat?.weapon?.()||null;
 if(weapon!==heldBodyWeapon||weapon&&!bodyWeapons.has(weapon)){
  if(weapon&&!bodyWeapons.has(weapon)){const mesh=combat.weaponModel(weapon);if(mesh)bodyWeapons.set(weapon,mesh);}
  B.hold(bodyWeapons.get(weapon)||null,weapon);heldBodyWeapon=weapon;
 }
 const air=motion.inspect().airborne,sl=movement.slide?.kind==='slide',dv=!!movement.dive,cl=parkour?.kind?.()==='climb',pr=movement.proneT>0;
 // Traversal clips are applied by the shared body driver on every frame.
 if(!pr&&bodyAnim.prone&&!dv)B.anim('getUp',{fade:.1,speed:2});
 // Moving cancels an emote.
 if(bodyAnim.emote&&(walkVelocity.lengthSq()>.5||air)&&performance.now()-bodyAnim.emoteAt>250){B.stopAnim(bodyAnim.emote,.2);bodyAnim.emote=null;}
 Object.assign(bodyAnim,{slide:sl,dive:dv,air,climb:cl,prone:pr});
}
let deathDrop=0,lowShown=0;
// Both hands on the world (a ledge, a bar, the top of a wall in a vault): the weapon goes down and your own arms show.
function handsOnWorld(){if(parkour?.handsFull?.())return true;const t=movement.traversal?.();return t?.kind==='vault'&&t.time<t.duration*.7;}
// Where your hands touch the world, for the first-person hands (fist-viewmodel.js): parkour's own grip points on a
// ledge, bar, pipe or rope, both palms on a vault's top, palms on the wall in a scramble.
function worldHandsTarget(){
 const t=movement.traversal?.(),u=t?.duration?t.time/t.duration:0;
 if(parkour?.active?.()){const k=parkour.kind(),pts=parkour.hands?.();if(pts?.length>=2)return {kind:k,points:pts,u};return k==='scramble'?{kind:'scramble',u}:null;}
 if(t?.kind==='vault'&&t.plant&&u<.78){const [x,y,z,dx,dz]=t.plant;return {kind:'vault',u,points:[new T.Vector3(x-dz*.2,y,z+dx*.2),new T.Vector3(x+dz*.2,y,z-dx*.2)]};}
 return null;
}
const knownRoots=new WeakSet();
function updateFeel(dt){
 updateMatchGate();updateBodyAnim();updateFlip(dt);horror?.update(dt);
 // Prepare only the current world. The doorway's loading screen already owns
 // Beyond's build/compile; doing it here stalled Eden and filled GPU memory.
 if(state.ready&&!prewarm&&window.createPrewarm){if(worlds&&!worlds.loading())worlds.apply();prewarm=window.createPrewarm({T,renderer,scene,camera,budgetMs:3,canRun:()=>pageActive()&&!keys.size&&!drag&&!worlds?.loading()});prewarm.start();rootCount=scene.children.length;for(const c of scene.children)knownRoots.add(c);}
 // Something new in the scene has to be sorted into its world and its shaders readied. A dust puff or a cloud of forming glyphs
 // belongs to no world and comes and goes in play: sorting everything again for each one was a hitch, and hid the cloud.
 if(prewarm&&scene.children.length!==rootCount){rootCount=scene.children.length;let fresh=false;for(const c of scene.children)if(!knownRoots.has(c)){knownRoots.add(c);if(!c.isSprite&&c.name!=='Forming glyphs')fresh=true;}
  if(fresh){if(worlds&&!worlds.loading())worlds.apply();prewarm.rescan();}}
 // Bars, pipes and ropes (parkour-grips.js) appear with the district; the momentum meter (momentum-hud.js).
 if(!gripsView&&garden.nightBuilt?.())gripsView=window.parkourGrips?.mount(T,scene,{getPose:()=>parkour?.ropePose?.()})||null;gripsView?.update();
 momentumHud??=window.createMomentumHud?.({host:document.body})||null;momentumHud?.update({momentum:movement.momentum?.()||0,chain:parkour?.chain?.()||0,mode:movement.state(),armed:!!combat?.armed(),speed:Math.hypot(walkVelocity.x,walkVelocity.z),active:!!arena?.active()&&!modalOpen()&&!worlds?.loading()&&!battle?.dead?.()});
 {const pkt=pockets?.inside(camera.position)||null;if(pkt!==lastPocket){if(pkt?.name==='Black box')worlds?.veil({title:'THE BLACK CUBE',sub:'THE WHITE WORLD',kicker:'INSIDE THE BLACK BOX'});pendingMuseumEntry=pkt?.name==='Museum';lastPocket=pkt;}
 // The museum streams Hall A while you walk up (museum.js), so the door opens straight onto it. Only if Hall A is
 // still on its way (a slow phone or network) does a short white flash cover the last moment, like eyes adjusting.
 museumFall?.update(dt);
 // You keep walking through the door; only behind the flash are the keys let go.
 if(pendingMuseumEntry&&!worlds?.loading()){pendingMuseumEntry=false;combat?.holster();battle?.suspend();if(!museum.ready?.()){keys.clear();museumFlash();}}}
 warmPockets();
 const fallen=battle?.dead?.()&&!battle.soul?.();
 deathDrop+=((fallen?1.25:0)-deathDrop)*(1-Math.exp(-(fallen?5:10)*dt));
 // Low health drains the colour and closes the vignette (the blood itself is battle-arena.js's HUD).
 const low=battle?.lowHealth?.()||0;if(Math.abs(low-lowShown)>.01){lowShown=low;post.set({saturation:1.06-.75*low,vignette:.22+.45*low});}
 const speed=Math.hypot(walkVelocity.x,walkVelocity.z),airborne=motion.inspect().airborne;
 movement.updateCrouch(dt);
 const sprinting=keys.has('shift')&&!sprintCut&&speed>4.5&&movement.crouchAmount<.3;sprintNow=sprinting;
 {const raw=(movement.dive?15:movement.slide?.kind==='slide'?13:movement.slide?5:sprinting?8:0)+(sprinting||movement.slide?5*(movement.momentum?.()||0):0)/* momentum opens the view further */+(parkour?.fov()||0);
 // The causes add up but the view does not balloon: past 9 degrees each extra one counts for a third (at most about +15).
 const want=raw>9?9+(raw-9)*.33:raw;fovKick+=(want-fovKick)*(1-Math.exp(-(movement.slide||sprinting?6:4)*dt));fovKick=Math.min(fovKick,18);}
 combat?.setHandsBusy?.(handsOnWorld()||!!playerBody?.downed?.());// knocked down: the weapon drops out of view until you are up
 // The view leans into a slide: towards the side it is heading, and a little regardless.
 let lean=0;if(movement.slide?.kind==='slide'){const forward=targetAim.clone().sub(targetPosition).setY(0).normalize(),right=new T.Vector3().crossVectors(forward,new T.Vector3(0,1,0));lean=(-movement.slide.dir.dot(right)*.16-.05)*(1-movement.slide.t/movement.slide.dur*.7);}
 const slideK=movement.slide?.kind==='slide'?Math.min(1,speed/7)*(1-movement.slide.t/movement.slide.dur*.5):movement.slide?.kind==='dash'?.5:0;
 const diveDrop=movement.dive?Math.min(1,movement.dive.t*5)*.55:0,prone=movement.proneT>0?Math.min(1,movement.proneT/.25)*.75:0;
 return {drop:movement.crouchAmount*.55+(movement.slide?.kind==='slide'&&!movement.slide.belly?.16*(1-movement.slide.t/movement.slide.dur):0)+Math.max(diveDrop,prone)+deathDrop-(thirdK<.05?parkour?.lift()||0:0),fov:expeditionPrefs()&&(!expeditionPrefs().cameraEffects||!expeditionPrefs().speedFov)?0:fovKick,speed,lean:lean+deathDrop*.25+(movement.dive?.04:0)+(parkour?.lean()||0),slide:Math.max(slideK,movement.dive?.35:0),sprint:sprinting?1:0,weight:combat?.weight?.()||0,ads:combat?.ads?.()||0};
}
// source 'touch': a touch stick holds sprint like a key held down, whatever the keyboard sprint mode (a toggle there
// flipped sprint on every crossing of the stick's edge and ignored the release, so it stuck on or off).
function setMovement(key,pressed,source){
 if(pressed&&(!state.ready||modalOpen()||expedition&&!expedition.canMove()))return;
 if(key===' ')key='space';
 // Space stays held while pressed (player-movement.js: the longer it is held, the higher the jump).
 if(key==='space'){if(pressed){if(!keys.has(key)){keys.add(key);if(!garden.city?.driving?.())movement.jump();}}else keys.delete(key);if(state.ready)requestDraw();return;}
 if(!moveKeys.has(key)&&key!=='shift')return;
 if(pressed&&moveKeys.has(key)&&source!=='touch'&&document.activeElement!==renderer.domElement)renderer.domElement.focus({preventScroll:true});
 if(key==='shift'&&source!=='touch'&&expeditionPrefs()?.sprintMode==='toggle'){if(pressed){if(keys.has(key))keys.delete(key);else keys.add(key);}requestDraw();return;}
 if(pressed)keys.add(key);else keys.delete(key);
 if(state.ready)requestDraw();
}
document.addEventListener('keydown',event=>{if(modalOpen()||(window.edenControls?.blockedModifiers(event)??(event.ctrlKey||event.metaKey||event.altKey||event.isComposing))||event.target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;const mapped=window.edenControls?window.edenControls.key(event):(event.code==='Space'?' ':event.key.toLowerCase()),key=mapped===' '?'space':mapped;if(key==='chat'&&!event.repeat&&!expedition?.active()&&multiplayer?.openChat?.()){event.preventDefault();keys.clear();walkVelocity.set(0,0,0);return;}if(key==='view'&&!event.repeat){event.preventDefault();lastThirdToggle=0;setThird(!thirdOn);return;}/* the museum's end door (museum-fall.js): E, or F from the phone's USE button */if((key==='e'||key==='f')&&!event.repeat&&state.ready&&museumFall?.near()&&museumFall.open()){event.preventDefault();event.stopImmediatePropagation();return;}/* E (in the match E reads as F, the loot key) gets you into a car in Nu Apple and out again */if((key==='e'||key==='f')&&!event.repeat&&state.ready&&(garden.city?.driving?.()||(garden.city?.canEnter?.(targetPosition)&&garden.skybox.distance(targetPosition)>=3.8))){event.preventDefault();event.stopImmediatePropagation();toggleCar();return;}if(garden.city?.driving?.()){if(moveKeys.has(key)||key==='space'||key==='shift'){event.preventDefault();if(!event.repeat)setMovement(key,true);}else if(['f','fire','aim','b','g','q'].includes(key))event.stopImmediatePropagation();return;}if(key==='c'&&!event.repeat)tryFlip();if(key==='use'&&!event.repeat){event.preventDefault();const r=stage.getBoundingClientRect();interactWithScene({clientX:r.left+r.width/2,clientY:r.top+r.height/2,pointerType:'mouse'});return;}if((['f','g','q'].includes(key)&&fistsEngaged())||(['f','g'].includes(key)&&!event.repeat&&fistsReady()&&fists.nearby?.())){event.preventDefault();event.stopImmediatePropagation();fists.key(key,true,event.repeat);requestDraw();return;}if((key==='a'||key==='d')&&state.ready&&!event.repeat&&!event.edenTouchAction&&!arena?.active())movement.tapDodge(key);if(key==='t'&&!event.repeat&&!combat?.armed()){event.preventDefault();playEmote();return;}if(key==='v'&&thirdOn&&!event.repeat){event.preventDefault();thirdSide*=-1;requestDraw();return;}if(key==='c'&&!event.repeat)parkour?.crouchPressed();if(key==='c'&&state.ready&&!arena?.active()&&(!expedition?.active()||expedition.canMove())&&!playerBail?.active){event.preventDefault();if(!event.repeat){movement.crouchHeld=expeditionPrefs()?.crouchMode==='toggle'?!movement.crouchHeld:true;if(movement.crouchHeld)movement.startSlide();}return;}if(state.ready&&key==='e'&&!event.repeat&&!expedition?.active()&&garden.skybox.distance(targetPosition)<3.8){event.preventDefault();toggleDoor();return;}if(state.ready&&key==='e'&&!event.repeat&&!expedition?.active()&&!battle?.active()&&secrets?.interact()){event.preventDefault();return;}if(state.ready&&key==='m'&&!event.repeat&&ambience){ambience.setMuted(!ambience.muted);secrets?.notify(ambience.muted?'Garden ambience muted (M)':'Garden ambience on (M)');return;}if((moveKeys.has(key)||key==='shift'||key==='space')&&state.ready){if(key==='space'&&['BUTTON','A'].includes(event.target.tagName))return;event.preventDefault();if(!event.repeat)setMovement(key,true,event.edenTouchAction?'touch':undefined);}});
document.addEventListener('keyup',event=>{const mapped=window.edenControls?window.edenControls.key(event):(event.code==='Space'?' ':event.key.toLowerCase()),key=mapped===' '?'space':mapped;if(key==='c'&&expeditionPrefs()?.crouchMode!=='toggle')movement.crouchHeld=false;if(fists&&['f','g','q'].includes(key))fists.key(key,false);setMovement(key,false,event.edenTouchAction?'touch':undefined);});
for(const button of $('social-move').querySelectorAll('button')){button.onpointerdown=event=>{if(event.button!==0)return;event.preventDefault();button.setPointerCapture(event.pointerId);setMovement(button.dataset.key,true);};button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>setMovement(button.dataset.key,false);}
document.addEventListener('focusin',event=>{if(modalOpen()||event.target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName)){keys.clear();if(state.ready)requestDraw();}});
window.addEventListener('blur',()=>{keys.clear();drag=null;movement.crouchHeld=false;fists?.key('q',false);if(state.ready)requestDraw();});
dialog.addEventListener('close',()=>{keys.clear();requestDraw();});
posterDialog.addEventListener('close',requestDraw);
$('spawn').onclick=()=>go('spawn');$('approach').onclick=()=>go('approach');$('wall-view').onclick=()=>go('wall');$('film-view').onclick=selectFilm;
$('amphitheater-view').onclick=()=>go('amphitheater');
$('library-view').onclick=()=>go('library');
function selectFilm(){go('film');wallFilm?.playWithSound();}
const raycaster=new T.Raycaster(),pointer=new T.Vector2();
// Mouse look: on a desktop the mouse steers the view directly once the scene is clicked (pointer lock); Esc frees the
// cursor. While looking, clicks act on whatever is under the centre dot. Touch keeps drag-to-look.
let lookLocked=false;const lookSensitivity=.0027;
const lookDot=document.createElement('div');lookDot.id='look-dot';lookDot.setAttribute('aria-hidden','true');stage.after(lookDot);
function lockLook(){if(!state.ready||modalOpen()||document.pointerLockElement)return;const el=renderer.domElement,fallback=()=>{try{el.requestPointerLock?.()?.catch?.(()=>{});}catch{}};try{const p=el.requestPointerLock?.({unadjustedMovement:true});p?.catch?.(fallback);}catch{fallback();}}
document.addEventListener('pointerlockchange',()=>{lookLocked=document.pointerLockElement===renderer.domElement;document.body.classList.toggle('look-locked',lookLocked);if(lookLocked){drag=null;keys.clear();}requestDraw();});
document.addEventListener('mousemove',event=>{
 // Weapons (combat.js) and the online arena steer the view themselves while they hold the mouse.
 if(lookLocked&&state.ready&&garden.city?.driving?.()){garden.city.driveLookBy(event.movementX*.004);return;}
 if(!lookLocked||!state.ready||modalOpen()||combat?.armed()||arena?.active())return;
 const d=targetAim.clone().sub(targetPosition).normalize(),sens=lookSensitivity*(expeditionPrefs()?.[thirdOn?'thirdSensitivity':'firstSensitivity']??window.edenSettings?.get('sens')??1),yaw=Math.atan2(d.x,-d.z)+event.movementX*sens,pitch=T.MathUtils.clamp(Math.asin(T.MathUtils.clamp(d.y,-1,1))-event.movementY*sens*(window.edenSettings?.get('invertY')?-1:1),-1.35,1.35);
 freeView();targetAim.copy(targetPosition).add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));requestDraw();
});
function hit(event){const r=stage.getBoundingClientRect();if(lookLocked)pointer.set(0,0);else pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(pickables,false)[0];}
function interactWithScene(event){
 if(combat?.capturing()||performance.now()<suppressClickUntil||arena?.active())return false;
 const found=hit(event),residentId=residents.pick(raycaster,found?.distance);
 if(residentId){if(fistsReady()&&fists.inReach(residentId))fists.key('f',true);else focusResident(residentId);return true;}
 if(found?.object.userData.skyDoor&&found.distance<12){toggleDoor();return true;}
 if(found?.object.userData.onPick&&found.distance<14){found.object.userData.onPick();requestDraw();return true;}
 if(multiplayer?.pick(raycaster,found?.distance))return true;
 if(found){const reach=playerBody?.grab(found.point);if(reach)setTimeout(()=>openPicked(found),reach);else openPicked(found);return true;}
 if(event.pointerType!=='touch'&&!lookLocked)lockLook();return false;
}
function onSceneClick(event){
 if(event.pointerType==='touch'||!window.edenControls)return interactWithScene(event);
 // Locked actions already ran through the pointer bridge. Unlocked artwork picks
 // keep their original single-click behavior, on whichever button the user bound.
 if(lookLocked)return;
 const controls=window.edenControls,action=controls.action({code:'Mouse'+(event.button??0)});
 if(controls.context()==='walk'&&action==='useTarget'){event.preventDefault();return interactWithScene(event);}
 if((event.button??0)===0)lockLook();
}
renderer.domElement.addEventListener('click',onSceneClick);
renderer.domElement.addEventListener('auxclick',onSceneClick);
function openPicked(found){if(found.object.userData.uploadPDF)uploads.open();else if(found.object.userData.stemdeck)music.openDeck();else if(found.object.userData.amphitheater)music.open();else if(found.object.userData.librarian)conversation.open();else if(Number.isInteger(found.object.userData.bookIndex))showBook(found.object.userData.bookIndex);else if(found.object.userData.film)selectFilm();else if(found.object.userData.poster)showPoster(found.object.userData.poster);else if(Number.isInteger(found.object.userData.collectionIndex))inspect('front',found.object.userData.collectionIndex);}
renderer.domElement.addEventListener('pointerdown',event=>{if(event.button!==0||!state.ready||combat?.capturing()||event.pointerType==='mouse'||lookLocked)return;const direction=targetAim.clone().sub(targetPosition).normalize();drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:Math.atan2(direction.x,-direction.z),pitch:Math.asin(direction.y),moved:false};renderer.domElement.setPointerCapture(event.pointerId);});
renderer.domElement.addEventListener('pointermove',event=>{if(drag){const dx=event.clientX-drag.x,dy=event.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)drag.moved=true;if(drag.moved){freeView();const yaw=drag.yaw+dx*.0035,pitch=T.MathUtils.clamp(drag.pitch-dy*.0035,-1.35,.4);targetAim.copy(targetPosition).add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));renderer.domElement.style.cursor='grabbing';requestDraw();}}else renderer.domElement.style.cursor=lookLocked?'none':hit(event)?'pointer':event.pointerType==='mouse'?'crosshair':'grab';});
renderer.domElement.addEventListener('pointerup',event=>{if(drag){suppressClickUntil=drag.moved?performance.now()+300:0;drag=null;renderer.domElement.releasePointerCapture(event.pointerId);}});
renderer.domElement.addEventListener('pointercancel',()=>{drag=null;suppressClickUntil=0;});
new ResizeObserver(()=>{viewport.width=stage.clientWidth;viewport.height=stage.clientHeight;renderer.setSize(viewport.width,viewport.height);camera.aspect=viewport.width/viewport.height;camera.updateProjectionMatrix();if(followResident)focusResident(followResident);else if(state.view==='free'){camera.position.copy(targetPosition);camera.lookAt(targetAim);requestDraw();}else go(state.view,true);}).observe(stage);
function pageVisibilityChanged(){keys.clear();drag=null;previous=0;quality.pause();if(!pageActive()){cancelAnimationFrame(frame);frame=0;}else requestDraw();}
document.addEventListener('visibilitychange',pageVisibilityChanged);
document.addEventListener('btr:page-visibility',pageVisibilityChanged);
// iOS drops the WebGL context under memory pressure (or when the tab was backgrounded too long). three.js cannot rebuild
// every texture and program in place, so: say what happened, remember it, and reload once into a lighter Eden instead
// of leaving the flat fallback up. A second loss within a minute keeps the fallback (something is wrong on this device).
renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();
 let last=0;try{last=Number(sessionStorage.getItem('eden-gl-lost'))||0;sessionStorage.setItem('eden-gl-lost',String(Date.now()));}catch{}
 console.warn('Eden lost its graphics context',{world:worlds?.world?.()});
 if(Date.now()-last<60000){fallback();return;}
 state.ready=false;cancelAnimationFrame(frame);frame=0;keys.clear();
 const note=document.createElement('div');note.id='eden-gl-recover';note.setAttribute('role','status');note.textContent='Graphics memory ran out · reloading Eden…';
 note.style.cssText='position:fixed;inset:0;z-index:100000;display:grid;place-items:center;background:#0b0f0c;color:#e8eadf;font:600 13px/1.4 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;text-align:center;padding:24px';
 document.body.append(note);setTimeout(()=>location.reload(),900);
});
// Arrivals are spread over the lawn in front of the gate, but never onto a planter, a garden model or anything else
// that blocks walking (with a body's width to spare), so nobody starts out pinned inside a prop.
function spawnSpot(out){
 const clear=(x,z)=>{const p=new T.Vector3(x,1.75,z);if(obstacle(p)||garden.skybox?.blocks?.(p,p))return false;for(let a=0;a<8;a++){p.set(x+Math.cos(a*Math.PI/4)*.45,1.75,z+Math.sin(a*Math.PI/4)*.45);if(obstacle(p))return false;}return true;};
 for(let i=0;i<60;i++){const x=-2+Math.random()*4,z=11+Math.random()*3;if(clear(x,z))return out.set(x,1.7,z);}
 for(let r=0;r<4;r+=.25)for(let a=0;a<16;a++){const x=Math.cos(a*Math.PI/8)*r,z=12.5+Math.sin(a*Math.PI/8)*r;if(clear(x,z))return out.set(x,1.7,z);}
 return out.set(0,1.7,12.5);
}
function enterMultiplayer(){if(expedition?.active())return;if(!state.ready){pendingMultiplayerSpawn=true;return;}pendingMultiplayerSpawn=false;motion.reset();freeView();spawnSpot(targetPosition);targetAim.copy(targetPosition).add(new T.Vector3(0,-.15,-5));camera.position.copy(targetPosition);aim.copy(targetAim);requestDraw();}
function focusVisitor(p){
 freeView();keys.clear();motion.reset();
 const offset=new T.Vector3(camera.position.x-p.x,0,camera.position.z-p.z);
 if(offset.length()<3.5){if(offset.length()<.01)offset.set(0,0,1);offset.setLength(3.5);targetPosition.set(T.MathUtils.clamp(p.x+offset.x,-20,20),1.7,T.MathUtils.clamp(p.z+offset.z,-20,26));}
 targetAim.set(p.x,p.ghost?.9:(p.character?.height||175)/100*.58,p.z);requestDraw();
}
multiplayer=window.createGardenMultiplayer?.({T,scene,camera,requestDraw,enter:enterMultiplayer,inExpedition:()=>expedition?.active(),getPose:()=>hoops?.pose()||(state.ready&&!expedition?.active()?{x:camera.position.x,z:camera.position.z,yaw:Math.atan2(aim.x-camera.position.x,aim.z-camera.position.z),...bodyPose(),...arena?.poseExtras()}:null),lookAt:focusVisitor,/* on the court you see the players of your own game, not visitors walking through it */hidden:p=>!!hoops?.playing()&&window.edenCourt.covers(p.x,p.z,.6),stopMoving:()=>{keys.clear();drag=null;}});
// Shared ruins (ruins-sync.js): landmark blasts shared through the live socket, and the quarter-hour reboot.
window.edenRuins=window.createRuinsSync?.({T,scene,multiplayer:()=>multiplayer,breaker:()=>garden.nightBuilt?.()?garden.district?.breaker||null:null})||null;
arena=multiplayer&&window.createArena?.({T,scene,camera,renderer,multiplayer,requestDraw,hitStop:ms=>hitStop(ms),
 player:{position:targetPosition,aim:targetAim,motion,
  place(x,z,lx,lz){motion.reset();walkVelocity.set(0,0,0);freeView();targetPosition.set(x,1.75,z);targetAim.set(lx,1.75,lz);camera.position.copy(targetPosition);aim.copy(targetAim);requestDraw();},
  home:()=>go('spawn',true)},
 stopMoving:()=>{keys.clear();drag=null;walkVelocity.set(0,0,0);}});
// Ragdolls collide with the same walls, props and pond edge that stop the player.
const solidFar=new T.Vector3(1e6,0,1e6);
if(window.GardenCharacterMotion)GardenCharacterMotion.solid=p=>{const q=garden.constrain(p.clone(),solidFar.clone());if(q.distanceToSquared(p)>1e-6)return true;return ((p.x-5.7)/4.1)**2+((p.z-3.5)/5.9)**2<1||Math.hypot(p.x-.5,p.z+7)<.75||!!pockets?.blocks(p)||!!garden.gardenModels?.blocks(p)||!!amphitheater.blocks(p)||!!gardenLibrary?.blocks(p)||!!gardenProps?.blocks(p)||!!vaultLedge?.blocks(p);};
// First-person body: your own character under the camera, reaching for walls and things, guarding and punching.
// Third person: scroll out on foot, or past hip-fire with a gun, and the camera pulls back over your shoulder so you see
// your own character (holding what you hold); scroll in to come back to first person (and further in to aim).
const thirdCheck={at:0,near:Infinity,room:9,close:1};
// What stops the third-person camera in Eden: walls, trunks and buildings. Leaves (alpha-tested or see-through cards)
// and small things (flowers, lanterns, under ~35 cm) are looked through, so a bush beside the path does not slam the
// camera into your head.
// Things right in front of the third-person lens (a speaker beside you, an arch overhead) fade out while they are there,
// on their own copy of the material so nothing else that shares it changes. Restored as soon as the lens moves on.
const lensFaded=new Map();
// A small prop fades as one piece (a speaker's cabinet and its cone), not just the face the ray touched.
function lensProp(ob){const g=ob.parent;if(!g||g===scene||g.userData.lensSize===false)return [ob];
 if(g.userData.lensSize===undefined){const size=new T.Box3().setFromObject(g).getSize(new T.Vector3()).length();g.userData.lensSize=size<3.5?size:false;if(g.userData.lensSize===false)return [ob];}
 const out=[];g.traverse(m=>{if(m.isMesh&&!m.isSkinnedMesh&&!m.isInstancedMesh)out.push(m);});return out;}
function fadeLensBlockers(on,reach=1.4){
 const keep=new Set();
 if(on){const f=new T.Vector3(),r=new T.Vector3(),u=new T.Vector3(),d=new T.Vector3();camera.getWorldDirection(f);r.crossVectors(f,camera.up).normalize();u.crossVectors(r,f).normalize();
  for(const [x,y] of [[0,0],[-.45,0],[.45,0],[0,-.35],[0,.3],[-.45,-.35],[.45,-.35],[-.45,.3],[.45,.3]]){
   d.copy(f).addScaledVector(r,x).addScaledVector(u,y).normalize();const from=camera.position.clone();let gone=0;
   for(let i=0;i<3&&gone<reach;i++){const h=combat?.worldHits?.(from,d,reach-gone);if(!h)break;const ob=h.object;
    // Merged static batches (a whole amphitheatre in one mesh) and instanced foliage cannot fade one piece: left as is.
    if(!ob.isInstancedMesh&&!/^Static batch/.test(ob.name)&&!(ob.geometry?.boundingSphere?.radius>4))lensProp(ob).forEach(m=>keep.add(m));gone+=h.distance+.05;from.addScaledVector(d,h.distance+.05);}}}
 for(const ob of keep)if(!lensFaded.has(ob)){const orig=ob.material,fade=m=>{const c=m.clone();c.transparent=true;c.opacity=Math.min(m.opacity??1,.3);/* above worldHits' .25 cut-off, so a faded blocker is still found and stays faded */c.depthWrite=false;return c;};
  lensFaded.set(ob,orig);ob.material=Array.isArray(orig)?orig.map(fade):fade(orig);ob.userData.lensFaded=true;}
 for(const [ob,orig] of lensFaded)if(!keep.has(ob)){const faded=ob.material;ob.material=orig;(Array.isArray(faded)?faded:[faded]).forEach(m=>m.dispose());delete ob.userData.lensFaded;lensFaded.delete(ob);}
 if(keep.size||lensFaded.size)requestDraw();
}
function cameraBlock(origin,dir,far){
 const from=origin.clone(),scale=new T.Vector3();let gone=0;
 for(let i=0;i<5&&gone<far;i++){const h=combat?.worldHits?.(from,dir,far-gone);if(!h)return Infinity;
  const ob=h.object,m=Array.isArray(ob.material)?ob.material[0]:ob.material;ob.getWorldScale(scale);
  const size=(ob.geometry?.boundingSphere?.radius??1)*Math.max(scale.x,scale.y,scale.z);
  if(!(m?.alphaTest>0||m?.transparent||size<.35))return gone+h.distance;
  const step=h.distance+.05;gone+=step;from.addScaledVector(dir,step);}
 return Infinity;
}
// Free running: the camera swings out behind you while you vault, leap, climb or run a wall, then returns to the view you chose. Sprinting alone does not.
// A leap of faith: the first moment of the fall plays at a third of the speed, then the world catches up (off with
// reduced motion, never in an online arena).
let faithWas=false,faithAt=-1e9;
function faithScale(){const f=!!pk()?.faith?.();if(f&&!faithWas)faithAt=performance.now();faithWas=f;if(reduced||arena?.active?.())return 1;const t=(performance.now()-faithAt)/1000;return t<.25?.35:t<.6?.35+.65*(t-.25)/.35:1;}
let edenPad=null,balanceK=0,balanceT=0,windupK=0;
// Wind-up: sprinting at an edge you are about to leap from, the body gathers (a dip and a lean) in the last steps, so
// the take-off reads as a push. It is only a pose: the jump itself is never delayed.
function windupPose(dt){const P=pk(),m=motion.inspect(),v=Math.hypot(walkVelocity.x,walkVelocity.z);let on=false;
 if(P&&!m.airborne&&!P.active?.()&&v>4.5){const ux=walkVelocity.x/v,uz=walkVelocity.z/v,feet=targetPosition.y-1.75,fl=d=>P.floorAt(targetPosition.x+ux*d,targetPosition.z+uz*d,feet+.45);
  if(Math.abs((P.supportAt||P.floorAt)(targetPosition.x,targetPosition.z,feet+.45)-feet)<.2){const near=.25,far=v*.24+.6;for(let d=near;d<=far;d+=.25)if(fl(d)<feet-.6){on=true;break;}}}
 windupK+=((on?1:0)-windupK)*(1-Math.exp(-(on?22:14)*dt));return windupK>.02?windupK:0;}
// On a plank, a beam or a wall top (parkour.js narrow): arms out to the sides, swaying a little as you go.
function balancePose(dt){const P=pk(),m=motion.inspect(),on=!!P&&!m.airborne&&!P.active?.()&&P.narrow?.(targetPosition.x,targetPosition.z,targetPosition.y-1.75);
 balanceK+=((on?1:0)-balanceK)*(1-Math.exp(-(on?6:4)*dt));balanceT+=dt*(1+Math.hypot(walkVelocity.x,walkVelocity.z)*.6);return balanceK>.02?{k:balanceK,t:balanceT,armed:!!heldWeapon}:null;}
const runCam={owned:false,since:0,k:0},runFrame=[0,0,0,0,0];let hurtAnimAt=0,lastHurtDir=null;
// A flip: crouch (C) while well clear of the ground in a jump. The body turns over (the flip clips) and, in first person,
// the view goes round with it; forwards unless you are moving backwards. Looks only: movement is untouched.
const flip={on:false,t:0,dur:.62,dir:1,angle:0};
// What other visitors need to draw your body doing what you are doing (multiplayer.js applies it; looks only).
function bodyPose(){const m=motion.inspect(),t=playerBody?.downed?.()?null:movement.traversal(),d=targetAim.clone().sub(targetPosition);
 return {air:+Math.max(m.height||0,museumFall?.air()||0).toFixed(2),crouch:movement.crouchAmount>.5&&!t?1:0,move:flip.on?'roll':t?.kind||'',moveFor:+(flip.on?flip.dur:t?.duration||0).toFixed(2),side:t?.side>0?1:t?.side<0?-1:0,look:+Math.atan2(d.y,Math.hypot(d.x,d.z)).toFixed(2)};}
function tryFlip(){
 const m=motion.inspect();if(flip.on||!state.ready||!m.airborne||!(m.height>=1.1||m.height>=.3&&m.velocity>0)||pk()?.active()||movement.dive||movement.slide||movement.vault||playerBody?.downed?.()||expedition?.active())return false;
 const f=new T.Vector3().subVectors(targetAim,targetPosition).setY(0).normalize();flip.dir=walkVelocity.dot(f)<-.8?-1:1;flip.on=true;flip.t=0;flip.dur=T.MathUtils.clamp(.46+m.height*.06,.5,.8);
 if(thirdK>=.5&&window.GardenAnim?.has?.('flipLoop'))playerBody?.anim?.('flipLoop',{fade:.08,mask:'full',speed:(window.GardenAnim.duration('flipLoop')||flip.dur)/flip.dur,weight:1});
 footsteps?.jump?.(surfaceAt(targetPosition));footsteps?.whoosh?.(.75);requestDraw();return true;}
function updateFlip(dt){
 if(!flip.on){flip.angle=0;return;}
 flip.t+=dt*(motion.inspect().airborne?1:2.4);// landing early hurries the rest of the turn
 const u=Math.min(1,flip.t/flip.dur),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
 flip.angle=reduced||expeditionPrefs()?.cameraEffects===false?0:-flip.dir*Math.PI*2*e;
 if(u>=1){flip.on=false;flip.angle=0;playerBody?.stopAnim?.('flipLoop',.12);}
 requestDraw();}
// The player's own body falls as a ragdoll (character-motion.js knockdown); the capsule follows it to where it gets up.
function fallDown(dir,strength,opts){
 const m=playerBody?.model?.();if(!m?.motion?.knockdown||reduced||expeditionPrefs()?.cameraEffects===false||expedition?.active()||!m.root.visible||playerBody.downed?.()&&!opts?.stay)return false;
 // Getting up: the capsule and the body's root both move to where the body lies (the pose keeps its place in the world).
 m.motion.onGetUp??=off=>{targetPosition.x+=off.x;targetPosition.z+=off.z;targetAim.x+=off.x;targetAim.z+=off.z;m.root.position.x+=off.x;m.root.position.z+=off.z;try{m.motion.update(0,{});}catch{}/* re-pose at once, or the body shows a frame at twice the distance */motion.set(0,0);walkVelocity.set(0,0,0);requestDraw();};
 movement.cancelTraversal?.();walkVelocity.set(0,0,0);
 try{m.motion.knockdown(dir.lengthSq()>1e-6?dir:new T.Vector3(0,0,1),strength,opts);}catch{return false;}
 return true;}
// Set-piece camera (cine-camera.js): the takedown and a kill that matters. Setting `cinematic`, on unless set to false.
const cine=window.createCineCamera?.(T,{clockScale:SLOWMO,reduced,enabled:()=>window.edenSettings?.get?.('cinematic')===true,clear:cineClear})||null;
// Room for a shot's lens: the first mesh along the ray (leaves count: a shot from inside a bush is no shot), and in
// Eden also the walking footprints (trunks, props, the library), since its merged batches are too big for the ray list.
function cineClear(o,d,f){const h=combat?.worldHits?.(o,d,f);let near=h?h.distance:Infinity;
 if(worlds?.world?.()!=='beyond'){const p=new T.Vector3();for(let k=.4;k<Math.min(near,f);k+=.3){p.copy(o).addScaledVector(d,k);if(obstacle(p)||garden.skybox?.blocks?.(p,p)){near=k;break;}}}
 return near;}
let cineBlur=null;
function updateCine(){
 if(!cine)return;
 cine.update();
 // Shots are crisp: no translation blur while a shot is on screen (the dolly's own move would smear the frame).
 const on=cine.active();if(on&&cineBlur===null){cineBlur=post.inspect?.().motionBlur??0;post.set({motionBlur:0});}else if(!on&&cineBlur!==null){post.set({motionBlur:cineBlur});cineBlur=null;}
 cine.apply(camera);if(cine.takeCut())post.cut?.();
}
let takedownView=null,thirdSide=1,thirdSideK=1,thirdK=0,thirdOn=false,thirdOffset=null,lastThirdToggle=0,heldWeapon=null;
const thirdAllowed=()=>state.ready&&state.view==='free'&&!modalOpen()&&!followResident&&!arena?.active()&&!fistsEngaged()&&!battle?.dead?.();
function setThird(on){const t=performance.now();if(on===thirdOn||t-lastThirdToggle<260)return false;if(on&&!thirdAllowed())return false;lastThirdToggle=t;runCam.owned=false;if(on&&!thirdOn){thirdSide=window.edenSettings?.get('shoulder')==='left'?-1:1;}thirdOn=on;if(on)combat?.zoom?.(0);requestDraw();return true;}
const playerBody=window.createPlayerBody?.({T,scene,camera,pickables,requestDraw,hitStop:ms=>hitStop(ms),canPunch:()=>!expedition?.active(),enabled:()=>state.ready&&state.view==='free'&&!modalOpen()&&!followResident&&!arena?.active()&&!garden.city?.driving?.()&&!hoops?.playing()&&!(flip.on&&thirdK<.5)/* a flip seen through the eyes: the view turns, the body is out of frame */});// the body is always in the world under you, also with a weapon out (its arms fold away, player-body.js)
let expeditionFlareModel=null;
function flareModel(){
 if(expeditionFlareModel)return expeditionFlareModel;
 const g=new T.Group(),orange=new T.MeshStandardMaterial({color:0xd45d26,roughness:.65}),metal=new T.MeshStandardMaterial({color:0x303c39,metalness:.6,roughness:.4});
 const barrel=new T.Mesh(new T.CylinderGeometry(.035,.042,.24,12),metal);barrel.rotation.x=Math.PI/2;barrel.position.set(0,.035,-.11);g.add(barrel);
 const frame=new T.Mesh(new T.BoxGeometry(.075,.075,.12),orange);frame.position.set(0,0,-.025);g.add(frame);
 const grip=new T.Mesh(new T.BoxGeometry(.055,.13,.055),orange);grip.position.set(0,-.07,.015);grip.rotation.x=-.2;g.add(grip);g.name='Nonlethal expedition flare launcher';expeditionFlareModel=g;return g;
}
async function togglePlayerBail(){
 if(!expedition?.active()||!expedition.canMove()||modalOpen()||bailLoading)return;
 if(playerBail?.active){playerBail.requestRecovery();requestDraw();return;}
 bailLoading=true;const room=expedition.inspect().state?.code;
 try{
  if(!playerBail){const {createPlayerBail,physicsBoxesForWorld}=await import('/player-bail.js?v=20261114-continuation');
   playerBail=await createPlayerBail({T,getModel:()=>playerBody?.getModel(),bodyDimensions:()=>playerBody.bodyDimensions(),canTranslate:(points,delta)=>expedition.world().clearance.canTranslate(points,delta),collisionBoxes:position=>physicsBoxesForWorld(expedition.world(),position),groundHeight:(x,z)=>groundHeight(new T.Vector3(x,0,z)),floorAt:(x,z,top)=>expedition.world()?.floorAt(x,z,top)??groundHeight(new T.Vector3(x,0,z)),canStand:(x,z,y,height,radius)=>{const w=expedition.world();return !!w&&w.clearance.fits({x,y,z},height,radius);},
    onStart(){playerBody?.stopAnim?.('pistolReload',0);playerBody?.setPhysicsActive(true);keys.clear();parkour?.reset();movement.cancelTraversal();motion.reset();walkVelocity.set(0,0,0);expedition?.interrupt('bail');},
    onRecover({position:[x,y,z]}){playerBody?.setPhysicsActive(false);const look=targetAim.clone().sub(targetPosition);targetPosition.set(x,y+1.75,z);targetAim.copy(targetPosition).add(look);motion.reset();walkVelocity.set(0,0,0);playerBody?.anim?.('getUp',{fade:.1});requestDraw();},onCancel(){playerBody?.setPhysicsActive(false);requestDraw();}});
  }
  if(expedition?.active()&&expedition.inspect().state?.code===room&&expedition.canMove()){
   const velocity=walkVelocity.clone();velocity.y=motion.inspect().velocity;
   if(!playerBail.start({velocity,dt:1/60}))$('night-event').textContent='Your character is still loading. Try bail again in a moment.';
  }
 }catch(error){$('night-event').textContent='Bail physics could not load: '+error.message;}finally{bailLoading=false;requestDraw();}
}
document.addEventListener('keydown',event=>{if(!(expeditionPreferences?.isBailKey(event)??event.key.toLowerCase()==='b')||!expedition?.active()||event.repeat||(window.edenControls?.blockedModifiers(event)??(event.ctrlKey||event.metaKey||event.altKey))||modalOpen()||event.target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;event.preventDefault();event.stopImmediatePropagation();togglePlayerBail();},true);
if($('night-bail'))$('night-bail').onclick=togglePlayerBail;
if($('night-view'))$('night-view').onclick=()=>{lastThirdToggle=0;setThird(!thirdOn);requestDraw();};
window.addEventListener('pagehide',event=>{if(event.persisted)playerBail?.cancel();else{playerBail?.dispose();playerBail=null;}});
function applyThird(dt){
 if(garden.city?.driving?.()||hoops?.playing()){playerBody?.third?.(0);return;}// at the wheel the chase camera is the view; on the court, its own
 if(thirdOn&&!thirdAllowed())thirdOn=false;
 {const P=pk(),now=performance.now(),run=!!P&&window.edenSettings?.get?.('freeRunCamera')===true&&P.active();// only the player's own key changes the view; the free-run camera is opt-in
  if(run)runCam.since=now;
  if(run&&!thirdOn&&thirdAllowed()){thirdOn=true;runCam.owned=true;thirdSide=window.edenSettings?.get('shoulder')==='left'?-1:1;combat?.zoom?.(0);}
  else if(runCam.owned&&thirdOn&&!run&&now-runCam.since>900&&!P?.active()){thirdOn=false;runCam.owned=false;}
  runCam.k+=((runCam.owned||run&&thirdOn?1:0)-runCam.k)*(1-Math.exp(-4*dt));if(Math.abs(runCam.k-Math.round(runCam.k))>.01)requestDraw();}
 thirdK+=((thirdOn?1:0)-thirdK)*(1-Math.exp(-(reduced?40:9)*dt));thirdSideK+=(thirdSide-thirdSideK)*(1-Math.exp(-10*dt));if(Math.abs(thirdSide-thirdSideK)>.01)requestDraw();if(thirdK<.002&&!thirdOn)thirdK=0;
 if(thirdK>0&&Math.abs((thirdOn?1:0)-thirdK)>.002)requestDraw();else if(thirdOn)thirdK=1;
 if(!playerBail?.active)playerBody?.third?.(thirdK);
 // What you hold shows in your character's hand.
 const want=expedition?.active()&&expedition.canMove()&&!playerBail?.active&&!parkour?.handsFull()?'flare':thirdK>.3&&combat?.armed()&&!parkour?.handsFull()?combat.inspect().weapon:null;
 if(want!==heldWeapon){heldWeapon=want;playerBody?.hold?.(want==='flare'?flareModel():want?combat.weaponModel(want):null,want==='flare'?'pistol':want);}
 if(!thirdK){if(lensFaded.size)fadeLensBlockers(false);return;}
 const f=new T.Vector3();camera.getWorldDirection(f);const right=new T.Vector3(-f.z,0,f.x).normalize();
 // Freerunning framing (seen from outside only; the view mode itself never changes here): the lens eases back as you
 // pick up speed, stands off a wall you climb so the holds above are in the picture, and lifts and pulls away on a
 // long fall so the landing (a leaf cart) is in view.
 {const st=pk()?.inspect?.().state,v=Math.hypot(walkVelocity.x,walkVelocity.z),m=motion.inspect(),fall=m.airborne?Math.max(0,-m.velocity):0,wall=st==='wallclimb'||st==='hang'||st==='shimmy'?1:0,want=[T.MathUtils.smoothstep(v,3.5,6.5),wall,T.MathUtils.smoothstep(fall,6,14),0,0];
  // Look-ahead: running across the view, the lens slides towards where you are going so there is more picture ahead of
  // you; running at a roof edge it rises a little so the gap and the landing come into view.
  if(v>2.5&&!st){const ux=walkVelocity.x/v,uz=walkVelocity.z/v,rr=new T.Vector3();camera.getWorldDirection(rr);want[3]=T.MathUtils.clamp((ux*-rr.z+uz*rr.x)/Math.hypot(rr.x,rr.z||1e-6),-1,1)*T.MathUtils.smoothstep(v,2.5,5.5);
   const P2=pk();if(P2&&!m.airborne){const feet=targetPosition.y-1.75;for(const d of [1.6,2.6]){if(P2.floorAt(targetPosition.x+ux*d,targetPosition.z+uz*d,feet+.45)<feet-2.5){want[4]=1;break;}}}}
  // A controller left alone while you run: the view swings round behind you (never with a mouse, never while aiming).
  if(edenPad?.active?.()&&edenPad.lookIdle()>1.3&&v>2.5&&!st&&!(combat?.ads?.()>.15)){const d=targetAim.clone().sub(targetPosition),yaw=Math.atan2(d.x,-d.z),to=Math.atan2(walkVelocity.x,-walkVelocity.z),dy=Math.atan2(Math.sin(to-yaw),Math.cos(to-yaw));
   if(Math.abs(dy)<2.6){const ny=yaw+T.MathUtils.clamp(dy,-1.3*dt,1.3*dt),hl=Math.hypot(d.x,d.z);targetAim.set(targetPosition.x+Math.sin(ny)*hl,targetAim.y,targetPosition.z-Math.cos(ny)*hl);}}
  for(let i=0;i<5;i++)runFrame[i]+=(want[i]-runFrame[i])*(1-Math.exp(-(i===3?1.6:want[i]>runFrame[i]?3:2)*dt));}
 // Keep feet and landing space in frame without changing the aiming ray.
 const freeStride=!reduced&&!combat?.armed()&&!fistsEngaged()&&!heldWeapon&&!battle?.active()&&!playerBail?.active;
 runCam.frame=(runCam.frame||0)+((freeStride?1:0)-(runCam.frame||0))*(1-Math.exp(-9*dt));
 const back=2.7+.65*runCam.frame+.9*runCam.k+(reduced?0:.45*runFrame[0]+1.1*runFrame[1]+1.4*runFrame[2]),up=.28-.53*runCam.frame+.22*runCam.k+(reduced?0:.08*runFrame[0]+.35*runFrame[1]+.7*runFrame[2]+.45*runFrame[4]);
 const offset=f.clone().multiplyScalar(-back).addScaledVector(new T.Vector3(0,1,0),up).addScaledVector(right,.62*thirdSideK*(1-.4*runFrame[1])+(reduced?0:.55*runFrame[3])).multiplyScalar(thirdK);
 // Keep the camera out of walls and trunks: pull it in front of whatever is between it and your head.
 const len=offset.length(),dir=offset.clone().divideScalar(len||1);
 const t=performance.now(),P=pk();
 if(P){// Beyond the door: step out along the ray against the parkour boxes and height maps (cheap, every frame).
  let near=Infinity;const eye=camera.position.y;for(let k=.3;k<=len+.3;k+=.3){const qx=camera.position.x+dir.x*k,qz=camera.position.z+dir.z*k,qy=eye+dir.y*k;if(P.solid(qx,qz,qy-1.2,qy+.25,.15)){near=k;break;}}thirdCheck.near=near;}
 else if(t-thirdCheck.at>100){thirdCheck.at=t;thirdCheck.near=cameraBlock(camera.position.clone(),dir,Math.max(3.6,len+.3));}
 // Pull in fast, ease back out.
 // Clamped: an open ray reports Infinity, and Infinity-Infinity left room NaN for good, so the camera stopped pulling in.
 {const near=Math.min(thirdCheck.near,9);thirdCheck.room+=((near-.3)-thirdCheck.room)*(near-.3<thirdCheck.room?1:1-Math.exp(-4*dt));if(!Number.isFinite(thirdCheck.room))thirdCheck.room=9;}
 if(thirdCheck.room<len)offset.setLength(Math.max(.2,thirdCheck.room));
 // Too tight behind you (a wall at your back, a speaker, a doorway): ease towards first person rather than put the
 // camera inside your own head, and back out as soon as there is room.
 thirdCheck.close+=((T.MathUtils.smoothstep(thirdCheck.room,.95,1.6))-thirdCheck.close)*(1-Math.exp(-(thirdCheck.room<.95?14:5)*dt));
 if(thirdCheck.close<.999){/* below .6 the head is folded away (first person): a camera left a hand's width behind the eyes would sit inside your own neck and shoulders, so it goes all the way to the eyes */offset.multiplyScalar(thirdCheck.close*T.MathUtils.smoothstep(thirdCheck.close,.56,.62));if(!playerBail?.active)playerBody?.third?.(thirdCheck.close>.6?thirdK*thirdCheck.close:0);/* your head never fills the lens */requestDraw();}
 // ...and inside the walkable world (the sky wall at the door is too big for the wall check).
 for(const k of [1,.75,.5,.3,0]){const want=camera.position.clone().addScaledVector(offset,k),kept=garden.constrain(want.clone(),camera.position.clone());if(k===0||kept.distanceTo(want)<.05||Math.hypot(kept.x-camera.position.x,kept.z-camera.position.z)>.4){offset.x=kept.x-camera.position.x;offset.z=kept.z-camera.position.z;break;}}
 camera.position.add(offset);
 // Look down the landing line in the unarmed chase view. Keep weapon sight lines untouched.
 const action=movement.traversal()?.kind;
 const focus=!reduced&&!(combat?.ads?.()>.01)&&!fistsEngaged()&&performance.now()-lastTrigger>600&&expeditionPrefs()?.cameraEffects!==false;
 // Keep the runner's hips in frame when the camera rises above a drop or a wall.
 const activeMove=['wallrun','climb','roll','vault','wallclimb','hang','scramble'].includes(action);
 runCam.follow=(runCam.follow||0)+((focus&&activeMove?1:0)-(runCam.follow||0))*(1-Math.exp(-15*dt));
 if(focus&&runCam.follow>.001){
  const hips=playerBody?.model?.()?.byName?.root;
  const center=hips?hips.getWorldPosition(new T.Vector3()):targetPosition.clone().add(new T.Vector3(0,-.95,0));
  center.sub(camera.position).applyQuaternion(camera.quaternion.clone().invert());
  const pitch=T.MathUtils.clamp(Math.atan2(center.y,-center.z),-.68,0);
  camera.rotateX(pitch*runCam.follow*thirdK*thirdCheck.close);
 }
 thirdOffset={offset,at:camera.position.clone()};
 if(t-(thirdCheck.lensAt||0)>100){thirdCheck.lensAt=t;fadeLensBlockers(thirdK>.5&&thirdCheck.close>.5,Math.max(1,offset.length()-.7));/* everything nearer the lens than you */}
}
function removeThird(){if(thirdOffset&&camera.position.equals(thirdOffset.at))camera.position.sub(thirdOffset.offset);thirdOffset=null;if(fovShift){if(camera.fov===fovApplied){camera.fov-=fovShift;camera.updateProjectionMatrix();}fovShift=0;}}
// Field of view setting: an offset on whatever the walking view uses (70°), added just for drawing.
let fovShift=0,fovApplied=0;function applyFovSetting(){if(state.view!=='free'||followResident)return;const ep=expeditionPrefs(),want=ep?ep[thirdOn?'thirdFov':'firstFov']-60:(window.edenSettings?.get('fov')??70)-70;if(!want)return;fovShift=want;camera.fov+=want;fovApplied=camera.fov;camera.updateProjectionMatrix();}
// On foot (mouse locked or in the match) the wheel moves between first and third person.
document.addEventListener('wheel',e=>{if(!state.ready||combat?.armed()||modalOpen()||e.target!==renderer.domElement&&!lookLocked)return;if(!lookLocked&&!battle?.active())return;e.preventDefault();const dy=e.deltaMode===1?e.deltaY*33:e.deltaY;if(Math.abs(dy)<4)return;setThird(dy>0);},{passive:false});
// Fist fights with the Violet Trickster (fist-combat.js, jester-moves.js, ragdoll.js). Online brawling between visitors
// stays with player-body.js and the server, so the fists are not wired to the shared room.
const groundPoint=new T.Vector3();
fists=window.createFistCombat?.({T,scene,camera,residents,reduced,stage,requestDraw,
 getPlayer:()=>state.ready&&!expedition?.active()?{position:targetPosition.clone(),forward:targetAim.clone().sub(targetPosition),crouch:movement.crouchAmount>.5,speed:Math.hypot(walkVelocity.x,walkVelocity.z)}:null,museum:()=>museum?.doorway,
 blocked:position=>obstacle(position)||garden.skybox.blocks(position,position),
 groundHeight:(x,z)=>groundHeight(groundPoint.set(x,0,z)),
 knockPlayer:shove,canAct:fistsReady,hitStop,
 // A soft pull of the view towards a point: k of the way, keeping how far up or down you look. Nothing inside 6 degrees.
 turnTo(x,z,k){const dx=targetAim.x-targetPosition.x,dz=targetAim.z-targetPosition.z,from=Math.atan2(dx,dz),to=Math.atan2(x-targetPosition.x,z-targetPosition.z),off=Math.atan2(Math.sin(to-from),Math.cos(to-from));if(Math.abs(off)<.1)return;const a=from+(off-Math.sign(off)*.1)*k,d=Math.hypot(dx,dz);targetAim.x=targetPosition.x+Math.sin(a)*d;targetAim.z=targetPosition.z+Math.cos(a)*d;requestDraw();}});
// The garden's mystery and extras (eden-secrets.js, eden-extras.js) and its synthesised ambience.
ambience=window.createEdenAmbience?.({reduced});
const addPickable=mesh=>{if(!pickables.includes(mesh))pickables.push(mesh);};
const playerView=()=>state.ready&&!expedition?.active()?{position:targetPosition.clone(),forward:targetAim.clone().sub(targetPosition)}:null;
try{
 secrets=window.createEdenSecrets?.({T,scene,camera,renderer,garden,combat:fists,reduced,stage,getPlayer:playerView,requestDraw,canAct:()=>state.ready&&!modalOpen(),addPickable,shared:multiplayer});
 if(secrets)extras=window.createEdenExtras?.({T,scene,camera,garden,combat:fists,secrets,collection,reduced,stage,getPlayer:playerView,inspectGarment:index=>inspect('front',index),expeditionActive:()=>!!expedition?.active()||!!battle?.active(),ambience,requestDraw,addPickable,shared:multiplayer});
}catch(error){console.warn('Garden secrets unavailable',error);}
function correctExpeditionPose(p){if(playerBail?.active){const current=playerBail.pose();if(!current||!['x','y','z'].every(k=>Number.isFinite(p[k])))return;const delta=new T.Vector3(p.x-current.x,p.y-current.y,p.z-current.z);if(delta.length()>7.9)delta.setLength(7.9);if(playerBail.correct?.({position:[current.x+delta.x,current.y+delta.y,current.z+delta.z]})){const shift=playerBail.cameraTarget.clone().sub(targetPosition);targetPosition.add(shift);targetAim.add(shift);}else $('night-event').textContent='Synchronizing physical position…';requestDraw();return;}playerBail?.cancel();movement.cancelTraversal();motion.reset();parkour?.reset();freeView();targetPosition.set(p.x,1.75+(p.y||0),p.z);targetAim.set(p.x+Math.sin(p.yaw)*5,1.75+(p.y||0),p.z+Math.cos(p.yaw)*5);requestDraw();}
expedition=window.createExpedition({getCharacter:()=>playerBody?.getAppearance(),T,scene,camera,garden,entryUrl:'/expedition.html',correct:correctExpeditionPose,layout:window.nightLayout,preferences:()=>expeditionPreferences?.get(),getPose:()=>state.ready?{x:targetPosition.x,y:targetPosition.y-1.75,z:targetPosition.z,...(playerBail?.active?playerBail.pose():{}),yaw:Math.atan2(targetAim.x-targetPosition.x,targetAim.z-targetPosition.z),pitch:Math.atan2(targetAim.y-targetPosition.y,Math.hypot(targetAim.x-targetPosition.x,targetAim.z-targetPosition.z)),mode:playerBail?.active?'ragdoll':movement.state(),movement:playerBail?.active?'ragdoll':movement.state(),vy:playerBail?.active?playerBail.pose()?.vy:motion.inspect().velocity}:null,place(x,z,lx=x,lz=z-5,y=0){playerBail?.cancel();movement.cancelTraversal();motion.reset();parkour?.reset();freeView();targetPosition.set(x,1.75+y,z);targetAim.set(lx,1.75+y,lz);camera.position.copy(targetPosition);aim.copy(targetAim);camera.fov=60;camera.updateProjectionMatrix();camera.lookAt(aim);requestDraw();},stopMoving(){keys.clear();movement.crouchHeld=false;drag=null;},requestDraw,returnHome:()=>go('spawn',true),onAction(action){if(action==='flare')playerBody?.anim?.('pistolShoot',{fade:.04,mask:'upper',arms:true});else if(action==='reload')playerBody?.anim?.('pistolReload',{fade:.1,mask:'upper',arms:true,speed:(window.GardenAnim?.duration?.('pistolReload')||1.5)/1.5});else playerBody?.stopAnim?.('pistolReload',.08);}});
// City life (city-life.js) runs beside the open match (Beyond Eden is always one) and rests during an expedition; its
// explosions shake the camera when they are close.
// Getting into and out of a car in Nu Apple (E, or the prompt button on touch screens): city-life.js drives it and
// supplies the chase camera; here the walking body, the weapon and third person step aside.
function toggleCar(){const city=garden.city;if(!city||!state.ready||modalOpen()||expedition?.active()||battle?.dead?.())return false;const r=city.toggleDrive(targetPosition);if(!r)return false;
 if(r.enter){if(combat?.armed?.())combat.holster?.();movement.cancelTraversal?.();motion.reset();walkVelocity.set(0,0,0);}else carExit(r);requestDraw();return true;}
function carExit(s){motion.reset();walkVelocity.set(0,0,0);freeView();targetPosition.set(s.x,1.75+groundHeight(new T.Vector3(s.x,0,s.z)),s.z);targetAim.set(s.lx,targetPosition.y,s.lz);camera.position.copy(targetPosition);aim.copy(targetAim);requestDraw();}
window.cityLifeHost={knockDown:()=>window.edenSettings?.get?.('crowdKnock')!==false,enabled:()=>!expedition?.active?.(),player:()=>targetPosition,speed:()=>Math.hypot(walkVelocity.x,walkVelocity.z),shoulder:(hard,nx,nz)=>{const f=targetAim.clone().sub(targetPosition),side=Math.sign(-f.z*-nx+f.x*-nz)||1;walkVelocity.multiplyScalar(hard?.7:.88);sway.bump(hard?.45:.18,side);requestDraw();},keys:()=>keys,appearance:()=>playerBody?.getAppearance?.()||null,hurt:(n,from)=>battle?.hurtPlayer?.(n,from),dead:()=>!!battle?.dead?.(),touch:()=>matchMedia('(pointer: coarse)').matches,toggleCar,eject:s=>{carExit(s);sway.bump(1.6,Math.random()<.5?-1:1);},shake:(at,k=1)=>{const d=at.distanceTo(targetPosition);if(d<45)sway.bump(k*(1-d/45),0);}};
combat=window.createCombat?.({T,scene,camera,renderer,stage,sky:garden.sky,fill,reduced,mobile:mobileDevice,requestDraw,aimTargets:()=>battle?.aimTargets?.()||[],thirdPerson:()=>thirdK,worldHands:()=>worldHandsTarget(),setThird,lunge:shove,viewLight,overlayed:()=>post.overlays,
 groundAt:(x,z,from)=>worlds?.world()==='beyond'&&garden.nightBuilt()?makeParkour().floorAt(x,z,from):null,
 onAction(action,weapon,duration){const B=playerBody;if(!B)return;if(action==='holster'){B.stopAnim('pistolReload',.12);return;}const id=action==='shoot'?'pistolShoot':action==='reload'?'pistolReload':action==='swing'?'swingA':action==='throw'?'throw':action==='punch'?'push':null;if(id)B.anim(id,{fade:.12,mask:'upper',arms:true,weight:.8,speed:duration?(window.GardenAnim?.duration(id)||duration)/duration:1});},
 // Eden is a safe zone: weapons come out only beyond the hidden door (the open match and the firing range).
 canAct:()=>state.ready&&!garden.city?.driving?.()&&!modalOpen()&&!expedition?.active()&&!arena?.active()&&!pockets?.inside(camera.position)&&targetPosition.z<garden.road.door&&(battle?.canAct()??true),
 shotHook:(...a)=>{const h=horror?.shotHook?.(...a);if(h)return h;const b=battle?.shotHook(...a)||null,c=garden.city?.shotHook(...a)||null;/* the nearer of a match fighter and a city citizen takes the bullet; a far Nu Apple passer-by only if nearer still */const n=b&&c?((c.distance??Infinity)<(b.distance??Infinity)?c:b):b||c;return nuApple?.shotHook?.(a[0],a[1],n?n.distance:a[2],a[3]||{})||n;},heldStrike:(...a)=>battle?.heldStrike?.(...a),lensDrop:()=>sway.lensDrop(),holding:()=>!!battle?.hold?.(),onExplosion:(...a)=>{battle?.onExplosion(...a);garden.city?.onExplosion(...a);},
 // City life (city-life.js): bullets on the street's cars dent, smoke and set them alight.
 onImpact:(...a)=>garden.city?.onImpact(...a),
 // The range is on the brick road beyond the door, where night falls: keep it in daylight while it is in use.
 onRange(on){if(on)garden.district;garden.nightRoad?.setOverride(on?0:null);},
 getLook(){const d=targetAim.clone().sub(targetPosition).normalize();return {yaw:Math.atan2(d.x,-d.z),pitch:Math.asin(T.MathUtils.clamp(d.y,-1,1))};},
 setLook(yaw,pitch){freeView();targetAim.copy(targetPosition).add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));},
 placePlayer(x,z,lx,lz){if(expedition?.active())expedition.leave();followResident=null;stage.classList.remove('resident-view');motion.reset();walkVelocity.set(0,0,0);freeView();targetPosition.set(x,1.75+groundHeight(new T.Vector3(x,0,z)),z);targetAim.set(lx,targetPosition.y,lz);camera.position.copy(targetPosition);aim.copy(targetAim);camera.fov=70;camera.updateProjectionMatrix();camera.lookAt(aim);requestDraw();},
 movement:()=>({sprinting:sprintNow,airborne:motion.inspect().airborne,crouch:movement.crouchAmount||0,slide:movement.slide?.kind==='slide'?1:0,momentum:movement.momentum?.()||0,move:movement.traversal?.()?.kind||null}),cancelSprint(){if(sprintNow)sprintCut=true;},
 // Body camera (Beyond Eden): the weapon aims freely inside the frame; a shot clips the picture for a moment.
 freeAim:()=>bodycam.aim()&&bodycam.active(),onMuzzleFlash(id){if(bodycam.active())post.flash(id==='pump'||id==='sniper'||id==='rocket'?1:id==='rifle'?.85:.7);},
 keepLock:()=>matchMedia('(pointer: fine)').matches,
 hitStop
});
// No expeditions while a battle is on: its gate, its entry screen and the Attendant stay out of the arena.
{const openNight=$('night-launch').onclick;$('night-launch').onclick=event=>{if(battle?.active())battle.suspend();combat?.leaveRange?.();openNight?.(event);};}
battle=window.createBattleArena?.({parkour:()=>pk(),T,scene,camera,combat,garden,playerAnchor:()=>garden.city?.driving?.()?garden.city.anchor():targetPosition,/* at the wheel you are in the car, not at the chase camera */hitStop:ms=>hitStop(ms),
 movement:()=>({airborne:motion.inspect().airborne,momentum:movement.momentum(),velocity:walkVelocity,crouched:movement.crouchAmount>.5}),
 playerModel:()=>playerBody?.model?.()||null,playerVelocity:()=>walkVelocity,
 // Stealth takedown (battle-arena.js): out to third person for the grab, the body on the assassin clip at the arena's
 // clock, the player carried along its authored path facing the victim's way; back to the previous view after.
 onTakedown(stage,info={}){
  cine?.takedown(stage,info);
  if(stage==='start'){takedownView={third:thirdOn,layer:playerBody?.anim?.('stealthAssassin',{fade:.18,speed:0,start:info.start,mask:'full',arms:true,hold:true})||null};lastThirdToggle=0;setThird(true);}
  else if(stage==='step'){targetPosition.x=info.x;targetPosition.z=info.z;walkVelocity.set(0,0,0);targetAim.set(info.x+Math.sin(info.yaw)*5,targetPosition.y-.35,info.z+Math.cos(info.yaw)*5);if(takedownView?.layer)takedownView.layer.t=info.time;}
  else{playerBody?.model?.()?.motion?.stop?.('stealthAssassin',.25);const back=takedownView&&!takedownView.third;takedownView=null;walkVelocity.set(0,0,0);
   // Stay out behind the body while it lets go, then back to the eyes (unless another takedown has started).
   if(back)setTimeout(()=>{if(!takedownView){lastThirdToggle=0;setThird(false);}},350);}
  requestDraw();},
 onKill(at,from){if(cine?.kill(at,from))requestDraw();},
 onPlayerAction(id){playerBody?.anim?.(id,{fade:.16,mask:'upper',arms:true,weight:.65,speed:1.4});},
 // Ground hold (battle-arena.js): settle onto the one you tackled, crouched over them; each blow is an IK punch at
 // their head (character-motion.js punch) with a jolt through the view, the axe finisher a full swing.
 mount:shove,
 onHold(on){movement.crouchHeld=!!on;if(on){walkVelocity.set(0,0,0);sway.bump(.6,0);hitStop(40);}requestDraw();},
 onHoldStrike({kind,point,hand=1,killed=false}){
  if(kind==='punch'){playerBody?.strikeAt?.(point);sway.bump(.25,hand);}
  else if(kind==='punchLand'){sway.bump(killed?1:.55,-hand);}
  else if(kind==='axe'){playerBody?.anim?.('swingA',{fade:.06,mask:'upper',arms:true,weight:.9,speed:1.2});sway.bump(.4,0);}
  else if(kind==='axeLand'){sway.bump(1.4,0);footsteps?.land(surfaceAt(targetPosition),1);}
  requestDraw();},
 onRunTackle(){sway.bump(.7,0);hitStop(45);playerBody?.anim?.('push',{fade:.12,loop:false,speed:2.2,mask:'upper',weight:.7});walkVelocity.multiplyScalar(.7);requestDraw();},
 onMomentumLanding(){sway.bump(.85,0);hitStop(65);playerBody?.anim?.('jumpLand',{fade:.05,speed:2});footsteps?.land(surfaceAt(targetPosition),.9);requestDraw();},
 terrainY:(x,z)=>groundHeight(new T.Vector3(x,0,z)),layout:window.nightLayout,requestDraw,hudHost:stage.parentElement,
 placePlayer(x,z,lx,lz){try{const mo=playerBody?.model?.()?.motion;if(mo?.downAmount?.()>0)mo.revive?.();}catch{}lastHurtDir=null;followResident=null;stage.classList.remove('resident-view');motion.reset();walkVelocity.set(0,0,0);freeView();targetPosition.set(x,1.75+groundHeight(new T.Vector3(x,0,z)),z);targetAim.set(lx,targetPosition.y,lz);camera.position.copy(targetPosition);aim.copy(targetAim);camera.fov=70;camera.updateProjectionMatrix();camera.lookAt(aim);requestDraw();},
 setNight(v){if(v!=null)garden.district;garden.nightRoad?.setOverride(v);},
 onDeath(){sway.bump(1.5,Math.random()<.5?-1:1);hitStop(160);if(!playerBody?.downed?.())fallDown(lastHurtDir||new T.Vector3().subVectors(targetPosition,targetAim).setY(0),2.2,{stay:true});requestDraw();},
 dodging:()=>movement.slide?.kind==='dash'||!!movement.dive||!!movement.vault,
 onGuardBroken(){sway.bump(1.1,Math.random()<.5?-1:1);playerBody?.anim?.('hitChest',{fade:.05,mask:'upper'});requestDraw();},
 // You were hit (battle-arena.js): the head is knocked away from the blow, the body takes it, and it shoves you a little.
 // The view punch is roll and a lens shove only (camera-sway.js punch), so the aim stays where you left it.
 onPlayerHurt(dir,amount,info={}){
  const f=new T.Vector3().subVectors(targetAim,targetPosition).setY(0);if(f.lengthSq()<1e-6)f.set(0,0,-1);f.normalize();const r=new T.Vector3().crossVectors(f,new T.Vector3(0,1,0));
  const d=dir&&dir.lengthSq()>1e-6?dir.clone().setY(0).normalize():null,k=Math.min(2,Math.max(.3,.25+amount/32))*(info.head?1.25:1);
  let side=d?-d.dot(r):(Math.random()<.5?-1:1)*.6,back=d?-d.dot(f):.4;if(Math.abs(side)<.25)side=(side<0?-1:1)*.25; // a blow from dead ahead still tips the head a little
  sway.punch?.(k,side,info.fall?0:back);
  const now=performance.now();if(d)lastHurtDir=d.clone();
  if(d&&!info.fall){playerBody?.model?.()?.motion?.hit?.(d,Math.min(1.6,.5+amount/40),{zone:info.head?'head':'chest',fall:false});
   if(now-(hurtAnimAt||0)>450&&!playerBody?.downed?.()){hurtAnimAt=now;playerBody?.anim?.(info.head?'hitHead':'hitChest',{fade:.04,mask:'upper',weight:Math.min(.85,.35+amount/60),speed:1.25});}
   if(!info.blast)walkVelocity.addScaledVector(d,Math.min(info.melee?3.2:2,amount*(info.melee?.09:.05)));}
  if(!combat?.armed?.()&&amount>=18)hitStop(Math.min(120,36+amount*1.6));
  requestDraw();},
 // A blast: far from it you are shoved and stagger with your feet on the ground; close in it takes you off your feet.
 onBlastLaunch(vel,near=1){
  if(!(vel.y>0)){walkVelocity.x+=vel.x*.9;walkVelocity.z+=vel.z*.9;sway.bump(.5+near,Math.random()<.5?-1:1);playerBody?.anim?.('hitChest',{fade:.05,mask:'upper',weight:.8});hitStop(40);requestDraw();return;}
  // Off your feet: the body goes down as a ragdoll and the view goes with its head (player-body.js), then it gets up
  // where it came to rest. With camera effects off or reduced motion you are thrown upright as before.
  if(fallDown(vel,1,{launch:vel})){sway.bump(1.2,Math.random()<.5?-1:1);hitStop(60);requestDraw();return;}
  if(movement.launch?.(vel)){sway.bump(1.8,Math.random()<.5?-1:1);hitStop(60);requestDraw();}},onTackled(dir){playerBody?.anim?.('knockback',{fade:.05});movement.proneT=1;movement.slide=null;movement.dive=null;walkVelocity.copy(dir).setY(0).multiplyScalar(4.5);sway.bump(1.4,Math.random()<.5?-1:1);hitStop(90);footsteps?.land(surfaceAt(targetPosition),1);requestDraw();},
 onPagesComplete(fresh){garden.pyramid.setPages(8);if(fresh)worlds?.card('THE OFFICE IS OPEN','ALL EIGHT PAGES ARE IN · FOLLOW THE BRICK ROAD TO THE PYRAMID','EIGHT PAGES',3600);},
 onSoul(on){document.body.classList.toggle('soul-taken',!!on);requestDraw();},
 // The gathering in the pyramid after the eight pages (battle-arena.js + horror-chapter.js).
 card:(title,sub,kicker,ms)=>worlds?.card(title,sub,kicker,ms),
 onBetray(){horror?.startShowdown?.();},
 onHallKill(at){horror?.dropKey?.(at);},
 onImpact(at,k=1){const d=at.distanceTo(targetPosition);if(d<30){sway.bump(k*(1-d/30),0);const p=at.clone();puff(p,8,1.6,'stone');}},
 onExit(){go('spawn');},
 openShop(){document.exitPointerLock?.();shop.open?.();}
});
// Phones and tablets: on-screen stick, look pad and buttons while playing (touch-controls.js).
// The horror chapter after the eight pages (horror-chapter.js): the office, the showdown, keys, the cube's lab.
const horror=window.createHorrorChapter?.({T,scene,camera,garden,pockets,worlds:()=>worlds,battle:()=>battle,playerBody,requestDraw,
 onKey:()=>battle?.hallKey?.(),onGreed:()=>battle?.hallGreed?.(),onShowdown:()=>battle?.betray?.('crowd'),thirdPerson:on=>{lastThirdToggle=0;setThird(!!on);}});
const touch=window.createTouchControls?.({host:stage.parentElement,combat:()=>combat,third:()=>{lastThirdToggle=0;setThird(!thirdOn);},armed:()=>!!combat?.armed(),expedition:()=>!!expedition?.active(),
 arena:()=>!!battle?.active()||!!combat?.inRange?.(),/* the range plays on Nu Apple's phone layout */rack:()=>combat?.inRange?.()&&!battle?.active()?[1,2,5,6,7,8]:null,
 leave(){if(battle?.active())return battle.exit();combat?.leaveRange?.();combat?.holster?.();go('spawn',true);},settings:()=>play?.openSettings?.(),
 visible:()=>state.ready&&state.view==='free'&&!modalOpen()&&!worlds?.loading()&&!arena?.active()&&(!!expedition?.active()||!!battle?.active()||!!combat?.armed()),
 look(dx,dy){if(garden.city?.driving?.()){garden.city.driveLookBy(dx*.006);return;}if(combat?.armed()){combat.touchLook(dx,dy);return;}const d=targetAim.clone().sub(targetPosition).normalize(),sens=.0042*(expeditionPrefs()?.[thirdOn?'thirdSensitivity':'firstSensitivity']??window.edenSettings?.get('sens')??1),yaw=Math.atan2(d.x,-d.z)+dx*sens,pitch=T.MathUtils.clamp(Math.asin(T.MathUtils.clamp(d.y,-1,1))-dy*sens*(window.edenSettings?.get('invertY')?-1:1),-1.35,1.35);freeView();targetAim.copy(targetPosition).add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));requestDraw();}});
// Game controllers (gamepad-input.js): the buttons press the keyboard's keys; the sticks move and look.
function stickLook(dx,dy){if(garden.city?.driving?.()){garden.city.driveLookBy(dx*.006);return;}if(combat?.armed()){combat.touchLook(dx,dy);return;}const d=targetAim.clone().sub(targetPosition).normalize(),sens=.0042*(expeditionPrefs()?.[thirdOn?'thirdSensitivity':'firstSensitivity']??window.edenSettings?.get('sens')??1),yaw=Math.atan2(d.x,-d.z)+dx*sens,pitch=T.MathUtils.clamp(Math.asin(T.MathUtils.clamp(d.y,-1,1))-dy*sens*(window.edenSettings?.get('invertY')?-1:1),-1.35,1.35);freeView();targetAim.copy(targetPosition).add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));requestDraw();}
edenPad=window.createGamepadInput?.({ready:()=>state.ready&&!modalOpen(),look:stickLook,
 key:(k,down)=>{const code=k===' '?'Space':/^\d$/.test(k)?'Digit'+k:k.length===1?'Key'+k.toUpperCase():k==='Shift'?'ShiftLeft':k;document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:k,code,bubbles:true}));if(down)freeView();requestDraw();},
 fire:on=>{if(on&&!combat?.armed?.())return;combat?.touchFire?.(on);},aim:on=>{if(combat?.armed?.())combat.zoom?.(on?1:0);},third:()=>{lastThirdToggle=0;setThird(!thirdOn);}})||null;window.edenPad=edenPad;
const edenMobile=window.createEdenMobile?.({host:stage.parentElement,ready:()=>state.ready,
 active:()=>(worlds?.world()??'eden')==='eden'&&!expedition?.active()&&!battle?.active()&&!combat?.armed()&&!arena?.active(),
 blocked:()=>modalOpen()||worlds?.loading()||!$('social-panel').hidden,
 move:(key,pressed)=>setMovement(key,pressed,'touch'),jump(pressed=true){if(pressed)freeView();setMovement('space',pressed);return pressed?()=>setMovement('space',false):undefined;},jumpUp(){setMovement('space',false);},
 crouch(held){if(held){parkour?.crouchPressed();freeView();movement.crouchHeld=true;movement.startSlide();}else movement.crouchHeld=false;if(state.ready)requestDraw();},
 view(){freeView();lastThirdToggle=0;setThird(!thirdOn);},isThird:()=>thirdOn,tap:event=>(museumFall?.near()&&museumFall.open())||horror?.interact?.()||interactWithScene(event),
 stop(){keys.clear();walkVelocity.set(0,0,0);movement.crouchHeld=false;drag=null;if(state.ready)requestDraw();},
 look(dx,dy){if(garden.city?.driving?.()){garden.city.driveLookBy(dx*.006);return;}const d=targetAim.clone().sub(targetPosition).normalize(),sens=.0034*(window.edenSettings?.get('sens')??1),yaw=Math.atan2(d.x,-d.z)+dx*sens,pitch=T.MathUtils.clamp(Math.asin(T.MathUtils.clamp(d.y,-1,1))-dy*sens*(window.edenSettings?.get('invertY')?-1:1),-1.35,1.35);freeView();targetAim.copy(targetPosition).add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));requestDraw();}
});
// Phones: parkour context buttons (parkour-touch.js) for the fine moves (climb down, kick off, let go, hang from an
// edge), shown only in the state they belong to and only while one of the touch layers is playing.
const edgeProbe=new T.Vector3();
function roofEdge(){const P=pk();if(!P||P.inspect().state||motion.inspect().airborne)return false;const feet=targetPosition.y-1.75;if(feet-groundHeight(edgeProbe.set(targetPosition.x,0,targetPosition.z))<2.5)return false;
 const a=targetAim.clone().sub(targetPosition);a.y=0;const v=Math.hypot(walkVelocity.x,walkVelocity.z),dirs=[];if(a.lengthSq()>1e-6)dirs.push(a.normalize());if(v>.5)dirs.push(new T.Vector3(walkVelocity.x/v,0,walkVelocity.z/v));
 for(const d of dirs)for(const r of [.8,1.4])if(P.floorAt(targetPosition.x+d.x*r,targetPosition.z+d.z*r,feet+.3)<feet-1.5)return true;return false;}
const parkourTouch=window.createParkourTouch?.({host:()=>touch?.inspect?.().shown?touch.element:edenMobile?.inspect?.().playing?document.getElementById('eden-mobile-hud'):null,/* inside the touch layer that plays */
 shown:()=>state.ready&&parkourOn()&&!modalOpen()&&(!!touch?.inspect?.().shown||!!edenMobile?.inspect?.().playing),
 read:()=>({state:pk()?.inspect().state||null,edge:roofEdge()}),
 key:(k,down)=>{setMovement(k,down,'touch');if(down)freeView();},
 crouch(held){if(held){parkour?.crouchPressed();freeView();movement.crouchHeld=true;movement.startSlide();}else movement.crouchHeld=false;if(state.ready)requestDraw();}})||null;
$('night-dialog').addEventListener('close',()=>{if(expedition.active()&&expedition.canMove()&&!modalOpen())renderer.domElement.focus({preventScroll:true});});
// PLAY gathers every game in one menu (play-menu.js); the old launch buttons stay as the triggers but leave the footer.
for(const b of [nightLaunch,rangeLaunch,battleLaunch,arenaLaunch])b.classList.add('play-moved');
function goToJester(wait=0){
 const ring=extras?.fightNight,root=residents.get('violet-trickster')?.root;
 // He may still be on his way (his model loads after the garden): wait for him instead of doing nothing.
 if(!root||!state.ready){if(wait===0)secrets?.notify?.('The Trickster is getting into his bells…');if(wait<60)setTimeout(()=>goToJester(wait+1),250);else secrets?.notify?.('The Trickster could not make it. Please try again.');return;}
 go('spawn',true);
 // Fight Night at the theatre (eden-extras.js): he is brought to you, squared up, and the bell goes when you have landed.
 if(ring){window.breakThyRuleShowroom.teleport(ring.x,ring.z,ring.yaw);setTimeout(()=>{if(!ring.on)ring.start();},900);}
 else{const p=root.position,away=new T.Vector3(0,0,2.4).applyAxisAngle(new T.Vector3(0,1,0),root.rotation.y);window.breakThyRuleShowroom.teleport(p.x+away.x,p.z+away.z,Math.atan2(-away.x,-away.z));}
}
const play=window.createPlayMenu?.({nav:document.querySelector('.view-nav'),after:$('amphitheater-view'),stage,
 graphics:{levels:Object.entries(GRAPHICS).map(([id,q])=>({id,label:q.label})),get:()=>graphics,set:setGraphics},
 onOpen(){keys.clear();walkVelocity.set(0,0,0);if(document.pointerLockElement)document.exitPointerLock();},onClose:requestDraw,
 context:()=>battle?.active()?'battle':arena?.active()?'arena':expedition?.active()?'expedition':combat?.armed()||combat?.inRange()?'armed':fistsEngaged()?'fists':'walk',
 items:[
  {id:'character',title:'CREATE YOUR CHARACTER',text:'Make your own person: body, face, hair and clothes. You wear them in the games.',keys:'',available:()=>!!document.getElementById('character-launcher'),run:()=>document.getElementById('character-launcher')?.click()},
  {id:'parkour',title:'PARKOUR PRACTICE',text:'West garden · Vault the low rail, climb the stone block or sprint beside the striped wall.',keys:'SHIFT + W TO RUN · SPACE TO TRAVERSE · C BEFORE LANDING TO ROLL',available:()=>!battle?.active()&&!hoops?.playing()&&!arena?.active()&&!expedition?.active(),run:openPractice},
  {id:'battle',title:'NU APPLE',text:'Open Match: pistols, bots and rooftop parkour. Find eight pages and discover what waits beyond the pyramid.',keys:mobileDevice?'TOUCH TO AIM & FIRE · DRAG OUTSIDE THE STICK TO SPRINT':'F INTERACT · EIGHT PAGES · OPEN MATCH',
   run(){battleLaunch.click();play?.hint('battle','RECOVER EIGHT PAGES · FOLLOW THE ROAD TO THE OFFICE · WALK BACK THROUGH THE DOOR TO RETURN TO EDEN');}},
  {id:'hoops',title:'THE ORCHARD COURT',text:'Pickup basketball in the garden, 2v2 or 3v3. Break ankles, hit your timing, first to eleven.',keys:mobileDevice?'STICK TO MOVE · HOLD AND LET GO TO SHOOT':'W A S D · HOLD SPACE TO SHOOT · E PASS · Q CROSSOVER',available:()=>!!hoops,run:()=>hoops?.open()},
  {id:'expedition',title:'BEYOND EDEN',text:'The solo hunt at night: ring the Moon Temple bell, recover eight pages and reach the pyramid. Three defensive flares buy time.',keys:'E INTERACT · F FLASHLIGHT · G FLARE',run:()=>nightLaunch.click()},
  {id:'dimintorman',title:'DimintorMan',text:'You and him, alone in a dead city with one torch. Find eight pages, then break into the Moon Temple before he takes you.',keys:'OPENS ITS OWN PAGE',run:()=>{location.href='/open-world.html?hunt=1';}},
  {id:'breakline',title:'BREAKLINE',text:'Four against four with bots. One life a round, shields that don\'t come back, a neutral flag. First to five rounds.',keys:'OPENS ITS OWN PAGE',run:()=>{location.href='/breakline.html';}},
  {id:'cowninja',title:'COWNinja',text:'Sneak into a slaughterhouse at night, free the cows, ride one and lead the whole herd out to safety.',keys:'OPENS ITS OWN PAGE',run:()=>{location.href='/cowninja.html';}},
  {id:'one-world',title:'THE ONE WORLD',text:'One world everybody watches together, live. It began with a single fire and never stops growing. Then enter your own world, and be the god of a small village.',keys:'OPENS ITS OWN PAGE',run:()=>{location.href='/one-world.html';}},
  {id:'arena',online:true,title:'ONLINE ARENA',text:'Swords and crossbows against other visitors.',keys:'1 / 2 WEAPONS · TAB SCORES',available:()=>!!window.showroomDeployment?.realtime,note:'Online PvP with swords and crossbows. Opens when the live server is running.',run:()=>arenaLaunch.click()}
 ]});

// Basketball at the Orchard Court (hoops.js): nothing of it is loaded or drawn until somebody comes near or asks to play.
hoops=window.createHoops?.({T,scene,renderer,camera,requestDraw,mobile:mobileDevice,reduced,
 flora:()=>garden.flora,world:()=>expedition?.active()||pockets?.inside(targetPosition)?'elsewhere':worlds?.world?.()||'eden',position:()=>targetPosition,appearance:()=>playerBody?.getAppearance?.()||null,
 blocked:()=>modalOpen()||!!combat?.armed?.()||!!arena?.active()||!!followResident||!!garden.city?.driving?.(),
 stand(x,z,lx,lz){keys.clear();drag=null;motion.reset();walkVelocity.set(0,0,0);freeView();targetPosition.set(x,1.75,z);targetAim.set(lx,1.75,lz);camera.position.copy(targetPosition);aim.copy(targetAim);requestDraw();},
 start(){keys.clear();drag=null;walkVelocity.set(0,0,0);if(combat?.armed?.())combat.holster?.();if(document.pointerLockElement)document.exitPointerLock();},
 send:m=>!!multiplayer?.send?.(m),onLive:f=>multiplayer?.onLive?.(f),selfId:()=>multiplayer?.inspect?.()?.selfId||null,online:()=>!!multiplayer?.inspect?.()?.connected,cut:()=>post.cut?.(),surface:surfaceAt})||null;

window.btrPlayerVoice=()=>{try{return (playerBody?.getAppearance()?.sex??1)<.5?'f':'m';}catch{return 'm';}};
// showroom-start.html's cards for the games inside Eden: /showroom.html?play=nuapple|hoops|jester|range starts that game once Eden stands.
{const want=new URLSearchParams(location.search).get('play'),games={parkour:[()=>!worlds?.loading(),openPractice],character:[()=>document.getElementById('character-launcher'),()=>document.getElementById('character-launcher').click()],nuapple:[()=>battle,()=>battleLaunch.click()],hoops:[()=>hoops,()=>hoops.open()],jester:[()=>combat,()=>goToJester()],range:[()=>combat,()=>rangeLaunch.click()]},game=Object.hasOwn(games,want||'')&&games[want];
 if(game){let n=0;const t=setInterval(()=>{if(++n>360){clearInterval(t);return;}if(!state.ready||!game[0]())return;clearInterval(t);game[1]();},500);}}
window.breakThyRuleShowroom={openPractice,stridePose:()=>playerBody?.stridePose?.(),parkourTouch:()=>parkourTouch?.inspect?.()||null,feelPose:(settle=false)=>{if(settle){windupPose(1);balancePose(1);}return {windup:+windupK.toFixed(2),balance:+balanceK.toFixed(2),skim:pk()?.skim?.()||null,assistCues,assistOn:jumpAssistOn()};},playerModel:()=>playerBody?.model?.()||null,hoops:()=>hoops,museum:()=>museum,museumFall:()=>museumFall,garden:()=>garden,_player:()=>({targetPosition,targetAim,motion,walkVelocity,movement}),prewarm:()=>prewarm?.inspect(),perf:()=>perfHud?.report(),scene:()=>scene,renderer:()=>renderer,combat:()=>combat,battle:()=>battle,fists:()=>fists,fight:key=>fists?.key(key,true),teleport(x,z,yaw=Math.PI){if(!state.ready)return;freeView();motion.reset();walkVelocity.set(0,0,0);targetPosition.set(x,1.75+groundHeight(groundPoint.set(x,0,z)),z);targetAim.copy(targetPosition).add(new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)).multiplyScalar(5));camera.position.copy(targetPosition);aim.copy(targetAim);requestDraw();},go,inspect,showSide,focusResident,
 // camera placement for captures and checks: stand at (x,z) looking toward (lx,ly,lz)
 place(x,z,lx,lz,ly=1.75){if(expedition?.active())expedition.leave();motion.reset();walkVelocity.set(0,0,0);freeView();targetPosition.set(x,1.75,z);targetAim.set(lx,ly,lz);camera.position.copy(targetPosition);aim.copy(targetAim);camera.lookAt(aim);requestDraw();},
third:on=>{lastThirdToggle=0;return setThird(!!on);},cine:()=>cine,bodyAnim:()=>({...bodyAnim,playing:['slideLoop','jumpLoop','dash','roll','climbUp','getUp','wave','cheer','pkLeap','pkVault','pkClimb','pkScramble','pkHang','pkShimmyL','pkShimmyR','pkWallRun','pkWallRunR','pkRoll'].filter(id=>playerBody?.animPlaying?.(id))}),bodyClip:(id,o)=>playerBody?.anim?.(id,o),climbs:()=>garden.nightBuilt()?garden.district.climbs:[],horror:()=>horror,worlds:()=>worlds,story:()=>window.edenStory,parkour:()=>pk(),// Run the movement logic n steps of dt with keys held (and Space pressed on the first step), without drawing.
// Test hook: drop from h metres above the floor at (x, z), looking at (lx, lz).
dropAt:(x,z,h,lx,lz)=>{const floor=pk()?.floorAt(x,z)??groundHeight(new T.Vector3(x,0,z));walkVelocity.set(0,0,0);targetPosition.set(x,1.75+floor+h,z);targetAim.set(lx,targetPosition.y,lz);motion.set(h,0);camera.position.copy(targetPosition);aim.copy(targetAim);},sim:(n=30,dt=1/30,hold=[],jumpFirst=false,jumpAt=[],{holdC=false,crouchAt=[]}={})=>{for(const k of hold)keys.add(k);const hadC=movement.crouchHeld;if(holdC)movement.crouchHeld=true;for(let i=0;i<n;i++){if(crouchAt.includes(i))parkour?.crouchPressed();if((jumpFirst&&i===0)||jumpAt.includes(i))movement.jump();movement.updateJump(dt);if(movement.needsStep())movement.move(dt);movement.updateAir(dt,Math.hypot(walkVelocity.x,walkVelocity.z),motion.inspect().airborne);updateFeel(dt);}for(const k of hold)keys.delete(k);if(holdC)movement.crouchHeld=hadC;return {pos:targetPosition.toArray().map(v=>+v.toFixed(2)),feet:+(targetPosition.y-1.75).toFixed(2),pk:parkour?.inspect()};},
obstacleAt:(x,z)=>obstacle(new T.Vector3(x,0,z)),face:yaw=>{targetAim.copy(targetPosition).add(new T.Vector3(Math.sin(yaw),0,-Math.cos(yaw)).multiplyScalar(5));requestDraw();},vault:(x,z)=>movement.tryVault(new T.Vector3(x,0,z)),touch:()=>edenMobile?.inspect().enabled?edenMobile.inspect():touch?.inspect?.()||null,sprintTo:v=>{const f=targetAim.clone().sub(targetPosition).setY(0).normalize();walkVelocity.copy(f).multiplyScalar(v||7);},getState:()=>({...state,secrets:secrets?.inspect(),extras:extras?.inspect(),ambience:ambience?.inspect(),aim:targetAim.toArray().map(v=>+v.toFixed(3)),third:+thirdK.toFixed(2),parkour:parkour?.inspect()||null,feel:{mode:movement.state(),weaponShown:combat?.weaponShown?.()??false,lift:+(parkour?.lift()||0).toFixed(2),...movement.counts(),vault:!!movement.vault,dive:!!movement.dive,prone:+movement.proneT.toFixed(2),crouch:+movement.crouchAmount.toFixed(2),slide:movement.slide?.kind||null,fovKick:+fovKick.toFixed(1),lookLocked},combat:combat?.inspect(),fists:fists?.inspect(),position:camera.position.toArray(),arena:arena?.inspect(),movement:{...motion.inspect(),vy:motion.inspect().velocity,momentum:+(movement.momentum?.()||0).toFixed(3),chain:parkour?.chain?.()||0,velocity:walkVelocity.toArray().map(v=>+v.toFixed(3)),sway:sway.inspect(),sprinting:keys.has('shift'),speed:motion.speed(keys.has('shift'))},expedition:expedition?.inspect(),district:garden.nightBuilt()?garden.district.inspect():null,library:gardenLibrary?.inspect(),props:gardenProps?.inspect(),lighting:lighting.inspect(),post:post.inspect(),quality:quality.inspect(),residents:residents.inspect(),bail:playerBail?.inspect(),body:playerBody?.inspect(),amphitheater:amphitheater.inspect(),music:music.inspect(),racks:rails.length,garments:rackModels.size,rackTotal:collection.length,rackFailures:[...rackFailures],rackLoading,posters:posterMeshes.length,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,multiplayer:multiplayer?.inspect()})};
})();
