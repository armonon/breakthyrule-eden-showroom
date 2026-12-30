(()=>{var cm=Object.defineProperty;var zl=(n,e,t)=>()=>{if(t)throw t[0];try{return n&&(e=n(n=0)),e}catch(i){throw t=[i],i}};var lh=(n,e)=>{for(var t in e)cm(n,t,{get:e[t],enumerable:!0})};function L(n,e={},...t){let i=document.createElement(n);for(let[r,a]of Object.entries(e))a==null||a===!1||(r==="data"?Object.assign(i.dataset,a):r==="style"?i.style.cssText=a:r.startsWith("aria")||r==="role"||r==="for"||r==="inert"?i.setAttribute(r==="for"?"for":r.replace(/^aria([A-Z])/,(s,o)=>"aria-"+o.toLowerCase()),a===!0?"":a):i[r]=a);return i.append(...t.flat(3).filter(r=>r!=null&&r!==!1)),i}function mn(n,e=18){let t=document.createElementNS("http://www.w3.org/2000/svg","svg");for(let[r,a]of Object.entries({viewBox:"0 0 24 24",width:e,height:e,fill:"none",stroke:"currentColor","stroke-width":1.7,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true",class:"rr-icon"}))t.setAttribute(r,a);let i=document.createElementNS("http://www.w3.org/2000/svg","path");return i.setAttribute("d",hm[n]||""),(n==="play"||n==="stop")&&i.setAttribute("fill","currentColor"),t.append(i),t}function Je(n,{icon:e,className:t="rr-btn",title:i,onclick:r,pressed:a,hideLabel:s}={}){let o=L("button",{type:"button",className:t,title:i||(s?n:void 0),onclick:r},e&&mn(e),L("span",{className:s?"rr-sr":"rr-btn-label",textContent:n}));return a!==void 0&&o.setAttribute("aria-pressed",String(a)),o}function on(n,e=""){let t=um(n,e);if(!n.cover)return t;let i=L("img",{className:"rr-cover-real",alt:"",loading:"lazy",decoding:"async",src:n.cover});return i.onerror=()=>{i.remove(),t.classList.remove("is-real")},t.classList.add("is-real"),t.append(i),t}function um(n,e){return L("span",{className:"rr-cover "+e,style:`--h:${n.hue}`,ariaHidden:"true"},L("span",{className:"rr-cover-title",textContent:n.title.split(/[:,;(]| or, | or the /)[0].trim()}),L("span",{className:"rr-cover-rule"}),L("span",{className:"rr-cover-author",textContent:n.author}))}function St(n,{action:e,onAction:t,ms:i=3800}={}){let r=document.getElementById("rr-toast");r||(r=L("div",{id:"rr-toast",className:"rr-toast",role:"status",ariaLive:"polite"}),document.body.append(r)),r.replaceChildren(L("span",{textContent:n})),e&&r.append(L("button",{type:"button",textContent:e,onclick:()=>{r.classList.remove("is-on"),t?.()}})),([...document.querySelectorAll("dialog[open]")].at(-1)||document.body).append(r),requestAnimationFrame(()=>r.classList.add("is-on")),clearTimeout(mh),mh=setTimeout(()=>r.classList.remove("is-on"),i)}function gh(n,e=""){let t=L("div",{className:"rr-dialog-body"}),i=Je("Close",{icon:"close",className:"rr-icon-btn",hideLabel:!0}),r=L("dialog",{className:"rr-dialog "+e,ariaLabel:n},L("header",{className:"rr-dialog-head"},L("h2",{textContent:n}),i),t);return i.onclick=()=>r.close(),r.addEventListener("click",a=>{a.target===r&&r.close()}),r.addEventListener("close",()=>r.remove()),document.body.append(r),{box:r,body:t,open(){return r.showModal(),r}}}var hm,mh,mi,jr,ei=zl(()=>{hm={back:"M15 5l-7 7 7 7",next:"M9 5l7 7-7 7",close:"M6 6l12 12M18 6L6 18",list:"M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",search:"M11 4a7 7 0 105 12l4 4M11 4a7 7 0 015 12",play:"M8 5l11 7-11 7z",pause:"M8 5v14M16 5v14",stop:"M7 7h10v10H7z",mark:"M7 4h10v16l-5-4-5 4z",type:"M4 19l5-14 5 14M6 14h6M15 19l3-8 3 8M16 16.5h4",note:"M5 5h14v10H10l-5 4z",quote:"M5 17c3 0 4-2 4-5H6V7h5v5M13 17c3 0 4-2 4-5h-3V7h5v5",pen:"M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3",copy:"M9 9h10v11H9zM5 15V4h10",shirt:"M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3c-1 2-7 2-8 0z",share:"M12 15V4M8 8l4-4 4 4M5 13v6h14v-6",dice:"M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01",star:"M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z",card:"M3 6h18v12H3zM7 10h5M7 14h8M16 10h1",check:"M5 12l5 5 9-10",down:"M6 9l6 6 6-6",spark:"M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z",voice:"M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3",sun:"M12 4V2M12 22v-2M4 12H2M22 12h-2M6 6L4.5 4.5M19.5 19.5L18 18M18 6l1.5-1.5M4.5 19.5L6 18M12 7a5 5 0 100 10 5 5 0 000-10z",book:"M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13",people:"M9 11a3 3 0 100-6 3 3 0 000 6zM3 19c0-3 3-5 6-5s6 2 6 5M17 11a2.5 2.5 0 100-5M17 14c2 0 4 2 4 5",trash:"M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",image:"M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01",out:"M14 5h5v5M19 5l-8 8M11 6H5v13h13v-6"};mh=0;mi=()=>matchMedia("(prefers-reduced-motion:reduce)").matches,jr=(n,e,t=e+"s")=>`${n.toLocaleString()} ${n===1?e:t}`});var ru={};lh(ru,{drawCard:()=>nu,drawPrint:()=>iu,openQuoteCard:()=>Bm,sendToLab:()=>ic,wearPicture:()=>rc});async function Kh(n){if(n.load){document.querySelector(`link[data-rdr-font-card="${n.load}"]`)||document.head.append(L("link",{rel:"stylesheet",href:`https://fonts.googleapis.com/css2?family=${n.load}&display=swap`,data:{rdrFontCard:n.load}}));try{await Promise.race([document.fonts.load("40px "+n.font.split(",")[0]),new Promise(e=>setTimeout(e,2500))])}catch{}}}function jh(n,e,t){let i=[],r="";for(let a of e.split(/\s+/)){let s=r?r+" "+a:a;r&&n.measureText(s).width>t?(i.push(r),r=a):r=s}return r&&i.push(r),i}function Qh(n,e,t,i,r,a,s,o){for(let d=a;d>=s;d-=2){n.font=`${d}px ${t}`;let u=jh(n,e,i);if(u.length*d*o<=r&&u.every(h=>n.measureText(h).width<=i))return{size:d,lines:u}}n.font=`${s}px ${t}`;let l=jh(n,e,i),c=Math.max(1,Math.floor(r/(s*o)));return l.length>c&&(l.length=c,l[c-1]=l[c-1].replace(/\s*\S*$/,"")+"\u2026"),{size:s,lines:l}}async function nu(n,{quote:e,title:t,author:i,year:r,page:a,look:s="paper",shape:o="portrait"}){let l=ar[s]||ar.paper,[c,d]=nc[o]||nc.portrait;await Kh(l),n.width=c,n.height=d;let u=n.getContext("2d"),h=96;if(u.fillStyle=l.bg,u.fillRect(0,0,c,d),s==="paper"||s==="typewriter"){u.globalAlpha=.035,u.fillStyle="#000";for(let T=0,S=7;T<2600;T++){S=S*16807%2147483647;let M=S%c;S=S*16807%2147483647,u.fillRect(M,S%d,2,2)}u.globalAlpha=1}u.textBaseline="alphabetic",u.fillStyle=l.soft,u.font="600 24px Arial, Helvetica, sans-serif";try{u.letterSpacing="5px"}catch{}u.fillText("BREAK THY RULE  \xB7  THE ANONYMOUS ARCHIVE",h,h+8);try{u.letterSpacing="0px"}catch{}u.fillStyle=l.accent,u.fillRect(h,h+34,c-h*2,3);let p=d-h-150;u.fillStyle=l.accent,u.fillRect(h,p,84,3),u.fillStyle=l.ink,u.font=`700 40px ${l.font}`,u.fillText(Bi(i||"Unknown",44),h,p+62),u.fillStyle=l.soft,u.font=`italic 30px ${l.font}`,u.fillText(Bi(tu({title:t,year:r,page:a}),62),h,p+108),u.font="24px Arial, Helvetica, sans-serif",u.fillText("breakthyrule.com/archive",h,p+152);let x=await Om();x&&(u.imageSmoothingEnabled=!l.crisp,u.drawImage(x,c-h-84,p+70,84,84));let y=h+150,f=p-56-y;u.fillStyle=l.accent,u.font=`700 190px ${l.font}`,u.fillText("\u201C",h-10,y+62);let m=Bi(eu(e),900),v=Qh(u,m,l.font,c-h*2,f,s==="bitmap"?96:78,26,1.34);u.fillStyle=l.ink,u.font=`${v.size}px ${l.font}`;let A=y+70+Math.max(0,(f-70-v.lines.length*v.size*1.34)/2)+v.size;if(v.lines.forEach((T,S)=>u.fillText(T,h,A+S*v.size*1.34)),l.crisp){let T=u.getImageData(0,0,c,d),S=T.data;for(let M=0;M<S.length;M+=4){let g=(S[M]*3+S[M+1]*6+S[M+2])/10<150?0:255;S[M]=S[M+1]=S[M+2]=g}u.putImageData(T,0,0)}return n}async function iu(n,{quote:e,title:t,author:i,year:r,page:a,look:s="paper",ink:o="#111111"}){let l=ar[s]||ar.paper,c=2400,d=3e3,u=150;await Kh(l),n.width=c,n.height=d;let h=n.getContext("2d");h.clearRect(0,0,c,d),h.fillStyle=o,h.textBaseline="alphabetic",h.font=`700 420px ${l.font}`,h.fillText("\u201C",u-20,u+330);let p=u+420,x=d-u-250,y=Qh(h,Bi(eu(e),700),l.font,c-u*2,x-p-60,190,60,1.32);h.font=`${y.size}px ${l.font}`,y.lines.forEach((m,v)=>h.fillText(m,u,p+y.size+v*y.size*1.32));let f=Math.min(x,p+y.lines.length*y.size*1.32+120);return h.fillRect(u,f,220,8),h.font=`700 92px ${l.font}`,h.fillText(Bi(i||"",40),u,f+140),h.font=`italic 70px ${l.font}`,h.fillText(Bi(tu({title:t,year:r,page:a}),58),u,f+240),n}function ic(n,e){try{sessionStorage.setItem("btr-lab-print",JSON.stringify({name:e.slice(0,80),dataUrl:n,at:Date.now()}))}catch{return St("This picture is too large to hand over. Save it and upload it in the Lab."),!1}return location.href="/lab?print=page",!0}async function rc(n,e){St("Fetching the picture for the Lab\u2026");try{let t=await fetch(n),i=await t.blob();if(!t.ok||i.size>29e5)throw new Error("picture");ic(await new Promise((r,a)=>{let s=new FileReader;s.onload=()=>r(s.result),s.onerror=a,s.readAsDataURL(i)}),e)}catch{St("This picture could not be fetched. Try again in a moment.")}}function Bm(n){let e={look:ar[n.look]?n.look:"paper",shape:"portrait",ink:tc[0][0],mode:"card"},{box:t,body:i,open:r}=gh("Quote card","qc"),a=L("canvas",{className:"qc-canvas",role:"img",ariaLabel:`Quote card: \u201C${Bi(n.quote,140)}\u201D ${n.author}, ${n.title}`}),s=L("div",{className:"qc-stage"},a),o=L("div",{className:"qc-controls"}),l=0;async function c(){let h=++l,p=document.createElement("canvas");e.mode==="card"?await nu(p,{...n,...e}):await iu(p,{...n,...e}),h===l&&(a.width=p.width,a.height=p.height,a.getContext("2d").drawImage(p,0,0),s.dataset.mode=e.mode,s.dataset.shape=e.mode==="card"?e.shape:"print",s.style.background=e.mode==="wear"?tc.find(x=>x[0]===e.ink)[2]:"")}let d=(h,p,x,y)=>L("div",{className:"qc-group"},L("h3",{textContent:h}),L("div",{className:"qc-options",role:"radiogroup",ariaLabel:h},...p.map(([f,m,v])=>L("button",{type:"button",role:"radio",className:"qc-option",ariaChecked:String(f===x),data:v?{swatch:f}:{},style:v?`--swatch:${v}`:"",onclick:()=>{y(f),u(),o.querySelector(`[aria-label="${h}"] [aria-checked="true"]`)?.focus()}},m))));function u(){let h=e.mode==="wear";o.replaceChildren(L("div",{className:"qc-modes",role:"tablist",ariaLabel:"What to make"},...[["card","Picture to share"],["wear","Print to wear"]].map(([p,x])=>L("button",{type:"button",role:"tab",ariaSelected:String(e.mode===p),className:"qc-mode",onclick:()=>{e.mode=p,u(),o.querySelector('[aria-selected="true"]')?.focus()}},x))),h?d("Lettering",[["paper","Serif"],["typewriter","Typewriter"],["bitmap","Bitmap"]],e.look==="night"?"paper":e.look,p=>{e.look=p}):d("Style",Object.entries(ar).map(([p,x])=>[p,x.name]),e.look,p=>{e.look=p}),h?d("Ink",tc.map(([p,x])=>[p,x,p]),e.ink,p=>{e.ink=p}):d("Shape",Object.entries(nc).map(([p,x])=>[p,x[2]]),e.shape,p=>{e.shape=p}),h?L("div",{className:"qc-actions"},L("p",{className:"qc-help",textContent:"The words go to the Garment Lab as your own graphic. There you choose the garment, colour and where it prints."}),Je("Take it to the Garment Lab",{icon:"shirt",className:"rr-btn rr-btn-solid",onclick:()=>ic(a.toDataURL("image/png"),`${n.title}${n.page?" p. "+n.page:""}`)})):L("div",{className:"qc-actions"},Je("Save picture",{icon:"share",className:"rr-btn rr-btn-solid",onclick:async()=>{let p=await Zh(a),x=URL.createObjectURL(p);L("a",{href:x,download:Jh(n)}).click(),setTimeout(()=>URL.revokeObjectURL(x),4e3),St("Saved to your downloads.")}}),navigator.canShare&&Je("Share\u2026",{className:"rr-btn",onclick:async()=>{let p=new File([await Zh(a)],Jh(n),{type:"image/png"});try{navigator.canShare({files:[p]})?await navigator.share({files:[p],title:n.title,text:n.link}):await navigator.share({title:n.title,text:`\u201C${n.quote}\u201D \u2014 ${n.author}`,url:n.link})}catch{}}}),Je("Copy link to the passage",{className:"rr-btn",onclick:async()=>{try{await navigator.clipboard.writeText(n.link),St("Link copied.")}catch{St("Copying is blocked in this browser.")}}}))),c(),o.querySelector('[aria-selected="true"]')?.setAttribute("tabindex","0")}return i.append(s,o),u(),r(),t}var nc,ar,tc,Yh,Om,eu,Bi,tu,Zh,Jh,ac=zl(()=>{ei();nc={portrait:[1080,1350,"Portrait"],square:[1080,1080,"Square"],story:[1080,1920,"Story"]},ar={paper:{name:"Paper",bg:"#f4eedd",ink:"#2a2924",soft:"#6d6a5c",accent:"#4c692f",font:'Georgia, "Iowan Old Style", "Times New Roman", serif'},night:{name:"Night",bg:"#151a11",ink:"#e6ead9",soft:"#9aa58b",accent:"#a5c581",font:'Georgia, "Iowan Old Style", "Times New Roman", serif'},typewriter:{name:"Typewriter",bg:"#efe9dc",ink:"#26241f",soft:"#6b665b",accent:"#8a2d1c",font:'"Special Elite", "Courier New", monospace',load:"Special+Elite"},bitmap:{name:"Bitmap",bg:"#ffffff",ink:"#000000",soft:"#000000",accent:"#000000",font:'"VT323", "Courier New", monospace',load:"VT323",crisp:!0}},tc=[["#111111","Black ink","#e9e4d6"],["#ffffff","White ink","#16170f"],["#8a2d1c","Red ink","#e9e4d6"]],Yh=null,Om=()=>Yh||(Yh=new Promise(n=>{let e=new Image;e.onload=()=>n(e),e.onerror=()=>n(null),e.src="/assets/favicon-smooth-512.png"}));eu=n=>(n=n.trim(),(/^[a-z]/.test(n)?"\u2026":"")+n+(/[.!?…”"’')\]]$/.test(n)?"":"\u2026")),Bi=(n,e)=>n.length>e?n.slice(0,e-1).replace(/\s+\S*$/,"")+"\u2026":n,tu=({title:n,year:e,page:t})=>[n+(e?" ("+e+")":""),t?"p. "+t:""].filter(Boolean).join(", ");Zh=n=>new Promise(e=>n.toBlob(e,"image/png")),Jh=n=>"break-thy-rule-"+(n.title||"page").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)+(n.page?"-p"+n.page:"")+".png"});var bu={};lh(bu,{COMMUNITY_CATEGORIES:()=>dr,NAME_MAX:()=>hc,cleanGuestName:()=>ta,createCommunityClient:()=>xu,mountCommunityFeed:()=>hg,publicHttpURL:()=>gu});function gu(n){if(typeof n!="string")return null;try{let e=new URL(n);return["http:","https:"].includes(e.protocol)&&!e.username&&!e.password?e.href:null}catch{return null}}function pu(n){let e=Ne("p",{className:"forum-post-body"}),t=0;for(let i of n.matchAll(/https?:\/\/[^\s<>"']+/gi)){let r=i[0].replace(/[.,!?;:)\]}]+$/,""),a=gu(r);a&&(e.append(n.slice(t,i.index),Ne("a",{href:a,textContent:r,target:"_blank",rel:"noopener noreferrer ugc"})),t=i.index+r.length)}return e.append(n.slice(t)),e}function fu(n){let e=Ts(n),t=Ne("div",{className:"forum-person"},Ne("span",{className:"forum-avatar",textContent:e.slice(0,1).toUpperCase(),ariaHidden:"true"}),Ne("strong",{textContent:e})),i=n.createdAt?new Date(n.createdAt):null;return i&&Number.isFinite(i.getTime())&&t.append(Ne("time",{dateTime:i.toISOString(),textContent:i.toLocaleString(void 0,{dateStyle:"medium",timeStyle:"short"})})),t}function xu({fetchImpl:n=globalThis.fetch.bind(globalThis)}={}){let e=null,t=null;async function i(a,{method:s="GET",body:o,csrfToken:l}={}){let c=new AbortController,d=setTimeout(()=>c.abort(),2e4);try{let u=await n(rg+a,{method:s,cache:"no-store",redirect:"error",credentials:a.startsWith("/feed")?"omit":"same-origin",signal:c.signal,headers:{Accept:"application/json",...o?{"Content-Type":"application/json"}:{},...l?{"X-CSRF-Token":l}:{}},...o?{body:JSON.stringify(o)}:{}}),h=await u.json().catch(()=>({}));if(!u.ok){let p=new Error(typeof h.error=="string"?h.error.slice(0,350):"The conversation could not be reached. Please try again.");throw p.code=h.code,p.status=u.status,[401,403].includes(u.status)&&(e=null),p}return h}catch(u){throw u.status?u:new Error("We could not confirm the request. Your draft is kept; try again in a moment.")}finally{clearTimeout(d)}}async function r(){if(e)return e;if(t)return t;t=(async()=>{let a=await i("/session");if(a?.guest||(a=await i("/session",{method:"POST",body:{}})),typeof a?.guest?.name!="string"||typeof a.csrfToken!="string"||!a.csrfToken)throw new Error("Your guest identity could not be prepared. Please try again.");return e=a,a})();try{return await t}finally{t=null}}return{request:i,ensureSession:r}}function ag(){try{return globalThis.sessionStorage}catch{return null}}function mu(n,e){try{let t=JSON.parse(n?.getItem(e)||"null");if(t&&typeof t.body=="string")return{body:t.body.slice(0,2e3),category:ea(t.category).id,requestId:typeof t.requestId=="string"?t.requestId:"",signature:typeof t.signature=="string"?t.signature:""}}catch{}return{body:"",category:"general",requestId:"",signature:""}}function sg(n,e,t){try{n?.setItem(e,JSON.stringify(t))}catch{}}function og(n,e){try{n?.removeItem(e)}catch{}}function ta(n){return String(n??"").replace(/[\u0000-\u001f\u007f]+/g," ").replace(/\s+/g," ").trim().slice(0,hc).trim()}function lg(n){try{return ta(n?.getItem("btr-forum-name"))}catch{return""}}function cg(n,e){try{e?n?.setItem("btr-forum-name",e):n?.removeItem("btr-forum-name")}catch{}}function hg(n,{fetchFeed:e=globalThis.fetch.bind(globalThis),storage:t=ag(),makeRequestId:i=()=>globalThis.crypto.randomUUID()}={}){let r=xu({fetchImpl:e}),a=[],s=!1,o=!1,l=null,c=!1,d="all",u=null,h=null,p=0,x=null,y=null,f=[],m=null,v="",A=null,T=!1,S=new Map,M=new Map,g=Ne("aside",{className:"forum-category-sidebar",ariaLabel:"Conversation categories"}),_=Ne("nav",{className:"forum-categories",ariaLabel:"Filter conversations"}),U=Ne("h2",{id:"forum-feed-heading",tabIndex:-1,textContent:"All conversations"}),I=Ne("p",{className:"forum-status",role:"status",ariaLive:"polite"}),z=bi("Refresh","forum-button forum-button-quiet"),X=bi("New topic","forum-button forum-button-primary"),F=Ne("ol",{className:"forum-posts",id:"forum-conversations",ariaLabel:"Public conversations"}),j=Ne("div",{className:"forum-list-heading",ariaHidden:"true"},Ne("span",{textContent:"Discussion"}),Ne("span",{textContent:"Started by"}),Ne("span",{textContent:"Replies"})),Y=bi("Load more conversations","forum-button forum-button-more");Y.hidden=!0;let H=Ne("section",{className:"forum-feed-view",ariaLabel:"Conversation list"}),D=Ne("h2",{tabIndex:-1,textContent:"Conversation"}),Z=Ne("p",{className:"forum-status",role:"status",ariaLive:"polite"}),O=bi("\u2190 Back to conversations","forum-button forum-button-quiet"),$=bi("Try again","forum-button forum-button-quiet");$.hidden=!0;let pe=Ne("div",{className:"forum-thread-content"}),_e=bi("Load more replies","forum-button forum-button-more forum-comments-more");_e.hidden=!0;let Ie=Ne("p",{className:"forum-status",role:"status",ariaLive:"polite"}),K=Ne("section",{className:"forum-thread-view",hidden:!0,ariaLabel:"Selected conversation"},O,Ne("div",{className:"forum-thread-heading"},D),Z,$,pe),we=Me("post",null,fe);we.form.hidden=!0;let be=bi("Keep draft & close","forum-button forum-button-quiet");be.addEventListener("click",()=>{we.form.hidden=!0,X.setAttribute("aria-expanded","false"),X.focus()}),we.tools.prepend(be);let Q=Ne("div",{className:"forum-toolbar"},Ne("div",{},Ne("p",{className:"forum-eyebrow",textContent:"THE CONVERSATIONS"}),U),Ne("div",{className:"forum-toolbar-actions"},z,X));H.append(Q,we.form,I,j,F,Y);let ne=Ne("div",{className:"forum-main"},H,K);for(let W of dr){let me=Ne("button",{type:"button",className:"forum-category"},Ne("span",{className:"forum-category-icon",textContent:W.icon,ariaHidden:"true"}),Ne("span",{textContent:W.label}));me.setAttribute("aria-pressed",String(W.id===d)),me.setAttribute("aria-controls","forum-conversations"),me.addEventListener("click",()=>{d=W.id,ce(!1),ae()}),M.set(W.id,me),_.append(me)}g.append(Ne("p",{className:"forum-eyebrow",textContent:"Boards"}),_,Ne("div",{className:"forum-sidebar-note"},Ne("span",{className:"forum-sidebar-mark",textContent:"\u2733",ariaHidden:"true"}),Ne("p",{textContent:"A place for the things you make, find, wear, and wonder about."}),Ne("small",{textContent:"Public conversations, connected to The Circle / CreatingCo."}))),n.className="btr-forum-workspace",n.replaceChildren(g,ne),n.setAttribute("aria-busy","false"),X.setAttribute("aria-controls","forum-post-compose"),X.setAttribute("aria-expanded","false"),X.addEventListener("click",()=>{we.form.hidden=!1,X.setAttribute("aria-expanded","true"),!we.textarea.value.trim()&&d!=="all"&&(we.select.value=d),we.textarea.focus(),we.form.scrollIntoView?.({block:"nearest",behavior:"smooth"})}),z.addEventListener("click",()=>xe({refresh:!0})),Y.addEventListener("click",()=>xe({more:!0})),O.addEventListener("click",()=>ce(!0)),$.addEventListener("click",()=>{h&&V(h,x)}),_e.addEventListener("click",ue);function Me(W,me,ke){let R="btr-forum:draft:"+(W==="post"?"new":"reply:"+me),Ge=mu(t,R),Xe=!1,ze=W==="post"?"forum-post-compose":"forum-reply-compose",ye=Ne("textarea",{id:ze+"-text",name:"body",value:Ge.body,maxLength:2e3,required:!0,rows:W==="post"?4:3,placeholder:W==="post"?"An idea, a question, a work in progress\u2026":"Add your thought to the conversation\u2026"}),tt=Ne("select",{id:ze+"-category",name:"category"},dr.filter(P=>P.id!=="all").map(P=>Ne("option",{value:P.id,textContent:P.label,selected:P.id===Ge.category})));tt.value=Ge.category;let Pe=Ne("input",{id:ze+"-name",name:"name",type:"text",value:lg(t),maxLength:hc,autocomplete:"nickname",placeholder:"Leave empty to post as a guest"}),qe=Ne("p",{className:"forum-guest-identity"}),E=()=>{let P=ta(Pe.value);qe.textContent=P?"Posting as "+P:v?"Posting as "+v:"Posting as a guest \xB7 no account needed"};E();let b=Ne("span",{className:"forum-character-count",textContent:ye.value.length+" / 2000"}),N=Ne("p",{className:"forum-compose-help",id:ze+"-help",textContent:"Text conversations are public and shared with The Circle. Your draft is kept until you publish."});ye.setAttribute("aria-describedby",N.id);let ie=Ne("p",{className:"forum-compose-status",role:"status",ariaLive:"polite"}),se=Ne("button",{type:"submit",className:"forum-button forum-button-primary",textContent:W==="post"?"Publish conversation":"Publish reply"}),Se=Ne("div",{className:"forum-compose-tools"},b,se),Ae=Ne("form",{className:"forum-composer",id:ze,noValidate:!0},Ne("div",{className:"forum-compose-heading"},Ne("h3",{textContent:W==="post"?"New conversation":"Reply"}),qe),Ne("label",{className:"forum-compose-name"},Ne("span",{textContent:"Your name (optional)"}),Pe),W==="post"?Ne("label",{className:"forum-compose-category"},Ne("span",{textContent:"Choose a corner"}),tt):null,Ne("label",{className:"forum-compose-body"},Ne("span",{textContent:W==="post"?"Your conversation":"Your reply"}),ye),N,ie,Se),w=()=>{Ge.body=ye.value,Ge.category=tt.value,sg(t,R,Ge),b.textContent=ye.value.length+" / 2000"};return ye.addEventListener("input",w),tt.addEventListener("change",w),Pe.addEventListener("input",()=>{cg(t,ta(Pe.value)),E()}),Ae.addEventListener("submit",async P=>{if(P.preventDefault(),Xe)return;let J=ye.value.trim();if(!J||J.length>2e3){ie.textContent="Write between 1 and 2,000 characters.",ye.focus();return}let de=ta(Pe.value),C=W==="post"?{body:J,category:ea(tt.value).id}:{body:J,postId:me};de&&(C.name=de);let te=JSON.stringify(C);(!Ge.requestId||Ge.signature!==te)&&(Ge.requestId=i(),Ge.signature=te),w(),Xe=!0,ye.readOnly=!0,tt.disabled=!0,se.disabled=!0,Ae.setAttribute("aria-busy","true"),ie.textContent="Preparing your guest identity\u2026",globalThis.btrApple?.(ie),se.textContent="Publishing\u2026";try{let ve=await r.ensureSession();v=ve.guest.name,E(),we.showIdentity(),m&&m.showIdentity(),ie.textContent="Publishing your "+(W==="post"?"conversation":"reply")+"\u2026";let Re=await r.request(W==="post"?"/posts":"/replies",{method:"POST",csrfToken:ve.csrfToken,body:{...C,requestId:Ge.requestId}}),Ue=W==="post"?Re.post:Re.reply;if(!Vi(Ue))throw new Error("We could not confirm publication. Your draft is kept; try again in a moment.");let Be=mu(t,R);Be.requestId===Ge.requestId&&Be.body.trim()===J&&(W!=="post"||Be.category===C.category)&&og(t,R),Ge={body:"",category:tt.value,requestId:"",signature:""},ye.value="",b.textContent="0 / 2000",ie.textContent=W==="post"?"Your conversation is published.":"Your reply is published.",ke(Ue,C)}catch(ve){ie.textContent=ve.message||"Your message could not be published. Your draft is kept; please try again."}finally{Xe=!1,ye.readOnly=!1,tt.disabled=!1,se.disabled=!1,Ae.setAttribute("aria-busy","false"),se.textContent=W==="post"?"Publish conversation":"Publish reply"}}),{form:Ae,textarea:ye,select:tt,tools:Se,identity:qe,showIdentity:E}}function ee(W,me=!1){let ke=ea(W.category),R=W.body.trim()?W.body:"This post has no text.";if(me)return Ne("article",{className:"forum-post"},Ne("div",{className:"forum-post-header"},fu(W),Ne("span",{className:"forum-category-tag",textContent:ke.label})),pu(R));let Ge=R.split(/\r\n?|\n/).map(Se=>Se.trim()).filter(Boolean),Xe=Array.from(Ge[0]||"Untitled conversation"),ze=Xe.length>95?Xe.slice(0,94).join("").trimEnd()+"\u2026":Xe.join(""),ye=[...Xe.length>95?[Xe.slice(94).join("")]:[],...Ge.slice(1)].join(" ").replace(/\s+/g," ").trim(),tt=Array.from(ye),Pe=tt.length>160?tt.slice(0,159).join("").trimEnd()+"\u2026":ye,qe=bi(ze,"forum-topic-title forum-thread-open");qe.setAttribute("aria-label","Open the conversation by "+Ts(W)),qe.addEventListener("click",()=>V(W.id,qe));let E=Ne("div",{className:"forum-topic-main"},qe,Ne("span",{className:"forum-category-tag",textContent:ke.label}),Pe?Ne("p",{className:"forum-topic-excerpt",textContent:Pe}):null),b=Ne("div",{className:"forum-topic-author"},Ne("strong",{textContent:Ts(W)})),N=W.createdAt?new Date(W.createdAt):null;N&&Number.isFinite(N.getTime())&&b.append(Ne("time",{dateTime:N.toISOString(),textContent:N.toLocaleString(void 0,{dateStyle:"medium",timeStyle:"short"})}));let ie=Number.isSafeInteger(W.comments)&&W.comments>=0?W.comments:null,se=ie===0?Ne("div",{className:"forum-topic-replies is-open"},Ne("small",{textContent:"Be the first to reply"})):Ne("div",{className:"forum-topic-replies"},Ne("strong",{textContent:ie===null?"\u2014":String(ie)}),Ne("small",{textContent:ie===1?" reply":" replies"}));return Ne("article",{className:"forum-topic-row"},E,b,se)}function ae(){for(let[R,Ge]of M)Ge.setAttribute("aria-pressed",String(R===d));U.textContent=dr.find(R=>R.id===d).label;let W=a.filter(R=>d==="all"||ea(R.category).id===d),me=W.filter(dg),ke=me.length>1?W.filter(R=>!me.includes(R)):W;F.replaceChildren(...ke.map(R=>Ne("li",{},ee(R)))),me.length>1&&F.append(Ne("li",{className:"forum-hellos"},Ne("details",{},Ne("summary",{textContent:`${me.length} people said hello`}),Ne("ol",{},me.map(R=>Ne("li",{},ee(R))))))),!W.length&&s&&F.append(Ne("li",{className:"forum-empty"},Ne("span",{textContent:"\u21B3",ariaHidden:"true"}),Ne("h3",{textContent:a.length?"A little room for your idea.":"The table is open."}),Ne("p",{textContent:a.length?"No conversations in this corner among the posts loaded so far. Start one"+(l?", or load more below.":"."):"No public conversations to show yet. Start one above."}))),Y.hidden=!l,o||(I.textContent=s?`${W.length} of ${a.length} loaded conversations`+(c||l?" \xB7 more to explore":"")+".":"Choose a corner, or start with everything.")}async function xe({refresh:W=!1,more:me=!1}={}){if(!(o||me&&!l||s&&!W&&!me)){o=!0,u=new Map,z.disabled=!0,Y.disabled=!0,F.setAttribute("aria-busy","true"),I.textContent=me?"Loading more conversations\u2026":a.length?"Refreshing conversations\u2026":"Loading public conversations\u2026",globalThis.btrApple?.(I);try{let ke=await r.request("/feed"+(me?"?cursor="+encodeURIComponent(l):""));if(!Array.isArray(ke?.posts))throw new Error("Invalid feed");let R=ke.posts.filter(Vi).slice(0,20);a=[...new Map([...u.values(),...me?a:[],...R.filter(Ge=>!u.has(Ge.id))].map(Ge=>[Ge.id,Ge])).values()],s=!0,c=ke.hasMore===!0,l=typeof ke.nextCursor=="string"&&ke.nextCursor?ke.nextCursor:null,z.textContent="Refresh",ae(),I.textContent=`${a.filter(Ge=>d==="all"||ea(Ge.category).id===d).length} of ${a.length} loaded conversations`+(c||l?" \xB7 more to explore":"")+"."}catch{I.textContent=a.length?"The latest conversations could not be loaded. The posts already here are kept.":"The conversations could not be loaded. Please try again.",z.textContent="Try again"}finally{o=!1,u=null,z.disabled=!1,Y.disabled=!1,F.setAttribute("aria-busy","false")}}}function ce(W){p++,h=null,y=null,m=null,K.hidden=!0,H.hidden=!1,W&&(x?.isConnected?x:U).focus()}function he(){let W=Ne("ol",{className:"forum-replies",ariaLabel:"Conversation replies"}),me=new Map(f.map(ke=>[ke.id,ke]));for(let ke of f){let R=ke.parent&&me.get(ke.parent);W.append(Ne("li",{className:"forum-reply"},fu(ke),R?Ne("p",{className:"forum-reply-context",textContent:"In reply to "+Ts(R)}):null,pu(ke.body)))}return f.length||W.append(Ne("li",{className:"forum-replies-empty",textContent:"No replies yet. Bring your perspective."})),W}function Le(){_e.hidden=!A,pe.replaceChildren(ee(y,!0),Ne("div",{className:"forum-replies-heading"},Ne("h3",{textContent:"The conversation"}),Ne("span",{textContent:f.length+" loaded "+(f.length===1?"reply":"replies")})),he(),_e,Ie,m.form)}function Ee(W,me,ke){let R=S.get(W)||new Map,Ge=[...new Map([...me,...ke,...R.values()].map(Xe=>[Xe.id,Xe])).values()];for(let Xe of ke)R.delete(Xe.id);return R.size||S.delete(W),Ge.sort((Xe,ze)=>(Date.parse(Xe.createdAt)||0)-(Date.parse(ze.createdAt)||0))}function Te(W){if(!Number.isSafeInteger(W.comments)||W.comments<0)return;let me=Math.max(W.comments,y?.id===W.id?f.length:0,S.get(W.id)?.size||0),ke=a.find(R=>R.id===W.id);ke&&(ke.comments=me,u?.set(W.id,ke),ae()),y?.id===W.id&&(y.comments=me)}async function ue(){if(T||!A||!h)return;let W=h,me=p;T=!0,_e.disabled=!0,Ie.textContent="Loading more replies\u2026",globalThis.btrApple?.(Ie);try{let ke=await r.request("/feed?post="+encodeURIComponent(W)+"&commentCursor="+encodeURIComponent(A));if(me!==p)return;if(!Vi(ke.post)||ke.post.id!==W||!Array.isArray(ke.comments))throw new Error("More replies could not be loaded. Please try again.");f=Ee(W,f,ke.comments.filter(Vi)),A=typeof ke.nextCommentsCursor=="string"&&ke.nextCommentsCursor?ke.nextCommentsCursor:null,Te(ke.post),Le(),Ie.textContent="More replies loaded."}catch(ke){me===p&&(Ie.textContent=ke.message)}finally{me===p&&(T=!1,_e.disabled=!1)}}async function V(W,me){let ke=++p;h=W,x=me,y=null,m=null,A=null,T=!1,_e.disabled=!1,Ie.textContent="",H.hidden=!0,K.hidden=!1,$.hidden=!0,pe.replaceChildren(),Z.textContent="Loading this conversation\u2026",globalThis.btrApple?.(Z),pe.setAttribute("aria-busy","true"),D.focus({preventScroll:!0}),K.scrollIntoView?.({block:"start",behavior:"smooth"});try{let R=await r.request("/feed?post="+encodeURIComponent(W));if(ke!==p)return;if(!Vi(R.post)||R.post.id!==W||!Array.isArray(R.comments))throw new Error("This conversation could not be loaded. Please try again.");y=R.post,f=Ee(W,[],R.comments.filter(Vi)),A=typeof R.nextCommentsCursor=="string"&&R.nextCommentsCursor?R.nextCommentsCursor:null,Te(R.post),m=Me("reply",W,Ge=>{S.has(W)||S.set(W,new Map),S.get(W).set(Ge.id,Ge),h===W&&y&&m&&(f=Ee(W,f,[]),Le(),Z.textContent="Your reply is published."),r.request("/feed?post="+encodeURIComponent(W)).then(Xe=>{Vi(Xe.post)&&Xe.post.id===W&&Te(Xe.post)}).catch(()=>{})}),Le(),Z.textContent=A?"More replies are available below.":"Read, reply, and stay awhile. No account needed."}catch(R){if(ke!==p)return;Z.textContent=R.message,$.hidden=!1}finally{ke===p&&pe.setAttribute("aria-busy","false")}}function fe(W,me){a=[W,...a.filter(ke=>ke.id!==W.id)],s=!0,u?.set(W.id,W),ce(!1),d=me.category,we.form.hidden=!0,X.setAttribute("aria-expanded","false"),ae(),I.textContent="Your conversation is published.",U.focus({preventScroll:!0})}return ae(),{load:xe}}var rg,dr,ea,Ne,bi,Vi,Ts,hc,dg,yu=zl(()=>{rg="/api/community",dr=Object.freeze([{id:"all",label:"All conversations",icon:"\u25CC"},{id:"general",label:"General",icon:"\u21B3"},{id:"garments",label:"Garments & style",icon:"\u25C7"},{id:"art",label:"Art & process",icon:"\u2733"},{id:"music",label:"Music",icon:"\u224B"},{id:"reading",label:"Reading room",icon:"\u25A4"}]),ea=n=>dr.find(e=>e.id===n&&n!=="all")||dr[1],Ne=(n,e={},...t)=>{let i=Object.assign(document.createElement(n),e);return i.append(...t.flat().filter(r=>r!=null)),i},bi=(n,e="forum-button")=>Ne("button",{type:"button",className:e,textContent:n});Vi=n=>n&&typeof n=="object"&&typeof n.id=="string"&&n.id.length>0&&typeof n.body=="string",Ts=n=>typeof n.name=="string"&&n.name.trim()?n.name:"Community member";hc=40;dg=n=>!n.comments&&n.body.trim().length<40&&/^(?:hi|hey|hello|yo|sup|test|good (?:morning|evening)|is any(?:one|body)|any(?:one|body))\b/i.test(n.body.trim())});var Hl={"sun-sky":{slug:"olcott-sun-lore-of-all-ages",title:"Sun Lore of All Ages",cap:"The Aztec Calendar Stone",src:"/images/book-pictures/olcott-sun-lore-of-all-ages/0373-187-729.webp",c:12,b:34},"forgotten-places":{slug:"stein-sand-buried-ruins-of-khotan",title:"Sand-Buried Ruins of Khotan",cap:"Ancient Temple at Pandrenthan, Kashmir.",src:"/images/book-pictures/stein-sand-buried-ruins-of-khotan/0057-61-1029.webp",c:1,b:21},"sacred-spaces":{slug:"matthews-mazes-and-labyrinths",title:"Mazes and Labyrinths",cap:"Fig. 6. Cretan Labyrinth. (Italian Engraving.)",src:"/images/book-pictures/matthews-mazes-and-labyrinths/0053-89-851.webp",c:4,b:28},"symbols-myth":{slug:"bulfinch-age-of-fable",title:"The Age of Fable; or, Stories of Gods and Heroes",cap:"Apollo and Python",src:"/images/book-pictures/bulfinch-age-of-fable/0044-402-754.webp",c:2,b:41},"old-world":{slug:"ditchfield-vanishing-england",title:"Vanishing England",cap:"The George Inn, Norton St. Philip, Somerset",src:"/images/book-pictures/ditchfield-vanishing-england/0010-276-344.webp",c:0,b:-1},"old-technologies":{slug:"vitruvius-ten-books-on-architecture",title:"The Ten Books on Architecture",cap:"The Tower of the Winds at Athens",src:"/images/book-pictures/vitruvius-ten-books-on-architecture/0047-169-325.webp",c:7,b:7},"growing-crafts":{slug:"wilson-agriculture-of-the-hidatsa",title:"Agriculture of the Hidatsa Indians: An Indian Interpretation",cap:"Hoeing squashes with a bone hoe",src:"/images/book-pictures/wilson-agriculture-of-the-hidatsa/0033-187-1600.webp",c:3,b:59},"power-society":{slug:"mackay-extraordinary-popular-delusions",title:"Memoirs of Extraordinary Popular Delusions and the Madness of Crowds, Vol. 1",cap:"South-Sea House.",src:"/images/book-pictures/mackay-extraordinary-popular-delusions/0061-123-102.webp",c:1,b:167},"hidden-history":{slug:"lang-historical-mysteries",title:"Historical Mysteries",cap:"Andrew Lang.",src:"/images/book-pictures/lang-historical-mysteries/0006-97-249.webp",c:0,b:-1},"hidden-orders":{slug:"waite-real-history-of-the-rosicrucians",title:"The Real History of the Rosicrucians",cap:"Jewel of the Fraternity.",src:"/images/book-pictures/waite-real-history-of-the-rosicrucians/0434-1049-673.webp",c:17,b:73}};window.showroomBooks=[{title:"Codex Magica",author:"Texe Marrs",tag:"Symbols",cover:"codex-magica.webp",file:"Codex Magica Secret Signs, Mysterious Symbols, and Hidden Codes of the Illuminati.pdf",sizeMB:31.4},{title:"Symbols of the Illuminati",author:"Unknown",tag:"Symbols",cover:"symbols-illuminati.webp",file:"Symbols Of The Illuminati.pdf",sizeMB:2.3},{title:"The Book of Formulas",author:"Wilhelm Quintscher",tag:"Grimoire",cover:"book-of-formulas.webp",file:"the book of formulas wilhelm quintscher.pdf",sizeMB:.3},{title:"The Papacy and the Illuminati",author:"John Litteral",tag:"History",cover:"papacy-illuminati.webp",file:"THE PAPACY AND THE ILLUMINATI.pdf",sizeMB:.4},{title:"Terrorism and the Illuminati",author:"David Livingstone",tag:"History",cover:"terrorism-illuminati.webp",file:"Terrorism and the Illuminati - a three thousand year history - David Livingstone.pdf",sizeMB:1.9},{title:"Warfare, Secret Society & Spirit",author:"Various",tag:"Mind Control",cover:"warfare-secret-society.webp",file:"Warfare Secret Society Spirit Mkultra Monarch Mind Control illuminati freemasons Kabbalah.pdf",sizeMB:74.4},{title:"The New Money System",author:"Fritz Springmeier",tag:"Finance",cover:"new-money-system.webp",file:"The New Money System Springmeier NWO Illuminati Freemasons.pdf",sizeMB:.1},{title:"The Bible Unveiled",author:"Daniel Vandinja",tag:"Scripture",cover:"bible-unveiled.webp",file:"The BIBLE Unveiled - Daniel Vandinja.pdf",sizeMB:43.1},{title:"American World's Fairs: Buildings, Grounds & Landscapes",author:"The Daily Apple",tag:"Architecture",cover:"american-worlds-fairs-architecture-and-landscapes.jpg",file:"american-worlds-fairs-architecture-and-landscapes.pdf",url:"/library/american-worlds-fairs-architecture-and-landscapes.pdf",sizeMB:17.8,pages:{count:56,ratio:.7143,base:"/library/pages/american-worlds-fairs-architecture-and-landscapes/"}}].map(n=>({...n,cover:"/library/covers/"+n.cover,url:n.url||"https://breakthyrule-co.netlify.app/library/"+encodeURIComponent(n.file)}));var ch=[{name:"phone",most:500,wide:372},{name:"large",most:640,wide:540},{name:"tablet",most:1e3,wide:760},{name:"desk",most:1/0,wide:1180}],dh=()=>ch.find(n=>matchMedia(`(max-width:${n.most}px)`).matches)||ch.at(-1);var hh={phone:{"pdf-0":[10.23,3.64,24.75,10.67],"pdf-1":[37.65,3.77,24.7,10.6],"pdf-2":[64.98,3.82,24.68,10.57],"pdf-3":[10.34,17.39,24.68,10.57],"pdf-4":[37.65,17.36,24.7,10.59],"pdf-5":[65.04,17.21,24.78,10.71],"pdf-6":[10.35,30.99,24.67,10.56],"pdf-7":[37.62,30.87,24.76,10.68],"pdf-8":[65.01,30.91,24.74,10.65],"mace-history-of-a-mouthful-of-bread":[8.8,46.44,12.09,13.4],"hamilton-incubation":[21.06,46.42,9.36,13.45],"clodd-myths-and-dreams":[30.65,44.57,9.5,15.27],"arnold-forster-studies-in-dreams":[40.26,44.58,8.9,15.23],"lang-book-of-dreams-and-ghosts":[49.26,45.81,10.19,14.03],"ribot-psychology-of-attention":[59.71,47.06,8.97,12.77],"ellis-world-of-dreams":[68.8,45.19,9.69,14.64],"layard-discoveries-at-nineveh":[78.87,44.55,11.9,15.33],"stein-sand-buried-ruins-of-khotan":[8.59,62.93,14.4,15.28],"wilson-agriculture-of-the-hidatsa":[23.27,64.79,9.27,13.4],"earle-home-life-in-colonial-days":[32.76,64.17,10.94,14.03],"lang-historical-mysteries":[43.79,64.84,10.34,13.45],"brewster-letters-on-natural-magic":[54.27,62.9,12.99,15.25],"vitruvius-ten-books-on-architecture":[67.42,65.41,11.33,12.78],"ditchfield-vanishing-england":[78.89,64.8,11.67,13.42],"mackay-extraordinary-popular-delusions":[8.68,83.25,10.78,13.45],"hulme-cryptography":[19.47,81.35,7.49,15.31],"waite-real-history-of-the-rosicrucians":[27.26,81.94,10.5,14.67],"olcott-sun-lore-of-all-ages":[37.89,83.17,8.05,13.41],"lockyer-dawn-of-astronomy":[46.1,82.54,9.71,14.03],"lethaby-architecture-mysticism-and-myth":[56.08,82.57,8.7,14.05],"matthews-mazes-and-labyrinths":[64.87,83.88,7.42,12.82],"bulfinch-age-of-fable":[72.25,81.18,10.53,15.23],"hulme-symbolism-in-christian-art":[82.92,82.41,7.98,13.98]},large:{"pdf-0":[12.77,3.97,22.35,15.25],"pdf-1":[38.85,4.09,22.3,15.16],"pdf-2":[64.83,4.14,22.29,15.13],"pdf-3":[12.88,22.58,22.29,15.13],"pdf-4":[38.85,22.55,22.3,15.16],"pdf-5":[64.9,22.42,22.38,15.29],"pdf-6":[12.89,41.03,22.28,15.11],"pdf-7":[38.82,40.95,22.36,15.26],"pdf-8":[64.87,40.97,22.34,15.22],"mace-history-of-a-mouthful-of-bread":[6.24,61.5,8.34,14.67],"hamilton-incubation":[14.64,61.54,6.46,14.73],"clodd-myths-and-dreams":[21.31,59.45,6.55,16.71],"arnold-forster-studies-in-dreams":[27.98,59.43,6.14,16.67],"lang-book-of-dreams-and-ghosts":[34.14,60.83,7.03,15.36],"ribot-psychology-of-attention":[41.37,62.18,6.19,13.98],"ellis-world-of-dreams":[47.63,60.13,6.69,16.02],"layard-discoveries-at-nineveh":[54.52,59.49,8.21,16.78],"stein-sand-buried-ruins-of-khotan":[62.72,59.46,9.69,16.73],"wilson-agriculture-of-the-hidatsa":[72.58,61.5,6.24,14.67],"earle-home-life-in-colonial-days":[78.98,60.82,7.36,15.36],"lang-historical-mysteries":[86.52,61.54,6.96,14.72],"brewster-letters-on-natural-magic":[6.33,79.5,8.25,16.69],"vitruvius-ten-books-on-architecture":[14.6,82.28,7.2,14],"ditchfield-vanishing-england":[21.86,81.63,7.41,14.69],"mackay-extraordinary-popular-delusions":[29.34,81.7,8.4,14.72],"hulme-cryptography":[37.74,79.63,5.84,16.76],"waite-real-history-of-the-rosicrucians":[43.77,80.27,8.19,16.06],"olcott-sun-lore-of-all-ages":[52.05,81.62,6.27,14.69],"lockyer-dawn-of-astronomy":[58.43,80.93,7.57,15.36],"lethaby-architecture-mysticism-and-myth":[66.2,80.96,6.77,15.38],"matthews-mazes-and-labyrinths":[73.06,82.38,5.79,14.04],"bulfinch-age-of-fable":[78.74,79.46,8.2,16.67],"hulme-symbolism-in-christian-art":[87.04,80.81,6.22,15.3]},tablet:{"pdf-0":[6.34,5.31,15.8,17.68],"pdf-1":[24.27,5.44,15.76,17.57],"pdf-2":[42.13,5.49,15.75,17.53],"pdf-3":[59.96,5.48,15.75,17.54],"pdf-4":[77.81,5.44,15.76,17.57],"pdf-5":[11.88,27.44,15.81,17.74],"pdf-6":[32.1,27.62,15.74,17.52],"pdf-7":[52.16,27.48,15.8,17.7],"pdf-8":[72.27,27.51,15.79,17.65],"mace-history-of-a-mouthful-of-bread":[4.98,52.33,6.65,17.89],"hamilton-incubation":[11.62,52.34,5.14,17.96],"clodd-myths-and-dreams":[16.98,49.72,5.22,20.5],"arnold-forster-studies-in-dreams":[22.32,49.72,4.86,20.44],"lang-book-of-dreams-and-ghosts":[27.16,51.46,5.6,18.77],"ribot-psychology-of-attention":[32.93,53.2,4.38,17.01],"ellis-world-of-dreams":[37.38,50.59,5.33,19.62],"layard-discoveries-at-nineveh":[42.81,49.72,6.54,20.58],"stein-sand-buried-ruins-of-khotan":[49.39,49.72,7.72,20.51],"wilson-agriculture-of-the-hidatsa":[57.24,52.33,4.97,17.89],"earle-home-life-in-colonial-days":[62.34,51.46,5.86,18.77],"lang-historical-mysteries":[68.61,51.88,9.43,18.41],"brewster-letters-on-natural-magic":[5.06,74.85,6.96,20.47],"vitruvius-ten-books-on-architecture":[12.02,78.38,6.07,17.03],"ditchfield-vanishing-england":[18.14,77.53,6.25,17.91],"mackay-extraordinary-popular-delusions":[24.42,77.6,7.09,17.96],"hulme-cryptography":[31.52,74.96,4.26,20.56],"waite-real-history-of-the-rosicrucians":[35.95,75.8,6.92,19.66],"olcott-sun-lore-of-all-ages":[42.94,77.52,5.29,17.91],"lockyer-dawn-of-astronomy":[48.32,76.65,6.39,18.77],"lethaby-architecture-mysticism-and-myth":[54.86,76.67,5.71,18.79],"matthews-mazes-and-labyrinths":[60.62,78.47,4.89,17.08],"bulfinch-age-of-fable":[65.48,74.82,6.92,20.44],"hulme-symbolism-in-christian-art":[72.77,76.14,9.31,19.11]},desk:{"pdf-0":[4.33,10.27,8.93,30.38],"pdf-1":[14.71,10.43,8.91,30.17],"pdf-2":[25.01,10.49,8.9,30.09],"pdf-3":[35.28,10.48,8.9,30.1],"pdf-4":[45.55,10.43,8.91,30.16],"pdf-5":[55.84,10.19,8.94,30.49],"pdf-6":[66.09,10.51,8.9,30.07],"pdf-7":[76.45,10.24,8.93,30.42],"pdf-8":[86.72,10.32,8.92,30.32],"mace-history-of-a-mouthful-of-bread":[3.5,55.11,4.34,36.14],"hamilton-incubation":[7.77,55.13,3.36,36.28],"clodd-myths-and-dreams":[11.34,49.84,3.41,41.41],"arnold-forster-studies-in-dreams":[14.87,49.84,3.17,41.3],"lang-book-of-dreams-and-ghosts":[17.98,53.36,3.66,37.93],"ribot-psychology-of-attention":[21.77,56.87,2.86,34.37],"ellis-world-of-dreams":[24.68,51.6,3.48,39.63],"layard-discoveries-at-nineveh":[28.15,49.84,4.27,41.57],"stein-sand-buried-ruins-of-khotan":[32.5,49.84,5.04,41.44],"wilson-agriculture-of-the-hidatsa":[37.64,55.11,3.25,36.15],"earle-home-life-in-colonial-days":[40.97,53.36,3.83,37.92],"lang-historical-mysteries":[44.82,55.13,3.62,36.27],"brewster-letters-on-natural-magic":[48.51,49.84,4.55,41.36],"vitruvius-ten-books-on-architecture":[53.11,56.87,3.97,34.4],"ditchfield-vanishing-england":[57.13,55.12,4.08,36.19],"mackay-extraordinary-popular-delusions":[61.3,55.13,4.63,36.28],"hulme-cryptography":[65.92,49.84,2.79,41.53],"waite-real-history-of-the-rosicrucians":[68.77,51.6,4.52,39.72],"olcott-sun-lore-of-all-ages":[73.33,55.12,3.46,36.18],"lockyer-dawn-of-astronomy":[76.84,53.36,4.17,37.93],"lethaby-architecture-mysticism-and-myth":[81.14,53.36,3.73,37.97],"matthews-mazes-and-labyrinths":[84.96,56.89,3.2,34.51],"bulfinch-age-of-fable":[87.95,49.84,4.52,41.3],"hulme-symbolism-in-christian-art":[92.51,53.35,3.43,37.78]}};var Vl={"arnold-forster-studies-in-dreams/0":[["clodd-myths-and-dreams",0,1,"Preface"]],"arnold-forster-studies-in-dreams/1":[["lang-book-of-dreams-and-ghosts",1,1,"Chapter I. Dreams"]],"arnold-forster-studies-in-dreams/2":[["hamilton-incubation",3,44,"Dream Interpretation"],["ellis-world-of-dreams",7,24,"Dream Interpretation"],["mackay-extraordinary-popular-delusions",6,100,"Dream Interpretation"]],"arnold-forster-studies-in-dreams/4":[["ellis-world-of-dreams",7,56,"Lucid Dreaming"],["lang-book-of-dreams-and-ghosts",1,17,"Lucid Dreaming"]],"arnold-forster-studies-in-dreams/5":[["ellis-world-of-dreams",8,37,"Dream Journals"],["lang-book-of-dreams-and-ghosts",2,1,"Dream Journals"]],"arnold-forster-studies-in-dreams/6":[["ellis-world-of-dreams",8,37,"Dream Journals"],["lang-book-of-dreams-and-ghosts",2,1,"Dream Journals"]],"arnold-forster-studies-in-dreams/7":[["ellis-world-of-dreams",8,2,"Chapter VIII. Dreams of the dead"],["lang-book-of-dreams-and-ghosts",1,1,"Chapter I. Dreams"]],"arnold-forster-studies-in-dreams/8":[["ellis-world-of-dreams",7,2,"Chapter VII. Symbolism in dreams"],["clodd-myths-and-dreams",27,2,"Part II (Dreams), \xA713. Dreams as omens and messages between gods and people"],["lang-book-of-dreams-and-ghosts",2,1,"Chapter II. Dreams and visions"]],"arnold-forster-studies-in-dreams/10":[["lethaby-architecture-mysticism-and-myth",8,1,"Chapter VII. The Labyrinth"]],"arnold-forster-studies-in-dreams/11":[["ellis-world-of-dreams",4,1,"Chapter IV. The senses in dreams"],["clodd-myths-and-dreams",19,1,"Part II (Dreams), \xA75. Belief in the reality of dreams"],["lang-book-of-dreams-and-ghosts",3,1,"Chapter III. Crystal visions"]],"arnold-forster-studies-in-dreams/12":[["brewster-letters-on-natural-magic",2,1,"The Being and Faculties of Man, Chapter II. The senses (editor)"]],"arnold-forster-studies-in-dreams/15":[["clodd-myths-and-dreams",18,1,"Part II (Dreams), \xA74. Belief in virtue in lifeless things"]],"brewster-letters-on-natural-magic/1":[["lang-book-of-dreams-and-ghosts",9,62,"Early Electricity"],["mace-history-of-a-mouthful-of-bread",14,27,"Early Electricity"],["ribot-psychology-of-attention",1,28,"Early Electricity"]],"brewster-letters-on-natural-magic/2":[["arnold-forster-studies-in-dreams",11,2,"Chapter X. Sense impressions in dreams"],["ribot-psychology-of-attention",4,1,"Conclusion"],["ellis-world-of-dreams",4,1,"Chapter IV. The senses in dreams"]],"brewster-letters-on-natural-magic/3":[["arnold-forster-studies-in-dreams",11,2,"Chapter X. Sense impressions in dreams"],["ellis-world-of-dreams",4,1,"Chapter IV. The senses in dreams"]],"brewster-letters-on-natural-magic/4":[["clodd-myths-and-dreams",18,1,"Part II (Dreams), \xA74. Belief in virtue in lifeless things"],["waite-real-history-of-the-rosicrucians",0,1,"Preface"],["lockyer-dawn-of-astronomy",0,1,"Preface"]],"brewster-letters-on-natural-magic/5":[["ribot-psychology-of-attention",4,1,"Conclusion"],["mace-history-of-a-mouthful-of-bread",33,2,"Part II (Animals), Letter XXXII. Mammals, continued (ruminants)"],["clodd-myths-and-dreams",1,2,"Part I (Myth), \xA71. Its primitive meaning"]],"brewster-letters-on-natural-magic/6":[["hamilton-incubation",1,3,"Part I, Chapter I. Introduction"]],"brewster-letters-on-natural-magic/8":[["lang-book-of-dreams-and-ghosts",0,1,"Preface"]],"brewster-letters-on-natural-magic/9":[["hamilton-incubation",1,3,"Part I, Chapter I. Introduction"]],"brewster-letters-on-natural-magic/11":[["clodd-myths-and-dreams",3,2,"Part I (Myth), \xA73a. Personification of nature: the sun and moon"]],"brewster-letters-on-natural-magic/12":[["lang-book-of-dreams-and-ghosts",9,1,"Chapter IX. Ghosts and hauntings"]],"brewster-letters-on-natural-magic/13":[["vitruvius-ten-books-on-architecture",41,2,"Book V, Chapter 5. Sounding vessels in the theatre"]],"brewster-letters-on-natural-magic/16":[["ellis-world-of-dreams",9,35,"Forgotten Inventions"],["vitruvius-ten-books-on-architecture",90,7,"Forgotten Inventions"],["mackay-extraordinary-popular-delusions",7,92,"Forgotten Inventions"]],"brewster-letters-on-natural-magic/17":[["waite-real-history-of-the-rosicrucians",1,31,"Alchemy"],["mace-history-of-a-mouthful-of-bread",22,2,"Part I (Man), Letter XXI. Combustion"]],"brewster-letters-on-natural-magic/18":[["ditchfield-vanishing-england",0,3,"Airships & Early Aviation"],["mace-history-of-a-mouthful-of-bread",38,6,"Airships & Early Aviation"],["ellis-world-of-dreams",6,26,"Airships & Early Aviation"]],"brewster-letters-on-natural-magic/19":[["lang-book-of-dreams-and-ghosts",2,1,"Chapter II. Dreams and visions"],["clodd-myths-and-dreams",6,1,"Part I (Myth), \xA73d. Personification of nature: storm and lightning"]],"brewster-letters-on-natural-magic/20":[["clodd-myths-and-dreams",24,1,"Part II (Dreams), \xA710. Souls in animals, plants and lifeless things"]],"bulfinch-age-of-fable/0":[["lethaby-architecture-mysticism-and-myth",3,5,"Mythology"],["olcott-sun-lore-of-all-ages",3,20,"Mythology"],["lockyer-dawn-of-astronomy",0,10,"Mythology"]],"bulfinch-age-of-fable/1":[["olcott-sun-lore-of-all-ages",3,21,"Solar Mythology"],["clodd-myths-and-dreams",9,31,"Solar Mythology"],["hulme-symbolism-in-christian-art",3,26,"Solar Mythology"]],"bulfinch-age-of-fable/2":[["olcott-sun-lore-of-all-ages",1,1,"Chapter I. Solar Creation Myths"],["clodd-myths-and-dreams",14,2,"Part I (Myth), \xA79. Conclusion"],["vitruvius-ten-books-on-architecture",73,3,"Book VIII, Introduction"]],"bulfinch-age-of-fable/16":[["clodd-myths-and-dreams",3,2,"Part I (Myth), \xA73a. Personification of nature: the sun and moon"],["hulme-symbolism-in-christian-art",8,1,"Chapter IX. Animal forms"]],"bulfinch-age-of-fable/23":[["matthews-mazes-and-labyrinths",4,3,"Chapter IV. The Cretan Labyrinth: the story of Theseus and the Minotaur"]],"bulfinch-age-of-fable/28":[["vitruvius-ten-books-on-architecture",80,3,"Book IX, Introduction"]],"bulfinch-age-of-fable/29":[["lethaby-architecture-mysticism-and-myth",8,1,"Chapter VII. The Labyrinth"]],"bulfinch-age-of-fable/34":[["layard-discoveries-at-nineveh",12,1,"Buried Cities"],["stein-sand-buried-ruins-of-khotan",29,10,"Buried Cities"],["hamilton-incubation",1,22,"Dream Temples"]],"bulfinch-age-of-fable/35":[["lethaby-architecture-mysticism-and-myth",3,5,"Mythology"],["olcott-sun-lore-of-all-ages",3,20,"Mythology"],["lockyer-dawn-of-astronomy",0,10,"Mythology"]],"bulfinch-age-of-fable/37":[["clodd-myths-and-dreams",13,0,"Part I (Myth), \xA78. Myth among the Hebrews"],["olcott-sun-lore-of-all-ages",7,2,"Chapter VII. Sun Worship (continued)"]],"bulfinch-age-of-fable/38":[["olcott-sun-lore-of-all-ages",4,2,"Chapter IV. Solar Mythology (continued)"]],"clodd-myths-and-dreams/0":[["olcott-sun-lore-of-all-ages",1,1,"Chapter I. Solar Creation Myths"],["arnold-forster-studies-in-dreams",0,1,"Foreword, by Morton Prince"],["lang-book-of-dreams-and-ghosts",0,1,"Preface"]],"clodd-myths-and-dreams/1":[["lethaby-architecture-mysticism-and-myth",2,2,"Chapter I. The World Fabric"],["waite-real-history-of-the-rosicrucians",0,1,"Preface"],["olcott-sun-lore-of-all-ages",1,1,"Chapter I. Solar Creation Myths"]],"clodd-myths-and-dreams/3":[["olcott-sun-lore-of-all-ages",10,2,"Chapter X. Solar Omens, Traditions, and Superstitions"],["bulfinch-age-of-fable",16,3,"Chapter XVI. Monsters: giants, Sphinx, Pegasus and Chimaera, Centaurs, Griffin, Pygmies"],["brewster-letters-on-natural-magic",11,1,"Letter VI. Natural spectres and mirage"]],"clodd-myths-and-dreams/4":[["olcott-sun-lore-of-all-ages",3,21,"Solar Mythology"],["bulfinch-age-of-fable",1,29,"Solar Mythology"],["hulme-symbolism-in-christian-art",3,26,"Solar Mythology"]],"clodd-myths-and-dreams/5":[["vitruvius-ten-books-on-architecture",73,3,"Book VIII, Introduction"],["olcott-sun-lore-of-all-ages",1,1,"Chapter I. Solar Creation Myths"]],"clodd-myths-and-dreams/6":[["olcott-sun-lore-of-all-ages",1,1,"Chapter I. Solar Creation Myths"],["brewster-letters-on-natural-magic",19,3,"Additional Phenomena, Chapter I. Mirage, Pepper's Ghost and newer illusions (editor)"]],"clodd-myths-and-dreams/8":[["hulme-symbolism-in-christian-art",6,27,"Scripture & Apocrypha"],["waite-real-history-of-the-rosicrucians",6,229,"Scripture & Apocrypha"]],"clodd-myths-and-dreams/9":[["olcott-sun-lore-of-all-ages",3,21,"Solar Mythology"],["bulfinch-age-of-fable",1,29,"Solar Mythology"],["hulme-symbolism-in-christian-art",3,26,"Solar Mythology"]],"clodd-myths-and-dreams/10":[["mace-history-of-a-mouthful-of-bread",33,2,"Part II (Animals), Letter XXXII. Mammals, continued (ruminants)"]],"clodd-myths-and-dreams/12":[["earle-home-life-in-colonial-days",17,43,"Herbs"],["mackay-extraordinary-popular-delusions",6,124,"Herbs"],["matthews-mazes-and-labyrinths",13,10,"Herbs"]],"clodd-myths-and-dreams/13":[["bulfinch-age-of-fable",37,3,"Chapter XXXVII. Eastern mythology: Zoroaster, Hindu mythology, castes, Buddha, Grand Lama"],["hulme-symbolism-in-christian-art",6,1,"Chapter VII. The Church, types, sibyls, apostles, evangelists and saints"]],"clodd-myths-and-dreams/14":[["bulfinch-age-of-fable",35,3,"Chapter XXXV. Origin of mythology, statues of gods and goddesses, poets of mythology"],["mace-history-of-a-mouthful-of-bread",42,1,"Conclusion"]],"clodd-myths-and-dreams/15":[["ditchfield-vanishing-england",7,2,"Chapter VIII. The destruction of prehistoric remains"],["stein-sand-buried-ruins-of-khotan",25,1,"Chapter XXV. Discoveries in an antique rubbish heap"]],"clodd-myths-and-dreams/18":[["brewster-letters-on-natural-magic",4,1,"The Being and Faculties of Man, Chapter IV. Darkness, secrecy and table-turning (editor)"],["arnold-forster-studies-in-dreams",15,2,"Chapter XIV. Moral sense in dreams"]],"clodd-myths-and-dreams/19":[["hamilton-incubation",1,3,"Folklore of Sleep"],["ellis-world-of-dreams",8,45,"Folklore of Sleep"]],"clodd-myths-and-dreams/20":[["hamilton-incubation",1,3,"Part I, Chapter I. Introduction"],["ellis-world-of-dreams",10,2,"Chapter X. Conclusion"]],"clodd-myths-and-dreams/24":[["hulme-symbolism-in-christian-art",5,1,"Chapter VI. The soul, angels, devils, hell, the serpent and the dragon"],["brewster-letters-on-natural-magic",20,1,"Additional Phenomena, Chapter II. Suspended animation and life (editor)"]],"clodd-myths-and-dreams/25":[["lang-book-of-dreams-and-ghosts",1,1,"Chapter I. Dreams"]],"clodd-myths-and-dreams/26":[["ribot-psychology-of-attention",1,4,"Psychology"],["brewster-letters-on-natural-magic",1,6,"Psychology"],["ellis-world-of-dreams",9,101,"Psychology"]],"clodd-myths-and-dreams/27":[["hamilton-incubation",7,10,"Fasting Traditions & Research"],["hulme-symbolism-in-christian-art",1,31,"Fasting Traditions & Research"],["mace-history-of-a-mouthful-of-bread",35,23,"Fasting Traditions & Research"]],"ditchfield-vanishing-england/0":[["mace-history-of-a-mouthful-of-bread",38,6,"Airships & Early Aviation"],["ellis-world-of-dreams",6,26,"Airships & Early Aviation"],["brewster-letters-on-natural-magic",18,39,"Airships & Early Aviation"]],"ditchfield-vanishing-england/2":[["vitruvius-ten-books-on-architecture",102,10,"Ancient Engineering"],["brewster-letters-on-natural-magic",16,125,"Ancient Engineering"]],"ditchfield-vanishing-england/3":[["earle-home-life-in-colonial-days",15,4,"Historic Buildings"]],"ditchfield-vanishing-england/4":[["lethaby-architecture-mysticism-and-myth",1,1,"Old World & Architecture"]],"ditchfield-vanishing-england/7":[["clodd-myths-and-dreams",15,2,"Part II (Dreams), \xA71. 'Savage' and civilised man (Clodd's terms)"]],"ditchfield-vanishing-england/11":[["wilson-agriculture-of-the-hidatsa",15,2,"Historical Maps"],["stein-sand-buried-ruins-of-khotan",9,36,"Historical Maps"],["lockyer-dawn-of-astronomy",13,18,"Historical Maps"]],"ditchfield-vanishing-england/16":[["stein-sand-buried-ruins-of-khotan",26,1,"Chapter XXVI. Deciphering the ancient documents on wood and leather"]],"ditchfield-vanishing-england/19":[["stein-sand-buried-ruins-of-khotan",25,1,"Chapter XXV. Discoveries in an antique rubbish heap"]],"earle-home-life-in-colonial-days/7":[["brewster-letters-on-natural-magic",18,3,"Fermentation"],["waite-real-history-of-the-rosicrucians",17,23,"Fermentation"],["vitruvius-ten-books-on-architecture",55,7,"Fermentation"]],"earle-home-life-in-colonial-days/10":[["olcott-sun-lore-of-all-ages",12,46,"Fraternal Symbols"],["waite-real-history-of-the-rosicrucians",17,78,"Fraternal Symbols"]],"earle-home-life-in-colonial-days/11":[["lang-historical-mysteries",9,27,"Journaling"],["ellis-world-of-dreams",8,27,"Journaling"]],"earle-home-life-in-colonial-days/15":[["ditchfield-vanishing-england",3,93,"Historic Buildings"]],"earle-home-life-in-colonial-days/17":[["wilson-agriculture-of-the-hidatsa",12,11,"Gardening"],["matthews-mazes-and-labyrinths",13,12,"Gardening"],["lethaby-architecture-mysticism-and-myth",8,8,"Gardening"]],"ellis-world-of-dreams/0":[["lang-book-of-dreams-and-ghosts",1,1,"Chapter I. Dreams"],["hamilton-incubation",1,3,"Part I, Chapter I. Introduction"],["arnold-forster-studies-in-dreams",2,2,"Chapter I. Introductory"]],"ellis-world-of-dreams/1":[["lang-book-of-dreams-and-ghosts",1,1,"Chapter I. Dreams"],["clodd-myths-and-dreams",19,1,"Part II (Dreams), \xA75. Belief in the reality of dreams"],["arnold-forster-studies-in-dreams",11,2,"Chapter X. Sense impressions in dreams"]],"ellis-world-of-dreams/2":[["arnold-forster-studies-in-dreams",11,2,"Chapter X. Sense impressions in dreams"],["lang-book-of-dreams-and-ghosts",3,1,"Chapter III. Crystal visions"],["clodd-myths-and-dreams",19,1,"Part II (Dreams), \xA75. Belief in the reality of dreams"]],"ellis-world-of-dreams/3":[["arnold-forster-studies-in-dreams",11,2,"Chapter X. Sense impressions in dreams"],["clodd-myths-and-dreams",19,1,"Part II (Dreams), \xA75. Belief in the reality of dreams"]],"ellis-world-of-dreams/4":[["arnold-forster-studies-in-dreams",4,12,"Lucid Dreaming"],["lang-book-of-dreams-and-ghosts",1,17,"Lucid Dreaming"]],"ellis-world-of-dreams/5":[["arnold-forster-studies-in-dreams",11,2,"Chapter X. Sense impressions in dreams"],["clodd-myths-and-dreams",19,1,"Part II (Dreams), \xA75. Belief in the reality of dreams"],["lang-book-of-dreams-and-ghosts",1,1,"Chapter I. Dreams"]],"ellis-world-of-dreams/6":[["ditchfield-vanishing-england",0,3,"Airships & Early Aviation"],["mace-history-of-a-mouthful-of-bread",38,6,"Airships & Early Aviation"],["brewster-letters-on-natural-magic",18,39,"Airships & Early Aviation"]],"ellis-world-of-dreams/7":[["hulme-symbolism-in-christian-art",4,30,"Cathedral Symbolism"],["lethaby-architecture-mysticism-and-myth",8,2,"Cathedral Symbolism"],["hamilton-incubation",18,7,"Cathedral Symbolism"]],"ellis-world-of-dreams/8":[["arnold-forster-studies-in-dreams",6,14,"Dream Journals"],["lang-book-of-dreams-and-ghosts",2,1,"Dream Journals"],["clodd-myths-and-dreams",19,7,"Folklore of Sleep"]],"ellis-world-of-dreams/9":[["brewster-letters-on-natural-magic",16,99,"Forgotten Inventions"],["vitruvius-ten-books-on-architecture",90,7,"Forgotten Inventions"],["mackay-extraordinary-popular-delusions",7,92,"Forgotten Inventions"]],"ellis-world-of-dreams/10":[["clodd-myths-and-dreams",19,1,"Part II (Dreams), \xA75. Belief in the reality of dreams"],["arnold-forster-studies-in-dreams",11,2,"Chapter X. Sense impressions in dreams"],["lang-book-of-dreams-and-ghosts",1,1,"Chapter I. Dreams"]],"hamilton-incubation/1":[["bulfinch-age-of-fable",34,85,"Dream Temples"],["clodd-myths-and-dreams",19,7,"Folklore of Sleep"],["ellis-world-of-dreams",8,45,"Folklore of Sleep"]],"hamilton-incubation/3":[["ellis-world-of-dreams",7,24,"Dream Interpretation"],["mackay-extraordinary-popular-delusions",6,100,"Dream Interpretation"],["arnold-forster-studies-in-dreams",2,7,"Dream Interpretation"]],"hamilton-incubation/5":[["lockyer-dawn-of-astronomy",30,2,"Chapter XXX. The Temple-Stars"]],"hamilton-incubation/7":[["clodd-myths-and-dreams",27,3,"Fasting Traditions & Research"],["hulme-symbolism-in-christian-art",1,31,"Fasting Traditions & Research"],["mace-history-of-a-mouthful-of-bread",35,23,"Fasting Traditions & Research"]],"hamilton-incubation/9":[["lockyer-dawn-of-astronomy",29,2,"Chapter XXIX. The Mythology of Isis and Osiris"]],"hamilton-incubation/18":[["ellis-world-of-dreams",7,70,"Cathedral Symbolism"],["hulme-symbolism-in-christian-art",4,30,"Cathedral Symbolism"],["lethaby-architecture-mysticism-and-myth",8,2,"Cathedral Symbolism"]],"hulme-symbolism-in-christian-art/1":[["hamilton-incubation",7,10,"Fasting Traditions & Research"],["clodd-myths-and-dreams",27,3,"Fasting Traditions & Research"],["mace-history-of-a-mouthful-of-bread",35,23,"Fasting Traditions & Research"]],"hulme-symbolism-in-christian-art/3":[["olcott-sun-lore-of-all-ages",3,21,"Solar Mythology"],["clodd-myths-and-dreams",9,31,"Solar Mythology"],["bulfinch-age-of-fable",1,29,"Solar Mythology"]],"hulme-symbolism-in-christian-art/4":[["ellis-world-of-dreams",7,70,"Cathedral Symbolism"],["lethaby-architecture-mysticism-and-myth",8,2,"Cathedral Symbolism"],["hamilton-incubation",18,7,"Cathedral Symbolism"]],"hulme-symbolism-in-christian-art/5":[["waite-real-history-of-the-rosicrucians",1,18,"Symbols & Signs"],["olcott-sun-lore-of-all-ages",12,69,"Symbols & Signs"],["lethaby-architecture-mysticism-and-myth",13,35,"Symbols & Signs"]],"hulme-symbolism-in-christian-art/6":[["clodd-myths-and-dreams",8,10,"Scripture & Apocrypha"],["waite-real-history-of-the-rosicrucians",6,229,"Scripture & Apocrypha"]],"hulme-symbolism-in-christian-art/8":[["mace-history-of-a-mouthful-of-bread",30,3,"Part II (Animals), Letter XXIX. Classification of animals"],["bulfinch-age-of-fable",16,3,"Chapter XVI. Monsters: giants, Sphinx, Pegasus and Chimaera, Centaurs, Griffin, Pygmies"]],"hulme-symbolism-in-christian-art/9":[["waite-real-history-of-the-rosicrucians",1,18,"Symbols & Signs"],["olcott-sun-lore-of-all-ages",12,69,"Symbols & Signs"],["lethaby-architecture-mysticism-and-myth",13,35,"Symbols & Signs"]],"hulme-symbolism-in-christian-art/10":[["vitruvius-ten-books-on-architecture",81,2,"Book IX, Chapter 1. The zodiac and the planets"]],"hulme-symbolism-in-christian-art/11":[["waite-real-history-of-the-rosicrucians",20,1,"Appendix of Additional Documents"]],"lang-book-of-dreams-and-ghosts/0":[["clodd-myths-and-dreams",0,1,"Preface"],["brewster-letters-on-natural-magic",8,1,"Letter III. Apparitions and the case of Mrs. A."]],"lang-book-of-dreams-and-ghosts/1":[["ellis-world-of-dreams",7,56,"Lucid Dreaming"],["arnold-forster-studies-in-dreams",4,12,"Lucid Dreaming"]],"lang-book-of-dreams-and-ghosts/2":[["ellis-world-of-dreams",8,37,"Dream Journals"],["arnold-forster-studies-in-dreams",6,14,"Dream Journals"]],"lang-book-of-dreams-and-ghosts/3":[["arnold-forster-studies-in-dreams",11,2,"Chapter X. Sense impressions in dreams"],["clodd-myths-and-dreams",19,1,"Part II (Dreams), \xA75. Belief in the reality of dreams"],["ellis-world-of-dreams",2,1,"Chapter II. The elements of dream life"]],"lang-book-of-dreams-and-ghosts/4":[["brewster-letters-on-natural-magic",19,3,"Additional Phenomena, Chapter I. Mirage, Pepper's Ghost and newer illusions (editor)"]],"lang-book-of-dreams-and-ghosts/6":[["brewster-letters-on-natural-magic",19,3,"Additional Phenomena, Chapter I. Mirage, Pepper's Ghost and newer illusions (editor)"],["ellis-world-of-dreams",8,2,"Chapter VIII. Dreams of the dead"],["bulfinch-age-of-fable",35,3,"Chapter XXXV. Origin of mythology, statues of gods and goddesses, poets of mythology"]],"lang-book-of-dreams-and-ghosts/9":[["mace-history-of-a-mouthful-of-bread",14,27,"Early Electricity"],["brewster-letters-on-natural-magic",1,10,"Early Electricity"],["ribot-psychology-of-attention",1,28,"Early Electricity"]],"lang-book-of-dreams-and-ghosts/14":[["ribot-psychology-of-attention",2,14,"Habits"]],"lang-historical-mysteries/3":[["matthews-mazes-and-labyrinths",1,19,"Historical Mysteries"]],"lang-historical-mysteries/9":[["earle-home-life-in-colonial-days",11,6,"Journaling"],["ellis-world-of-dreams",8,27,"Journaling"]],"layard-discoveries-at-nineveh/0":[["mace-history-of-a-mouthful-of-bread",0,1,"Translator's preface (extracts)"],["waite-real-history-of-the-rosicrucians",20,1,"Appendix of Additional Documents"]],"layard-discoveries-at-nineveh/1":[["stein-sand-buried-ruins-of-khotan",25,1,"Chapter XXV. Discoveries in an antique rubbish heap"]],"layard-discoveries-at-nineveh/2":[["stein-sand-buried-ruins-of-khotan",28,16,"Forgotten Cities"]],"layard-discoveries-at-nineveh/12":[["stein-sand-buried-ruins-of-khotan",29,10,"Buried Cities"],["bulfinch-age-of-fable",34,64,"Buried Cities"]],"layard-discoveries-at-nineveh/14":[["stein-sand-buried-ruins-of-khotan",18,1,"Chapter XVIII. Excavation of Buddhist shrines"],["lockyer-dawn-of-astronomy",22,2,"Chapter XXII. Star-Cults (continued): Amen-t and Khons"]],"lethaby-architecture-mysticism-and-myth/0":[["vitruvius-ten-books-on-architecture",21,2,"Book III, Chapter 1. On symmetry: in temples and in the human body"]],"lethaby-architecture-mysticism-and-myth/1":[["ditchfield-vanishing-england",4,13,"Old World & Architecture"]],"lethaby-architecture-mysticism-and-myth/2":[["lockyer-dawn-of-astronomy",1,4,"Ancient Civilizations"],["matthews-mazes-and-labyrinths",8,12,"Ancient Civilizations"]],"lethaby-architecture-mysticism-and-myth/3":[["waite-real-history-of-the-rosicrucians",1,95,"Initiation & Ritual"],["olcott-sun-lore-of-all-ages",12,55,"Initiation & Ritual"],["lockyer-dawn-of-astronomy",19,51,"Initiation & Ritual"]],"lethaby-architecture-mysticism-and-myth/4":[["vitruvius-ten-books-on-architecture",21,2,"Book III, Chapter 1. On symmetry: in temples and in the human body"]],"lethaby-architecture-mysticism-and-myth/8":[["waite-real-history-of-the-rosicrucians",1,95,"Initiation & Ritual"],["olcott-sun-lore-of-all-ages",12,55,"Initiation & Ritual"],["lockyer-dawn-of-astronomy",19,51,"Initiation & Ritual"]],"lethaby-architecture-mysticism-and-myth/9":[["olcott-sun-lore-of-all-ages",7,95,"Sun Temples"],["lockyer-dawn-of-astronomy",17,35,"Sun Temples"]],"lethaby-architecture-mysticism-and-myth/11":[["lockyer-dawn-of-astronomy",30,4,"Ancient Astronomy"],["clodd-myths-and-dreams",9,10,"Ancient Astronomy"],["mackay-extraordinary-popular-delusions",6,45,"Ancient Astronomy"]],"lethaby-architecture-mysticism-and-myth/13":[["hulme-symbolism-in-christian-art",5,82,"Symbols & Signs"],["waite-real-history-of-the-rosicrucians",1,18,"Symbols & Signs"],["olcott-sun-lore-of-all-ages",12,69,"Symbols & Signs"]],"lockyer-dawn-of-astronomy/0":[["bulfinch-age-of-fable",0,1,"Mythology"],["lethaby-architecture-mysticism-and-myth",3,5,"Mythology"],["olcott-sun-lore-of-all-ages",3,20,"Mythology"]],"lockyer-dawn-of-astronomy/1":[["matthews-mazes-and-labyrinths",8,12,"Ancient Civilizations"],["lethaby-architecture-mysticism-and-myth",2,39,"Ancient Civilizations"],["olcott-sun-lore-of-all-ages",12,33,"Sacred Geometry"]],"lockyer-dawn-of-astronomy/2":[["hamilton-incubation",1,3,"Part I, Chapter I. Introduction"],["matthews-mazes-and-labyrinths",3,3,"Chapter III. The Egyptian Labyrinth: accounts of later explorers"]],"lockyer-dawn-of-astronomy/3":[["olcott-sun-lore-of-all-ages",13,2,"Chapter XIII. The Sun Revealed by Science"]],"lockyer-dawn-of-astronomy/4":[["olcott-sun-lore-of-all-ages",7,2,"Chapter VII. Sun Worship (continued)"]],"lockyer-dawn-of-astronomy/5":[["vitruvius-ten-books-on-architecture",83,2,"Book IX, Chapter 3. The course of the sun through the twelve signs"],["olcott-sun-lore-of-all-ages",1,1,"Chapter I. Solar Creation Myths"],["clodd-myths-and-dreams",3,2,"Part I (Myth), \xA73a. Personification of nature: the sun and moon"]],"lockyer-dawn-of-astronomy/6":[["olcott-sun-lore-of-all-ages",6,0,"Chapter VI. Sun Worship"]],"lockyer-dawn-of-astronomy/7":[["vitruvius-ten-books-on-architecture",22,2,"Book III, Chapter 2. Classification of temples"]],"lockyer-dawn-of-astronomy/10":[["olcott-sun-lore-of-all-ages",7,2,"Chapter VII. Sun Worship (continued)"]],"lockyer-dawn-of-astronomy/12":[["olcott-sun-lore-of-all-ages",12,57,"Solstices & Equinoxes"],["vitruvius-ten-books-on-architecture",87,9,"Solstices & Equinoxes"]],"lockyer-dawn-of-astronomy/13":[["wilson-agriculture-of-the-hidatsa",15,2,"Historical Maps"],["ditchfield-vanishing-england",11,1,"Historical Maps"],["stein-sand-buried-ruins-of-khotan",9,36,"Historical Maps"]],"lockyer-dawn-of-astronomy/14":[["vitruvius-ten-books-on-architecture",84,2,"Book IX, Chapter 4. The northern constellations"],["olcott-sun-lore-of-all-ages",5,2,"Chapter V. Solar Folk-Lore"]],"lockyer-dawn-of-astronomy/15":[["lethaby-architecture-mysticism-and-myth",3,16,"Sacred Architecture"],["olcott-sun-lore-of-all-ages",11,30,"Sacred Architecture"],["vitruvius-ten-books-on-architecture",22,20,"Sacred Architecture"]],"lockyer-dawn-of-astronomy/16":[["vitruvius-ten-books-on-architecture",31,2,"Book IV, Chapter 5. How the temple should face"]],"lockyer-dawn-of-astronomy/17":[["olcott-sun-lore-of-all-ages",7,95,"Sun Temples"],["lethaby-architecture-mysticism-and-myth",3,28,"Sun Temples"]],"lockyer-dawn-of-astronomy/18":[["stein-sand-buried-ruins-of-khotan",18,1,"Chapter XVIII. Excavation of Buddhist shrines"],["hamilton-incubation",5,2,"Part I, Chapter V. Asklepios at Athens and Kos"]],"lockyer-dawn-of-astronomy/19":[["waite-real-history-of-the-rosicrucians",1,95,"Initiation & Ritual"],["olcott-sun-lore-of-all-ages",12,55,"Initiation & Ritual"],["lethaby-architecture-mysticism-and-myth",8,86,"Initiation & Ritual"]],"lockyer-dawn-of-astronomy/20":[["vitruvius-ten-books-on-architecture",31,2,"Book IV, Chapter 5. How the temple should face"],["clodd-myths-and-dreams",4,1,"Part I (Myth), \xA73b. Personification of nature: the stars"]],"lockyer-dawn-of-astronomy/21":[["bulfinch-age-of-fable",0,1,"Mythology"],["lethaby-architecture-mysticism-and-myth",3,5,"Mythology"],["olcott-sun-lore-of-all-ages",3,20,"Mythology"]],"lockyer-dawn-of-astronomy/22":[["layard-discoveries-at-nineveh",14,1,"Chapter 13. Kouyunjik, the size of Nineveh, and farewell"],["hamilton-incubation",5,2,"Part I, Chapter V. Asklepios at Athens and Kos"],["stein-sand-buried-ruins-of-khotan",18,1,"Chapter XVIII. Excavation of Buddhist shrines"]],"lockyer-dawn-of-astronomy/29":[["hamilton-incubation",9,1,"Part I, Chapter IX. Isis and Serapis"],["bulfinch-age-of-fable",35,3,"Chapter XXXV. Origin of mythology, statues of gods and goddesses, poets of mythology"]],"lockyer-dawn-of-astronomy/30":[["clodd-myths-and-dreams",9,10,"Ancient Astronomy"],["lethaby-architecture-mysticism-and-myth",11,55,"Ancient Astronomy"],["mackay-extraordinary-popular-delusions",6,45,"Ancient Astronomy"]],"lockyer-dawn-of-astronomy/31":[["olcott-sun-lore-of-all-ages",7,95,"Sun Temples"],["lethaby-architecture-mysticism-and-myth",3,28,"Sun Temples"]],"lockyer-dawn-of-astronomy/32":[["matthews-mazes-and-labyrinths",8,12,"Ancient Civilizations"],["lethaby-architecture-mysticism-and-myth",2,39,"Ancient Civilizations"]],"lockyer-dawn-of-astronomy/35":[["bulfinch-age-of-fable",35,3,"Chapter XXXV. Origin of mythology, statues of gods and goddesses, poets of mythology"]],"lockyer-dawn-of-astronomy/37":[["olcott-sun-lore-of-all-ages",12,57,"Solstices & Equinoxes"],["vitruvius-ten-books-on-architecture",87,9,"Solstices & Equinoxes"]],"lockyer-dawn-of-astronomy/38":[["vitruvius-ten-books-on-architecture",21,2,"Book III, Chapter 1. On symmetry: in temples and in the human body"]],"mace-history-of-a-mouthful-of-bread/0":[["vitruvius-ten-books-on-architecture",0,1,"Editor's preface (A. A. Howard, 1914)"],["layard-discoveries-at-nineveh",0,1,"Preface to the abridgment"],["waite-real-history-of-the-rosicrucians",20,1,"Appendix of Additional Documents"]],"mace-history-of-a-mouthful-of-bread/13":[["ribot-psychology-of-attention",4,7,"Nutrition"],["vitruvius-ten-books-on-architecture",73,5,"Nutrition"]],"mace-history-of-a-mouthful-of-bread/14":[["lang-book-of-dreams-and-ghosts",9,62,"Early Electricity"],["brewster-letters-on-natural-magic",1,10,"Early Electricity"],["ribot-psychology-of-attention",1,28,"Early Electricity"]],"mace-history-of-a-mouthful-of-bread/22":[["brewster-letters-on-natural-magic",18,1,"Letter XIII. Burning ground, natural gas, gems and laughing gas"]],"mace-history-of-a-mouthful-of-bread/27":[["ribot-psychology-of-attention",4,7,"Nutrition"],["vitruvius-ten-books-on-architecture",73,5,"Nutrition"]],"mace-history-of-a-mouthful-of-bread/30":[["clodd-myths-and-dreams",10,1,"Part I (Myth), \xA75. Belief in metamorphosis into animals"],["hulme-symbolism-in-christian-art",8,1,"Chapter IX. Animal forms"]],"mace-history-of-a-mouthful-of-bread/33":[["clodd-myths-and-dreams",10,1,"Part I (Myth), \xA75. Belief in metamorphosis into animals"],["brewster-letters-on-natural-magic",5,1,"The Being and Faculties of Man, Chapter V. Phrenology and opinion (editor)"]],"mace-history-of-a-mouthful-of-bread/35":[["hamilton-incubation",7,10,"Fasting Traditions & Research"],["clodd-myths-and-dreams",27,3,"Fasting Traditions & Research"],["hulme-symbolism-in-christian-art",1,31,"Fasting Traditions & Research"]],"mace-history-of-a-mouthful-of-bread/38":[["ditchfield-vanishing-england",0,3,"Airships & Early Aviation"],["ellis-world-of-dreams",6,26,"Airships & Early Aviation"],["brewster-letters-on-natural-magic",18,39,"Airships & Early Aviation"]],"mace-history-of-a-mouthful-of-bread/42":[["clodd-myths-and-dreams",14,2,"Part I (Myth), \xA79. Conclusion"]],"mackay-extraordinary-popular-delusions/4":[["waite-real-history-of-the-rosicrucians",10,27,"Grimoires & Esoterica"],["vitruvius-ten-books-on-architecture",73,3,"Book VIII, Introduction"]],"mackay-extraordinary-popular-delusions/6":[["lockyer-dawn-of-astronomy",30,4,"Ancient Astronomy"],["clodd-myths-and-dreams",9,10,"Ancient Astronomy"],["lethaby-architecture-mysticism-and-myth",11,55,"Ancient Astronomy"]],"mackay-extraordinary-popular-delusions/7":[["brewster-letters-on-natural-magic",16,99,"Forgotten Inventions"],["ellis-world-of-dreams",9,35,"Forgotten Inventions"],["vitruvius-ten-books-on-architecture",90,7,"Forgotten Inventions"]],"matthews-mazes-and-labyrinths/0":[["ribot-psychology-of-attention",0,1,"Introductory"]],"matthews-mazes-and-labyrinths/1":[["lang-historical-mysteries",3,1,"Historical Mysteries"],["lethaby-architecture-mysticism-and-myth",8,85,"Labyrinths"]],"matthews-mazes-and-labyrinths/2":[["lockyer-dawn-of-astronomy",2,2,"Chapter II. The First Glimpses of Egyptian Astronomy"]],"matthews-mazes-and-labyrinths/3":[["lockyer-dawn-of-astronomy",2,2,"Chapter II. The First Glimpses of Egyptian Astronomy"]],"matthews-mazes-and-labyrinths/4":[["bulfinch-age-of-fable",23,3,"Chapter XXIII. Achelous and Hercules, Admetus and Alcestis, Antigone, Penelope"]],"matthews-mazes-and-labyrinths/6":[["lockyer-dawn-of-astronomy",1,4,"Ancient Civilizations"],["lethaby-architecture-mysticism-and-myth",2,39,"Ancient Civilizations"]],"matthews-mazes-and-labyrinths/8":[["lockyer-dawn-of-astronomy",1,4,"Ancient Civilizations"],["lethaby-architecture-mysticism-and-myth",2,39,"Ancient Civilizations"]],"matthews-mazes-and-labyrinths/13":[["wilson-agriculture-of-the-hidatsa",12,11,"Gardening"],["earle-home-life-in-colonial-days",17,52,"Gardening"],["lethaby-architecture-mysticism-and-myth",8,8,"Gardening"]],"matthews-mazes-and-labyrinths/16":[["wilson-agriculture-of-the-hidatsa",12,11,"Gardening"],["earle-home-life-in-colonial-days",17,52,"Gardening"],["lethaby-architecture-mysticism-and-myth",8,8,"Gardening"]],"matthews-mazes-and-labyrinths/18":[["lethaby-architecture-mysticism-and-myth",8,1,"Chapter VII. The Labyrinth"]],"matthews-mazes-and-labyrinths/22":[["lethaby-architecture-mysticism-and-myth",8,85,"Labyrinths"]],"olcott-sun-lore-of-all-ages/1":[["clodd-myths-and-dreams",9,2,"Part I (Myth), \xA74. The solar theory of myth"],["bulfinch-age-of-fable",2,2,"Chapter II. Prometheus and Pandora"],["lockyer-dawn-of-astronomy",5,2,"Chapter V. The Yearly Path of the Sun-God"]],"olcott-sun-lore-of-all-ages/2":[["bulfinch-age-of-fable",35,3,"Chapter XXXV. Origin of mythology, statues of gods and goddesses, poets of mythology"],["lockyer-dawn-of-astronomy",31,2,"Chapter XXXI. The History of Sun-Worship at Annu and Thebes"]],"olcott-sun-lore-of-all-ages/3":[["clodd-myths-and-dreams",9,31,"Solar Mythology"],["bulfinch-age-of-fable",1,29,"Solar Mythology"],["hulme-symbolism-in-christian-art",3,26,"Solar Mythology"]],"olcott-sun-lore-of-all-ages/4":[["clodd-myths-and-dreams",9,31,"Solar Mythology"],["bulfinch-age-of-fable",1,29,"Solar Mythology"],["hulme-symbolism-in-christian-art",3,26,"Solar Mythology"]],"olcott-sun-lore-of-all-ages/5":[["bulfinch-age-of-fable",35,3,"Chapter XXXV. Origin of mythology, statues of gods and goddesses, poets of mythology"],["lockyer-dawn-of-astronomy",14,2,"Chapter XIV. The Circumpolar Constellations: the Myth of Horus"]],"olcott-sun-lore-of-all-ages/6":[["lockyer-dawn-of-astronomy",6,2,"Chapter VI. The Probable Hor-shesu Worship"]],"olcott-sun-lore-of-all-ages/7":[["lockyer-dawn-of-astronomy",17,35,"Sun Temples"],["lethaby-architecture-mysticism-and-myth",3,28,"Sun Temples"]],"olcott-sun-lore-of-all-ages/8":[["clodd-myths-and-dreams",6,1,"Part I (Myth), \xA73d. Personification of nature: storm and lightning"]],"olcott-sun-lore-of-all-ages/9":[["lockyer-dawn-of-astronomy",1,2,"Chapter I. The Worship of the Sun and the Dawn"]],"olcott-sun-lore-of-all-ages/10":[["clodd-myths-and-dreams",3,2,"Part I (Myth), \xA73a. Personification of nature: the sun and moon"],["hamilton-incubation",1,3,"Part I, Chapter I. Introduction"]],"olcott-sun-lore-of-all-ages/11":[["lethaby-architecture-mysticism-and-myth",3,16,"Sacred Architecture"],["vitruvius-ten-books-on-architecture",22,20,"Sacred Architecture"],["lockyer-dawn-of-astronomy",15,45,"Sacred Architecture"]],"olcott-sun-lore-of-all-ages/12":[["waite-real-history-of-the-rosicrucians",1,95,"Initiation & Ritual"],["lethaby-architecture-mysticism-and-myth",8,86,"Initiation & Ritual"],["lockyer-dawn-of-astronomy",19,51,"Initiation & Ritual"]],"olcott-sun-lore-of-all-ages/13":[["lockyer-dawn-of-astronomy",5,2,"Chapter V. The Yearly Path of the Sun-God"]],"ribot-psychology-of-attention/0":[["matthews-mazes-and-labyrinths",0,1,"Preface"]],"ribot-psychology-of-attention/1":[["lang-book-of-dreams-and-ghosts",9,62,"Early Electricity"],["mace-history-of-a-mouthful-of-bread",14,27,"Early Electricity"],["brewster-letters-on-natural-magic",1,10,"Early Electricity"]],"ribot-psychology-of-attention/2":[["lang-book-of-dreams-and-ghosts",14,42,"Habits"]],"ribot-psychology-of-attention/3":[["mace-history-of-a-mouthful-of-bread",13,19,"Nutrition"],["vitruvius-ten-books-on-architecture",73,5,"Nutrition"],["hulme-symbolism-in-christian-art",1,101,"Political Thought"]],"ribot-psychology-of-attention/4":[["mace-history-of-a-mouthful-of-bread",13,19,"Nutrition"],["vitruvius-ten-books-on-architecture",73,5,"Nutrition"]],"stein-sand-buried-ruins-of-khotan/0":[["layard-discoveries-at-nineveh",2,3,"Chapter 1. First journey in Assyria; Botta's discoveries at Khorsabad"]],"stein-sand-buried-ruins-of-khotan/1":[["layard-discoveries-at-nineveh",2,3,"Chapter 1. First journey in Assyria; Botta's discoveries at Khorsabad"]],"stein-sand-buried-ruins-of-khotan/7":[["layard-discoveries-at-nineveh",2,3,"Chapter 1. First journey in Assyria; Botta's discoveries at Khorsabad"]],"stein-sand-buried-ruins-of-khotan/9":[["wilson-agriculture-of-the-hidatsa",15,2,"Historical Maps"],["ditchfield-vanishing-england",11,1,"Historical Maps"],["lockyer-dawn-of-astronomy",13,18,"Historical Maps"]],"stein-sand-buried-ruins-of-khotan/13":[["layard-discoveries-at-nineveh",2,3,"Chapter 1. First journey in Assyria; Botta's discoveries at Khorsabad"]],"stein-sand-buried-ruins-of-khotan/15":[["layard-discoveries-at-nineveh",2,3,"Chapter 1. First journey in Assyria; Botta's discoveries at Khorsabad"]],"stein-sand-buried-ruins-of-khotan/17":[["layard-discoveries-at-nineveh",2,3,"Chapter 1. First journey in Assyria; Botta's discoveries at Khorsabad"]],"stein-sand-buried-ruins-of-khotan/18":[["lockyer-dawn-of-astronomy",18,2,"Chapter XVIII. The Star-Temples at Karnak"],["layard-discoveries-at-nineveh",14,1,"Chapter 13. Kouyunjik, the size of Nineveh, and farewell"]],"stein-sand-buried-ruins-of-khotan/20":[["ditchfield-vanishing-england",16,2,"Chapter XVII. The disappearance of old documents"]],"stein-sand-buried-ruins-of-khotan/25":[["layard-discoveries-at-nineveh",1,1,"Introduction. What was known of Assyria before the digs"],["ditchfield-vanishing-england",19,1,"Chapter XX. Conclusion"],["clodd-myths-and-dreams",15,2,"Part II (Dreams), \xA71. 'Savage' and civilised man (Clodd's terms)"]],"stein-sand-buried-ruins-of-khotan/26":[["ditchfield-vanishing-england",16,2,"Chapter XVII. The disappearance of old documents"]],"stein-sand-buried-ruins-of-khotan/28":[["layard-discoveries-at-nineveh",2,8,"Forgotten Cities"]],"stein-sand-buried-ruins-of-khotan/29":[["layard-discoveries-at-nineveh",12,1,"Buried Cities"],["bulfinch-age-of-fable",34,64,"Buried Cities"]],"vitruvius-ten-books-on-architecture/0":[["mace-history-of-a-mouthful-of-bread",0,1,"Translator's preface (extracts)"]],"vitruvius-ten-books-on-architecture/2":[["waite-real-history-of-the-rosicrucians",2,13,"Philosophy"]],"vitruvius-ten-books-on-architecture/3":[["lethaby-architecture-mysticism-and-myth",0,1,"Preface"]],"vitruvius-ten-books-on-architecture/8":[["lockyer-dawn-of-astronomy",7,2,"Chapter VII. Methods of Determining the Orientation of Temples"]],"vitruvius-ten-books-on-architecture/11":[["brewster-letters-on-natural-magic",1,4,"The Being and Faculties of Man, Chapter I. Body, mind and touch (editor)"]],"vitruvius-ten-books-on-architecture/21":[["lethaby-architecture-mysticism-and-myth",4,3,"Chapter III. Four Square"],["lockyer-dawn-of-astronomy",38,2,"Chapter XXXVIII. The Influence of Egypt upon Temple-Orientation in Greece"]],"vitruvius-ten-books-on-architecture/22":[["lethaby-architecture-mysticism-and-myth",3,16,"Sacred Architecture"],["olcott-sun-lore-of-all-ages",11,30,"Sacred Architecture"],["lockyer-dawn-of-astronomy",15,45,"Sacred Architecture"]],"vitruvius-ten-books-on-architecture/24":[["lockyer-dawn-of-astronomy",17,2,"Chapter XVII. The Building Inscriptions"]],"vitruvius-ten-books-on-architecture/26":[["lethaby-architecture-mysticism-and-myth",0,1,"Preface"]],"vitruvius-ten-books-on-architecture/29":[["lockyer-dawn-of-astronomy",38,2,"Chapter XXXVIII. The Influence of Egypt upon Temple-Orientation in Greece"]],"vitruvius-ten-books-on-architecture/30":[["lethaby-architecture-mysticism-and-myth",4,3,"Chapter III. Four Square"]],"vitruvius-ten-books-on-architecture/31":[["lockyer-dawn-of-astronomy",16,2,"Chapter XVI. Further Inquiries with regard to the Stellar Temples"],["lethaby-architecture-mysticism-and-myth",4,3,"Chapter III. Four Square"]],"vitruvius-ten-books-on-architecture/32":[["lockyer-dawn-of-astronomy",7,2,"Chapter VII. Methods of Determining the Orientation of Temples"]],"vitruvius-ten-books-on-architecture/34":[["lethaby-architecture-mysticism-and-myth",4,3,"Chapter III. Four Square"]],"vitruvius-ten-books-on-architecture/35":[["lockyer-dawn-of-astronomy",16,2,"Chapter XVI. Further Inquiries with regard to the Stellar Temples"]],"vitruvius-ten-books-on-architecture/36":[["lethaby-architecture-mysticism-and-myth",0,1,"Preface"]],"vitruvius-ten-books-on-architecture/40":[["brewster-letters-on-natural-magic",13,1,"Letter VIII. Musical sound and speaking machines"]],"vitruvius-ten-books-on-architecture/41":[["brewster-letters-on-natural-magic",13,1,"Letter VIII. Musical sound and speaking machines"]],"vitruvius-ten-books-on-architecture/51":[["lethaby-architecture-mysticism-and-myth",0,1,"Preface"]],"vitruvius-ten-books-on-architecture/55":[["earle-home-life-in-colonial-days",7,32,"Fermentation"],["brewster-letters-on-natural-magic",18,3,"Fermentation"],["waite-real-history-of-the-rosicrucians",17,23,"Fermentation"]],"vitruvius-ten-books-on-architecture/58":[["hamilton-incubation",1,3,"Part I, Chapter I. Introduction"],["olcott-sun-lore-of-all-ages",3,1,"Chapter III. Solar Mythology"],["bulfinch-age-of-fable",0,1,"Preface"]],"vitruvius-ten-books-on-architecture/73":[["mace-history-of-a-mouthful-of-bread",13,19,"Nutrition"],["ribot-psychology-of-attention",4,7,"Nutrition"]],"vitruvius-ten-books-on-architecture/80":[["bulfinch-age-of-fable",28,3,"Chapter XXVIII. The fall of Troy, return of the Greeks, Orestes and Electra"]],"vitruvius-ten-books-on-architecture/81":[["hulme-symbolism-in-christian-art",10,1,"Chapter XI. Fish, water, sun, moon, stars and geometric forms; conclusion"]],"vitruvius-ten-books-on-architecture/82":[["clodd-myths-and-dreams",9,2,"Part I (Myth), \xA74. The solar theory of myth"]],"vitruvius-ten-books-on-architecture/83":[["lockyer-dawn-of-astronomy",5,2,"Chapter V. The Yearly Path of the Sun-God"]],"vitruvius-ten-books-on-architecture/84":[["lockyer-dawn-of-astronomy",37,2,"Chapter XXXVII. The Egyptian and Babylonian Ecliptic Constellations"]],"vitruvius-ten-books-on-architecture/85":[["lockyer-dawn-of-astronomy",37,2,"Chapter XXXVII. The Egyptian and Babylonian Ecliptic Constellations"]],"vitruvius-ten-books-on-architecture/86":[["lockyer-dawn-of-astronomy",37,2,"Chapter XXXVII. The Egyptian and Babylonian Ecliptic Constellations"]],"vitruvius-ten-books-on-architecture/87":[["olcott-sun-lore-of-all-ages",12,57,"Solstices & Equinoxes"],["lockyer-dawn-of-astronomy",12,60,"Solstices & Equinoxes"]],"vitruvius-ten-books-on-architecture/90":[["brewster-letters-on-natural-magic",16,99,"Forgotten Inventions"],["ellis-world-of-dreams",9,35,"Forgotten Inventions"],["mackay-extraordinary-popular-delusions",7,92,"Forgotten Inventions"]],"vitruvius-ten-books-on-architecture/102":[["brewster-letters-on-natural-magic",16,125,"Ancient Engineering"],["ditchfield-vanishing-england",2,4,"Ancient Engineering"]],"waite-real-history-of-the-rosicrucians/0":[["brewster-letters-on-natural-magic",4,1,"The Being and Faculties of Man, Chapter IV. Darkness, secrecy and table-turning (editor)"],["clodd-myths-and-dreams",1,2,"Part I (Myth), \xA71. Its primitive meaning"]],"waite-real-history-of-the-rosicrucians/1":[["olcott-sun-lore-of-all-ages",12,55,"Initiation & Ritual"],["lethaby-architecture-mysticism-and-myth",8,86,"Initiation & Ritual"],["lockyer-dawn-of-astronomy",19,51,"Initiation & Ritual"]],"waite-real-history-of-the-rosicrucians/2":[["vitruvius-ten-books-on-architecture",2,11,"Philosophy"]],"waite-real-history-of-the-rosicrucians/6":[["hulme-symbolism-in-christian-art",6,27,"Scripture & Apocrypha"],["clodd-myths-and-dreams",8,10,"Scripture & Apocrypha"]],"waite-real-history-of-the-rosicrucians/9":[["brewster-letters-on-natural-magic",17,5,"Alchemy"]],"waite-real-history-of-the-rosicrucians/10":[["mackay-extraordinary-popular-delusions",4,100,"Grimoires & Esoterica"]],"waite-real-history-of-the-rosicrucians/11":[["olcott-sun-lore-of-all-ages",12,55,"Initiation & Ritual"],["lethaby-architecture-mysticism-and-myth",8,86,"Initiation & Ritual"],["lockyer-dawn-of-astronomy",19,51,"Initiation & Ritual"]],"waite-real-history-of-the-rosicrucians/14":[["olcott-sun-lore-of-all-ages",12,33,"Sacred Geometry"],["hulme-symbolism-in-christian-art",3,56,"Sacred Geometry"],["lockyer-dawn-of-astronomy",1,43,"Sacred Geometry"]],"waite-real-history-of-the-rosicrucians/17":[["olcott-sun-lore-of-all-ages",12,46,"Fraternal Symbols"],["earle-home-life-in-colonial-days",10,86,"Fraternal Symbols"],["brewster-letters-on-natural-magic",18,3,"Fermentation"]],"waite-real-history-of-the-rosicrucians/20":[["hulme-symbolism-in-christian-art",11,1,"Appendix. The Magi, St Christopher, the catacombs, the Lateran museum"],["mace-history-of-a-mouthful-of-bread",0,1,"Translator's preface (extracts)"],["layard-discoveries-at-nineveh",0,1,"Preface to the abridgment"]],"wilson-agriculture-of-the-hidatsa/0":[["clodd-myths-and-dreams",1,2,"Part I (Myth), \xA71. Its primitive meaning"]],"wilson-agriculture-of-the-hidatsa/4":[["earle-home-life-in-colonial-days",17,2,"Chapter XVII. Old-time Flower Gardens"]],"wilson-agriculture-of-the-hidatsa/5":[["earle-home-life-in-colonial-days",17,52,"Gardening"],["matthews-mazes-and-labyrinths",13,12,"Gardening"],["lethaby-architecture-mysticism-and-myth",8,8,"Gardening"]],"wilson-agriculture-of-the-hidatsa/12":[["earle-home-life-in-colonial-days",17,52,"Gardening"],["matthews-mazes-and-labyrinths",13,12,"Gardening"],["lethaby-architecture-mysticism-and-myth",8,8,"Gardening"]],"wilson-agriculture-of-the-hidatsa/15":[["ditchfield-vanishing-england",11,1,"Historical Maps"],["stein-sand-buried-ruins-of-khotan",9,36,"Historical Maps"],["lockyer-dawn-of-astronomy",13,18,"Historical Maps"]]};var uh="btr-research-v1";function ir(){try{let n=JSON.parse(localStorage.getItem(uh));if(n?.projects?.[n.current])return n}catch{}return{current:0,projects:[{name:"Reading notes",items:[]}]}}function Gl(n){try{localStorage.setItem(uh,JSON.stringify(n))}catch{return!1}return document.dispatchEvent(new Event("btr:research")),!0}function ls(n,e,t,i,r){let{slug:a,title:s,year:o,author:l,scan:c}=n;return{slug:a,title:s,year:o,author:l,scan:c,c:e,b:t,text:i,page:r,note:"",heading:n.chapters[e].t}}function cs(n){let e=ir(),t=e.projects[e.current].items;return t.some(i=>i.slug===n.slug&&i.c===n.c&&i.b===n.b&&i.text===n.text)?"Already saved":(t.unshift(n),Gl(e)?"Saved to "+e.projects[e.current].name:"Storage unavailable")}var ph=n=>"https://breakthyrule.com/archive#read/"+n.slug+"/"+(n.c+1)+"/b"+n.b,fh=n=>[n.author,n.title,n.year,n.heading,n.page?"p. "+n.page:""].filter(Boolean).join(", ");ei();var xh={sjTubolism:"symbolism",foMage:"foliage",cryjDtograplij:"cryptography",dwelHng:"dwelling",tlic:"the",templeworship:"temple-worship"},pm=new RegExp("\\b("+Object.keys(xh).join("|")+")\\b","g");function bh(n){for(let e of n.chapters)for(let t of e.b)t[0]==="p"&&(t[1]=t[1].replace(pm,i=>xh[i]));return n}var fm={"arnold-forster-studies-in-dreams":[[0,0,0,"FOEEWORD","FOREWORD"],[0,1,2626,"wiiich","which"],[0,1,3286,"Hmitation","limitation"],[0,15,21,"analogTies","analogies"],[0,17,568,"knowTi","known"],[0,20,765,"Avith","with"],[2,15,1707,"vagTie","vague"],[2,28,510,"unfamiHar","unfamiliar"],[2,28,539,"Httle","little"],[3,33,272,"disHke","dislike"],[4,29,2041,"difiScult","difficult"],[8,14,287,"Avith","with"],[10,17,140,"hiUs","hills"],[10,17,727,"stamjDede","stampede"],[12,8,61,"tranquilKty","tranquility"],[12,11,289,"foUomng","following"],[12,17,669,"Avith","with"],[14,11,48,"quaUty","quality"],[15,6,504,"Avith","with"]],"brewster-letters-on-natural-magic":[[3,1,53,"TJie","The"],[3,3,4123,"othei","other"],[3,5,5536,"tJie","the"],[5,8,3503,"trutTi","truth"],[7,23,67,"veiy","very"],[8,13,168,"distiRctly","distinctly"],[10,11,305,"Avill","will"],[14,38,1058,"wliicli","which"],[16,1,0,"MecJianical","Mechanical"],[16,107,1136,"haVe","have"],[19,3,20,"TJie","The"],[19,3,454,"TJie","The"]],"bulfinch-age-of-fable":[[0,8,570,"wThich","which"],[4,7,60,"Avhich","which"],[11,27,324,"wThen","when"],[11,45,28,"swTorn","sworn"],[13,11,2249,"wThich","which"],[13,23,85,"tKe","the"],[14,50,1128,"bewTailing","bewailing"],[20,7,197,"wrere","were"],[23,6,436,"flowTers","flowers"],[23,8,696,"wTas","was"],[26,53,385,"Cy- clops","Cyclops"],[28,30,604,"wrere","were"],[28,48,738,"Tiie","The"],[32,3,872,"wTere","were"],[35,43,226,"wTas","was"],[40,11,606,"wrere","were"],[41,7,377,"wrere","were"]],"ditchfield-vanishing-england":[[13,24,1659,"Avill","will"]],"earle-home-life-in-colonial-days":[[7,2,499,"imporTant","important"]],"hulme-cryptography":[[0,1,635,"wi-iting","writing"],[0,24,1022,"wliicli","which"],[0,32,104,"wliicli","which"],[0,28,207,"hoAvever","however"],[1,4,156,"apjDear","appear"],[1,5,223,"Avill","will"],[1,36,1113,"aflBrmative","affirmative"],[2,1,259,"knoTvledge","knowledge"],[2,3,655,"accompHshed","accomplished"],[2,17,1061,"wliicli","which"],[2,84,1029,"Avhich","which"],[2,114,168,"Avould","would"],[2,114,620,"foUows","follows"]],"hulme-symbolism-in-christian-art":[[1,89,306,"Avent","went"],[5,33,748,"othei","other"]],"lang-book-of-dreams-and-ghosts":[[0,13,43,"pubHcly","publicly"],[1,2,218,"difBculty","difficulty"],[2,14,47,"medalHon","medallion"],[5,1,1218,"pecuHarity","peculiarity"],[5,53,658,"incHnation","inclination"],[6,21,212,"Httle","little"],[6,32,240,"handHng","handling"],[8,30,57,"ofBcers","officers"],[8,74,79,"decHned","declined"],[10,43,9,"sHghtly","slightly"],[10,52,1564,"RebelHon","Rebellion"],[11,5,368,"WiUiam","William"],[11,10,449,"CathoHc","Catholic"],[11,93,354,"Httle","little"],[12,5,38,"assemHly","assembly"],[12,42,272,"unHkely","unlikely"],[14,13,33,"famiHar","familiar"],[14,15,214,"reHshing","relishing"]],"lang-historical-mysteries":[[1,51,526,"iiis","his"],[2,37,425,"stiU","still"],[3,1,640,"oiFer","offer"],[8,34,513,"waUs","walls"],[8,40,451,"Avhich","which"],[14,5,565,"diflBculties","difficulties"]],"layard-discoveries-at-nineveh":[[3,18,149,"tiian","than"],[3,39,1239,"proTide","provide"],[3,46,1618,"fuU","full"],[4,64,514,"foEowing","following"],[6,14,463,"proTided","provided"],[6,16,332,"tiieir","their"],[6,16,454,"tiieir","their"],[6,37,388,"difiiculty","difficulty"],[6,48,1041,"Tiie","The"],[6,66,356,"bctWCCn","between"],[7,15,372,"fcHintain","fountain"],[7,18,145,"weU","well"],[7,28,355,"iUustrations","illustrations"],[7,41,470,"seTere","severe"],[7,44,1082,"vaUey","valley"],[8,29,423,"tiie","the"],[8,55,331,"aiFord","afford"],[8,67,1236,"reaUy","really"],[8,97,1136,"dweUing","dwelling"],[8,138,737,"puUed","pulled"],[9,14,1101,"tiieir","their"],[9,70,316,"tiiat","that"],[9,106,189,"beUeving","believing"],[9,117,126,"veiy","very"],[10,7,388,"difiPerent","different"],[10,95,2868,"miUet","millet"],[10,100,185,"eccasionaUj","occasionally"],[11,68,864,"fuU","full"],[13,10,0,"soDgs","songs"],[13,10,581,"viUage","village"],[14,92,762,"tiie","the"],[14,149,56,"witii","with"],[14,165,165,"tiiere","there"]],"lethaby-architecture-mysticism-and-myth":[[2,21,83,"ChampoUion","Champollion"],[6,83,24,"Hght","Light"],[8,32,109,"alUed","allied"],[11,24,1205,"tKe","the"],[11,36,0,"ChampoUion","Champollion"]],"lockyer-dawn-of-astronomy":[[0,2,117,"inquiiy","inquiry"],[0,14,660,"inquiiy","inquiry"],[0,6,236,"fiiends","friends"],[0,8,42,"veiy","very"],[0,8,974,"veiy","very"],[0,8,1290,"oiientation","orientation"],[0,15,156,"inquiiies","inquiries"],[1,2,24,"wliicli","which"],[1,2,230,"Avhich","which"],[1,26,71,"opjDosed","opposed"],[2,9,773,"interjDretation","interpretation"],[3,14,643,"difiicult","difficult"],[3,21,179,"efPects","effects"],[3,39,168,"worsHp","worship"],[3,104,419,"efForts","efforts"],[3,104,448,"Avith","with"],[4,11,331,"inWsible","invisible"],[4,13,196,"Avill","will"],[4,25,167,"Avith","with"],[5,2,93,"wliicli","which"],[6,11,711,"Hkely","likely"],[6,17,358,"Avould","would"],[8,4,317,"Avhich","which"],[8,42,459,"tiie","the"],[8,50,117,"difPerence","difference"],[8,52,375,"efFectually","effectually"],[9,32,434,"aiTived","arrived"],[9,32,611,"tJie","the"],[9,72,522,"Avould","would"],[9,82,550,"Avere","were"],[10,43,118,"toAvards","towards"],[10,55,203,"Avhich","which"],[10,62,273,"Avould","would"],[11,14,181,"fouAd","found"],[11,46,50,"suflBicient","sufficient"],[11,48,13,"obHquity","obliquity"],[12,5,410,"Avould","would"],[12,41,43,"difiiculty","difficulty"],[12,42,68,"inquiiies","inquiries"],[12,44,300,"Avere","were"],[12,44,741,"tAvo","two"],[12,62,303,"Avith","with"],[12,68,185,"drawTi","drawn"],[13,3,700,"suniise","sunrise"],[13,21,746,"yeai","year"],[14,62,279,"Avould","would"],[15,12,35,"refeiTed","referred"],[15,28,695,"rejDresents","represents"],[15,40,777,"decHnation","declination"],[16,2,161,"Avere","were"],[16,7,414,"Avith","with"],[17,4,260,"difFerence","difference"],[17,10,44,"wliicli","which"],[17,10,119,"temjDle","temple"],[18,17,224,"haWng","having"],[18,19,75,"tAventieth","twentieth"],[18,28,368,"Avith","with"],[18,41,391,"Avere","were"],[18,46,115,"Avere","were"],[18,45,16,"tAvo","two"],[18,45,140,"Avhich","which"],[18,45,200,"Avhich","which"],[18,45,463,"throAvn","thrown"],[18,46,155,"Avesterly","westerly"],[18,48,253,"Avould","would"],[18,71,89,"ampHtude","amplitude"],[20,19,162,"coiTecting","correcting"],[20,25,3,"Avill","will"],[21,65,60,"wliicli","which"],[21,69,102,"Avhich","which"],[21,86,127,"Avhich","which"],[22,3,47,"Avere","were"],[22,9,58,"obWously","obviously"],[23,20,5,"wliicli","which"],[23,169,110,"haWng","having"],[24,3,236,"agTiculturist","agriculturist"],[24,20,285,"agiicultural","agricultural"],[24,30,50,"giVe","give"],[25,29,3,"Avill","will"],[26,22,51,"Avith","with"],[28,99,67,"Avere","were"],[28,112,27,"acknoAvledged","acknowledged"],[28,119,733,"fiUed","filled"],[29,3,84,"shoAv","show"],[29,77,1219,"Avere","were"],[30,80,16,"foUowing","following"],[30,418,0,"HiUs","Hills"],[31,10,355,"AmpHtude","Amplitude"],[31,35,1541,"decHnation","declination"],[32,12,77,"authoiities","authorities"],[32,32,174,"authoiities","authorities"],[32,34,281,"suniise","sunrise"],[32,58,173,"outHne","outline"],[32,60,105,"attiibuted","attributed"],[32,87,214,"yeai","year"],[33,2,120,"resembHng","resembling"],[33,2,237,"ampHtude","amplitude"],[33,22,11,"oiigin","origin"],[33,56,156,"inquiiy","inquiry"],[33,56,352,"probabiHty","probability"],[33,157,221,"Avere","were"],[34,4,98,"pjTamid","pyramid"],[34,60,4,"unHke","unlike"],[35,26,70,"refeiTed","referred"],[35,36,249,"symboLs","symbols"],[35,37,215,"spiing","spring"],[35,41,390,"suniise","sunrise"],[35,56,265,"veiy","very"],[35,63,112,"veiy","very"],[35,76,57,"othei","other"],[35,90,350,"Avhich","which"],[36,8,131,"Avith","with"],[36,64,69,"oflFspring","offspring"],[36,68,199,"othei","other"],[37,9,490,"symboKcally","symbolically"],[37,19,1406,"knowTi","known"],[37,21,820,"Hght","Light"],[37,27,982,"oiiginally","originally"],[37,53,161,"estabKshed","established"],[37,60,158,"spiing","spring"],[37,62,88,"oiiginated","originated"],[37,63,463,"occuiTed","occurred"],[37,82,146,"estabHshed","established"],[37,159,172,"piiceless","priceless"],[37,202,54,"veiy","very"],[37,202,362,"authoiities","authorities"],[38,44,281,"surpiising","surprising"],[38,74,86,"oiiented","oriented"],[38,141,381,"veiy","very"],[38,152,87,"oiientation","orientation"]],"mace-history-of-a-mouthful-of-bread":[[34,28,1525,"outliDes","outlines"],[37,22,485,"moUusks","mollusks"],[38,24,1423,"othei","other"]],"mackay-extraordinary-popular-delusions":[[1,64,196,"wTas","was"],[1,64,226,"wThen","when"],[1,151,1561,"wrere","were"],[2,258,380,"wThich","which"],[2,258,708,"wTere","were"],[4,12,713,"wTere","were"],[4,162,2443,"wTere","were"],[4,15,541,"iiis","his"],[4,15,635,"iiis","his"],[4,74,1298,"twTo","two"],[4,101,648,"throAvn","thrown"],[4,157,1620,"wliicli","which"],[4,157,3086,"wrere","were"],[4,311,495,"wrere","were"],[4,191,1375,"amoDg","among"],[4,205,309,"Avith","with"],[4,329,969,"Avith","with"],[4,379,426,"Avith","with"],[4,205,760,"Avould","would"],[4,273,965,"wTas","was"],[6,157,883,"Avill","will"],[7,33,1005,"wTas","was"]],"matthews-mazes-and-labyrinths":[[12,15,330,"wTould","would"]],"ribot-psychology-of-attention":[[1,11,364,"feeHng","feeling"],[2,90,7,"feeHng","feeling"],[4,13,920,"sHght","slight"]],"stein-sand-buried-ruins-of-khotan":[[0,1,103,"inteUigible","intelligible"],[0,8,174,"accompHshing","accomplishing"],[0,20,717,"faciUties","facilities"],[0,20,844,"wiU","will"],[0,42,785,"accompUshed","accomplished"],[1,12,156,"prevaiUng","prevailing"],[1,12,780,"suppUes","supplies"],[2,2,437,"cooUes","coolies"],[2,17,182,"obUged","obliged"],[2,21,580,"pjTamid","pyramid"],[2,28,926,"PoHtical","Political"],[2,30,219,"vaUeys","valleys"],[3,22,1019,"cHmbs","climbs"],[3,24,1023,"fertiHty","fertility"],[3,32,377,"intelHgent","intelligent"],[4,21,187,"stiU","still"],[4,21,690,"deUghtfully","delightfully"],[4,22,403,"swoUen","swollen"],[6,30,523,"waUs","walls"],[7,20,960,"eWdently","evidently"],[8,2,453,"weU","well"],[9,6,105,"Httle","little"],[9,41,662,"strewTi","strewn"],[10,14,1040,"deUghtfully","delightfully"],[10,17,682,"reaUsed","realised"],[10,32,457,"cuHnary","culinary"],[10,38,79,"travelUng","travelling"],[12,6,766,"viUage","village"],[12,14,790,"eWdent","evident"],[13,37,62,"faUing","falling"],[14,10,86,"soUd","solid"],[14,25,77,"sunHght","sunlight"],[14,33,578,"Hght","Light"],[15,15,1093,"tiieir","their"],[16,13,358,"earUer","earlier"],[17,22,534,"stiU","still"],[17,25,858,"tiieir","their"],[18,7,1719,"showTi","shown"],[18,14,414,"resembUng","resembling"],[18,14,1895,"beUeve","believe"],[19,3,709,"wTiting","writing"],[19,23,334,"tiie","the"],[20,15,155,"dweUings","dwellings"],[20,28,344,"pubUcation","publication"],[20,28,632,"earUer","earlier"],[20,35,995,"suppUed","supplied"],[21,9,702,"Httle","little"],[22,31,1253,"towTi","town"],[23,12,523,"difiSculties","difficulties"],[23,25,461,"dweUing","dwelling"],[23,30,677,"deUghtful","delightful"],[24,18,333,"faiUngs","failings"],[24,36,87,"Httle","little"],[25,40,1116,"symboUse","symbolise"],[26,2,1209,"wTitten","written"],[26,26,841,"stiU","still"],[27,10,793,"Hght","Light"],[27,12,296,"deaUng","dealing"],[29,14,388,"stUl","still"],[29,21,480,"wiUows","willows"],[30,10,442,"tiie","the"],[30,10,618,"sHght","slight"],[30,14,1301,"Httle","little"],[30,15,600,"Httle","little"],[33,2,874,"deUghtfully","delightfully"],[33,12,246,"Httle","little"],[33,22,126,"pubUc","public"],[33,22,227,"bustUng","bustling"]],"vitruvius-ten-books-on-architecture":[[80,23,4,"VITRUVroS","VITRUVIUS"],[81,11,195,"VITRUVroS","VITRUVIUS"]],"waite-real-history-of-the-rosicrucians":[[4,2,270,"earKest","earliest"]],"wilson-agriculture-of-the-hidatsa":[[5,536,199,"awTay","away"],[8,5,23,"somewThat","somewhat"],[8,6,60,"wrere","were"]]};function yh(n){for(let[e,t,i,r,a]of(fm[n.slug]||[]).slice().sort((s,o)=>o[2]-s[2])){let s=n.chapters[e]?.b[t];typeof s?.[1]=="string"&&s[1].startsWith(r,i)&&(s[1]=s[1].slice(0,i)+a+s[1].slice(i+r.length))}return n}var mm="/site/data/reading/",Wl=null;var gi=new Map;var Th=async(n,e)=>{if(n=globalThis.koArchive?n.split("?")[0]:n,globalThis.koArchive?.[n]){let i=Uint8Array.from(atob(globalThis.koArchive[n]),r=>r.charCodeAt(0));return new Response(new Blob([i]).stream().pipeThrough(new DecompressionStream("gzip"))).json()}let t=await fetch(mm+n,e);if(!t.ok)throw new Error("unavailable");return t.json()},gm=async()=>(await Ah()).rev||"1";function Ah(){return Wl||(Wl=Th("index.json",{cache:"no-cache"}).catch(n=>{throw Wl=null,n}))}async function Un(){return(await Ah()).books}async function gn(n){if(gi.has(n))return gi.get(n);if(Eh(n))return gi.set(n,vm(n).catch(e=>{throw gi.delete(n),e})),gi.get(n);if(!/^[a-z0-9-]+$/.test(n))throw new Error("unknown book");return gi.set(n,gm().then(e=>Th(n+".json?v="+e)).then(yh).then(bh).catch(e=>{throw gi.delete(n),e})),gi.get(n)}var xm=/^(?:pg-\d{1,7}|ia-[A-Za-z0-9][A-Za-z0-9._-]{0,99})$/,Eh=n=>xm.test(String(n)),Xl=new Map;function bm(n,e){if(!(!Eh(n)||!e?.title)){Xl.set(n,e);try{sessionStorage.setItem("btr-book-"+n,JSON.stringify({title:String(e.title).slice(0,240),author:String(e.author||"").slice(0,160)}))}catch{}}}function ym(n){if(Xl.has(n))return Xl.get(n);try{return JSON.parse(sessionStorage.getItem("btr-book-"+n)||"null")||{}}catch{return{}}}async function vh(n){for(let e of n){if(e===null){await new Promise(t=>setTimeout(t,1200));continue}try{let t=await fetch(e);if(t.ok){let i=await t.text();if(i.length>400&&!/^\s*<(?:!doctype|html)/i.test(i))return i}}catch{}}throw new Error("unavailable")}async function vm(n){let e=n.slice(3),t=ym(n);if(n.startsWith("pg-")){let s=await vh(["/api/book-text?pg="+e,`https://www.gutenberg.org/cache/epub/${e}/pg${e}.txt`]);return Mh(n,s,{...t,credit:"Project Gutenberg",source:"https://www.gutenberg.org/ebooks/"+e})}let i=t.title?null:fetch(`https://archive.org/metadata/${encodeURIComponent(e)}/metadata`,{signal:AbortSignal.timeout?.(8e3)}).then(s=>s.json()).then(({result:s={}})=>({title:[s.title].flat()[0],author:[s.creator].flat().filter(Boolean).slice(0,2).join(", ")})).catch(()=>null),r=await vh([`https://archive.org/download/${encodeURIComponent(e)}/${encodeURIComponent(e)}_djvu.txt`,"/api/book-text?ia="+encodeURIComponent(e),null,"/api/book-text?ia="+encodeURIComponent(e)]),a=await i;return a?.title&&bm(n,a),Mh(n,r,{...t,...a?.title?a:{},credit:"Internet Archive",scan:e,source:"https://archive.org/details/"+e,ocr:!0})}var Oi=n=>String(n).normalize("NFKD").replace(/[^\p{L}]+/gu,"").toLowerCase(),us=n=>{let e=(n.match(/\p{Lu}/gu)||[]).length;return e>3&&e>(n.match(/\p{Ll}/gu)||[]).length*2},ql=n=>/^[\p{L}\d .,:;'’&()—-]+$/u.test(n)&&!/^\W*\S*\d|\b(?=\S*\d)(?=\S*[a-z])\S+|\s\S{1,2}$/i.test(n)&&!/^\p{L}{1,2} \p{Lu}{3}/u.test(n),_m=/digiti[sz]ed (?:by|for)|internet archive|archive\.org|microsoft corporation|google|university of toronto|^\W*(?:printed in|all rights reserved|copyright,? \d{4})|this is a digital copy|book search|http:\/\//i;function wm(n){let e=String(n).replace(/\r\n?/g,`
`).replace(/\u00ad/g,"").split(/\n[ \t]*\n+/).map(d=>d.split(`
`).map(u=>u.replace(/\s+/g," ").trim()).filter(Boolean)).filter(d=>d.length),t=new Map,i=d=>d.length===1&&d[0].length<=90;for(let d of e)if(i(d)){let u=Oi(d[0]);u.length>3&&t.set(u,(t.get(u)||0)+1)}let r=[...t].filter(([,d])=>d>=4).map(([d])=>d),a=new Map;for(let[d,u]of t)d.length>6&&a.set(d.slice(0,7),(a.get(d.slice(0,7))||0)+u);let s=(d,u)=>{if(d===u)return!0;if(Math.abs(d.length-u.length)>2||d.length<8)return!1;let h=0;for(let p=0,x=0;p<d.length&&x<u.length;p++,x++)if(d[p]!==u[x]){if(++h>2)return!1;d.length>u.length&&d[p+1]===u[x]?p++:u.length>d.length&&d[p]===u[x+1]&&x++}return!0},o=[],l=new Set,c=!0;for(let d=0;d<e.length;d++){let u=e[d],h=u[0],p=Oi(h);if(u.length<=3&&_m.test(u.join(" "))&&u.join(" ").length<260)continue;if(i(u)){if(/^\W*(?:\d{1,4}|[ivxlc]{1,7})\W*$/.test(h)&&!/^[IVXLC]+\.?$/.test(h))continue;let f=/^[IVXLC]{1,7}\.?$/.test(h),m=e[d+1];if(f&&m&&m.length<=2&&m.join(" ").length<=90&&/\p{Lu}{3}/u.test(m[0])&&!/\d/.test(m[0])){let S=m.join(" ");o.push({head:`${h.replace(/\.$/,"")}. ${S}`}),l.add(Oi(S)),d++,c=!1;continue}let v=/^(?:chapter|chap|book|part|section|lecture)\.? +[\dIVXLC]{1,7}\.?$/i.test(h);if(!v&&us(h)&&p.length>6&&a.get(p.slice(0,7))>=5){if(l.has(p.slice(0,7))||!ql(h))continue;l.add(p.slice(0,7)),o.push({head:h.replace(/\.$/,"")});continue}let A=/^\W*\d{1,4}\b.{3,}$|^.{3,}\b\d{1,4}\W*$/.test(h),T=Oi(h).length>3&&(h.match(/\p{Lu}/gu)||[]).length>(h.match(/\p{Ll}/gu)||[]).length*2;if(v&&!(l.has(p)&&t.get(p)>=4)){l.add(p);let S=m&&i(m)&&m[0].length>3&&!/\d\W*$/.test(m[0])&&!/^(?:chapter|chap|book|part|section)\b/i.test(m[0])?m[0]:"";S&&(l.add(Oi(S)),d++),o.push({head:h.replace(/\.$/,"")+(S?": "+S.replace(/\.$/,""):"")}),c=!1;continue}if(p.length>3&&r.some(S=>s(S,p)||S.length>7&&p.includes(S)&&p.length-S.length<12)){if(A||l.has(p)||!T||c||!ql(h))continue;l.add(p),o.push({head:h});continue}if(A&&T&&!/^(?:chapter|book|part|section|canto|letter|lecture|appendix)\b/i.test(h)||p.length<h.length*.45)continue}let x=u.join(`
`).replace(/(\p{L})-\s*\n(?=\p{Ll})/gu,"$1").replace(/\s+/g," ").replace(/ +([;:,.!?])/g,"$1").replace(/([“‘(]) +/g,"$1").trim();if(x.length>60&&Oi(x).length<x.length*.55)continue;let y=o.at(-1);if(y?.text&&x.length>1&&!/[.!?:;"”’)\]*—]$/.test(y.text)&&/^[\p{Ll}(,;]/u.test(x)&&y.text.length>60){y.text=/\p{L}-$/u.test(y.text)?y.text.slice(0,-1)+x:y.text+" "+x;continue}x.length>200&&(c=!1),o.push({text:x})}return o}var Ch=/^(?:chapter|book|part|canto|act|scene|letter|section|volume|lecture|preface|introduction|prologue|epilogue|appendix|conclusion|foreword|contents|dedication|notes?)\b[^.!?]{0,70}\.?$|^[IVXLC]{1,7}\.?$/i,Rh="(?:[\\dIVXLC]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:the )?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last))",Zr=new RegExp("^(?:chapter|chap\\.|book|part|canto|act|scene|letter|section|volume|vol\\.|lecture|stave|fable|tale|adventure|number|no\\.) *"+Rh+"\\b","i"),ds=new RegExp("^(?:chapter|chap\\.|book|part|canto|act|scene|letter|section|volume|vol\\.|lecture|stave|fable|tale|adventure) *"+Rh+"[.:]?$|^(?:[IVXLC]{1,7}|\\d{1,3})\\.?$","i"),Sm=new RegExp("^((?:chapter|book|part|canto|act|scene|letter|section|volume|lecture|stave) (?:[IVXLC]+|\\d+)) (?=[\\p{Lu}\u201C])","iu"),_h=/^(?:book|part|volume|vol\.|act)\b/i,rr=n=>n.toLowerCase().normalize("NFKD").replace(/[^a-z\d]+/g,""),hs=n=>n.replace(/\s*--+\s*/g,"\u2014").replace(/(^|[\s(\[—‘'])"/g,"$1\u201C").replace(/"/g,"\u201D").replace(/(\p{L})'(?=\p{L})/gu,"$1\u2019").replace(/_([^_]{1,300})_/g,"$1").replace(/(^|\s)=([^=]{1,200})=(?=[\s.,;:]|$)/g,"$1$2").replace(/(?<=[\p{L}.,;:!?”’)])\[(\d{1,3})\]/gu,(e,t)=>t.replace(/\d/g,i=>"\u2070\xB9\xB2\xB3\u2074\u2075\u2076\u2077\u2078\u2079"[i])).replace(/\s+/g," ").trim();function Mm(n){let e=[],t=[],i=9;for(let y of[...n.split(`
`),""]){if(y.trim()){t.push(y);continue}t.length&&(e.push({lines:t,gap:i,text:t.map(f=>f.trim()).join(" ").replace(/\s+/g," ").replace(/^(?:[—–-]+|\[) ?([IVXLC]+|\d{1,3}) ?(?:[—–-]+|\])$/,"$1")}),t=[],i=0),i++}let r=new Map,a=e.findIndex(y=>/^(?:table of )?contents\b.{0,30}$/i.test(y.lines[0].trim())&&y.text.length<9e3),s=0;if(a>=0){let y=a,f=m=>{for(let v of m){let A=v.trim().replace(/(?:[\s.]{3,}|\s{2,})[\dxvil]{1,5}$/i,""),T=rr(A);(T.length>2||ds.test(A))&&r.set(T,A.replace(/\s+/g," "))}};for(f(e[y].lines.slice(1)),y++;y<e.length;y++){let{lines:m,text:v}=e[y];if((m.length>1?m.filter(T=>T.trim().length>62).length>m.length*.5:v.length>110)||m.length<=3&&(r.has(rr(v))||r.has(rr(m[0])))||y>a+1&&e[y].gap>3&&Zr.test(v)&&r.size>3)break;f(m)}r.size>1?s=y:r.clear()}let o=r.size>3,l=[],c=y=>y.replace(/\s*\[(?:Illustration|Footnote)[^\]]*\]?/gi,"").replace(/\s*[.:]$/,"").trim(),d={t:"Opening pages",b:[]},u=0,h=[...r.values()].some(y=>/^II\.? /.test(y)),p=y=>{if(y=hs(c(y)),/[\[]/.test(y)||(y=y.replace(/\.?\]/g,"")),y=y.replace(Sm,"$1. "),h&&(y=y.replace(/^([IVXLC]{1,7}) (?=\p{Lu})/u,"$1. ")),u=0,d.head&&!d.b.length){_h.test(d.t)&&!_h.test(y)?d={t:d.t+" \xB7 "+y,b:[],head:!0}:d={t:y,b:[["h",d.t]],head:!0};return}d.b.length&&l.push(d),d={t:y,b:[],head:!0}};for(let y=0;y<e.length;y++){if(a>=0&&y>=a&&y<s)continue;let{lines:f,gap:m,text:v}=e[y],A=e[y+1],T=rr(v);if(/^\[Illustration[^\]]*\]$/i.test(v)||/^\[Illustration:?\s*\] *\P{Ll}{3,120}$/u.test(v.replace(/^\[illustration/i,"[Illustration"))&&v.length<160){let z=v.replace(/^\[Illustration:?\s*|\]\s*/gi,"").trim();z&&d.head&&d.b.push(["c",hs(z)]);continue}if(/^[\s*·•.—-]+$/.test(v)){d.b.length&&d.b.push(["h","\u2766"]);continue}let S=f.length<=4&&v.length<=170,M=rr(f[0]);if(S&&(m>1||ds.test(v)&&Zr.test(v))&&(r.has(T)||Zr.test(v)&&!/[,;]$/.test(v)&&(v.length<90||f[0].trim().length<40)||Ch.test(v)&&v.length<=90&&!(o&&/^[IVXLC\d]+\.?$/i.test(v)))){let z=r.has(T)?r.get(T):v,X=A&&A.lines.length<=3&&A.text.length<=110?A.text:"";X&&(r.has(T+rr(X))||ds.test(v)&&!Zr.test(X)&&!ds.test(X)&&!/^["“‘'\[(]/.test(X)&&!/[,;?!]$/.test(X)&&(!/\.$/.test(X)||X===X.toUpperCase())&&e[y+2]?.text.length>60)&&(z=v.replace(/[.:]$/,"")+". "+X,y++),p(z);continue}if(S&&m>2&&!/[,;]$/.test(v)&&v.length<80&&(r.has(M)&&M.length>5||v===v.toUpperCase()&&/\p{Lu}{3}/u.test(v)&&d.b.length>3)){p(v);continue}let g=f.filter(z=>/^\s*["“‘'(\[_—]*\p{Lu}/u.test(z)).length,_=f.every(z=>/^\s{2,}\S/.test(z)),U=Math.max(...f.slice(0,-1).map(z=>z.trim().length));if(f.length>1&&U<64&&(_?g>f.length*.5:g>f.length*(/^[\p{Lu} .’']{3,30}\.?$/u.test(f[0].trim())?.5:.8)&&(f.length>2||U<50))){for(let[z,X]of f.entries())d.b.push(["p",hs(X).replace(/^_|_$|(?<=[(\s“‘])_|_(?=[).,;:!?”’\s])/g,""),"","v",...z?[]:[1]]),u+=X.trim().split(/\s+/).length;continue}let I=v.split(" ").length;if(u>(d.head?14e3:3200)&&d.b.length){let z=d.t.replace(/ \(\d+\)$/,""),X=Number(/ \((\d+)\)$/.exec(d.t)?.[1]||1)+1,F=d.head;l.push(d),d={t:`${z} (${X})`,b:[],head:F},u=0}d.b.push(["p",hs(v)]),u+=I}d.b.length&&l.push(d);let x=y=>y.b.reduce((f,m)=>f+m[1].split(" ").length,0);for(let y=l.length-2;y>=0;y--)if(x(l[y])<25&&!(l[y].head&&Zr.test(l[y].t))){let[f]=l.splice(y,1);l[y].b.unshift(...f.head?[["h",f.t]]:[],...f.b)}for(let y of l)delete y.head,y.b.some(f=>f[0]==="p")||y.b.push(["p",y.t]);return l}var km=n=>{let e=!1;return n.replace(/ ?["“”] ?/g,(t,i)=>{let r=i?n[i-1]:"",a=n[i+t.length]||"",s=t[0]===" ",o=t.at(-1)===" "&&t.length>1,l=!r||s&&!o||/[(\[—-]/.test(r)&&!s?!0:o&&!s||!a?!1:!e;return e=l,l?(r&&(s||o)&&!/[(\[—-]/.test(r)?" ":"")+"\u201C":"\u201D"+(a&&(s||o)&&!/[,.;:!?)\]]/.test(a)?" ":"")}).replace(/(\p{L}) ?' ?s\b/gu,"$1\u2019s").replace(/(\p{L})'(?=\p{L})/gu,"$1\u2019")},$l={tlie:"the",tbe:"the",tiie:"the",thc:"the",tlic:"the",tlien:"then",tliey:"they",tliis:"this",tbis:"this",tliat:"that",tbat:"that",tliere:"there",tlieir:"their",tbeir:"their",tlian:"than",tbey:"they",wbich:"which",whicli:"which",wliich:"which",wlien:"when",wben:"when",wlio:"who",wbo:"who",witli:"with",witb:"with",liis:"his",liim:"him",liave:"have",bave:"have",aud:"and",arid:"arid",sucli:"such",mucli:"much",eacli:"each",otlier:"other",otber:"other",notliing:"nothing",witliout:"without",altliough:"although",tlirough:"through",tbrough:"through",onlv:"only",verv:"very",manv:"many",anv:"any"};delete $l.arid;var Tm=new RegExp("\\b(?:"+Object.keys($l).join("|")+")\\b","gi"),Am=n=>n.replace(/(?<![\p{L}])\p{Ll}+[HU]\p{Ll}+(?!\p{L})/gu,e=>e.replace(/[HU]/,"li")).replace(Tm,e=>{let t=$l[e.toLowerCase()];return e===e.toUpperCase()?t.toUpperCase():/^\p{Lu}/u.test(e)?t[0].toUpperCase()+t.slice(1):t});function wh(n,e){if(n===e)return!0;let t=Math.floor(Math.min(n.length,e.length)/6);if(n.length<9||e.length<9||Math.abs(n.length-e.length)>t)return!1;let i=Array.from({length:e.length+1},(r,a)=>a);for(let r=1;r<=n.length;r++){let a=[r];for(let s=1;s<=e.length;s++)a[s]=Math.min(i[s]+1,a[s-1]+1,i[s-1]+(n[r-1]!==e[s-1]));i=a}return i[e.length]<=t}var Sh=/^(?:[*†‡§■^•'’]|\(?\d{1,2}\)?[ .)]) ?\S/u,Em=/[.!?:;”’)\]*—]\W*$/u,Cm=n=>{if(n.length>70||/^(?:chapter|chap|book|part|section|lecture|vol|letter|canto|act)\b/i.test(n))return!1;let e=n.replace(/^[\divxlc]{1,6}\s+|\s+[\dioljsS]{1,4}$/g,"");return e!==n&&/\d|^[ivxlc]+ | [iol\d]{2,4}$/.test(n)&&us(e)};function Rm(n){let e=n.b.filter(i=>!Cm(i[1])),t=[];for(let i of e){let r=i[1];if(/^\p{Ll}\p{L}*[ ,;.’-]/u.test(r)||/^\p{Ll}+$/u.test(r)){let a=t.length-1,s=Math.max(0,a-4);for(;a>=s&&(Em.test(t[a][1])||t[a][1].length<45);){let[o,l]=t[a];if(o!=="f"&&o!=="c"&&!Sh.test(l)&&l.length>110){a=-1;break}a--}if(a>=s&&a>=0){let o=t[a][1];t[a][1]=/\p{L}[-*]$/u.test(o)?o.slice(0,-1)+r:o+" "+r;for(let l=a+1;l<t.length;l++)t[l][0]==="p"&&(t[l][0]=Sh.test(t[l][1])?"f":t[l][1].length<=110?"c":"p");continue}}t.push(i)}n.b=t}function Mh(n,e,t={}){let i=String(e).replace(/\r\n?/g,`
`).replace(/\u00ad/g,""),r=/\*\*\* ?START OF (?:THE|THIS) PROJECT GUTENBERG[^\n]*\n/i.exec(i),a=/\*\*\* ?END OF (?:THE|THIS) PROJECT GUTENBERG/i.exec(i);a&&(i=i.slice(0,a.index)),r&&(i=i.slice(r.index+r[0].length));let s=t.title,o=t.author;s||(s=/^Title: *(.+)$/m.exec(e)?.[1]?.trim()),o||(o=/^Author: *(.+)$/m.exec(e)?.[1]?.trim());let l=[],c={t:"Opening pages",b:[]},d=0,u=()=>{c.b.length&&l.push(c)};t.ocr||l.push(...Mm(i));let h=t.ocr?wm(i):[],p=[],x=t.ocr&&(i.slice(0,2e5).match(/\bthe\b/gi)||[]).length>Math.min(i.length,2e5)/400,y=/^(?:chapter|chap|book|part|section|lecture|volume|vol|letter|canto|act)\b\.? *[\dIVXLC]{1,7}\b/i,f="",m=!1,v=S=>{if(t.ocr&&/(?:^|\s)CHAP\.?$/.test(S))return!1;let M=y.exec(S)?.[0].toLowerCase().replace(/\W+/g,"")||"",g=Oi(M?S.slice(y.exec(S)[0].length):S.replace(/[\s.]+[\divxlcj]{1,6}\W*$/i,""));return(M?M===f&&(!g||p.some(_=>wh(_,g))):p.some(_=>wh(_,g)))?!1:(M&&(f=M),g&&p.push(g),!0)},A=S=>S.replace(/[\s.]+(?:\d{1,4}|[ivxlcj]{1,6})\W*$/,"").replace(/[.,;:]$/,"").trim()||S;for(let S of h){if(S.head){if(!v(S.head)){m=!0;continue}u(),c={t:A(S.head),b:[]},d=0;continue}let M=(S.text??S).split(`
`).map(z=>z.trim()).filter(Boolean);if(!M.length)continue;let g=M.join(" ").replace(/(\p{L})- (?=\p{Ll})/gu,t.ocr?"$1":"$1- ").replace(/\s+/g," ").replace(/_([^_]{1,200})_/g,"$1").trim();if(!g||t.ocr&&!/\p{L}{2}/u.test(g))continue;if(M.length<=2&&g.length<=90&&Ch.test(g)&&!(t.ocr&&/^(?:book|part|act|scene|letter|section|volume|notes?|canto|lecture|chapter)\b/i.test(g)&&!y.test(g)&&!us(g)&&g.length>8)&&!(t.ocr&&/ (?:of|the|and|an?|in|to|for|by|reads?|provides?)$/.test(g))&&!(t.ocr&&(g.match(/\p{Lu}/gu)||[]).length<3)&&!(t.ocr&&!ql(g)&&!/^\w+ [\dIVXLC]+\.?$/i.test(g))){if(!v(g)){m=!0;continue}u(),c={t:A(g),b:[]},d=0;continue}t.ocr&&(g=km(x?Am(g):g));let _=c.b.at(-1);if(m&&_&&_[1].length>60&&!/[.!?:;”’)\]*—]$/.test(_[1])&&/^[\p{Ll}(,;]/u.test(g)){_[1]=/\p{L}-$/u.test(_[1])?_[1].slice(0,-1)+g:_[1]+" "+g,m=!1;continue}m=!1;let U=g.split(" ").length,I=c.t.startsWith("Opening pages")?3200:12e3;if(d>I&&c.b.length&&(d>I*1.3||/[.!?]\W*$/.test(c.b.at(-1)[1])&&!/^\p{Ll}/u.test(g))){let z=c.t.replace(/ \(\d+\)$/,""),X=Number(/ \((\d+)\)$/.exec(c.t)?.[1]||1)+1;u(),c={t:`${z} (${X})`,b:[]},d=0}c.b.push(["p",g]),d+=U}if(u(),t.ocr)for(let S=1;S<l.length;S++)l[S].b.reduce((M,g)=>M+g[1].split(" ").length,0)<90&&(l[S-1].b.push(["p",l[S].t],...l[S].b),l.splice(S--,1));if(t.ocr){for(let S of l){Rm(S);let M=S.b[0];/^(?:chapter|book|part|section|lecture|letter) *[\dIVXLC]+$/i.test(S.t)&&S.b.length>1&&M[1].length<100&&us(M[1])&&!/\d$/.test(M[1])&&(S.t+=": "+M[1].replace(/\.$/,""),S.b.shift());for(let g of S.b)g[0]==="p"&&g[1].length<400&&/^(?:[*†‡■•^'’‘]|\d{1,2}) ?\p{Lu}/u.test(g[1])&&/\bp{1,2}\. ?\d|\bibid\b|\bop\. cit|\bvol\. [ivx\d]/i.test(g[1])&&(g[0]="f")}for(let S=l.length-1;S>=0;S--)l[S].b.length||l.splice(S,1)}if(l.every(S=>S.t.startsWith("Opening pages"))&&l.forEach((S,M)=>{S.t="Part "+(M+1)}),!l.length)throw new Error("unavailable");let T=[...n].reduce((S,M)=>S*31+M.charCodeAt(0)>>>0,7)%360;return{slug:n,outside:!0,title:s||"Untitled book",author:o||"",credit:t.credit||"",year:"",kind:"",area:t.credit||"",areaId:"",hue:T,lede:"",about:"",scan:t.scan||"",source:t.source||"",ocr:!!t.ocr,chapters:l,notes:[]}}function xn(n,e){for(let t=Math.min(e,n.b.length-1);t>=0;t--)if(n.b[t][0]==="p"&&n.b[t][2])return n.b[t][2];return""}function Ih(n,e=null){let t=[];return n.chapters.forEach((i,r)=>i.b.forEach((a,s)=>{a[0]==="p"&&a[1].length>80&&!(e&&e.c===r&&e.b===s)&&t.push({c:r,b:s})})),t[Math.floor(Math.random()*t.length)]||{c:0,b:0}}var Im=n=>Math.max(1,Math.round(n/230));function ps(n){let e=Im(n);return e<60?e+" min":(e/60>=10?Math.round(e/60):Math.round(e/6)/10)+" h"}var kh=n=>String(n||"").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[‘’]/g,"'").replace(/[“”]/g,'"').toLowerCase();function Ph(n,e,t,i=150){let r=Math.max(0,e-i*.4),a=Math.min(n.length,e+t+i*.6);return r>0&&(r=n.indexOf(" ",r)+1||r),a<n.length&&(a=n.lastIndexOf(" ",a)>e+t?n.lastIndexOf(" ",a):a),{before:(r>0?"\u2026":"")+n.slice(r,e),hit:n.slice(e,e+t),after:n.slice(e+t,a)+(a<n.length?"\u2026":"")}}function fs(n,e,t=200){let i=/^"(.+)"$/.exec(e.trim())?.[1],r=(i?[i]:e.split(/\s+/)).map(kh).filter(s=>s.length>1),a=[];return r.length&&n.chapters.forEach((s,o)=>s.b.forEach((l,c)=>{if(l[0]!=="p"||a.length>=t)return;let d=kh(l[1]),u=d.indexOf(r[0]);u<0||!r.every(h=>d.includes(h))||a.push({c:o,b:c,at:d.length===l[1].length?u:0,length:d.length===l[1].length?r[0].length:0})})),a}function Jr(n,e){let t=n?.b[e];if(!t||t[0]==="p")return[e,0];if(t[0]==="x"&&t[1]!=null)return[t[1],t[2]||0];let i=n.b.findIndex((r,a)=>a>e&&r[0]==="p");return[i<0?e:i,0]}function Lh(n,e){let[t,i]=Jr(n,e.b),r=n?.b[t]?.[1];if(typeof r!="string")return e;let a=e.s+i,s=e.e+i,o=c=>String(c||"").replace(/[^\p{L}\p{N}]+/gu,""),l=o(e.q);if(l&&!o(r.slice(a,s)).startsWith(l)){let c=[],d="";for(let h=0;h<r.length;h++)/[\p{L}\p{N}]/u.test(r[h])&&(d+=r[h],c.push(h));let u=[];for(let h=d.indexOf(l);h>=0;h=d.indexOf(l,h+1))u.push(h);if(u.length){let h=u.sort((x,y)=>Math.abs(c[x]-a)-Math.abs(c[y]-a))[0],p=e.e-e.s;a=c[h],s=e.q.length<300?c[h+l.length-1]+1:a+p,/[.,;:!?”’)]/.test(r[s]||"")&&/[.,;:!?"”'’)]$/.test(e.q)&&s++}}return t===e.b&&a===e.s&&s===e.e?e:{...e,b:t,s:a,e:Math.min(s,r.length)}}ei();var ms=13,xi=(n,e,t)=>Math.max(e,Math.min(t,n)),Pm=n=>n<.5?4*n*n*n:1-(-2*n+2)**3/2;function Nh(n,e,t){let i=V=>L("div",{className:"bk-paper bk-"+V,ariaHidden:"true"}),r=i("l"),a=i("r"),s=[L("p",{className:"bk-head bk-l"}),L("p",{className:"bk-head bk-r"})],o=[L("p",{className:"bk-foot bk-l"}),L("p",{className:"bk-foot bk-r"})],l=(V,fe,W)=>L("button",{type:"button",className:"bk-corner bk-"+(V<0?"l":"r"),title:fe,ariaLabel:fe,onclick:()=>xe(V)},mn(W,20)),c=l(-1,"Previous page (\u2190)","back"),d=l(1,"Next page (\u2192)","next"),u=V=>L("div",{className:"bk-edge bk-"+(V<0?"l":"r"),onclick:()=>xe(V)}),h=L("div",{className:"bk-view"},n),p=L("i",{className:"bk-stack bk-l"}),x=L("i",{className:"bk-stack bk-r"}),y=L("i",{className:"bk-ribbon",hidden:!0}),f=L("div",{className:"bk"},L("i",{className:"bk-board"}),p,x,r,a,u(-1),u(1),h,...s,...o,L("i",{className:"bk-gutter"}),y,c,d),m=!1,v=0,A=2,T=0,S=0,M=0,g=0,_=0,U=1,I=[],z=null,X=null,F=()=>n.getBoundingClientRect().left,j=V=>Math.floor((V-F())/T+.02),Y=V=>{let fe=V.getClientRects();return fe.length?[Math.max(0,j(fe[0].left)),Math.max(0,j(fe[fe.length-1].left))]:[0,0]},H="",D=()=>e.clientWidth-parseFloat(getComputedStyle(e).paddingRight)+"x"+e.clientHeight;function Z(){let V=getComputedStyle(e),fe=e.clientWidth-parseFloat(V.paddingLeft)-parseFloat(V.paddingRight),W=e.clientHeight;if(m=W>=400&&fe>=260,H=D(),!m)return!1;A=fe>=860&&fe/W>1.02?2:1;let me=fe<620;S=Math.round(Math.min(W-(me?14:44),1080)),T=Math.floor(A===2?Math.min((fe-76)/2,S*.82):Math.min(fe-(me?14:90),S*.8+(me?200:0))),M=Math.round(xi(T*.115,me?24:46,74)),g=me?44:Math.round(xi(S*.085,48,76)),_=S-g-(me?58:Math.round(xi(S*.095,60,84)));let ke=(R,Ge)=>f.style.setProperty(R,Ge+"px");return ke("--pw",T),ke("--ph",S),ke("--m",M),ke("--mt",g),ke("--th",_),ke("--cw",T-2*M),f.dataset.pages=A,O(),!0}function O(){let V=n.querySelector(".bk-last");U=V?Y(V)[1]+1:1,I=[...n.children].filter(fe=>fe.getClientRects().length).map(fe=>[fe,...Y(fe)])}let $=V=>xi(V-V%A,0,Math.max(0,U-1-(U-1)%A));function pe(V,fe){v=$(V),n.style.transform=`translateX(${-v*T}px)`,K(),fe||t.moved()}function _e(V){return A===2?V%2?"r":"l":"r"}let Ie=(V,fe)=>(fe?" is-end":"")+(Math.floor(V/2)%2?" is-flip":"");function K(){for(let[fe,W]of(A===2?[r,a]:[null,a]).entries()){if(!W){s[0].textContent=o[0].textContent="";continue}let me=A===2?v+fe:v,ke=me<U||A===2?t.label(me,U):{};W.className=`bk-paper bk-${fe?"r":"l"}`+Ie(me,ke.end),s[fe].textContent=ke.head||"",o[fe].textContent=me<U&&ke.foot||""}let V=t.part(v,U);p.style.width=3+V*13+"px",x.style.width=3+(1-V)*13+"px",c.disabled=v===0&&!t.can(-1),d.disabled=v+A>=U&&!t.can(1)}function we(V){let fe=_e(V),W=t.label(V,U),me=L("div",{className:"bk-face bk-is-"+fe},L("div",{className:`bk-paper bk-${fe}`+Ie(V,W.end)}));if(V>=U)return me;let ke=I.filter(([,Ge,Xe])=>Ge<=V&&Xe>=V),R=n.cloneNode(!1);if(R.removeAttribute("tabindex"),ke.length){let[Ge,Xe]=ke[0],ze=Ge.getClientRects()[0].top-n.getBoundingClientRect().top;ze>.5&&R.append(L("div",{style:`height:${ze}px;margin:0`})),ke.forEach(([ye],tt)=>{let Pe=ye.cloneNode(!0);tt||(Pe.style.marginTop="0"),R.append(Pe)}),R.style.transform=`translateX(${-(V-Xe)*T}px)`;for(let ye of R.querySelectorAll("[id]"))ye.removeAttribute("id")}return me.append(L("div",{className:"bk-view"},R),L("p",{className:`bk-head bk-${fe}`,textContent:W.head||""}),L("p",{className:`bk-foot bk-${fe}`,textContent:W.foot||""})),me}let be=()=>L("div",{className:"bk-face bk-is-l"},L("div",{className:"bk-paper bk-l"}));function Q(V,fe,W,me){let ke=[],R=T/ms,Ge=L("div",{className:"bk-leaf",ariaHidden:"true",inert:!0}),Xe=L("i",{className:"bk-shade"}),ze=Ge;for(let Pe=0;Pe<ms;Pe++){let qe=(N,ie)=>{let se=N.cloneNode(!0);return se.style.left=-ie+"px",se},E=[L("div",{className:"bk-front"},qe(V,Pe*R)),L("div",{className:"bk-back"},qe(fe,T-(Pe+1)*R))],b=L("div",{className:"bk-strip",style:`left:${Pe?R:0}px;width:${R+(Pe<ms-1?.7:0)}px`},...E);ze.append(b),ze=b,ke.push([b,E])}W&&W.classList.add("bk-under",me>0?"is-l":"is-r");let ye=[W,Xe,Ge].filter(Boolean);return f.append(...ye),t.cloned(),{set:Pe=>{let qe=0;ke.forEach(([E,b],N)=>{let ie=180*Pm(xi(Pe*1.3-.3*(1-N/(ms-1)),0,1));E.style.transform=`rotateY(${qe-ie}deg)`,qe=ie;let se=Math.sin(ie*Math.PI/180);b[0].style.filter=`brightness(${(1-se*.34).toFixed(3)})`,b[1].style.filter=`brightness(${(1-se*.22).toFixed(3)})`,A===1&&(b[1].style.opacity=xi((1-Pe)*4,0,1))}),Xe.style.opacity=(Math.sin(Pe*Math.PI)*.55).toFixed(3)},dir:me,done:!1,drop(){if(!this.done){this.done=!0,this.after?.();for(let Pe of ye)Pe.remove();f.classList.remove("is-turning"),z===this&&(z=null),t.cloned()}}}}function ne(V,fe,W,me){return new Promise(ke=>{let R=performance.now(),Ge=Xe=>{if(V.done)return ke();let ze=xi((Xe-R)/me,0,1);V.p=fe+(W-fe)*ze,V.set(V.p),ze<1?requestAnimationFrame(Ge):(V.drop(),ke())};V.set(fe),requestAnimationFrame(Ge)})}function Me(V,fe){z?.drop(),X?.();let W=A===2?[we(v),we(v+1)]:[we(v)];if(fe(),f.classList.add("is-turning"),A===1){let me=we(v);return z=V>0?Q(W[0],be(),null,0):Q(me,be(),W[0],-1)}return z=V>0?Q(W[1],we(v),W[0],1):Q(we(v+1),W[0],W[1],-1)}function ee(V,fe){if(!m||mi()||!f.isConnected||document.hidden){fe();return}let W=Me(V,fe);ne(W,V>0?0:1,V>0?1:0,A===2?780:560)}let ae=V=>V>0?v+A<U:v>0;function xe(V){m&&(ae(V)?ee(V,()=>pe(v+V*A)):t.can(V)&&t.over(V))}function ce(V,fe){let W=$(V);W!==v&&(fe?pe(W):ee(W>v?1:-1,()=>pe(W)))}let he=null;f.addEventListener("pointerdown",V=>{V.pointerType!=="mouse"&&V.isPrimary&&(he={id:V.pointerId,x:V.clientX,y:V.clientY,t:performance.now()})}),addEventListener("pointermove",V=>{if(!he||V.pointerId!==he.id||!m)return;let fe=V.clientX-he.x,W=V.clientY-he.y;if(!he.dir){if(!getSelection().isCollapsed){he=null;return}if(Math.abs(W)>24&&Math.abs(W)>Math.abs(fe)){he=null;return}if(Math.abs(fe)<12)return;he.dir=fe<0?1:-1,he.from=v,ae(he.dir)&&!mi()&&(he.sheet=Me(he.dir,()=>pe(v+he.dir*A,!0)))}if(he.sheet){let me=xi(-fe*he.dir/(T*(A===2?1.6:.95)),0,1);he.p=he.dir>0?me:1-me,he.sheet.set(he.p)}},{passive:!0});let Le=V=>{if(!he||V.pointerId!==he.id)return;let{dir:fe,sheet:W,x:me,t:ke,from:R,p:Ge=0}=he,Xe=Math.abs(V.clientX-me),ze=V.type==="pointerup"&&(Xe>T*.3||Xe>28&&performance.now()-ke<320)&&(V.clientX-me)*fe<0;if(he=null,!fe)return;if(!W){ze&&xe(fe);return}if(W.done){t.moved();return}let ye=ze===fe>0?1:0;ne(W,Ge,ye,120+380*Math.abs(ye-Ge)),ze?t.moved():W.after=()=>pe(R)};addEventListener("pointerup",Le),addEventListener("pointercancel",Le);let Ee=0,Te=0;e.addEventListener("wheel",V=>{if(!m||V.ctrlKey||V.target.closest(".rdr-drawer"))return;V.preventDefault();let fe=performance.now();if(fe<Te){Ee=0;return}if(Ee+=Math.abs(V.deltaX)>Math.abs(V.deltaY)?V.deltaX:V.deltaY,Math.abs(Ee)>50){Te=fe+620;let W=Math.sign(Ee);Ee=0,xe(W)}},{passive:!1}),n.addEventListener("focusin",V=>{if(!m||V.target===n)return;let[fe]=Y(V.target.closest(".bk-tag,.rdr-gut")?.parentNode||V.target);(fe<v||fe>=v+A)&&pe(fe)});function ue(V,fe){if(f.style.setProperty("--cloth",fe),!m||mi()||document.hidden)return;X?.();let W=L("div",{className:"bk-lid",ariaHidden:"true"},L("div",{className:"bk-lid-front"},V),L("div",{className:"bk-lid-back"}));f.append(W),f.classList.add("is-opening");let me={duration:1250,delay:260,easing:"cubic-bezier(.55,.06,.25,1)",fill:"both"},ke=[W.animate([{transform:"rotateY(0)"},{transform:"rotateY(-180deg)"}],me)];A===2&&ke.push(f.animate([{transform:`translateX(${-T/2}px)`},{transform:"none"}],me));let R=X=()=>{if(X===R){X=null;for(let Ge of ke)Ge.cancel();f.classList.remove("is-opening"),W.style.transform="rotateY(-180deg)",W.lastChild.animate([{opacity:1},{opacity:0}],{duration:260,fill:"both"}).onfinish=()=>W.remove()}};ke[0].onfinish=R}return{el:f,layout:Z,show:pe,turn:xe,animate:ee,goTo:ce,openUp:ue,pagesOf:Y,columnAt:j,ribbon:y,fits:()=>m&&H===D(),stop(V){z?.drop(),V||X?.(),he=null},off(){m=!1,n.style.transform=""},get on(){return m},get k(){return v},get n(){return A},get count(){return U},get turning(){return!!z}}}ei();var jl="btr-reading-v1",Dh=()=>({v:1,card:null,name:"",books:{},marks:[],hl:[],days:[],tally:{},stars:[],scans:{},gone:{}}),Yl=null;function Uh(){try{let n=JSON.parse(localStorage.getItem(jl)||"null");if(n&&n.v===1&&typeof n.books=="object")return{...Dh(),...n}}catch{}return Dh()}function Fn(){return Yl||(Yl=Uh())}function yn(n){let e=Fn();n(e);try{localStorage.setItem(jl,JSON.stringify(e))}catch{}return document.dispatchEvent(new CustomEvent("btr:reading-change")),e}addEventListener("storage",n=>{(n.key===jl||n.key===null)&&(Yl=Uh(),document.dispatchEvent(new CustomEvent("btr:reading-change")))});var Lm=(n=new Date)=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`,Nm=()=>Math.random().toString(36).slice(2,10);function gs(){return Fn().card||yn(e=>{e.card={id:"BTR-"+String(Math.floor(1e3+Math.random()*9e3))+"-"+String(Math.floor(1e3+Math.random()*9e3)),since:new Date().toISOString()}}),Fn().card}function Fh(){let n=Fn();if(n.name)return n.name;try{return(sessionStorage.getItem("btr-forum-name")||localStorage.getItem("btr-name")||"").slice(0,40)}catch{return""}}function Oh(n){let e=String(n||"").replace(/[\u0000-\u001f\u007f]+/g," ").replace(/\s+/g," ").trim().slice(0,40).trim();yn(t=>{t.name=e});try{e?sessionStorage.setItem("btr-forum-name",e):sessionStorage.removeItem("btr-forum-name")}catch{}return e}function Bh(){let n=Lm();Fn().days.at(-1)!==n&&(gs(),yn(e=>{e.days.push(n),e.days.length>730&&e.days.splice(0,e.days.length-730)}))}function zh(n){yn(e=>{e.tally[n]=(e.tally[n]||0)+1})}function vn(n){return Fn().books[n]||null}function Zl(n,e,t,i){gs(),yn(r=>{let a=r.books[n]||(r.books[n]={done:[]});a.c=e,a.b=t,a.at=Date.now(),i&&(a.n=i)})}function Hh(n,e,t){return vn(n)?.done.includes(e)?!1:(yn(r=>{let a=r.books[n]||(r.books[n]={c:e,b:0,done:[],at:Date.now()});a.done.push(e),a.n=t,a.done.length>=t&&!a.fin&&(a.fin=Date.now())}),!0)}var Jl=(n,e)=>{n.gone||(n.gone={}),n.gone[e]=Date.now();let t=Object.keys(n.gone);if(t.length>600)for(let i of t.sort((r,a)=>n.gone[r]-n.gone[a]).slice(0,t.length-600))delete n.gone[i]};function Vh(n,e){let t=vn(n);!t||t.t===e.title||yn(i=>{Object.assign(i.books[n],{t:bn(e.title,240),a:bn(e.author,160)})})}function Kl(n){return Fn().marks.filter(e=>e.slug===n)}function Ql(n,e,t,i){let r=Fn().marks.findIndex(a=>a.slug===n&&a.c===e&&a.b===t);return yn(a=>{r>=0?(a.marks.splice(r,1),Jl(a,`m:${n}/${e}/${t}`)):a.marks.push({slug:n,c:e,b:t,q:i.slice(0,120),at:Date.now()})}),r<0}function xs(n,e=null){return Fn().hl.filter(t=>t.slug===n&&(e===null||t.c===e))}function Gh(n){let e={id:Nm(),at:Date.now(),note:"",...n};return gs(),yn(t=>{t.hl.push(e)}),e}function ec(n,e){yn(t=>{let i=t.hl.find(r=>r.id===n);i&&Object.assign(i,e,{ed:Date.now()})})}function bs(n){yn(e=>{e.hl=e.hl.filter(t=>t.id!==n),Jl(e,"h:"+n)})}var bn=(n,e)=>String(n||"").replace(/[\u0000-\u001f\u007f]+/g," ").trim().slice(0,e);function Wh(n){return bn(n?.key||(n?.slug?"btr:"+n.slug:n?.url||n?.title+"|"+(n?.author||"")),300)}function Dm(){let n=Fn().stars;return Array.isArray(n)?n:[]}function Kr(n){let e=Wh(n);return Dm().some(t=>t.key===e)}function ys(n){let e=Wh(n);if(!e||!n?.title)return!1;let t=!1;return gs(),yn(i=>{Array.isArray(i.stars)||(i.stars=[]);let r=i.stars.findIndex(a=>a.key===e);if(r>=0){i.stars.splice(r,1),Jl(i,"s:"+e);return}t=!0,i.stars.unshift({key:e,title:bn(n.title,240),author:bn(n.author,160),cover:bn(n.cover,400),url:bn(n.url,600),slug:bn(n.slug,120),meta:bn(n.meta,160),source:bn(n.source,120),links:(n.links||[]).slice(0,6).map(a=>({label:bn(a.label,60),url:bn(a.url,600)})).filter(a=>a.url),at:Date.now()}),i.stars.length>400&&(i.stars.length=400)}),t}var qh=["#4a1f1c","#1f3328","#1e2b45","#4b3417","#38203c","#23373b","#5a3a22","#2d2a26"],Um=n=>{let e=7;for(let t of String(n))e=Math.imul(e,31)+t.charCodeAt(0)|0;return qh[(e>>>0)%qh.length]};function Fm({title:n,author:e,cover:t},i){let r=t&&L("img",{alt:"",decoding:"async",src:t,onerror:a=>{a.target.closest(".pb-front")?.classList.remove("is-whole"),a.target.remove()}});return L("div",{className:"pb-front"+(i&&t?" is-whole":"")},r,L("strong",{textContent:String(n||"").split(/[:;(]/)[0].trim().slice(0,90)}),L("i"),e&&L("span",{textContent:e}))}var $h=(n,e)=>L("div",{className:"pb-closed"},L("div",{className:"pb-closed-book",ariaHidden:"true",style:`--cloth:${Um(n.title)}`},Fm(n,!1),L("span",{className:"btr-apple over",ariaHidden:"true"},L("i"))),L("p",{className:"rdr-loading",role:"status",textContent:e}));ei();ac();var Qr=n=>String(n||"").normalize("NFKD").replace(/[^\p{L}\d]+/gu,"").toLowerCase(),zm=/^\W*(?:f[il1][gqcoea][.,;:]?|fm|fre|f1g|fio|fia)[.,:;]? *([\dOoIl]{1,3})(?=\D|$)/i,au=n=>n.replace(/[Oo]/g,"0").replace(/[Ili]/g,"1"),Hm=/^(?:a|an|the|of|in|on|at|to|by|with|from|and|or|for|as|near|after|before|between|de|du|la|le)$/i,Vm=/^(?:[ivxlc]+|[a-z](?:\.[a-z])+)\.?$/i,Gm=n=>n.split(" ").map((e,t)=>{let i=e.replace(/^\P{L}+|\P{L}+$/gu,"");return t&&Hm.test(i)?e.toLowerCase():i.length>1&&Vm.test(i)?e:e.toLowerCase().replace(/\p{L}/u,r=>r.toUpperCase()).replace(/-(\p{L})/gu,(r,a)=>"-"+a.toUpperCase())}).join(" ");function sc(n){let e=String(n||"").replace(/\{/g,"(").replace(/\}/g,")").replace(/\s+/g," ").replace(/\s+([,.;:!?])/g,"$1").trim(),t=zm.exec(e);return t&&/\d/.test(au(t[1]))&&(e=`Fig. ${Number(au(t[1]))}`+(i=>i?". "+i:"")(e.slice(t[0].length).replace(/^[\s.,:;*"'’^—–-]+(?=.)|^\W+$/,""))),Qr(e).length<3||Qr(e).length<e.replace(/\s/g,"").length*.6||/^\W*(?:photo\b|copyright|chapter\b)/i.test(e)||!t&&/^\d+ \P{Ll}+$|^\P{Ll}+ \d{1,3}$/u.test(e)||/^[^\p{L}\d"“'‘(\[]|[\\^~£♦<>|=•«»€]/u.test(e)?"":(e===e.toUpperCase()&&e.length>5&&!t&&(e=Gm(e)),e.replace(/[\s,;:*^~_|]+$/,"").slice(0,300))}var Wm=n=>/^[\p{L}\p{M}'’-]{3,}$/u.test(n)&&/[aeiouyà-ü]/i.test(n)&&!/(.)\1\1|[^aeiouyà-ü'’-]{6}/i.test(n)&&!/\p{Ll}\p{Lu}/u.test(n);function Xm(n){let e=String(n).split(/\s+/).filter(Boolean),t=e.join("");return/^(?:(?:No|Nos|Figs?|Plate|Pl)\.?)?[\d.,;:()–—-]*$/i.test(t)||(t.match(/[^\P{L}\p{Script=Latin}]/gu)||[]).length>3?!1:/^\[Photo/.test(n)&&n.length<60?!0:e.map(r=>r.replace(/^[^\p{L}]+|[^\p{L}]+$/gu,"")).filter(Wm).join("").length<t.length*.4&&(t.length<9||/[\\^*{}|<>£§•~™«»■►_$@#%]|(\D)\1\1|\p{Ll}\p{Lu}\p{Ll}/u.test(n))}function su(n,e,t=!0){let i=[],r=[],a="",s=new Map;n.forEach((y,f)=>y.b.forEach((m,v)=>{let A=m[0]==="s"||m[0]==="n"||m[0]==="x"?"":Qr(m[1]);A&&((m[0]==="c"||A.length<200&&m[0]==="p")&&s.set(f+":"+v,A),!(m[0]==="c"||m[0]==="f")&&(i.push(a.length),r.push([f,v]),a+=A))}));let o=y=>{let f=0,m=i.length-1;for(;f<m;){let v=f+m+1>>1;i[v]<=y?f=v:m=v-1}return f},l=0,c=(y,f)=>{for(let m of[48,30,18]){let v=f?y.slice(-m):y.slice(0,m);if(v.length<Math.min(m,14)||m<48&&y.length<=m)continue;let A=a.indexOf(v,Math.max(0,l-6e3));if(m===18&&A>l+4e4&&(A=-1),A>=0||m===48&&(A=a.indexOf(v))>=0)return f?A+v.length-1:A}return-1},d=e.map(y=>{let f=c(y.before,!0),m=f>=0?-1:c(y.after,!1),v=f>=0?f:m;return v<0?{pic:y,i:null}:(l=v,{pic:y,i:f>=0?o(f):o(m)-1,near:o(v)})});d.forEach((y,f)=>{if(y.i===null)return;let m=d.slice(0,f).findLast(A=>A.i!==null),v=d.slice(f+1).find(A=>A.i!==null);m&&v&&v.i>=m.i&&(y.i<m.i-3||y.i>v.i+3)&&(y.i=null)});let u=[],h=new Set,p=d.findIndex(y=>y.i!==null),x=d.findLastIndex(y=>y.i!==null);return d.forEach(({pic:y,i:f},m)=>{if(f===null)if(!(m<p)||y.s<.5||y.w*y.h<9e4){let g=d.slice(0,m).findLast(U=>U.i!==null),_=d.slice(m+1).find(U=>U.i!==null);if(m<p||m>x||!g||!_||_.i-g.i>14)return;f=g.i}else f=-1;let[v,A]=f<0?[0,-1]:r[f],T=Qr(y.cap),S=T&&new Set([T,Qr(sc(y.cap))]),M=y.say??sc(y.cap);for(let g=-4;g<=9;g++){let _=v+":"+(A+g),U=s.get(_),I=n[v].b[A+g];if(!(!U||h.has(_))&&(S&&(S.has(U)||I[0]==="c"&&U.length>5&&(T.includes(U)||U.includes(T)&&T.length>3))||!T&&I[0]==="c"&&g>0&&g<3)){h.add(_),I[0]==="c"&&y.say==null&&(M=sc(I[1])||M);break}}if(t)for(let g=-4;g<=9;g++){let _=n[v].b[A+g];(_?.[0]==="p"&&_[3]!=="v"||_?.[0]==="h"&&!/^\W*(?:❦|[IVXLC\d]+)\W*$/.test(_[1]))&&Xm(_[1])&&h.add(v+":"+(A+g))}u.push({c:v,b:A,src:y.src,big:y.big||y.src,w:y.w,h:y.h,s:y.s,cap:M,...y.page!=null?{page:y.page}:{}})}),{pics:u,hide:[...h]}}async function ou(n){return n.pics||!n.outside?n.pics||null:n.picsAsked||(n.picsAsked=(async()=>{for(let e of[0,6e3]){e&&await new Promise(t=>setTimeout(t,e));try{let t=await fetch("/api/book-pictures?"+(n.slug.startsWith("pg-")?"pg=":"ia=")+encodeURIComponent(n.slug.slice(3)));if(!t.ok){if(t.status===400)break;continue}let{pics:i=[]}=await t.json(),r=su(n.chapters,i.filter(a=>/^(?:https:\/\/iiif\.archive\.org\/|\/api\/book-pictures\?)/.test(a.src)));return n.picsHide=r.hide,n.pics=r.pics}catch{}}return null})())}function qm(n,e,t){let i=n.naturalWidth,r=n.naturalHeight,a=L("canvas",{width:i,height:r}),s=a.getContext("2d",{willReadFrequently:!0});s.drawImage(n,0,0);let o;try{o=s.getImageData(0,0,i,r)}catch{return null}let l=o.data,c=new Uint32Array(256),d=Math.max(1,Math.round(i*r/4e4))*4,u=0,h=0,p=0,x=0;for(let _=0;_<l.length;_+=d){if(l[_+3]<128)return null;c[l[_]*77+l[_+1]*150+l[_+2]*29>>8]++,u++}let y=_=>{let U=0;for(let I=0;I<256;I++)if((U+=c[I])>=u*_)return I;return 255},f=y(.9),m=Math.min(y(.01),f-60);if(t?.outside&&!e.cap&&(y(.985)<70||y(.004)>f-45))return"none";if(f<110)return null;for(let _=0,U=0;_<l.length&&!(l[_]*77+l[_+1]*150+l[_+2]*29>>8>=f&&(h+=l[_],p+=l[_+1],x+=l[_+2],U++,U>4e3));_+=d);let v=0,A=Math.max(h,p,x,1),T=(h-p)/A,S=(p-x)/A;for(let _=0;_<l.length;_+=d){let U=Math.max(l[_],l[_+1],l[_+2]);Math.abs(l[_]-l[_+1]-T*U)+Math.abs(l[_+1]-l[_+2]-S*U)>42&&v++}if(v>u*.12)return null;let M=new Uint8Array(256),g=f-10;for(let _=0;_<256;_++)M[_]=_>=g?0:Math.round(Math.min(1,(g-_)/Math.max(40,g-m))*236);for(let _=0;_<l.length;_+=4){let U=l[_]*77+l[_+1]*150+l[_+2]*29>>8;l[_]=34,l[_+1]=25,l[_+2]=16,l[_+3]=M[U]}return s.putImageData(o,0,0),a}var sr=new Map;function $m(n,e){if(sr.set(n,e),sr.size>60){let[t,i]=sr.entries().next().value;sr.delete(t),setTimeout(()=>URL.revokeObjectURL(i),6e4)}}function lu(n,e){let t=L("img",{alt:n.cap||"Picture from the printed book",width:n.w,height:n.h,decoding:"async",loading:"lazy"}),i=L("figure",{className:"rdr-fig",style:`--s:${Math.max(.16,Math.min(1,n.s||1))};--r:${(n.w/n.h||1).toFixed(4)}`}),r=L("button",{type:"button",title:"Look closer",ariaLabel:n.cap?"Look closer: "+n.cap:"Look closer at this picture",onclick:o=>{o.stopPropagation(),Ym(n,e,r)}},t);i.append(r),n.cap&&i.append(L("figcaption",{textContent:n.cap}));let a=0,s=()=>i.classList.add("is-in");return t.addEventListener("load",()=>{if((!n.w||!n.h)&&(n.w=t.naturalWidth,n.h=t.naturalHeight,i.style.setProperty("--r",(n.w/n.h).toFixed(4)),i.dispatchEvent(new CustomEvent("btr:figure-size",{bubbles:!0}))),t.src.startsWith("blob:")){i.classList.add("is-ink"),s();return}let o=null;try{o=qm(t,n,e)}catch{}if(o==="none"){i.hidden=!0,i.dispatchEvent(new CustomEvent("btr:figure-size",{bubbles:!0}));return}if(!o){i.classList.add("is-plate"),s();return}o.toBlob(l=>{if(!l){s();return}let c=URL.createObjectURL(l);$m(n.src,c),t.src=c})}),t.addEventListener("error",()=>{if(t.src.startsWith("blob:")){sr.delete(n.src),t.src=n.src;return}if(a++<2){setTimeout(()=>{t.src=n.src+(n.src.startsWith("/")?(n.src.includes("?")?"&":"?")+"again="+a:"")},1500*a);return}r.remove(),i.classList.add("is-gone"),n.cap||(i.hidden=!0)}),n.src.startsWith("https:")&&(t.crossOrigin="anonymous"),t.src=sr.get(n.src)||window.koPlates?.[n.src]||n.src,i}function Ym(n,e,t){let i=L("img",{src:n.big||n.src,alt:n.cap||"Picture from the printed book",width:n.w,height:n.h}),r=0;i.addEventListener("error",()=>{i.getAttribute("src")!==n.src&&(i.src=n.src)});let a=L("div",{className:"rdr-large-stage"},i),s=n.page||/_(\d{4,5})\.\w+\//.exec(n.big||"")?.[1],o=L("dialog",{className:"rdr-large",ariaLabel:n.cap||"Picture"},a,L("div",{className:"rdr-large-foot"},L("p",{},n.cap&&L("strong",{textContent:n.cap}),L("span",{textContent:[e.title,e.author].filter(Boolean).join(", ")})),L("div",{},Je("Turn",{className:"rdr-ghost",title:"Turn the picture on its side",onclick:()=>{r=(r+1)%4,a.dataset.turn=r}}),Je("Wear it",{icon:"shirt",className:"rdr-ghost",title:"Take this picture to the Garment Lab as a print",onclick:()=>rc(n.src,[n.cap,e.title].filter(Boolean).join(", ").slice(0,120))}),Je("Close",{icon:"close",className:"rdr-cta",onclick:()=>o.close()}))));o.addEventListener("click",l=>{(l.target===o||l.target===a)&&o.close()}),o.addEventListener("close",()=>{o.remove(),t.isConnected&&t.focus({preventScroll:!0})}),document.getElementById("btr-reader").append(o),o.showModal()}ei();var ws=["","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"],jm=["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"],Zm={one:"first",two:"second",three:"third",five:"fifth",eight:"eighth",nine:"ninth",twelve:"twelfth"},Ss=n=>n<20?ws[n]:jm[n/10|0]+(n%10?"-"+ws[n%10]:"");function zi(n){if(n===0)return"zero";if(n>=1e9)return String(n);let e=[];return n>=1e6&&(e.push(zi(n/1e6|0),"million"),n%=1e6),n>=1e3&&(e.push(zi(n/1e3|0),"thousand"),n%=1e3),n>=100&&(e.push(ws[n/100|0],"hundred"),n%=100,n&&e.push("and")),n&&e.push(Ss(n)),e.join(" ")}function cu(n){return zi(n).replace(/[a-z]+$/,e=>Zm[e]||(e.endsWith("y")?e.slice(0,-1)+"ieth":e+"th"))}function oc(n){let e=n/100|0,t=n%100;return n%1e3<10&&n>=1e3?zi(n):Ss(e)+" "+(t===0?"hundred":t<10?"oh "+ws[t]:Ss(t))}var vs={I:1,V:5,X:10,L:50,C:100,D:500,M:1e3},Jm=/^M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/;function _s(n){let e=n.toUpperCase();return!e||!Jm.test(e)?0:[...e].reduce((t,i,r)=>t+(vs[i]<(vs[e[r+1]]||0)?-vs[i]:vs[i]),0)}var Km=[[/&c\b\.?/g,"et cetera"],[/\betc\.(?=[,;:)]|\s[a-z])/g,"et cetera"],[/\betc\./g,"et cetera."],[/&/g,"and"],[/\bviz\.?,?/g,"namely,"],[/\bi\.\s?e\.,?/g,"that is,"],[/\be\.\s?g\.,?/g,"for example,"],[/\bMr\.?(?=\s)/g,"Mister"],[/\bMrs\.?(?=\s)/g,"Missis"],[/\bDr\.?(?=\s)/g,"Doctor"],[/\bRev\.(?=\s)/g,"Reverend"],[/\bProf\.(?=\s)/g,"Professor"],[/\bCapt\.(?=\s)/g,"Captain"],[/\bCol\.(?=\s[A-Z])/g,"Colonel"],[/\bGen\.(?=\s[A-Z])/g,"General"],[/\bLieut\.(?=\s)/g,"Lieutenant"],[/\bMessrs\.?(?=\s)/g,"Messrs"],[/\bEsq\b\.?/g,"Esquire"],[/\bSt\.?(?=\s[A-Z])/g,"Saint"],[/\bHon\.(?=\s[A-Z])/g,"Honourable"],[/\bA\.\s?D\.?/g,"A D"],[/\bB\.\s?C\.(?=\s[a-z(]|[,;:)])/g,"B C"],[/\bB\.\s?C\./g,"B C."],[/\bFigs?\.\s?(?=\d)/g,"figure "],[/\bpp\.\s?(?=[\divxlc])/g,"pages "],[/\bp\.\s?(?=[\divxlc])/g,"page "],[/\bvols?\.\s?(?=[\divxlc])/gi,"volume "],[/\b(?:ch|chap)\.\s?(?=[\divxlc])/gi,"chapter "],[/\bNo\.\s?(?=\d)/g,"number "],[/\bcf\.\s/g,"compare "],[/\bibid\b\.?/gi,"the same work"],[/\bft\.(?=\s[a-z]|[,;])/g,"feet"],[/\bin\.(?=\s(?:by|long|wide|high|deep|thick)\b|[,;])/g,"inches"],[/\blbs?\./g,"pounds"],[/\bd'ye\b/g,"do you"]],Qm=/\b(Henry|Edward|Charles|James|George|William|Louis|Richard|John|Philip|Frederick|Alexander|Ptolemy|Napoleon|Gregory|Innocent|Benedict|Pius|Leo|Paul|Clement|Boniface|Urban|Otto|Rudolf|Rudolph|Francis|Thothmes|Thutmose|Rameses|Ramses|Amenhotep|Amenophis|Seti|Darius|Artaxerxes|Xerxes|Theodosius|Constantine|Catherine|Elizabeth|Mary|King|Queen|Pope|Usertsen|Usertesen|Pepi|Shalmaneser|Sargon|Tiglath-Pileser|Gustavus|Robert|David|Ferdinand|Peter|Ivan|Christian)\s([IVX]{1,5})\b\.?(?=(['’]s\b)?)([,;:)]|\s[a-z]|\s*$)?/g;function Ms(n){let e=" "+n+" ";e=e.replace(/([a-z][.,;:!?]?[”"’')]*)\d{1,2}(?=[\s,.;:)])/g,"$1").replace(/(?<=\s|^)[*^†‡§•»♦]+\d?(?=\s)|[*^†‡]+/g,""),e=e.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,""),e=e.replace(/(\d\.)\d{1,2}(?=\s+[“"‘(]?[A-Z])/g,"$1").replace(/^(\s*)([IVXL]{1,6})\.\s(?=[“"A-Z])/,(t,i,r)=>_s(r)?i+zi(_s(r))+". ":t),e=e.replace(/\{[^}]*\}|\[(?:sic|\d+)\]/gi,"").replace(/[[\]{}]/g," ");for(let[t,i]of Km)e=e.replace(t,i);return e=e.replace(Qm,(t,i,r,a,s="")=>{let o=r==="I"&&!/I\./.test(t)?0:_s(r);return o?`${i} the ${cu(o)}${s}`:t}),e=e.replace(/\b(chapter|book|part|volume|page|pages|plate|section|canto|act|scene|psalm|letter|table|appendix|figure|dynasty)\s([ivxlc]{1,7})\b\.?/gi,(t,i,r)=>{let a=_s(r);return a?i+" "+zi(a):t}),e=e.replace(/\b(\d{1,2})(?:st|nd|rd|th)\b/g,(t,i)=>cu(+i)).replace(/£\s?(\d[\d,]*)/g,"$1 pounds").replace(/\$\s?(\d[\d,]*)/g,"$1 dollars").replace(/(\d)\s?%/g,"$1 per cent").replace(/(\d)\s?°/g,"$1 degrees").replace(/\b1\/2\b|½/g," and a half").replace(/¼/g," and a quarter").replace(/¾/g," and three quarters"),e=e.replace(/\b(1[0-9]\d\d)\s?[-–]\s?(\d{2}|1\d{3})\b/g,(t,i,r)=>oc(+i)+" to "+(r.length===2?Ss(+r)||"hundred":oc(+r))).replace(/(\d)\s?[-–]\s?(?=\d)/g,"$1 to "),e=e.replace(/\b1[1-9]\d\d\b(?!,\d)(?!\s(?:feet|miles|yards|men|pounds|dollars|years|people))/g,t=>oc(+t)).replace(/\b\d{1,3}(?:,\d{3})+\b|\b\d{1,7}\b(?![.,]\d)/g,t=>zi(+t.replace(/,/g,""))),e=e.replace(/\b([A-Z])\.\s?(?=[A-Z]\.)/g,"$1 ").replace(/\b([A-Z])\.(?=\s[A-Z][a-z])/g,"$1"),e=e.replace(/\b[A-Z]{2,}(?:['’]S)?(?:[\s-]+[A-Z]{2,}(?:['’]S)?)+\b/g,t=>t.replace(/[A-Z'’]+/g,i=>i[0]+i.slice(1).toLowerCase())),e=e.replace(/\b[A-Z]{4,}(?:['’]S)?\b/g,t=>t[0]+t.slice(1).toLowerCase()),e.replace(/[“”"«»]/g,'"').replace(/[‘’]/g,"'").replace(/\s*(?:—|–|--)\s*/g,", ").replace(/_/g," ").replace(/[#|/\\<>=+~]/g," ").replace(/,\s*(?=[,.;:!?])/g,"").replace(/^[\s,;:.)-]+/,"").replace(/\s+([,.;:!?])/g,"$1").replace(/\s+/g," ").trim()}var eg=/(?:\b(?:Mr|Mrs|Ms|Dr|St|Rev|Prof|Capt|Col|Gen|Lieut|Sir|Hon|Messrs|Esq|vol|vols|ch|chap|p|pp|no|nos|fig|figs|cf|viz|etc|ed|edit|lib|cap|i\.e|e\.g|ibid|op|cit|loc|sec|sect|Jan|Feb|Aug|Sept|Oct|Nov|Dec|ft|lb|lbs)|(?:^|[\s.(“"‘])[A-Z])\.$/i;function tg(n){let e=[],t=0;for(let i of n.matchAll(/[.!?…]+["”’')\]]*[\d⁰¹²³⁴⁵⁶⁷⁸⁹]{0,2}\s+(?=["“‘'(\[—]*\s?[A-Z\d])/g)){let r=i.index+i[0].length,a=n.slice(t,i.index+i[0].trimEnd().length);i[0][0]==="."&&eg.test(a.replace(/["”’')\]⁰¹²³⁴⁵⁶⁷⁸⁹]+$/,""))||(e.push([t,r]),t=r)}return t<n.length&&n.slice(t).trim()&&e.push([t,n.length]),e}function lc(n,e,t,i){if(t-e<=i)return[[e,t]];for(let r of[/;["”’]?\s/g,/:\s|—\s?/g,/,["”’]?\s(?=(?:and|but|or|which|who|where|when|while|that|for|so|yet|nor|as|if|though|with|in|on)\b)/g,/,\s/g,/\s/g]){if(r.source==="\\s"&&t-e<300)break;let a=(t-e)/2,s=0;for(let o of n.slice(e,t).matchAll(r)){let l=o.index+o[0].length;l>45&&t-e-l>45&&(!s||Math.abs(l-a)<Math.abs(s-a))&&(s=l)}if(s)return[...lc(n,e,e+s,i),...lc(n,e+s,t,i)]}return[[e,t]]}function cc(n,e=230){let t=[],i=null,r=()=>{i&&(i.text=i.raw.map(a=>Ms(a)).join(i.raw.length>1?" ":""),delete i.raw,i.text&&t.push(i),i=null)};for(let[a,s,o]of n){if(o){i||={parts:[],raw:[],rest:.3},i.parts.push([a,0,s.length]),i.raw.push(/[.,;:!?—”"]$/.test(s)?s:s+","),(i.raw.join("").length>120||/[.!?]["”’]?$/.test(s))&&(i.rest=/[.!?]["”’]?$/.test(s)?.5:.15,r());continue}i&&(i.rest=.6),r();let l=[];for(let[c,d]of tg(s)){let u=l.at(-1);u&&(d-c<28||u[1]-u[0]<28)&&d-u[0]<e?u[1]=d:l.push([c,d])}l.forEach(([c,d],u)=>lc(s,c,d,e).forEach(([h,p],x,y)=>{let f=Ms(s.slice(h,p));/[a-z]/i.test(f)&&t.push({parts:[[a,h,p]],text:f,rest:x<y.length-1?.12:u<l.length-1?.34:.72})}))}return r(),t}function dc(n){let e=t=>(/natural|neural/i.test(t.name)?60:0)+(/premium/i.test(t.name)?55:/enhanced/i.test(t.name)?45:0)+(/siri/i.test(t.name)?40:0)+(/^google/i.test(t.name)?30:0)+(/online/i.test(t.name)?6:0)+(/\b(?:ava|zoe|evan|allison|samantha|daniel|serena|karen|moira|tom|nathan|joelle|noelle)\b/i.test(t.name)?14:0)+(/en[-_]GB/i.test(t.lang)?3:/en[-_]US/i.test(t.lang)?2:0)+(t.default?1:0)-(/espeak|compact|eloquence|\b(?:albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|ralph|junior|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i.test(t.name)?80:0);return n.filter(t=>/^en/i.test(t.lang)).map(t=>[e(t),t]).sort((t,i)=>i[0]-t[0]).map(([,t])=>t)}var lr=[.8,.9,1,1.15,1.3,1.5],cr=[[2,"Clara","Warm and expressive, unhurried"],[4,"Edith","Low and even"],[1,"Maud","Bright and lively"],[5,"Walter","Lively, a storyteller\u2019s pace"],[8,"Hugh","Deep and measured"],[9,"Silas","The deepest, and the slowest"]],du="btr-voice-st3",Hi=44100,ng=4,ks="about 100 MB",On="speechSynthesis"in window?window.speechSynthesis:null,or=()=>typeof WebAssembly=="object"&&typeof Worker=="function"&&"caches"in window&&!(navigator.deviceMemory&&navigator.deviceMemory<3),ig=()=>!!navigator.connection?.saveData,bt=(()=>{let n=null,e="off",t=0,i=null,r=null,a=0,s=new Map,o=new Set,l=()=>{for(let u of o)u()},c=u=>{e="off";let h=r;r=null,n?.terminate(),n=null;for(let p of s.values())p.no(new Error(u));s.clear(),h?.no(new Error(u)),l()};function d(){if(e==="ready")return Promise.resolve();if(r)return r.promise;let u={};u.promise=new Promise((h,p)=>{u.yes=h,u.no=p}),r=u,e="fetching",t=0;try{n=new Worker("/site/voice/worker.mjs?v=rraf2492a40c",{type:"module"})}catch{return queueMicrotask(()=>c("no worker")),u.promise}return n.onerror=h=>{h.preventDefault?.(),c(h.message||"worker")},n.onmessage=({data:h})=>{h.is==="progress"?(t=h.got/h.total,l()):h.is==="waking"?(e="waking",l()):h.is==="ready"?(e="ready",i=h,r=null,u.yes(),l()):h.is==="wave"?(s.get(h.id)?.yes(h.pcm),s.delete(h.id)):h.is==="failed"&&(h.id?(s.get(h.id)?.no(new Error(h.why)),s.delete(h.id)):c(h.why))},navigator.storage?.persist?.().catch(()=>{}),n.postMessage({do:"load"}),l(),u.promise}return{load:d,watch:u=>(o.add(u),()=>o.delete(u)),get state(){return e},get got(){return t},get info(){return i},say(u,h,p,x=!1){let y=++a;return new Promise((f,m)=>{s.set(y,{yes:f,no:m}),n.postMessage({do:"say",id:y,text:u,voice:h,speed:p,hurry:x})})},forget(){n?.postMessage({do:"drop",before:a+1});for(let u of s.values())u.no(new Error("dropped"));s.clear()},sleep(){e==="ready"&&(n.terminate(),n=null,e="off",l())},async kept(){try{return(await(await caches.open(du)).keys()).length>=6}catch{return!1}},async remove(){c("removed");try{await caches.delete(du)}catch{}}}})();function hu(n,e){let t=0,i=n.length;for(;t<i&&Math.abs(n[t])<.006;)t++;for(;i>t&&Math.abs(n[i-1])<.006;)i--;t=Math.max(0,t-Hi*.025|0),i=Math.min(n.length,i+Hi*.07|0);let r=0,a=0,s=0;for(let h=t;h<i;h++){let p=Math.abs(n[h]);p>.02&&(r+=p*p,a++),p>s&&(s=p)}let o=a?Math.min(.95/s,Math.max(.6,Math.min(1.9,.12/Math.sqrt(r/a)))):1,l=i-t+Math.round(e*Hi),c=new DataView(new ArrayBuffer(44+l*2)),d=Hi*.012,u=(h,p)=>{for(let x=0;x<4;x++)c.setUint8(h+x,p.charCodeAt(x))};u(0,"RIFF"),c.setUint32(4,36+l*2,!0),u(8,"WAVE"),u(12,"fmt "),c.setUint32(16,16,!0),c.setUint16(20,1,!0),c.setUint16(22,1,!0),c.setUint32(24,Hi,!0),c.setUint32(28,Hi*2,!0),c.setUint16(32,2,!0),c.setUint16(34,16,!0),u(36,"data"),c.setUint32(40,l*2,!0);for(let h=t;h<i;h++){let p=Math.min(1,(h-t)/d,(i-h)/d);c.setInt16(44+(h-t)*2,Math.max(-1,Math.min(1,n[h]*o*p))*32767,!0)}return{url:URL.createObjectURL(new Blob([c.buffer],{type:"audio/wav"})),said:(i-t)/Hi}}function uu(n){let{el:e,prefs:t,save:i}=n,r=new Audio;r.preload="auto";let a=!1,s=!1,o=[],l=0,c=0,d=0,u="",h=!1,p=0,x=0,y=0,f=!1,m=!1,v=new Map,A="",T=ee=>{u=ee},S=()=>{let ee=dc(On?.getVoices()||[]);return ee.find(ae=>ae.voiceURI===t.browserVoice)||ee[0]||null},M=()=>t.voice==="natural"&&or(),g=ee=>ee+"|"+t.speaker+"|"+t.rate;function _(ee,ae=!1){if(ee>=o.length)return null;let xe=g(ee);if(v.has(xe))return v.get(xe);let ce=o[ee],he=bt.say(ce.text,t.speaker,t.rate,ae).then(Le=>hu(Le,ce.rest/Math.sqrt(t.rate)));return he.then(()=>{he.done=!0},()=>{v.get(xe)===he&&v.delete(xe)}),v.set(xe,he),he}function U(ee){bt.forget();for(let[ae,xe]of v)(ee||!xe.done)&&(xe.then(ce=>URL.revokeObjectURL(ce.url)).catch(()=>{}),v.delete(ae))}function I(){r.dataset.open||(A||=hu(new Float32Array(400),.05).url,r.src=A,r.play().then(()=>{r.dataset.open="1"}).catch(()=>{}))}async function z(ee){let ae=l,xe,ce=setTimeout(()=>{ee===c&&e.classList.add("is-making")},250);try{xe=await _(ae,!0)}catch(he){return clearTimeout(ce),ee!==c?void 0:(he.message==="dropped"||(bt.sleep(),u="browser",St("The natural voice stopped. Going on with this browser\u2019s voice."),be()),Y())}if(clearTimeout(ce),ee===c){e.classList.remove("is-making");for(let he=1;he<=ng;he++)_(ae+he);for(let[he,Le]of v)Number(he.split("|")[0])<ae-2&&(Le.then(Ee=>URL.revokeObjectURL(Ee.url)).catch(()=>{}),v.delete(he));r.onended=()=>{ee===c&&j()},r.ontimeupdate=()=>{ee===c&&xe.said&&n.passing(Math.min(1,r.currentTime/xe.said))},r.src=xe.url,s||r.play().catch(()=>{ee===c&&(s=!0,be())})}}function X(ee){if(!On){$(),St("This browser has no voice to read with.");return}let ae=new SpeechSynthesisUtterance(o[l].text),xe=S(),ce=o[l].text.length,he=performance.now();xe&&(ae.voice=xe),ae.lang=xe?.lang||"en",ae.rate=t.rate,ae.onboundary=Le=>{ee===c&&n.passing(Le.charIndex/Math.max(1,ce))},ae.onerror=Le=>{if(ee===c&&a&&!["interrupted","canceled"].includes(Le.error)){$();let Ee=or()&&!m;St(m?"The natural voice could not be fetched, and this browser has no voice of its own. Try again in a moment.":Ee?"This browser\u2019s voice did not answer. Try a natural voice.":"This browser could not read aloud just now."),Ee&&n.panel(!0)}},ae.onend=()=>{if(!(ee!==c||!a||s)){if(d=performance.now()-he<60?d+1:0,d>=4){$(),St("This browser has no voice to read with.");return}p=setTimeout(()=>{ee===c&&j()},o[l].rest*700/t.rate)}},On.speak(ae)}function F(){c++,clearTimeout(p),On?.cancel(),r.onended=r.ontimeupdate=null,r.pause(),e.classList.remove("is-making")}function j(){if(y&&Date.now()>=y){y=0,O(),St("Paused: the time you set is up."),l++,be();return}l++,Y()}function Y(){if(!a)return;if(l>=o.length){if(f){f=!1,$(),St("The end of the chapter. Good night.");return}F();let ae=c;U(!0),n.nextChapter()?ae===c&&H(0,!0):$();return}h&&bt.state==="ready"&&o[l].fresh&&(h=!1,u="natural",be()),n.show(o[l].parts);let ee=++c;u==="natural"?z(ee):X(ee)}function H(ee,ae,xe){let ce=n.blocks(ee),he=cc(ce),Le=ce[0]?.[0];o=ce[0]?.[2]?he:[...cc(ce.slice(0,1),120),...he.filter(Te=>Te.parts[0]?.[0]!==Le)];let Ee=null;for(let Te of o)Te.fresh=Te.parts[0]?.[0]!==Ee,Ee=Te.parts.at(-1)?.[0];ae&&o.unshift({parts:[],text:Ms(n.title()).replace(/[.\s]*$/,"."),rest:.9}),l=xe?Math.max(0,o.findIndex(Te=>Te.parts.some(([ue,V,fe])=>ue===xe[0]&&xe[1]>=V&&xe[1]<fe))):0,d=0,F(),U(!0),Y(),Q(),be()}function D(ee=null,ae=null){if(or()&&!t.voice&&!ig()){Ie(()=>Z(ee,ae));return}Z(ee,ae)}async function Z(ee,ae){a=!0,s=!1,h=!1;let xe=ee??n.top();if(T("browser"),m=!1,M()&&(I(),u="natural",bt.state!=="ready")){F();let ce=c;be();try{await bt.load()}catch{if(!a)return;if(u="browser",m=!0,ce!==c){h=!1,be();return}St("The natural voice could not start here. Reading with this browser\u2019s voice.")}if(!a||ce!==c){be();return}}be(),H(xe,ae?!1:n.isTop(xe),ae)}function O(){a&&(s=!s,u==="natural"?s?r.pause():r.src&&r.src!==A&&!r.ended&&o.length?r.play().catch(()=>{}):Y():s?F():Y(),be())}function $(){!a&&!e.classList.contains("is-ask")||(F(),U(!0),a=s=h=!1,y=0,f=!1,o=[],n.clear(),be(),"mediaSession"in navigator&&(navigator.mediaSession.playbackState="none"))}function pe(ee){o.length&&(F(),l=ee<0&&u==="natural"&&r.currentTime>2.5?l:Math.max(0,Math.min(o.length-1,l+ee)),s=!1,u==="natural"&&!v.get(g(l))?.done&&U(!1),be(),Y())}function _e(){!a||!o.length||(F(),U(!0),be(),s||Y())}function Ie(ee){e.hidden=!1,e.className="rdr-player is-ask";let ae=xe=>()=>{t.voice=xe,i(),e.classList.remove("is-ask"),ee()};e.replaceChildren(L("div",{className:"rdr-ask"},L("strong",{textContent:"How should it sound?"}),L("p",{textContent:`The natural voice is a computer voice that reads much like a person. It is made on your own device: ${ks}, fetched once, then kept.`}),L("div",{className:"rdr-ask-row"},Je("Natural voice",{icon:"voice",className:"rdr-cta",onclick:ae("natural")}),On&&Je("This browser\u2019s voice",{className:"rdr-ghost",onclick:ae("browser")}),we(t.speaker,"Hear it first"))),Je("Not now",{icon:"close",className:"rdr-player-btn",hideLabel:!0,onclick:()=>{F(),e.classList.remove("is-ask"),be()}})),e.querySelector(".rdr-cta").focus({preventScroll:!0})}let K=new Audio;function we(ee,ae){return Je(ae,{icon:"play",className:"rdr-ghost rdr-hear",title:"Hear "+(cr.find(ce=>ce[0]===ee)?.[1]||"this voice"),onclick:()=>{let ce=K.dataset.id===String(ee)&&!K.paused;K.pause(),!ce&&(a&&!s&&O(),K.dataset.id=ee,K.src=`/site/voice/samples/${ee}.mp3`,K.play().catch(()=>St("The sample could not be played.")))}})}function be(){if(n.changed(a),e.classList.contains("is-ask")&&!a||(e.className="rdr-player"+(s?" is-paused":""),e.hidden=!a,!a))return;let ee=u==="natural"&&bt.state!=="ready",ae=n.about();if(ee){let ce=Math.round(bt.got*100),he=bt.state==="waking";e.replaceChildren(L("span",{className:"rdr-player-what"},L("strong",{textContent:he||ce>=100?"Waking the voice\u2026":"Fetching the natural voice"}),L("i",{className:"rdr-fetch",role:"progressbar",ariaLabel:"Fetching the voice",ariaValuenow:String(ce),ariaValuemin:"0",ariaValuemax:"100"},L("b",{style:`width:${he?100:ce}%`})),L("span",{textContent:he?"A few seconds":`${ce}% of ${ks.replace("about ","")}, only this once`})),On&&!he&&Je("Start now",{className:"rdr-player-rate",title:"Read with this browser\u2019s voice until the natural one is here",onclick:()=>{c++,h=!0,u="browser",be(),H(n.top(),n.isTop(n.top()))}}),Je("Stop",{icon:"close",className:"rdr-player-btn",hideLabel:!0,onclick:$}));return}let xe=u==="natural"?cr.find(ce=>ce[0]===t.speaker)?.[1]:h?`Natural voice ${Math.round(bt.got*100)}%`:"Browser voice";e.replaceChildren(Je(s?"Go on":"Pause",{icon:s?"play":"pause",className:"rdr-player-btn rdr-player-main",hideLabel:!0,title:s?"Go on (P)":"Pause (P)",onclick:O}),L("button",{type:"button",className:"rdr-player-what",title:"Go to the sentence being read",onclick:()=>n.back()},L("strong",{textContent:n.away()?"Go to voice":s?"Paused":ae.chapter}),L("span",{textContent:[xe,f?"to the chapter\u2019s end":y?`${Math.max(1,Math.ceil((y-Date.now())/6e4))} min left`:""].filter(Boolean).join(" \xB7 ")})),Je("Back a sentence",{icon:"back",className:"rdr-player-btn",hideLabel:!0,onclick:()=>pe(-1)}),Je("On a sentence",{icon:"next",className:"rdr-player-btn",hideLabel:!0,onclick:()=>pe(1)}),L("button",{type:"button",className:"rdr-player-rate",title:"Reading speed",ariaLabel:`Reading speed ${t.rate} times`,onclick:()=>{t.rate=lr[(lr.indexOf(t.rate)+1)%lr.length],i(),_e(),be()}},t.rate+"\xD7"),Je("Voice",{icon:"voice",className:"rdr-player-btn",hideLabel:!0,title:"Choose the voice",onclick:()=>n.panel()}),Je("Stop",{icon:"close",className:"rdr-player-btn",hideLabel:!0,onclick:$})),"mediaSession"in navigator&&(navigator.mediaSession.playbackState=s?"paused":"playing")}bt.watch(()=>{if(a&&(u==="natural"&&bt.state!=="ready"||h)){let ee=e.querySelector(".rdr-fetch b"),ae=e.querySelector(".rdr-player-what>span");if(ee&&bt.state==="fetching"&&bt.got<1){let xe=Math.round(bt.got*100);ee.style.width=xe+"%",ee.parentElement.setAttribute("aria-valuenow",xe),ae.textContent=`${xe}% of ${ks.replace("about ","")}, only this once`}else h&&ae?ae.textContent=bt.state==="fetching"?`Natural voice ${Math.round(bt.got*100)}%`:"Natural voice waking":be()}ne&&bt.state!=="fetching"&&ne()});function Q(){if(!("mediaSession"in navigator))return;let ee=n.about(),ae=navigator.mediaSession;try{ae.metadata=new MediaMetadata({title:ee.chapter,artist:ee.author,album:ee.book,artwork:ee.cover?[{src:new URL(ee.cover,location.href).href}]:[]})}catch{}for(let[xe,ce]of[["play",()=>s&&O()],["pause",()=>!s&&O()],["previoustrack",()=>pe(-1)],["nexttrack",()=>pe(1)],["stop",$]])try{ae.setActionHandler(xe,ce)}catch{}}let ne=null;function Me(ee){let ae=dc(On?.getVoices()||[]).slice(0,14),xe=S();ne=()=>{ee.isConnected&&ee.querySelector(".rdr-voices")&&Me(ee)};let ce=(ue,V={})=>()=>{let fe=t.voice;if(Object.assign(t,{voice:ue},V),i(),Me(ee),a)if(ue==="natural"&&bt.state!=="ready"){let W=o[l]?.parts[0];F(),Z(W?.[0],W&&[W[0],W[1]])}else h=!1,u=ue==="natural"?"natural":"browser",ue==="natural"&&I(),_e();else fe!==ue&&ue==="natural"&&bt.kept().then(W=>{W||St("Chosen. It is fetched the first time you press Listen.")})},he=cr.map(([ue,V,fe])=>{let W=t.voice==="natural"&&t.speaker===ue;return L("div",{className:"rdr-voice"+(W?" is-on":"")},L("button",{type:"button",role:"radio",ariaChecked:String(W),className:"rdr-voice-pick",onclick:ce("natural",{speaker:ue})},L("strong",{textContent:V}),L("span",{textContent:fe})),we(ue,"Hear"))}),Le=L("div",{className:"rdr-rates",role:"radiogroup",ariaLabel:"Speed"},...lr.map(ue=>L("button",{type:"button",role:"radio",ariaChecked:String(t.rate===ue),textContent:ue+"\xD7",onclick:()=>{t.rate=ue,i(),a&&_e(),Me(ee)}}))),Ee=[["Off",0],["15 min",15],["30 min",30],["45 min",45],["Chapter\u2019s end",-1]],Te=f?-1:y?x:0;ee.replaceChildren(...or()?[L("h3",{textContent:"Natural voices"}),L("div",{className:"rdr-voices",role:"radiogroup",ariaLabel:"Natural voices"},...he),L("p",{className:"rdr-fine rdr-voice-note",textContent:bt.state==="ready"?bt.info?.slow?"This device makes the voice slowly, so there may be pauses between sentences.":"Ready, and kept on this device.":bt.state==="off"?`Computer voices, made on your own device: ${ks}, fetched once.`:"On its way\u2026"})]:[L("p",{className:"rdr-fine rdr-voices",textContent:"The natural voices need a newer browser or a device with more memory."})],...ae.length?[L("h3",{textContent:"This browser\u2019s voices"}),L("label",{className:"rdr-voice-list"},L("span",{className:"rr-sr",textContent:"Browser voice"}),Object.assign(L("select",{onchange:ue=>ce("browser",{browserVoice:ue.target.value})()},...t.voice==="browser"?[]:[L("option",{value:"",textContent:"Use one of these instead\u2026"})],...ae.map((ue,V)=>L("option",{value:ue.voiceURI,textContent:ue.name.replace(/^(?:Microsoft|Google)\s/,fe=>fe)+(V?"":" (best here)")}))),{value:t.voice==="browser"&&xe?.voiceURI||""}))]:[],L("h3",{textContent:"Speed"}),Le,L("h3",{textContent:"Stop by itself"}),L("div",{className:"rdr-rates",role:"radiogroup",ariaLabel:"Stop by itself"},...Ee.map(([ue,V])=>L("button",{type:"button",role:"radio",disabled:!a,ariaChecked:String(Te===V),textContent:ue,onclick:()=>{f=V<0,x=V,y=V>0?Date.now()+V*6e4:0,be(),Me(ee)}}))),...a?[]:[L("p",{className:"rdr-fine",textContent:"Set this once it is reading."})],L("p",{className:"rdr-fine",textContent:"While it reads, press any sentence to hear it from there."}),L("p",{className:"rdr-fine"},"Voices by ",L("a",{href:"/site/voice/README.txt",target:"_blank",rel:"noopener",textContent:"Supertonic 3"}),", a free open model.")),or()&&bt.kept().then(ue=>{let V=ee.querySelector(".rdr-voice-note");ue&&V?.isConnected&&!V.querySelector("button")&&(bt.state==="off"&&(V.textContent="Kept on this device."),V.append(" ",L("button",{type:"button",className:"rdr-link",textContent:"Remove it",onclick:async()=>{a&&u==="natural"&&$(),await bt.remove(),t.voice==="natural"&&(t.voice="",i()),Me(ee),St("Removed from this device.")}})))})}return On?.addEventListener?.("voiceschanged",()=>ne?.()),addEventListener("pagehide",()=>{On?.cancel()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&a&&be()}),{toggle(){e.classList.contains("is-ask")?(e.classList.remove("is-ask"),be()):a?$():D()},start:D,stop:$,pause:O,skip:pe,panel:Me,draw:be,from(ee,ae){if(!a){D(ee,[ee,ae]);return}s=!1,F(),H(ee,!1,[ee,ae])},warm(){M()&&bt.state==="off"&&bt.kept().then(ee=>{ee&&bt.load().catch(()=>{})})},rest(){a||bt.sleep()},get on(){return a},state:()=>({on:a,paused:s,index:l,queued:o.length,how:u,natural:bt.state,got:bt.got,info:bt.info,can:!!On||or(),line:o[l]?.text,playing:!r.paused,ready:v.size})}}var ug=/https:\/\/breakthyrule\.com\/archive#read\/([a-z0-9-]+)\/(\d+)\/b(\d+)/;var hr=null,vu=0,na=null,uc=null,pg=(n,e,t)=>`https://breakthyrule.com/archive#read/${n}/${e+1}/b${t}`;function _u(n){let e=ug.exec(n?.body||"");if(!e)return null;let[t,i=""]=n.body.split(e[0]),r=/[“"]([^”"]{3,})[”"]/.exec(t)?.[1]||"";return{slug:e[1],c:Number(e[2])-1,b:Number(e[3]),quote:r,text:i.trim(),name:n.name||"A reader",at:Date.parse(n.createdAt)||0,id:n.id,replies:n.comments||0}}function fg({slug:n,c:e,b:t,quote:i,note:r,title:a,chapter:s,page:o}){return`\u201C${(i.length>280?i.slice(0,277).replace(/\s+\S*$/,"")+"\u2026":i).replace(/[“”"]/g,"\u2019")}\u201D
${a}, ${s}${o?", p. "+o:""}
${pg(n,e,t)}

${r}`.trim()}function mg(n=!1){return hr&&!n&&Date.now()-vu<18e4?Promise.resolve(hr):na||(na=(async()=>{let e=[],t="";for(let i=0;i<3;i++){let r=await fetch("/api/community/feed"+(t?"?cursor="+encodeURIComponent(t):""),{cache:"no-store",credentials:"omit",headers:{Accept:"application/json"}});if(!r.ok)throw new Error("unavailable");let a=await r.json();for(let s of a.posts||[]){let o=_u(s);o&&e.push(o)}if(!a.hasMore||!a.nextCursor)break;t=a.nextCursor}return hr=e,vu=Date.now(),e})().catch(()=>hr||[]).finally(()=>{na=null}),na)}async function wu(n,e){return(await mg()).filter(t=>t.slug===n&&(e==null||t.c===e))}async function gg(){return uc||(uc=(await Promise.resolve().then(()=>(yu(),bu))).createCommunityClient()),uc}async function Su(n,e){let t=await gg(),i=await t.ensureSession(),r=fg(n);if(r.length+(e?e.length+3:0)>2e3)throw new Error("That note is too long to share. Shorten it a little.");let a=await t.request("/posts",{method:"POST",csrfToken:i.csrfToken,body:{body:r,category:"reading",requestId:crypto.randomUUID(),...e?{name:e}:{}}}),s=_u(a.post)||{...n,text:n.note,name:e||i.guest.name,at:Date.now(),id:a.post?.id,replies:0};return hr&&hr.unshift(s),s}var Gi=[],ur=null,ku="btr-reader-prefs",Tu=[["paper","Paper"],["night","Night"],["typewriter","Typewriter"],["bitmap","Bitmap"]],ia=[15,17,19,21,24,27],Mu={typewriter:"https://fonts.googleapis.com/css2?family=Special+Elite&display=swap",bitmap:"https://fonts.googleapis.com/css2?family=VT323&display=swap"},yc=typeof CSS<"u"&&"highlights"in CSS&&typeof Highlight=="function";function xg(){let n={};try{n=JSON.parse(localStorage.getItem(ku)||"{}")||{}}catch{}return{pages:n.pages==="scroll"?"scroll":"book",look:Tu.some(e=>e[0]===n.look)?n.look:"",size:Number.isInteger(n.size)&&ia[n.size]?n.size:2,rate:lr.includes(n.rate)?n.rate:1,voice:["natural","browser"].includes(n.voice)?n.voice:"",speaker:cr.some(e=>e[0]===n.speaker)?n.speaker:cr[0][0],browserVoice:typeof n.browserVoice=="string"?n.browserVoice:""}}var Vt=xg(),As=()=>{try{localStorage.setItem(ku,JSON.stringify(Vt))}catch{}},aa=()=>Vt.look||(document.documentElement.dataset.archiveTheme==="night"?"night":"paper");var pt=null,B={},G=null,yi=!1,fc=null;var Wi=n=>n.w??(n.w=n.b.reduce((e,t)=>e+(t[0]==="p"?t[1].split(/\s+/).length:0),0));var _i=(n,e)=>{let t=n.chapters[e].t;return t.length>46?t.slice(0,44).replace(/\s+\S*$/,"")+"\u2026":t};function bg(){B.title=L("strong",{className:"rdr-title"}),B.chapter=L("button",{type:"button",className:"rdr-chapter",title:"Contents (T)",onclick:()=>Nt("contents")},L("span"),mn("down",14)),B.listen=Je("Listen",{icon:"play",className:"rdr-tool",title:"Read aloud from here (L)",onclick:()=>It.toggle()}),B.mark=Je("Bookmark",{icon:"mark",className:"rdr-tool",title:"Bookmark this place (B)",pressed:!1,hideLabel:!0,onclick:Nu}),B.progress=L("i"),B.bar=L("header",{className:"rdr-bar"},Je("Back",{icon:"back",className:"rdr-tool rdr-back",title:"Return to previous source or close (Esc)",onclick:Hu}),L("div",{className:"rdr-where"},B.title,B.chapter),L("div",{className:"rdr-tools",role:"toolbar",ariaLabel:"Reading tools"},Je("Search",{icon:"search",className:"rdr-tool",title:"Search this book (/)",hideLabel:!0,onclick:()=>Nt("search")}),B.listen,B.mark,Je("Sources",{icon:"book",className:"rdr-tool rdr-links",title:"Related sources",onclick:()=>Nt("sources")}),Je("Notes",{icon:"note",className:"rdr-tool",title:"Your bookmarks, highlights and notes (N)",hideLabel:!0,onclick:()=>Nt("notes")}),Je("Text",{icon:"type",className:"rdr-tool",title:"Look and text size",hideLabel:!0,onclick:()=>Nt("type")})),L("div",{className:"rdr-progress",role:"progressbar",ariaLabel:"Place in the book",ariaValuemin:"0",ariaValuemax:"100"},B.progress)),B.page=L("article",{className:"rdr-page",tabIndex:-1}),B.scroll=L("div",{className:"rdr-scroll"}),B.book=Nh(B.page,B.scroll,{label:Mg,part:Sg,moved:Cu,cloned:Fu,can:r=>G?r>0?G.c<G.data.chapters.length-1:G.c>=0:!1,over:r=>r>0?Tn(G.c+1):Tn(G.c-1,"end")}),B.scroll.append(B.book.el),B.slip=L("div",{className:"rdr-pop bk-slip",hidden:!0,role:"dialog",ariaLabel:"Notes on this passage"}),B.drawerBody=L("div",{className:"rdr-drawer-body"}),B.drawerTitle=L("h2"),B.drawer=L("aside",{className:"rdr-drawer",hidden:!0,ariaLabel:"Book panel"},L("header",{},B.drawerTitle,Je("Close panel",{icon:"close",className:"rr-icon-btn",hideLabel:!0,onclick:()=>Nt(null)})),B.drawerBody),B.sel=L("div",{className:"rdr-sel",hidden:!0,role:"toolbar",ariaLabel:"Passage tools"}),B.pop=L("div",{className:"rdr-pop",hidden:!0,role:"dialog",ariaLabel:"Note"}),B.player=L("div",{className:"rdr-player",hidden:!0,role:"group",ariaLabel:"Read aloud"}),pt=L("div",{id:"btr-reader",className:"rdr",role:"dialog",ariaModal:"true",hidden:!0},B.bar,B.scroll,B.drawer,B.sel,B.slip,B.pop,B.player),document.body.append(pt),Ug();let n=0,e="";new ResizeObserver(([r])=>{let{width:a,height:s}=r.contentRect,o=Math.round(a)+"x"+Math.round(s);if(o===e||!a)return;let l=e;e=o,!(!l&&B.book.fits())&&(clearTimeout(n),n=setTimeout(()=>{G&&!pt.hidden&&vi()},70))}).observe(B.scroll),document.fonts?.addEventListener?.("loadingdone",()=>{G&&!pt.hidden&&B.book.on&&vi()}),B.page.addEventListener("btr:figure-size",()=>{G&&B.book.on&&vi()}),B.page.addEventListener("toggle",()=>{G&&B.book.on&&vi()},!0);let t=!1;B.scroll.addEventListener("scroll",()=>{Si(),t||(t=!0,requestAnimationFrame(()=>{t=!1,_c()}))},{passive:!0}),document.addEventListener("keydown",r=>{!pt.hidden&&!document.querySelector("dialog[open]")&&yg(r)}),B.page.addEventListener("pointerup",r=>setTimeout(()=>pc(r),0));let i=0;document.addEventListener("selectionchange",()=>{clearTimeout(i),!pt.hidden&&G?.c>=0&&matchMedia("(hover:none)").matches&&(i=setTimeout(()=>{B.pop.hidden&&pc({target:B.page})},450))}),B.page.addEventListener("keyup",r=>{(r.shiftKey||r.key==="Shift")&&pc(r)}),B.page.addEventListener("click",Pg),document.addEventListener("pointerdown",r=>{pt.hidden||(!B.sel.hidden&&!B.sel.contains(r.target)&&Si(),!B.slip.hidden&&!B.slip.contains(r.target)&&!r.target.closest?.(".bk-tag")&&Bn(),!B.drawer.hidden&&!B.drawer.contains(r.target)&&!B.bar.contains(r.target)&&matchMedia("(max-width:900px)").matches&&Nt(null))}),document.addEventListener("btr:reading-change",()=>{G&&!pt.hidden&&(Is(),la())})}function Es(){let n=aa();pt.dataset.look=n,pt.dataset.want=Vt.pages,pt.style.setProperty("--rdr-size",ia[Vt.size]+"px"),Mu[n]&&!document.querySelector(`link[data-rdr-font="${n}"]`)&&document.head.append(L("link",{rel:"stylesheet",href:Mu[n],data:{rdrFont:n}}))}function yg(n){if(n.key==="Escape"){if(n.preventDefault(),!B.pop.hidden){B.pop.hidden=!0;return}if(!B.slip.hidden){Bn(!0);return}if(!B.sel.hidden){Si(),getSelection().removeAllRanges();return}if(!B.drawer.hidden){Nt(null);return}wi();return}if(n.target.closest("input,textarea,select")||n.metaKey||n.ctrlKey||n.altKey)return;let e=n.key.toLowerCase();if(B.book.on&&G&&!n.target.closest(".rdr-drawer,.rdr-pop")){let t=n.key===" "&&n.target.closest("button,a,summary"),i=["ArrowRight","PageDown"].includes(n.key)||n.key===" "&&!n.shiftKey?1:["ArrowLeft","PageUp"].includes(n.key)||n.key===" "?-1:0;if(i&&!t&&(!n.shiftKey||n.key===" ")){n.preventDefault(),B.book.turn(i);return}if(n.key==="Home"||n.key==="End"){n.preventDefault(),B.book.goTo(n.key==="Home"?0:B.book.count-1);return}}e==="/"?(n.preventDefault(),Nt("search")):e==="t"?Nt("contents"):e==="n"?Nt("notes"):e==="b"?Nu():e==="r"?Du():e==="l"?It.toggle():e==="p"&&It.on&&It.pause()}async function Rs(n,e=null,t=0,{find:i="",fromPage:r=!1,resumePage:a=!1}={}){pt||bg();let s=pt.hidden;if(ur=i?t:null,pt.hidden){fc=document.activeElement,yi=r,pt.hidden=!1,document.documentElement.classList.add("rdr-open");for(let p of document.body.children)p!==pt&&!p.matches("dialog,#rr-toast,script,style,link")&&(p.dataset.rdrInert=p.inert?"was":"set",p.inert=!0)}Es(),It.stop(),Bn(),B.book.stop(),B.book.off(),pt.dataset.pages="scroll",pt.classList.add("is-blank"),G=null;let o={};try{o=JSON.parse(sessionStorage.getItem("btr-book-"+n)||"{}")}catch{}let l=setTimeout(()=>B.page.replaceChildren($h({title:o.title||"",author:o.author},"Fetching the book\u2026")),o.title?0:160),c,d;try{[c,d]=await Promise.all([gn(n),Un()]),clearTimeout(l)}catch{clearTimeout(l),B.title.textContent="Book unavailable";let p=/^ia-/.test(n);B.page.replaceChildren(L("div",{className:"rdr-empty"},L("h1",{textContent:p?"The text of this scan is not open.":"This book could not be opened."}),L("p",{textContent:p?"Some scans are lending copies with no open text. Its scanned pages still open here.":"Check your connection and try again, or pick another book from the shelves."}),p&&L("p",{},Je("See the scanned pages",{icon:"book",className:"rdr-cta",onclick:()=>{let x="This book";try{x=JSON.parse(sessionStorage.getItem("btr-book-"+n)||"{}").title||x}catch{}wi(),window.btrBooks?.open({title:x,url:"https://archive.org/details/"+n.slice(3)})}})),L("p",{},Je("Try again",{className:"rdr-cta",onclick:()=>Rs(n,e,t)}),Je("Back to the shelves",{className:"rdr-ghost",onclick:wi}))));return}let u=d.find(p=>p.slug===n)||{slug:n,title:c.title,author:c.author,hue:c.hue,chapters:c.chapters.map(p=>p.t)},h=vn(n);if(e===null&&(e=-1),e=Math.max(-1,Math.min(c.chapters.length-1,e)),G={slug:n,data:c,entry:u,list:d,c:e,find:i,public:[],total:c.chapters.reduce((p,x)=>p+Wi(x),0),saved:h},pt.setAttribute("aria-label","Reading "+c.title),B.title.textContent=c.title,Bh(),pt.classList.remove("is-blank"),sa(t),a&&Lu(t),i&&B.book.on){let p=G;p.landing=performance.now()+600,requestAnimationFrame(()=>{G===p&&B.book.on&&!B.book.turning&&fr(t,!0,!0)})}B.book.el.style.setProperty("--cloth",u.cloth||`hsl(${u.hue??30} 30% 20%)`),setTimeout(()=>{G&&!pt.hidden&&It.warm()},2500),c.outside&&!c.pics&&_g(c),(s||Gi.length)&&B.book.openUp(on(u,"bk-lid-cover"),u.cloth||`hsl(${u.hue??30} 30% 20%)`)}function wi(){if(!(!pt||pt.hidden)){oa(),Gi.length=0,It.stop(),Nt(null),Si(),Bn(),B.book.stop(),B.pop.hidden=!0,pt.hidden=!0,document.documentElement.classList.remove("rdr-open");for(let n of document.body.children)n.dataset.rdrInert&&(n.dataset.rdrInert==="set"&&(n.inert=!1),delete n.dataset.rdrInert);G=null,setTimeout(()=>{G||It.rest()},6e4),location.hash.startsWith("#read/")&&(yi&&history.length>1?history.back():history.replaceState(null,"",new URL("#read",location.href).href)),document.dispatchEvent(new CustomEvent("btr:reader-closed")),(fc?.isConnected?fc:document.getElementById("tab-read"))?.focus({preventScroll:!0})}}function vg(n=null){let e="#read/"+G.slug+(G.c>=0?"/"+(G.c+1)+(n?"/b"+n:""):"");location.hash!==e&&history.replaceState(null,"",new URL(e,location.href).href)}function Ps(){let n=/^#read\/([a-z0-9-]+|ia-[A-Za-z0-9][A-Za-z0-9._-]{0,99})(?:\/(\d+))?(?:\/b(\d+))?$/.exec(location.hash);if(!n){if(pt&&!pt.hidden){let i=yi;yi=!1,wi(),yi=i}return!1}let e=n[2]?Number(n[2])-1:null,t=n[3]?Number(n[3]):0;return G&&!pt.hidden&&G.slug===n[1]&&G.c===(e??-1)?(t&&fr(t,!0),!0):(Rs(n[1],e,t,{fromPage:yi}),!0)}function nn(n,e=null,t=0,i={}){let r="#read/"+n+(e!==null&&e>=0?"/"+(e+1)+(t?"/b"+t:""):"");return pt&&!pt.hidden?(location.hash!==r&&history.replaceState(null,"",new URL(r,location.href).href),Rs(n,e,t,{...i,fromPage:yi})):(yi=!0,location.hash!==r&&history.pushState(null,"",new URL(r,location.href).href),Rs(n,e,t,{...i,fromPage:!0}))}function sa(n=0){let{data:e,c:t}=G;Si(),Bn(),B.pop.hidden=!0,B.chapter.firstChild.textContent=t<0?"Cover & contents":_i(e,t),B.page.replaceChildren(...(t<0?Tg():Rg()).filter(Boolean),L("i",{className:"bk-last"})),B.page.dataset.kind=t<0?"cover":"chapter",G.figures=null,t>=0&&Au(),vg(Number(n)||null),document.title=(t<0?e.title:_i(e,t)+" \xB7 "+e.title)+" \u2014 Break Thy Rule",B.scroll.scrollTop=0,Eu(),B.book.on&&B.book.show(n==="end"?B.book.count-1:0,!0),n==="end"?(t>=0&&(Is(),xc()),n=0):t>=0&&(Is(),xc(),n||G.find?fr(n,!!location.hash.includes("/b")||!!G.find,!0):Zl(G.slug,t,0,e.chapters.length)),la(),B.book.on?Cu():_c(),B.page.focus({preventScroll:!0}),!B.drawer.hidden&&B.drawer.dataset.mode==="contents"&&Nt("contents",!0)}async function _g(n){let e=await ou(n);if(!e?.length)return;for(;G?.data===n&&B.book.turning;)await new Promise(r=>setTimeout(r,200));if(G?.data!==n||pt.hidden)return;if(G.c<0){let r=B.page.querySelector(".rdr-facts");r&&!r.querySelector(".rdr-pics-n")&&r.append(L("span",{className:"rdr-pics-n",textContent:` \xB7 ${jr(e.length,"picture")}`}));return}if(!e.some(r=>r.c===G.c))return;let t=_n(),i=B.book.on?B.book.k===0:B.scroll.scrollTop<40;Au(),(B.book.on||!i)&&vi(i?0:t),i&&B.book.on&&B.book.show(0)}function Au(){let{data:n,c:e,blocks:t}=G,i=(n.pics||[]).filter(s=>s.c===e);if(!i.length)return;for(let s of n.picsHide||[]){let[o,l]=s.split(":").map(Number);if(o!==e)continue;let c=t.get(l)?.row||G.captions.get(l);c&&!c.querySelector(".rdr-note")&&(c.remove(),t.delete(l))}let r=new Map,a=[...B.page.querySelectorAll("[data-b]")].map(s=>[Number(s.dataset.b),s]);for(let s of i){let o=r.get(s.b)||a.findLast(([c])=>c<=s.b)?.[1]||B.page.querySelector(".rdr-chapter-head"),l=lu(s,n);o&&(o.after(l),r.set(s.b,l))}G.figures=[...B.page.querySelectorAll(".rdr-fig")]}function wg(){if(G?.figures&&B.book.on)for(let n of G.figures){let e=n.querySelector("img");if(e?.loading!=="lazy")continue;let[t]=B.book.pagesOf(n);t>=B.book.k-2&&t<B.book.k+B.book.n+4&&(e.loading="eager")}}function Tn(n,e=0,t=!1){let i=It.on&&n>=0&&e!=="end";It.stop();let r=()=>{G.c=n,G.find="",sa(e),t&&Lu(e),i&&It.start(Number(e)||0)};B.book.on?B.book.animate(n<G.c?-1:1,r):r()}function Eu(){if(pt.dataset.pages=Vt.pages,Vt.pages!=="book"||!B.book.layout()){pt.dataset.pages="scroll",B.book.off();return}G.c>=0&&G.blocks&&(G.prints=[...G.blocks.values()].filter(n=>n.page).map(n=>[n.page,{k:B.book.pagesOf(n.row)[0]}]))}function vi(n=_n()){G.find&&ur!==null&&performance.now()<G.landing&&(n=ur);let e=B.book.k,t=B.book.on;B.book.stop(B.book.fits()),Eu(),G.c>=0&&n?fr(n,!1,!0):B.book.on&&B.book.show(t?e:0)}function Sg(n,e){let{data:t,c:i,total:r}=G;return i<0?0:(t.chapters.slice(0,i).reduce((a,s)=>a+Wi(s),0)+Math.min(1,n/Math.max(1,e))*Wi(t.chapters[i]))/Math.max(1,r)}function Mg(n,e){let{data:t,c:i}=G;if(i<0)return{end:B.book.n===2&&n===0};let r="";if(G.prints)for(let[a,s]of G.prints)if(s.k<=n)r=a;else break;return{head:n%2||B.book.n===1?_i(t,i):t.title,foot:`${n+1} of ${e}${r?" \xB7 p. "+r+(B.book.n===1?"":" in print"):""}${(n%2||B.book.n===1)&&n<e-2?" \xB7 "+ps(Wi(t.chapters[i])*(1-n/e))+" left":""}`}}function Cu(){if(!G)return;Si(),Bn(),_c(),la(),Fg(),wg();let{book:n}=B;G.c>=0&&G.end&&n.pagesOf(G.end)[0]<n.k+n.n&&vc()}function vc(){let{slug:n,c:e,data:t}=G;Hh(n,e,t.chapters.length)}var ra=null;function kg(n,e){if(ra?.block===n){Bn(!0);return}Bn(),ra={block:n,mark:e};for(let t of n.notes.children)t.open=!0;B.slip.replaceChildren(n.notes,Je("Put it back",{className:"rdr-ghost",onclick:()=>Bn(!0)})),B.slip.hidden=!1,e.setAttribute("aria-expanded","true"),Sc(B.slip,e.getBoundingClientRect()),B.slip.querySelector("button:last-child").focus({preventScroll:!0})}function Bn(n=!1){if(!ra)return;let{block:e,mark:t}=ra;ra=null,B.slip.hidden=!0,e.row.insertBefore(e.notes,e.text),t.setAttribute("aria-expanded","false"),n&&t.focus({preventScroll:!0})}function Tg(){let{data:n,entry:e,saved:t,total:i}=G,r=t&&t.c>=0&&t.c<n.chapters.length,a=new Set(t?.done||[]);return[L("div",{className:"bk-plate"},L("div",{className:"bk-exlibris"},L("small",{textContent:"Ex libris"}),L("strong",{textContent:"Break Thy Rule"}),on(e,"rr-cover-s"),L("span",{textContent:[n.author,n.year].filter(Boolean).join(", ")}))),L("header",{className:"rdr-cover-head"},on(e,"rr-cover-xl"),L("div",{className:"rdr-cover-copy"},L("p",{className:"rdr-eyebrow",textContent:[n.area,n.kind].filter(Boolean).join(" \xB7 ")}),L("h1",{textContent:n.title}),L("p",{className:"rdr-byline",textContent:[n.author,n.year,n.credit].filter(Boolean).join(" \xB7 ")}),L("p",{className:"rdr-facts",textContent:`${jr(n.chapters.length,n.outside?"part":"chapter")} \xB7 about ${ps(i)} of reading \xB7 ${n.outside?"the whole text, from "+n.credit:"public domain, the whole text"}${n.pics?.length?" \xB7 "+jr(n.pics.length,"picture"):""}`}),L("p",{className:"rdr-actions"},Je(r?`Continue: ${_i(n,t.c)}`:"Start reading",{icon:"book",className:"rdr-cta",onclick:()=>r?Tn(t.c,t.b,!0):Tn(0)}),r&&Je("Start over",{className:"rdr-ghost",onclick:()=>Tn(0)}),Ag(n)))),L("nav",{className:"rdr-contents",ariaLabel:"Contents"},L("h2",{textContent:"Contents"}),Ru(a)),L("p",{className:"rdr-source"},n.scan&&L("a",{href:"https://archive.org/details/"+n.scan,target:"_blank",rel:"noopener",textContent:"See the original scan \u2197"}),n.outside?!n.scan&&n.source&&L("a",{href:n.source,target:"_blank",rel:"noopener",textContent:"Its page at "+n.credit+" \u2197"}):null),L("p",{className:"rdr-fine",textContent:n.outside&&!n.ocr?"The text comes from "+n.credit+", read here in our reader.":`Scanned text${n.year?" ("+n.year+")":""}: expect the odd misread word.`})]}function Ag(n){let e={slug:n.slug,title:n.title,author:n.author,source:n.outside?n.credit:"Read here in full",url:"/archive#read/"+n.slug},t=Je("",{icon:"star",className:"rdr-ghost rdr-star"}),i=()=>{let r=Kr(e);t.setAttribute("aria-pressed",String(r)),t.querySelector(".rr-btn-label").textContent=r?"In your collection":"Save to your collection"};return t.onclick=()=>{let r=ys(e);i(),St(r?"Saved. It is in your Collection tab.":"Taken out of your collection.")},i(),t}function Ru(n=new Set(vn(G.slug)?.done||[])){let{data:e,c:t}=G;return L("ol",{className:"rdr-toc"},...e.chapters.map((i,r)=>L("li",{className:(n.has(r)?"is-done ":"")+(r===t?"is-here":"")},L("button",{type:"button",ariaCurrent:r===t?"true":null,onclick:()=>{matchMedia("(max-width:900px)").matches&&Nt(null),Tn(r)}},L("span",{className:"rdr-toc-n",textContent:n.has(r)?"\u2713":""}),L("span",{className:"rdr-toc-t",textContent:i.t}),L("span",{className:"rdr-toc-m",textContent:ps(Wi(i))})))))}function Iu(n){let e=n.kind==="reader",t=e?n.quote:n.q,i=L("summary",{},L("span",{className:"rdr-note-kind",textContent:e?n.name:"Your note"})),r=L("div",{className:"rdr-note-body"},t&&L("p",{className:"rdr-note-quote",textContent:"\u201C"+t+"\u201D"}),L("p",{textContent:e?n.text||"(no comment)":n.note}),e?L("p",{className:"rdr-note-src"},L("a",{href:"#forum",textContent:n.replies?jr(n.replies,"reply","replies")+" in the Forum \xBB":"Reply in the Forum \xBB"})):L("p",{className:"rdr-note-src"},n.pub?"Shared with readers \xB7 ":"Only on this device \xB7 ",L("button",{type:"button",className:"rdr-link",textContent:"Edit",onclick:()=>zu([{b:n.b,s:n.s,e:n.e}],n)}))),a=L("details",{className:"rdr-note rdr-note-"+(e?"reader":"mine")},i,r);return a.open=Eg(),a}var Eg=()=>matchMedia("(min-width:1180px)").matches,Cg=n=>/^[“‘"]?\p{Lu}[\p{L}’]*[ ,]/u.test(n)&&(n.slice(0,44).match(/\p{Lu}/gu)||[]).length<20;function Rg(){let{data:n,c:e,slug:t}=G,i=n.chapters[e],r=[L("header",{className:"rdr-chapter-head"},L("h1",{textContent:i.t}))],a=!0;G.blocks=new Map,G.captions=new Map,G.prints=null,i.b.forEach((o,l)=>{if(o[0]==="s")return;if(o[0]==="h"){r.push(L("h2",{className:"rdr-h",data:{b:l},textContent:o[1]})),a=!0;return}if(o[0]==="x")return;if(o[0]==="c"){let p=L("p",{className:"rdr-cap",data:{b:l},textContent:o[1]});G.captions.set(l,p),r.push(p);return}if(o[0]==="f"){r.push(L("p",{className:"rdr-fn",data:{b:l},textContent:o[1]}));return}if(o[0]==="n"){r.push(L("details",{className:"rdr-foot"},L("summary",{textContent:`Footnotes from the printed pages (${o[1].length})`}),L("ol",{},...o[1].map(p=>L("li",{textContent:p})))));return}let c=L("aside",{className:"rdr-notes",ariaLabel:"Notes on this passage"}),d=L("p",{textContent:o[1]}),u=L("button",{type:"button",className:"bk-tag",title:"Notes on this passage",ariaLabel:"Notes on this passage",ariaExpanded:"false",onclick:p=>{p.stopPropagation(),kg(G.blocks.get(l),u)}},mn("note",15)),h=L("div",{className:"rdr-blk"+(a?" is-start":"")+(o[3]==="v"?" is-verse"+(i.b.slice(0,l).findLast(p=>p[0]!=="x")?.[3]==="v"&&!o[4]?"":" is-verse-1"):"")+(G.blocks.size||!Cg(o[1])?"":" is-first"),data:{b:l}},u,o[2]&&L("span",{className:"rdr-pg",title:"Page "+o[2]+" of the printed book",textContent:"p. "+o[2]}),L("button",{type:"button",className:"rdr-gut",title:"Quote, note or highlight this paragraph",ariaLabel:"Tools for this paragraph",onclick:p=>{p.stopPropagation();let x=d.firstChild;wc([{b:l,s:0,e:x.length}],h.querySelector(".rdr-gut").getBoundingClientRect())}},mn("quote",15)),c,d);a=!1,G.blocks.set(l,{row:h,text:d,notes:c,page:o[2],verse:o[3]==="v"}),r.push(h)});let s=e===n.chapters.length-1;return G.end=L("footer",{className:"rdr-end"},L("p",{className:"rdr-end-mark",ariaHidden:"true",textContent:"\u2766"}),L("div",{className:"rdr-turn"},e>0?Je(_i(n,e-1),{icon:"back",className:"rdr-ghost",title:"Previous chapter",onclick:()=>Tn(e-1)}):Je("Cover & contents",{icon:"back",className:"rdr-ghost",onclick:()=>Tn(-1)}),s?L("p",{className:"rdr-finished"},mn("check",16)," The end of the book."):L("button",{type:"button",className:"rdr-cta rdr-next",onclick:()=>Tn(e+1)},L("span",{},L("small",{textContent:"Next chapter"}),_i(n,e+1)),mn("next")))),Vl[t+"/"+e]?.length&&G.end.append(Je("Related sources \u2192",{className:"rdr-ghost rdr-more",onclick:()=>Nt("sources")})),r.push(G.end),"IntersectionObserver"in window&&(G.endWatch?.disconnect(),G.endWatch=new IntersectionObserver(([o])=>{o.isIntersecting&&G&&G.c===e&&G.slug===t&&!B.book.on&&vc()},{root:B.scroll,threshold:.2}),G.endWatch.observe(G.end.querySelector(".rdr-turn"))),r}function _n(){if(!G?.blocks||G.c<0)return 0;if(B.book.on){let{k:e,n:t}=B.book,i=0;for(let[r,{row:a}]of G.blocks){let[s,o]=B.book.pagesOf(a);if(s>=e)return s<e+t?r:i;o>=e&&(i=r)}return i||[...G.blocks.keys()].at(-1)||0}let n=B.scroll.getBoundingClientRect().top+B.bar.offsetHeight+24;for(let[e,{row:t}]of G.blocks)if(t.getBoundingClientRect().bottom>n)return e;return[...G.blocks.keys()].at(-1)||0}var Pu=()=>[innerWidth,innerHeight,Vt.size,aa(),B.book.n,B.book.count].join("/");function oa(){if(!G||G.c<0||pt.hidden)return;clearTimeout(mc);let n=_n();Zl(G.slug,G.c,n,G.data.chapters.length);try{localStorage.setItem("btr-leaf-"+G.slug,JSON.stringify(B.book.on?{layout:Pu(),c:G.c,b:n,k:B.book.k}:null))}catch{}G.data.outside&&Vh(G.slug,G.data)}function Lu(n){if(B.book.on)try{let e=JSON.parse(localStorage.getItem("btr-leaf-"+G.slug));e?.layout===Pu()&&e.c===G.c&&e.b===n&&Number.isInteger(e.k)&&B.book.show(e.k)}catch{}}addEventListener("pagehide",oa);var mc=0;function _c(){if(!G)return;let{data:n,c:e,total:t}=G,i=e<0?0:n.chapters.slice(0,e).reduce((o,l)=>o+Wi(l),0),r=B.scroll.scrollHeight-B.scroll.clientHeight,a=B.book.on?B.book.k/Math.max(1,B.book.count-B.book.n):r>0?B.scroll.scrollTop/r:0,s=e<0?0:Math.round((i+Math.min(1,a)*Wi(n.chapters[e]))/Math.max(1,t)*100);B.progress.style.width=s+"%",B.progress.parentElement.setAttribute("aria-valuenow",String(s)),B.progress.parentElement.title=e<0?"Not started":`${s}% of the book`,!(e<0)&&(clearTimeout(mc),mc=setTimeout(()=>{G&&G.c===e&&(oa(),la())},500))}function la(){if(!G)return;let n=G.c>=0&&Uu().some(e=>e.b===_n());B.mark.setAttribute("aria-pressed",String(n)),B.book.ribbon.hidden=!n,B.mark.disabled=G.c<0,B.mark.title=n?"Remove this bookmark (B)":"Bookmark this place (B)"}function Nu(){if(!G||G.c<0)return;let n=_n(),e=G.data.chapters[G.c].b[n]?.[1]||"",t=Ql(G.slug,G.c,Uu().find(i=>i.b===n)?.was??n,e);St(t?"Bookmarked. Find it under Notes.":"Bookmark removed."),la()}function Du(){if(!G)return;let n=Ih(G.data,G.c>=0?{c:G.c,b:_n()}:null),e=xn(G.data.chapters[n.c],n.b);Tn(n.c,n.b),St(e?"Page "+e:_i(G.data,n.c))}function fr(n,e=!1,t=!1){let[i,r]=Jr(G.data.chapters[G.c],n);n=i;let a=G.blocks?.get(n)||[...G.blocks||[]].find(([s])=>s>=n)?.[1];if(a){if(B.book.on){let o=G.find&&gc(Number(a.row.dataset.b))[0]?.getClientRects()[0]||r&&pr(n,r,r+1)?.getClientRects()[0];B.book.goTo(o?B.book.columnAt(o.left):B.book.pagesOf(a.row)[0],t),t&&B.book.show(B.book.k)}else B.scroll.scrollTop=!e&&a===G.blocks.values().next().value?0:Math.max(0,a.row.offsetTop-B.bar.offsetHeight-28);e&&(a.row.classList.remove("is-flash"),a.row.offsetWidth,a.row.classList.add("is-flash")),G.find&&Is()}}function pr(n,e,t,i=G.blocks.get(n)?.text.firstChild){if(!i)return null;let r=document.createRange();return r.setStart(i,Math.max(0,Math.min(e,i.length))),r.setEnd(i,Math.max(0,Math.min(t,i.length))),r}function Is(){if(!G?.blocks)return;let n=Ls();for(let{row:e}of G.blocks.values())e.classList.remove("has-hl");for(let{notes:e}of G.blocks.values())e.querySelectorAll(".rdr-note-mine").forEach(t=>t.remove());for(let e of n){let t=G.blocks.get(e.b);t&&(t.row.classList.add("has-hl"),e.note&&t.notes.append(Iu(e)))}Fu()}var Ls=()=>xs(G.slug,G.c).map(n=>Lh(G.data.chapters[G.c],n)),Uu=()=>Kl(G.slug).filter(n=>n.c===G.c).map(n=>({...n,was:n.b,b:Jr(G.data.chapters[G.c],n.b)[0]}));function gc(n,e){if(ur!==null&&n!==ur)return[];let t=G.find.replace(/^"|"$/g,"").toLowerCase(),i=(G.blocks.get(n)?.text.textContent||"").toLowerCase(),r=[];if(t.length<2)return r;for(let a=i.indexOf(t);a>=0&&r.length<400;a=i.indexOf(t,a+t.length)){let s=pr(n,a,a+t.length,e);s&&r.push(s)}return r}function Fu(){if(!yc||!G?.blocks||G.c<0)return;bc();let n=Ls(),e=[],t=n.map(i=>pr(i.b,i.s,i.e)).filter(Boolean);if(G.find)for(let i of G.blocks.keys())e.length<400&&e.push(...gc(i));for(let i of B.book.el.querySelectorAll(".bk-face .rdr-blk")){let r=Number(i.dataset.b),a=i.querySelector(":scope>p")?.firstChild;if(!(!a||a.data!==G.blocks.get(r)?.text.firstChild?.data)){for(let s of n)s.b===r&&t.push(pr(r,s.s,s.e,a));G.find&&e.push(...gc(r,a))}}CSS.highlights.set("rdr-hl",new Highlight(...t)),CSS.highlights.set("rdr-find",new Highlight(...e))}async function xc(){if(document.body.classList.contains("ko-library"))return;let{slug:n,c:e}=G,t=[];try{t=await wu(n,e)}catch{}if(!G||G.slug!==n||G.c!==e||!t.length)return;G.public=t;let i=new Set(xs(n,e).filter(r=>r.pub).map(r=>r.b+`
`+r.note));for(let r of t){let a=G.blocks.get(Jr(G.data.chapters[e],r.b)[0]);if(a&&!i.has(r.b+`
`+r.text)&&!a.notes.querySelector(`[data-id="${r.id}"]`)){let s=Iu({kind:"reader",...r});s.dataset.id=r.id,a.notes.append(s),a.row.classList.add("has-shared")}}}function Ig(){let n=getSelection();if(!n.rangeCount||n.isCollapsed)return null;let e=n.getRangeAt(0);if(!B.page.contains(e.commonAncestorContainer))return null;let t=[];for(let[i,{text:r}]of G.blocks||[]){let a=r.firstChild;if(!a||!e.intersectsNode(a))continue;let s=e.startContainer===a?e.startOffset:0,o=e.endContainer===a?e.endOffset:a.length,l=a.data.slice(s,o),c=l.length-l.trimStart().length,d=l.length-l.trimEnd().length;o-d>s+c&&t.push({b:i,s:s+c,e:o-d})}return t.length?{parts:t,rect:e.getBoundingClientRect()}:null}var Ou=n=>n.map(e=>G.blocks.get(e.b).text.firstChild.data.slice(e.s,e.e)).join(" ").replace(/\s+/g," ").trim();function pc(n){if(!G||G.c<0||n.target.closest?.(".rdr-sel,.rdr-pop,.rdr-gut,.bk-tag,.rdr-notes"))return;let e=Ig();e&&wc(e.parts,e.rect)}function Pg(n){if(!G||G.c<0||!getSelection().isCollapsed)return;let e=n.target.closest(".rdr-blk");if(!e||n.target.closest(".rdr-notes,.rdr-gut,button,a"))return;let t=Number(e.dataset.b),i=document.caretPositionFromPoint?.(n.clientX,n.clientY)||(a=>a&&{offsetNode:a.startContainer,offset:a.startOffset})(document.caretRangeFromPoint?.(n.clientX,n.clientY)),r=i&&i.offsetNode===G.blocks.get(t)?.text.firstChild&&Ls().find(a=>a.b===t&&i.offset>=a.s&&i.offset<=a.e);if(!r&&It.on&&i?.offsetNode===G.blocks.get(t)?.text.firstChild){It.from(t,i.offset);return}if(r){let a=pr(t,r.s,r.e);wc([{b:t,s:r.s,e:r.e}],a.getBoundingClientRect(),r);return}if(matchMedia("(hover:none)").matches)for(let{row:a}of G.blocks.values())a.classList.toggle("is-picked",a===e&&!e.classList.contains("is-picked"))}function Si(){B.sel&&(B.sel.hidden=!0)}function wc(n,e,t=null){let i=Ou(n),r=()=>{Si(),getSelection().removeAllRanges()},a=()=>{let s=xn(G.data.chapters[G.c],n[0].b);return`${G.data.author}, ${G.data.title}${G.data.year?" ("+G.data.year+")":""}, ${G.data.chapters[G.c].t}${s?", p. "+s:""}`};B.sel.replaceChildren(t?Je("Remove",{icon:"trash",className:"rdr-sel-btn",onclick:()=>{bs(t.id),r(),St("Highlight removed.")}}):Je("Highlight",{icon:"pen",className:"rdr-sel-btn",onclick:()=>{Bu(n),r()}}),Je(t?.note?"Edit note":"Note",{icon:"note",className:"rdr-sel-btn",onclick:()=>{Si(),zu(n,t,e)}}),Je("Listen",{icon:"voice",className:"rdr-sel-btn",title:"Read aloud from here",onclick:()=>{r(),It.from(n[0].b,n[0].s)}}),!G.data.outside&&Je("Project",{icon:"book",className:"rdr-sel-btn",onclick:()=>{let s=n[0].b;St(cs(ls(G.data,G.c,s,i,xn(G.data.chapters[G.c],s)))),r()}}),Je("Quote card",{icon:"image",className:"rdr-sel-btn",onclick:()=>{r(),Lg(i,n[0].b)}}),Je("Copy",{icon:"copy",className:"rdr-sel-btn",onclick:async()=>{try{await navigator.clipboard.writeText(`\u201C${i}\u201D
\u2014 ${a()}
https://breakthyrule.com/archive#read/${G.slug}/${G.c+1}/b${n[0].b}`),St("Copied with its source.")}catch{St("Copying is blocked in this browser.")}r()}})),B.sel.hidden=!1,Sc(B.sel,e),!matchMedia("(hover:none)").matches&&document.activeElement?.closest?.(".rdr-gut")&&B.sel.querySelector("button").focus()}function Sc(n,e){let t=pt.getBoundingClientRect(),i=n.offsetWidth,r=n.offsetHeight,s=matchMedia("(hover:none)").matches?e.bottom+12:e.top-r-10;s<B.bar.offsetHeight+6&&(s=e.bottom+12),s+r>t.height-8&&(s=Math.max(B.bar.offsetHeight+6,e.top-r-10)),n.style.top=Math.round(s)+"px",n.style.left=Math.round(Math.max(8,Math.min(t.width-i-8,e.left+e.width/2-i/2)))+"px"}function Bu(n,e={}){let t=[];for(let i of n){for(let r of Ls())r.b===i.b&&r.s<i.e&&r.e>i.s&&!r.note&&bs(r.id);t.push(Gh({slug:G.slug,c:G.c,b:i.b,s:i.s,e:i.e,q:G.blocks.get(i.b).text.firstChild.data.slice(i.s,i.e).slice(0,300),...e}))}return t}function zu(n,e=null,t=null){Bn();let i=Ou(n),r=n[0],a=L("textarea",{rows:4,maxLength:1200,placeholder:"What did you notice here?",value:e?.note||""}),s=L("input",{type:"text",maxLength:40,placeholder:"A name to sign with",value:Fh(),autocomplete:"nickname"}),o=L("input",{type:"checkbox",checked:!1}),l=L("p",{className:"rdr-pop-status",role:"status"}),c=L("label",{className:"rdr-pop-name",hidden:!0},L("span",{textContent:"Signed"}),s);o.onchange=()=>{c.hidden=!o.checked,d.querySelector("span").textContent=o.checked?"Save and share":"Save note",o.checked&&!s.value&&s.focus()};let d=Je("Save note",{className:"rdr-cta",onclick:async()=>{let u=a.value.trim();if(!u){l.textContent="Write a note first.",a.focus();return}d.disabled=!0;let h=e?.pub||!1;if(o.checked){l.textContent="Sharing with readers\u2026";let p=Oh(s.value);try{await Su({slug:G.slug,c:G.c,b:r.b,quote:i,note:u,title:G.data.title,chapter:"ch. "+(G.c+1),page:xn(G.data.chapters[G.c],r.b)},p),h=!0}catch(x){l.textContent=(x.message||"The Forum could not be reached.")+" Your note is saved on this device."}}e?ec(e.id,{note:u,pub:h}):Bu([r],{note:u,pub:h}),d.disabled=!1,!(o.checked&&!h)&&(B.pop.hidden=!0,getSelection().removeAllRanges(),St(h&&o.checked?"Note shared in the Forum\u2019s Reading room and kept beside the page.":"Note kept beside the page."),h&&xc())}});B.pop.replaceChildren(L("p",{className:"rdr-pop-quote",textContent:"\u201C"+(i.length>180?i.slice(0,178).replace(/\s+\S*$/,"")+"\u2026":i)+"\u201D"}),L("label",{className:"rr-sr",for:"rdr-note-text",textContent:"Your note"}),Object.assign(a,{id:"rdr-note-text"}),!e?.pub&&L("label",{className:"rdr-pop-share"},o,L("span",{},L("strong",{textContent:"Share with other readers"})," Posts to the Forum\u2019s Reading room and shows beside this page for everyone.")),c,l,L("div",{className:"rdr-pop-actions"},e?.note&&Je("Delete note",{className:"rdr-ghost",onclick:()=>{ec(e.id,{note:""}),B.pop.hidden=!0,St("Note deleted. The highlight stays.")}}),Je("Cancel",{className:"rdr-ghost",onclick:()=>{B.pop.hidden=!0}}),d)),B.pop.hidden=!1,Sc(B.pop,t||G.blocks.get(r.b).row.getBoundingClientRect()),a.focus()}async function Lg(n,e){let{openQuoteCard:t}=await Promise.resolve().then(()=>(ac(),ru));zh("cards");let{data:i,c:r,slug:a}=G;t({quote:n,title:i.title,author:i.author,year:i.year,page:xn(i.chapters[r],e),look:aa(),link:`https://breakthyrule.com/archive#read/${a}/${r+1}/b${e}`})}function Nt(n,e=!1){if(!n||!e&&!B.drawer.hidden&&B.drawer.dataset.mode===n){B.drawer.hidden=!0,pt.classList.remove("has-drawer");return}if(!G)return;B.drawer.dataset.mode=n,B.drawer.hidden=!1,pt.classList.add("has-drawer");let t={sources:"Related sources",contents:"Contents",search:"Search this book",notes:"Your marks",type:"Look & text",voice:"Voice"};B.drawerTitle.textContent=t[n],n==="contents"?B.drawerBody.replaceChildren(Je("Cover & about the book",{className:"rdr-ghost rdr-wide",onclick:()=>{Nt(null),Tn(-1)}}),Ru()):n==="sources"?Ng():n==="search"?Dg():n==="notes"?Vu():n==="voice"?It.panel(B.drawerBody):Cs(),e||(B.drawerBody.querySelector("input,[aria-current],button")||B.drawer.querySelector("button")).focus({preventScroll:!0}),n==="contents"&&B.drawerBody.querySelector(".is-here")?.scrollIntoView({block:"center"})}function Hu(){let n=Gi.pop();return n?(oa(),Nt(null),nn(n.slug,n.c,n.b,{resumePage:!0})):wi()}function Ng(){let{slug:n,c:e,list:t,data:i}=G,r=Vl[n+"/"+e]||[],a=[];Gi.length&&a.push(Je("\u2190 "+Gi.at(-1).title,{className:"rdr-ghost rdr-wide",onclick:Hu}));for(let[s,o,l,c]of r){let d=t.find(p=>p.slug===s);if(!d)continue;let u=L("button",{type:"button",className:"rdr-source-choice",onclick:()=>{let p=_n();oa(),Gi.push({slug:n,c:e,b:p,title:i.title}),Nt(null),nn(s,o,l)}},on(d,"rr-cover-s"),L("span",{},L("small",{textContent:c}),L("strong",{textContent:d.title}),L("small",{textContent:[d.author,d.year].filter(Boolean).join(" \xB7 ")}))),h=L("span",{className:"rdr-cross-preview"});u.append(h),gn(s).then(p=>{let x=p.chapters[o]?.b[l];if(x?.[0]!=="p"||!u.isConnected)return;let y=x[1],f=y.length>185?y.lastIndexOf(" ",185):y.length;h.textContent=f>0&&f<y.length?y.slice(0,f)+"\u2026":y}).catch(()=>{}),a.push(u)}r.length||a.push(L("p",{className:"rdr-fine",textContent:"No close matches for this section."})),i.scan&&a.push(L("a",{href:"https://archive.org/details/"+i.scan,target:"_blank",rel:"noopener",className:"rdr-ghost rdr-wide",textContent:"Original scan \u2197"})),a.push(Je("Random page",{icon:"dice",className:"rdr-ghost rdr-wide",onclick:()=>{Nt(null),Du()}})),Gi.length&&a.push(Je("Close all books",{className:"rdr-ghost rdr-wide",onclick:wi})),B.drawerBody.replaceChildren(...a)}function Dg(){let n=L("input",{type:"search",placeholder:'A word or "an exact phrase"',maxLength:80,value:G.find||"",ariaLabel:"Search this book"}),e=L("p",{className:"rdr-fine",role:"status"}),t=L("ol",{className:"rdr-hits"}),i=()=>{let a=n.value.trim();if(a.length<2){t.replaceChildren(),e.textContent=a?"Type at least two letters.":"";return}let s=fs(G.data,a,120);e.textContent=s.length?`${s.length>=120?"First 120":s.length} ${s.length===1?"passage":"passages"}`:"Nothing in this book. Try another word, or search every book from the Read tab.",t.replaceChildren(...s.map(o=>{let l=G.data.chapters[o.c].b[o.b][1],c=Ph(l,o.at,o.length,120);return L("li",{},L("button",{type:"button",onclick:()=>{matchMedia("(max-width:900px)").matches&&Nt(null),ur=o.b,G.find=a,o.c===G.c?fr(o.b,!0):(G.c=o.c,sa(o.b))}},L("span",{className:"rdr-hit-where",textContent:`${G.data.chapters[o.c].t}${xn(G.data.chapters[o.c],o.b)?" \xB7 p. "+xn(G.data.chapters[o.c],o.b):""}`}),L("span",{},c.before,L("mark",{textContent:c.hit}),c.after)))}))},r=0;n.oninput=()=>{clearTimeout(r),r=setTimeout(i,180)},B.drawerBody.replaceChildren(n,e,t),n.value&&i()}function Vu(){let{slug:n,data:e}=G,t=Kl(n).sort((o,l)=>o.c-l.c||o.b-l.b),i=xs(n).sort((o,l)=>o.c-l.c||o.b-l.b),r=o=>()=>{matchMedia("(max-width:900px)").matches&&Nt(null),o.c===G.c?fr(o.b,!0):(G.c=o.c,sa(o.b))},a=o=>`${e.chapters[o.c]?.t||""}${xn(e.chapters[o.c],o.b)?" \xB7 p. "+xn(e.chapters[o.c],o.b):""}`,s=(o,l,c)=>L("li",{},L("button",{type:"button",className:"rdr-mark-go",onclick:r(o)},L("span",{className:"rdr-hit-where",textContent:a(o)}),l),Je("Remove",{icon:"trash",className:"rr-icon-btn",hideLabel:!0,onclick:()=>{c(),Vu()}}));B.drawerBody.replaceChildren(L("a",{href:"/knowledge/#projects",className:"rdr-ghost",textContent:"Projects \xB7 "+ir().projects[ir().current].name,onclick:o=>{document.getElementById("research")&&(o.preventDefault(),wi(),setTimeout(()=>document.dispatchEvent(new Event("btr:projects")),120))}}),L("h3",{textContent:`Bookmarks (${t.length})`}),t.length?L("ul",{className:"rdr-marks"},...t.map(o=>s(o,L("span",{textContent:o.q+"\u2026"}),()=>Ql(n,o.c,o.b,"")))):L("p",{className:"rdr-fine",textContent:"None yet. The bookmark button keeps the place at the top of the page."}),L("h3",{textContent:`Highlights & notes (${i.length})`}),i.length?L("ul",{className:"rdr-marks"},...i.map(o=>s(o,L("span",{},L("span",{className:"rdr-mark-q",textContent:"\u201C"+o.q+(o.e-o.s>300?"\u2026":"")+"\u201D"}),o.note&&L("span",{className:"rdr-mark-note",textContent:o.note})),()=>bs(o.id)))):L("p",{className:"rdr-fine",textContent:"Select any words in the text to highlight them, add a note or make a quote card."}),L("p",{className:"rdr-fine",textContent:"Kept in this browser. Notes you share also live in the Forum."}))}function Cs(){let n=L("div",{className:"rdr-looks",role:"radiogroup",ariaLabel:"Look"},...Tu.map(([i,r])=>L("button",{type:"button",role:"radio",className:"rdr-look",data:{look:i},ariaChecked:String(aa()===i),onclick:()=>{Vt.look=i,As();let s=_n();Es(),vi(s),Cs(),B.drawerBody.querySelector(`[data-look="${i}"]`).focus()}},L("span",{className:"rdr-look-swatch",textContent:"Aa"}),L("span",{textContent:r})))),e=i=>()=>{Vt.size=Math.max(0,Math.min(ia.length-1,Vt.size+i)),As();let r=_n();Es(),vi(r),Cs()},t=L("div",{className:"rdr-looks",role:"radiogroup",ariaLabel:"Pages"},...[["book","Open book","book"],["scroll","Scroll","list"]].map(([i,r,a])=>L("button",{type:"button",role:"radio",className:"rdr-look",data:{way:i},ariaChecked:String(Vt.pages===i),onclick:()=>{let s=_n();Vt.pages=i,As(),Es(),vi(s),Cs(),B.drawerBody.querySelector(`[data-way="${i}"]`).focus()}},mn(a,22),L("span",{textContent:r}))));B.drawerBody.replaceChildren(L("h3",{textContent:"Pages"}),t,...Vt.pages==="book"&&!B.book.on?[L("p",{className:"rdr-fine",textContent:"This screen is too low for the open book just now, so the text scrolls."})]:[],L("h3",{textContent:"Look"}),n,L("h3",{textContent:"Text size"}),L("div",{className:"rdr-sizes"},Object.assign(Je("Smaller",{className:"rdr-ghost",onclick:e(-1)}),{disabled:Vt.size===0}),L("span",{ariaLive:"polite",textContent:`${Vt.size+1} of ${ia.length}`}),Object.assign(Je("Larger",{className:"rdr-ghost",onclick:e(1)}),{disabled:Vt.size===ia.length-1})),L("p",{className:"rdr-fine",textContent:"Remembered in this browser for every book."}))}var It={toggle(){},stop(){},draw(){},warm(){},rest(){},on:!1,state:()=>null},yt=null;function Ug(){let n=()=>G?.blocks?.keys().next().value;It=uu({el:B.player,prefs:Vt,save:As,top:_n,title:()=>G.data.chapters[G.c].t,isTop:e=>!e||e===n()&&(!B.book.on||B.book.k===0),blocks:e=>[...G.blocks].filter(([t])=>t>=e).map(([t,i])=>[t,i.text.firstChild.data,i.verse]),show(e){let t=e.map(([s,o,l])=>pr(s,o,l)).filter(Boolean),i=new Set(e.map(([s])=>G.blocks.get(s)?.row)),r=yt;yt={ranges:t,turns:[],k:r?.k,own:r?.own},bc();for(let{row:s}of G.blocks.values())s.classList.toggle("is-said",i.has(s));if(!t.length)return;let a=t.flatMap(s=>[...s.getClientRects()]).filter(s=>s.width);if(a.length)if(B.book.on){let{book:s}=B,o=a.map(d=>s.columnAt(d.left)),l=o[0],c=l>=s.k&&l<s.k+s.n;o.forEach((d,u)=>{u&&d>o[u-1]&&yt.turns.push([u/o.length,d])}),c?yt.own=!1:(!yt.own||s.k===yt.k)&&(yt.own=!1,s.goTo(l)),yt.own||(yt.k=s.k),bc(),It.draw()}else{let s=B.scroll.getBoundingClientRect(),o=a[0],l=o.top>s.top-s.height*.6&&o.bottom<s.bottom+s.height*.6;if(yt.own=!!(yt.own&&!l),yt.own){It.draw();return}(o.top<s.top+B.bar.offsetHeight+10||o.bottom>s.bottom-120)&&B.scroll.scrollTo({top:B.scroll.scrollTop+o.top-s.top-s.height*.3,behavior:mi()?"auto":"smooth"})}},passing(e){if(!yt?.turns.length||!B.book.on)return;let[t,i]=yt.turns[0];e<t||(yt.turns.shift(),!yt.own&&i>=B.book.k+B.book.n&&(B.book.goTo(i),yt.k=B.book.k))},clear(){if(yt=null,yc&&CSS.highlights.delete("rdr-say"),G?.blocks)for(let{row:e}of G.blocks.values())e.classList.remove("is-said")},nextChapter(){if(G.c>=G.data.chapters.length-1)return!1;vc(),yt=null;let e=()=>{G.c++,G.find="",sa(0)};return B.book.on?B.book.animate(1,e):e(),!0},about:()=>({book:G.data.title,author:G.data.author,chapter:_i(G.data,G.c),cover:G.entry.cover}),away:()=>!!yt?.own,back(){if(!yt?.ranges.length)return;yt.own=!1;let e=yt.ranges[0].getClientRects()[0];e&&(B.book.on?(B.book.goTo(B.book.columnAt(e.left)),yt.k=B.book.k):B.scroll.scrollTo({top:B.scroll.scrollTop+e.top-B.scroll.getBoundingClientRect().top-B.scroll.clientHeight*.3,behavior:mi()?"auto":"smooth"}),It.draw())},changed(e){B.listen.replaceChildren(mn(e?"stop":"play"),L("span",{className:"rr-btn-label",textContent:e?"Stop":"Listen"})),B.listen.setAttribute("aria-pressed",String(e)),pt.classList.toggle("is-listening",e)},panel:e=>Nt("voice",e)})}function bc(){if(!yc)return;if(!yt?.ranges.length){CSS.highlights.delete("rdr-say");return}let n=[...yt.ranges];for(let e of B.book.el.querySelectorAll(".bk-face .rdr-blk.is-said")){let t=e.querySelector(":scope>p")?.firstChild,i=Number(e.dataset.b);for(let r of yt.ranges)if(t&&r.startContainer===G.blocks.get(i)?.text.firstChild&&r.endOffset<=t.length){let a=document.createRange();a.setStart(t,r.startOffset),a.setEnd(t,r.endOffset),n.push(a)}}CSS.highlights.set("rdr-say",new Highlight(...n))}function Fg(){if(!It.on||!yt?.ranges.length)return;let n=yt.ranges[0].getClientRects()[0];if(!n)return;let e=B.book.columnAt(n.left),t=yt.ranges.at(-1).getClientRects(),i=B.book.columnAt(t[t.length-1].left),r=i>=B.book.k&&e<B.book.k+B.book.n;yt.own!==!r&&(yt.own=!r,It.draw())}addEventListener("hashchange",Ps);window.btrReader={open:nn,close:wi,route:Ps,state:()=>G?{slug:G.slug,chapter:G.c,block:_n(),look:aa(),pages:pt.dataset.pages,page:B.book.on?[B.book.k,B.book.count,B.book.n]:null,size:Vt.size,listening:It.state(),shared:G.public.length,drawer:B.drawer.hidden?null:B.drawer.dataset.mode}:null,get voice(){return It}};var Gu={"hidden-orders":[{name:"Secret Societies",refs:[["waite-real-history-of-the-rosicrucians",0,1,["secret societies","Freemasons"],"Direct match"],["waite-real-history-of-the-rosicrucians",16,13,["Secret Societies","Freemasonry"],"Direct match"]],near:["Fraternal Symbols","Alchemical Brotherhoods","Initiation & Ritual"]},{name:"Mystery Schools",refs:[["waite-real-history-of-the-rosicrucians",11,5,["Eleusinian"],"Historical context"]],near:["Historical Mysteries","Secret Societies","Dream Temples"]},{name:"Initiation & Ritual",refs:[["waite-real-history-of-the-rosicrucians",1,95,["initiation"],"Related passage"],["olcott-sun-lore-of-all-ages",12,55,["initiation","ritual"],"Related passage"],["lethaby-architecture-mysticism-and-myth",8,86,["initiations"],"Related passage"],["lockyer-dawn-of-astronomy",19,51,["ritual"],"Related passage"],["lethaby-architecture-mysticism-and-myth",3,7,["ritual"],"Related passage"],["waite-real-history-of-the-rosicrucians",11,17,["initiation"],"Related passage"]],near:["Fraternal Symbols","Secret Societies","Alchemical Brotherhoods"]},{name:"Alchemical Brotherhoods",refs:[["mackay-extraordinary-popular-delusions",4,263,["Rosicrucians"],"Historical context"]],near:["Alchemy","Secret Societies","Fraternal Symbols"]},{name:"Fraternal Symbols",refs:[["olcott-sun-lore-of-all-ages",12,46,["Masonic"],"Related passage"],["waite-real-history-of-the-rosicrucians",17,78,["masonic"],"Historical context"],["earle-home-life-in-colonial-days",10,86,["Masonic"],"Historical context"],["olcott-sun-lore-of-all-ages",12,54,["Masonic"],"Related passage"]],near:["Symbols & Signs","Secret Societies","Alchemical Brotherhoods"]}],"forgotten-places":[{name:"Forgotten Cities",refs:[["stein-sand-buried-ruins-of-khotan",28,16,["ancient city"],"Historical context"],["layard-discoveries-at-nineveh",2,8,["Nineveh","ancient city"],"Historical context"]],near:["Buried Cities","Abandoned Capitals","Forgotten Inventions"]},{name:"Buried Cities",refs:[["layard-discoveries-at-nineveh",12,1,["EXCAVATIONS"],"Historical context"],["stein-sand-buried-ruins-of-khotan",29,10,["buried city"],"Historical context"],["bulfinch-age-of-fable",34,64,["buried city","excavations"],"Historical context"]],near:["Forgotten Cities","Abandoned Capitals","Underground Worlds"]},{name:"Underground Worlds",refs:[["layard-discoveries-at-nineveh",6,107,["underground"],"Historical context"]],near:["Buried Cities","Forgotten Cities","Secret Societies"]},{name:"Lost Libraries",refs:[],near:["Forgotten Cities","Abandoned Capitals"]},{name:"Abandoned Capitals",refs:[["stein-sand-buried-ruins-of-khotan",12,9,["ancient capital"],"Historical context"]],near:["Forgotten Cities","Buried Cities"]}],"hidden-history":[{name:"Hidden History",refs:[],near:["Historical Mysteries","Forgotten Inventions","Forgotten Cities"]},{name:"Ancient Civilizations",refs:[["lockyer-dawn-of-astronomy",1,4,["civilisations"],"Related passage"],["matthews-mazes-and-labyrinths",8,12,["civilisation"],"Related passage"],["lethaby-architecture-mysticism-and-myth",2,39,["civilisation"],"Related passage"],["matthews-mazes-and-labyrinths",6,8,["civilisation"],"Historical context"],["lockyer-dawn-of-astronomy",32,38,["civilisation"],"Related passage"]],near:["Ancient Astronomy","Ancient Engineering","Historical Mysteries"]},{name:"Tartaria & Lost-Empire Theories",refs:[],near:["Ancient Civilizations","Historical Mysteries","Atlantis & Legendary Lands"]},{name:"Atlantis & Legendary Lands",refs:[["bulfinch-age-of-fable",32,13,["Atlantis"],"Historical context"]],near:["Ancient Civilizations","Historical Mysteries","Labyrinths"]},{name:"Historical Mysteries",refs:[["lang-historical-mysteries",3,1,["historical mystery"],"Direct match"],["matthews-mazes-and-labyrinths",1,19,["unsolved"],"Related passage"]],near:["Historical Maps","Ancient Civilizations","Mystery Schools"]}],"old-world":[{name:"Old World & Architecture",refs:[["lethaby-architecture-mysticism-and-myth",1,1,["architecture"],"Historical context"],["ditchfield-vanishing-england",4,13,["architecture"],"Historical context"]],near:["Historic Buildings","Historical Maps"]},{name:"World's Fairs",refs:[],near:["Old World & Architecture","Historical Maps","Historic Buildings"]},{name:"Lost Architecture",refs:[],near:["Old World & Architecture","Historic Buildings","Sacred Architecture"]},{name:"Historic Buildings",refs:[["ditchfield-vanishing-england",3,93,["old house"],"Historical context"],["earle-home-life-in-colonial-days",15,4,["historic building"],"Direct match"]],near:["Historical Maps","Old World & Architecture","Sacred Architecture"]},{name:"Historical Maps",refs:[["wilson-agriculture-of-the-hidatsa",15,2,["maps"],"Related passage"],["ditchfield-vanishing-england",11,1,["maps"],"Historical context"],["stein-sand-buried-ruins-of-khotan",9,36,["maps"],"Historical context"],["lockyer-dawn-of-astronomy",13,18,["maps"],"Historical context"]],near:["Historic Buildings","Historical Mysteries","Old World & Architecture"]}],"old-technologies":[{name:"Forgotten Inventions",refs:[["brewster-letters-on-natural-magic",16,99,["invention","inventors"],"Historical context"],["ellis-world-of-dreams",9,35,["inventions"],"Related passage"],["vitruvius-ten-books-on-architecture",90,7,["invention"],"Historical context"],["mackay-extraordinary-popular-delusions",7,92,["invention","inventor"],"Historical context"]],near:["Forgotten Cities","Ancient Engineering","Early Electricity"]},{name:"Ancient Engineering",refs:[["vitruvius-ten-books-on-architecture",102,10,["machines"],"Historical context"],["brewster-letters-on-natural-magic",16,125,["machines"],"Historical context"],["ditchfield-vanishing-england",2,4,["engineering"],"Historical context"]],near:["Ancient Civilizations","Ancient Astronomy","Early Electricity"]},{name:"Early Electricity",refs:[["lang-book-of-dreams-and-ghosts",9,62,["electricity"],"Historical context"],["mace-history-of-a-mouthful-of-bread",14,27,["electricity"],"Historical context"],["brewster-letters-on-natural-magic",1,10,["electricity"],"Historical context"],["ribot-psychology-of-attention",1,28,["electricity"],"Historical context"]],near:["Airships & Early Aviation","Ancient Engineering","Forgotten Inventions"]},{name:"Mechanical Automata",refs:[["brewster-letters-on-natural-magic",16,1,["automata","automaton"],"Related passage"],["brewster-letters-on-natural-magic",13,51,["automata"],"Related passage"]],near:["Ancient Engineering","Airships & Early Aviation","Forgotten Inventions"]},{name:"Airships & Early Aviation",refs:[["ditchfield-vanishing-england",0,3,["balloons"],"Related passage"],["mace-history-of-a-mouthful-of-bread",38,6,["balloons"],"Related passage"],["ellis-world-of-dreams",6,26,["aviation"],"Historical context"],["brewster-letters-on-natural-magic",18,39,["balloons"],"Historical context"]],near:["Early Electricity","Ancient Engineering","Forgotten Inventions"]}],"sun-sky":[{name:"Solar Mythology",refs:[["olcott-sun-lore-of-all-ages",3,21,["Sun-Gods","sun worship"],"Related passage"],["clodd-myths-and-dreams",9,31,["solar mythologists"],"Related passage"],["bulfinch-age-of-fable",1,29,["sun-god"],"Related passage"],["hulme-symbolism-in-christian-art",3,26,["sun god","Sun worship"],"Related passage"],["clodd-myths-and-dreams",4,3,["solar mythologers"],"Related passage"],["bulfinch-age-of-fable",1,16,["sun-god"],"Related passage"],["olcott-sun-lore-of-all-ages",4,63,["sun myth","solar myth"],"Related passage"]],near:["Mythology","Ancient Astronomy","Sun Temples"]},{name:"Sun Temples",refs:[["olcott-sun-lore-of-all-ages",7,95,["Sun temples"],"Direct match"],["lockyer-dawn-of-astronomy",17,35,["sun-temple","solar temple"],"Related passage"],["lethaby-architecture-mysticism-and-myth",3,28,["temple of the sun"],"Related passage"],["lockyer-dawn-of-astronomy",31,6,["sun temple"],"Direct match"],["lethaby-architecture-mysticism-and-myth",9,22,["Temple of the Sun","sun temple"],"Direct match"],["olcott-sun-lore-of-all-ages",7,79,["Temple of the Sun"],"Related passage"]],near:["Dream Temples","Solar Mythology","Ancient Astronomy"]},{name:"Sungazing Traditions & Beliefs",refs:[["olcott-sun-lore-of-all-ages",11,50,["Sun worship"],"Historical context"]],near:["Solar Mythology","Sun Temples","Folklore of Sleep"]},{name:"Ancient Astronomy",refs:[["lockyer-dawn-of-astronomy",30,4,["astronomical","heliacal"],"Related passage"],["clodd-myths-and-dreams",9,10,["astronomer"],"Historical context"],["lethaby-architecture-mysticism-and-myth",11,55,["astronomical"],"Historical context"],["mackay-extraordinary-popular-delusions",6,45,["astronomy"],"Historical context"]],near:["Ancient Civilizations","Solar Mythology","Ancient Engineering"]},{name:"Solstices & Equinoxes",refs:[["olcott-sun-lore-of-all-ages",12,57,["solstice","equinox"],"Related passage"],["lockyer-dawn-of-astronomy",12,60,["solstices","equinoxes"],"Related passage"],["vitruvius-ten-books-on-architecture",87,9,["solstices","equinoxes"],"Related passage"],["lockyer-dawn-of-astronomy",37,38,["solstice","equinox"],"Related passage"]],near:["Solar Mythology","Ancient Astronomy","Sun Temples"]}],"sacred-spaces":[{name:"Sacred Geometry",refs:[["olcott-sun-lore-of-all-ages",12,33,["geometrical"],"Historical context"],["hulme-symbolism-in-christian-art",3,56,["geometrical"],"Related passage"],["waite-real-history-of-the-rosicrucians",14,136,["geometry"],"Historical context"],["lockyer-dawn-of-astronomy",1,43,["geometrical"],"Historical context"],["hulme-symbolism-in-christian-art",3,82,["geometric"],"Historical context"]],near:["Sacred Architecture","Megaliths & Stone Circles","Cathedral Symbolism"]},{name:"Sacred Architecture",refs:[["lethaby-architecture-mysticism-and-myth",3,16,["Temple","sanctuary"],"Historical context"],["olcott-sun-lore-of-all-ages",11,30,["Temple","Sanctuary"],"Historical context"],["vitruvius-ten-books-on-architecture",22,20,["TEMPLE"],"Historical context"],["lockyer-dawn-of-astronomy",15,45,["temple","sanctuary"],"Historical context"]],near:["Sacred Geometry","Cathedral Symbolism","Historic Buildings"]},{name:"Cathedral Symbolism",refs:[["ellis-world-of-dreams",7,70,["cathedral"],"Related passage"],["hulme-symbolism-in-christian-art",4,30,["cathedrals"],"Related passage"],["lethaby-architecture-mysticism-and-myth",8,2,["cathedral"],"Related passage"],["hamilton-incubation",18,7,["Cathedral"],"Related passage"],["hulme-symbolism-in-christian-art",4,28,["cathedrals"],"Related passage"]],near:["Sacred Architecture","Fraternal Symbols","Sacred Geometry"]},{name:"Labyrinths",refs:[["matthews-mazes-and-labyrinths",1,5,["labyrinth","maze"],"Direct match"],["lethaby-architecture-mysticism-and-myth",8,85,["labyrinthine","maze"],"Related passage"],["lethaby-architecture-mysticism-and-myth",8,5,["labyrinths","maze"],"Direct match"],["matthews-mazes-and-labyrinths",22,24,["labyrinth","maze"],"Direct match"]],near:["Megaliths & Stone Circles","Sacred Geometry","Underground Worlds"]},{name:"Megaliths & Stone Circles",refs:[["ditchfield-vanishing-england",7,4,["megalithic","stone circles"],"Related passage"]],near:["Labyrinths","Sacred Geometry","Sacred Architecture"]}],dreams:[{name:"Dream Interpretation",refs:[["hamilton-incubation",3,44,["Interpretation of the Dreams"],"Related passage"],["ellis-world-of-dreams",7,24,["interpretation of dreams"],"Related passage"],["mackay-extraordinary-popular-delusions",6,100,["interpreting dreams"],"Related passage"],["arnold-forster-studies-in-dreams",2,7,["interpretation of dream"],"Related passage"],["ellis-world-of-dreams",7,26,["interpretation of dreams"],"Related passage"],["hamilton-incubation",3,50,["interpretation of the dream"],"Related passage"]],near:["Dream Journals","Lucid Dreaming","Dream Temples"]},{name:"Lucid Dreaming",refs:[["ellis-world-of-dreams",7,56,[],"Historical context"],["arnold-forster-studies-in-dreams",4,12,["consciously control dreaming","control dreaming"],"Historical context"],["lang-book-of-dreams-and-ghosts",1,17,["know the dreaming"],"Historical context"],["ellis-world-of-dreams",4,4,["consciousness is not a dreaming"],"Historical context"]],near:["Dream Interpretation","Dream Journals","Folklore of Sleep"]},{name:"Dream Journals",refs:[["ellis-world-of-dreams",8,37,["records similar serial dreams"],"Historical context"],["arnold-forster-studies-in-dreams",6,14,["record our dreams","dreams are unable to record"],"Related passage"],["lang-book-of-dreams-and-ghosts",2,1,["Dreams of unrecorded"],"Related passage"],["arnold-forster-studies-in-dreams",5,12,["record of a long dream","dream record"],"Historical context"]],near:["Dream Interpretation","Dream Temples","Lucid Dreaming"]},{name:"Dream Temples",refs:[["hamilton-incubation",1,22,["sleep in an Asklepieion. The temples","temple-sleep"],"Historical context"],["bulfinch-age-of-fable",34,85,["sleeping in the temple"],"Historical context"]],near:["Dream Journals","Dream Interpretation","Sun Temples"]},{name:"Folklore of Sleep",refs:[["clodd-myths-and-dreams",19,7,["sleeper lest the soul"],"Related passage"],["hamilton-incubation",1,3,["sleep the soul"],"Related passage"],["ellis-world-of-dreams",8,45,["sleep the soul"],"Historical context"],["clodd-myths-and-dreams",19,5,["sleep the soul"],"Related passage"]],near:["Dream Interpretation","Lucid Dreaming","Dream Journals"]}],"growing-crafts":[{name:"Gardening",refs:[["wilson-agriculture-of-the-hidatsa",12,11,["garden"],"Related passage"],["earle-home-life-in-colonial-days",17,52,["gardening"],"Direct match"],["matthews-mazes-and-labyrinths",13,12,["gardening","Garden"],"Direct match"],["lethaby-architecture-mysticism-and-myth",8,8,["gardening"],"Direct match"],["earle-home-life-in-colonial-days",17,31,["gardens"],"Related passage"],["matthews-mazes-and-labyrinths",16,46,["gardening","Garden"],"Direct match"],["wilson-agriculture-of-the-hidatsa",5,91,["garden"],"Related passage"]],near:["Heritage Gardening","Herbs","Seed Saving"]},{name:"Heritage Gardening",refs:[["wilson-agriculture-of-the-hidatsa",14,9,["vegetable garden"],"Historical context"]],near:["Gardening","Herbs","Seed Saving"]},{name:"Seed Saving",refs:[["wilson-agriculture-of-the-hidatsa",5,347,["seed corn"],"Historical context"]],near:["Gardening","Traditional Food Preservation","Heritage Gardening"]},{name:"Permaculture",refs:[],near:["Gardening","Heritage Gardening","Seed Saving"]},{name:"Herbs",refs:[["earle-home-life-in-colonial-days",17,43,["herbs"],"Direct match"],["mackay-extraordinary-popular-delusions",6,124,["herb"],"Direct match"],["matthews-mazes-and-labyrinths",13,10,["herbal"],"Related passage"],["clodd-myths-and-dreams",12,44,["herbs"],"Direct match"],["earle-home-life-in-colonial-days",17,42,["herbalist"],"Related passage"]],near:["Gardening","Heritage Gardening","Alchemy"]}],"body-food":[{name:"Fasting Traditions & Research",refs:[["hamilton-incubation",7,10,["fasting"],"Related passage"],["clodd-myths-and-dreams",27,3,["fasting","abstinence"],"Related passage"],["hulme-symbolism-in-christian-art",1,31,["fasting"],"Historical context"],["mace-history-of-a-mouthful-of-bread",35,23,["fasting"],"Historical context"]],near:["Traditional Food Preservation","Nutrition","Fermentation"]},{name:"Nutrition",refs:[["mace-history-of-a-mouthful-of-bread",13,19,["NUTRITION"],"Direct match"],["ribot-psychology-of-attention",4,7,["nutrition"],"Direct match"],["vitruvius-ten-books-on-architecture",73,5,["nourishment"],"Historical context"],["ribot-psychology-of-attention",3,38,["nutrition"],"Direct match"],["mace-history-of-a-mouthful-of-bread",27,41,["nutrition","nourishment"],"Direct match"]],near:["Fermentation","Traditional Food Preservation","Fasting Traditions & Research"]},{name:"Fermentation",refs:[["earle-home-life-in-colonial-days",7,32,["fermentation"],"Direct match"],["brewster-letters-on-natural-magic",18,3,["fermentation"],"Direct match"],["waite-real-history-of-the-rosicrucians",17,23,["Fermented"],"Historical context"],["vitruvius-ten-books-on-architecture",55,7,["fermentation"],"Direct match"]],near:["Nutrition","Traditional Food Preservation","Fasting Traditions & Research"]},{name:"Traditional Food Preservation",refs:[["earle-home-life-in-colonial-days",5,40,["salting"],"Historical context"]],near:["Fasting Traditions & Research","Fermentation","Nutrition"]},{name:"Sleep & Rest",refs:[["mace-history-of-a-mouthful-of-bread",20,41,["sleep"],"Historical context"]],near:["Folklore of Sleep","Nutrition"]}],"personal-growth":[{name:"Habits",refs:[["lang-book-of-dreams-and-ghosts",14,42,["habits"],"Direct match"],["ribot-psychology-of-attention",2,14,["habit"],"Direct match"]],near:["Journaling","Self-Knowledge","Philosophy"]},{name:"Self-Knowledge",refs:[["mace-history-of-a-mouthful-of-bread",6,9,["self-knowledge"],"Direct match"]],near:["Psychology","Philosophy","Journaling"]},{name:"Psychology",refs:[["clodd-myths-and-dreams",26,7,["psychologist"],"Related passage"],["ribot-psychology-of-attention",1,4,["psychology"],"Direct match"],["brewster-letters-on-natural-magic",1,6,["PSYCHOLOGY"],"Direct match"],["ellis-world-of-dreams",9,101,["psychologist"],"Related passage"]],near:["Philosophy","Journaling","Self-Knowledge"]},{name:"Philosophy",refs:[["waite-real-history-of-the-rosicrucians",2,13,["Philosophers"],"Related passage"],["vitruvius-ten-books-on-architecture",2,11,["philosophy"],"Direct match"]],near:["Psychology","Political Thought","Self-Knowledge"]},{name:"Journaling",refs:[["earle-home-life-in-colonial-days",11,6,["diary"],"Historical context"],["lang-historical-mysteries",9,27,["journal"],"Historical context"],["ellis-world-of-dreams",8,27,["journal"],"Historical context"]],near:["Dream Journals","Psychology","Habits"]}],"symbols-myth":[{name:"Symbols & Signs",refs:[["hulme-symbolism-in-christian-art",5,82,["symbol","emblem"],"Related passage"],["waite-real-history-of-the-rosicrucians",1,18,["symbolism","emblem"],"Related passage"],["olcott-sun-lore-of-all-ages",12,69,["symbol","emblems"],"Related passage"],["lethaby-architecture-mysticism-and-myth",13,35,["symbol","emblem"],"Related passage"],["olcott-sun-lore-of-all-ages",12,26,["symbol","emblematic"],"Related passage"],["hulme-symbolism-in-christian-art",9,44,["symbol","emblem"],"Related passage"]],near:["Fraternal Symbols","Scripture & Apocrypha","Mythology"]},{name:"Scripture & Apocrypha",refs:[["hulme-symbolism-in-christian-art",6,27,["apocryphal","Scripture"],"Related passage"],["clodd-myths-and-dreams",8,10,["Apocryphal"],"Historical context"],["waite-real-history-of-the-rosicrucians",6,229,["Scripture"],"Historical context"]],near:["Mythology","Symbols & Signs","Grimoires & Esoterica"]},{name:"Mythology",refs:[["bulfinch-age-of-fable",0,1,["Mythology"],"Direct match"],["lethaby-architecture-mysticism-and-myth",3,5,["mythology"],"Direct match"],["olcott-sun-lore-of-all-ages",3,20,["mythology"],"Direct match"],["lockyer-dawn-of-astronomy",0,10,["mythology"],"Direct match"],["lockyer-dawn-of-astronomy",21,84,["mythology"],"Direct match"],["bulfinch-age-of-fable",35,92,["mythological"],"Related passage"]],near:["Solar Mythology","Scripture & Apocrypha","Symbols & Signs"]},{name:"Grimoires & Esoterica",refs:[["waite-real-history-of-the-rosicrucians",10,27,["esoteric"],"Historical context"],["mackay-extraordinary-popular-delusions",4,100,["occult"],"Historical context"]],near:["Alchemy","Scripture & Apocrypha","Symbols & Signs"]},{name:"Alchemy",refs:[["waite-real-history-of-the-rosicrucians",1,31,["Alchemist"],"Related passage"],["brewster-letters-on-natural-magic",17,5,["alchemist"],"Related passage"],["brewster-letters-on-natural-magic",17,1,["alchemy"],"Direct match"],["waite-real-history-of-the-rosicrucians",9,18,["Alchemy","Alchemists"],"Direct match"]],near:["Alchemical Brotherhoods","Grimoires & Esoterica","Mythology"]}],"power-society":[{name:"Money Systems",refs:[["mackay-extraordinary-popular-delusions",1,29,["currency"],"Historical context"]],near:["Media","Political Thought","Symbols & Signs"]},{name:"Propaganda",refs:[],near:["Media","Political Thought","Mythology"]},{name:"Mind & Control",refs:[],near:["Sleep & Rest","Media","Political Thought"]},{name:"Media",refs:[["mace-history-of-a-mouthful-of-bread",20,56,["newspapers"],"Historical context"]],near:["Political Thought","Philosophy","Money Systems"]},{name:"Political Thought",refs:[["ribot-psychology-of-attention",3,47,["Political"],"Historical context"],["hulme-symbolism-in-christian-art",1,101,["political"],"Historical context"]],near:["Philosophy","Media","Psychology"]}]};ei();var Wu=`/* The reading room's own parts on archive.html: the Read tab, the stars and the Collection tab, the in-site book viewer (site/book-view.mjs), the reader's card, quote cards, and the
   reader (site/reader.mjs). Everything is nested under #archive-market so it outranks that page's blanket rules. */
#archive-market{
 --rr-paper:#fff;--rr-wash:#f7f9f2;--rr-wash2:#eaf0e1;--rr-line:#cbd3bf;--rr-line2:#aebb9c;--rr-ink:#30342b;--rr-muted:#626958;--rr-green:#3e592a;--rr-solid:#4d6936;--rr-solid-ink:#fff;--rr-gold:#a9781d;
 .rr-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 .rr-icon{flex:none;display:block}

 /* five tabs: room for all of them on a phone */
 .reading-tab{flex:1 1 0}
 .library-input-row .library-random{min-width:0;gap:8px;background:#fff;color:#3e592a;border:1px solid #94a67f;white-space:nowrap}
 .library-input-row .library-random:hover{background:#eef3e6}
 .library-random span:first-child{font-size:17px;line-height:1}
 .reader-card-open{margin:0 8px 0 14px}
 .market-utilities{display:flex;align-items:center;flex-wrap:wrap;justify-content:flex-end;gap:6px 0}
 &:is([data-reading-view=gallery],[data-reading-view=mind],[data-reading-view=saved]) :is(.reading-sidebar,.knowledge-map-link){display:none}
 &:is([data-reading-view=gallery],[data-reading-view=mind],[data-reading-view=saved]) .reading-layout{display:block}

 /* shared pieces */
 .rr{color:var(--rr-ink);font:14px/1.5 Arial,Helvetica,sans-serif}
 .rr-loading{padding:60px 0;text-align:center;color:var(--rr-muted)}
 .rr-empty{padding:56px 20px;text-align:center;border:1px dashed var(--rr-line2);background:var(--rr-wash)}
 .rr-empty h2{font:bold 19px/1.3 Arial,sans-serif;margin-bottom:6px}
 .rr-empty p{color:var(--rr-muted);margin-bottom:16px}
 .rr-btn,.rdr-cta,.rdr-ghost{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:8px 14px;border:1px solid var(--rr-line2);border-radius:3px;background:var(--rr-paper);color:var(--rr-green);font:bold 13px/1.2 Arial,sans-serif;text-decoration:none;box-shadow:none;transition:background .12s,border-color .12s}
 .rr-btn:hover{background:var(--rr-wash2);border-color:var(--rr-green)}
 .rr-btn:disabled{opacity:.45;cursor:default}
 .rr-btn-solid{background:var(--rr-solid);border-color:var(--rr-solid);color:var(--rr-solid-ink)}
 .rr-btn-solid:hover{background:#3b5427;border-color:#3b5427}
 .rr-link,.rdr-link{padding:0;border:0;background:none;text-align:left;color:var(--rr-green);font:inherit;text-decoration:underline;text-underline-offset:2px;min-height:0}
 .rr-icon-btn{display:inline-grid;place-items:center;width:36px;height:36px;padding:0;border:1px solid transparent;border-radius:3px;background:transparent;color:inherit}
 .rr-icon-btn:hover{background:#0000000f;border-color:#00000022}
 .rr-h{font:bold 16px/1.3 Arial,sans-serif;color:var(--rr-green)}
 .rr-sub{font-size:12.5px;color:var(--rr-muted)}
 .rr-eyebrow{font:bold 11px/1.4 Arial,sans-serif;letter-spacing:.09em;text-transform:uppercase;color:var(--rr-muted)}
 .rr-chip{display:inline-block;padding:2px 8px;border:1px solid var(--rr-line2);border-radius:99px;background:var(--rr-wash);font-size:11px;color:var(--rr-green);white-space:nowrap}
 .rr-chip.is-done{background:var(--rr-solid);border-color:var(--rr-solid);color:#fff}
 .rr-meter{display:block;height:4px;border-radius:9px;background:var(--rr-wash2);overflow:hidden}
 .rr-meter i{display:block;height:100%;background:var(--rr-solid)}
 mark{background:#f3de86;color:#2b2a1e;padding:0 1px;border-radius:2px}

 /* a cloth-bound cover */
 .rr-cover{--c:hsl(var(--h) 26% 27%);--c2:hsl(var(--h) 30% 20%);--gilt:hsl(calc(var(--h) + 30) 46% 82%);position:relative;display:flex;flex-direction:column;justify-content:center;gap:.5em;flex:none;aspect-ratio:2/3;width:150px;padding:.9em .8em .9em 1.05em;background:linear-gradient(90deg,var(--c2) 0 6%,var(--c) 9% 100%);color:var(--gilt);border-radius:2px 4px 4px 2px;box-shadow:inset 0 0 0 1px #ffffff1c,inset -8px 0 14px #0000002e,1px 2px 5px #0000003d;text-align:left;font-size:15px;overflow:hidden}
 .rr-cover-real{position:absolute;inset:0;z-index:1;width:100%;height:100%;object-fit:cover;border-radius:inherit;max-width:none;margin:0}
 .rr-cover::before{content:"";position:absolute;inset:6% 6% 6% 12%;border:1px solid color-mix(in srgb,var(--gilt) 55%,transparent);border-radius:1px;pointer-events:none}
 .rr-cover-title{font:bold 1em/1.14 Georgia,"Times New Roman",serif;letter-spacing:.01em;text-wrap:balance;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:5;overflow:hidden;padding-left:.35em}
 .rr-cover-rule{width:1.8em;height:1px;background:currentColor;opacity:.7;margin-left:.35em}
 .rr-cover-author{font:.62em/1.25 Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;opacity:.9;padding-left:.55em}
 .rr-cover-xs{width:34px;font-size:0;padding:0}
 .rr-cover-xs::before{inset:8% 10% 8% 18%}
 .rr-cover-s{width:64px;font-size:8px;padding:.7em .5em .7em .9em}
 .rr-cover-s .rr-cover-author{display:none}
 .rr-cover-xl{width:190px;font-size:19px}

 /* Read: the head, search, continue */
 .rr-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px 28px;flex-wrap:wrap;margin-bottom:18px}
 .rr-head h1{font:bold 30px/1.12 Arial,sans-serif;color:var(--rr-green);letter-spacing:-.01em;text-wrap:balance}
 .rr-head-copy p:not(.rr-eyebrow){margin-top:6px;color:var(--rr-muted);max-width:62ch}
 .rr-head-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
 .rr-views{display:flex;border:1px solid var(--rr-line2);border-radius:3px;overflow:hidden}
 .rr-view{min-height:38px;padding:8px 13px;border:0;border-radius:0;background:var(--rr-paper);color:var(--rr-muted);font:bold 12.5px Arial,sans-serif}
 .rr-view+.rr-view{border-left:1px solid var(--rr-line2)}
 .rr-view[aria-pressed=true]{background:var(--rr-wash2);color:var(--rr-green);box-shadow:inset 0 -2px var(--rr-solid)}
 .rr-search{padding:16px 18px 18px;border:1px solid var(--rr-line);background:var(--rr-wash);margin-bottom:26px}
 .rr-search label{display:block;font:bold 13px/1.4 Arial,sans-serif;margin-bottom:8px}
 .rr-search-row{display:flex;gap:9px}
 .rr-search input{flex:1;min-width:0;height:44px;padding:10px 13px;border:1px solid #94a67f;background:var(--rr-paper);color:var(--rr-ink);font-size:15px}
 .rr-results{margin-bottom:34px;scroll-margin-top:16px}
 .rr-results[aria-busy=true]{min-height:100vh}
 .rr-results-head{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:6px}
 .rr-results-status{font-size:12.5px;color:var(--rr-muted);margin-bottom:14px}
 .rr-result{padding:14px 0;border-top:1px solid var(--rr-line)}
 .rr-result header{display:flex;gap:11px;align-items:center;margin-bottom:8px}
 .rr-result h3{font:bold 15px/1.25 Arial,sans-serif}
 .rr-result header p{font-size:12px;color:var(--rr-muted)}
 .rr-hits{list-style:none;margin:0;padding:0;display:grid;gap:2px}
 .rr-hits button{display:grid;grid-template-columns:118px 1fr;gap:12px;width:100%;padding:8px 10px;border:0;border-radius:2px;background:none;color:inherit;text-align:left;font:14px/1.5 Georgia,serif}
 .rr-hits button:hover{background:var(--rr-wash2)}
 .rr-hit-where{font:11.5px/1.9 Arial,sans-serif;color:var(--rr-muted)}
 .rr-result>.rr-link{margin:6px 10px 0;font-size:12.5px}
 .rr-continue{margin-bottom:34px}
 .rr-continue .rr-h{margin-bottom:10px}
 .rr-continue-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;margin-top:10px}
 .rr-continue-card{position:relative;border:1px solid var(--rr-line);background:var(--rr-paper)}
 .rr-continue-card:hover{border-color:var(--rr-green)}
 .rr-continue-open{display:flex;gap:13px;align-items:center;width:100%;padding:12px 40px 12px 12px;border:0;background:none;color:inherit;text-align:left}
 .rr-continue-copy{display:grid;gap:5px;min-width:0;flex:1}
 .rr-continue-copy strong{font:bold 14px/1.25 Arial,sans-serif;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
 .rr-continue-copy>span{font-size:12px;color:var(--rr-muted)}
 .rr-continue-go{display:inline-flex;align-items:center;gap:3px;font-weight:bold;color:var(--rr-green)!important}
 .rr-continue-drop{position:absolute;top:4px;right:4px;width:30px;height:30px;color:var(--rr-muted);opacity:.7}

 /* the bookcase */
 .rr-books{margin-bottom:26px;scroll-margin-top:16px}
 .rr-case{--k:1;margin-top:12px;padding:20px 20px 0;border:1px solid #5d4630;border-radius:3px;background:linear-gradient(#3d2c1d,#32241a);box-shadow:inset 0 0 0 6px #4a3625,inset 0 0 40px #00000059}
 .rr-shelf{display:flex;align-items:flex-end;justify-content:center;gap:calc(4px*var(--k));min-height:calc(254px*var(--k));padding:14px 8px 0;border-bottom:12px solid #5a422c;box-shadow:0 12px 0 -6px #2a1d13,inset 0 -30px 30px -20px #0000004d;margin-bottom:22px}
 .rr-spine{--c:hsl(var(--h) 26% 28%);--c2:hsl(var(--h) 30% 19%);--gilt:hsl(calc(var(--h) + 30) 46% 82%);position:relative;flex:none;width:calc(var(--w)*var(--k));height:calc(var(--t)*var(--k));padding:calc(12px*var(--k)) 0 9px;border:0;border-radius:3px 3px 1px 1px;background:linear-gradient(90deg,var(--c2),var(--c) 22% 78%,var(--c2));color:var(--gilt);box-shadow:inset 0 0 0 1px #ffffff14,inset 0 9px 0 -7px var(--gilt),inset 0 -15px 0 -13px var(--gilt);display:flex;flex-direction:column;align-items:center;gap:8px;transition:transform .22s cubic-bezier(.2,.7,.2,1),filter .2s;cursor:pointer}
 .rr-spine-title{flex:1;min-height:0;writing-mode:vertical-rl;font:bold calc(13.5px*var(--k))/1.1 Georgia,serif;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-height:100%}
 .rr-spine-author{font:calc(8px*var(--k))/1 Arial,sans-serif;letter-spacing:.03em;padding:0 2px;text-transform:uppercase;opacity:.85;max-width:100%;overflow:hidden;text-overflow:clip;white-space:nowrap}
 .rr-spine-pip{position:absolute;top:-7px;left:50%;width:14px;height:20px;margin-left:-7px;background:#c8402f;color:#fff;font:bold 9px/15px Arial,sans-serif;text-align:center;clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%)}
 .rr-spine.is-done .rr-spine-pip{background:var(--rr-gold)}
 /* pulled out: the spine lifts and its cover shows above it */
 .rr-spine-face{position:absolute;left:50%;bottom:calc(100% - 46px);z-index:4;width:132px;margin-left:-66px;pointer-events:none;opacity:0;transform:translateY(14px) rotate(-3deg) scale(.9);transform-origin:center bottom;transition:opacity .16s,transform .22s cubic-bezier(.2,.7,.2,1)}
 .rr-spine-face .rr-cover{width:132px;font-size:13.5px;box-shadow:inset 0 0 0 1px #ffffff1c,inset -8px 0 14px #0000002e,0 14px 30px #000000a6}
 .rr-spine:hover .rr-spine-face,.rr-spine:focus-visible .rr-spine-face{opacity:1;transform:translateY(0) rotate(-3deg) scale(1)}
 .rr-spine:hover,.rr-spine:focus-visible{transform:translateY(-14px);z-index:3;filter:brightness(1.14)}
 .rr-spine:focus-visible{outline:2px solid #f3de86;outline-offset:2px}
 .rr-case-caption{margin-top:10px;min-height:3em;font-size:13px;line-height:1.5;color:var(--rr-muted)}
 .rr-case-caption strong{color:var(--rr-ink)}
 /* the list */
 .rr-list{list-style:none;margin:10px 0 0;padding:0;border-top:1px solid var(--rr-line)}
 .rr-list-row{display:grid;grid-template-columns:auto 1fr auto;gap:16px;align-items:center;width:100%;padding:13px 8px;border:0;border-bottom:1px solid var(--rr-line);border-radius:0;background:none;color:inherit;text-align:left}
 .rr-list-row:hover{background:var(--rr-wash)}
 .rr-list-copy{display:grid;gap:3px;min-width:0}
 .rr-list-copy strong{font:bold 15px/1.25 Arial,sans-serif;color:var(--rr-green)}
 .rr-list-by{font-size:12px;color:var(--rr-muted)}
 .rr-list-lede{font-size:13px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
 .rr-list-meta{display:grid;gap:5px;justify-items:end;font-size:12px;color:var(--rr-muted);white-space:nowrap}

 /* Today */
 .rr-today-grid{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:28px;align-items:start}
 .rr-today-page{position:relative;margin:0;padding:34px 38px 26px;border:1px solid #ddd3b8;background:#f8f3e4;color:#2b2a25;box-shadow:0 1px 0 #fff inset,0 10px 26px -18px #3a2f1466}
 .rr-today-cover{position:absolute;top:-10px;right:26px;transform:rotate(3deg)}
 .rr-today-page blockquote{margin:0;padding:0 84px 0 0;border:0;font:18px/1.72 Georgia,"Iowan Old Style","Times New Roman",serif}
 .rr-today-text p+p{margin-top:1em}
 .rr-today-text p:first-child::first-letter{float:left;font-size:3.3em;line-height:.84;padding:.06em .06em 0 0;color:#4c692f;font-weight:bold}
 .rr-today-page figcaption{margin-top:20px;padding-top:14px;border-top:1px solid #ddd3b8;font-size:13px;color:#6d6a5c}
 .rr-today-page figcaption strong{color:#2b2a25}
 .rr-today-actions{display:flex;gap:9px;flex-wrap:wrap;margin-top:16px}
 .rr-today-side{display:grid;gap:14px}
 .rr-side-card{padding:14px 16px;border:1px solid var(--rr-line);background:var(--rr-wash);display:grid;gap:8px;font-size:13.5px;line-height:1.55}
 .rr-side-card h2{display:flex;align-items:center;gap:6px;font:bold 12px/1.3 Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--rr-green)}
 .rr-side-quiet{background:none;border-style:dashed;justify-items:start}
 .rr-then-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
 .rr-said{padding:8px 0;border-top:1px solid var(--rr-line)}
 .rr-said:first-child{border-top:0;padding-top:0}
 .rr-said strong{font-size:12px;color:var(--rr-green)}
 .rr-say{display:grid;gap:8px}
 .rr-say textarea,.rr-say input{width:100%;padding:9px 10px;border:1px solid var(--rr-line2);background:var(--rr-paper);color:var(--rr-ink);font-size:14px;line-height:1.45;resize:vertical}
 .rr-say-row{display:grid;gap:8px}
 .rr-say input{height:40px}
 .rr-say .rr-sub:empty{display:none}

 /* dialogs, toast */
 .rr-dialog{width:min(720px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;border:1px solid var(--rr-line2);border-radius:4px;background:var(--rr-paper);color:var(--rr-ink);box-shadow:0 24px 70px #0000005c;overflow:auto;font:14px/1.5 Arial,Helvetica,sans-serif}
 .rr-dialog::backdrop{background:#10150cb8}
 .rr-dialog-head{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:10px 10px 10px 18px;border-bottom:1px solid var(--rr-line);background:var(--rr-wash)}
 .rr-dialog-head h2{font:bold 15px/1.3 Arial,sans-serif;color:var(--rr-green)}
 .rr-dialog-body{padding:20px}
 .rr-dialog h3{font:bold 12px/1.3 Arial,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--rr-muted);margin-bottom:8px}
 .rr-toast{position:fixed;left:50%;bottom:26px;z-index:9500;display:flex;align-items:center;gap:14px;max-width:min(520px,calc(100vw - 28px));padding:11px 16px;border-radius:4px;background:#22291c;color:#f1f4ea;font:13.5px/1.4 Arial,sans-serif;box-shadow:0 10px 30px #00000059;transform:translate(-50%,30px);opacity:0;pointer-events:none;transition:transform .22s,opacity .22s}
 .rr-toast.is-on{transform:translate(-50%,0);opacity:1;pointer-events:auto}
 .rr-toast button{padding:0;border:0;background:none;color:#cfe5b4;font-weight:bold;text-decoration:underline}

 /* the reader's card */
 .rr-card-dialog{width:min(560px,calc(100vw - 24px))}
 .rr-card-dialog .rr-dialog-body{display:grid;gap:20px}
 .rr-card{position:relative;padding:18px 20px 16px;border:1px solid #c9bd98;border-radius:8px;background:repeating-linear-gradient(#f6efd8 0 27px,#e6dcbc 27px 28px);color:#3a3423;box-shadow:0 2px 0 #fff inset,0 8px 20px -12px #3a2f1480;display:grid;gap:12px}
 .rr-card::after{content:"";position:absolute;top:14px;right:18px;width:44px;height:44px;background:url(/assets/favicon-smooth-512.png) center/contain no-repeat;opacity:.9}
 .rr-card-top{display:grid;gap:2px;padding-right:56px}
 .rr-card-top span{font:bold 10px/1.4 Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#7a6f4d}
 .rr-card-top strong{font:bold 22px/1.1 Georgia,serif;color:#8a2d1c}
 .rr-card-name{display:grid;gap:2px}
 .rr-card-name span,.rr-card-facts dt{font:bold 10px/1.4 Arial,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#7a6f4d}
 .rr-card-name input{width:100%;height:40px;padding:4px 2px;border:0;border-bottom:1.5px solid #8b7f5a;border-radius:0;background:transparent;color:#26241f;font:22px/1.2 "Special Elite","Courier New",monospace}
 .rr-card-name input::placeholder{color:#a3987a}
 .rr-card-facts{display:flex;gap:10px 26px;flex-wrap:wrap;margin:0}
 .rr-card-facts dd{margin:0;font:15px/1.4 "Courier New",monospace;color:#26241f}
 .rr-card-circle{display:block;padding-top:10px;border-top:1px dashed #b9ad88;font-size:12.5px;line-height:1.5;color:#4b452f}
 .rr-card-circle a,.rr-card-circle .rr-link{color:#3e592a}
 .rr-dot{display:inline-block;width:9px;height:9px;margin-right:7px;border-radius:50%;border:1.5px solid #8b7f5a;vertical-align:baseline}
 .rr-dot.is-on{background:#5b8f3a;border-color:#3e6b25}
 .rr-card-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;margin:0;border:1px solid var(--rr-line);background:var(--rr-line)}
 .rr-card-stats div{display:flex;flex-direction:column-reverse;gap:1px;padding:11px 12px;background:var(--rr-paper)}
 .rr-card-stats dd{margin:0;font:bold 24px/1 Arial,sans-serif;color:var(--rr-green)}
 .rr-card-stats dt{font-size:11.5px;color:var(--rr-muted)}
 .rr-stamps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
 .rr-stamps li{display:grid;gap:2px;padding:9px 10px;border:1.5px dashed var(--rr-line2);border-radius:5px;color:var(--rr-muted)}
 .rr-stamps li strong{font:bold 12.5px/1.2 Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase}
 .rr-stamps li span{font-size:11px;line-height:1.3}
 .rr-stamps li.is-on{border:1.5px solid #8a2d1c;color:#8a2d1c;opacity:1;transform:rotate(-1.2deg);background:#8a2d1c0d}
 .rr-stamps li.is-on:nth-child(even){transform:rotate(1deg)}
 .rr-desk{list-style:none;margin:0;padding:0}
 .rr-desk li{display:flex;justify-content:space-between;gap:12px;padding:7px 0;border-top:1px solid var(--rr-line);font-size:13px}
 .rr-desk li span{color:var(--rr-muted);white-space:nowrap;font-size:12px}
 .rr-card-foot{font-size:12px;color:var(--rr-muted)}

 /* quote cards */
 .qc{width:min(860px,calc(100vw - 24px))}
 .qc .rr-dialog-body{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:22px;align-items:start}
 .qc-stage{display:grid;place-items:center;padding:16px;background:#e8e4d9;border:1px solid var(--rr-line);min-height:320px}
 .qc-canvas{display:block;max-width:100%;max-height:min(62vh,560px);width:auto;height:auto;box-shadow:0 8px 24px -10px #00000080}
 .qc-stage[data-mode=wear] .qc-canvas{box-shadow:none}
 .qc-controls{display:grid;gap:16px}
 .qc-modes{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--rr-line2);border-radius:3px;overflow:hidden}
 .qc-mode{min-height:40px;padding:8px 6px;border:0;border-radius:0;background:var(--rr-paper);color:var(--rr-muted);font:bold 12.5px Arial,sans-serif}
 .qc-mode+.qc-mode{border-left:1px solid var(--rr-line2)}
 .qc-mode[aria-selected=true]{background:var(--rr-wash2);color:var(--rr-green);box-shadow:inset 0 -2px var(--rr-solid)}
 .qc-options{display:flex;gap:6px;flex-wrap:wrap}
 .qc-option{min-height:36px;padding:6px 11px;border:1px solid var(--rr-line2);border-radius:99px;background:var(--rr-paper);color:var(--rr-ink);font-size:12.5px}
 .qc-option[data-swatch]::before{content:"";display:inline-block;width:12px;height:12px;margin-right:6px;border-radius:50%;background:var(--swatch);border:1px solid #0006;vertical-align:-1px}
 .qc-option[aria-checked=true]{border-color:var(--rr-solid);background:var(--rr-solid);color:#fff}
 .qc-actions{display:grid;gap:8px;padding-top:4px}
 .qc-help{font-size:12.5px;color:var(--rr-muted)}

 /* ================= the reader ================= */
 .rdr{--bg:#f6f1e4;--panel:#fbf8ef;--ink:#2b2a25;--soft:#6f6b5d;--line:#ddd5c0;--accent:#4c692f;--accent-ink:#fff;--hl:#f6df7c;--hl-ink:#2b2a25;--say:#cfe3b5;--face:Georgia,"Iowan Old Style","Palatino Linotype","Times New Roman",serif;--ui:Arial,Helvetica,sans-serif;
  position:fixed;inset:0;z-index:9000;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);background:var(--bg);color:var(--ink);font:14px/1.45 var(--ui)}
 .rdr[data-look=night]{--bg:#14170f;--panel:#1b2015;--ink:#d9dcca;--soft:#98a089;--line:#2f3727;--accent:#a5c581;--accent-ink:#141a0e;--hl:#6f5d14;--hl-ink:#fff6cf;--say:#34472a;color-scheme:dark}
 .rdr[data-look=typewriter]{--bg:#efe9dc;--panel:#f6f1e6;--ink:#26241f;--soft:#6b665b;--line:#d3cab6;--accent:#8a2d1c;--hl:#f0cf8e;--say:#e9c9bd;--face:"Special Elite","Courier New",Courier,monospace;--ui:"Special Elite","Courier New",monospace}
 .rdr[data-look=bitmap]{--bg:#fff;--panel:#fff;--ink:#000;--soft:#000;--line:#000;--accent:#000;--hl:#000;--hl-ink:#fff;--say:#000;--face:"VT323","Courier New",monospace;--ui:"VT323","Courier New",monospace;font-size:18px}
 .rdr ::selection{background:var(--hl);color:var(--hl-ink)}
 .rdr :focus-visible{outline:2px solid var(--accent);outline-offset:2px}
 .rdr-bar{position:relative;display:flex;align-items:center;gap:6px 12px;padding:8px 14px;border-bottom:1px solid var(--line);background:var(--panel);min-height:54px}
 .rdr-where{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;flex:1;justify-items:start;line-height:1.25}
 .rdr-title{font:bold 14px/1.25 var(--ui);max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 .rdr-chapter{display:inline-flex;align-items:center;gap:4px;max-width:100%;min-height:24px;padding:0;border:0;background:none;color:var(--soft);font:12.5px/1.3 var(--ui);text-align:left}
 .rdr-chapter span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 .rdr-chapter:hover{color:var(--accent)}
 .rdr-tools{display:flex;gap:2px;flex:none}
 .rdr-tool{display:inline-flex;align-items:center;gap:7px;min-width:40px;min-height:40px;padding:8px 10px;border:1px solid transparent;border-radius:3px;background:none;color:var(--ink);font:bold 12.5px/1 var(--ui)}
 .rdr-tool:hover,.rdr-tool[aria-pressed=true]{background:color-mix(in srgb,var(--accent) 13%,transparent);color:var(--accent)}
 .rdr-tool[aria-pressed=true] .rr-icon path{fill:currentColor}
 .rdr-tool:disabled{opacity:.35}
 .rdr-back{padding-left:6px}
 .rdr-progress{position:absolute;left:0;right:0;bottom:-1px;height:3px;background:transparent}
 .rdr-progress i{display:block;height:100%;width:0;background:var(--accent);transition:width .2s}
 .rdr-scroll{overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
 .rdr-page:focus-visible{outline:0}
 .rdr-page{font-size:var(--rdr-size,19px);width:min(100%,34em);margin:0 auto;padding:2.6em 22px 9em;outline:0}
 .rdr[data-look=bitmap] .rdr-page{font-size:calc(var(--rdr-size,19px)*1.22)}
 .rdr-loading{padding:20vh 0;text-align:center;color:var(--soft);font-family:var(--ui);font-size:15px}
 .rdr-empty{padding:16vh 0;text-align:center;font-family:var(--ui)}
 .rdr-empty h1{font:bold 22px/1.3 var(--ui);margin-bottom:8px}
 .rdr-empty p{font-size:15px;color:var(--soft);margin-bottom:18px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
 .rdr-eyebrow{font:bold 11.5px/1.4 var(--ui);letter-spacing:.1em;text-transform:uppercase;color:var(--soft)}
 .rdr-facts,.rdr-fine{font:13px/1.5 var(--ui);color:var(--soft)}
 .rdr-cta{background:var(--accent);border-color:var(--accent);color:var(--accent-ink);font-family:var(--ui)}
 .rdr-cta:hover{filter:brightness(1.1)}
 .rdr-cta:disabled{opacity:.5}
 .rdr-ghost{background:transparent;border-color:var(--line);color:var(--ink);font-family:var(--ui)}
 .rdr-ghost:hover{border-color:var(--accent);color:var(--accent)}
 .rdr-ghost:disabled{opacity:.4}
 .rdr-link{color:var(--accent)}
 .rdr-wide{width:100%;margin-bottom:10px}
 /* cover page */
 .rdr-cover-head{display:flex;gap:1.8em;align-items:flex-start;margin-bottom:2.2em}
 .rdr-cover-copy{display:grid;gap:.55em;min-width:0}
 .rdr-cover-copy h1{font:bold 1.72em/1.12 var(--face);text-wrap:balance}
 .rdr-byline{font:1em/1.3 var(--face);color:var(--soft)}
 .rdr-lede{font:1.02em/1.55 var(--face)}
 .rdr-actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:.4em}
 .rdr-about{margin-bottom:2em}
 .rdr-about h2,.rdr-contents h2{font:bold 12px/1.3 var(--ui);letter-spacing:.09em;text-transform:uppercase;color:var(--soft);margin-bottom:.8em}
 .rdr-about>p{font:.92em/1.65 var(--face)}
 .rdr-about .rdr-note{margin-bottom:8px}
 .rdr-toc{list-style:none;margin:0;padding:0;border-top:1px solid var(--line)}
 .rdr-toc button{display:grid;grid-template-columns:2.2em 1fr auto;gap:10px;align-items:baseline;width:100%;padding:10px 6px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:none;color:var(--ink);text-align:left;font:15px/1.35 var(--face)}
 .rdr-toc button:hover{background:color-mix(in srgb,var(--accent) 9%,transparent)}
 .rdr-toc-n{font:12px/1.6 var(--ui);color:var(--soft);text-align:right}
 .rdr-toc-m{font:11.5px/1.6 var(--ui);color:var(--soft);white-space:nowrap}
 .rdr-toc .is-done .rdr-toc-n{color:var(--accent);font-weight:bold}
 .rdr-toc .is-here button{background:color-mix(in srgb,var(--accent) 13%,transparent);font-weight:bold;box-shadow:inset 3px 0 var(--accent)}
 .rdr-source{display:flex;gap:8px 22px;flex-wrap:wrap;margin-top:1.6em;font:13.5px/1.5 var(--ui)}
 .rdr-source a{color:var(--accent)}
 .rdr-page>.rdr-fine{margin-top:.8em}
 /* the text */
 .rdr-chapter-head{margin-bottom:2.2em;text-align:center;display:grid;gap:.5em}
 .rdr-chapter-head h1{font:bold 1.5em/1.18 var(--face);text-wrap:balance}
 .rdr-h{font:bold 1.02em/1.3 var(--face);letter-spacing:.05em;text-align:center;margin:2em 0 1.1em;text-wrap:balance}
 .rdr-blk{position:relative;margin-bottom:1.05em;scroll-margin-top:90px}
 .rdr-blk>p{font:1em/1.72 var(--face);overflow-wrap:break-word}
 .rdr-pg{display:flex;align-items:center;gap:10px;margin:0 0 .7em;font:11px/1.5 var(--ui);letter-spacing:.04em;color:var(--soft);user-select:none}
 .rdr-pg::before,.rdr-pg::after{content:"";flex:1;height:1px;background:var(--line)}
 .rdr-gut{position:absolute;right:-6px;top:-16px;z-index:2;display:none;place-items:center;width:34px;height:34px;padding:0;border:1px solid var(--line);border-radius:50%;background:var(--panel);color:var(--accent);box-shadow:0 2px 8px #0000002e}
 .rdr-blk.is-picked>.rdr-gut,.rdr-gut:focus-visible{display:grid}
 .rdr-blk.is-picked>p{background:color-mix(in srgb,var(--accent) 8%,transparent);box-shadow:0 0 0 6px color-mix(in srgb,var(--accent) 8%,transparent);border-radius:2px}
 .rdr-blk.is-flash>p{animation:rdr-flash 1.8s ease-out}
 .rdr-blk.is-said>p{box-shadow:-12px 0 0 -9px var(--accent)}
 .rdr-foot{margin:2em 0;padding:10px 14px;border:1px solid var(--line);font:.8em/1.55 var(--face);color:var(--soft)}
 .rdr-foot summary{font:bold 12.5px/1.6 var(--ui);cursor:pointer}
 .rdr-foot ol{margin:8px 0 0;padding-left:1.4em;display:grid;gap:5px}
 /* notes beside the text */
 .rdr-notes{display:grid;gap:6px;margin-bottom:.5em;font-family:var(--ui)}
 .rdr-notes:empty{display:none}
 .rdr-note{border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:2px;background:var(--panel);font:13px/1.5 var(--ui)}
 .rdr-note summary{display:flex;gap:4px 8px;align-items:baseline;flex-wrap:wrap;padding:7px 10px;cursor:pointer;list-style:none}
 .rdr-note summary::-webkit-details-marker{display:none}
 .rdr-note-kind{display:inline-flex;align-items:center;gap:4px;font:bold 10.5px/1.5 var(--ui);letter-spacing:.08em;text-transform:uppercase;color:var(--accent);white-space:nowrap}
 .rdr-note-title{font-weight:bold}
 .rdr-note-body{padding:0 10px 9px;display:grid;gap:6px;color:var(--ink)}
 .rdr-note-quote{font:italic 12.5px/1.5 var(--face);color:var(--soft)}
 .rdr-note-src{font-size:11.5px;color:var(--soft)}
 .rdr-note-src a{color:var(--accent)}
 .rdr-note-reader,.rdr-note-mine{border-left-color:#8a2d1c}
 .rdr-note-reader .rdr-note-kind,.rdr-note-mine .rdr-note-kind{color:#8a2d1c}
 .rdr[data-look=night] :is(.rdr-note-reader,.rdr-note-mine) .rdr-note-kind{color:#f0a493}
 .rdr[data-look=bitmap] .rdr-note{border:2px solid #000;font-size:16px}
 .rdr[data-look=bitmap] .rdr-note-kind{color:#000!important;font-size:14px}
 /* the end of a chapter */
 .rdr-end{margin-top:3.4em;font-family:var(--ui)}
 .rdr-end-mark{text-align:center;font-size:1.5em;color:var(--soft);margin-bottom:1.2em}
 .rdr-turn{display:flex;justify-content:space-between;align-items:stretch;gap:12px;flex-wrap:wrap}
 .rdr-turn .rdr-ghost{max-width:46%;text-align:left}
 .rdr-turn .rdr-btn-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .rdr-next{flex:1;justify-content:space-between;min-height:58px;padding:10px 14px 10px 18px;text-align:left;font-size:15px}
 .rdr-next span{display:grid;gap:2px;min-width:0}
 .rdr-next small{font:bold 10.5px/1.4 var(--ui);letter-spacing:.09em;text-transform:uppercase;opacity:.85}
 .rdr-finished{display:flex;align-items:center;gap:6px;font:bold 15px/1.3 var(--ui);color:var(--accent)}
 /* the passage toolbar and the note box */
 .rdr-sel{position:absolute;z-index:6;display:flex;padding:4px;border-radius:5px;background:#22291c;box-shadow:0 8px 24px #00000059}
 .rdr-sel-btn{display:inline-flex;align-items:center;gap:6px;min-height:38px;padding:6px 11px;border:0;border-radius:3px;background:none;color:#f1f4ea;font:bold 12.5px/1 Arial,sans-serif;white-space:nowrap}
 .rdr-sel-btn:hover,.rdr-sel-btn:focus-visible{background:#ffffff24}
 .rdr-pop{position:absolute;z-index:7;width:min(380px,calc(100vw - 16px));display:grid;gap:10px;padding:14px;border:1px solid var(--line);border-radius:5px;background:var(--panel);color:var(--ink);box-shadow:0 14px 40px #00000052;font-family:var(--ui)}
 .rdr-pop-quote{font:italic 13px/1.5 var(--face);color:var(--soft);max-height:5.4em;overflow:hidden}
 .rdr-pop textarea,.rdr-pop input[type=text],.rdr-drawer input[type=search]{width:100%;padding:9px 10px;border:1px solid var(--line);border-radius:3px;background:var(--bg);color:var(--ink);font:15px/1.45 var(--ui);resize:vertical}
 .rdr-pop-share{display:grid;grid-template-columns:auto 1fr;gap:9px;align-items:start;font-size:12.5px;line-height:1.45;color:var(--soft);cursor:pointer}
 .rdr-pop-share input{width:18px;height:18px;margin:1px 0 0;accent-color:var(--accent)}
 .rdr-pop-share strong{color:var(--ink);display:block}
 .rdr-pop-name{display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center;font-size:12.5px;color:var(--soft)}
 .rdr-pop-status{font-size:12.5px;color:#8a2d1c}
 .rdr-pop-status:empty{display:none}
 .rdr-pop-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}
 /* the side panel */
 .rdr-drawer{position:absolute;top:54px;right:0;bottom:0;z-index:5;width:min(380px,100vw);display:grid;grid-template-rows:auto minmax(0,1fr);border-left:1px solid var(--line);background:var(--panel);box-shadow:-18px 0 40px -24px #00000066}
 .rdr-drawer>header{display:flex;justify-content:space-between;align-items:center;padding:8px 8px 8px 16px;border-bottom:1px solid var(--line)}
 .rdr-drawer h2{font:bold 14px/1.3 var(--ui)}
 .rdr-drawer-body{overflow-y:auto;padding:14px 16px 28px;overscroll-behavior:contain}
 .rdr-drawer h3{font:bold 11.5px/1.3 var(--ui);letter-spacing:.09em;text-transform:uppercase;color:var(--soft);margin:18px 0 8px}
 .rdr-drawer h3:first-child{margin-top:2px}
 .rdr-drawer .rdr-toc button{font-size:14px;padding:9px 6px}
 .rdr-drawer .rdr-fine{margin-top:10px}
 .rdr-hits,.rdr-marks{list-style:none;margin:10px 0 0;padding:0}
 .rdr-hits button,.rdr-mark-go{display:grid;gap:3px;width:100%;padding:9px 6px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:none;color:var(--ink);text-align:left;font:13.5px/1.5 var(--face)}
 .rdr-hits button:hover,.rdr-mark-go:hover{background:color-mix(in srgb,var(--accent) 9%,transparent)}
 .rdr-hit-where{font:bold 11px/1.4 var(--ui);color:var(--soft)}
 .rdr-marks li{display:grid;grid-template-columns:1fr auto;align-items:start}
 .rdr-marks .rr-icon-btn{margin-top:6px;color:var(--soft)}
 .rdr-mark-q{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;background:linear-gradient(transparent 55%,color-mix(in srgb,var(--hl) 70%,transparent) 55%)}
 .rdr-mark-note{display:block;margin-top:4px;font:12.5px/1.45 var(--ui);color:var(--soft)}
 .rdr-looks{display:grid;grid-template-columns:1fr 1fr;gap:8px}
 .rdr-look{display:grid;gap:6px;justify-items:center;padding:10px 6px 8px;border:1px solid var(--line);border-radius:4px;background:none;color:var(--ink);font:12.5px/1.2 var(--ui)}
 .rdr-look-swatch{display:grid;place-items:center;width:100%;height:52px;border:1px solid #0000002e;border-radius:3px;font-size:22px}
 .rdr-look[data-look=paper] .rdr-look-swatch{background:#f6f1e4;color:#2b2a25;font-family:Georgia,serif}
 .rdr-look[data-look=night] .rdr-look-swatch{background:#14170f;color:#d9dcca;font-family:Georgia,serif}
 .rdr-look[data-look=typewriter] .rdr-look-swatch{background:#efe9dc;color:#26241f;font-family:"Special Elite","Courier New",monospace}
 .rdr-look[data-look=bitmap] .rdr-look-swatch{background:#fff;color:#000;font-family:"VT323","Courier New",monospace;border:2px solid #000;border-radius:0}
 .rdr-look[aria-checked=true]{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent);font-weight:bold}
 .rdr-sizes{display:grid;grid-template-columns:1fr auto 1fr;gap:10px;align-items:center;font:13px var(--ui);color:var(--soft)}
 /* read aloud */
 .rdr-player{position:absolute;left:50%;bottom:18px;z-index:4;transform:translateX(-50%);display:flex;align-items:center;gap:4px;max-width:calc(100vw - 20px);padding:6px 8px;border-radius:99px;background:#22291c;color:#f1f4ea;box-shadow:0 10px 30px #00000066;font-family:Arial,sans-serif}
 .rdr-player-btn,.rdr-player-rate{display:grid;place-items:center;min-width:40px;height:40px;padding:0 8px;border:0;border-radius:99px;background:none;color:inherit;font:bold 13px Arial,sans-serif}
 .rdr-player-btn:hover,.rdr-player-rate:hover{background:#ffffff24}
 .rdr-player-btn:first-child{background:#cfe5b4;color:#1d2616}
 .rdr-player-what{display:grid;padding:0 8px;min-width:0;line-height:1.25}
 .rdr-player-what strong{font-size:12.5px}
 .rdr-player-what span{font-size:11.5px;opacity:.75;max-width:170px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 .rdr.is-listening .rdr-page{padding-bottom:12em}
 /* bitmap: hard edges everywhere */
 .rdr[data-look=bitmap] :is(.rdr-bar,.rdr-drawer,.rdr-drawer>header){border-color:#000;border-width:2px}
 .rdr[data-look=bitmap] :is(.rdr-cta,.rdr-ghost,.rdr-tool,.rdr-foot,.rdr-look,.rdr-pop){border-radius:0;border:2px solid #000}
 .rdr[data-look=bitmap] .rdr-tool{border-color:transparent}
 .rdr[data-look=bitmap] .rdr-tool:hover,.rdr[data-look=bitmap] .rdr-tool[aria-pressed=true]{background:#000;color:#fff}
 .rdr[data-look=bitmap] .rdr-progress{background:none}
 .rdr[data-look=bitmap] .rdr-progress i{background:#000;height:5px}
 .rdr[data-look=bitmap] :is(.rdr-eyebrow,.rdr-facts,.rdr-fine,.rdr-toc-m,.rdr-toc-n,.rdr-hit-where){font-size:15px;letter-spacing:.04em}
 .rdr[data-look=bitmap] .rdr-blk>p{line-height:1.42}
 .rdr[data-look=typewriter] .rdr-blk>p{line-height:1.78}
 .rdr[data-look=typewriter] .rdr-page{background:linear-gradient(90deg,transparent 0 21px,#c98f8244 21px 22px,transparent 22px)}

 @media(min-width:1180px){
  .rdr-page:not([data-kind=cover]){width:min(100%,calc(34em + 330px));padding-right:330px}
  .rdr-chapter-head,.rdr-end{width:100%}
  .rdr-notes{float:right;clear:right;width:270px;margin:0 -310px 12px 0}
  .rdr-note{box-shadow:0 1px 0 #0000000a}
  .rdr-pg{display:block;position:absolute;right:100%;top:.55em;margin:0 14px 0 0;white-space:nowrap}
  .rdr-pg::before,.rdr-pg::after{display:none}
  .rdr-gut{right:auto;left:-44px;top:1.4em;display:grid;opacity:0;box-shadow:none;transition:opacity .12s}
  .rdr-blk:hover>.rdr-gut,.rdr-gut:focus-visible{opacity:1}
  .rdr.has-drawer .rdr-scroll{padding-right:380px}
  .rdr.has-drawer .rdr-page:not([data-kind=cover]){width:min(100%,34em);padding-right:22px}
  .rdr.has-drawer .rdr-notes{float:none;width:auto;margin:0 0 .5em}
 }
 @media(max-width:900px){
  .rdr-drawer{top:auto;left:0;width:100%;max-height:78dvh;border-left:0;border-top:1px solid var(--line);border-radius:12px 12px 0 0;box-shadow:0 -18px 50px #00000059}
  .rr-today-grid{grid-template-columns:1fr}
  .qc .rr-dialog-body{grid-template-columns:1fr}
  .qc-canvas{max-height:44vh}
  .qc-stage{min-height:0}
 }
 @media(max-width:700px){
  .reading-tab{padding:11px 4px;align-items:center;text-align:center}
  .reading-tab strong{font-size:14px}
  .reading-tab span{display:none}
  .library-input-row{flex-wrap:wrap}
  .library-input-row .library-random{flex:1 1 100%;min-height:42px}
  .reader-card-open{margin-right:6px}
  .rr-head h1{font-size:25px}
  .rr-search-row{flex-wrap:wrap}
  .rr-search-row .rr-btn{flex:1 1 100%}
  .rr-hits button{grid-template-columns:1fr;gap:2px}
  .rr-case{padding:12px 8px 0}
  .rr-shelf{min-height:236px;gap:3px;padding:10px 2px 0}
  .rr-spine:hover,.rr-spine:focus-visible{transform:translateY(-8px)}
  .rr-spine-face{display:none}
   .rr-list-row{grid-template-columns:auto 1fr;gap:12px}
  .rr-list-meta{grid-column:2;justify-items:start;display:flex;gap:10px;align-items:center}
  .rr-today-page{padding:24px 20px 20px}
  .rr-today-page blockquote{padding-right:0;font-size:17px}
  .rr-today-cover{display:none}
  .rr-say-row{grid-template-columns:1fr}
  .rr-card-stats{grid-template-columns:repeat(2,1fr)}
  .rr-stamps{grid-template-columns:repeat(2,1fr)}
  .rr-dialog-body{padding:16px}
  .rdr-bar{padding:6px 6px;gap:2px 4px}
  .rdr-back .rr-btn-label,.rdr-tool .rr-btn-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .rdr-tool{padding:8px;justify-content:center}
  .rdr-page{padding:1.8em 20px 9em}
  .rdr-cover-head{flex-direction:column;gap:1.2em}
  .rdr-cover-head .rr-cover-xl{width:130px;font-size:13.5px}
  .rdr-turn{flex-direction:column-reverse}
  .rdr-turn .rdr-ghost{max-width:none}
  .rdr-sel-btn{padding:6px 9px}
  .rdr-sel-btn .rr-icon{display:none}
  .rdr-player-what span{max-width:96px}
 }
 @media(prefers-reduced-motion:reduce){
  .rr-spine,.rr-toast,.rdr-progress i{transition:none}
  .rr-spine:hover,.rr-spine:focus-visible{transform:translateY(-6px)}
  .rdr-blk.is-flash>p{animation:none;outline:2px solid var(--accent);outline-offset:4px}
 }
}
html.rdr-open{overflow:hidden}
@keyframes rdr-flash{0%,40%{background:color-mix(in srgb,#f6df7c 75%,transparent);box-shadow:0 0 0 6px color-mix(in srgb,#f6df7c 75%,transparent)}100%{background:transparent;box-shadow:0 0 0 6px transparent}}
::highlight(rdr-hl){background-color:#f6df7c;color:#2b2a25}
::highlight(rdr-find){background-color:#ffb46b;color:#2b2a25}
::highlight(rdr-say){background-color:#cfe3b5;color:#1d2616}
/* night: the page's own night mode carries into the tabs and dialogs */
html[data-archive-theme=night] #archive-market{--rr-paper:#141912;--rr-wash:#192115;--rr-wash2:#263220;--rr-line:#364530;--rr-line2:#4c6040;--rr-ink:#dfe5d3;--rr-muted:#a4af98;--rr-green:#b4d291;--rr-solid:#5d7c40;--rr-solid-ink:#fff}
html[data-archive-theme=night] #archive-market .library-input-row .library-random{background:#192115;color:#b4d291;border-color:#4c6040}
html[data-archive-theme=night] #archive-market .rr-btn-solid:hover{background:#6c8e4c;border-color:#6c8e4c}
html[data-archive-theme=night] #archive-market .rr-icon-btn:hover{background:#ffffff14;border-color:#ffffff2e}
html[data-archive-theme=night] #archive-market .rr-today-page{background:#1c2117;border-color:#3a4530;color:#dfe2d0;box-shadow:none}
html[data-archive-theme=night] #archive-market .rr-today-page figcaption{border-color:#3a4530;color:#a4af98}
html[data-archive-theme=night] #archive-market .rr-today-page figcaption strong{color:#dfe2d0}
html[data-archive-theme=night] #archive-market .rr-today-text p:first-child::first-letter{color:#b4d291}
html[data-archive-theme=night] #archive-market .qc-stage{background:#0f130c}
html[data-archive-theme=night] #archive-market .rr-stamps li.is-on{border-color:#f0a493;color:#f0a493;background:#f0a4931a}

/* Stars, the Collection tab and the in-site book viewer (site/book-view.mjs). */
#archive-market{
 .market-book-item{position:relative;display:flex;min-width:0}
 .market-cover{position:relative}
 .rr-badge{position:absolute;left:6px;bottom:6px;z-index:1;padding:3px 8px;border-radius:2px;font:bold 11px/1.4 Arial,sans-serif;letter-spacing:.02em;white-space:nowrap;background:#d6dc6c;color:#10120f;box-shadow:0 1px 3px #0000008c}
 .rr-badge[data-state=preview]{background:#e3b23c}
 .rr-badge[data-state=borrow]{background:#23261f;color:#e9c46a;box-shadow:inset 0 0 0 1px #8a7434,0 1px 3px #0000008c}
 .rr-badge[data-state=catalog]{background:#23261f;color:#c5c8b6;box-shadow:inset 0 0 0 1px #5a6150,0 1px 3px #0000008c}
 .market-book-item>.market-book{flex:1;cursor:pointer}
 .rr-star{position:absolute;top:5px;right:5px;z-index:1;display:inline-grid;place-items:center;width:40px;height:40px;min-width:0;padding:0;border:1px solid #c9d1bd;border-radius:50%;background:rgba(255,255,255,.94);color:#5d6a4f;box-shadow:0 1px 3px rgba(40,50,30,.16);cursor:pointer;transition:transform .12s,background .12s,color .12s}
 .rr-star:hover{background:#fff;color:#8a6212;border-color:#c9a24a;transform:scale(1.07)}
 .rr-star:focus-visible{outline:3px solid #2f6fbd;outline-offset:2px}
 .rr-star[aria-pressed=true]{color:#8a6212;border-color:#c9a24a;background:#fff8e4}
 .rr-star[aria-pressed=true] .rr-icon path{fill:#e3b23c}
 .rr-star-wide{position:static;display:inline-flex;gap:7px;width:auto;height:40px;padding:0 14px;border-radius:3px;box-shadow:none;font:bold 13px/1 Arial,sans-serif}
 .rr-list-item{display:flex;align-items:center;gap:4px;border-bottom:1px solid var(--rr-line)}
 .rr-list-item .rr-star{position:static;flex:none;box-shadow:none;border-color:transparent;background:transparent}
 .rr-list-item .rr-star[aria-pressed=true]{background:transparent;border-color:transparent}
 .rr-list-item .rr-list-row{border-bottom:0;min-width:0}
 .rdr-star[aria-pressed=true]{border-color:#c9a24a;color:inherit}
 .rdr-star[aria-pressed=true] .rr-icon path{fill:#e3b23c;stroke:#b98a1f}

 #panel-library:not([hidden]){display:flex;flex-direction:column}
 #panel-library[data-mode=results] .collection{order:1;margin-top:26px;padding-top:6px;border-top:1px solid #cbd3bf}
 .collection .library-section-head{margin-top:6px}
 .collection .library-section-head p{margin:4px 0 0}
 #collection-count{font:bold 12px/1 Arial,sans-serif;color:#5d6a4f;white-space:nowrap}
 .collection .market-shelf{padding-bottom:8px}
 .collection-empty{grid-column:1/-1;margin:0;padding:22px 18px;border:1px dashed #b7c3a6;background:#f7f9f2;color:#4f5a44;font-size:14px;line-height:1.5}

 .bkv{position:fixed;inset:0;width:100vw;max-width:none;height:100vh;height:100dvh;max-height:none;margin:0;padding:0;border:0;background:#f4f1e8;color:#2b2a25;overflow:hidden}
 .bkv[open]{display:flex;flex-direction:column}
 .bkv::backdrop{background:#f4f1e8}
 .bkv-bar{display:flex;align-items:center;gap:12px;flex:none;padding:8px 12px;border-bottom:1px solid #d6cfbb;background:#fbf8ef}
 .bkv-name{flex:1;min-width:0;display:grid;gap:1px}
 .bkv-name strong{font:bold 15px/1.25 Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .bkv-name span{font:12px/1.3 Arial,sans-serif;color:#6a6657;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .bkv-tools{display:flex;align-items:center;gap:8px;flex:none}
 .bkv-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:0 14px;border:1px solid #bdb59f;border-radius:3px;background:#fff;color:#2f3b24;font:bold 13px/1 Arial,sans-serif;text-decoration:none;white-space:nowrap;cursor:pointer;box-shadow:none}
 .bkv-btn:hover{border-color:#4c692f;color:#3a5424;background:#fff}
 .bkv-btn:focus-visible{outline:3px solid #2f6fbd;outline-offset:2px}
 .bkv-solid{background:#4c692f;border-color:#4c692f;color:#fff}
 .bkv-solid:hover{background:#3c5625;color:#fff}
 .bkv-body{position:relative;flex:1;min-height:0;display:flex;background:#e9e4d6}
 .bkv-frame{flex:1;width:100%;height:100%;border:0;background:#e9e4d6}
 .bkv-pager{display:flex;align-items:center;gap:6px;font:13px/1 Arial,sans-serif;color:#3c3a31}
 .bkv-pager label{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
 .bkv-page-n{width:64px;height:40px;padding:0 6px;border:1px solid #bdb59f;border-radius:3px;background:#fff;color:inherit;font:bold 14px Arial,sans-serif;text-align:center}
 .bkv-zoom{padding:0 11px;min-width:44px}
 .bkv-note{position:absolute;left:0;right:0;top:0;z-index:2;margin:0;padding:8px 14px;background:#fff8e4;border-bottom:1px solid #e2cf96;font:13px/1.4 Arial,sans-serif;color:#4a3d16}
 .bkv-note a{color:inherit;font-weight:bold}
 .bkv-note~.bkv-frame{margin-top:38px}
 .bkv-wait{position:absolute;inset:0;z-index:1;display:grid;place-items:center;margin:0;background:#e9e4d6;color:#5c5848;font:15px/1.4 Georgia,serif;pointer-events:none}
 .bkv-card{display:flex;gap:26px;align-items:flex-start;max-width:720px;margin:auto;padding:28px 22px}
 .bkv-card-cover{flex:none;width:150px;min-height:210px;display:grid;place-items:center;background:#fbf8ef;border:1px solid #d6cfbb;overflow:hidden}
 .bkv-card-cover img{display:block;width:100%;height:auto}
 .bkv-card-cover span{padding:14px;text-align:center;font:15px/1.35 Georgia,serif;color:#5c5848}
 .bkv-card-copy h2{margin:0 0 6px;font:bold 24px/1.2 Georgia,serif;color:#2b2a25}
 .bkv-card-by{margin:0 0 4px;font:15px/1.4 Georgia,serif}
 .bkv-card-meta{margin:0 0 14px;font:12px/1.4 Arial,sans-serif;color:#6a6657}
 .bkv-status{margin:14px 0;font:15px/1.5 Georgia,serif;color:#3c3a31}
 .bkv-card-go{display:flex;flex-wrap:wrap;gap:8px;margin:0}
 @media(max-width:700px){
  .bkv-bar{flex-wrap:wrap;gap:8px;padding:6px 8px}
  .bkv-back .rr-btn-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .bkv-back{padding:0 11px}
  .bkv-tools{flex-basis:100%;justify-content:space-between;gap:6px;min-width:0}
  .bkv-tools .bkv-btn,.bkv-tools .rr-star-wide{padding:0 9px;font-size:12px}
  .bkv-zoom{min-width:38px}
  .bkv-tools .rr-star-label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .bkv-tools .rr-star-wide{flex:none;min-width:40px;justify-content:center}
  .bkv-tools{gap:4px}.bkv-tools .bkv-btn:has(.rr-btn-label) svg,.bkv-tools .bkv-solid svg{display:none}
  .bkv-page-n{width:50px}
  .bkv-pager label span:first-child{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .bkv-name{flex-basis:0}
  .bkv-card{flex-direction:column;align-items:center;text-align:center;padding:20px 16px}
  .bkv-card-go{justify-content:center}
  .bkv-card-cover{width:120px;min-height:168px}
 }
}
html.bkv-open{overflow:hidden}
:is(html[data-btr-theme=cave],html[data-archive-theme=night]) #archive-market{
 /* the Read tab and the saved books wear the site's dark skin, like the library and the forum */
 #read-room,#gallery,#panel-saved{--rr-paper:#171b14;--rr-wash:#1e2319;--rr-wash2:#262c20;--rr-line:#343b2e;--rr-line2:#525b49;--rr-ink:#ebe5d1;--rr-muted:#b0b29e;--rr-green:#d6dc6c;--rr-solid:#d6dc6c;--rr-solid-ink:#10120f;--rr-gold:#e3b23c;color-scheme:dark}
 #read-room .rr-btn-solid:hover{background:#e4e98a;border-color:#e4e98a}
 #read-room .rr-search input{border-color:#525b49}
 #read-room .rr-search input::placeholder{color:#8d8f7e}
 #read-room .rr-chip.is-done{color:#10120f}
 #read-room .rr-icon-btn:hover{background:#ffffff14;border-color:#ffffff2b}
 #read-room mark{background:#d6dc6c;color:#10120f}
 #panel-saved .library-section-head h2{color:#d6dc6c}
 #panel-saved .library-section-head p{color:#b0b29e}
 .library-input-row .library-random{background:#171b14;color:#d6dc6c;border-color:#525b49}
 .library-input-row .library-random:hover{background:#262c20}
 .rr-star{background:rgba(27,32,21,.94);border-color:#46523a;color:#b9c4a8}
 .rr-star:hover,.rr-star[aria-pressed=true]{background:#2a2a16;border-color:#a8873a;color:#e6c25e}
 .rr-list-item .rr-star,.rr-list-item .rr-star[aria-pressed=true]{background:transparent;border-color:transparent}
 #collection-count{color:#b9c4a8}
 #panel-library[data-mode=results] .collection{border-top-color:#39442f}
 .collection-empty{background:#1b2015;border-color:#46523a;color:#c9d2ba}
 .bkv,.bkv::backdrop{background:#14170f;color:#d9dcca}
 .bkv-bar{background:#1b2015;border-bottom-color:#2f3727}
 .bkv-name span{color:#98a089}
 .bkv-btn{background:#1b2015;border-color:#46523a;color:#d9dcca}
 .bkv-btn:hover{background:#232a1b;border-color:#a5c581;color:#e6f0d4}
 .bkv-solid{background:#a5c581;border-color:#a5c581;color:#141a0e}
 .bkv-solid:hover{background:#b9d697;color:#141a0e}
 .bkv-body,.bkv-frame,.bkv-wait{background:#0f120b;color:#98a089}
 .bkv-card-cover{background:#1b2015;border-color:#2f3727}
 .bkv-pager{color:#d9dcca}
 .bkv-page-n{background:#1b2015;border-color:#46523a;color:#d9dcca}
 .bkv-note{background:#2a2a16;border-bottom-color:#5c4f22;color:#ecdca6}
 .bkv-card-cover span,.bkv-card-meta{color:#98a089}
 .bkv-card-copy h2,.bkv-status{color:#d9dcca}
}

/* A star is small to look at and still 40 px to press */
#archive-market .rr-star:not(.rr-star-wide),#archive-market .rr-star:not(.rr-star-wide):is(:hover,[aria-pressed=true]){top:0;right:0;border-color:transparent!important;background:none!important;box-shadow:none!important;overflow:visible}
#archive-market .rr-star:not(.rr-star-wide)::before{content:"";position:absolute;inset:6px;z-index:-1;border:1px solid #c9d1bd;border-radius:50%;background:rgba(255,255,255,.95)}
#archive-market .rr-star:not(.rr-star-wide)[aria-pressed=true]::before{border-color:#c9a24a;background:#fff8e4}
#archive-market .rr-star:not(.rr-star-wide) .rr-icon{width:17px;height:17px}
:is(html[data-btr-theme=cave],html[data-archive-theme=night]) #archive-market .rr-star:not(.rr-star-wide)::before{border-color:#6b7a5a;background:rgba(20,24,15,.95)}
:is(html[data-btr-theme=cave],html[data-archive-theme=night]) #archive-market .rr-star:not(.rr-star-wide)[aria-pressed=true]::before{border-color:#c79f45;background:#2a2a16}
#archive-market .rr-list-item .rr-star.rr-star::before{content:none}
#archive-market #collection .market-book-item{display:flex;flex-direction:column}
#archive-market .rr-cover-s .rr-cover-title{font-size:8px}
#archive-market .rr-spine-title.is-long{white-space:normal;font-size:calc(11.5px*var(--k));line-height:1.12;text-align:center;align-self:center}
#archive-market .rr-show-all{width:100%;min-height:46px;margin:12px 0 4px}
/* Continue reading, for any book however it is read */
#archive-market .rr-now-cover{flex:none;display:grid;place-items:center;width:52px;height:74px;overflow:hidden;background:var(--rr-wash2)}
#archive-market .rr-now-cover img{width:100%;height:100%;object-fit:cover}
#archive-market .rr-now-cover.is-cloth{background:linear-gradient(90deg,hsl(var(--h) 30% 19%),hsl(var(--h) 26% 28%) 18%)}
#archive-market .rr-continue-row{margin:0;padding:0;list-style:none}
/* The Collection tab */
#archive-market #collection{
 .library-section-head{align-items:flex-start;gap:14px 24px}
 .rr-col-actions,.rr-sync-actions{display:flex;flex-wrap:wrap;gap:8px}
 .rr-continue-row{margin-bottom:28px}
 .rr-col-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 20px;margin-top:6px;padding:10px 0;border-block:1px solid var(--rr-line)}
 .rr-col-bar label{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--rr-muted)}
 .rr-col-bar select{min-height:40px;padding:4px 8px;font-size:14px;border:1px solid var(--rr-line2);background:var(--rr-paper);color:var(--rr-ink)}
 .rr-col-chips{display:flex;flex-wrap:wrap;gap:6px}
 .rr-col-chip{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:4px 13px;border:1px solid var(--rr-line2);border-radius:0;background:none;color:var(--rr-ink);box-shadow:none;font:14px/1.3 Arial,sans-serif;cursor:pointer}
 .rr-col-chip span{font-size:12px;color:var(--rr-muted)}
 .rr-col-chip[aria-pressed=true]{background:var(--rr-solid);border-color:var(--rr-solid);color:var(--rr-solid-ink,#fff)}
 .rr-col-chip[aria-pressed=true] span{color:inherit}
 .rr-col-foot{display:flex;flex-direction:column;align-items:flex-start;gap:6px;margin-top:8px;font-size:12.5px;color:var(--rr-muted)}
 .rr-col-place{width:100%}
 .rr-col-shelf{min-height:34px;padding:4px 10px;border:1px dashed var(--rr-line2);border-radius:0;background:none;color:var(--rr-ink);box-shadow:none;font:13px/1.3 Arial,sans-serif;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis}
 .rr-own{margin-top:18px}
 .rr-own .rr-sync-actions{justify-content:center;margin-top:16px}
 .rr-own .rr-btn{min-height:44px}
 .bc-own.is-still{overflow:clip}
 .bc-own .bc-own-say{position:absolute;z-index:2;left:6%;right:6%;top:75%;translate:0 -50%;margin:0;text-align:center;font:400 clamp(30px,5.2vw,62px)/1.25 'BTR Ballet','Cormorant Garamond',Georgia,cursive;letter-spacing:0;text-transform:none;color:#e6c98a;text-shadow:0 2px 3px #000c;pointer-events:none;animation:rr-own-say 1.1s .25s ease-out backwards}
}
.rr-sync-code{margin:14px 0;padding:14px;background:#0000000d;font:bold clamp(15px,4.4vw,21px)/1.3 ui-monospace,Menlo,monospace;letter-spacing:.03em;text-align:center;user-select:all}
.rr-sync-status{min-height:1.4em;margin:12px 0 0;font-size:14px}
.rr-shelf-new{margin-top:18px}
.rr-shelf-new label{display:block;margin-bottom:6px;font-size:14px}
.rr-shelf-picks,.rr-sync-dialog .rr-sync-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.rr-shelf-dialog .rr-search-row,.rr-sync-dialog .rr-search-row{display:flex;gap:8px}
:is(.rr-shelf-dialog,.rr-sync-dialog) input{flex:1;min-width:0;height:44px;padding:0 10px;border:1px solid #a9a28c;font-size:16px}
@media(max-width:700px){#archive-market #collection{
 .rr-col-actions{width:100%}
 .rr-col-actions .rr-btn{flex:1;min-height:44px}
 .rr-col-chips{flex-wrap:nowrap;overflow-x:auto;width:100%;scrollbar-width:none}
 .rr-col-chip{flex:none;min-height:44px}
 .rr-col-bar label,.rr-col-bar select{min-height:44px}
 .rr-col-bar select{font-size:16px}
 .rr-col-shelf{min-height:44px}
}}

/* The Gallery (site/old-pictures.mjs): rows of pictures that always fill the width. Each picture grows by its own shape
   (--a, width over height), so a row's pictures share one height. The large view is dark in every theme. */
#archive-market #gallery{
 .gal-head{display:flex;justify-content:space-between;align-items:flex-end;gap:14px 24px;flex-wrap:wrap;margin-bottom:16px}
 .gal-head h2{font:bold 30px/1.12 Arial,sans-serif;color:var(--rr-green);letter-spacing:-.01em}
 .gal-head p{margin-top:6px;max-width:62ch;font-size:14px;color:var(--rr-muted)}
 .gal-tools{display:flex;gap:8px;flex:0 1 380px}
 .gal-tools input{flex:1;min-width:0;height:44px;padding:0 13px;border:1px solid var(--rr-line2);border-radius:3px;background:var(--rr-paper);color:var(--rr-ink);font-size:15px}
 .gal-tools input::placeholder{color:var(--rr-muted);opacity:1}
 .gal-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
 .gal-chip{display:inline-flex;align-items:center;gap:7px;min-height:40px;padding:4px 13px;border:1px solid var(--rr-line2);border-radius:3px;background:none;color:var(--rr-ink);box-shadow:none;font:14px/1.3 Arial,sans-serif;white-space:nowrap;cursor:pointer}
 .gal-chip:hover{border-color:var(--rr-green)}
 .gal-chip span{font-size:12px;color:var(--rr-muted)}
 .gal-chip[aria-pressed=true],.gal-chip[aria-pressed=true] span{background:var(--rr-solid);border-color:var(--rr-solid);color:var(--rr-solid-ink)}
 .gal-only{display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap;margin-bottom:12px;padding:10px 14px;border:1px solid var(--rr-line);background:var(--rr-wash);color:var(--rr-ink);font-size:14px}
 .gal-only[hidden]{display:none}
 .gal-status{font-size:13px;color:var(--rr-muted)}
 .gal-status:not(:empty){margin-bottom:10px}
 .gal-wall{--row:240px;display:flex;flex-wrap:wrap;gap:8px}
 .gal-wall::after{content:'';flex:1000 0 0}
 .gal-pic{position:relative;flex:calc(var(--a)*10) 1 calc(var(--a)*var(--row));min-width:0;min-height:0;aspect-ratio:var(--a);padding:0;border:0;border-radius:2px;overflow:hidden;background:var(--rr-wash2);box-shadow:none;cursor:zoom-in}
 .gal-pic img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .5s ease}
 .gal-pic:focus-visible{outline:3px solid var(--rr-green);outline-offset:3px}
 .gal-cap{position:absolute;inset:auto 0 0;display:grid;gap:2px;padding:34px 10px 9px;background:linear-gradient(#0000,#000000d9);color:#fff;font:12px/1.35 Arial,sans-serif;text-align:left;opacity:0;transition:opacity .2s}
 .gal-cap strong{font-size:13px}
 .gal-cap em{overflow:hidden;font-style:normal;text-overflow:ellipsis;white-space:nowrap;color:#e4e0d2}
 .gal-pic:focus-visible .gal-cap{opacity:1}
 .gal-more{display:flex;margin:22px auto 6px;min-height:44px;padding-inline:26px}
 .gal-more[hidden]{display:none}
 .gal-fail{padding:56px 20px;text-align:center;color:var(--rr-ink)}
 .gal-fail p{margin-bottom:14px}
}
@media(hover:hover){#archive-market #gallery .gal-pic:hover{ .gal-cap{opacity:1} img{transform:scale(1.03)} }}
@media(prefers-reduced-motion:reduce){#archive-market #gallery .gal-pic img{transition:none;transform:none}}
#archive-market .gal-view{position:fixed;inset:0;display:grid;grid-template:minmax(0,1fr) auto/minmax(0,1fr);width:100vw;max-width:none;height:100vh;height:100dvh;max-height:none;margin:0;padding:0;border:0;background:#0c0e0a;color:#f2eee0;overflow:hidden;font:14px/1.45 Arial,sans-serif;
 &::backdrop{background:#0c0e0a}
 .gal-stage{display:flex;min-width:0;min-height:0;padding:18px 76px;overflow:hidden}
 .gal-stage img{display:block;margin:auto;max-width:100%;max-height:100%;object-fit:contain;cursor:zoom-in;user-select:none}
 .gal-stage.is-big{padding:0;overflow:auto;overscroll-behavior:contain}
 .gal-stage.is-big img{flex:none;max-width:none;max-height:none;cursor:zoom-out}
 .gal-count{position:absolute;top:20px;left:20px;padding:3px 9px;border-radius:3px;background:#0c0e0ad9;color:#cfcbb9;font-size:13px}
 .gal-step{position:absolute;top:calc(50% - 60px);left:14px;display:grid;place-items:center;width:48px;height:48px;padding:0;border:1px solid #525b49;border-radius:50%;background:#171b14e6;color:#f2eee0;box-shadow:none;cursor:pointer}
 .gal-step+.gal-step{left:auto;right:14px}
 .gal-step.gal-shut{top:14px;border-radius:3px;width:44px;height:44px}
 .gal-step:hover{border-color:#d6dc6c;color:#d6dc6c}
 .gal-step:disabled{opacity:.3;cursor:default}
 .gal-foot{display:flex;align-items:center;justify-content:space-between;gap:10px 26px;flex-wrap:wrap;padding:12px 20px calc(12px + env(safe-area-inset-bottom));border-top:1px solid #343b2e;background:#171b14}
 .gal-name{display:grid;gap:2px;flex:1 1 320px;min-width:0}
 .gal-name strong{font-size:16px;color:#f2eee0}
 .gal-name span{font-size:13px;color:#b9b9a5}
 .gal-actions{display:flex;flex-wrap:wrap;gap:8px}
 .gal-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;padding:0 14px;border:1px solid #525b49;border-radius:3px;background:none;color:#ebe5d1;box-shadow:none;font:bold 13px/1 Arial,sans-serif;white-space:nowrap;cursor:pointer}
 .gal-btn:hover,.gal-btn[aria-pressed=true]{border-color:#d6dc6c;color:#d6dc6c;background:none}
 .gal-btn.gal-main{border-color:#d6dc6c;background:#d6dc6c;color:#10120f}
 :is(.gal-btn,.gal-step):focus-visible{outline:3px solid #f2eee0;outline-offset:2px}
}
@media(max-width:700px){
 #archive-market .reading-tabs{display:grid;grid-template-columns:repeat(3,1fr)}
 #archive-market .reading-tab{min-height:46px}
 #archive-market .reading-tab:nth-child(-n+3){border-bottom:1px solid #8a93754d}
 #archive-market .reading-tab:nth-child(3n){border-right:0}
 #archive-market #gallery{
  .gal-head h2{font-size:25px}
  .gal-tools{flex:1 1 100%}
  .gal-tools input{font-size:16px}
  .rr-btn{min-height:44px}
  .gal-chips{flex-wrap:nowrap;margin-inline:-2px;padding:3px 2px;overflow-x:auto;scrollbar-width:none}
  .gal-chip{flex:none;min-height:44px}
  .gal-wall{--row:180px;gap:5px}
 }
 #archive-market .gal-view{
  .gal-stage{padding:66px 8px 8px}
  .gal-stage.is-big{padding:0}
  .gal-step{top:12px;left:auto;right:116px;width:44px;height:44px;border-radius:3px}
  .gal-step+.gal-step{right:64px}
  .gal-step.gal-shut{top:12px;right:12px}
  .gal-foot{padding:10px 12px calc(10px + env(safe-area-inset-bottom))}
  .gal-name{flex-basis:100%}
  .gal-name span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
  .gal-actions{flex-wrap:nowrap;overflow-x:auto;width:100%;scrollbar-width:none}
  .gal-btn{flex:none;padding:0 12px}
 }
}

/* ---------- the bookcase in 3D (site/bookcase.mjs) ---------- */
#archive-market{
 .bc-host{position:relative;margin-top:12px;aspect-ratio:var(--bc-ratio,1180/771);background:#14100c;border-radius:3px;overflow:clip;touch-action:manipulation}
 .bc-host .rr-loading{position:absolute;inset:0;display:grid;place-items:center;color:#d9cdb4}
 .bc-canvas{display:block;width:100%;height:100%}
 .bc-host.is-still{aspect-ratio:auto}
 .bc-still{display:block}
 .bc-still img{display:block;width:100%;height:auto;transition:filter .3s}
 .is-still .bc-canvas{position:absolute;inset:0;opacity:0;transition:opacity .5s}
 .is-live .bc-canvas{opacity:1}
 .is-held .bc-still img{filter:brightness(.25)}
 .bc-held{position:absolute;z-index:4;left:29%;height:var(--high);transform:translate(-50%,-50%);filter:drop-shadow(0 18px 30px #000c)}
 .bc-held>*{display:block;width:auto!important;height:100%!important;max-width:none;aspect-ratio:.69}
 .bc-held>img{aspect-ratio:auto}
 .bc-books[hidden]{display:none}
 .bc-books{position:absolute;inset:0}
 .bc-book{position:absolute;padding:0;border:0;background:none;box-shadow:none;border-radius:2px;cursor:pointer;min-height:0}
 .bc-book:focus-visible{outline:3px solid #f2dd8b;outline-offset:2px}
 .bc-mark{position:absolute;left:50%;top:-3px;width:9px;height:26px;margin-left:-4px;background:#a3201c;clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%);pointer-events:none}
 .bc-mark.is-done{background:#d9a93c}
 .bc-tip{position:absolute;z-index:3;max-width:min(300px,80%);padding:9px 12px;border-radius:3px;background:#f4ead2;color:#2b2118;font-size:13px;line-height:1.35;box-shadow:0 8px 24px #000a;pointer-events:none}
 .bc-tip strong,.bc-tip span{display:block}
 .bc-tip span{margin-top:2px;color:#5a4a37;font-size:12.5px}
 .bc-tip[hidden]{display:none}
 .bc-card{position:absolute;z-index:4;left:54%;width:min(400px,42%);transform:translateY(-50%);padding:24px 26px 26px;background:#140f0aeb;border-radius:3px;color:#f0e6d0;text-align:left}
 .bc-card p{margin:8px 0 0;color:#ddd0b6;font-size:14.5px;line-height:1.5}
 .bc-card .bc-card-title{display:block;font:400 clamp(20px,2.3vw,29px)/1.15 Georgia,serif;color:#fbf3df;text-wrap:balance}
 .bc-card .rr-sub{color:#c3b596;font-size:13px}
 .bc-card-do{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:16px}
 .bc-help{margin-top:10px}
 .rr-pdfs{margin-bottom:26px}
 .rr-pdfs ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:16px 14px;margin:12px 0 0;padding:0;list-style:none}
 .rr-pdfs button{display:block;width:100%;padding:0;border:0;background:none;box-shadow:none;text-align:left;color:var(--rr-ink);font:inherit;cursor:pointer}
 .rr-pdfs img{display:block;width:100%;aspect-ratio:.7;object-fit:cover;margin-bottom:7px;box-shadow:0 3px 10px #0006}
 .rr-pdfs strong{display:block;font-size:13px;line-height:1.3}
}
@media(max-width:700px){#archive-market .bc-held{left:50%;transform:translateX(-50%)}#archive-market .bc-card{left:14px;right:14px;width:auto;transform:none;padding:16px;background:#1a130df2;border-radius:3px}#archive-market .bc-card .rr-btn{min-height:44px}}

/* ================= the open book (site/book-pages.mjs) ================= */
@font-face{font-family:"Goudy Bookletter 1911";src:url(/site/fonts/bindings/goudy-bookletter-1911.woff2) format("woff2");font-display:swap}
.bk,.bk-view{display:contents}
:is(.bk-board,.bk-stack,.bk-paper,.bk-head,.bk-foot,.bk-gutter,.bk-ribbon,.bk-corner,.bk-edge,.bk-plate,.bk-tag){display:none}
#btr-reader.is-blank[data-want=book]{background:#17100a url(/images/reader/desk.webp) center/cover}
#btr-reader.is-blank[data-want=book] .rdr-page{--ink:#eadfc4;--soft:#cdbf9d;--line:#5a4a30;--accent:#d9c07a;--accent-ink:#1c140a;color:var(--ink)}
#btr-reader[data-want=book]:not([data-look=bitmap]) .rdr-bar{--panel:#1a130c;--ink:#eadfc4;--soft:#bfb08c;--line:#3b2d1b;--accent:#dcc27c;color:var(--ink);box-shadow:0 6px 24px #0000008c;z-index:2}
#btr-reader[data-pages=book]:not([data-look=bitmap]) .rdr-drawer{--panel:#1e160d;--bg:#120c06;--ink:#eadfc4;--soft:#bfb08c;--line:#46361f;--accent:#dcc27c;--accent-ink:#1c140a;--hl:#6f5d14;color:var(--ink);color-scheme:dark}
#btr-reader[data-pages=book]{
 --bk-ink:#2a2015;--bk-soft:#5d4a2e;--bk-line:#b99f6c;
 .rdr-scroll{display:grid;place-items:center;overflow:clip;scrollbar-gutter:auto;background:#17100a url(/images/reader/desk.webp) center/cover}
 .bk{position:relative;display:block;width:calc(var(--pw)*2);height:var(--ph);perspective:2600px;perspective-origin:50% 42%;touch-action:pan-y pinch-zoom;--bg:#e8d9b4;--panel:#f3e8ca;--ink:var(--bk-ink);--soft:var(--bk-soft);--line:var(--bk-line);--accent:#5b3a1a;--accent-ink:#fbf3dd;color:var(--ink)}
 .bk[data-pages="1"]{width:var(--pw)}
 :is(.bk-board,.bk-stack,.bk-paper,.bk-head,.bk-foot,.bk-gutter,.bk-ribbon,.bk-edge){display:block;position:absolute;margin:0}
 [hidden]{display:none!important}
 .bk-board{inset:-9px -13px;border-radius:7px;background:linear-gradient(90deg,#0000 calc(50% - 26px),#0007 calc(50% - 22px),#fff1 50%,#0007 calc(50% + 22px),#0000 calc(50% + 26px)),var(--cloth,#3a2414);box-shadow:inset 0 0 0 1px #ffffff1f,inset 0 0 22px #0009,0 26px 60px #000c,0 6px 14px #000a}
 .bk[data-pages="1"] .bk-board{inset:-7px -10px -7px -5px;background:var(--cloth,#3a2414)}
 .bk-stack{top:3px;bottom:3px;background:repeating-linear-gradient(90deg,#c9b484 0 1px,#8d7444 1px 2px,#dccaa0 2px 3px);box-shadow:inset 0 0 6px #4a341677}
 .bk-stack.bk-l{right:calc(100% - 9px)}.bk-stack.bk-r{left:calc(100% - 9px)}
 .bk[data-pages="1"] .bk-stack.bk-l{display:none}
 .bk-paper{top:0;width:var(--pw);height:var(--ph);background:url(/images/reader/paper.webp) center/100% 100%}
 .bk-paper.bk-l{left:0;transform:scaleX(-1)}.bk-paper.bk-r{right:0}
 .bk-paper.is-flip{transform:scaleY(-1)}.bk-paper.bk-l.is-flip{transform:scale(-1)}
 .bk-paper.is-end{background:url(/images/reader/endpaper.webp) center/100% 100%;inset-block:3px;height:auto}
 .bk[data-pages="1"] :is(.bk-paper,.bk-head,.bk-foot).bk-l{display:none}
 .bk-gutter{inset:0;z-index:5;pointer-events:none;background:linear-gradient(90deg,#0000 calc(50% - 74px),#3b240e26 calc(50% - 34px),#2a180899 50%,#3b240e30 calc(50% + 26px),#0000 calc(50% + 62px))}
 .bk[data-pages="1"] .bk-gutter{background:linear-gradient(90deg,#2a180866,#3b240e1f 18px,#0000 46px)}
 .bk-view{position:absolute;inset:0;z-index:4;display:block;overflow:clip;pointer-events:none}
 .bk-view .rdr-page>*{pointer-events:auto}
 .bk-edge{top:0;bottom:0;width:var(--m);z-index:3;cursor:pointer}.bk-edge.bk-l{left:0}.bk-edge.bk-r{right:0}
 .bk-head,.bk-foot{z-index:4;width:calc(var(--pw) - 2*var(--m));overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:center;font:italic 14px/1.4 "Goudy Bookletter 1911",Georgia,serif;color:var(--soft);pointer-events:none}
 .bk-head{top:calc(var(--mt) - 30px)}.bk-foot{bottom:22px;font-style:normal;width:calc(var(--pw) - 124px)}
 .bk-head.bk-l{left:var(--m)}.bk-head.bk-r{right:var(--m)}.bk-foot.bk-l{left:62px}.bk-foot.bk-r{right:62px}
 .bk-corner{display:grid;place-items:center;position:absolute;z-index:10;bottom:10px;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;color:var(--soft)}
 .bk-corner.bk-l{left:12px}.bk-corner.bk-r{right:14px}
 .bk-corner:hover:not(:disabled){background:#5b3a1a24;color:var(--ink)}.bk-corner:disabled{opacity:.25}
 .bk-ribbon{z-index:9;top:-9px;right:calc(var(--m)*.9);width:17px;height:92px;background:linear-gradient(90deg,#5e0f12,#a3262a 45%,#7a171a);clip-path:polygon(0 0,100% 0,100% 100%,50% calc(100% - 9px),0 100%);filter:drop-shadow(1px 3px 2px #0007);pointer-events:none}

 /* the text, set in columns the size of a page */
 .rdr-page,.rdr-page:not([data-kind=cover]){position:absolute;left:var(--m);top:var(--mt);width:calc(var(--pw)*2 - 2*var(--m))!important;height:var(--th);margin:0;padding:0!important;column-width:var(--cw);column-gap:calc(2*var(--m));column-fill:auto;background:none;hyphens:auto;orphans:2;widows:2}
 .bk[data-pages="1"] .rdr-page,.bk-face .rdr-page{width:var(--cw)!important}
 &#btr-reader#btr-reader .rdr-page:focus-visible{outline:0!important}
 .bk-last{display:block;height:0}
 .rdr-page::selection,.rdr-page ::selection{background:#b98a3a66;color:inherit}
 .rdr-blk{margin:0;scroll-margin:0}
 .rdr-blk>p{line-height:1.56;text-align:justify;text-indent:1.35em}
 .rdr-blk.is-start>p{text-indent:0}
 .rdr-blk.is-first>p::first-letter{float:left;font:3.55em/.8 "Goudy Bookletter 1911",Georgia,serif;padding:.05em .05em 0 0;color:#7a1f16}
 .rdr-blk.is-said>p{box-shadow:none}
 .rdr-pg,.rdr-page .rdr-notes{display:none}
 .rdr-h{font:1.12em/1.3 "Goudy Bookletter 1911",Georgia,serif;letter-spacing:.06em;margin:1.5em 0 .8em;break-after:avoid}
 .rdr-chapter-head{margin:calc(var(--th)*.09) 0 1.8em;break-inside:avoid;break-after:avoid;width:auto}
 .rdr-chapter-head::after{content:"\u2766";display:block;font-size:1.2em;color:#7a1f16}
 .rdr-chapter-head h1{font:1.75em/1.14 "Goudy Bookletter 1911",Georgia,serif}
 .rdr-foot{break-inside:auto;background:#fff3;margin:1.4em 0}.rdr-foot:not([open]){break-inside:avoid}
 .rdr-end{width:auto;margin-top:1em;break-before:avoid}.rdr-turn{display:none}
 .rdr-end-mark{margin-bottom:0;font-size:1.2em}
 .bk .rdr-ghost{background:#fff4}
 .rdr-gut{left:-41px;right:auto;top:1px;width:32px;height:32px}
 /* a passage with notes: a small mark in the margin, which brings out the slip of paper */
 .rdr-blk:has(>.rdr-notes>.rdr-note)>.bk-tag,.rdr-blk>.bk-tag[aria-expanded=true]{display:grid;place-items:center;position:absolute;right:-39px;top:0;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:none;color:#8a2417}
 .bk-tag:hover{background:#8a241722!important}
 .bk-tag::after{content:"";position:absolute;inset:-6px}

 /* title page, endpaper */
 .rdr-cover-head{display:block;height:var(--th);margin:0;break-after:column;text-align:center;overflow:clip}
 .rdr-cover-head>.rr-cover{margin:0 auto 1em;width:min(120px,34%)}
 .rdr-cover-copy{justify-items:center;gap:.7em}
 .rdr-cover-copy h1{font:2.05em/1.08 "Goudy Bookletter 1911",Georgia,serif}
 .rdr-actions{justify-content:center}
 .rdr-lede{font-size:.95em;line-height:1.45}
 .bk[data-pages="2"] .rdr-cover-head>.rr-cover,.bk-face.bk-is-l .rdr-cover-head>.rr-cover{display:none}
 .bk[data-pages="2"] .rdr-cover-copy{padding-top:calc(var(--th)*.1)}
 .bk[data-pages="2"] .bk-plate{display:grid;place-items:center;height:var(--th);break-after:column}
 .bk-exlibris{display:grid;justify-items:center;gap:8px;width:min(270px,78%);padding:20px 18px;background:#efe2c0;box-shadow:0 0 0 1px #6b4b22,inset 0 0 0 5px #efe2c0,inset 0 0 0 6px #6b4b22,inset 0 0 40px #b98f4a66,0 3px 9px #0009;text-align:center;font:15px/1.35 "Goudy Bookletter 1911",Georgia,serif}
 .bk-exlibris small{font-size:14px;font-style:italic}.bk-exlibris strong{font-size:21px;font-weight:400;letter-spacing:.05em}
 .bk-exlibris .rr-cover{width:104px;font-size:11px}
 :is(.rdr-about,.rdr-contents) h2{break-after:avoid}.rdr-toc li{break-inside:avoid}
 .rdr-toc button{padding:8px 4px}

 /* the leaf that turns */
 .bk-leaf{position:absolute;z-index:8;top:0;left:50%;width:var(--pw);height:var(--ph);transform-style:preserve-3d;pointer-events:none}
 .bk[data-pages="1"] .bk-leaf{left:0}
 .bk-strip{position:absolute;top:0;height:100%;transform-origin:0 50%;transform-style:preserve-3d}
 .bk-front,.bk-back{position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
 .bk-back{transform:rotateY(180deg)}
 .bk-face{position:absolute;top:0;left:0;width:var(--pw);height:var(--ph)}
 .bk-face :is(.bk-paper,.bk-head,.bk-foot){display:block!important}
 .bk-face .bk-paper{left:0;right:auto}
 .bk-face::after{content:"";position:absolute;inset:0;z-index:5;background:linear-gradient(90deg,#2a180880,#3b240e2b 26px,#0000 62px)}
 .bk-face.bk-is-l::after{background:linear-gradient(270deg,#2a180880,#3b240e2b 34px,#0000 74px)}
 .bk-under{z-index:6;pointer-events:none}.bk-under.is-l{left:0}.bk-under.is-r{left:auto;right:0}
 .bk-shade{display:block;position:absolute;inset:6px 9px;z-index:7;pointer-events:none;background:linear-gradient(90deg,#0000 4%,#1b0f06b0 50%,#0000 96%)}
 .is-turning .bk-ribbon{opacity:0}

 /* the front board swinging open */
 .bk-lid{position:absolute;z-index:12;top:-9px;bottom:-9px;left:50%;width:calc(var(--pw) + 13px);transform-origin:0 50%;transform-style:preserve-3d;pointer-events:none}
 .bk[data-pages="1"] .bk-lid{left:0}
 .bk-lid-front,.bk-lid-back{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:3px 7px 7px 3px;overflow:hidden;background:var(--cloth)}
 .bk-lid-back{transform:rotateY(180deg)}
 .bk-lid-back::before{content:"";position:absolute;inset:12px 0 12px 13px;background:url(/images/reader/endpaper.webp) center/100% 100%}
 .bk-lid-cover{width:100%;height:100%;aspect-ratio:auto;font-size:calc(var(--pw)/12);border-radius:inherit}
 .bk.is-opening{:is(.bk-board,.bk-stack.bk-l){clip-path:inset(-60px -60px -60px 50%)}.bk-stack.bk-l{visibility:hidden}&[data-pages="2"] :is(.bk-paper.bk-l,.bk-head.bk-l,.bk-foot.bk-l,.bk-corner.bk-l){visibility:hidden}&[data-pages="2"] .bk-view{clip-path:inset(0 0 0 50%)}&[data-pages="2"] .bk-gutter{clip-path:inset(0 0 0 50%)}}
 .bk.is-opening[data-pages="1"] .bk-board{clip-path:none}
}
#btr-reader[data-pages=book][data-look=paper] .rdr-blk>p{font-size:1.04em}
#btr-reader[data-pages=book][data-look=night]{--bk-ink:#e2d4b2;--bk-soft:#b9a87f;--bk-line:#5a4a30;
 .bk{--bg:#241b11;--panel:#2b2116;--accent:#dcc27c;--accent-ink:#1c140a}.bk-paper:not(.is-end){filter:sepia(.35) brightness(.2) saturate(1.5)}.bk-paper.is-end{filter:brightness(.55)}
 .rdr-scroll{background-blend-mode:multiply;background-color:#777}.bk-stack{filter:brightness(.35)}
 .rdr-blk.is-first>p::first-letter,.rdr-chapter-head::after,.bk-tag{color:#dc9a72}.bk .rdr-ghost,.rdr-foot{background:#ffffff0a}.bk-exlibris{color:#2a2015}}
#btr-reader[data-pages=book][data-look=typewriter] .rdr-blk>p{text-align:left;hyphens:none;line-height:1.6}
#btr-reader[data-pages=book][data-look=bitmap]{--bk-ink:#000;--bk-soft:#000;--bk-line:#000;
 .rdr-scroll{background:#fff radial-gradient(#000 1px,#0000 1.4px) 0 0/5px 5px}.bk{--bg:#fff;--panel:#fff;--accent:#000;--accent-ink:#fff}
 .bk-paper,.bk-paper.is-end{background:#fff;box-shadow:inset 0 0 0 2px #000}.bk-board{background:#000;border-radius:0;box-shadow:none}.bk-gutter,.bk-face::after,.bk-shade{display:none}
 .rdr-blk>p{text-align:left;hyphens:none;line-height:1.3}.rdr-blk.is-first>p::first-letter,.rdr-chapter-head::after,.bk-tag{color:#000}.bk-head,.bk-foot{font:16px/1.3 VT323,monospace}.bk-exlibris{background:#fff;box-shadow:0 0 0 2px #000}}
/* the slip of paper */
.bk-slip{gap:8px;max-height:min(60dvh,460px);overflow-y:auto}
#btr-reader .bk-slip .rdr-notes{display:grid;float:none;width:auto;margin:0}
#btr-reader[data-pages=book]:not([data-look=night]):not([data-look=bitmap]) :is(.bk-slip,.rdr-pop){--panel:#f4e9cb;--bg:#fbf4e0;--ink:#2a2015;--soft:#5d4a2e;--line:#c4ab78;--accent:#5b3a1a;--accent-ink:#fbf3dd;border-radius:1px;box-shadow:0 18px 44px #000a,inset 0 0 40px #c49c5844}
@media(max-width:700px){#btr-reader[data-pages=book]{
 .bk-head,.bk-foot{font-size:13px}.bk-head{top:15px}.bk-foot{bottom:19px}.bk-corner{bottom:5px}.bk-corner.bk-l{left:4px}.bk-corner.bk-r{right:6px}
 .rdr-blk>p{line-height:1.5;text-align:left}.rdr-gut{left:auto;right:-14px;top:-16px;width:44px;height:44px}
 .rdr-blk:has(>.rdr-notes>.rdr-note)>.bk-tag,.rdr-blk>.bk-tag[aria-expanded=true]{right:-26px;width:26px;height:30px}.bk-tag::after{inset:-7px -2px -7px -16px}
 .rdr-cover-head>.rr-cover{width:96px;font-size:10px}.rdr-cover-copy h1{font-size:1.6em}
}}
/* nothing in the reader is set smaller than 12px */
#btr-reader :is(.rdr-eyebrow,.rdr-note-kind,.rdr-note-src,.rdr-toc-m,.rdr-hit-where,.rdr-next small,.rdr-drawer h3,.rdr-player-what span){font-size:12px}
#btr-reader[data-look=bitmap] :is(.rdr-eyebrow,.rdr-note-kind,.rdr-note-src,.rdr-toc-m,.rdr-hit-where,.rdr-next small,.rdr-drawer h3){font-size:15px}

/* ---------- mended scans: captions, footnotes, verse (tools/site/clean-book.mjs) ---------- */
#btr-reader{
 &#btr-reader#btr-reader .rdr-page:focus-visible{outline:0!important}
 .rdr-cap{margin:.7em 1.4em;font:italic .84em/1.45 var(--face);text-align:center;text-indent:0;color:var(--soft);break-inside:avoid}
 .rdr-fn{margin:.55em 0;padding-top:.4em;font:.8em/1.5 var(--face);text-indent:0;color:var(--soft);hyphens:auto}
 .rdr-fn::before{content:"";display:block;width:4.5em;margin-bottom:.4em;border-top:1px solid var(--line)}.rdr-fn+.rdr-fn::before{display:none}
 .rdr-blk.is-verse{margin:0 0 0 1.6em;break-inside:avoid}.rdr-blk.is-verse>p{padding-left:1.4em;text-indent:-1.4em;text-align:left;hyphens:none}
 .rdr-blk.is-verse-1{margin-top:.7em}.rdr-blk.is-verse+.rdr-blk:not(.is-verse){margin-top:.7em}
 .rdr-blk.is-verse.is-first>p::first-letter{all:unset}
}
/* A low screen (a phone on its side) scrolls, on the same paper. */
#btr-reader[data-pages=scroll][data-want=book][data-look=paper]{--bg:#ecdfbd;--panel:#f3e8ca;--ink:#2a2015;--soft:#5d4a2e;--line:#c4ab78;--accent:#7a1f16;
 .rdr-scroll{background:#ecdfbd}}

/* ---------- the voice ---------- */
#btr-reader{
 .rdr-player{gap:2px;padding:5px;background:#1f1a12f5;color:#f3ead2;border:1px solid #ffffff1f;box-shadow:0 12px 34px #0009;max-width:min(560px,calc(100vw - 12px))}
 .rdr-player:not(.is-ask){animation:rdr-up .32s cubic-bezier(.2,.8,.2,1)}
 .rdr-player-btn,.rdr-player-rate{min-width:44px;height:44px;padding:0 6px}
 .rdr-player-btn:first-child{background:none;color:inherit}.rdr-player .rdr-player-main{background:#ecd9a4;color:#241a0c}
 .rdr-player-what{flex:1;min-width:0;height:44px;align-content:center;padding:0 10px;border:0;border-radius:10px;background:none;color:inherit;text-align:left;font:12.5px/1.3 Arial,sans-serif}
 button.rdr-player-what:hover{background:#ffffff14}
 .rdr-player-what :is(strong,span){display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:200px}
 .rdr-player-what span{opacity:.82}
 .rdr-player.is-making .rdr-player-main{animation:rdr-making 1.1s ease-in-out infinite alternate}
 .rdr-player :focus-visible{outline:2px solid #ecd9a4;outline-offset:2px}
 .rdr-fetch{display:block;width:min(220px,44vw);height:4px;margin:4px 0;border-radius:4px;background:#ffffff2b;overflow:hidden}.rdr-fetch b{display:block;height:100%;background:#ecd9a4;transition:width .2s linear}
 .rdr-player.is-ask{align-items:flex-start;width:min(470px,calc(100vw - 16px));padding:16px 8px 16px 18px;border-radius:14px}
 .rdr-ask{flex:1;min-width:0;strong{font:600 17px/1.3 var(--face,Georgia,serif)}p{margin:6px 0 12px;font:13.5px/1.5 Arial,sans-serif;color:#dccfae}}
 .rdr-ask-row{display:flex;flex-wrap:wrap;gap:8px}
 .rdr-player.is-ask :is(.rdr-cta,.rdr-ghost){min-height:44px;margin:0}.rdr-player.is-ask .rdr-cta{background:#ecd9a4;border-color:#ecd9a4;color:#241a0c}.rdr-player.is-ask .rdr-ghost{background:#ffffff12;border-color:#ffffff3d;color:#f3ead2}
 &.is-listening .rdr-blk>p{cursor:pointer}
 .rdr-voices{display:grid;gap:6px}
 .rdr-voice{display:flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:6px;padding:0 6px 0 0}.rdr-voice.is-on{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}
 .rdr-voice-pick{flex:1;display:grid;gap:2px;min-height:52px;align-content:center;padding:7px 12px;border:0;background:none;color:inherit;text-align:left;font:12.5px/1.35 Arial,sans-serif;strong{font-size:14.5px}span{color:var(--soft)}}
 .rdr-voice .rdr-hear{margin:0;min-height:40px}
 .rdr-voice-list select{width:100%;min-height:44px;padding:0 10px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);font:14px Arial,sans-serif}
 .rdr-rates{display:flex;flex-wrap:wrap;gap:6px;button{min-height:40px;min-width:48px;padding:0 11px;border:1px solid var(--line);border-radius:6px;background:none;color:inherit;font:13px Arial,sans-serif}button[aria-checked=true]{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);font-weight:bold}button:disabled{opacity:.45}}
 @media(max-width:640px){
  .rdr-player:not(.is-ask){left:6px;right:6px;bottom:max(6px,env(safe-area-inset-bottom));transform:none;max-width:none;animation-name:rdr-up-s}
  .rdr-player-what{padding:0 6px}.rdr-player-what :is(strong,span){max-width:none}
  .rdr-player.is-ask{bottom:max(8px,env(safe-area-inset-bottom))}.rdr-rates button{min-height:44px}.rdr-voice .rdr-hear{min-height:44px}
 }
}
@keyframes rdr-up{from{opacity:0;transform:translate(-50%,16px)}}@keyframes rdr-up-s{from{opacity:0;transform:translateY(16px)}}@keyframes rdr-making{to{background:#a8955f}}
@media(prefers-reduced-motion:reduce){#btr-reader .rdr-player{animation:none!important}#btr-reader .rdr-player-main{animation:none!important}}
::highlight(rdr-say){background-color:#f0cf72;color:#241a0c}
.rdr-open .rr-toast{bottom:max(88px,calc(env(safe-area-inset-bottom) + 78px))!important}
#btr-reader#btr-reader .rdr-page a:not(.rdr-cta,.rdr-ghost){color:var(--accent)!important}
/* the book's own pictures: ink on the page, as wide as they were in print; press one to see it large */
#btr-reader .rdr-fig{--fh:min(74vh,46em);break-inside:avoid;margin:1.25em 0;padding:0;border:0;text-align:center;text-indent:0;clear:both}
#btr-reader .rdr-page .rdr-fig>button{display:block;box-sizing:border-box;width:min(100%,max(calc(var(--s)*100%),8.5em),calc(var(--fh)*var(--r)));min-width:44px;min-height:44px;aspect-ratio:var(--r);margin:0 auto;padding:0;border:0;border-radius:2px;background:none;cursor:zoom-in;overflow:hidden}
#btr-reader .rdr-fig img{display:block;width:100%;height:100%;object-fit:contain;opacity:0;transition:opacity .35s}
#btr-reader .rdr-fig.is-in img{opacity:1}
#btr-reader .rdr-fig:not(.is-in,.is-gone)>button{background:color-mix(in srgb,var(--ink) 7%,transparent)}
#btr-reader .rdr-fig>button:hover{outline:1px solid var(--line);outline-offset:5px}
#btr-reader .rdr-fig>button:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
#btr-reader .rdr-fig figcaption{max-width:32em;margin:.7em auto 0;font:italic .84em/1.42 var(--face);color:var(--soft);text-align:center;hyphens:manual}
#btr-reader .rdr-fig.is-gone figcaption::before{content:"[Picture] "}
#btr-reader[data-pages=book] .rdr-fig{--fh:calc(var(--th) - 7.5em);margin:.95em 0}
#btr-reader[data-pages=book] .rdr-fig img{mix-blend-mode:normal}
/* on a dark page the ink needs its paper back */
#btr-reader:is([data-look=night],[data-look=bitmap]) .rdr-fig.is-ink>button{background:#d8c9a6;box-shadow:0 0 0 8px #d8c9a6;width:min(calc(100% - 16px),max(calc(var(--s)*100%),8.5em),calc(var(--fh)*var(--r)))}
#btr-reader:is([data-look=night],[data-look=bitmap]) .rdr-fig{margin-block:1.6em}
#btr-reader:is([data-look=night],[data-look=bitmap]) .rdr-fig figcaption{margin-top:1.3em}
#btr-reader .rdr-large{position:fixed;inset:0;display:grid;grid-template-rows:minmax(0,1fr) auto;box-sizing:border-box;width:100vw;max-width:none;height:100vh;height:100dvh;max-height:none;margin:0;padding:0;border:0;background:#15110b;color:#f2e8d0;font:16px/1.45 Georgia,serif;--ink:#f2e8d0;--soft:#cdbf9d;--line:#6b5836;--accent:#d9c07a;--accent-ink:#1c140a}
#btr-reader .rdr-large::backdrop{background:#000c}
#btr-reader .rdr-large-stage{display:grid;place-items:center;min-height:0;padding:22px;container-type:size;cursor:zoom-out}
#btr-reader .rdr-large-stage img{display:block;width:auto;height:auto;max-width:100cqw;max-height:100cqh;min-width:min(60cqw,420px);object-fit:contain;background:#efe6cf;box-shadow:0 14px 50px #000a;transition:rotate .3s;cursor:default}
#btr-reader .rdr-large-stage[data-turn="1"] img{rotate:90deg}#btr-reader .rdr-large-stage[data-turn="2"] img{rotate:180deg}#btr-reader .rdr-large-stage[data-turn="3"] img{rotate:270deg}
#btr-reader .rdr-large-stage:is([data-turn="1"],[data-turn="3"]) img{max-width:100cqh;max-height:100cqw}
#btr-reader .rdr-large-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 24px;padding:12px 22px calc(14px + env(safe-area-inset-bottom));border-top:1px solid #4a3d25}
#btr-reader .rdr-large-foot p{margin:0;min-width:0;flex:1 1 260px}#btr-reader .rdr-large-foot p :is(strong,span){display:block}#btr-reader .rdr-large-foot p span{color:#cdbf9d;font-size:14px}
#btr-reader .rdr-large-foot div{display:flex;flex-wrap:wrap;gap:8px}#btr-reader .rdr-large-foot button{min-height:44px}
@media(prefers-reduced-motion:reduce){#btr-reader .rdr-fig img,#btr-reader .rdr-large-stage img{transition:none}}
#btr-reader#btr-reader#btr-reader .rdr-note .rdr-note-src a{color:inherit!important;font-weight:bold}

/* ================= the book of pictures: scans and PDFs (site/page-book.mjs) ================= */
.pb{position:relative;flex:1;min-width:0;display:flex;background:#17100a url(/images/reader/desk.webp) center/cover;color:#eadfc4}
.pb-desk{flex:1;min-width:0;display:flex;overflow:clip;outline:0;touch-action:pan-y pinch-zoom;user-select:none;-webkit-user-select:none}
.pb-desk:focus-visible{box-shadow:inset 0 0 0 3px #dcc27c}
.pb-desk.is-tall,.pb-desk.is-wide{overflow:auto;overscroll-behavior:contain;padding:24px 14px;touch-action:pan-x pan-y pinch-zoom}
.pb-desk.is-tall:not(.is-wide){touch-action:pan-y pinch-zoom}
.pb-book{position:relative;flex:none;margin:auto;width:var(--pw);height:var(--ph);perspective:2600px;perspective-origin:50% 42%}
.pb-book[data-pages="2"]{width:calc(var(--pw)*2)}
.pb-book.is-shut[data-pages="2"]:not(.is-opening){transform:translateX(calc(var(--pw)/-2))}
.pb-board,.pb-stack,.pb-gutter,.pb-shade{display:block;position:absolute;pointer-events:none}
.pb-board{inset:-9px -13px;border-radius:7px;background:linear-gradient(90deg,#0000 calc(50% - 26px),#0007 calc(50% - 22px),#fff1 50%,#0007 calc(50% + 22px),#0000 calc(50% + 26px)),var(--cloth);box-shadow:inset 0 0 0 1px #ffffff1f,inset 0 0 22px #0009,0 26px 60px #000c,0 6px 14px #000a}
.pb-book[data-pages="1"] .pb-board{inset:-7px -9px -7px -5px;background:var(--cloth)}
.pb-stack{top:3px;bottom:3px;background:repeating-linear-gradient(90deg,#c9b484 0 1px,#8d7444 1px 2px,#dccaa0 2px 3px);box-shadow:inset 0 0 6px #4a341677}
.pb-stack.pb-l{right:calc(100% - 9px)}.pb-stack.pb-r{left:calc(100% - 9px)}
.pb-book[data-pages="1"] .pb-stack.pb-r{left:calc(100% - 5px);max-width:9px}
.pb-book[data-pages="1"] :is(.pb-stack.pb-l,.pb-l.pb-page){display:none}
.pb-page{position:absolute;top:0;width:var(--pw);height:var(--ph);overflow:hidden;background:#efe3c4 url(/images/reader/paper.webp) center/100% 100%}
.pb-page.pb-l{left:0}.pb-page.pb-r{right:0}
.pb-page.is-end{background:url(/images/reader/endpaper.webp) center/100% 100%}
.pb-page img{display:block;width:100%;height:100%;object-fit:contain;-webkit-user-drag:none;pointer-events:none}
.pb-gutter{inset:0;z-index:5;background:linear-gradient(90deg,#0000 calc(50% - 60px),#2a180830 calc(50% - 22px),#2a180880 50%,#2a180830 calc(50% + 20px),#0000 calc(50% + 50px))}
.pb-book[data-pages="1"] .pb-gutter{background:linear-gradient(90deg,#2a180855,#3b240e18 14px,#0000 34px)}
/* a page still on its way: lines of print that fill with light, never an empty sheet */
.pb-ink{position:absolute;inset:13% 13% 15%;background:repeating-linear-gradient(180deg,#5d4a2e2e 0 7px,#0000 7px 21px);-webkit-mask:linear-gradient(100deg,#0004 30%,#000 50%,#0004 70%) 0 0/280% 100%;mask:linear-gradient(100deg,#0004 30%,#000 50%,#0004 70%) 0 0/280% 100%;animation:pb-ink 1.5s linear infinite}
@keyframes pb-ink{from{-webkit-mask-position:140% 0;mask-position:140% 0}to{-webkit-mask-position:-60% 0;mask-position:-60% 0}}
.pb-miss{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:12px;margin:0;padding:16px;text-align:center;font:15px/1.4 Georgia,serif;color:#2a2015}
.pb-leaf{position:absolute;z-index:8;top:0;left:50%;width:var(--pw);height:var(--ph);transform-style:preserve-3d;pointer-events:none}
.pb-book[data-pages="1"] .pb-leaf{left:0}
.pb-strip{position:absolute;top:0;height:100%;transform-origin:0 50%;transform-style:preserve-3d}
.pb-side{position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.pb-behind{transform:rotateY(180deg)}
.pb-leaf .pb-page{display:block!important;left:0;right:auto}
.pb-under{z-index:6;pointer-events:none}.pb-under.is-l{left:0}.pb-under.is-r{left:auto;right:0}
.pb-shade{inset:6px 9px;z-index:7;background:linear-gradient(90deg,#0000 4%,#1b0f06b0 50%,#0000 96%)}
/* the cover */
.pb-lid{position:absolute;z-index:12;top:-9px;bottom:-9px;left:50%;width:calc(var(--pw) + 13px);transform-origin:0 50%;transform-style:preserve-3d;pointer-events:none}
.pb-book[data-pages="1"] .pb-lid{left:-2px;width:calc(var(--pw) + 10px)}
.pb-lid-front,.pb-lid-back{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:3px 7px 7px 3px;overflow:hidden;background:var(--cloth)}
.pb-lid-back{transform:rotateY(180deg)}
.pb-lid-back::before{content:"";position:absolute;inset:12px 0 12px 13px;background:url(/images/reader/endpaper.webp) center/100% 100%}
.pb-book.is-shut[data-pages="2"] :is(.pb-board,.pb-stack.pb-l,.pb-page.pb-l,.pb-gutter){clip-path:inset(-60px -60px -60px 50%)}
.pb-book.is-shut[data-pages="2"] :is(.pb-stack.pb-l,.pb-page.pb-l){visibility:hidden}
.pb-front{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4%;padding:12% 11%;text-align:center;color:#dfc07a;background:linear-gradient(90deg,#0006,#fff1 3%,#0004 7%,#0000 11%),repeating-linear-gradient(45deg,#fff1 0 1px,#0000 1px 3px),repeating-linear-gradient(-45deg,#0002 0 1px,#0000 1px 3px);box-shadow:inset 0 0 60px #0007;font-family:"Goudy Bookletter 1911",Georgia,serif}
.pb-front::before{content:"";position:absolute;inset:5% 5% 5% 9%;border:2px solid #dfc07a;outline:1px solid #dfc07a;outline-offset:-7px;opacity:.75}
.pb-front img{max-width:46%;max-height:38%;box-shadow:0 0 0 3px #dfc07a99,0 3px 12px #0008}
.pb-front strong{font-weight:400;font-size:clamp(18px,calc(var(--pw,260px)/13),40px);line-height:1.15;text-wrap:balance;text-shadow:0 1px 0 #0009}
.pb-front>i{width:34%;height:1px;background:currentColor}
.pb-front span{font-size:clamp(13px,calc(var(--pw,260px)/24),20px);font-style:italic}
.pb-front.is-whole{padding:0;box-shadow:none}.pb-front.is-whole::before,.pb-front.is-whole>:not(img){display:none}
.pb-front.is-whole img{width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;box-shadow:none}
.pb-front.is-whole::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#0007,#fff3 2.5%,#0004 6%,#0000 10%)}
.pb-sheen{position:absolute;inset:0;background:linear-gradient(105deg,#fff0 38%,#fff5e033 50%,#fff0 62%) 0 0/300% 100%;animation:pb-sheen 1.9s ease-in-out infinite}
@keyframes pb-sheen{from{background-position:130% 0}to{background-position:-30% 0}}
:is(.pb-lid-front,.pb-closed-book)>.btr-apple.over{top:auto;bottom:11%}
.pb-say{position:absolute;left:0;right:0;bottom:14px;margin:0;text-align:center;font:italic 16px/1.4 "Goudy Bookletter 1911",Georgia,serif;color:#eadfc4;text-shadow:0 1px 4px #000;pointer-events:none}
.pb-nav{position:absolute;z-index:20;top:50%;translate:0 -50%;display:grid;place-items:center;width:46px;height:46px;padding:0;border:1px solid #dcc27c66;border-radius:50%;background:#1a130cd9;color:#eadfc4;box-shadow:none;cursor:pointer}
.pb-nav[hidden]{display:none}
.pb-nav.pb-l{left:10px}.pb-nav.pb-r{right:10px}
.pb-nav:hover:not(:disabled){background:#3b2d1b}.pb-nav:disabled{opacity:.3;cursor:default}.pb-nav:focus-visible{outline:3px solid #dcc27c;outline-offset:2px}
@media(max-width:700px){.pb-nav{top:auto;bottom:12px;translate:none}.pb-desk:not(.is-tall):not(.is-wide){padding-bottom:62px}.pb-say{bottom:24px}}
.pb-closed{display:grid;justify-items:center;align-content:start;gap:26px;padding-top:8vh}
.pb-closed-book{--pw:230px;position:relative;width:230px;aspect-ratio:.68;border-radius:3px 7px 7px 3px;background:var(--cloth);overflow:hidden;box-shadow:0 26px 60px #000a,0 6px 14px #0008;animation:pb-rise .42s cubic-bezier(.2,.8,.3,1)}
.pb-closed-book::after{content:"";position:absolute;inset:0;background:linear-gradient(105deg,#fff0 38%,#fff5e033 50%,#fff0 62%) 0 0/300% 100%;animation:pb-sheen 1.9s ease-in-out infinite}
.pb-closed .rdr-loading{margin:0}
@keyframes pb-rise{from{opacity:0;translate:0 40px;scale:.9}}
@media(prefers-reduced-motion:reduce){.pb-ink,.pb-sheen,.pb-closed-book,.pb-closed-book::after{animation:none}}
@font-face{font-family:'BTR Ballet';src:url('/site/netlify-snippets/fonts/ballet-latin.woff2') format('woff2');font-display:swap}
@keyframes rr-own-say{from{clip-path:inset(-30% 100% -30% 0)}to{clip-path:inset(-30% -5% -30% 0)}}
@media(prefers-reduced-motion:reduce){#archive-market .bc-own-say{animation:none}}
#archive-market .rdr-sel{max-width:calc(100vw - 16px);flex-wrap:wrap}
#archive-market .rdr-source-choice{width:100%;display:grid;grid-template-columns:60px 1fr;align-items:center;text-align:left;gap:14px;padding:14px 0;background:none;border:0;border-top:1px solid var(--line);color:var(--ink);cursor:pointer}
#archive-market .rdr-source-choice .rr-cover{width:58px;font-size:7px}
#archive-market .rdr-source-choice strong{display:block;font:500 19px/1.23 Georgia,serif;margin:5px 0}
#archive-market .rdr-source-choice small{color:var(--soft);font:13px/1.5 Arial,sans-serif}
#archive-market .rdr-source-choice:hover strong{color:var(--accent)}
#archive-market .rdr-more{display:block;margin:12px auto;font:600 14px var(--ui);cursor:pointer}
@media(max-width:650px){#archive-market .rdr-bar{gap:4px;padding-inline:4px}#archive-market .rdr-tools{gap:0}#archive-market .rdr-tool{padding:5px;min-width:34px}#archive-market .rdr-links .rdr-btn-label{display:none}}
#archive-market .rdr-cross-preview{grid-column:1/-1;display:block;font:16px/1.48 var(--face);text-align:left}
#archive-market .rdr-cross-preview:empty{display:none}
`;ei();var De=(n,e,t)=>Object.assign(document.createElement(n),{textContent:e??"",className:t||""}),gt=(n,e)=>Object.assign(De("button",n),{type:"button",onclick:e}),Mc=()=>new Promise(n=>setTimeout(n,0)),kc=n=>n.toLowerCase().match(/[\p{L}]{5,}/gu)||[],ca=(n,e,t)=>ls(n,e,t,n.chapters[e].b[t][1],xn(n.chapters[e],t)),Xu=n=>[n.slug,n.c,n.b].join("/"),$u=n=>"https://archive.org/details/"+encodeURIComponent(n.scan),Tc=n=>"\u201C"+n.text+`\u201D
`+fh(n)+`
`+ph(n)+(n.scan?`
`+$u(n):"");function Ns(n,e,t,i){let r=De("select");r.setAttribute("aria-label",i);for(let[a,s]of n)r.add(new Option(s,a));return r.value=e,r.onchange=()=>t(r.value),r}function qu(n,e=[]){let t=De("blockquote"),i=e.filter(Boolean).map(s=>s.toLowerCase()),r=n.text.toLowerCase(),a=0;for(;a<r.length;){let s=-1,o=0;for(let l of i){let c=r.indexOf(l,a);c>=0&&(s<0||c<s)&&(s=c,o=l.length)}if(s<0)break;t.append(n.text.slice(a,s),De("mark",n.text.slice(s,s+o))),a=s+o}return t.append(n.text.slice(a)),t}function Yu(n,e){let t=De("section");t.id="research",n.before(t);let i,r="Search",a=0,s=De("div",null,"rs-trail");t.append(s);let o=De("div",null,"rs-row"),l=De("div",null,"rs-tabs"),c=De("div"),d=De("div",null,"rs-message");d.setAttribute("role","status"),o.append(De("h2","Research"),l),t.append(o,c,d);let u,h=!1,p="Search",x=0,y=[],f=[],m="",v="",A=[],T="",S=null,M=0,g=De("input");g.type="search",g.placeholder="Search inside 24 books \xB7 \u201Cexact phrase\u201D",g.setAttribute("aria-label","Full text search");let _=De("form",null,"rs-row"),U=De("button","Search");_.append(g,U);let I=De("div"),z=Q=>{d.textContent=Q,clearTimeout(u),u=setTimeout(()=>d.textContent="",3500)},X=()=>t.scrollIntoView({block:"start"}),F=["Search","Discover","Compare","Projects"];function j(){o.querySelector("h2").textContent=p==="Topic"?i.name:p==="Projects"?"My library":S&&p==="Search"?"Connections":p;for(let[Q,ne]of[...l.children].entries())ne.hidden=Q!==2||!y.length||p==="Compare",ne.textContent=F[Q]+(Q===2&&y.length?" \xB7 "+y.length:""),ne.setAttribute("aria-pressed",String(p===F[Q]))}for(let Q of F)l.append(gt(Q,()=>Y(Q)));function Y(Q){d.textContent="",Q==="Compare"&&p!=="Compare"&&(r=p),p=Q;let ne=++x;if(j(),c.replaceChildren(),s.replaceChildren(),Q==="Topic"?(s.append(gt("\u2190 "+i.subject,i.back)),(i.refs.length||i.pdf)&&s.append(gt("On the shelf \u2197",i.shelf)),we(ne)):Q==="Compare"?s.append(gt("\u2190 "+(r==="Topic"?i.name:r),()=>{Y(r),X()}),gt("Clear comparison",()=>{y=[],Y(r),X()})):Q==="Discover"&&s.append(gt("\u2190 Tree",e.home)),p==="Search"){if(c.append(_,I),h){_.requestSubmit();return}if(S){_e(S);return}m&&!S&&O(),!m&&!S&&I.replaceChildren(De("small","567 chapters \xB7 Quotation marks match a phrase. PDFs are excluded."))}p==="Search"&&!m&&!S&&Z(I,""),p==="Discover"&&Ie(ne),p==="Compare"&&K(ne),p==="Projects"&&be()}function H(Q,ne=[],Me=!1){let ee=De("div",null,"rs-tools");if(ee.append(gt("Read",()=>{let ce=ee.closest("article");document.addEventListener("btr:reader-closed",()=>setTimeout(()=>{ce?.isConnected&&ce.getBoundingClientRect().top<40&&(ce.scrollIntoView({block:"start",behavior:"instant"}),ce.classList.add("rs-return"),setTimeout(()=>ce.classList.remove("rs-return"),1400))},160),{once:!0}),nn(Q.slug,Q.c,Q.b,{find:ne[0]||""})})),Me||ee.append(gt("Connections",()=>_e(Q))),p!=="Compare"&&ee.append(gt("Compare",()=>{if(y.some(ce=>ce&&Xu(Q)===Xu(ce))){Y("Compare"),X();return}y.length===2&&y.pop(),y.push(Q),j(),y.length===2?(Y("Compare"),X()):z("First passage selected. Choose another passage or open Compare.")})),p!=="Projects"&&ee.append(gt("Save",()=>z(cs(Q)))),ee.append(gt("Copy citation",async()=>{try{await navigator.clipboard.writeText(Tc(Q)),z("Quotation and citation copied")}catch{let ce=De("textarea");ce.value=Tc(Q),ce.setAttribute("aria-label","Quotation and citation"),ee.after(ce),ce.select()}})),Q.scan){let ce=De("a","Scan \u2197");ce.href=$u(Q),ce.target="_blank",ce.rel="noopener",ee.append(ce)}let ae=De("details",null,"rs-options"),xe=De("summary","More");ae.append(xe);for(let ce of[...ee.children])["Compare","Copy citation","Scan \u2197"].includes(ce.textContent)&&ae.append(ce);return ee.append(ae),ee}function D(Q,ne=[],Me=!1){let ee=De("article",null,"rs-card");ee.append(De("small",[Q.author,Q.year].filter(Boolean).join(" \xB7 ")),De("h3",Q.title),De("small",Q.heading+(Q.page?" \xB7 p. "+Q.page:"")));let ae=qu(Q,ne);if(ee.append(ae),!Me&&Q.text.length>620){let xe=Math.max(0,Q.text.toLowerCase().indexOf((ne[0]||"").toLowerCase())),ce=xe>180?Q.text.lastIndexOf(" ",xe-180)+1:0,he=Q.text.indexOf(" ",ce+500)<0?Q.text.length:Q.text.indexOf(" ",ce+500),Le=qu({text:(ce?"\u2026":"")+Q.text.slice(ce,he)+(he<Q.text.length?"\u2026":"")},ne);ae.replaceWith(Le);let Ee=gt("Full paragraph",()=>{Le.replaceWith(ae),Ee.remove()});ee.append(Ee)}return ee.append(H(Q,ne,Me)),ee}function Z(Q,ne){let Me=De("section",null,"rs-explore"),ee=ne.toLowerCase().replaceAll('"',"").split(/\s+/).filter(Boolean),ae=Te=>ee.every(ue=>Te.toLowerCase().includes(ue)),xe=e.branches.flatMap(Te=>Te.topics.map(ue=>({...ue,area:Te.name}))),ce=ne?xe.filter(Te=>ae(Te.name+" "+Te.area)):xe.filter(Te=>["Dream Temples","Solar Mythology","Historical Maps","Mechanical Automata","Labyrinths","Alchemy"].includes(Te.name)),he=De("div",null,"rs-trail");for(let Te of ce)he.append(gt(Te.name,()=>e.topic(Te.name)));if(!ne){let Te=De("div",null,"rs-trail");for(let ue of["Egypt","Nineveh","Athens","Rome","India","London"])Te.append(gt(ue,()=>{g.value=ue,_.requestSubmit()}));Me.append(De("h3","Places"),Te)}ce.length&&Me.append(De("h3","Topics"),he);let Le=ne?e.entries.filter(Te=>ae(Te.title+" "+Te.author+" "+Te.area)):e.personal().slice(0,4).map(Te=>Te.entry);if(Le.length){Me.append(De("h3",ne?"Books & authors":"Recently opened"));for(let Te of Le)Me.append(gt(Te.title+" \xB7 "+Te.author,()=>nn(Te.slug)))}if(ne){let Te=e.entries.flatMap(ue=>ue.chapters.map((V,fe)=>({title:V,c:fe,e:ue}))).filter(ue=>ae(ue.title));if(Te.length){Me.append(De("h3","Chapters"));for(let ue of Te.slice(0,6))Me.append(gt(ue.title+" \xB7 "+ue.e.author,()=>nn(ue.e.slug,ue.c)))}}let Ee=Object.values(e.artwork).filter(Te=>!ne||ae(Te.cap+" "+Te.title));if(Ee.length){let Te=De("div",null,"rs-gallery");for(let ue of Ee.slice(0,ne?12:4)){let V=gt("",()=>nn(ue.slug,ue.c,Math.max(0,ue.b)));V.append(Object.assign(De("img"),{alt:"",loading:"lazy",src:window.koPlates?.[ue.src]||ue.src}),De("span",ue.cap)),Te.append(V)}Me.append(De("h3","Illustrations"),Te)}Q.prepend(Me)}_.onsubmit=async Q=>{Q.preventDefault();let ne=g.value.trim().replace(/[“”]/g,'"');if(ne.replaceAll('"',"").length<2){z("Enter at least two letters");return}let Me=++x;h=!0,m=ne,v="",f=[],S=null,M=0,j();let ee=De("p","Searching\u2026");I.replaceChildren(ee);try{let ae=await Un();for(let[xe,ce]of ae.entries()){if(Me!==x)return;try{let he=await gn(ce.slug),Le=fs(he,ne,1/0);if(Me!==x)return;Le.length&&f.push({d:he,found:Le})}catch{M++}ee.textContent=xe+1+" / "+ae.length+" books",await Mc()}Me===x&&(h=!1,O())}catch{h=!1,ee.textContent="Index unavailable. Retry search."}};function O(){let Q=m.startsWith('"')?[m.replaceAll('"',"")]:m.split(/\s+/).filter(Ee=>Ee.length>1),ne=De("div",null,"rs-row"),Me=De("div",null,"rs-grid"),ee=f.filter(Ee=>!v||Ee.d.slug===v),ae=ee.reduce((Ee,Te)=>Ee+Te.found.length,0);ne.append(De("small",ae+" matching paragraphs \xB7 "+ee.length+" books"+(M?" \xB7 "+M+" unavailable":"")+" \xB7 "+m)),f.length&&ne.append(Ns([["","All books"],...f.map(({d:Ee,found:Te})=>[Ee.slug,Ee.title+" ("+Te.length+")"])],v,Ee=>{v=Ee,O()},"Filter by book")),I.replaceChildren(ne,Me),Z(I,m);let xe=0,ce=0,he=0,Le=gt("More passages",()=>{for(let Ee=Math.min(ae,he+8);he<Ee;){let{d:Te,found:ue}=ee[ce],V=ue[xe];V&&(Me.append(D(ca(Te,V.c,V.b),Q)),he++),++ce===ee.length&&(xe++,ce=0)}Le.hidden=he===ae});I.append(Le),Le.click()}let $=null,pe=0;async function _e(Q){let ne=p;s.replaceChildren(),h=!1,p="Search",j();let Me=++x,ee=De("div",null,"rs-grid"),ae=De("p","Comparing passages\u2026"),xe=gt("\u2190 Back",()=>{S=null,I.replaceChildren(),m&&O(),Y(ne)});S=Q,j(),c.replaceChildren(_,I),I.replaceChildren(xe,ae,ee),X();try{let ce=[];for(let ue of await Un()){if(Me!==x)return;ce.push(await gn(ue.slug))}if(!$){let ue=new Map,V=0;for(let fe of ce){for(let W of fe.chapters)for(let[me,ke]of W.b)if(me==="p"){V++;for(let R of new Set(kc(ke)))ue.set(R,(ue.get(R)||0)+1)}if(await Mc(),Me!==x)return}pe=V,$=ue}let he=new Map;for(let ue of kc(Q.text))$.get(ue)>1&&$.get(ue)<pe*.05&&he.set(ue,(he.get(ue)||0)+1);let Le=[...he].map(([ue,V])=>[ue,Math.log(pe/$.get(ue))*(1+Math.log(V))]).sort((ue,V)=>V[1]-ue[1]).slice(0,32),Ee=new Map(Le),Te=[];for(let ue of ce){if(Me!==x)return;if(ue.slug===Q.slug)continue;let V=0,fe;ue.chapters.forEach((W,me)=>W.b.forEach(([ke,R],Ge)=>{if(ke!=="p"||R.length<70)return;let Xe=[...new Set(kc(R).filter(ye=>Ee.has(ye)))];if(Xe.length<2||!Xe.some(ye=>$.get(ye)<pe*.012))return;let ze=Xe.reduce((ye,tt)=>ye+Ee.get(tt),0)/Math.pow(160+R.length,.28);ze>V&&(V=ze,fe={score:ze,x:ca(ue,me,Ge),shared:Xe})})),fe&&Te.push(fe),await Mc()}if(Me!==x)return;ae.textContent="Shared terms \xB7 "+Te.length+" other books",ee.append(D(Q,Le.map(ue=>ue[0])));for(let ue of Te.sort((V,fe)=>fe.score-V.score)){let V=D(ue.x,ue.shared);V.prepend(De("strong",ue.shared.join(" \xB7 "))),ee.append(V)}}catch{ae.textContent="Comparison unavailable. Retry from a passage."}}async function Ie(Q){let ne=De("div",null,"rs-row"),Me=De("div",null,"rs-grid");ne.append(De("small","Original passages \xB7 Different subjects and publication years"),gt("Another selection",()=>{A=[],Y("Discover")})),c.append(ne,Me);try{if(!A.length){let ee=(await Un()).filter(he=>he.slug!==T),ae=[],xe=new Set,ce=new Set;for(;ee.length&&ae.length<3;){let he=ae.length===1?ee.filter(fe=>!xe.has(fe.area)&&Number(fe.year)<=1900!=Number(ae[0].year)<=1900):[],Le=he.length?he:ee,Ee=Le[Math.floor(Math.random()*Le.length)];if(ee.splice(ee.indexOf(Ee),1),xe.has(Ee.area)||ce.has(Ee.year))continue;let Te=await gn(Ee.slug);if(Q!==x)return;let ue,V=0;Te.chapters.forEach((fe,W)=>fe.b.forEach(([me,ke],R)=>{me==="p"&&ke.length>170&&ke.length<560&&/^[“‘A-Z]/.test(ke)&&/[.!?”]$/.test(ke)&&Math.random()<1/++V&&(ue=ca(Te,W,R))})),ue&&(xe.add(Ee.area),ce.add(Ee.year),ae.push({...ue,area:Ee.area}))}A=ae.sort((he,Le)=>he.year-Le.year),T=A[0]?.slug}for(let ee of A){let ae=D(ee);ae.prepend(De("strong",ee.area)),Me.append(ae)}}catch{Me.textContent="Books unavailable. Retry selection."}}async function K(Q){let ne=De("div",null,"rs-columns");c.append(ne);try{let ae=function(xe){a=xe,ne.dataset.side=xe;for(let[ce,he]of[...ee.children].entries())he.setAttribute("aria-pressed",String(xe===ce))},Me=await Un(),ee=De("div",null,"rs-sides");for(let xe=0;xe<2;xe++)ee.append(gt((xe?"B":"A")+" \xB7 "+(y[xe]?.title||"Choose book"),()=>ae(xe)));ne.before(ee),ae(a);for(let xe=0;xe<2;xe++){if(Q!==x)return;let ce=De("section",null,"rs-col");ne.append(ce);let he=async(W,me=0,ke=0)=>{let R=await gn(W);if(Q===x){for(;ke<R.chapters[me].b.length&&R.chapters[me].b[ke][0]!=="p";)ke++;if(ke>=R.chapters[me].b.length){z("No text in this chapter");return}y[Math.min(xe,y.length)]=ca(R,me,ke),Y("Compare")}},Le=y[xe];if(ce.append(Ns([["","Choose a book"],...Me.map(W=>[W.slug,W.title+" \xB7 "+W.year])],Le?.slug||"",W=>{W?he(W):(y.splice(xe,1),Y("Compare"))},"Book "+(xe+1))),!Le)continue;let Ee=await gn(Le.slug);if(Q!==x)return;let Te=Ee.chapters[Le.c],ue=Te.b.flatMap(([W],me)=>W==="p"?[me]:[]),V=ue.indexOf(Le.b);ce.append(Ns(Ee.chapters.map((W,me)=>[me,W.t]),Le.c,W=>he(Le.slug,+W),"Chapter "+(xe+1)));let fe=De("div",null,"rs-row");for(let W of[-1,1]){let me=gt(W<0?"\u2190 Previous":"Next \u2192",()=>he(Le.slug,Le.c,ue[V+W]));me.disabled=ue[V+W]==null,fe.append(me)}ce.append(fe,D(Le,[],!0))}}catch{z("Book unavailable")}}async function we(Q){let ne=De("div",null,"rs-shelf"),Me=De("div",null,"rs-grid"),ee=De("div",null,"rs-trail");for(let ce of i.near)ee.append(gt(ce+" \u2192",()=>e.topic(ce)));let ae=()=>c.append(De("h3","Related topics"),ee);if(c.append(ne),i.pdf){let ce=De("a",i.pdf.title+" \xB7 PDF \u2197","rs-pdf");ce.href=i.pdf.url,ce.target="_blank",ce.rel="noopener",ne.append(ce)}if(!i.refs.length){i.pdf||(ne.remove(),c.append(De("p","No close passage matches in the current collection."))),ae();return}let xe=De("small","Loading passages\u2026");c.append(xe,Me);try{let ce=await Un(),he=[...new Set(i.refs.map(ue=>ue[0]))],Le=await Promise.all(he.map(ue=>gn(ue)));if(Q!==x)return;for(let ue of Le){let V=ce.find(ke=>ke.slug===ue.slug),fe=De("div"),W=gt("",()=>nn(ue.slug));W.append(on(V),De("b",ue.title),De("small",ue.author+" \xB7 "+ue.year));let me=gt(e.favorite(V)?"Saved \u2713":"Save book",()=>{me.textContent=e.star(V)?"Saved \u2713":"Save book"});fe.append(W,me),ne.append(fe)}xe.textContent="Further passages";let Ee=!1,Te=!0;for(let[ue,V,fe,W,me]of i.refs){let ke=Le.find(Ge=>Ge.slug===ue);if(ke.chapters[V]?.b[fe]?.[0]!=="p")continue;let R=D(ca(ke,V,fe),W);if(R.prepend(De("strong",me)),!Ee){let Ge=ke.pics?.find(ye=>ye.c===V&&ye.cap&&ye.src&&Math.abs(ye.b-fe)<=10),Xe=Object.values(e.artwork).find(ye=>ye.slug===ue),ze=Ge||Xe;if(ze){let ye=De("figure"),tt=De("img"),Pe=De("a");Pe.href="#read/"+ue+"/"+(ze.c+1),Pe.onclick=qe=>{qe.preventDefault(),nn(ue,ze.c,Math.max(0,ze.b))},tt.alt=ze.cap,tt.loading="lazy",tt.src=window.koPlates?.[ze.src]||ze.src,tt.onerror=()=>ye.remove(),Pe.append(tt),ye.append(Pe,De("figcaption",ze.cap+" \xB7 "+ke.chapters[ze.c].t)),R.querySelector("blockquote").before(ye),Ee=!0}}Te?(Te=!1,R.classList.add("rs-lead"),ne.before(R)):Me.append(R)}Me.children.length||(Me.remove(),xe.remove()),ae()}catch{xe.textContent="Passages unavailable.",xe.after(gt("Retry",()=>Y("Topic")))}}function be(){let Q=ir(),ne=Q.projects[Q.current],Me=De("div",null,"rs-row"),ee=De("div",null,"rs-grid"),ae=()=>{Gl(Q)||z("Storage unavailable. Changes could not be saved.")},xe=De("input");xe.placeholder="Project name",xe.maxLength=80,xe.setAttribute("aria-label","Project name"),Me.append(Ns(Q.projects.map((V,fe)=>[fe,V.name]),Q.current,V=>{Q.current=+V,ae()},"Current project"),xe,gt("New project",()=>{if(!xe.value.trim()){xe.focus();return}Q.current=Q.projects.push({name:xe.value.trim(),items:[]})-1,ae()}),gt("Export text",()=>{let V=De("a");V.download=ne.name+".txt",V.href=URL.createObjectURL(new Blob([[ne.name,...ne.items.map(fe=>Tc(fe)+`
`+fe.note)].join(`

`)],{type:"text/plain"})),V.click(),setTimeout(()=>URL.revokeObjectURL(V.href),2e3)}));let ce=De("details",null,"rs-manage"),he=Me.firstChild;ce.append(De("summary","Manage projects"),Me),c.replaceChildren(De("h3","Notebooks"),he,ce,De("small",ne.items.length+" passages \xB7 This browser only"),ee);let Le=De("div",null,"rs-personal"),Ee=e.personal(),Te=Ee.find(V=>V.chapter>=0),ue=De("div",null,"rs-shelf");for(let V of Ee){let fe=De("div"),W=gt("",V.open);W.append(on(V.entry),De("b",V.name),De("small",V.by)),fe.append(W,gt(V.saved?"Saved \u2713":"Save book",()=>{V.star(),be()})),V.saved&&ue.append(fe),V.chapter>=0&&Le.append(gt(V.name+" \xB7 "+V.entry.chapters[V.chapter],V.open))}if(Le.children.length&&c.prepend(De("h3","Reading history"),Le),ue.children.length&&c.prepend(De("h3","Saved books"),ue),Te){let V=gt("",Te.open);V.className="rs-resume";let fe=De("span");fe.append(De("small","Continue reading"),De("b",Te.name),De("span",Te.entry.chapters[Te.chapter]),De("em","Resume \u2192")),V.append(on(Te.entry),fe),c.prepend(V)}else c.prepend(gt("Explore the tree \u2192",e.home));ne.items.forEach((V,fe)=>{let W=D(V),me=De("textarea");me.value=V.note,me.placeholder="Private note",me.setAttribute("aria-label","Note on "+V.title),me.oninput=()=>{V.note=me.value;try{localStorage.setItem("btr-research-v1",JSON.stringify(Q))}catch{z("Note could not be stored")}};let ke=gt("Remove",()=>{if(ke.textContent==="Remove"){ke.textContent="Confirm removal";return}ne.items.splice(fe,1),ae()});W.append(me,ke),ee.append(W)})}return addEventListener("storage",Q=>{Q.key==="btr-research-v1"&&p==="Projects"&&be()}),document.addEventListener("btr:research",()=>{p==="Projects"&&be()}),document.addEventListener("btr:projects",e.projects),{root:t,show:Y,topic(Q){i=Q,S=null,Y("Topic")},search(){S=null,Y("Search"),matchMedia("(pointer:coarse)").matches||g.focus({preventScroll:!0})}}}var ju={"books/hulme-cryptography/":"https://archive.org/details/cryptographyorhi00hulmuoft","books/waite-real-history-of-the-rosicrucians/":"https://archive.org/details/realhistoryofros00waituoft","books/layard-discoveries-at-nineveh/":"https://archive.org/details/apopularaccount02layagoog","books/stein-sand-buried-ruins-of-khotan/":"https://archive.org/details/sandburiedruinso00steiuoft","books/lang-historical-mysteries/":"https://archive.org/details/historicalmyster00languoft","books/ditchfield-vanishing-england/":"https://archive.org/details/vanishingengland00ditcrich","books/brewster-letters-on-natural-magic/":"https://archive.org/details/lettersonnatural00brewuoft","books/vitruvius-ten-books-on-architecture/":"https://archive.org/details/vitruviustenbook00vitruoft","books/lockyer-dawn-of-astronomy/":"https://archive.org/details/dawnofastronomys00lockuoft","books/olcott-sun-lore-of-all-ages/":"https://archive.org/details/sunloreofallages00olco","books/lethaby-architecture-mysticism-and-myth/":"https://archive.org/details/cu31924008729349","books/matthews-mazes-and-labyrinths/":"https://archive.org/details/mazeslabyrinthsg1922matt","books/arnold-forster-studies-in-dreams/":"https://archive.org/details/studiesindreams00arno","books/clodd-myths-and-dreams/":"https://archive.org/details/mythsdreams00cloduoft","books/ellis-world-of-dreams/":"https://archive.org/details/worldofdreams1911elli","books/hamilton-incubation/":"https://archive.org/details/incubationorcure00hami","books/lang-book-of-dreams-and-ghosts/":"https://archive.org/details/bookofdreamsghos00languoft","books/ribot-psychology-of-attention/":"https://archive.org/details/psychologyofatte00ribo","books/earle-home-life-in-colonial-days/":"https://archive.org/details/homelifecolonial00earlrich","books/wilson-agriculture-of-the-hidatsa/":"https://archive.org/details/agricultureofhid00wils","books/mace-history-of-a-mouthful-of-bread/":"https://archive.org/details/historyofmouthfu00macrich","books/bulfinch-age-of-fable/":"https://archive.org/details/ageoffableorstor00bulf_0","books/hulme-symbolism-in-christian-art/":"https://archive.org/details/historyprinciple00hulmuoft","books/mackay-extraordinary-popular-delusions/":"https://archive.org/details/memoirsofextraor01mack"};var Ip=0,od=1,Pp=2;var Wa=1,Lp=2,Hr=3,Pi=0,tn=1,an=2,Ki=0,Vr=1,Xa=2,ld=3,cd=4,Np=5;var Qi=100,Dp=101,Up=102,Fp=103,Op=104,Bp=200,zp=201,Hp=202,Vp=203,dd=204,hd=205,Gp=206,Wp=207,Xp=208,qp=209,$p=210,Yp=211,jp=212,Zp=213,Jp=214,uo=0,po=1,fo=2,Rr=3,mo=4,go=5,xo=6,bo=7,ud=0,Kp=1,Qp=2,jn=0,pd=1,fd=2,md=3,gd=4,xd=5,bd=6,yd=7;var vd=300,ui=301,Li=302,qa=303,$a=304,yo=1e3,Vn=1001,vo=1002,Pt=1003,Wo=1004;var _d=1005;var Kt=1006,ef=1007;var er=1008;var sn=1009,wd=1010,Sd=1011,Gr=1012,Xo=1013,Pn=1014,fn=1015,Ln=1016,qo=1017,$o=1018,tr=1020,Md=35902,kd=35899,Td=1021,Ad=1022,Nn=1023,Xn=1026,Zn=1027,Yo=1028,jo=1029,Ni=1030,Zo=1031;var Jo=1033,Ya=33776,ja=33777,Za=33778,Ja=33779,Ko=35840,Qo=35841,el=35842,tl=35843,nl=36196,il=37492,rl=37496,al=37488,sl=37489,Ka=37490,ol=37491,ll=37808,cl=37809,dl=37810,hl=37811,ul=37812,pl=37813,fl=37814,ml=37815,gl=37816,xl=37817,bl=37818,yl=37819,vl=37820,_l=37821,wl=36492,Sl=36494,Ml=36495,kl=36283,Tl=36284,Qa=36285,Al=36286;var ba=2300,_o=2301,co=2302,Kc=2303,Qc=2400,ed=2401,td=2402;var tf=3200;var El=0,nf=1,pi="",Jt="srgb",ya="srgb-linear",va="linear",wt="srgb";var ho=7680;var rf=519,af=512,sf=513,of=514,Ed=515,lf=516,cf=517,Cd=518,Rd=519,df=35044;var Id="300 es",Sn=2e3,Ir=2001;function Hg(n){for(let e=n.length-1;e>=0;--e)if(n[e]>=65535)return!0;return!1}var Vg={Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array};typeof Float16Array<"u"&&(Vg.Float16Array=Float16Array);function Gg(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function _a(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function hf(){let n=_a("canvas");return n.style.display="block",n}var Zu={},Pr=null;function Pd(...n){let e="THREE."+n.shift();Pr?Pr("log",e,...n):console.log(e,...n)}function uf(n){let e=n[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=n[1];t&&t.isStackTrace?n[0]+=" "+t.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function et(...n){n=uf(n);let e="THREE."+n.shift();if(Pr)Pr("warn",e,...n);else{let t=n[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...n)}}function Qe(...n){n=uf(n);let e="THREE."+n.shift();if(Pr)Pr("error",e,...n);else{let t=n[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...n)}}function Gn(...n){let e=n.join(" ");e in Zu||(Zu[e]=!0,et(...n))}function pf(n,e,t){return new Promise(function(i,r){function a(){switch(n.clientWaitSync(e,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:r();break;case n.TIMEOUT_EXPIRED:setTimeout(a,t);break;default:i()}}setTimeout(a,t)})}var ff={[uo]:uo,[fo]:xo,[mo]:mo,[Rr]:go,[po]:po,[xo]:fo,[bo]:bo,[go]:Rr},qn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){let i=this._listeners;return i===void 0?!1:i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){let i=this._listeners;if(i===void 0)return;let r=i[e];if(r!==void 0){let a=r.indexOf(t);a!==-1&&r.splice(a,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let i=t[e.type];if(i!==void 0){e.target=this;let r=i.slice(0);for(let a=0,s=r.length;a<s;a++)r[a].call(this,e);e.target=null}}},$t=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Ju=1234567,ga=Math.PI/180,Lr=180/Math.PI;function Wr(){let n=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return($t[n&255]+$t[n>>8&255]+$t[n>>16&255]+$t[n>>24&255]+"-"+$t[e&255]+$t[e>>8&255]+"-"+$t[e>>16&15|64]+$t[e>>24&255]+"-"+$t[t&63|128]+$t[t>>8&255]+"-"+$t[t>>16&255]+$t[t>>24&255]+$t[i&255]+$t[i>>8&255]+$t[i>>16&255]+$t[i>>24&255]).toLowerCase()}function ct(n,e,t){return Math.max(e,Math.min(t,n))}function Ld(n,e){return(n%e+e)%e}function Wg(n,e,t,i,r){return i+(n-e)*(r-i)/(t-e)}function Xg(n,e,t){return n!==e?(t-n)/(e-n):0}function xa(n,e,t){return(1-t)*n+t*e}function qg(n,e,t,i){return xa(n,e,1-Math.exp(-t*i))}function $g(n,e=1){return e-Math.abs(Ld(n,e*2)-e)}function Yg(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*(3-2*n))}function jg(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*n*(n*(n*6-15)+10))}function Zg(n,e){return n+Math.floor(Math.random()*(e-n+1))}function Jg(n,e){return n+Math.random()*(e-n)}function Kg(n){return n*(.5-Math.random())}function Qg(n){n!==void 0&&(Ju=n);let e=Ju+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function e0(n){return n*ga}function t0(n){return n*Lr}function n0(n){return n>0&&Number.isInteger(n)&&2**Math.round(Math.log2(n))===n}function i0(n){return Math.pow(2,Math.ceil(Math.log2(n)))}function es(n){return Math.pow(2,Math.floor(Math.log2(n)))}function r0(n,e,t,i,r){let a=Math.cos,s=Math.sin,o=a(t/2),l=s(t/2),c=a((e+i)/2),d=s((e+i)/2),u=a((e-i)/2),h=s((e-i)/2),p=a((i-e)/2),x=s((i-e)/2);switch(r){case"XYX":n.set(o*d,l*u,l*h,o*c);break;case"YZY":n.set(l*h,o*d,l*u,o*c);break;case"ZXZ":n.set(l*u,l*h,o*d,o*c);break;case"XZX":n.set(o*d,l*x,l*p,o*c);break;case"YXY":n.set(l*p,o*d,l*x,o*c);break;case"ZYZ":n.set(l*x,l*p,o*d,o*c);break;default:et("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+r)}}function Nd(n){switch(n.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function mf(n,e){if(e.constructor===Float32Array||typeof Float16Array<"u"&&e.constructor===Float16Array)return n;let t=Nd(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(n/t,-1)}function gf(n,e){if(e.constructor===Float32Array||typeof Float16Array<"u"&&e.constructor===Float16Array)return n;let t=Nd(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(n*t)}var Cl={DEG2RAD:ga,RAD2DEG:Lr,generateUUID:Wr,clamp:ct,euclideanModulo:Ld,mapLinear:Wg,inverseLerp:Xg,lerp:xa,damp:qg,pingpong:$g,smoothstep:Yg,smootherstep:jg,randInt:Zg,randFloat:Jg,randFloatSpread:Kg,seededRandom:Qg,degToRad:e0,radToDeg:t0,isPowerOfTwo:n0,ceilPowerOfTwo:i0,floorPowerOfTwo:es,setQuaternionFromProperEuler:r0,normalize:gf,denormalize:mf},rt=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,i=this.y,r=e.elements;return this.x=r[0]*t+r[3]*i+r[6],this.y=r[1]*t+r[4]*i+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ct(this.x,e.x,t.x),this.y=ct(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ct(this.x,e,t),this.y=ct(this.y,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ct(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(ct(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let i=Math.cos(t),r=Math.sin(t),a=this.x-e.x,s=this.y-e.y;return this.x=a*i-s*r+e.x,this.y=a*r+s*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},$n=class{constructor(e=0,t=0,i=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=r}static slerpFlat(e,t,i,r,a,s,o){let l=i[r+0],c=i[r+1],d=i[r+2],u=i[r+3],h=a[s+0],p=a[s+1],x=a[s+2],y=a[s+3];if(u!==y||l!==h||c!==p||d!==x){let f=l*h+c*p+d*x+u*y;f<0&&(h=-h,p=-p,x=-x,y=-y,f=-f);let m=1-o;if(f<.9995){let v=Math.acos(f),A=Math.sin(v);m=Math.sin(m*v)/A,o=Math.sin(o*v)/A,l=l*m+h*o,c=c*m+p*o,d=d*m+x*o,u=u*m+y*o}else{l=l*m+h*o,c=c*m+p*o,d=d*m+x*o,u=u*m+y*o;let v=1/Math.sqrt(l*l+c*c+d*d+u*u);l*=v,c*=v,d*=v,u*=v}}e[t]=l,e[t+1]=c,e[t+2]=d,e[t+3]=u}static multiplyQuaternionsFlat(e,t,i,r,a,s){let o=i[r],l=i[r+1],c=i[r+2],d=i[r+3],u=a[s],h=a[s+1],p=a[s+2],x=a[s+3];return e[t]=o*x+d*u+l*p-c*h,e[t+1]=l*x+d*h+c*u-o*p,e[t+2]=c*x+d*p+o*h-l*u,e[t+3]=d*x-o*u-l*h-c*p,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,r){return this._x=e,this._y=t,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let i=e._x,r=e._y,a=e._z,s=e._order,o=Math.cos,l=Math.sin,c=o(i/2),d=o(r/2),u=o(a/2),h=l(i/2),p=l(r/2),x=l(a/2);switch(s){case"XYZ":this._x=h*d*u+c*p*x,this._y=c*p*u-h*d*x,this._z=c*d*x+h*p*u,this._w=c*d*u-h*p*x;break;case"YXZ":this._x=h*d*u+c*p*x,this._y=c*p*u-h*d*x,this._z=c*d*x-h*p*u,this._w=c*d*u+h*p*x;break;case"ZXY":this._x=h*d*u-c*p*x,this._y=c*p*u+h*d*x,this._z=c*d*x+h*p*u,this._w=c*d*u-h*p*x;break;case"ZYX":this._x=h*d*u-c*p*x,this._y=c*p*u+h*d*x,this._z=c*d*x-h*p*u,this._w=c*d*u+h*p*x;break;case"YZX":this._x=h*d*u+c*p*x,this._y=c*p*u+h*d*x,this._z=c*d*x-h*p*u,this._w=c*d*u-h*p*x;break;case"XZY":this._x=h*d*u-c*p*x,this._y=c*p*u-h*d*x,this._z=c*d*x+h*p*u,this._w=c*d*u+h*p*x;break;default:et("Quaternion: .setFromEuler() encountered an unknown order: "+s)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let i=t/2,r=Math.sin(i);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,i=t[0],r=t[4],a=t[8],s=t[1],o=t[5],l=t[9],c=t[2],d=t[6],u=t[10],h=i+o+u;if(h>0){let p=.5/Math.sqrt(h+1);this._w=.25/p,this._x=(d-l)*p,this._y=(a-c)*p,this._z=(s-r)*p}else if(i>o&&i>u){let p=2*Math.sqrt(1+i-o-u);this._w=(d-l)/p,this._x=.25*p,this._y=(r+s)/p,this._z=(a+c)/p}else if(o>u){let p=2*Math.sqrt(1+o-i-u);this._w=(a-c)/p,this._x=(r+s)/p,this._y=.25*p,this._z=(l+d)/p}else{let p=2*Math.sqrt(1+u-i-o);this._w=(s-r)/p,this._x=(a+c)/p,this._y=(l+d)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<1e-8?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ct(this.dot(e),-1,1)))}rotateTowards(e,t){let i=this.angleTo(e);if(i===0)return this;let r=Math.min(1,t/i);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let i=e._x,r=e._y,a=e._z,s=e._w,o=t._x,l=t._y,c=t._z,d=t._w;return this._x=i*d+s*o+r*c-a*l,this._y=r*d+s*l+a*o-i*c,this._z=a*d+s*c+i*l-r*o,this._w=s*d-i*o-r*l-a*c,this._onChangeCallback(),this}slerp(e,t){let i=e._x,r=e._y,a=e._z,s=e._w,o=this.dot(e);o<0&&(i=-i,r=-r,a=-a,s=-s,o=-o);let l=1-t;if(o<.9995){let c=Math.acos(o),d=Math.sin(c);l=Math.sin(l*c)/d,t=Math.sin(t*c)/d,this._x=this._x*l+i*t,this._y=this._y*l+r*t,this._z=this._z*l+a*t,this._w=this._w*l+s*t,this._onChangeCallback()}else this._x=this._x*l+i*t,this._y=this._y*l+r*t,this._z=this._z*l+a*t,this._w=this._w*l+s*t,this.normalize();return this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),a=Math.sqrt(i);return this.set(r*Math.sin(e),r*Math.cos(e),a*Math.sin(t),a*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},re=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,i=0){this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Ku.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Ku.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,i=this.y,r=this.z,a=e.elements;return this.x=a[0]*t+a[3]*i+a[6]*r,this.y=a[1]*t+a[4]*i+a[7]*r,this.z=a[2]*t+a[5]*i+a[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,a=e.elements,s=1/(a[3]*t+a[7]*i+a[11]*r+a[15]);return this.x=(a[0]*t+a[4]*i+a[8]*r+a[12])*s,this.y=(a[1]*t+a[5]*i+a[9]*r+a[13])*s,this.z=(a[2]*t+a[6]*i+a[10]*r+a[14])*s,this}applyQuaternion(e){let t=this.x,i=this.y,r=this.z,a=e.x,s=e.y,o=e.z,l=e.w,c=2*(s*r-o*i),d=2*(o*t-a*r),u=2*(a*i-s*t);return this.x=t+l*c+s*u-o*d,this.y=i+l*d+o*c-a*u,this.z=r+l*u+a*d-s*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,i=this.y,r=this.z,a=e.elements;return this.x=a[0]*t+a[4]*i+a[8]*r,this.y=a[1]*t+a[5]*i+a[9]*r,this.z=a[2]*t+a[6]*i+a[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ct(this.x,e.x,t.x),this.y=ct(this.y,e.y,t.y),this.z=ct(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ct(this.x,e,t),this.y=ct(this.y,e,t),this.z=ct(this.z,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ct(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let i=e.x,r=e.y,a=e.z,s=t.x,o=t.y,l=t.z;return this.x=r*l-a*o,this.y=a*s-i*l,this.z=i*o-r*s,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return Ac.copy(this).projectOnVector(e),this.sub(Ac)}reflect(e){return this.sub(Ac.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(ct(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y,r=this.z-e.z;return t*t+i*i+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){let r=Math.sin(t)*e;return this.x=r*Math.sin(i),this.y=Math.cos(t)*e,this.z=r*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,i=Math.sqrt(1-t*t);return this.x=i*Math.cos(e),this.y=t,this.z=i*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Ac=new re,Ku=new $n,at=class{static{this.prototype.isMatrix3=!0}constructor(e,t,i,r,a,s,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,r,a,s,o,l,c)}set(e,t,i,r,a,s,o,l,c){let d=this.elements;return d[0]=e,d[1]=r,d[2]=o,d[3]=t,d[4]=a,d[5]=l,d[6]=i,d[7]=s,d[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,a=this.elements,s=i[0],o=i[3],l=i[6],c=i[1],d=i[4],u=i[7],h=i[2],p=i[5],x=i[8],y=r[0],f=r[3],m=r[6],v=r[1],A=r[4],T=r[7],S=r[2],M=r[5],g=r[8];return a[0]=s*y+o*v+l*S,a[3]=s*f+o*A+l*M,a[6]=s*m+o*T+l*g,a[1]=c*y+d*v+u*S,a[4]=c*f+d*A+u*M,a[7]=c*m+d*T+u*g,a[2]=h*y+p*v+x*S,a[5]=h*f+p*A+x*M,a[8]=h*m+p*T+x*g,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],l=e[6],c=e[7],d=e[8];return t*s*d-t*o*c-i*a*d+i*o*l+r*a*c-r*s*l}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],l=e[6],c=e[7],d=e[8],u=d*s-o*c,h=o*l-d*a,p=c*a-s*l,x=t*u+i*h+r*p;if(x===0)return this.set(0,0,0,0,0,0,0,0,0);let y=1/x;return e[0]=u*y,e[1]=(r*c-d*i)*y,e[2]=(o*i-r*s)*y,e[3]=h*y,e[4]=(d*t-r*l)*y,e[5]=(r*a-o*t)*y,e[6]=p*y,e[7]=(i*l-c*t)*y,e[8]=(s*t-i*a)*y,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,r,a,s,o){let l=Math.cos(a),c=Math.sin(a);return this.set(i*l,i*c,-i*(l*s+c*o)+s+e,-r*c,r*l,-r*(-c*s+l*o)+o+t,0,0,1),this}scale(e,t){return Gn("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Ec.makeScale(e,t)),this}rotate(e){return Gn("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Ec.makeRotation(-e)),this}translate(e,t){return Gn("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Ec.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<9;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Ec=new at,Qu=new at().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),ep=new at().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function a0(){let n={enabled:!0,workingColorSpace:ya,spaces:{},convert:function(r,a,s){return this.enabled===!1||a===s||!a||!s||(this.spaces[a].transfer===wt&&(r.r=si(r.r),r.g=si(r.g),r.b=si(r.b)),this.spaces[a].primaries!==this.spaces[s].primaries&&(r.applyMatrix3(this.spaces[a].toXYZ),r.applyMatrix3(this.spaces[s].fromXYZ)),this.spaces[s].transfer===wt&&(r.r=Cr(r.r),r.g=Cr(r.g),r.b=Cr(r.b))),r},workingToColorSpace:function(r,a){return this.convert(r,this.workingColorSpace,a)},colorSpaceToWorking:function(r,a){return this.convert(r,a,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===pi?va:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,a=this.workingColorSpace){return r.fromArray(this.spaces[a].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,a,s){return r.copy(this.spaces[s].fromXYZ).multiply(this.spaces[a].toXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[ya]:{primaries:e,whitePoint:i,transfer:va,toXYZ:Qu,fromXYZ:ep,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:Jt},outputColorSpaceConfig:{drawingBufferColorSpace:Jt}},[Jt]:{primaries:e,whitePoint:i,transfer:wt,toXYZ:Qu,fromXYZ:ep,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:Jt}}}),n}var mt=a0();function si(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function Cr(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var mr,wo=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let i;if(e instanceof HTMLCanvasElement)i=e;else{mr===void 0&&(mr=_a("canvas")),mr.width=e.width,mr.height=e.height;let r=mr.getContext("2d");e instanceof ImageData?r.putImageData(e,0,0):r.drawImage(e,0,0,e.width,e.height),i=mr}return i.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=_a("canvas");t.width=e.width,t.height=e.height;let i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);let r=i.getImageData(0,0,e.width,e.height),a=r.data;for(let s=0;s<a.length;s++)a[s]=si(a[s]/255)*255;return i.putImageData(r,0,0),t}else if(e.data){let t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(si(t[i]/255)*255):t[i]=si(t[i]);return{data:t,width:e.width,height:e.height}}else return et("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},s0=0,Nr=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:s0++}),this.uuid=Wr(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let a;if(Array.isArray(r)){a=[];for(let s=0,o=r.length;s<o;s++)r[s].isDataTexture?a.push(Cc(r[s].image)):a.push(Cc(r[s]))}else a=Cc(r);i.url=a}return t||(e.images[this.uuid]=i),i}};function Cc(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?wo.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(et("Texture: Unable to serialize Texture."),{})}var o0=0,Rc=new re,Qt=class n extends qn{constructor(e=n.DEFAULT_IMAGE,t=n.DEFAULT_MAPPING,i=Vn,r=Vn,a=Kt,s=er,o=Nn,l=sn,c=n.DEFAULT_ANISOTROPY,d=pi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:o0++}),this.uuid=Wr(),this.name="",this.source=new Nr(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=a,this.minFilter=s,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new rt(0,0),this.repeat=new rt(1,1),this.center=new rt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new at,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=d,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Rc).x}get height(){return this.source.getSize(Rc).y}get depth(){return this.source.getSize(Rc).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let i=e[t];if(i===void 0){et(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];if(r===void 0){et(`Texture.setValues(): property '${t}' does not exist.`);continue}r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[t]=i}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==vd)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case yo:e.x=e.x-Math.floor(e.x);break;case Vn:e.x=e.x<0?0:1;break;case vo:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case yo:e.y=e.y-Math.floor(e.y);break;case Vn:e.y=e.y<0?0:1;break;case vo:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Qt.DEFAULT_IMAGE=null;Qt.DEFAULT_MAPPING=vd;Qt.DEFAULT_ANISOTROPY=1;var Et=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,i=0,r=1){this.x=e,this.y=t,this.z=i,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,r){return this.x=e,this.y=t,this.z=i,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,a=this.w,s=e.elements;return this.x=s[0]*t+s[4]*i+s[8]*r+s[12]*a,this.y=s[1]*t+s[5]*i+s[9]*r+s[13]*a,this.z=s[2]*t+s[6]*i+s[10]*r+s[14]*a,this.w=s[3]*t+s[7]*i+s[11]*r+s[15]*a,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=ct(e.w,-1,1);this.w=2*Math.acos(t);let i=Math.sqrt(1-t*t);return i<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/i,this.y=e.y/i,this.z=e.z/i),this}setAxisAngleFromRotationMatrix(e){let t,i,r,a,l=e.elements,c=l[0],d=l[4],u=l[8],h=l[1],p=l[5],x=l[9],y=l[2],f=l[6],m=l[10];if(Math.abs(d-h)<.01&&Math.abs(u-y)<.01&&Math.abs(x-f)<.01){if(Math.abs(d+h)<.1&&Math.abs(u+y)<.1&&Math.abs(x+f)<.1&&Math.abs(c+p+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let A=(c+1)/2,T=(p+1)/2,S=(m+1)/2,M=(d+h)/4,g=(u+y)/4,_=(x+f)/4;return A>T&&A>S?A<.01?(i=0,r=.707106781,a=.707106781):(i=Math.sqrt(A),r=M/i,a=g/i):T>S?T<.01?(i=.707106781,r=0,a=.707106781):(r=Math.sqrt(T),i=M/r,a=_/r):S<.01?(i=.707106781,r=.707106781,a=0):(a=Math.sqrt(S),i=g/a,r=_/a),this.set(i,r,a,t),this}let v=Math.sqrt((f-x)*(f-x)+(u-y)*(u-y)+(h-d)*(h-d));return Math.abs(v)<.001&&(v=1),this.x=(f-x)/v,this.y=(u-y)/v,this.z=(h-d)/v,this.w=Math.acos((c+p+m-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ct(this.x,e.x,t.x),this.y=ct(this.y,e.y,t.y),this.z=ct(this.z,e.z,t.z),this.w=ct(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ct(this.x,e,t),this.y=ct(this.y,e,t),this.z=ct(this.z,e,t),this.w=ct(this.w,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ct(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},So=class extends qn{constructor(e=1,t=1,i={}){super(),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Kt,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},i),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=i.depth,this.scissor=new Et(0,0,e,t),this.scissorTest=!1,this.viewport=new Et(0,0,e,t),this.textures=[];let r=i.count;for(let a=0;a<r;a++)this.textures[a]=new Qt({width:e,height:t,depth:i.depth}),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this._setTextureOptions(i),this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveColorBuffer=i.resolveColorBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.storeMultisampledColorBuffer=i.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=i.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=i.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=i.depthTexture,this.samples=i.samples,this.multiview=i.multiview,this.useArrayDepthTexture=i.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Kt,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let i=0;i<this.textures.length;i++)this.textures[i].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,i=1){if(this.width!==e||this.height!==t||this.depth!==i){this.width=e,this.height=t,this.depth=i;for(let a=0,s=this.textures.length;a<s;a++){let o=this.textures[a],l=o.images?o.images[0]:o.image;l.width=e,l.height=t,l.depth=i,o.isData3DTexture!==!0&&(o.isArrayTexture=l.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=i),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,i=e.textures.length;t<i;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let r=Object.assign({},e.textures[t].image);this.textures[t].source=new Nr(r)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},hn=class extends So{constructor(e=1,t=1,i={}){super(e,t,i),this.isWebGLRenderTarget=!0}},wa=class extends Qt{constructor(e=null,t=1,i=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=Pt,this.minFilter=Pt,this.wrapR=Vn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var Mo=class extends Qt{constructor(e=null,t=1,i=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=Pt,this.minFilter=Pt,this.wrapR=Vn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}};var vt=class n{static{this.prototype.isMatrix4=!0}constructor(e,t,i,r,a,s,o,l,c,d,u,h,p,x,y,f){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,r,a,s,o,l,c,d,u,h,p,x,y,f)}set(e,t,i,r,a,s,o,l,c,d,u,h,p,x,y,f){let m=this.elements;return m[0]=e,m[4]=t,m[8]=i,m[12]=r,m[1]=a,m[5]=s,m[9]=o,m[13]=l,m[2]=c,m[6]=d,m[10]=u,m[14]=h,m[3]=p,m[7]=x,m[11]=y,m[15]=f,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){let t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),i.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,i=e.elements,r=1/gr.setFromMatrixColumn(e,0).length(),a=1/gr.setFromMatrixColumn(e,1).length(),s=1/gr.setFromMatrixColumn(e,2).length();return t[0]=i[0]*r,t[1]=i[1]*r,t[2]=i[2]*r,t[3]=0,t[4]=i[4]*a,t[5]=i[5]*a,t[6]=i[6]*a,t[7]=0,t[8]=i[8]*s,t[9]=i[9]*s,t[10]=i[10]*s,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,i=e.x,r=e.y,a=e.z,s=Math.cos(i),o=Math.sin(i),l=Math.cos(r),c=Math.sin(r),d=Math.cos(a),u=Math.sin(a);if(e.order==="XYZ"){let h=s*d,p=s*u,x=o*d,y=o*u;t[0]=l*d,t[4]=-l*u,t[8]=c,t[1]=p+x*c,t[5]=h-y*c,t[9]=-o*l,t[2]=y-h*c,t[6]=x+p*c,t[10]=s*l}else if(e.order==="YXZ"){let h=l*d,p=l*u,x=c*d,y=c*u;t[0]=h+y*o,t[4]=x*o-p,t[8]=s*c,t[1]=s*u,t[5]=s*d,t[9]=-o,t[2]=p*o-x,t[6]=y+h*o,t[10]=s*l}else if(e.order==="ZXY"){let h=l*d,p=l*u,x=c*d,y=c*u;t[0]=h-y*o,t[4]=-s*u,t[8]=x+p*o,t[1]=p+x*o,t[5]=s*d,t[9]=y-h*o,t[2]=-s*c,t[6]=o,t[10]=s*l}else if(e.order==="ZYX"){let h=s*d,p=s*u,x=o*d,y=o*u;t[0]=l*d,t[4]=x*c-p,t[8]=h*c+y,t[1]=l*u,t[5]=y*c+h,t[9]=p*c-x,t[2]=-c,t[6]=o*l,t[10]=s*l}else if(e.order==="YZX"){let h=s*l,p=s*c,x=o*l,y=o*c;t[0]=l*d,t[4]=y-h*u,t[8]=x*u+p,t[1]=u,t[5]=s*d,t[9]=-o*d,t[2]=-c*d,t[6]=p*u+x,t[10]=h-y*u}else if(e.order==="XZY"){let h=s*l,p=s*c,x=o*l,y=o*c;t[0]=l*d,t[4]=-u,t[8]=c*d,t[1]=h*u+y,t[5]=s*d,t[9]=p*u-x,t[2]=x*u-p,t[6]=o*d,t[10]=y*u+h}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(l0,e,c0)}lookAt(e,t,i){let r=this.elements;return ln.subVectors(e,t),ln.lengthSq()===0&&(ln.z=1),ln.normalize(),Mi.crossVectors(i,ln),Mi.lengthSq()===0&&(Math.abs(i.z)===1?ln.x+=1e-4:ln.z+=1e-4,ln.normalize(),Mi.crossVectors(i,ln)),Mi.normalize(),Ds.crossVectors(ln,Mi),r[0]=Mi.x,r[4]=Ds.x,r[8]=ln.x,r[1]=Mi.y,r[5]=Ds.y,r[9]=ln.y,r[2]=Mi.z,r[6]=Ds.z,r[10]=ln.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,a=this.elements,s=i[0],o=i[4],l=i[8],c=i[12],d=i[1],u=i[5],h=i[9],p=i[13],x=i[2],y=i[6],f=i[10],m=i[14],v=i[3],A=i[7],T=i[11],S=i[15],M=r[0],g=r[4],_=r[8],U=r[12],I=r[1],z=r[5],X=r[9],F=r[13],j=r[2],Y=r[6],H=r[10],D=r[14],Z=r[3],O=r[7],$=r[11],pe=r[15];return a[0]=s*M+o*I+l*j+c*Z,a[4]=s*g+o*z+l*Y+c*O,a[8]=s*_+o*X+l*H+c*$,a[12]=s*U+o*F+l*D+c*pe,a[1]=d*M+u*I+h*j+p*Z,a[5]=d*g+u*z+h*Y+p*O,a[9]=d*_+u*X+h*H+p*$,a[13]=d*U+u*F+h*D+p*pe,a[2]=x*M+y*I+f*j+m*Z,a[6]=x*g+y*z+f*Y+m*O,a[10]=x*_+y*X+f*H+m*$,a[14]=x*U+y*F+f*D+m*pe,a[3]=v*M+A*I+T*j+S*Z,a[7]=v*g+A*z+T*Y+S*O,a[11]=v*_+A*X+T*H+S*$,a[15]=v*U+A*F+T*D+S*pe,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[4],r=e[8],a=e[12],s=e[1],o=e[5],l=e[9],c=e[13],d=e[2],u=e[6],h=e[10],p=e[14],x=e[3],y=e[7],f=e[11],m=e[15],v=l*p-c*h,A=o*p-c*u,T=o*h-l*u,S=s*p-c*d,M=s*h-l*d,g=s*u-o*d;return t*(y*v-f*A+m*T)-i*(x*v-f*S+m*M)+r*(x*A-y*S+m*g)-a*(x*T-y*M+f*g)}determinantAffine(){let e=this.elements,t=e[0],i=e[4],r=e[8],a=e[1],s=e[5],o=e[9],l=e[2],c=e[6],d=e[10];return t*(s*d-o*c)-i*(a*d-o*l)+r*(a*c-s*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=i),this}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],a=e[3],s=e[4],o=e[5],l=e[6],c=e[7],d=e[8],u=e[9],h=e[10],p=e[11],x=e[12],y=e[13],f=e[14],m=e[15],v=t*o-i*s,A=t*l-r*s,T=t*c-a*s,S=i*l-r*o,M=i*c-a*o,g=r*c-a*l,_=d*y-u*x,U=d*f-h*x,I=d*m-p*x,z=u*f-h*y,X=u*m-p*y,F=h*m-p*f,j=v*F-A*X+T*z+S*I-M*U+g*_;if(j===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let Y=1/j;return e[0]=(o*F-l*X+c*z)*Y,e[1]=(r*X-i*F-a*z)*Y,e[2]=(y*g-f*M+m*S)*Y,e[3]=(h*M-u*g-p*S)*Y,e[4]=(l*I-s*F-c*U)*Y,e[5]=(t*F-r*I+a*U)*Y,e[6]=(f*T-x*g-m*A)*Y,e[7]=(d*g-h*T+p*A)*Y,e[8]=(s*X-o*I+c*_)*Y,e[9]=(i*I-t*X-a*_)*Y,e[10]=(x*M-y*T+m*v)*Y,e[11]=(u*T-d*M-p*v)*Y,e[12]=(o*U-s*z-l*_)*Y,e[13]=(t*z-i*U+r*_)*Y,e[14]=(y*A-x*S-f*v)*Y,e[15]=(d*S-u*A+h*v)*Y,this}scale(e){let t=this.elements,i=e.x,r=e.y,a=e.z;return t[0]*=i,t[4]*=r,t[8]*=a,t[1]*=i,t[5]*=r,t[9]*=a,t[2]*=i,t[6]*=r,t[10]*=a,t[3]*=i,t[7]*=r,t[11]*=a,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,r))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let i=Math.cos(t),r=Math.sin(t),a=1-i,s=e.x,o=e.y,l=e.z,c=a*s,d=a*o;return this.set(c*s+i,c*o-r*l,c*l+r*o,0,c*o+r*l,d*o+i,d*l-r*s,0,c*l-r*o,d*l+r*s,a*l*l+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,r,a,s){return this.set(1,i,a,0,e,1,s,0,t,r,1,0,0,0,0,1),this}compose(e,t,i){let r=this.elements,a=t._x,s=t._y,o=t._z,l=t._w,c=a+a,d=s+s,u=o+o,h=a*c,p=a*d,x=a*u,y=s*d,f=s*u,m=o*u,v=l*c,A=l*d,T=l*u,S=i.x,M=i.y,g=i.z;return r[0]=(1-(y+m))*S,r[1]=(p+T)*S,r[2]=(x-A)*S,r[3]=0,r[4]=(p-T)*M,r[5]=(1-(h+m))*M,r[6]=(f+v)*M,r[7]=0,r[8]=(x+A)*g,r[9]=(f-v)*g,r[10]=(1-(h+y))*g,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,i){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let a=this.determinantAffine();if(a===0)return i.set(1,1,1),t.identity(),this;let s=gr.set(r[0],r[1],r[2]).length(),o=gr.set(r[4],r[5],r[6]).length(),l=gr.set(r[8],r[9],r[10]).length();a<0&&(s=-s),An.copy(this);let c=1/s,d=1/o,u=1/l;return An.elements[0]*=c,An.elements[1]*=c,An.elements[2]*=c,An.elements[4]*=d,An.elements[5]*=d,An.elements[6]*=d,An.elements[8]*=u,An.elements[9]*=u,An.elements[10]*=u,t.setFromRotationMatrix(An),i.x=s,i.y=o,i.z=l,this}makePerspective(e,t,i,r,a,s,o=Sn,l=!1){let c=this.elements,d=2*a/(t-e),u=2*a/(i-r),h=(t+e)/(t-e),p=(i+r)/(i-r),x,y;if(l)x=a/(s-a),y=s*a/(s-a);else if(o===Sn)x=-(s+a)/(s-a),y=-2*s*a/(s-a);else if(o===Ir)x=-s/(s-a),y=-s*a/(s-a);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=d,c[4]=0,c[8]=h,c[12]=0,c[1]=0,c[5]=u,c[9]=p,c[13]=0,c[2]=0,c[6]=0,c[10]=x,c[14]=y,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,i,r,a,s,o=Sn,l=!1){let c=this.elements,d=2/(t-e),u=2/(i-r),h=-(t+e)/(t-e),p=-(i+r)/(i-r),x,y;if(l)x=1/(s-a),y=s/(s-a);else if(o===Sn)x=-2/(s-a),y=-(s+a)/(s-a);else if(o===Ir)x=-1/(s-a),y=-a/(s-a);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=d,c[4]=0,c[8]=0,c[12]=h,c[1]=0,c[5]=u,c[9]=0,c[13]=p,c[2]=0,c[6]=0,c[10]=x,c[14]=y,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<16;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}},gr=new re,An=new vt,l0=new re(0,0,0),c0=new re(1,1,1),Mi=new re,Ds=new re,ln=new re,tp=new vt,np=new $n,oi=class n{constructor(e=0,t=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=r}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,r=this._order){return this._x=e,this._y=t,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){let r=e.elements,a=r[0],s=r[4],o=r[8],l=r[1],c=r[5],d=r[9],u=r[2],h=r[6],p=r[10];switch(t){case"XYZ":this._y=Math.asin(ct(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-d,p),this._z=Math.atan2(-s,a)):(this._x=Math.atan2(h,c),this._z=0);break;case"YXZ":this._x=Math.asin(-ct(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(o,p),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,a),this._z=0);break;case"ZXY":this._x=Math.asin(ct(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-s,c)):(this._y=0,this._z=Math.atan2(l,a));break;case"ZYX":this._y=Math.asin(-ct(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(h,p),this._z=Math.atan2(l,a)):(this._x=0,this._z=Math.atan2(-s,c));break;case"YZX":this._z=Math.asin(ct(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-d,c),this._y=Math.atan2(-u,a)):(this._x=0,this._y=Math.atan2(o,p));break;case"XZY":this._z=Math.asin(-ct(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(h,c),this._y=Math.atan2(o,a)):(this._x=Math.atan2(-d,p),this._y=0);break;default:et("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return tp.makeRotationFromQuaternion(e),this.setFromRotationMatrix(tp,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return np.setFromEuler(this),this.setFromQuaternion(np,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};oi.DEFAULT_ORDER="XYZ";var Dr=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},d0=0,ip=new re,xr=new $n,ti=new vt,Us=new re,da=new re,h0=new re,u0=new $n,rp=new re(1,0,0),ap=new re(0,1,0),sp=new re(0,0,1),op={type:"added"},p0={type:"removed"},br={type:"childadded",child:null},Ic={type:"childremoved",child:null},Pc=!0,Lc=!0,en=class n extends qn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:d0++}),this.uuid=Wr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let e=new re,t=new oi,i=new $n,r=new re(1,1,1);function a(){i.setFromEuler(t,!1)}function s(){t.setFromQuaternion(i,void 0,!1)}t._onChange(a),i._onChange(s),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new vt},normalMatrix:{value:new at}}),this.matrix=new vt,this.matrixWorld=new vt,this.matrixAutoUpdate=Pc,this.matrixWorldAutoUpdate=Lc,this.matrixWorldNeedsUpdate=!1,this.layers=new Dr,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return xr.setFromAxisAngle(e,t),this.quaternion.multiply(xr),this}rotateOnWorldAxis(e,t){return xr.setFromAxisAngle(e,t),this.quaternion.premultiply(xr),this}rotateX(e){return this.rotateOnAxis(rp,e)}rotateY(e){return this.rotateOnAxis(ap,e)}rotateZ(e){return this.rotateOnAxis(sp,e)}translateOnAxis(e,t){return ip.copy(e).applyQuaternion(this.quaternion),this.position.add(ip.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(rp,e)}translateY(e){return this.translateOnAxis(ap,e)}translateZ(e){return this.translateOnAxis(sp,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ti.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?Us.copy(e):Us.set(e,t,i);let r=this.parent;this.updateWorldMatrix(!0,!1),da.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ti.lookAt(da,Us,this.up):ti.lookAt(Us,da,this.up),this.quaternion.setFromRotationMatrix(ti),r&&(ti.extractRotation(r.matrixWorld),xr.setFromRotationMatrix(ti),this.quaternion.premultiply(xr.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Qe("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(op),br.child=e,this.dispatchEvent(br),br.child=null):Qe("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(p0),Ic.child=e,this.dispatchEvent(Ic),Ic.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ti.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ti.multiply(e.parent.matrixWorld)),e.applyMatrix4(ti),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(op),br.child=e,this.dispatchEvent(br),br.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,r=this.children.length;i<r;i++){let s=this.children[i].getObjectByProperty(e,t);if(s!==void 0)return s}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);let r=this.children;for(let a=0,s=r.length;a<s;a++)r[a].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(da,e,h0),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(da,u0,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,i=e.y,r=e.z,a=this.matrix.elements;a[12]+=t-a[0]*t-a[4]*i-a[8]*r,a[13]+=i-a[1]*t-a[5]*i-a[9]*r,a[14]+=r-a[2]*t-a[6]*i-a[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].updateMatrixWorld(e)}updateWorldMatrix(e,t,i=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(i=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),t===!0){let a=this.children;for(let s=0,o=a.length;s<o;s++)a[s].updateWorldMatrix(!1,!0,i)}return i}toJSON(e){let t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type="InstancedMesh",r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(o=>({...o})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function a(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=a(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,d=l.length;c<d;c++){let u=l[c];a(e.shapes,u)}else a(e.shapes,l)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(a(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(a(e.materials,this.material[l]));r.material=o}else r.material=a(e.materials,this.material);if(this.children.length>0){r.children=[];for(let o=0;o<this.children.length;o++)r.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];r.animations.push(a(e.animations,l))}}if(t){let o=s(e.geometries),l=s(e.materials),c=s(e.textures),d=s(e.images),u=s(e.shapes),h=s(e.skeletons),p=s(e.animations),x=s(e.nodes);o.length>0&&(i.geometries=o),l.length>0&&(i.materials=l),c.length>0&&(i.textures=c),d.length>0&&(i.images=d),u.length>0&&(i.shapes=u),h.length>0&&(i.skeletons=h),p.length>0&&(i.animations=p),x.length>0&&(i.nodes=x)}return i.object=r,i;function s(o){let l=[];for(let c in o){let d=o[c];delete d.metadata,l.push(d)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){let r=e.children[i];this.add(r.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return Gn('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),Pc}static set DEFAULT_MATRIX_AUTO_UPDATE(e){Gn('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),Pc=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return Gn('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Lc}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){Gn('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Lc=e}};en.DEFAULT_UP=new re(0,1,0);var Wn=class extends en{constructor(){super(),this.isGroup=!0,this.type="Group"}},f0={type:"move"},Ur=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Wn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Wn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new re,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new re),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Wn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new re,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new re,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let r=null,a=null,s=null,o=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){s=!0;for(let y of e.hand.values()){let f=t.getJointPose(y,i),m=this._getHandJoint(c,y);f!==null&&(m.matrix.fromArray(f.transform.matrix),m.matrix.decompose(m.position,m.quaternion,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=f.radius),m.visible=f!==null}let d=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],h=d.position.distanceTo(u.position),p=.02,x=.005;c.inputState.pinching&&h>p+x?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&h<=p-x&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(a=t.getPose(e.gripSpace,i),a!==null&&(l.matrix.fromArray(a.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,a.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(a.linearVelocity)):l.hasLinearVelocity=!1,a.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(a.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,i),r===null&&a!==null&&(r=a),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(f0)))}return o!==null&&(o.visible=r!==null),l!==null&&(l.visible=a!==null),c!==null&&(c.visible=s!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let i=new Wn;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}},xf={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},En={h:0,s:0,l:0},Xi={h:0,s:0,l:0};function Nc(n,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?n+(e-n)*6*t:t<1/2?e:t<2/3?n+(e-n)*6*(2/3-t):n}var st=class{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){let r=e;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Jt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,mt.colorSpaceToWorking(this,t),this}setRGB(e,t,i,r=mt.workingColorSpace){return this.r=e,this.g=t,this.b=i,mt.colorSpaceToWorking(this,r),this}setHSL(e,t,i,r=mt.workingColorSpace){if(e=Ld(e,1),t=ct(t,0,1),i=ct(i,0,1),t===0)this.r=this.g=this.b=i;else{let a=i<=.5?i*(1+t):i+t-i*t,s=2*i-a;this.r=Nc(s,a,e+1/3),this.g=Nc(s,a,e),this.b=Nc(s,a,e-1/3)}return mt.colorSpaceToWorking(this,r),this}setStyle(e,t=Jt){function i(a){a!==void 0&&parseFloat(a)<1&&et("Color: Alpha component of "+e+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let a,s=r[1],o=r[2];switch(s){case"rgb":case"rgba":if(a=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(a[4]),this.setRGB(Math.min(255,parseInt(a[1],10))/255,Math.min(255,parseInt(a[2],10))/255,Math.min(255,parseInt(a[3],10))/255,t);if(a=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(a[4]),this.setRGB(Math.min(100,parseFloat(a[1]))/100,Math.min(100,parseFloat(a[2]))/100,Math.min(100,parseFloat(a[3]))/100,t);break;case"hsl":case"hsla":if(a=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(a[4]),this.setHSL(parseFloat(a[1])/360,parseFloat(a[2])/100,parseFloat(a[3])/100,t);break;default:et("Color: Unknown color model "+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let a=r[1],s=a.length;if(s===3)return this.setRGB(parseInt(a.charAt(0),16)/15,parseInt(a.charAt(1),16)/15,parseInt(a.charAt(2),16)/15,t);if(s===6)return this.setHex(parseInt(a,16),t);et("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Jt){let i=xf[e.toLowerCase()];return i!==void 0?this.setHex(i,t):et("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=si(e.r),this.g=si(e.g),this.b=si(e.b),this}copyLinearToSRGB(e){return this.r=Cr(e.r),this.g=Cr(e.g),this.b=Cr(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Jt){return mt.workingToColorSpace(Yt.copy(this),e),Math.round(ct(Yt.r*255,0,255))*65536+Math.round(ct(Yt.g*255,0,255))*256+Math.round(ct(Yt.b*255,0,255))}getHexString(e=Jt){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=mt.workingColorSpace){mt.workingToColorSpace(Yt.copy(this),t);let i=Yt.r,r=Yt.g,a=Yt.b,s=Math.max(i,r,a),o=Math.min(i,r,a),l,c,d=(o+s)/2;if(o===s)l=0,c=0;else{let u=s-o;switch(c=d<=.5?u/(s+o):u/(2-s-o),s){case i:l=(r-a)/u+(r<a?6:0);break;case r:l=(a-i)/u+2;break;case a:l=(i-r)/u+4;break}l/=6}return e.h=l,e.s=c,e.l=d,e}getRGB(e,t=mt.workingColorSpace){return mt.workingToColorSpace(Yt.copy(this),t),e.r=Yt.r,e.g=Yt.g,e.b=Yt.b,e}getStyle(e=Jt){mt.workingToColorSpace(Yt.copy(this),e);let t=Yt.r,i=Yt.g,r=Yt.b;return e!==Jt?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(i*255)},${Math.round(r*255)})`}offsetHSL(e,t,i){return this.getHSL(En),this.setHSL(En.h+e,En.s+t,En.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(En),e.getHSL(Xi),En.s===0&&(En.h=Xi.h),Xi.s===0&&(Xi.h=En.h);let i=xa(En.h,Xi.h,t),r=xa(En.s,Xi.s,t),a=xa(En.l,Xi.l,t);return this.setHSL(i,r,a),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,i=this.g,r=this.b,a=e.elements;return this.r=a[0]*t+a[3]*i+a[6]*r,this.g=a[1]*t+a[4]*i+a[7]*r,this.b=a[2]*t+a[5]*i+a[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Yt=new st;st.NAMES=xf;var Sa=class extends en{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new oi,this.environmentIntensity=1,this.environmentRotation=new oi,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},Cn=new re,ni=new re,Dc=new re,ii=new re,yr=new re,vr=new re,lp=new re,Uc=new re,Fc=new re,Oc=new re,Bc=new Et,zc=new Et,Hc=new Et,Ma=class n{constructor(e=new re,t=new re,i=new re){this.a=e,this.b=t,this.c=i}static getNormal(e,t,i,r){r.subVectors(i,t),Cn.subVectors(e,t),r.cross(Cn);let a=r.lengthSq();return a>0?r.multiplyScalar(1/Math.sqrt(a)):r.set(0,0,0)}static getBarycoord(e,t,i,r,a){Cn.subVectors(r,t),ni.subVectors(i,t),Dc.subVectors(e,t);let s=Cn.dot(Cn),o=Cn.dot(ni),l=Cn.dot(Dc),c=ni.dot(ni),d=ni.dot(Dc),u=s*c-o*o;if(u===0)return a.set(0,0,0),null;let h=1/u,p=(c*l-o*d)*h,x=(s*d-o*l)*h;return a.set(1-p-x,x,p)}static containsPoint(e,t,i,r){return this.getBarycoord(e,t,i,r,ii)===null?!1:ii.x>=0&&ii.y>=0&&ii.x+ii.y<=1}static getInterpolation(e,t,i,r,a,s,o,l){return this.getBarycoord(e,t,i,r,ii)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(a,ii.x),l.addScaledVector(s,ii.y),l.addScaledVector(o,ii.z),l)}static getInterpolatedAttribute(e,t,i,r,a,s){return Bc.setScalar(0),zc.setScalar(0),Hc.setScalar(0),Bc.fromBufferAttribute(e,t),zc.fromBufferAttribute(e,i),Hc.fromBufferAttribute(e,r),s.setScalar(0),s.addScaledVector(Bc,a.x),s.addScaledVector(zc,a.y),s.addScaledVector(Hc,a.z),s}static isFrontFacing(e,t,i,r){return Cn.subVectors(i,t),ni.subVectors(e,t),Cn.cross(ni).dot(r)<0}set(e,t,i){return this.a.copy(e),this.b.copy(t),this.c.copy(i),this}setFromPointsAndIndices(e,t,i,r){return this.a.copy(e[t]),this.b.copy(e[i]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,i,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,i),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Cn.subVectors(this.c,this.b),ni.subVectors(this.a,this.b),Cn.cross(ni).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return n.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return n.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,i,r,a){return n.getInterpolation(e,this.a,this.b,this.c,t,i,r,a)}containsPoint(e){return n.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return n.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let i=this.a,r=this.b,a=this.c,s,o;yr.subVectors(r,i),vr.subVectors(a,i),Uc.subVectors(e,i);let l=yr.dot(Uc),c=vr.dot(Uc);if(l<=0&&c<=0)return t.copy(i);Fc.subVectors(e,r);let d=yr.dot(Fc),u=vr.dot(Fc);if(d>=0&&u<=d)return t.copy(r);let h=l*u-d*c;if(h<=0&&l>=0&&d<=0&&l-d>0)return s=l/(l-d),t.copy(i).addScaledVector(yr,s);Oc.subVectors(e,a);let p=yr.dot(Oc),x=vr.dot(Oc);if(x>=0&&p<=x)return t.copy(a);let y=p*c-l*x;if(y<=0&&c>=0&&x<=0)return o=c/(c-x),t.copy(i).addScaledVector(vr,o);let f=d*x-p*u;if(f<=0&&u-d>=0&&p-x>=0)return lp.subVectors(a,r),o=(u-d)/(u-d+(p-x)),t.copy(r).addScaledVector(lp,o);let m=1/(f+y+h);return s=y*m,o=h*m,t.copy(i).addScaledVector(yr,s).addScaledVector(vr,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Yn=class{constructor(e=new re(1/0,1/0,1/0),t=new re(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(Rn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(Rn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let i=Rn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let i=e.geometry;if(i!==void 0){let a=i.getAttribute("position");if(t===!0&&a!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let s=0,o=a.count;s<o;s++)e.isMesh===!0?e.getVertexPosition(s,Rn):Rn.fromBufferAttribute(a,s),Rn.applyMatrix4(e.matrixWorld),this.expandByPoint(Rn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Fs.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Fs.copy(i.boundingBox)),Fs.applyMatrix4(e.matrixWorld),this.union(Fs)}let r=e.children;for(let a=0,s=r.length;a<s;a++)this.expandByObject(r[a],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return e.isEmpty()?!1:(this.clampPoint(e.center,Rn),Rn.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(ha),Os.subVectors(this.max,ha),_r.subVectors(e.a,ha),wr.subVectors(e.b,ha),Sr.subVectors(e.c,ha),!Vc(m0,_r,wr,Sr,Os)))return!1;ki.subVectors(wr,_r),Ti.subVectors(Sr,wr),qi.subVectors(_r,Sr);let t=[0,-ki.z,ki.y,0,-Ti.z,Ti.y,0,-qi.z,qi.y,ki.z,0,-ki.x,Ti.z,0,-Ti.x,qi.z,0,-qi.x,-ki.y,ki.x,0,-Ti.y,Ti.x,0,-qi.y,qi.x,0];return Vc(t,_r,wr,Sr,Os)?(Bs.crossVectors(ki,Ti),t=[Bs.x,Bs.y,Bs.z],Vc(t,_r,wr,Sr,Os)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Rn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Rn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(ri[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ri[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ri[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ri[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ri[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ri[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ri[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ri[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ri),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ri=[new re,new re,new re,new re,new re,new re,new re,new re],Rn=new re,Fs=new Yn,_r=new re,wr=new re,Sr=new re,ki=new re,Ti=new re,qi=new re,ha=new re,Os=new re,Bs=new re,$i=new re,m0=[1,0,0,0,1,0,0,0,1];function Vc(n,e,t,i,r){for(let a=0,s=n.length-3;a<=s;a+=3){$i.fromArray(n,a);let o=r.x*Math.abs($i.x)+r.y*Math.abs($i.y)+r.z*Math.abs($i.z),l=e.dot($i),c=t.dot($i),d=i.dot($i);if(Math.max(-Math.max(l,c,d),Math.min(l,c,d))>o)return!1}return!0}var Ft=new re,zs=new rt,g0=0,rn=class extends qn{constructor(e,t,i=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:g0++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=df,this.updateRanges=[],this.gpuType=fn,this.version=0,this._normalizationScale=e!==void 0?Nd(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let r=0,a=this.itemSize;r<a;r++)this.array[e+r]=t.array[i+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)zs.fromBufferAttribute(this,t),zs.applyMatrix3(e),this.setXY(t,zs.x,zs.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)Ft.fromBufferAttribute(this,t),Ft.applyMatrix3(e),this.setXYZ(t,Ft.x,Ft.y,Ft.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)Ft.fromBufferAttribute(this,t),Ft.applyMatrix4(e),this.setXYZ(t,Ft.x,Ft.y,Ft.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)Ft.fromBufferAttribute(this,t),Ft.applyNormalMatrix(e),this.setXYZ(t,Ft.x,Ft.y,Ft.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)Ft.fromBufferAttribute(this,t),Ft.transformDirection(e),this.setXYZ(t,Ft.x,Ft.y,Ft.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=this._denormalize(i)),i}setComponent(e,t,i){return this.normalized&&(i=this._normalize(i)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),i=this._normalize(i),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this}setXYZW(e,t,i,r,a){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),i=this._normalize(i),r=this._normalize(r),a=this._normalize(a)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this.array[e+3]=a,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):mf(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):gf(e,this.array)}};var ka=class extends rn{constructor(e,t,i){super(new Uint16Array(e),t,i)}};var Ta=class extends rn{constructor(e,t,i){super(new Uint32Array(e),t,i)}};var Mt=class extends rn{constructor(e,t,i){super(new Float32Array(e),t,i)}},x0=new Yn,ua=new re,Gc=new re,li=class{constructor(e=new re,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let i=this.center;t!==void 0?i.copy(t):x0.setFromPoints(e).getCenter(i);let r=0;for(let a=0,s=e.length;a<s;a++)r=Math.max(r,i.distanceToSquared(e[a]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;ua.subVectors(e,this.center);let t=ua.lengthSq();if(t>this.radius*this.radius){let i=Math.sqrt(t),r=(i-this.radius)*.5;this.center.addScaledVector(ua,r/i),this.radius+=r}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Gc.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(ua.copy(e.center).add(Gc)),this.expandByPoint(ua.copy(e.center).sub(Gc))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},b0=0,wn=new vt,Wc=new en,Mr=new re,cn=new Yn,pa=new Yn,zn=new re,Hs=new re,Vs=new re,Gt=class n extends qn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:b0++}),this.uuid=Wr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Hg(e)?Ta:ka)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let a=new at().getNormalMatrix(e);i.applyNormalMatrix(a),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return wn.makeRotationFromQuaternion(e),this.applyMatrix4(wn),this}rotateX(e){return wn.makeRotationX(e),this.applyMatrix4(wn),this}rotateY(e){return wn.makeRotationY(e),this.applyMatrix4(wn),this}rotateZ(e){return wn.makeRotationZ(e),this.applyMatrix4(wn),this}translate(e,t,i){return wn.makeTranslation(e,t,i),this.applyMatrix4(wn),this}scale(e,t,i){return wn.makeScale(e,t,i),this.applyMatrix4(wn),this}lookAt(e){return Wc.lookAt(e),Wc.updateMatrix(),this.applyMatrix4(Wc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Mr).negate(),this.translate(Mr.x,Mr.y,Mr.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let i=[];for(let r=0,a=e.length;r<a;r++){let s=e[r];i.push(s.x,s.y,s.z||0)}this.setAttribute("position",new Mt(i,3))}else{let i=Math.min(e.length,t.count);for(let r=0;r<i;r++){let a=e[r];t.setXYZ(r,a.x,a.y,a.z||0)}e.length>t.count&&et("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Yn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Qe("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new re(-1/0,-1/0,-1/0),new re(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,r=t.length;i<r;i++){let a=t[i];cn.setFromBufferAttribute(a),this.morphTargetsRelative?(Hs.addVectors(this.boundingBox.min,cn.min),Vs.addVectors(this.boundingBox.max,cn.max),this.boundingBox.expandByPoint(Hs),this.boundingBox.expandByPoint(Vs)):(this.boundingBox.expandByPoint(cn.min),this.boundingBox.expandByPoint(cn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Qe('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new li);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Qe("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new re,1/0);return}if(e){let i=this.boundingSphere.center;if(cn.setFromBufferAttribute(e),t)for(let a=0,s=t.length;a<s;a++){let o=t[a];pa.setFromBufferAttribute(o),this.morphTargetsRelative?(Hs.addVectors(cn.min,pa.min),Vs.addVectors(cn.max,pa.max),cn.expandByPoint(Hs),cn.expandByPoint(Vs)):(cn.expandByPoint(pa.min),cn.expandByPoint(pa.max))}cn.getCenter(i);let r=0;for(let a=0,s=e.count;a<s;a++)zn.fromBufferAttribute(e,a),r=Math.max(r,i.distanceToSquared(zn));if(t)for(let a=0,s=t.length;a<s;a++){let o=t[a],l=this.morphTargetsRelative;for(let c=0,d=o.count;c<d;c++)zn.fromBufferAttribute(o,c),l&&(Mr.fromBufferAttribute(e,c),zn.add(Mr)),r=Math.max(r,i.distanceToSquared(zn))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&Qe('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){Qe("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=t.position,r=t.normal,a=t.uv,s=this.getAttribute("tangent");(s===void 0||s.count!==i.count)&&(s=new rn(new Float32Array(4*i.count),4),this.setAttribute("tangent",s));let o=[],l=[],c=new Uint8Array(i.count);for(let U=0;U<i.count;U++)o[U]=new re,l[U]=new re;let d=new re,u=new re,h=new re,p=new rt,x=new rt,y=new rt,f=new re,m=new re;function v(U,I,z){c[U]=c[I]=c[z]=1,d.fromBufferAttribute(i,U),u.fromBufferAttribute(i,I),h.fromBufferAttribute(i,z),p.fromBufferAttribute(a,U),x.fromBufferAttribute(a,I),y.fromBufferAttribute(a,z),u.sub(d),h.sub(d),x.sub(p),y.sub(p);let X=1/(x.x*y.y-y.x*x.y);isFinite(X)&&(f.copy(u).multiplyScalar(y.y).addScaledVector(h,-x.y).multiplyScalar(X),m.copy(h).multiplyScalar(x.x).addScaledVector(u,-y.x).multiplyScalar(X),o[U].add(f),o[I].add(f),o[z].add(f),l[U].add(m),l[I].add(m),l[z].add(m))}let A=this.groups;A.length===0&&(A=[{start:0,count:e.count}]);for(let U=0,I=A.length;U<I;++U){let z=A[U],X=z.start,F=z.count;for(let j=X,Y=Math.min(e.count,X+F);j<Y;j+=3)v(e.getX(j+0),e.getX(j+1),e.getX(j+2))}let T=new re,S=new re,M=new re,g=new re;function _(U){M.fromBufferAttribute(r,U),g.copy(M);let I=o[U];T.copy(I),T.sub(M.multiplyScalar(M.dot(I))).normalize(),T.lengthSq()===0&&(Math.abs(g.x)<.9?T.set(1,0,0):T.set(0,1,0),T.crossVectors(g,T).normalize()),S.crossVectors(g,I);let X=S.dot(l[U])<0?-1:1;s.setXYZW(U,T.x,T.y,T.z,X)}for(let U=0,I=i.count;U<I;++U)c[U]&&_(U);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==t.count)i=new rn(new Float32Array(t.count*3),3),this.setAttribute("normal",i);else for(let h=0,p=i.count;h<p;h++)i.setXYZ(h,0,0,0);let r=new re,a=new re,s=new re,o=new re,l=new re,c=new re,d=new re,u=new re;if(e)for(let h=0,p=e.count;h<p;h+=3){let x=e.getX(h+0),y=e.getX(h+1),f=e.getX(h+2);r.fromBufferAttribute(t,x),a.fromBufferAttribute(t,y),s.fromBufferAttribute(t,f),d.subVectors(s,a),u.subVectors(r,a),d.cross(u),o.fromBufferAttribute(i,x),l.fromBufferAttribute(i,y),c.fromBufferAttribute(i,f),o.add(d),l.add(d),c.add(d),i.setXYZ(x,o.x,o.y,o.z),i.setXYZ(y,l.x,l.y,l.z),i.setXYZ(f,c.x,c.y,c.z)}else for(let h=0,p=t.count;h<p;h+=3)r.fromBufferAttribute(t,h+0),a.fromBufferAttribute(t,h+1),s.fromBufferAttribute(t,h+2),d.subVectors(s,a),u.subVectors(r,a),d.cross(u),i.setXYZ(h+0,d.x,d.y,d.z),i.setXYZ(h+1,d.x,d.y,d.z),i.setXYZ(h+2,d.x,d.y,d.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)zn.fromBufferAttribute(e,t),zn.normalize(),e.setXYZ(t,zn.x,zn.y,zn.z)}toNonIndexed(){function e(o,l){let c=o.array,d=o.itemSize,u=o.normalized,h=new c.constructor(l.length*d),p=0,x=0;for(let y=0,f=l.length;y<f;y++){o.isInterleavedBufferAttribute?p=l[y]*o.data.stride+o.offset:p=l[y]*d;for(let m=0;m<d;m++)h[x++]=c[p++]}return new rn(h,d,u)}if(this.index===null)return et("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new n,i=this.index.array,r=this.attributes;for(let o in r){let l=r[o],c=e(l,i);t.setAttribute(o,c)}let a=this.morphAttributes;for(let o in a){let l=[],c=a[o];for(let d=0,u=c.length;d<u;d++){let h=c[d],p=e(h,i);l.push(p)}t.morphAttributes[o]=l}t.morphTargetsRelative=this.morphTargetsRelative;let s=this.groups;for(let o=0,l=s.length;o<l;o++){let c=s[o];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let i=this.attributes;for(let l in i){let c=i[l];e.data.attributes[l]=c.toJSON(e.data)}let r={},a=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],d=[];for(let u=0,h=c.length;u<h;u++){let p=c[u];d.push(p.toJSON(e.data))}d.length>0&&(r[l]=d,a=!0)}a&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let s=this.groups;s.length>0&&(e.data.groups=JSON.parse(JSON.stringify(s)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let i=e.index;i!==null&&this.setIndex(i.clone());let r=e.attributes;for(let c in r){let d=r[c];this.setAttribute(c,d.clone(t))}let a=e.morphAttributes;for(let c in a){let d=[],u=a[c];for(let h=0,p=u.length;h<p;h++)d.push(u[h].clone(t));this.morphAttributes[c]=d}this.morphTargetsRelative=e.morphTargetsRelative;let s=e.groups;for(let c=0,d=s.length;c<d;c++){let u=s[c];this.addGroup(u.start,u.count,u.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Xc=new re,y0=new re,v0=new at,In=class{constructor(e=new re(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,i,r){return this.normal.set(e,t,i),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,i){let r=Xc.subVectors(i,t).cross(y0.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,i=!0){let r=e.delta(Xc),a=this.normal.dot(r);if(a===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let s=-(e.start.dot(this.normal)+this.constant)/a;return i===!0&&(s<0||s>1)?null:t.copy(e.start).addScaledVector(r,s)}intersectsLine(e){let t=this.distanceToPoint(e.start),i=this.distanceToPoint(e.end);return t<0&&i>0||i<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let i=t||v0.getNormalMatrix(e),r=this.coplanarPoint(Xc).applyMatrix4(e),a=this.normal.applyMatrix3(i).normalize();return this.constant=-r.dot(a),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},_0=0,ci=class extends qn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:_0++}),this.uuid=Wr(),this.name="",this.type="Material",this.blending=Vr,this.side=Pi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=dd,this.blendDst=hd,this.blendEquation=Qi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new st(0,0,0),this.blendAlpha=0,this.depthFunc=Rr,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=rf,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=ho,this.stencilZFail=ho,this.stencilZPass=ho,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let i=e[t];if(i===void 0){et(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];if(r===void 0){et(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}r&&r.isColor?r.set(i):r&&r.isVector2&&i&&i.isVector2||r&&r.isEuler&&i&&i.isEuler||r&&r.isVector3&&i&&i.isVector3?r.copy(i):this[t]=i}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let i={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,i.blending=this.blending,i.side=this.side,i.shadowSide=this.shadowSide,i.vertexColors=this.vertexColors,i.opacity=this.opacity,i.transparent=this.transparent,i.blendSrc=this.blendSrc,i.blendDst=this.blendDst,i.blendEquation=this.blendEquation,i.blendSrcAlpha=this.blendSrcAlpha,i.blendDstAlpha=this.blendDstAlpha,i.blendEquationAlpha=this.blendEquationAlpha,i.blendColor=this.blendColor.getHex(),i.blendAlpha=this.blendAlpha,i.depthFunc=this.depthFunc,i.depthTest=this.depthTest,i.depthWrite=this.depthWrite,i.colorWrite=this.colorWrite,i.clipIntersection=this.clipIntersection,i.clipShadows=this.clipShadows,i.stencilWriteMask=this.stencilWriteMask,i.stencilFunc=this.stencilFunc,i.stencilRef=this.stencilRef,i.stencilFuncMask=this.stencilFuncMask,i.stencilFail=this.stencilFail,i.stencilZFail=this.stencilZFail,i.stencilZPass=this.stencilZPass,i.stencilWrite=this.stencilWrite,i.polygonOffset=this.polygonOffset,i.polygonOffsetFactor=this.polygonOffsetFactor,i.polygonOffsetUnits=this.polygonOffsetUnits,i.dithering=this.dithering,i.alphaTest=this.alphaTest,i.alphaHash=this.alphaHash,i.alphaToCoverage=this.alphaToCoverage,i.premultipliedAlpha=this.premultipliedAlpha,i.forceSinglePass=this.forceSinglePass,i.allowOverride=this.allowOverride,i.visible=this.visible,i.toneMapped=this.toneMapped,i.name=this.name,this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(i.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(i.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(i.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(i.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(i.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(i.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(i.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(e).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(e).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(e).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(e).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(e).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(i.clippingPlanes=this.clippingPlanes.map(a=>a.toJSON())),this.rotation!==void 0&&(i.rotation=this.rotation),this.depthPacking!==void 0&&(i.depthPacking=this.depthPacking),this.linewidth!==void 0&&(i.linewidth=this.linewidth),this.linecap!==void 0&&(i.linecap=this.linecap),this.linejoin!==void 0&&(i.linejoin=this.linejoin),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.wireframe!==void 0&&(i.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(i.flatShading=this.flatShading),this.fog!==void 0&&(i.fog=this.fog),Object.keys(this.userData).length>0&&(i.userData=this.userData);function r(a){let s=[];for(let o in a){let l=a[o];delete l.metadata,s.push(l)}return s}if(t){let a=r(e.textures),s=r(e.images);a.length>0&&(i.textures=a),s.length>0&&(i.images=s)}return i}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new st().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(i=>new In().fromJSON(i))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let i=e.normalScale;Array.isArray(i)===!1&&(i=[i,i]),this.normalScale=new rt().fromArray(i)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new rt().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,i=null;if(t!==null){let r=t.length;i=new Array(r);for(let a=0;a!==r;++a)i[a]=t[a].clone()}return this.clippingPlanes=i,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}};var ai=new re,qc=new re,Gs=new re,Ws=new re,Fr=class{constructor(e=new re,t=new re(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ai)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let i=t.dot(this.direction);return i<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=ai.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ai.copy(this.origin).addScaledVector(this.direction,t),ai.distanceToSquared(e))}distanceSqToSegment(e,t,i,r){qc.copy(e).add(t).multiplyScalar(.5),Gs.copy(t).sub(e).normalize(),Ws.copy(this.origin).sub(qc);let a=e.distanceTo(t)*.5,s=-this.direction.dot(Gs),o=Ws.dot(this.direction),l=-Ws.dot(Gs),c=Ws.lengthSq(),d=Math.abs(1-s*s),u,h,p,x;if(d>0)if(u=s*l-o,h=s*o-l,x=a*d,u>=0)if(h>=-x)if(h<=x){let y=1/d;u*=y,h*=y,p=u*(u+s*h+2*o)+h*(s*u+h+2*l)+c}else h=a,u=Math.max(0,-(s*h+o)),p=-u*u+h*(h+2*l)+c;else h=-a,u=Math.max(0,-(s*h+o)),p=-u*u+h*(h+2*l)+c;else h<=-x?(u=Math.max(0,-(-s*a+o)),h=u>0?-a:Math.min(Math.max(-a,-l),a),p=-u*u+h*(h+2*l)+c):h<=x?(u=0,h=Math.min(Math.max(-a,-l),a),p=h*(h+2*l)+c):(u=Math.max(0,-(s*a+o)),h=u>0?a:Math.min(Math.max(-a,-l),a),p=-u*u+h*(h+2*l)+c);else h=s>0?-a:a,u=Math.max(0,-(s*h+o)),p=-u*u+h*(h+2*l)+c;return i&&i.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(qc).addScaledVector(Gs,h),p}intersectSphere(e,t){if(e.radius<0)return null;ai.subVectors(e.center,this.origin);let i=ai.dot(this.direction),r=ai.dot(ai)-i*i,a=e.radius*e.radius;if(r>a)return null;let s=Math.sqrt(a-r),o=i-s,l=i+s;return l<0?null:o<0?this.at(l,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(e.normal)+e.constant)/t;return i>=0?i:null}intersectPlane(e,t){let i=this.distanceToPlane(e);return i===null?null:this.at(i,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let i,r,a,s,o,l,c=1/this.direction.x,d=1/this.direction.y,u=1/this.direction.z,h=this.origin;return c>=0?(i=(e.min.x-h.x)*c,r=(e.max.x-h.x)*c):(i=(e.max.x-h.x)*c,r=(e.min.x-h.x)*c),d>=0?(a=(e.min.y-h.y)*d,s=(e.max.y-h.y)*d):(a=(e.max.y-h.y)*d,s=(e.min.y-h.y)*d),i>s||a>r||((a>i||isNaN(i))&&(i=a),(s<r||isNaN(r))&&(r=s),u>=0?(o=(e.min.z-h.z)*u,l=(e.max.z-h.z)*u):(o=(e.max.z-h.z)*u,l=(e.min.z-h.z)*u),i>l||o>r)||((o>i||i!==i)&&(i=o),(l<r||r!==r)&&(r=l),r<0)?null:this.at(i>=0?i:r,t)}intersectsBox(e){return this.intersectBox(e,ai)!==null}intersectTriangle(e,t,i,r,a){let s=this.origin,o=this.direction,l=o.x,c=o.y,d=o.z,u=e.x-s.x,h=e.y-s.y,p=e.z-s.z,x=t.x-s.x,y=t.y-s.y,f=t.z-s.z,m=i.x-s.x,v=i.y-s.y,A=i.z-s.z,T=Math.abs(l),S=Math.abs(c),M=Math.abs(d),g,_,U,I,z,X,F,j,Y,H,D,Z;if(T>=S&&T>=M?(U=l,X=u,Y=x,Z=m,l>=0?(g=c,_=d,I=h,z=p,F=y,j=f,H=v,D=A):(g=d,_=c,I=p,z=h,F=f,j=y,H=A,D=v)):S>=M?(U=c,X=h,Y=y,Z=v,c>=0?(g=d,_=l,I=p,z=u,F=f,j=x,H=A,D=m):(g=l,_=d,I=u,z=p,F=x,j=f,H=m,D=A)):(U=d,X=p,Y=f,Z=A,d>=0?(g=l,_=c,I=u,z=h,F=x,j=y,H=m,D=v):(g=c,_=l,I=h,z=u,F=y,j=x,H=v,D=m)),U===0)return null;let O=g/U,$=_/U,pe=1/U,_e=I-O*X,Ie=z-$*X,K=F-O*Y,we=j-$*Y,be=H-O*Z,Q=D-$*Z,ne=be*we-Q*K,Me=_e*Q-Ie*be,ee=K*Ie-we*_e;if(r){if(ne<0||Me<0||ee<0)return null}else if((ne<0||Me<0||ee<0)&&(ne>0||Me>0||ee>0))return null;let ae=ne+Me+ee;if(ae===0)return null;let xe=pe*(ne*X+Me*Y+ee*Z);return(ae>0?xe<0:xe>0)?null:this.at(xe/ae,a)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},ko=class extends ci{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new st(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new oi,this.combine=ud,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},cp=new vt,Yi=new Fr,Xs=new li,dp=new re,qs=new re,$s=new re,Ys=new re,hp=new re,up=new re,pp=new re,js=new rt,Zs=new rt,Js=new rt,$c=new Et,Ks=new Et,fp=new re,Qs=new re,Dt=class extends en{constructor(e=new Gt,t=new ko){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let r=t[i[0]];if(r!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let a=0,s=r.length;a<s;a++){let o=r[a].name||String(a);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=a}}}}getVertexPosition(e,t){return this.getVertexAttribute("position",e,t)}getVertexAttribute(e,t,i){let r=this.geometry,a=r.attributes[e],s=r.morphAttributes[e],o=r.morphTargetsRelative;i.fromBufferAttribute(a,t);let l=this.morphTargetInfluences;if(s&&l){Ks.setScalar(0);for(let c=0,d=s.length;c<d;c++){let u=l[c];u!==0&&($c.fromBufferAttribute(s[c],t),o?Ks.addScaledVector($c,u):Ks.addScaledVector($c.sub(i),u))}i.add(Ks)}return i}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let i=this.geometry,r=this.material,a=this.matrixWorld;r!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Xs.copy(i.boundingSphere),Xs.applyMatrix4(a),Yi.copy(e.ray).recast(e.near),!(Xs.containsPoint(Yi.origin)===!1&&(Yi.intersectSphere(Xs,dp)===null||Yi.origin.distanceToSquared(dp)>(e.far-e.near)**2))&&(cp.copy(a).invert(),Yi.copy(e.ray).applyMatrix4(cp),!(i.boundingBox!==null&&Yi.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(e,t,Yi)))}_computeIntersections(e,t,i){let r,a=this.geometry,s=this.material,o=a.index,l=a.attributes.position,c=a.attributes.uv,d=a.attributes.uv1,u=a.attributes.normal,h=a.groups,p=a.drawRange;if(o!==null)if(Array.isArray(s))for(let x=0,y=h.length;x<y;x++){let f=h[x],m=s[f.materialIndex],v=Math.max(f.start,p.start),A=Math.min(o.count,Math.min(f.start+f.count,p.start+p.count));for(let T=v,S=A;T<S;T+=3){let M=o.getX(T),g=o.getX(T+1),_=o.getX(T+2);r=eo(this,m,e,i,c,d,u,M,g,_),r&&(r.faceIndex=Math.floor(T/3),r.face.materialIndex=f.materialIndex,t.push(r))}}else{let x=Math.max(0,p.start),y=Math.min(o.count,p.start+p.count);for(let f=x,m=y;f<m;f+=3){let v=o.getX(f),A=o.getX(f+1),T=o.getX(f+2);r=eo(this,s,e,i,c,d,u,v,A,T),r&&(r.faceIndex=Math.floor(f/3),t.push(r))}}else if(l!==void 0)if(Array.isArray(s))for(let x=0,y=h.length;x<y;x++){let f=h[x],m=s[f.materialIndex],v=Math.max(f.start,p.start),A=Math.min(l.count,Math.min(f.start+f.count,p.start+p.count));for(let T=v,S=A;T<S;T+=3){let M=T,g=T+1,_=T+2;r=eo(this,m,e,i,c,d,u,M,g,_),r&&(r.faceIndex=Math.floor(T/3),r.face.materialIndex=f.materialIndex,t.push(r))}}else{let x=Math.max(0,p.start),y=Math.min(l.count,p.start+p.count);for(let f=x,m=y;f<m;f+=3){let v=f,A=f+1,T=f+2;r=eo(this,s,e,i,c,d,u,v,A,T),r&&(r.faceIndex=Math.floor(f/3),t.push(r))}}}};function w0(n,e,t,i,r,a,s,o){let l;if(e.side===tn?l=i.intersectTriangle(s,a,r,!0,o):l=i.intersectTriangle(r,a,s,e.side===Pi,o),l===null)return null;Qs.copy(o),Qs.applyMatrix4(n.matrixWorld);let c=t.ray.origin.distanceTo(Qs);return c<t.near||c>t.far?null:{distance:c,point:Qs.clone(),object:n}}function eo(n,e,t,i,r,a,s,o,l,c){n.getVertexAttribute("position",o,qs),n.getVertexAttribute("position",l,$s),n.getVertexAttribute("position",c,Ys);let d=w0(n,e,t,i,qs,$s,Ys,fp);if(d){let u=new re;Ma.getBarycoord(fp,qs,$s,Ys,u),r&&(n.getVertexAttribute("uv",o,js),n.getVertexAttribute("uv",l,Zs),n.getVertexAttribute("uv",c,Js),d.uv=new rt().addScaledVector(js,u.x).addScaledVector(Zs,u.y).addScaledVector(Js,u.z)),a&&(n.getVertexAttribute("uv1",o,js),n.getVertexAttribute("uv1",l,Zs),n.getVertexAttribute("uv1",c,Js),d.uv1=new rt().addScaledVector(js,u.x).addScaledVector(Zs,u.y).addScaledVector(Js,u.z)),s&&(n.getVertexAttribute("normal",o,hp),n.getVertexAttribute("normal",l,up),n.getVertexAttribute("normal",c,pp),d.normal=new re().addScaledVector(hp,u.x).addScaledVector(up,u.y).addScaledVector(pp,u.z),d.normal.dot(i.direction)>0&&d.normal.multiplyScalar(-1));let h={a:o,b:l,c,normal:new re,materialIndex:0};Ma.getNormal(qs,$s,Ys,h.normal),d.face=h,d.barycoord=u}return d}var Aa=class extends Qt{constructor(e=null,t=1,i=1,r,a,s,o,l,c=Pt,d=Pt,u,h){super(null,s,o,l,c,d,r,a,u,h),this.isDataTexture=!0,this.image={data:e,width:t,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Ea=class extends rn{constructor(e,t,i,r=1){super(e,t,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},kr=new vt,mp=new vt,to=[],gp=new Yn,S0=new vt,fa=new Dt,ma=new li,Ca=class extends Dt{constructor(e,t,i){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Ea(new Float32Array(i*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let r=0;r<i;r++)this.setMatrixAt(r,S0)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Yn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,kr),gp.copy(e.boundingBox).applyMatrix4(kr),this.boundingBox.union(gp)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new li),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,kr),ma.copy(e.boundingSphere).applyMatrix4(kr),this.boundingSphere.union(ma)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let i=t.morphTargetInfluences,r=this.morphTexture.source.data.data,a=i.length+1,s=e*a+1;for(let o=0;o<i.length;o++)i[o]=r[s+o]}raycast(e,t){let i=this.matrixWorld,r=this.count;if(fa.geometry=this.geometry,fa.material=this.material,fa.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),ma.copy(this.boundingSphere),ma.applyMatrix4(i),e.ray.intersectsSphere(ma)!==!1))for(let a=0;a<r;a++){this.getMatrixAt(a,kr),mp.multiplyMatrices(i,kr),fa.matrixWorld=mp,fa.raycast(e,to);for(let s=0,o=to.length;s<o;s++){let l=to[s];l.instanceId=a,l.object=this,t.push(l)}to.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new Ea(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let i=t.morphTargetInfluences,r=i.length+1;this.morphTexture===null&&(this.morphTexture=new Aa(new Float32Array(r*this.count),r,this.count,Yo,fn));let a=this.morphTexture.source.data.data,s=0;for(let c=0;c<i.length;c++)s+=i[c];let o=this.geometry.morphTargetsRelative?1:1-s,l=r*e;return a[l]=o,a.set(i,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},ji=new li,M0=new rt(.5,.5),no=new re,Ei=class{constructor(e=new In,t=new In,i=new In,r=new In,a=new In,s=new In){this.planes=[e,t,i,r,a,s]}set(e,t,i,r,a,s){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(i),o[3].copy(r),o[4].copy(a),o[5].copy(s),this}copy(e){let t=this.planes;for(let i=0;i<6;i++)t[i].copy(e.planes[i]);return this}setFromProjectionMatrix(e,t=Sn,i=!1){let r=this.planes,a=e.elements,s=a[0],o=a[1],l=a[2],c=a[3],d=a[4],u=a[5],h=a[6],p=a[7],x=a[8],y=a[9],f=a[10],m=a[11],v=a[12],A=a[13],T=a[14],S=a[15];if(r[0].setComponents(c-s,p-d,m-x,S-v).normalize(),r[1].setComponents(c+s,p+d,m+x,S+v).normalize(),r[2].setComponents(c+o,p+u,m+y,S+A).normalize(),r[3].setComponents(c-o,p-u,m-y,S-A).normalize(),i)r[4].setComponents(l,h,f,T).normalize(),r[5].setComponents(c-l,p-h,m-f,S-T).normalize();else if(r[4].setComponents(c-l,p-h,m-f,S-T).normalize(),t===Sn)r[5].setComponents(c+l,p+h,m+f,S+T).normalize();else if(t===Ir)r[5].setComponents(l,h,f,T).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),ji.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),ji.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(ji)}intersectsSprite(e){ji.center.set(0,0,0);let t=M0.distanceTo(e.center);return ji.radius=.7071067811865476+t,ji.applyMatrix4(e.matrixWorld),this.intersectsSphere(ji)}intersectsSphere(e){let t=this.planes,i=e.center,r=-e.radius;for(let a=0;a<6;a++)if(t[a].distanceToPoint(i)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let i=0;i<6;i++){let r=t[i];if(no.x=r.normal.x>0?e.max.x:e.min.x,no.y=r.normal.y>0?e.max.y:e.min.y,no.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(no)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let i=0;i<6;i++)if(t[i].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},xp=new vt,To=class n{constructor(){this.coordinateSystem=Sn,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,i=this._frustums;for(let r=0;r<t.length;r++){let a=t[r];xp.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse),i[r]===void 0&&(i[r]=new Ei),i[r].setFromProjectionMatrix(xp,a.coordinateSystem,a.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,i=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new Ei),t[r].copy(i[r]);return this._count=e._count,this}clone(){return new n().copy(this)}};var Ao=class extends ci{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new st(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},bp=new vt,nd=new Fr,io=new li,ro=new re,Ra=class extends en{constructor(e=new Gt,t=new Ao){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let i=this.geometry,r=this.matrixWorld,a=e.params.Points.threshold,s=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),io.copy(i.boundingSphere),io.applyMatrix4(r),io.radius+=a,e.ray.intersectsSphere(io)===!1)return;bp.copy(r).invert(),nd.copy(e.ray).applyMatrix4(bp);let o=a/r.getMaxScaleOnAxis(),l=o*o,c=i.index,u=i.attributes.position;if(c!==null){let h=Math.max(0,s.start),p=Math.min(c.count,s.start+s.count);for(let x=h,y=p;x<y;x++){let f=c.getX(x);ro.fromBufferAttribute(u,f),yp(ro,f,l,r,e,t,this)}}else{let h=Math.max(0,s.start),p=Math.min(u.count,s.start+s.count);for(let x=h,y=p;x<y;x++)ro.fromBufferAttribute(u,x),yp(ro,x,l,r,e,t,this)}}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let r=t[i[0]];if(r!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let a=0,s=r.length;a<s;a++){let o=r[a].name||String(a);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=a}}}}};function yp(n,e,t,i,r,a,s){let o=nd.distanceSqToPoint(n);if(o<t){let l=new re;nd.closestPointToPoint(n,l),l.applyMatrix4(i);let c=r.ray.origin.distanceTo(l);if(c<r.near||c>r.far)return;a.push({distance:c,distanceToRay:Math.sqrt(o),point:l,index:e,face:null,faceIndex:null,barycoord:null,object:s})}}var Ia=class extends Qt{constructor(e=[],t=ui,i,r,a,s,o,l,c,d){super(e,t,i,r,a,s,o,l,c,d),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Pa=class extends Qt{constructor(e,t,i,r,a,s,o,l,c){super(e,t,i,r,a,s,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}};var di=class extends Qt{constructor(e,t,i=Pn,r,a,s,o=Pt,l=Pt,c,d=Xn,u=1){if(d!==Xn&&d!==Zn)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let h={width:e,height:t,depth:u};super(h,r,a,s,o,l,d,i,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Nr(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},La=class extends di{constructor(e,t=Pn,i=ui,r,a,s=Pt,o=Pt,l,c=Xn){let d={width:e,height:e,depth:1},u=[d,d,d,d,d,d];super(e,e,t,i,r,a,s,o,l,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Na=class extends Qt{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Or=class n extends Gt{constructor(e=1,t=1,i=1,r=1,a=1,s=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:i,widthSegments:r,heightSegments:a,depthSegments:s};let o=this;r=Math.floor(r),a=Math.floor(a),s=Math.floor(s);let l=[],c=[],d=[],u=[],h=0,p=0;x("z","y","x",-1,-1,i,t,e,s,a,0),x("z","y","x",1,-1,i,t,-e,s,a,1),x("x","z","y",1,1,e,i,t,r,s,2),x("x","z","y",1,-1,e,i,-t,r,s,3),x("x","y","z",1,-1,e,t,i,r,a,4),x("x","y","z",-1,-1,e,t,-i,r,a,5),this.setIndex(l),this.setAttribute("position",new Mt(c,3)),this.setAttribute("normal",new Mt(d,3)),this.setAttribute("uv",new Mt(u,2));function x(y,f,m,v,A,T,S,M,g,_,U){let I=T/g,z=S/_,X=T/2,F=S/2,j=M/2,Y=g+1,H=_+1,D=0,Z=0,O=new re;for(let $=0;$<H;$++){let pe=$*z-F;for(let _e=0;_e<Y;_e++){let Ie=_e*I-X;O[y]=Ie*v,O[f]=pe*A,O[m]=j,c.push(O.x,O.y,O.z),O[y]=0,O[f]=0,O[m]=M>0?1:-1,d.push(O.x,O.y,O.z),u.push(_e/g),u.push(1-$/_),D+=1}}for(let $=0;$<_;$++)for(let pe=0;pe<g;pe++){let _e=h+pe+Y*$,Ie=h+pe+Y*($+1),K=h+(pe+1)+Y*($+1),we=h+(pe+1)+Y*$;l.push(_e,Ie,we),l.push(Ie,K,we),Z+=6}o.addGroup(p,Z,U),p+=Z,h+=D}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};var Da=class n extends Gt{constructor(e=1,t=1,i=1,r=32,a=1,s=!1,o=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:i,radialSegments:r,heightSegments:a,openEnded:s,thetaStart:o,thetaLength:l};let c=this;r=Math.floor(r),a=Math.floor(a);let d=[],u=[],h=[],p=[],x=0,y=[],f=i/2,m=0;v(),s===!1&&(e>0&&A(!0),t>0&&A(!1)),this.setIndex(d),this.setAttribute("position",new Mt(u,3)),this.setAttribute("normal",new Mt(h,3)),this.setAttribute("uv",new Mt(p,2));function v(){let T=new re,S=new re,M=0,g=(t-e)/i;for(let _=0;_<=a;_++){let U=[],I=_/a,z=I*(t-e)+e;for(let X=0;X<=r;X++){let F=X/r,j=F*l+o,Y=Math.sin(j),H=Math.cos(j);S.x=z*Y,S.y=-I*i+f,S.z=z*H,u.push(S.x,S.y,S.z),T.set(Y,g,H).normalize(),h.push(T.x,T.y,T.z),p.push(F,1-I),U.push(x++)}y.push(U)}for(let _=0;_<r;_++)for(let U=0;U<a;U++){let I=y[U][_],z=y[U+1][_],X=y[U+1][_+1],F=y[U][_+1];(e>0||U!==0)&&(d.push(I,z,F),M+=3),(t>0||U!==a-1)&&(d.push(z,X,F),M+=3)}c.addGroup(m,M,0),m+=M}function A(T){let S=x,M=new rt,g=new re,_=0,U=T===!0?e:t,I=T===!0?1:-1;for(let X=1;X<=r;X++)u.push(0,f*I,0),h.push(0,I,0),p.push(.5,.5),x++;let z=x;for(let X=0;X<=r;X++){let j=X/r*l+o,Y=Math.cos(j),H=Math.sin(j);g.x=U*H,g.y=f*I,g.z=U*Y,u.push(g.x,g.y,g.z),h.push(0,I,0),M.x=Y*.5+.5,M.y=H*.5*I+.5,p.push(M.x,M.y),x++}for(let X=0;X<r;X++){let F=S+X,j=z+X;T===!0?d.push(j,j+1,F):d.push(j+1,j,F),_+=3}c.addGroup(m,_,T===!0?1:2),m+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}};var Eo=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){et("Curve: .getPoint() not implemented.")}getPointAt(e,t){let i=this.getUtoTmapping(e);return this.getPoint(i,t)}getPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return t}getSpacedPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPointAt(i/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],i,r=this.getPoint(0),a=0;t.push(0);for(let s=1;s<=e;s++)i=this.getPoint(s/e),a+=i.distanceTo(r),t.push(a),r=i;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let i=this.getLengths(),r=0,a=i.length,s;t?s=t:s=e*i[a-1];let o=0,l=a-1,c;for(;o<=l;)if(r=Math.floor(o+(l-o)/2),c=i[r]-s,c<0)o=r+1;else if(c>0)l=r-1;else{l=r;break}if(r=l,i[r]===s)return r/(a-1);let d=i[r],h=i[r+1]-d,p=(s-d)/h;return(r+p)/(a-1)}getTangent(e,t){let r=e-1e-4,a=e+1e-4;r<0&&(r=0),a>1&&(a=1);let s=this.getPoint(r),o=this.getPoint(a),l=t||(s.isVector2?new rt:new re);return l.copy(o).sub(s).normalize(),l}getTangentAt(e,t){let i=this.getUtoTmapping(e);return this.getTangent(i,t)}computeFrenetFrames(e,t=!1){let i=new re,r=[],a=[],s=[],o=new re,l=new vt;for(let p=0;p<=e;p++){let x=p/e;r[p]=this.getTangentAt(x,new re)}a[0]=new re,s[0]=new re;let c=Number.MAX_VALUE,d=Math.abs(r[0].x),u=Math.abs(r[0].y),h=Math.abs(r[0].z);d<=c&&(c=d,i.set(1,0,0)),u<=c&&(c=u,i.set(0,1,0)),h<=c&&i.set(0,0,1),o.crossVectors(r[0],i).normalize(),a[0].crossVectors(r[0],o),s[0].crossVectors(r[0],a[0]);for(let p=1;p<=e;p++){if(a[p]=a[p-1].clone(),s[p]=s[p-1].clone(),o.crossVectors(r[p-1],r[p]),o.length()>Number.EPSILON){o.normalize();let x=Math.acos(ct(r[p-1].dot(r[p]),-1,1));a[p].applyMatrix4(l.makeRotationAxis(o,x))}s[p].crossVectors(r[p],a[p])}if(t===!0){let p=Math.acos(ct(a[0].dot(a[e]),-1,1));p/=e,r[0].dot(o.crossVectors(a[0],a[e]))>0&&(p=-p);for(let x=1;x<=e;x++)a[x].applyMatrix4(l.makeRotationAxis(r[x],p*x)),s[x].crossVectors(r[x],a[x])}return{tangents:r,normals:a,binormals:s}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}};function Dd(){let n=0,e=0,t=0,i=0;function r(a,s,o,l){n=a,e=o,t=-3*a+3*s-2*o-l,i=2*a-2*s+o+l}return{initCatmullRom:function(a,s,o,l,c){r(s,o,c*(o-a),c*(l-s))},initNonuniformCatmullRom:function(a,s,o,l,c,d,u){let h=(s-a)/c-(o-a)/(c+d)+(o-s)/d,p=(o-s)/d-(l-s)/(d+u)+(l-o)/u;h*=d,p*=d,r(s,o,h,p)},calc:function(a){let s=a*a,o=s*a;return n+e*a+t*s+i*o}}}var vp=new re,_p=new re,Yc=new Dd,jc=new Dd,Zc=new Dd,Ua=class extends Eo{constructor(e=[],t=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=i,this.tension=r}getPoint(e,t=new re){let i=t,r=this.points,a=r.length,s=(a-(this.closed?0:1))*e,o=Math.floor(s),l=s-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/a)+1)*a:l===0&&o===a-1&&(o=a-2,l=1);let c,d;this.closed||o>0?c=r[(o-1)%a]:(_p.subVectors(r[0],r[1]).add(r[0]),c=_p);let u=r[o%a],h=r[(o+1)%a];if(this.closed||o+2<a?d=r[(o+2)%a]:(vp.subVectors(r[a-1],r[a-2]).add(r[a-1]),d=vp),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,x=Math.pow(c.distanceToSquared(u),p),y=Math.pow(u.distanceToSquared(h),p),f=Math.pow(h.distanceToSquared(d),p);y<1e-4&&(y=1),x<1e-4&&(x=y),f<1e-4&&(f=y),Yc.initNonuniformCatmullRom(c.x,u.x,h.x,d.x,x,y,f),jc.initNonuniformCatmullRom(c.y,u.y,h.y,d.y,x,y,f),Zc.initNonuniformCatmullRom(c.z,u.z,h.z,d.z,x,y,f)}else this.curveType==="catmullrom"&&(Yc.initCatmullRom(c.x,u.x,h.x,d.x,this.tension),jc.initCatmullRom(c.y,u.y,h.y,d.y,this.tension),Zc.initCatmullRom(c.z,u.z,h.z,d.z,this.tension));return i.set(Yc.calc(l),jc.calc(l),Zc.calc(l)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(r.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let r=this.points[t];e.points.push(r.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(new re().fromArray(r))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};var Fa=class n extends Gt{constructor(e=[new rt(0,-.5),new rt(.5,0),new rt(0,.5)],t=12,i=0,r=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:i,phiLength:r},t=Math.floor(t),r=ct(r,0,Math.PI*2);let a=[],s=[],o=[],l=[],c=[],d=1/t,u=new re,h=new rt,p=new re,x=new re,y=new re,f=0,m=0;for(let v=0;v<=e.length-1;v++)switch(v){case 0:f=e[v+1].x-e[v].x,m=e[v+1].y-e[v].y,p.x=m*1,p.y=-f,p.z=m*0,y.copy(p),p.normalize(),l.push(p.x,p.y,p.z);break;case e.length-1:y.normalize(),l.push(y.x,y.y,y.z);break;default:f=e[v+1].x-e[v].x,m=e[v+1].y-e[v].y,p.x=m*1,p.y=-f,p.z=m*0,x.copy(p),p.x+=y.x,p.y+=y.y,p.z+=y.z,p.normalize(),l.push(p.x,p.y,p.z),y.copy(x)}for(let v=0;v<=t;v++){let A=i+v*d*r,T=Math.sin(A),S=Math.cos(A);for(let M=0;M<=e.length-1;M++){u.x=e[M].x*T,u.y=e[M].y,u.z=e[M].x*S,s.push(u.x,u.y,u.z),h.x=v/t,h.y=M/(e.length-1),o.push(h.x,h.y);let g=l[3*M+0]*T,_=l[3*M+1],U=l[3*M+0]*S;c.push(g,_,U)}}for(let v=0;v<t;v++)for(let A=0;A<e.length-1;A++){let T=A+v*e.length,S=T,M=T+e.length,g=T+e.length+1,_=T+1;a.push(S,M,_),a.push(g,_,M)}this.setIndex(a),this.setAttribute("position",new Mt(s,3)),this.setAttribute("uv",new Mt(o,2)),this.setAttribute("normal",new Mt(c,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.points,e.segments,e.phiStart,e.phiLength)}};var Zi=class n extends Gt{constructor(e=1,t=1,i=1,r=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:i,heightSegments:r};let a=e/2,s=t/2,o=Math.floor(i),l=Math.floor(r),c=o+1,d=l+1,u=e/o,h=t/l,p=[],x=[],y=[],f=[];for(let m=0;m<d;m++){let v=m*h-s;for(let A=0;A<c;A++){let T=A*u-a;x.push(T,-v,0),y.push(0,0,1),f.push(A/o),f.push(1-m/l)}}for(let m=0;m<l;m++)for(let v=0;v<o;v++){let A=v+c*m,T=v+c*(m+1),S=v+1+c*(m+1),M=v+1+c*m;p.push(A,T,M),p.push(T,S,M)}this.setIndex(p),this.setAttribute("position",new Mt(x,3)),this.setAttribute("normal",new Mt(y,3)),this.setAttribute("uv",new Mt(f,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.widthSegments,e.heightSegments)}};var Br=class n extends Gt{constructor(e=1,t=32,i=16,r=0,a=Math.PI*2,s=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:i,phiStart:r,phiLength:a,thetaStart:s,thetaLength:o},t=Math.max(3,Math.floor(t)),i=Math.max(2,Math.floor(i));let l=Math.min(s+o,Math.PI),c=0,d=[],u=new re,h=new re,p=[],x=[],y=[],f=[];for(let m=0;m<=i;m++){let v=[],A=m/i,T=s+A*o,S=e*Math.cos(T),M=Math.sqrt(e*e-S*S),g=0;m===0&&s===0?g=.5/t:m===i&&l===Math.PI&&(g=-.5/t);for(let _=0;_<=t;_++){let U=_/t,I=r+U*a;u.x=-M*Math.cos(I),u.y=S,u.z=M*Math.sin(I),x.push(u.x,u.y,u.z),h.copy(u).normalize(),y.push(h.x,h.y,h.z),f.push(U+g,1-A),v.push(c++)}d.push(v)}for(let m=0;m<i;m++)for(let v=0;v<t;v++){let A=d[m][v+1],T=d[m][v],S=d[m+1][v],M=d[m+1][v+1];(m!==0||s>0)&&p.push(A,T,M),(m!==i-1||l<Math.PI)&&p.push(T,S,M)}this.setIndex(p),this.setAttribute("position",new Mt(x,3)),this.setAttribute("normal",new Mt(y,3)),this.setAttribute("uv",new Mt(f,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};function nr(n){let e={};for(let t in n){e[t]={};for(let i in n[t]){let r=n[t][i];if(wp(r))r.isRenderTargetTexture?(et("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=r.clone();else if(Array.isArray(r))if(wp(r[0])){let a=[];for(let s=0,o=r.length;s<o;s++)a[s]=r[s].clone();e[t][i]=a}else e[t][i]=r.slice();else e[t][i]=r}}return e}function jt(n){let e={};for(let t=0;t<n.length;t++){let i=nr(n[t]);for(let r in i)e[r]=i[r]}return e}function wp(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function k0(n){let e=[];for(let t=0;t<n.length;t++)e.push(n[t].clone());return e}function Ud(n){let e=n.getRenderTarget();return e===null?n.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:mt.workingColorSpace}var bf={clone:nr,merge:jt},T0=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,A0=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,un=class extends ci{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=T0,this.fragmentShader=A0,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=nr(e.uniforms),this.uniformsGroups=k0(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let r in this.uniforms){let s=this.uniforms[r].value;s&&s.isTexture?t.uniforms[r]={type:"t",value:s.toJSON(e).uuid}:s&&s.isColor?t.uniforms[r]={type:"c",value:s.getHex()}:s&&s.isVector2?t.uniforms[r]={type:"v2",value:s.toArray()}:s&&s.isVector3?t.uniforms[r]={type:"v3",value:s.toArray()}:s&&s.isVector4?t.uniforms[r]={type:"v4",value:s.toArray()}:s&&s.isMatrix3?t.uniforms[r]={type:"m3",value:s.toArray()}:s&&s.isMatrix4?t.uniforms[r]={type:"m4",value:s.toArray()}:t.uniforms[r]={value:s}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let i={};for(let r in this.extensions)this.extensions[r]===!0&&(i[r]=!0);return Object.keys(i).length>0&&(t.extensions=i),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let i in e.uniforms){let r=e.uniforms[i];switch(this.uniforms[i]={},r.type){case"t":this.uniforms[i].value=t[r.value]||null;break;case"c":this.uniforms[i].value=new st().setHex(r.value);break;case"v2":this.uniforms[i].value=new rt().fromArray(r.value);break;case"v3":this.uniforms[i].value=new re().fromArray(r.value);break;case"v4":this.uniforms[i].value=new Et().fromArray(r.value);break;case"m3":this.uniforms[i].value=new at().fromArray(r.value);break;case"m4":this.uniforms[i].value=new vt().fromArray(r.value);break;default:this.uniforms[i].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let i in e.extensions)this.extensions[i]=e.extensions[i];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},Co=class extends un{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},hi=class extends ci{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new st(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new st(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=El,this.normalScale=new rt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new oi,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var Ro=class extends ci{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=tf,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Io=class extends ci{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function Tr(n,e){return!n||n.constructor===e?n:typeof e.BYTES_PER_ELEMENT=="number"?new e(n):Array.prototype.slice.call(n)}function ao(n){return n!==void 0&&n.inTangents!==void 0&&n.outTangents!==void 0}var Ci=class{constructor(e,t,i,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new t.constructor(i),this.sampleValues=t,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,i=this._cachedIndex,r=t[i],a=t[i-1];n:{e:{let s;t:{i:if(!(e<r)){for(let o=i+2;;){if(r===void 0){if(e<a)break i;return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===o)break;if(a=r,r=t[++i],e<r)break e}s=t.length;break t}if(!(e>=a)){let o=t[1];e<o&&(i=2,a=o);for(let l=i-2;;){if(a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(r=a,a=t[--i-1],e>=a)break e}s=i,i=0;break t}break n}for(;i<s;){let o=i+s>>>1;e<t[o]?s=o:i=o+1}if(r=t[i],a=t[i-1],a===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,a,r)}return this.interpolate_(i,a,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,r=this.valueSize,a=e*r;for(let s=0;s!==r;++s)t[s]=i[a+s];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Po=class extends Ci{constructor(e,t,i,r){super(e,t,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Qc,endingEnd:Qc}}intervalChanged_(e,t,i){let r=this.parameterPositions,a=e-2,s=e+1,o=r[a],l=r[s];if(o===void 0)switch(this.getSettings_().endingStart){case ed:a=e,o=2*t-i;break;case td:a=r.length-2,o=t+r[a]-r[a+1];break;default:a=e,o=i}if(l===void 0)switch(this.getSettings_().endingEnd){case ed:s=e,l=2*i-t;break;case td:s=1,l=i+r[1]-r[0];break;default:s=e-1,l=t}let c=(i-t)*.5,d=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(l-i),this._offsetPrev=a*d,this._offsetNext=s*d}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,d=this._offsetPrev,u=this._offsetNext,h=this._weightPrev,p=this._weightNext,x=(i-t)/(r-t),y=x*x,f=y*x,m=-h*f+2*h*y-h*x,v=(1+h)*f+(-1.5-2*h)*y+(-.5+h)*x+1,A=(-1-p)*f+(1.5+p)*y+.5*x,T=p*f-p*y;for(let S=0;S!==o;++S)a[S]=m*s[d+S]+v*s[c+S]+A*s[l+S]+T*s[u+S];return a}},Lo=class extends Ci{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,d=(i-t)/(r-t),u=1-d;for(let h=0;h!==o;++h)a[h]=s[c+h]*u+s[l+h]*d;return a}},No=class extends Ci{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e){return this.copySampleValue_(e-1)}},Do=class extends Ci{interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,d=this.inTangents,u=this.outTangents;if(!d||!u){let x=(i-t)/(r-t),y=1-x;for(let f=0;f!==o;++f)a[f]=s[c+f]*y+s[l+f]*x;return a}let h=o*2,p=e-1;for(let x=0;x!==o;++x){let y=s[c+x],f=s[l+x],m=p*h+x*2,v=u[m],A=u[m+1],T=e*h+x*2,S=d[T],M=d[T+1],g=C0(i,t,v,S,r);a[x]=yf(g,y,A,M,f)}return a}};function yf(n,e,t,i,r){let a=1-n;return a*a*a*e+3*a*a*n*t+3*a*n*n*i+n*n*n*r}function E0(n,e,t,i,r){let a=1-n;return 3*a*a*(t-e)+6*a*n*(i-t)+3*n*n*(r-i)}function C0(n,e,t,i,r){let a=(n-e)/(r-e);for(let s=0;s<8;s++){let o=yf(a,e,t,i,r)-n;if(Math.abs(o)<1e-10)break;let l=E0(a,e,t,i,r);if(Math.abs(l)<1e-10)break;a=Math.max(0,Math.min(1,a-o/l))}return a}var pn=class{constructor(e,t,i,r){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=Tr(t,this.TimeBufferType),this.values=Tr(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,i;if(t.toJSON!==this.toJSON)i=t.toJSON(e);else{i={name:e.name,times:Tr(e.times,Array),values:Tr(e.values,Array)};let r=e.getInterpolation();r!==e.DefaultInterpolation&&(i.interpolation=r),ao(e.settings)&&(i.settings={inTangents:Tr(e.settings.inTangents,Array),outTangents:Tr(e.settings.outTangents,Array)})}return i.type=e.ValueTypeName,i}InterpolantFactoryMethodDiscrete(e){return new No(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Lo(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Po(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Do(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case ba:t=this.InterpolantFactoryMethodDiscrete;break;case _o:t=this.InterpolantFactoryMethodLinear;break;case co:t=this.InterpolantFactoryMethodSmooth;break;case Kc:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return et("KeyframeTrack:",i),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ba;case this.InterpolantFactoryMethodLinear:return _o;case this.InterpolantFactoryMethodSmooth:return co;case this.InterpolantFactoryMethodBezier:return Kc}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]+=e;ao(this.settings)&&(Sp(this.settings.inTangents,e),Sp(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]*=e;ao(this.settings)&&(Mp(this.settings.inTangents,e),Mp(this.settings.outTangents,e))}return this}trim(e,t){let i=this.times,r=i.length,a=0,s=r-1;for(;a!==r&&i[a]<e;)++a;for(;s!==-1&&i[s]>t;)--s;if(++s,a!==0||s!==r){a>=s&&(s=Math.max(s,1),a=s-1);let o=this.getValueSize();this.times=i.slice(a,s),this.values=this.values.slice(a*o,s*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Qe("KeyframeTrack: Invalid value size in track.",this),e=!1);let i=this.times,r=this.values,a=i.length;a===0&&(Qe("KeyframeTrack: Track is empty.",this),e=!1);let s=null;for(let o=0;o!==a;o++){let l=i[o];if(typeof l=="number"&&isNaN(l)){Qe("KeyframeTrack: Time is not a valid number.",this,o,l),e=!1;break}if(s!==null&&s>l){Qe("KeyframeTrack: Out of order keys.",this,o,l,s),e=!1;break}s=l}if(r!==void 0&&Gg(r))for(let o=0,l=r.length;o!==l;++o){let c=r[o];if(isNaN(c)){Qe("KeyframeTrack: Value is not a valid number.",this,o,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===co,a=e.length-1,s=1;for(let o=1;o<a;++o){let l=!1,c=e[o],d=e[o+1];if(c!==d&&(o!==1||c!==e[0]))if(r)l=!0;else{let u=o*i,h=u-i,p=u+i;for(let x=0;x!==i;++x){let y=t[u+x];if(y!==t[h+x]||y!==t[p+x]){l=!0;break}}}if(l){if(o!==s){e[s]=e[o];let u=o*i,h=s*i;for(let p=0;p!==i;++p)t[h+p]=t[u+p]}++s}}if(a>0){e[s]=e[a];for(let o=a*i,l=s*i,c=0;c!==i;++c)t[l+c]=t[o+c];++s}return s!==e.length?(this.times=e.slice(0,s),this.values=t.slice(0,s*i)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),i=this.constructor,r=new i(this.name,e,t);return r.createInterpolant=this.createInterpolant,ao(this.settings)&&(r.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),r}};function Sp(n,e){for(let t=0,i=n.length;t!==i;t+=2)n[t]+=e}function Mp(n,e){for(let t=0,i=n.length;t!==i;t+=2)n[t]*=e}pn.prototype.ValueTypeName="";pn.prototype.TimeBufferType=Float32Array;pn.prototype.ValueBufferType=Float32Array;pn.prototype.DefaultInterpolation=_o;var Ri=class extends pn{constructor(e,t,i){super(e,t,i)}};Ri.prototype.ValueTypeName="bool";Ri.prototype.ValueBufferType=Array;Ri.prototype.DefaultInterpolation=ba;Ri.prototype.InterpolantFactoryMethodLinear=void 0;Ri.prototype.InterpolantFactoryMethodSmooth=void 0;var Uo=class extends pn{constructor(e,t,i,r){super(e,t,i,r)}};Uo.prototype.ValueTypeName="color";var Fo=class extends pn{constructor(e,t,i,r){super(e,t,i,r)}};Fo.prototype.ValueTypeName="number";var Oo=class extends Ci{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let a=this.resultBuffer,s=this.sampleValues,o=this.valueSize,l=(i-t)/(r-t),c=e*o;for(let d=c+o;c!==d;c+=4)$n.slerpFlat(a,0,s,c-o,s,c,l);return a}},Oa=class extends pn{constructor(e,t,i,r){super(e,t,i,r)}InterpolantFactoryMethodLinear(e){return new Oo(this.times,this.values,this.getValueSize(),e)}};Oa.prototype.ValueTypeName="quaternion";Oa.prototype.InterpolantFactoryMethodSmooth=void 0;var Ii=class extends pn{constructor(e,t,i){super(e,t,i)}};Ii.prototype.ValueTypeName="string";Ii.prototype.ValueBufferType=Array;Ii.prototype.DefaultInterpolation=ba;Ii.prototype.InterpolantFactoryMethodLinear=void 0;Ii.prototype.InterpolantFactoryMethodSmooth=void 0;var Bo=class extends pn{constructor(e,t,i,r){super(e,t,i,r)}};Bo.prototype.ValueTypeName="vector";var zo=class{constructor(e,t,i){let r=this,a=!1,s=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this._abortController=null,this.itemStart=function(d){o++,a===!1&&r.onStart!==void 0&&r.onStart(d,s,o),a=!0},this.itemEnd=function(d){s++,r.onProgress!==void 0&&r.onProgress(d,s,o),s===o&&(a=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(d){r.onError!==void 0&&r.onError(d)},this.resolveURL=function(d){return d=d.normalize("NFC"),l?l(d):d},this.setURLModifier=function(d){return l=d,this},this.addHandler=function(d,u){return c.push(d,u),this},this.removeHandler=function(d){let u=c.indexOf(d);return u!==-1&&c.splice(u,2),this},this.getHandler=function(d){for(let u=0,h=c.length;u<h;u+=2){let p=c[u],x=c[u+1];if(p.global&&(p.lastIndex=0),p.test(d))return x}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},vf=new zo,Ho=class{constructor(e){this.manager=e!==void 0?e:vf,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let i=this;return new Promise(function(r,a){i.load(e,r,t,a)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};Ho.DEFAULT_MATERIAL_NAME="__DEFAULT";var Ba=class extends en{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new st(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},za=class extends Ba{constructor(e,t,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(en.DEFAULT_UP),this.updateMatrix(),this.groundColor=new st(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Jc=new vt,kp=new re,Tp=new re,Vo=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new rt(512,512),this.mapType=sn,this.map=null,this.mapPass=null,this.matrix=new vt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Ei,this._frameExtents=new rt(1,1),this._viewportCount=1,this._viewports=[new Et(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;kp.setFromMatrixPosition(e.matrixWorld),t.position.copy(kp),Tp.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Tp),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,i,r){Jc.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),i.setFromProjectionMatrix(Jc,e.coordinateSystem,e.reversedDepth);let a=this._frameExtents,s=r?r.z/a.x:1,o=r?r.w/a.y:1,l=r?r.x/a.x:0,c=r?r.y/a.y:0;e.coordinateSystem===Ir||e.reversedDepth?t.set(.5*s,0,0,.5*s+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*s,0,0,.5*s+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Jc)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},so=new re,oo=new $n,Hn=new re,Ha=class extends en{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new vt,this.projectionMatrix=new vt,this.projectionMatrixInverse=new vt,this.coordinateSystem=Sn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(so,oo,Hn),Hn.x===1&&Hn.y===1&&Hn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(so,oo,Hn.set(1,1,1)).invert()}updateWorldMatrix(e,t,i=!1){let r=super.updateWorldMatrix(e,t,i);return this.matrixWorld.decompose(so,oo,Hn),Hn.x===1&&Hn.y===1&&Hn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(so,oo,Hn.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},Ai=new re,Ap=new rt,Ep=new rt,dn=class extends Ha{constructor(e=50,t=1,i=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=i,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=Lr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(ga*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Lr*2*Math.atan(Math.tan(ga*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,i){Ai.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Ai.x,Ai.y).multiplyScalar(-e/Ai.z),Ai.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(Ai.x,Ai.y).multiplyScalar(-e/Ai.z)}getViewSize(e,t){return this.getViewBounds(e,Ap,Ep),t.subVectors(Ep,Ap)}setViewOffset(e,t,i,r,a,s){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=a,this.view.height=s,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(ga*.5*this.fov)/this.zoom,i=2*t,r=this.aspect*i,a=-.5*r,s=this.view;if(this.view!==null&&this.view.enabled){let l=s.fullWidth,c=s.fullHeight;a+=s.offsetX*r/l,t-=s.offsetY*i/c,r*=s.width/l,i*=s.height/c}let o=this.filmOffset;o!==0&&(a+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(a,a+r,t,t-i,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var Ji=class extends Ha{constructor(e=-1,t=1,i=1,r=-1,a=.1,s=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=i,this.bottom=r,this.near=a,this.far=s,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,i,r,a,s){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=a,this.view.height=s,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,r=(this.top+this.bottom)/2,a=i-e,s=i+e,o=r+t,l=r-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,d=(this.top-this.bottom)/this.view.fullHeight/this.zoom;a+=c*this.view.offsetX,s=a+c*this.view.width,o-=d*this.view.offsetY,l=o-d*this.view.height}this.projectionMatrix.makeOrthographic(a,s,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},id=class extends Vo{constructor(){super(new Ji(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Va=class extends Ba{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(en.DEFAULT_UP),this.updateMatrix(),this.target=new en,this.shadow=new id}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}};var Ar=-90,Er=1,zr=class extends en{constructor(e,t,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new dn(Ar,Er,e,t);r.layers=this.layers,this.add(r);let a=new dn(Ar,Er,e,t);a.layers=this.layers,this.add(a);let s=new dn(Ar,Er,e,t);s.layers=this.layers,this.add(s);let o=new dn(Ar,Er,e,t);o.layers=this.layers,this.add(o);let l=new dn(Ar,Er,e,t);l.layers=this.layers,this.add(l);let c=new dn(Ar,Er,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[i,r,a,s,o,l]=t;for(let c of t)this.remove(c);if(e===Sn)i.up.set(0,1,0),i.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),a.up.set(0,0,-1),a.lookAt(0,1,0),s.up.set(0,0,1),s.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===Ir)i.up.set(0,-1,0),i.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),a.up.set(0,0,1),a.lookAt(0,1,0),s.up.set(0,0,-1),s.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[a,s,o,l,c,d]=this.children,u=e.getRenderTarget(),h=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),x=e.xr.enabled;e.xr.enabled=!1;let y=i.texture.mipmapsAutoUpdate;i.texture.mipmapsAutoUpdate=!1;let f=!1;e.isWebGLRenderer===!0?f=e.state.buffers.depth.getReversed():f=e.reversedDepthBuffer,e.setRenderTarget(i,0,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(i,1,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(i,2,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(i,3,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(i,4,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),i.texture.mipmapsAutoUpdate=y,e.setRenderTarget(i,5,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,d),e.setRenderTarget(u,h,p),e.xr.enabled=x,i.texture.needsPMREMUpdate=!0}},Go=class extends dn{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}};var Fd="\\[\\]\\.:\\/",R0=new RegExp("["+Fd+"]","g"),Od="[^"+Fd+"]",I0="[^"+Fd.replace("\\.","")+"]",P0=/((?:WC+[\/:])*)/.source.replace("WC",Od),L0=/(WCOD+)?/.source.replace("WCOD",I0),N0=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Od),D0=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Od),U0=new RegExp("^"+P0+L0+N0+D0+"$"),F0=["material","materials","bones","map"],lo=["__proto__","constructor","prototype"],rd=class{constructor(e,t,i){let r=i||Rt.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let i=this._targetGroup.nCachedObjects_,r=this._bindings[i];r!==void 0&&r.getValue(e,t)}setValue(e,t){let i=this._bindings;for(let r=this._targetGroup.nCachedObjects_,a=i.length;r!==a;++r)i[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].unbind()}},Rt=class n{constructor(e,t,i){this.path=t,this.parsedPath=i||n.parseTrackName(t),this.node=n.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,i){return e&&e.isAnimationObjectGroup?new n.Composite(e,t,i):new n(e,t,i)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(R0,"")}static parseTrackName(e){let t=U0.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let i={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let a=i.nodeName.substring(r+1);F0.indexOf(a)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=a)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return i}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let i=e.skeleton.getBoneByName(t);if(i!==void 0)return i}if(e.children){let i=function(a){for(let s=0;s<a.length;s++){let o=a[s];if(o.name===t||o.uuid===t)return o;let l=i(o.children);if(l)return l}return null},r=i(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)e[t++]=i[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,a=i.length;r!==a;++r)i[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,i=t.objectName,r=t.propertyName,a=t.propertyIndex;if(e||(e=n.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){et("PropertyBinding: No target node found for track: "+this.path+".");return}if(lo.includes(i)||lo.includes(t.objectIndex)||lo.includes(r)||lo.includes(a)){Qe("PropertyBinding: Can not bind to unsafe property for track: "+this.path+".");return}if(i){let c=t.objectIndex;switch(i){case"materials":if(!e.material){Qe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Qe("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Qe("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let d=0;d<e.length;d++)if(e[d].name===c){c=d;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Qe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Qe("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[i]===void 0){Qe("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[i]}if(c!==void 0){if(e[c]===void 0){Qe("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let s=e[r];if(s===void 0){let c=t.nodeName;Qe("PropertyBinding: Trying to update property for track: "+c+"."+r+" but it wasn't found.",e);return}let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(a!==void 0){if(r==="morphTargetInfluences"){if(!e.geometry){Qe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Qe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[a]!==void 0&&(a=e.morphTargetDictionary[a])}if(s[a]===void 0){Qe("PropertyBinding: Trying to update property index for track: "+this.path+" but it wasn't found.",e);return}l=this.BindingType.ArrayElement,this.resolvedProperty=s,this.propertyIndex=a}else s.fromArray!==void 0&&s.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=s):Array.isArray(s)?(l=this.BindingType.EntireArray,this.resolvedProperty=s):this.propertyName=r;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Rt.Composite=rd;Rt.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Rt.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Rt.prototype.GetterByBindingType=[Rt.prototype._getValue_direct,Rt.prototype._getValue_array,Rt.prototype._getValue_arrayElement,Rt.prototype._getValue_toArray];Rt.prototype.SetterByBindingTypeAndVersioning=[[Rt.prototype._setValue_direct,Rt.prototype._setValue_direct_setNeedsUpdate,Rt.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Rt.prototype._setValue_array,Rt.prototype._setValue_array_setNeedsUpdate,Rt.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Rt.prototype._setValue_arrayElement,Rt.prototype._setValue_arrayElement_setNeedsUpdate,Rt.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Rt.prototype._setValue_fromArray,Rt.prototype._setValue_fromArray_setNeedsUpdate,Rt.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var T_=new Float32Array(1);var Cp=new vt,Ga=class{constructor(e,t,i=0,r=1/0){this.ray=new Fr(e,t),this.near=i,this.far=r,this.camera=null,this.layers=new Dr,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):Qe("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return Cp.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(Cp),this}intersectObject(e,t=!0,i=[]){return ad(e,this,i,t),i.sort(Rp),i}intersectObjects(e,t=!0,i=[]){for(let r=0,a=e.length;r<a;r++)ad(e[r],this,i,t);return i.sort(Rp),i}};function Rp(n,e){return n.distance-e.distance}function ad(n,e,t,i){let r=!0;if(n.layers.test(e.layers)&&n.raycast(e,t)===!1&&(r=!1),r===!0&&i===!0){let a=n.children;for(let s=0,o=a.length;s<o;s++)ad(a[s],e,t,!0)}}var sd=class{static{this.prototype.isMatrix2=!0}constructor(e,t,i,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let i=0;i<4;i++)this.elements[i]=e[i+t];return this}set(e,t,i,r){let a=this.elements;return a[0]=e,a[2]=t,a[1]=i,a[3]=r,this}};function Bd(n,e,t,i){let r=O0(i);switch(t){case Td:return n*e;case Yo:return n*e/r.components*r.byteLength;case jo:return n*e/r.components*r.byteLength;case Ni:return n*e*2/r.components*r.byteLength;case Zo:return n*e*2/r.components*r.byteLength;case Ad:return n*e*3/r.components*r.byteLength;case Nn:return n*e*4/r.components*r.byteLength;case Jo:return n*e*4/r.components*r.byteLength;case Ya:case ja:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case Za:case Ja:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case Qo:case tl:return Math.max(n,16)*Math.max(e,8)/4;case Ko:case el:return Math.max(n,8)*Math.max(e,8)/2;case nl:case il:case al:case sl:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case rl:case Ka:case ol:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case ll:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case cl:return Math.floor((n+4)/5)*Math.floor((e+3)/4)*16;case dl:return Math.floor((n+4)/5)*Math.floor((e+4)/5)*16;case hl:return Math.floor((n+5)/6)*Math.floor((e+4)/5)*16;case ul:return Math.floor((n+5)/6)*Math.floor((e+5)/6)*16;case pl:return Math.floor((n+7)/8)*Math.floor((e+4)/5)*16;case fl:return Math.floor((n+7)/8)*Math.floor((e+5)/6)*16;case ml:return Math.floor((n+7)/8)*Math.floor((e+7)/8)*16;case gl:return Math.floor((n+9)/10)*Math.floor((e+4)/5)*16;case xl:return Math.floor((n+9)/10)*Math.floor((e+5)/6)*16;case bl:return Math.floor((n+9)/10)*Math.floor((e+7)/8)*16;case yl:return Math.floor((n+9)/10)*Math.floor((e+9)/10)*16;case vl:return Math.floor((n+11)/12)*Math.floor((e+9)/10)*16;case _l:return Math.floor((n+11)/12)*Math.floor((e+11)/12)*16;case wl:case Sl:case Ml:return Math.ceil(n/4)*Math.ceil(e/4)*16;case kl:case Tl:return Math.ceil(n/4)*Math.ceil(e/4)*8;case Qa:case Al:return Math.ceil(n/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function O0(n){switch(n){case sn:case wd:return{byteLength:1,components:1};case Gr:case Sd:case Ln:return{byteLength:2,components:1};case qo:case $o:return{byteLength:2,components:4};case Pn:case Xo:case fn:return{byteLength:4,components:1};case Md:case kd:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${n}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"188"}}));typeof window<"u"&&(window.__THREE__?et("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="188");function Vf(){let n=null,e=!1,t=null,i=null;function r(a,s){i=n.requestAnimationFrame(r),t(a,s)}return{start:function(){e!==!0&&t!==null&&n!==null&&(i=n.requestAnimationFrame(r),e=!0)},stop:function(){n!==null&&n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(a){t=a},setContext:function(a){n=a}}}function z0(n){let e=new WeakMap;function t(l,c){let d=l.array,u=l.usage,h=d.byteLength,p=n.createBuffer();n.bindBuffer(c,p),n.bufferData(c,d,u),l.onUploadCallback();let x;if(d instanceof Float32Array)x=n.FLOAT;else if(typeof Float16Array<"u"&&d instanceof Float16Array)x=n.HALF_FLOAT;else if(d instanceof Uint16Array)x=n.UNSIGNED_SHORT;else if(d instanceof Int16Array)x=n.SHORT;else if(d instanceof Uint32Array)x=n.UNSIGNED_INT;else if(d instanceof Int32Array)x=n.INT;else if(d instanceof Int8Array)x=n.BYTE;else if(d instanceof Uint8Array)x=n.UNSIGNED_BYTE;else if(d instanceof Uint8ClampedArray)x=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+d);return{buffer:p,type:x,bytesPerElement:d.BYTES_PER_ELEMENT,version:l.version,size:h}}function i(l,c,d){let u=c.array,h=c.updateRanges;if(n.bindBuffer(d,l),h.length===0)n.bufferSubData(d,0,u);else{h.sort(r);let p=0;for(let x=1;x<h.length;x++){let y=h[p],f=h[x];f.start<=y.start+y.count+1?y.count=Math.max(y.count,f.start+f.count-y.start):(++p,h[p]=f)}h.length=p+1;for(let x=0,y=h.length;x<y;x++){let f=h[x];n.bufferSubData(d,f.start*u.BYTES_PER_ELEMENT,u,f.start,f.count)}c.clearUpdateRanges()}c.onUploadCallback()}function r(l,c){return l.start-c.start}function a(l){return l.isInterleavedBufferAttribute&&(l=l.data),e.get(l)}function s(l){l.isInterleavedBufferAttribute&&(l=l.data);let c=e.get(l);c&&(n.deleteBuffer(c.buffer),e.delete(l))}function o(l,c){if(l.isInterleavedBufferAttribute&&(l=l.data),l.isGLBufferAttribute){let u=e.get(l);(!u||u.version<l.version)&&e.set(l,{buffer:l.buffer,type:l.type,bytesPerElement:l.elementSize,version:l.version});return}let d=e.get(l);if(d===void 0)e.set(l,t(l,c));else if(d.version<l.version){if(d.size!==l.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(d.buffer,l,c),d.version=l.version}}return{get:a,remove:s,update:o}}var H0=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,V0=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,G0=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,W0=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,X0=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,q0=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,$0=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,Y0=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,j0=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,Z0=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,J0=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,K0=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Q0=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,ex=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,tx=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,nx=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,ix=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,rx=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,ax=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,sx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,ox=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,lx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,cx=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,dx=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,hx=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,ux=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,px=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,fx=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,mx=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,gx="gl_FragColor = linearToOutputTexel( gl_FragColor );",xx=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,bx=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,yx=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,vx=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,_x=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,wx=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,Sx=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Mx=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,kx=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Tx=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Ax=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,Ex=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Cx=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Rx=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Ix=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,Px=`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,Lx=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Nx=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Dx=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Ux=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Fx=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Ox=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,Bx=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,zx=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Hx=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Vx=`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,Gx=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Wx=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Xx=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,qx=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,$x=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Yx=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,jx=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Zx=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Jx=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Kx=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Qx=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,eb=`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,tb=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,nb=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,ib=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,rb=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,ab=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,sb=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ob=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,lb=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,cb=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,db=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,hb=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,ub=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,pb=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,fb=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,mb=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,gb=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,xb=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,bb=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,yb=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,vb=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,_b=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,wb=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,Sb=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,Mb=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,kb=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,Tb=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Ab=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,Eb=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Cb=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,Rb=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Ib=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Pb=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Lb=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,Nb=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,Db=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Ub=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Fb=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Ob=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Bb=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,zb=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Hb=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Vb=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Gb=`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Wb=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Xb=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,qb=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,$b=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Yb=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,jb=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,Zb=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Jb=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Kb=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Qb=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,ey=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,ty=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ny=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,iy=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,ry=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,ay=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,sy=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,oy=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,ly=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,cy=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,dy=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,hy=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,uy=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,py=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,fy=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,my=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,gy=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,xy=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,by=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,yy=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,dt={alphahash_fragment:H0,alphahash_pars_fragment:V0,alphamap_fragment:G0,alphamap_pars_fragment:W0,alphatest_fragment:X0,alphatest_pars_fragment:q0,aomap_fragment:$0,aomap_pars_fragment:Y0,batching_pars_vertex:j0,batching_vertex:Z0,begin_vertex:J0,beginnormal_vertex:K0,bsdfs:Q0,iridescence_fragment:ex,bumpmap_pars_fragment:tx,clipping_planes_fragment:nx,clipping_planes_pars_fragment:ix,clipping_planes_pars_vertex:rx,clipping_planes_vertex:ax,color_fragment:sx,color_pars_fragment:ox,color_pars_vertex:lx,color_vertex:cx,common:dx,defaultnormal_vertex:hx,displacementmap_pars_vertex:ux,displacementmap_vertex:px,emissivemap_fragment:fx,emissivemap_pars_fragment:mx,colorspace_fragment:gx,colorspace_pars_fragment:xx,envmap_fragment:bx,envmap_common_pars_fragment:yx,envmap_pars_fragment:vx,envmap_pars_vertex:_x,envmap_physical_pars_fragment:Px,envmap_vertex:wx,fog_vertex:Sx,fog_pars_vertex:Mx,fog_fragment:kx,fog_pars_fragment:Tx,gradientmap_pars_fragment:Ax,lightmap_pars_fragment:Ex,lights_lambert_fragment:Cx,lights_lambert_pars_fragment:Rx,lights_pars_begin:Ix,lights_toon_fragment:Lx,lights_toon_pars_fragment:Nx,lights_phong_fragment:Dx,lights_phong_pars_fragment:Ux,lights_physical_fragment:Fx,lights_physical_pars_fragment:Ox,lights_fragment_begin:Bx,lights_fragment_maps:zx,lights_fragment_end:Hx,lightprobes_pars_fragment:Vx,logdepthbuf_fragment:Gx,logdepthbuf_pars_fragment:Wx,logdepthbuf_pars_vertex:Xx,logdepthbuf_vertex:qx,map_fragment:$x,map_pars_fragment:Yx,map_particle_fragment:jx,map_particle_pars_fragment:Zx,metalnessmap_fragment:Jx,metalnessmap_pars_fragment:Kx,morphinstance_vertex:Qx,morphcolor_vertex:eb,morphnormal_vertex:tb,morphtarget_pars_vertex:nb,morphtarget_vertex:ib,normal_fragment_begin:rb,normal_fragment_maps:ab,normal_pars_fragment:sb,normal_pars_vertex:ob,normal_vertex:lb,normalmap_pars_fragment:cb,clearcoat_normal_fragment_begin:db,clearcoat_normal_fragment_maps:hb,clearcoat_pars_fragment:ub,iridescence_pars_fragment:pb,opaque_fragment:fb,packing:mb,premultiplied_alpha_fragment:gb,project_vertex:xb,dithering_fragment:bb,dithering_pars_fragment:yb,roughnessmap_fragment:vb,roughnessmap_pars_fragment:_b,shadowmap_pars_fragment:wb,shadowmap_pars_vertex:Sb,shadowmap_vertex:Mb,shadowmask_pars_fragment:kb,skinbase_vertex:Tb,skinning_pars_vertex:Ab,skinning_vertex:Eb,skinnormal_vertex:Cb,specularmap_fragment:Rb,specularmap_pars_fragment:Ib,tonemapping_fragment:Pb,tonemapping_pars_fragment:Lb,transmission_fragment:Nb,transmission_pars_fragment:Db,uv_pars_fragment:Ub,uv_pars_vertex:Fb,uv_vertex:Ob,worldpos_vertex:Bb,background_vert:zb,background_frag:Hb,backgroundCube_vert:Vb,backgroundCube_frag:Gb,cube_vert:Wb,cube_frag:Xb,depth_vert:qb,depth_frag:$b,distance_vert:Yb,distance_frag:jb,equirect_vert:Zb,equirect_frag:Jb,linedashed_vert:Kb,linedashed_frag:Qb,meshbasic_vert:ey,meshbasic_frag:ty,meshlambert_vert:ny,meshlambert_frag:iy,meshmatcap_vert:ry,meshmatcap_frag:ay,meshnormal_vert:sy,meshnormal_frag:oy,meshphong_vert:ly,meshphong_frag:cy,meshphysical_vert:dy,meshphysical_frag:hy,meshtoon_vert:uy,meshtoon_frag:py,points_vert:fy,points_frag:my,shadow_vert:gy,shadow_frag:xy,sprite_vert:by,sprite_frag:yy},is=class extends hn{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let i={width:e,height:e,depth:1},r=[i,i,i,i,i,i];this.texture=new Ia(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new Or(5,5,5),a=new un({name:"CubemapFromEquirect",uniforms:nr(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:tn,blending:Ki});a.uniforms.tEquirect.value=t;let s=new Dt(r,a),o=t.minFilter;return t.minFilter===er&&(t.minFilter=Kt),new zr(1,10,this).update(e,s),t.minFilter=o,s.geometry.dispose(),s.material.dispose(),this}clear(e,t=!0,i=!0,r=!0){let a=e.getRenderTarget();for(let s=0;s<6;s++)e.setRenderTarget(this,s),e.clear(t,i,r);e.setRenderTarget(a)}},Pl=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new zr(1,10,null),this._boxMesh=new Dt(new Or(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let i;return e.mapping===ui||e.mapping===Li?(this._cubemapMaterial===null&&(this._cubemapMaterial=wf(this._name)),i=this._cubemapMaterial,i.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=_f(this._name)),i=this._equirectMaterial),i.uniforms.envMap.value=e,this.render(t,0,i),t}render(e,t,i){let r=this._boxMesh,a=this._cubeCamera;r.material=i,a.renderTarget=e,a.activeMipmapLevel=t;let s=e.width>>t;e.viewport.set(0,0,s,s),a.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=wf(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=_f(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function Ll(n,e,t){return new is(n,{minFilter:er,generateMipmaps:e,type:Ln,colorSpace:ya,depthBuffer:t})}function qr(n,e,t){return new un({name:n,uniforms:e,vertexShader:dt.cube_vert,fragmentShader:t,side:tn,blending:Ki,depthTest:!1,depthWrite:!1})}function _f(n){return qr(n+"EquirectangularToCubemap",{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function wf(n){return qr(n+"CubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var vy=256,Sf=256,_y=512,Vd=class{constructor(e){this._cubeMapGenerator=new Pl(e,"BackgroundBlur"),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,i=null){let r=t*9-1,a=(r<0?Math.max(r+1,0):Math.pow(2,r))/64,s=Math.min(Math.max(es(6/a),16),vy),o=Math.min(2*s,Sf),l=2/o,c=2/s,d=Math.max(Math.sqrt(Math.max(a*a-c*c/3-l*l/6,0)),.25*c);i!==null&&i.width!==s&&(i.dispose(),i=null),i===null&&(i=Ll(s,!1,!1),i.texture.minFilter=Kt);let u=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=wy());let h=this._blurMaterial.uniforms;return h.envMap.value=u.texture,h.falloff.value=-.5/(d*d),h.level.value=Math.log2(u.width/o),h.sourceSize.value=o,h.radius.value=s>16?Math.ceil(4*d/l):0,this._cubeMapGenerator.render(i,0,this._blurMaterial),i}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,r=e.mapping===ui||e.mapping===Li?t[0].width||t[0].image.width:t.width/8,a=Math.min(Math.max(es(r),Sf),_y);return this._sourceTarget!==null&&this._sourceTarget.width!==a&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=Ll(a,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}};function wy(){return qr("BackgroundBlur",{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`)}var Ve={common:{diffuse:{value:new st(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new at},alphaMap:{value:null},alphaMapTransform:{value:new at},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new at}},envmap:{envMap:{value:null},envMapRotation:{value:new at},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new at}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new at}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new at},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new at},normalScale:{value:new rt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new at},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new at}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new at}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new at}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new st(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new st(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new at},alphaTest:{value:0},uvTransform:{value:new at}},sprite:{diffuse:{value:new st(16777215)},opacity:{value:1},center:{value:new rt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new at},alphaMap:{value:null},alphaMapTransform:{value:new at},alphaTest:{value:0}}},Kn={basic:{uniforms:jt([Ve.common,Ve.specularmap,Ve.envmap,Ve.aomap,Ve.lightmap,Ve.fog]),vertexShader:dt.meshbasic_vert,fragmentShader:dt.meshbasic_frag},lambert:{uniforms:jt([Ve.common,Ve.specularmap,Ve.envmap,Ve.aomap,Ve.lightmap,Ve.emissivemap,Ve.bumpmap,Ve.normalmap,Ve.displacementmap,Ve.fog,Ve.lights,{emissive:{value:new st(0)},envMapIntensity:{value:1}}]),vertexShader:dt.meshlambert_vert,fragmentShader:dt.meshlambert_frag},phong:{uniforms:jt([Ve.common,Ve.specularmap,Ve.envmap,Ve.aomap,Ve.lightmap,Ve.emissivemap,Ve.bumpmap,Ve.normalmap,Ve.displacementmap,Ve.fog,Ve.lights,{emissive:{value:new st(0)},specular:{value:new st(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:dt.meshphong_vert,fragmentShader:dt.meshphong_frag},standard:{uniforms:jt([Ve.common,Ve.envmap,Ve.aomap,Ve.lightmap,Ve.emissivemap,Ve.bumpmap,Ve.normalmap,Ve.displacementmap,Ve.roughnessmap,Ve.metalnessmap,Ve.fog,Ve.lights,{emissive:{value:new st(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:dt.meshphysical_vert,fragmentShader:dt.meshphysical_frag},toon:{uniforms:jt([Ve.common,Ve.aomap,Ve.lightmap,Ve.emissivemap,Ve.bumpmap,Ve.normalmap,Ve.displacementmap,Ve.gradientmap,Ve.fog,Ve.lights,{emissive:{value:new st(0)}}]),vertexShader:dt.meshtoon_vert,fragmentShader:dt.meshtoon_frag},matcap:{uniforms:jt([Ve.common,Ve.bumpmap,Ve.normalmap,Ve.displacementmap,Ve.fog,{matcap:{value:null}}]),vertexShader:dt.meshmatcap_vert,fragmentShader:dt.meshmatcap_frag},points:{uniforms:jt([Ve.points,Ve.fog]),vertexShader:dt.points_vert,fragmentShader:dt.points_frag},dashed:{uniforms:jt([Ve.common,Ve.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:dt.linedashed_vert,fragmentShader:dt.linedashed_frag},depth:{uniforms:jt([Ve.common,Ve.displacementmap]),vertexShader:dt.depth_vert,fragmentShader:dt.depth_frag},normal:{uniforms:jt([Ve.common,Ve.bumpmap,Ve.normalmap,Ve.displacementmap,{opacity:{value:1}}]),vertexShader:dt.meshnormal_vert,fragmentShader:dt.meshnormal_frag},sprite:{uniforms:jt([Ve.sprite,Ve.fog]),vertexShader:dt.sprite_vert,fragmentShader:dt.sprite_frag},background:{uniforms:{uvTransform:{value:new at},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:dt.background_vert,fragmentShader:dt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new at}},vertexShader:dt.backgroundCube_vert,fragmentShader:dt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:dt.cube_vert,fragmentShader:dt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:dt.equirect_vert,fragmentShader:dt.equirect_frag},distance:{uniforms:jt([Ve.common,Ve.displacementmap,{referencePosition:{value:new re},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:dt.distance_vert,fragmentShader:dt.distance_frag},shadow:{uniforms:jt([Ve.lights,Ve.fog,{color:{value:new st(0)},opacity:{value:1}}]),vertexShader:dt.shadow_vert,fragmentShader:dt.shadow_frag}};Kn.physical={uniforms:jt([Kn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new at},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new at},clearcoatNormalScale:{value:new rt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new at},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new at},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new at},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new at},sheen:{value:0},sheenColor:{value:new st(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new at},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new at},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new at},transmissionSamplerSize:{value:new rt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new at},attenuationDistance:{value:0},attenuationColor:{value:new st(0)},specularColor:{value:new st(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new at},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new at},anisotropyVector:{value:new rt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new at}}]),vertexShader:dt.meshphysical_vert,fragmentShader:dt.meshphysical_frag};var Rl={r:0,b:0,g:0},Sy=new vt,Gf=new at;Gf.set(-1,0,0,0,1,0,0,0,1);function My(n,e,t,i,r,a){let s=new st(0),o=r===!0?0:1,l,c,d=null,u=0,h=null,p=new WeakMap,x=null;function y(S){let M=S.isScene===!0?S.background:null;if(M&&M.isTexture){let g=M.mapping;(g===ui||g===Li||g===qa||g===$a)&&S.backgroundBlurriness>0&&M.isPMREMTexture===!1?M=f(S):M=e.get(M)}return M}function f(S){let M=S.background,g=p.get(S);g===void 0&&(g={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){g.texture.removeEventListener("dispose",g.onTextureDispose),g.texture=null,g.renderTarget.dispose(),g.renderTarget=null}},p.set(S,g));let _=S.backgroundBlurriness;if(g.texture!==M||g.version!==M.pmremVersion||g.blurriness!==_){let U=M.image;if(!(U&&(M.isCubeTexture===!0?U.length===6&&U.includes(void 0)===!1:U.height>0)))return null;x===null&&(x=new Vd(n)),g.renderTarget=x.fromTexture(M,_,g.renderTarget),g.texture!==M&&(g.texture!==null&&g.texture.removeEventListener("dispose",g.onTextureDispose),M.addEventListener("dispose",g.onTextureDispose),g.texture=M),g.version=M.pmremVersion,g.blurriness=_}return g.renderTarget.texture}function m(S){let M=!1,g=y(S);g===null?A(s,o):g&&g.isColor&&(A(g,1),M=!0);let _=n.xr.getEnvironmentBlendMode();_==="additive"?t.buffers.color.setClear(0,0,0,1,a):_==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,a),(n.autoClear||M)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function v(S,M){let g=y(M);g&&g.isCubeTexture?(c===void 0&&(c=new Dt(new Or(1,1,1),new un({name:"BackgroundCubeMaterial",uniforms:nr(Kn.backgroundCube.uniforms),vertexShader:Kn.backgroundCube.vertexShader,fragmentShader:Kn.backgroundCube.fragmentShader,side:tn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(_,U,I){this.matrixWorld.copyPosition(I.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(c)),c.material.uniforms.envMap.value=g,c.material.uniforms.backgroundBlurriness.value=M.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(Sy.makeRotationFromEuler(M.backgroundRotation)).transpose(),g.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Gf),c.material.toneMapped=mt.getTransfer(g.colorSpace)!==wt,(d!==g||u!==g.version||h!==n.toneMapping)&&(c.material.needsUpdate=!0,d=g,u=g.version,h=n.toneMapping),c.layers.enableAll(),S.unshift(c,c.geometry,c.material,0,0,null)):g&&g.isTexture&&(l===void 0&&(l=new Dt(new Zi(2,2),new un({name:"BackgroundMaterial",uniforms:nr(Kn.background.uniforms),vertexShader:Kn.background.vertexShader,fragmentShader:Kn.background.fragmentShader,side:Pi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(l)),l.material.uniforms.t2D.value=g,l.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,l.material.toneMapped=mt.getTransfer(g.colorSpace)!==wt,g.matrixAutoUpdate===!0&&g.updateMatrix(),l.material.uniforms.uvTransform.value.copy(g.matrix),(d!==g||u!==g.version||h!==n.toneMapping)&&(l.material.needsUpdate=!0,d=g,u=g.version,h=n.toneMapping),l.layers.enableAll(),S.unshift(l,l.geometry,l.material,0,0,null))}function A(S,M){S.getRGB(Rl,Ud(n)),t.buffers.color.setClear(Rl.r,Rl.g,Rl.b,M,a)}function T(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),p=new WeakMap,x!==null&&(x.dispose(),x=null)}return{getClearColor:function(){return s},setClearColor:function(S,M=1){s.set(S),o=M,A(s,o)},getClearAlpha:function(){return o},setClearAlpha:function(S){o=S,A(s,o)},render:m,addToRenderList:v,dispose:T}}function ky(n,e){let t=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},r=h(null),a=r,s=!1;function o(z,X,F,j,Y){let H=!1,D=u(z,j,F,X);a!==D&&(a=D,c(a.object)),H=p(z,j,F,Y),H&&x(z,j,F,Y),Y!==null&&e.update(Y,n.ELEMENT_ARRAY_BUFFER),(H||s)&&(s=!1,T(z,X,F,j),Y!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.get(Y).buffer))}function l(){return n.createVertexArray()}function c(z){return n.bindVertexArray(z)}function d(z){return n.deleteVertexArray(z)}function u(z,X,F,j){let Y=j.wireframe===!0,H=i[X.id];H===void 0&&(H={},i[X.id]=H);let D=z.isInstancedMesh===!0?z.id:0,Z=H[D];Z===void 0&&(Z={},H[D]=Z);let O=Z[F.id];O===void 0&&(O={},Z[F.id]=O);let $=O[Y];return $===void 0&&($=h(l()),O[Y]=$),$}function h(z){let X=[],F=[],j=[];for(let Y=0;Y<t;Y++)X[Y]=0,F[Y]=0,j[Y]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:X,enabledAttributes:F,attributeDivisors:j,object:z,attributes:{},index:null}}function p(z,X,F,j){let Y=a.attributes,H=X.attributes,D=0,Z=F.getAttributes();for(let O in Z)if(Z[O].location>=0){let pe=Y[O],_e=H[O];if(_e===void 0&&(O==="instanceMatrix"&&z.instanceMatrix&&(_e=z.instanceMatrix),O==="instanceColor"&&z.instanceColor&&(_e=z.instanceColor)),pe===void 0||pe.attribute!==_e||_e&&pe.data!==_e.data)return!0;D++}return a.attributesNum!==D||a.index!==j}function x(z,X,F,j){let Y={},H=X.attributes,D=0,Z=F.getAttributes();for(let O in Z)if(Z[O].location>=0){let pe=H[O];pe===void 0&&(O==="instanceMatrix"&&z.instanceMatrix&&(pe=z.instanceMatrix),O==="instanceColor"&&z.instanceColor&&(pe=z.instanceColor));let _e={};_e.attribute=pe,pe&&pe.data&&(_e.data=pe.data),Y[O]=_e,D++}a.attributes=Y,a.attributesNum=D,a.index=j}function y(){let z=a.newAttributes;for(let X=0,F=z.length;X<F;X++)z[X]=0}function f(z){m(z,0)}function m(z,X){let F=a.newAttributes,j=a.enabledAttributes,Y=a.attributeDivisors;F[z]=1,j[z]===0&&(n.enableVertexAttribArray(z),j[z]=1),Y[z]!==X&&(n.vertexAttribDivisor(z,X),Y[z]=X)}function v(){let z=a.newAttributes,X=a.enabledAttributes;for(let F=0,j=X.length;F<j;F++)X[F]!==z[F]&&(n.disableVertexAttribArray(F),X[F]=0)}function A(z,X,F,j,Y,H,D){D===!0?n.vertexAttribIPointer(z,X,F,Y,H):n.vertexAttribPointer(z,X,F,j,Y,H)}function T(z,X,F,j){y();let Y=j.attributes,H=F.getAttributes(),D=X.defaultAttributeValues;for(let Z in H){let O=H[Z];if(O.location>=0){let $=Y[Z];if($===void 0&&(Z==="instanceMatrix"&&z.instanceMatrix&&($=z.instanceMatrix),Z==="instanceColor"&&z.instanceColor&&($=z.instanceColor)),$!==void 0){let pe=$.normalized,_e=$.itemSize,Ie=e.get($);if(Ie===void 0)continue;let K=Ie.buffer,we=Ie.type,be=Ie.bytesPerElement,Q=we===n.INT||we===n.UNSIGNED_INT||$.gpuType===Xo;if($.isInterleavedBufferAttribute){let ne=$.data,Me=ne.isInterleavedBuffer===!0?ne.stride:ne.itemSize,ee=$.offset;if(ne.isInstancedInterleavedBuffer||ne.isInstancedBufferAttribute){for(let ae=0;ae<O.locationSize;ae++)m(O.location+ae,ne.meshPerAttribute);z.isInstancedMesh!==!0&&j._maxInstanceCount===void 0&&(j._maxInstanceCount=ne.meshPerAttribute*ne.count)}else for(let ae=0;ae<O.locationSize;ae++)f(O.location+ae);n.bindBuffer(n.ARRAY_BUFFER,K);for(let ae=0;ae<O.locationSize;ae++)A(O.location+ae,_e/O.locationSize,we,pe,Me*be,(ee+_e/O.locationSize*ae)*be,Q)}else{if($.isInstancedBufferAttribute){for(let ne=0;ne<O.locationSize;ne++)m(O.location+ne,$.meshPerAttribute);z.isInstancedMesh!==!0&&j._maxInstanceCount===void 0&&(j._maxInstanceCount=$.meshPerAttribute*$.count)}else for(let ne=0;ne<O.locationSize;ne++)f(O.location+ne);n.bindBuffer(n.ARRAY_BUFFER,K);for(let ne=0;ne<O.locationSize;ne++)A(O.location+ne,_e/O.locationSize,we,pe,_e*be,_e/O.locationSize*ne*be,Q)}}else if(D!==void 0){let pe=D[Z];if(pe!==void 0)switch(pe.length){case 2:n.vertexAttrib2fv(O.location,pe);break;case 3:n.vertexAttrib3fv(O.location,pe);break;case 4:n.vertexAttrib4fv(O.location,pe);break;default:n.vertexAttrib1fv(O.location,pe)}}}}v()}function S(){U();for(let z in i){let X=i[z];for(let F in X){let j=X[F];for(let Y in j){let H=j[Y];for(let D in H)d(H[D].object),delete H[D];delete j[Y]}}delete i[z]}}function M(z){if(i[z.id]===void 0)return;let X=i[z.id];for(let F in X){let j=X[F];for(let Y in j){let H=j[Y];for(let D in H)d(H[D].object),delete H[D];delete j[Y]}}delete i[z.id]}function g(z){for(let X in i){let F=i[X];for(let j in F){let Y=F[j];if(Y[z.id]===void 0)continue;let H=Y[z.id];for(let D in H)d(H[D].object),delete H[D];delete Y[z.id]}}}function _(z){for(let X in i){let F=i[X],j=z.isInstancedMesh===!0?z.id:0,Y=F[j];if(Y!==void 0){for(let H in Y){let D=Y[H];for(let Z in D)d(D[Z].object),delete D[Z];delete Y[H]}delete F[j],Object.keys(F).length===0&&delete i[X]}}}function U(){I(),s=!0,a!==r&&(a=r,c(a.object))}function I(){r.geometry=null,r.program=null,r.wireframe=!1}return{setup:o,reset:U,resetDefaultState:I,dispose:S,releaseStatesOfGeometry:M,releaseStatesOfObject:_,releaseStatesOfProgram:g,initAttributes:y,enableAttribute:f,disableUnusedAttributes:v}}function Ty(n,e,t){let i;function r(l){i=l}function a(l,c){n.drawArrays(i,l,c),t.update(c,i,1)}function s(l,c,d){d!==0&&(n.drawArraysInstanced(i,l,c,d),t.update(c,i,d))}function o(l,c,d){if(d===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,c,0,d);let h=0;for(let p=0;p<d;p++)h+=c[p];t.update(h,i,1)}this.setMode=r,this.render=a,this.renderInstances=s,this.renderMultiDraw=o}function Ay(n,e,t,i){let r;function a(){if(r!==void 0)return r;if(e.has("EXT_texture_filter_anisotropic")===!0){let g=e.get("EXT_texture_filter_anisotropic");r=n.getParameter(g.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else r=0;return r}function s(g){return!(g!==Nn&&i.convert(g)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(g){let _=g===Ln&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(g!==sn&&g!==fn&&!_&&i.convert(g)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE))}function l(g){if(g==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";g="mediump"}return g==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",d=l(c);d!==c&&(et("WebGLRenderer:",c,"not supported, using",d,"instead."),c=d);let u=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),h=t.logarithmicDepthBuffer===!0&&u===!1;t.reversedDepthBuffer===!0&&u===!1&&et("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&u===!0&&et("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let p=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),x=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),y=n.getParameter(n.MAX_TEXTURE_SIZE),f=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),m=n.getParameter(n.MAX_VERTEX_ATTRIBS),v=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),A=n.getParameter(n.MAX_VARYING_VECTORS),T=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),S=n.getParameter(n.MAX_SAMPLES),M=n.getParameter(n.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:a,getMaxPrecision:l,textureFormatReadable:s,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:h,reversedDepthBuffer:u,maxTextures:p,maxVertexTextures:x,maxTextureSize:y,maxCubemapSize:f,maxAttributes:m,maxVertexUniforms:v,maxVaryings:A,maxFragmentUniforms:T,maxSamples:S,samples:M}}function Ey(n){let e=this,t=null,i=0,r=!1,a=!1,s=new In,o=new at,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,h){let p=u.length!==0||h||i!==0||r;return r=h,i=u.length,p},this.beginShadows=function(){a=!0,d(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(u,h){t=d(u,h,0)},this.setState=function(u,h,p){let x=u.clippingPlanes,y=u.clipIntersection,f=u.clipShadows,m=n.get(u);if(!r||x===null||x.length===0||a&&!f)a?d(null):c();else{let v=a?0:i,A=v*4,T=m.clippingState||null;l.value=T,T=d(x,h,A,p);for(let S=0;S!==A;++S)T[S]=t[S];m.clippingState=T,this.numIntersection=y?this.numPlanes:0,this.numPlanes+=v}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0}function d(u,h,p,x){let y=u!==null?u.length:0,f=null;if(y!==0){if(f=l.value,x!==!0||f===null){let m=p+y*4,v=h.matrixWorldInverse;o.getNormalMatrix(v),(f===null||f.length<m)&&(f=new Float32Array(m));for(let A=0,T=p;A!==y;++A,T+=4)s.copy(u[A]).applyMatrix4(v,o),s.normal.toArray(f,T),f[T+3]=s.constant}l.value=f,l.needsUpdate=!0}return e.numPlanes=y,e.numIntersection=0,f}}var Mf=256,Cy=3,Ry=20,Wf=256,Xf=16,Iy=3,Py=new re,Ly=new st,Nl=class n{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new Pl(e,"PMREM"),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,i=.1,r=100,a={}){let{size:s=256,position:o=Py}=a,l=this._renderer;this._setSize(s);let c=this._allocateTarget(),d=this._getSourceTarget(!0);t>0&&(d.texture.mipmapsAutoUpdate=!1);let u=l.autoClear,h=l.autoClearColor,p=l.autoClearDepth,x=l.autoClearStencil,y=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,y===null&&(e.background=l.getClearColor(Ly));let f=new zr(i,r,d);return f.position.copy(o),f.update(l,e),l.autoClear=u,l.autoClearColor=h,l.autoClearDepth=p,l.autoClearStencil=x,e.background=y,t>0&&(d.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(Mf,es(e))}_fromTexture(e,t){e.mapping===ui||e.mapping===Li?this._setSize(e.image.length===0?Mf:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let i=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(i),i}_allocateTarget(){let e=this._cubeSize,t=Ll(e,!1,!1),i=Math.log2(e)-Cy;for(let r=0;r<=i;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,i=this._sourceTarget;return(i===null||i.width!==t||e&&i.depthBuffer===!1)&&(i!==null&&i.dispose(),this._sourceTarget=Ll(t,!0,e)),this._sourceTarget}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=Ny(),this._integrationMaterial=Dy());let t=this._cubeSize,i=e.texture.mipmaps.length-1,r=this._ggxMaterial.uniforms;r.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(t/Xf);for(let s=0;s<=i;s++){let o=n.lodToRoughness(s,i);if(s>i-Iy)a.roughness.value=o,this._cubeMapGenerator.render(e,s,this._integrationMaterial);else{let l=o>0?Math.log2(t)+.5*Math.log2(6/(Wf*Math.pow(o,4)))+.5:0;r.roughness.value=o,r.lodBias.value=l,this._cubeMapGenerator.render(e,s,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Uy());let i=this._blurMaterial,r=i.uniforms,a=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=a.texture,this._cubeMapGenerator.render(e,0,i),r.envMap.value=e.texture,this._cubeMapGenerator.render(a,0,i)}};function Ny(){return qr("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Wf}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Dy(){return qr("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Xf}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function Uy(){return qr("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Ry}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function Fy(n){let e=new WeakMap,t=new WeakMap,i=null;function r(h,p=!1){return h==null?null:p?s(h):a(h)}function a(h){if(h&&h.isTexture){let p=h.mapping;if(p===qa||p===$a)if(e.has(h)){let x=e.get(h).texture;return o(x,h.mapping)}else{let x=h.image;if(x&&x.height>0){let y=new is(x.height);return y.fromEquirectangularTexture(n,h),e.set(h,y),h.addEventListener("dispose",c),o(y.texture,h.mapping)}else return null}}return h}function s(h){if(h&&h.isTexture&&h.isPMREMTexture!==!0){let p=h.mapping,x=p===qa||p===$a,y=p===ui||p===Li;if(x||y){let f=t.get(h),m=f!==void 0?f.texture.pmremVersion:0;if(h.isRenderTargetTexture&&h.pmremVersion!==m)return i===null&&(i=new Nl(n)),f=x?i.fromEquirectangular(h,f):i.fromCubemap(h,f),f.texture.pmremVersion=h.pmremVersion,t.set(h,f),f.texture;if(f!==void 0)return f.texture;{let v=h.image;return x&&v&&v.height>0||y&&v&&l(v)?(i===null&&(i=new Nl(n)),f=x?i.fromEquirectangular(h):i.fromCubemap(h),f.texture.pmremVersion=h.pmremVersion,t.set(h,f),h.addEventListener("dispose",d),f.texture):null}}}return h}function o(h,p){return p===qa?h.mapping=ui:p===$a&&(h.mapping=Li),h}function l(h){let p=0,x=6;for(let y=0;y<x;y++)h[y]!==void 0&&p++;return p===x}function c(h){let p=h.target;p.removeEventListener("dispose",c);let x=e.get(p);x!==void 0&&(e.delete(p),x.dispose())}function d(h){let p=h.target;p.removeEventListener("dispose",d);let x=t.get(p);x!==void 0&&(t.delete(p),x.dispose())}function u(){e=new WeakMap,t=new WeakMap,i!==null&&(i.dispose(),i=null)}return{get:r,dispose:u}}function Oy(n){let e={};function t(i){if(e[i]!==void 0)return e[i];let r=n.getExtension(i);return e[i]=r,r}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){let r=t(i);return r===null&&Gn("WebGLRenderer: "+i+" extension not supported."),r}}}function By(n,e,t,i){let r={},a=new WeakMap,s=new FinalizationRegistry(x=>delete r[x]);function o(x){l(x.target)}function l(x){x.index!==null&&e.remove(x.index);for(let f in x.attributes)e.remove(x.attributes[f]);x.removeEventListener("dispose",o),delete r[x.id],s.unregister(x);let y=a.get(x);y&&(e.remove(y),a.delete(x)),i.releaseStatesOfGeometry(x),x.isInstancedBufferGeometry===!0&&delete x._maxInstanceCount,t.memory.geometries--}function c(x,y){return r[y.id]!==void 0||(y.addEventListener("dispose",o),r[y.id]=new WeakRef(y),s.register(y,y.id,y),t.memory.geometries++),y}function d(x){let y=x.attributes;for(let f in y)e.update(y[f],n.ARRAY_BUFFER)}function u(x){let y=x.index,f=x.attributes.position,m=0;if(f===void 0)return;let v=y!==null?y.count:f.count-1,A=f.count>=65535?Ta:ka,T=new A(Math.ceil(v/3)*6,1),S=T.array;if(y!==null){let g=y.array;m=y.version;for(let _=0,U=0;_<v;_+=3){let I=g[_+0],z=g[_+1],X=g[_+2];S[U++]=I,S[U++]=z,S[U++]=z,S[U++]=X,S[U++]=X,S[U++]=I}}else{m=f.version;for(let g=0,_=0;g<v;g+=3){let U=g+0,I=g+1,z=g+2;S[_++]=U,S[_++]=I,S[_++]=I,S[_++]=z,S[_++]=z,S[_++]=U}}T.version=m;let M=a.get(x);M&&e.remove(M),a.set(x,T)}function h(x){let y=a.get(x);if(y){let f=x.index;f!==null&&y.version<f.version&&u(x)}else u(x);return a.get(x)}function p(){for(let x in r){let y=r[x].deref();y!==void 0&&l(y)}}return{get:c,update:d,getWireframeAttribute:h,dispose:p}}function zy(n,e,t){let i;function r(u){i=u}let a,s;function o(u){a=u.type,s=u.bytesPerElement}function l(u,h){n.drawElements(i,h,a,u*s),t.update(h,i,1)}function c(u,h,p){p!==0&&(n.drawElementsInstanced(i,h,a,u*s,p),t.update(h,i,p))}function d(u,h,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,h,0,a,u,0,p);let y=0;for(let f=0;f<p;f++)y+=h[f];t.update(y,i,1)}this.setMode=r,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=d}function Hy(n){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function i(a,s,o){switch(t.calls++,s){case n.TRIANGLES:t.triangles+=o*(a/3);break;case n.LINES:t.lines+=o*(a/2);break;case n.LINE_STRIP:t.lines+=o*(a-1);break;case n.LINE_LOOP:t.lines+=o*a;break;case n.POINTS:t.points+=o*a;break;default:Qe("WebGLInfo: Unknown draw mode:",s);break}}function r(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:r,update:i}}function Vy(n,e,t){let i=new WeakMap,r=new Et;function a(s,o,l){let c=s.morphTargetInfluences,d=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=d!==void 0?d.length:0,h=i.get(o);if(h===void 0||h.count!==u){let U=function(){g.dispose(),i.delete(o),o.removeEventListener("dispose",U)};h!==void 0&&h.texture.dispose();let p=o.morphAttributes.position!==void 0,x=o.morphAttributes.normal!==void 0,y=o.morphAttributes.color!==void 0,f=o.morphAttributes.position||[],m=o.morphAttributes.normal||[],v=o.morphAttributes.color||[],A=0;p===!0&&(A=1),x===!0&&(A=2),y===!0&&(A=3);let T=o.attributes.position.count*A,S=1;T>e.maxTextureSize&&(S=Math.ceil(T/e.maxTextureSize),T=e.maxTextureSize);let M=new Float32Array(T*S*4*u),g=new wa(M,T,S,u);g.type=fn,g.needsUpdate=!0;let _=A*4;for(let I=0;I<u;I++){let z=f[I],X=m[I],F=v[I],j=T*S*4*I;for(let Y=0;Y<z.count;Y++){let H=Y*_;p===!0&&(r.fromBufferAttribute(z,Y),M[j+H+0]=r.x,M[j+H+1]=r.y,M[j+H+2]=r.z,M[j+H+3]=0),x===!0&&(r.fromBufferAttribute(X,Y),M[j+H+4]=r.x,M[j+H+5]=r.y,M[j+H+6]=r.z,M[j+H+7]=0),y===!0&&(r.fromBufferAttribute(F,Y),M[j+H+8]=r.x,M[j+H+9]=r.y,M[j+H+10]=r.z,M[j+H+11]=F.itemSize===4?r.w:1)}}h={count:u,texture:g,size:new rt(T,S)},i.set(o,h),o.addEventListener("dispose",U)}if(s.isInstancedMesh===!0&&s.morphTexture!==null)l.getUniforms().setValue(n,"morphTexture",s.morphTexture,t);else{let p=0;for(let y=0;y<c.length;y++)p+=c[y];let x=o.morphTargetsRelative?1:1-p;l.getUniforms().setValue(n,"morphTargetBaseInfluence",x),l.getUniforms().setValue(n,"morphTargetInfluences",c)}l.getUniforms().setValue(n,"morphTargetsTexture",h.texture,t),l.getUniforms().setValue(n,"morphTargetsTextureSize",h.size)}return{update:a}}function Gy(n,e,t,i,r){let a=new WeakMap;function s(c){let d=r.render.frame,u=c.geometry,h=e.get(c,u);if(a.get(h)!==d&&(e.update(h),a.set(h,d)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),a.get(c)!==d&&(t.update(c.instanceMatrix,n.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,n.ARRAY_BUFFER),a.set(c,d))),c.isSkinnedMesh){let p=c.skeleton;a.get(p)!==d&&(p.update(),a.set(p,d))}return h}function o(){a=new WeakMap}function l(c){let d=c.target;d.removeEventListener("dispose",l),i.releaseStatesOfObject(d),t.remove(d.instanceMatrix),d.instanceColor!==null&&t.remove(d.instanceColor)}return{update:s,dispose:o}}var Wy={[pd]:"LINEAR_TONE_MAPPING",[fd]:"REINHARD_TONE_MAPPING",[md]:"CINEON_TONE_MAPPING",[gd]:"ACES_FILMIC_TONE_MAPPING",[bd]:"AGX_TONE_MAPPING",[yd]:"NEUTRAL_TONE_MAPPING",[xd]:"CUSTOM_TONE_MAPPING"};function Xy(n,e,t,i,r,a){let s=new hn(e,t,{type:n,depthBuffer:r,stencilBuffer:a,samples:i?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,l=null,c=null,d=new Gt;d.setAttribute("position",new Mt([-1,3,0,-1,-1,0,3,-1,0],3)),d.setAttribute("uv",new Mt([0,2,0,0,2,0],2));let u=new Co({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),h=new Dt(d,u),p=new Ji(-1,1,1,-1,0,1),x=null,y=null,f=!1,m,v=null,A=[],T=!1,S=performance.now();this.setSize=function(M,g){s.setSize(M,g),o!==null&&o.setSize(M,g),l!==null&&l.setSize(M,g);for(let _=0;_<A.length;_++){let U=A[_];U.setSize&&U.setSize(M,g)}},this.setEffects=function(M){A=M,T=A.length>0&&A[0].isRenderPass===!0;let g=s.width,_=s.height;A.length>0&&o===null&&(o=new hn(g,_,{type:Ln,depthBuffer:!1,stencilBuffer:!1}),l=new hn(g,_,{type:Ln,depthBuffer:!1,stencilBuffer:!1}));let U=r===!0&&A.some(I=>I.needsDepthTexture===!0);U!==(s.depthTexture!==null)&&(U===!0&&c===null&&(c=new di(g,_),a===!0&&(c.format=Zn,c.type=tr)),s.dispose(),s.depthTexture=U?c:null,s.resolveDepthBuffer=U,s.storeMultisampledDepthBuffer=U);for(let I=0;I<A.length;I++){let z=A[I];z.setSize&&z.setSize(g,_),U&&z.needsDepthTexture===!0&&z.setDepthTexture&&z.setDepthTexture(c)}},this.begin=function(M,g){if(f||M.toneMapping===jn&&A.length===0)return!1;if(v=g,g!==null){let _=g.width,U=g.height;(s.width!==_||s.height!==U)&&this.setSize(_,U)}return T===!1&&M.setRenderTarget(s),m=M.toneMapping,M.toneMapping=jn,!0},this.hasRenderPass=function(){return T},this.end=function(M){M.toneMapping=m,f=!0;let g=performance.now(),_=(g-S)/1e3;S=g;let U=s,I=o;for(let z=0;z<A.length;z++){let X=A[z];X.enabled!==!1&&(X.render(M,I,U,_),X.needsSwap!==!1&&(U=I,I=I===o?l:o))}if(x!==M.outputColorSpace||y!==M.toneMapping){x=M.outputColorSpace,y=M.toneMapping,u.defines={},mt.getTransfer(x)===wt&&(u.defines.SRGB_TRANSFER="");let z=Wy[y];z&&(u.defines[z]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=U.texture,M.setRenderTarget(v),M.render(h,p),v=null,f=!1},this.isCompositing=function(){return f},this.dispose=function(){s.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),c!==null&&c.dispose(),d.dispose(),u.dispose()}}var qf=new Qt,$f=new di(1,1),Yf=new La(1),jf=new wa,Zf=new Mo,Jf=new Ia,kf=[],Tf=[],Af=new Float32Array(16),Ef=new Float32Array(9),Cf=new Float32Array(4);function $r(n,e,t){let i=n[0];if(i<=0||i>0)return n;let r=e*t,a=kf[r];if(a===void 0&&(a=new Float32Array(r),kf[r]=a),e!==0){i.toArray(a,0);for(let s=1,o=0;s!==e;++s)o+=t,n[s].toArray(a,o)}return a}function Bt(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function zt(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function Ul(n,e){let t=Tf[e];t===void 0&&(t=new Int32Array(e),Tf[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function qy(n,e){let t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function $y(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Bt(t,e))return;n.uniform2fv(this.addr,e),zt(t,e)}}function Yy(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Bt(t,e))return;n.uniform3fv(this.addr,e),zt(t,e)}}function jy(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Bt(t,e))return;n.uniform4fv(this.addr,e),zt(t,e)}}function Zy(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Bt(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),zt(t,e)}else{if(Bt(t,i))return;Cf.set(i),n.uniformMatrix2fv(this.addr,!1,Cf),zt(t,i)}}function Jy(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Bt(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),zt(t,e)}else{if(Bt(t,i))return;Ef.set(i),n.uniformMatrix3fv(this.addr,!1,Ef),zt(t,i)}}function Ky(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Bt(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),zt(t,e)}else{if(Bt(t,i))return;Af.set(i),n.uniformMatrix4fv(this.addr,!1,Af),zt(t,i)}}function Qy(n,e){let t=this.cache;e=Number(e),t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function ev(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Bt(t,e))return;n.uniform2iv(this.addr,e),zt(t,e)}}function tv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Bt(t,e))return;n.uniform3iv(this.addr,e),zt(t,e)}}function nv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Bt(t,e))return;n.uniform4iv(this.addr,e),zt(t,e)}}function iv(n,e){let t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function rv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Bt(t,e))return;n.uniform2uiv(this.addr,e),zt(t,e)}}function av(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Bt(t,e))return;n.uniform3uiv(this.addr,e),zt(t,e)}}function sv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Bt(t,e))return;n.uniform4uiv(this.addr,e),zt(t,e)}}function Fl(n){return n.version===0&&(n.compareFunction=Rd,n.needsUpdate=!0),n}function ov(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r);let a;this.type===n.SAMPLER_2D_SHADOW?a=Fl($f):a=qf,t.setTexture2D(e||a,r)}function lv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture3D(e||Zf,r)}function cv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r);let a;this.type===n.SAMPLER_CUBE_SHADOW?a=Fl(Yf):a=Jf,t.setTextureCube(e||a,r)}function dv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture2DArray(e||jf,r)}function hv(n){switch(n){case 5126:return qy;case 35664:return $y;case 35665:return Yy;case 35666:return jy;case 35674:return Zy;case 35675:return Jy;case 35676:return Ky;case 5124:case 35670:return Qy;case 35667:case 35671:return ev;case 35668:case 35672:return tv;case 35669:case 35673:return nv;case 5125:return iv;case 36294:return rv;case 36295:return av;case 36296:return sv;case 35678:case 36198:case 36298:case 36306:case 35682:return ov;case 35679:case 36299:case 36307:return lv;case 35680:case 36300:case 36308:case 36293:return cv;case 36289:case 36303:case 36311:case 36292:return dv}}function uv(n,e){n.uniform1fv(this.addr,e)}function pv(n,e){let t=$r(e,this.size,2);n.uniform2fv(this.addr,t)}function fv(n,e){let t=$r(e,this.size,3);n.uniform3fv(this.addr,t)}function mv(n,e){let t=$r(e,this.size,4);n.uniform4fv(this.addr,t)}function gv(n,e){let t=$r(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function xv(n,e){let t=$r(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function bv(n,e){let t=$r(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function yv(n,e){n.uniform1iv(this.addr,e)}function vv(n,e){n.uniform2iv(this.addr,e)}function _v(n,e){n.uniform3iv(this.addr,e)}function wv(n,e){n.uniform4iv(this.addr,e)}function Sv(n,e){n.uniform1uiv(this.addr,e)}function Mv(n,e){n.uniform2uiv(this.addr,e)}function kv(n,e){n.uniform3uiv(this.addr,e)}function Tv(n,e){n.uniform4uiv(this.addr,e)}function Av(n,e,t){let i=this.cache,r=e.length,a=Ul(t,r);Bt(i,a)||(n.uniform1iv(this.addr,a),zt(i,a));let s;this.type===n.SAMPLER_2D_SHADOW?s=Fl($f):s=qf;for(let o=0;o!==r;++o)t.setTexture2D(e[o]||s,a[o])}function Ev(n,e,t){let i=this.cache,r=e.length,a=Ul(t,r);Bt(i,a)||(n.uniform1iv(this.addr,a),zt(i,a));for(let s=0;s!==r;++s)t.setTexture3D(e[s]||Zf,a[s])}function Cv(n,e,t){let i=this.cache,r=e.length,a=Ul(t,r);Bt(i,a)||(n.uniform1iv(this.addr,a),zt(i,a));let s;this.type===n.SAMPLER_CUBE_SHADOW?s=Fl(Yf):s=Jf;for(let o=0;o!==r;++o)t.setTextureCube(e[o]||s,a[o])}function Rv(n,e,t){let i=this.cache,r=e.length,a=Ul(t,r);Bt(i,a)||(n.uniform1iv(this.addr,a),zt(i,a));for(let s=0;s!==r;++s)t.setTexture2DArray(e[s]||jf,a[s])}function Iv(n){switch(n){case 5126:return uv;case 35664:return pv;case 35665:return fv;case 35666:return mv;case 35674:return gv;case 35675:return xv;case 35676:return bv;case 5124:case 35670:return yv;case 35667:case 35671:return vv;case 35668:case 35672:return _v;case 35669:case 35673:return wv;case 5125:return Sv;case 36294:return Mv;case 36295:return kv;case 36296:return Tv;case 35678:case 36198:case 36298:case 36306:case 35682:return Av;case 35679:case 36299:case 36307:return Ev;case 35680:case 36300:case 36308:case 36293:return Cv;case 36289:case 36303:case 36311:case 36292:return Rv}}var Gd=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=hv(t.type)}},Wd=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=Iv(t.type)}},Xd=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){let r=this.seq;for(let a=0,s=r.length;a!==s;++a){let o=r[a];o.setValue(e,t[o.id],i)}}},zd=/(\w+)(\])?(\[|\.)?/g;function Rf(n,e){n.seq.push(e),n.map[e.id]=e}function Pv(n,e,t){let i=n.name,r=i.length;for(zd.lastIndex=0;;){let a=zd.exec(i),s=zd.lastIndex,o=a[1],l=a[2]==="]",c=a[3];if(l&&(o=o|0),c===void 0||c==="["&&s+2===r){Rf(t,c===void 0?new Gd(o,n,e):new Wd(o,n,e));break}else{let u=t.map[o];u===void 0&&(u=new Xd(o),Rf(t,u)),t=u}}}var Xr=class{constructor(e,t){this.seq=[],this.map={};let i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let s=0;s<i;++s){let o=e.getActiveUniform(t,s),l=e.getUniformLocation(t,o.name);Pv(o,l,this)}let r=[],a=[];for(let s of this.seq)s.type===e.SAMPLER_2D_SHADOW||s.type===e.SAMPLER_CUBE_SHADOW||s.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(s):a.push(s);r.length>0&&(this.seq=r.concat(a))}setValue(e,t,i,r){let a=this.map[t];a!==void 0&&a.setValue(e,i,r)}setOptional(e,t,i){let r=t[i];r!==void 0&&this.setValue(e,i,r)}static upload(e,t,i,r){for(let a=0,s=t.length;a!==s;++a){let o=t[a],l=i[o.id];l.needsUpdate!==!1&&o.setValue(e,l.value,r)}}static seqWithValue(e,t){let i=[];for(let r=0,a=e.length;r!==a;++r){let s=e[r];s.id in t&&i.push(s)}return i}};function If(n,e,t){let i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}var Lv=37297,Nv=0;function Dv(n,e){let t=n.split(`
`),i=[],r=Math.max(e-6,0),a=Math.min(e+6,t.length);for(let s=r;s<a;s++){let o=s+1;i.push(`${o===e?">":" "} ${o}: ${t[s]}`)}return i.join(`
`)}var Pf=new at;function Uv(n){mt._getMatrix(Pf,mt.workingColorSpace,n);let e=`mat3( ${Pf.elements.map(t=>t.toFixed(4))} )`;switch(mt.getTransfer(n)){case va:return[e,"LinearTransferOETF"];case wt:return[e,"sRGBTransferOETF"];default:return et("WebGLProgram: Unsupported color space: ",n),[e,"LinearTransferOETF"]}}function Lf(n,e,t){let i=n.getShaderParameter(e,n.COMPILE_STATUS),a=(n.getShaderInfoLog(e)||"").trim();if(i&&a==="")return"";let s=/ERROR: 0:(\d+)/.exec(a);if(s){let o=parseInt(s[1]);return t.toUpperCase()+`

`+a+`

`+Dv(n.getShaderSource(e),o)}else return a}function Fv(n,e){let t=Uv(e);return[`vec4 ${n}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var Ov={[pd]:"Linear",[fd]:"Reinhard",[md]:"Cineon",[gd]:"ACESFilmic",[bd]:"AgX",[yd]:"Neutral",[xd]:"Custom"};function Bv(n,e){let t=Ov[e];return t===void 0?(et("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+n+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var Il=new re;function zv(){mt.getLuminanceCoefficients(Il);let n=Il.x.toFixed(4),e=Il.y.toFixed(4),t=Il.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Hv(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(ns).join(`
`)}function Vv(n){let e=[];for(let t in n){let i=n[t];i!==!1&&e.push("#define "+t+" "+i)}return e.join(`
`)}function Gv(n,e){let t={},i=n.getProgramParameter(e,n.ACTIVE_ATTRIBUTES);for(let r=0;r<i;r++){let a=n.getActiveAttrib(e,r),s=a.name,o=1;a.type===n.FLOAT_MAT2&&(o=2),a.type===n.FLOAT_MAT3&&(o=3),a.type===n.FLOAT_MAT4&&(o=4),t[s]={type:a.type,location:n.getAttribLocation(e,s),locationSize:o}}return t}function ns(n){return n!==""}function Nf(n,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function Df(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var Wv=/^[ \t]*#include +<([\w\d./]+)>/gm;function qd(n){return n.replace(Wv,Xv)}function Xv(n,e){let t=dt[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return qd(t)}var qv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Uf(n){return n.replace(qv,$v)}function $v(n,e,t,i){let r="";for(let a=parseInt(e);a<parseInt(t);a++)r+=i.replace(/\[\s*i\s*\]/g,"[ "+a+" ]").replace(/UNROLLED_LOOP_INDEX/g,a);return r}function Ff(n){let e=`precision ${n.precision} float;
	precision ${n.precision} int;
	precision ${n.precision} sampler2D;
	precision ${n.precision} samplerCube;
	precision ${n.precision} sampler3D;
	precision ${n.precision} sampler2DArray;
	precision ${n.precision} sampler2DShadow;
	precision ${n.precision} samplerCubeShadow;
	precision ${n.precision} sampler2DArrayShadow;
	precision ${n.precision} isampler2D;
	precision ${n.precision} isampler3D;
	precision ${n.precision} isamplerCube;
	precision ${n.precision} isampler2DArray;
	precision ${n.precision} usampler2D;
	precision ${n.precision} usampler3D;
	precision ${n.precision} usamplerCube;
	precision ${n.precision} usampler2DArray;
	`;return n.precision==="highp"?e+=`
#define HIGH_PRECISION`:n.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:n.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}var Yv={[Wa]:"SHADOWMAP_TYPE_PCF",[Hr]:"SHADOWMAP_TYPE_VSM"};function jv(n){return Yv[n.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var Zv={[Li]:"ENVMAP_MODE_REFRACTION"};function Jv(n){return n.envMap===!1?"ENVMAP_MODE_REFLECTION":Zv[n.envMapMode]||"ENVMAP_MODE_REFLECTION"}var Kv={[ud]:"ENVMAP_BLENDING_MULTIPLY",[Kp]:"ENVMAP_BLENDING_MIX",[Qp]:"ENVMAP_BLENDING_ADD"};function Qv(n){return n.envMap===!1?"ENVMAP_BLENDING_NONE":Kv[n.combine]||"ENVMAP_BLENDING_NONE"}function e1(n,e,t,i){let r=n.getContext(),a=t.defines,s=t.vertexShader,o=t.fragmentShader,l=jv(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",d=Jv(t),u=Qv(t),h=Hv(t),p=Vv(a),x=r.createProgram(),y,f,m=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(y=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(ns).join(`
`),y.length>0&&(y+=`
`),f=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(ns).join(`
`),f.length>0&&(f+=`
`)):(y=[Ff(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+d:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(ns).join(`
`),f=[Ff(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+d:"",t.envMap?"#define "+u:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==jn?"#define TONE_MAPPING":"",t.toneMapping!==jn?dt.tonemapping_pars_fragment:"",t.toneMapping!==jn?Bv("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",dt.colorspace_pars_fragment,Fv("linearToOutputTexel",t.outputColorSpace),zv(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(ns).join(`
`)),s=qd(s),s=Nf(s,t),s=Df(s,t),o=qd(o),o=Nf(o,t),o=Df(o,t),s=Uf(s),o=Uf(o),t.isRawShaderMaterial!==!0&&(m=`#version 300 es
`,y=[h,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+y,f=["#define varying in",t.glslVersion===Id?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===Id?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+f);let v=m+y+s,A=m+f+o,T=If(r,r.VERTEX_SHADER,v),S=If(r,r.FRAGMENT_SHADER,A);r.attachShader(x,T),r.attachShader(x,S),t.index0AttributeName!==void 0?r.bindAttribLocation(x,0,t.index0AttributeName):t.hasPositionAttribute===!0&&r.bindAttribLocation(x,0,"position"),r.linkProgram(x);function M(I){if(n.debug.checkShaderErrors){let z=r.getProgramInfoLog(x)||"",X=r.getShaderInfoLog(T)||"",F=r.getShaderInfoLog(S)||"",j=z.trim(),Y=X.trim(),H=F.trim(),D=!0,Z=!0;if(r.getProgramParameter(x,r.LINK_STATUS)===!1)if(D=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(r,x,T,S);else{let O=Lf(r,T,"vertex"),$=Lf(r,S,"fragment");Qe("WebGLProgram: Shader Error "+r.getError()+" - VALIDATE_STATUS "+r.getProgramParameter(x,r.VALIDATE_STATUS)+`

Material Name: `+I.name+`
Material Type: `+I.type+`

Program Info Log: `+j+`
`+O+`
`+$)}else j!==""?et("WebGLProgram: Program Info Log:",j):(Y===""||H==="")&&(Z=!1);Z&&(I.diagnostics={runnable:D,programLog:j,vertexShader:{log:Y,prefix:y},fragmentShader:{log:H,prefix:f}})}r.deleteShader(T),r.deleteShader(S),g=new Xr(r,x),_=Gv(r,x)}let g;this.getUniforms=function(){return g===void 0&&M(this),g};let _;this.getAttributes=function(){return _===void 0&&M(this),_};let U=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return U===!1&&(U=r.getProgramParameter(x,Lv)),U},this.destroy=function(){i.releaseStatesOfProgram(this),r.deleteProgram(x),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=Nv++,this.cacheKey=e,this.usedTimes=1,this.program=x,this.vertexShader=T,this.fragmentShader=S,this}var t1=0,$d=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,i){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(i)===!1&&(r.add(i),i.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){let t=this.shaderCache,i=t.get(e);return i===void 0&&(i=new Yd(e),t.set(e,i)),i}},Yd=class{constructor(e){this.id=t1++,this.code=e,this.usedTimes=0}};function n1(n){return n===Ni||n===Ka||n===Qa}function i1(n,e,t,i,r,a){let s=new Dr,o=new $d,l=new Set,c=[],d=new Map,u=i.logarithmicDepthBuffer,h={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function p(g){return l.add(g),g===0?"uv":`uv${g}`}function x(g,_,U,I,z,X){let F=I.fog,j=z.geometry,Y=g.isMeshStandardMaterial||g.isMeshLambertMaterial||g.isMeshPhongMaterial?I.environment:null,H=g.isMeshStandardMaterial||g.isMeshLambertMaterial&&!g.envMap||g.isMeshPhongMaterial&&!g.envMap,D=e.get(g.envMap||Y,H),Z=h[g.type],O=i.precision;g.precision!==null&&(O=i.getMaxPrecision(g.precision),O!==g.precision&&et("WebGLProgram.getParameters:",g.precision,"not supported, using",O,"instead."));let $=j.morphAttributes.position||j.morphAttributes.normal||j.morphAttributes.color,pe=$!==void 0?$.length:0,_e=0;j.morphAttributes.position!==void 0&&(_e=1),j.morphAttributes.normal!==void 0&&(_e=2),j.morphAttributes.color!==void 0&&(_e=3);let Ie,K,we,be;if(Z){let He=Kn[Z];Ie=He.vertexShader,K=He.fragmentShader}else{Ie=g.vertexShader,K=g.fragmentShader;let He=o.getVertexShaderStage(g),lt=o.getFragmentShaderStage(g);o.update(g,He,lt),we=He.id,be=lt.id}let Q=n.getRenderTarget(),ne=n.state.buffers.depth.getReversed(),Me=z.isInstancedMesh===!0,ee=z.isBatchedMesh===!0,ae=!!g.map,xe=!!g.matcap,ce=!!D,he=ce&&D.isPMREMTexture===!0,Le=!!g.aoMap,Ee=!!g.lightMap,Te=!!g.bumpMap&&g.wireframe===!1,ue=!!g.normalMap,V=!!g.displacementMap,fe=!!g.emissiveMap,W=!!g.metalnessMap,me=!!g.roughnessMap,ke=g.anisotropy>0,R=g.clearcoat>0,Ge=g.diffuseRoughness>0,Xe=g.dispersion>0,ze=g.retroreflectivity>0,ye=g.iridescence>0,tt=g.sheen>0,Pe=g.transmission>0,qe=ke&&!!g.anisotropyMap,E=R&&!!g.clearcoatMap,b=R&&!!g.clearcoatNormalMap,N=R&&!!g.clearcoatRoughnessMap,ie=Ge&&!!g.diffuseRoughnessMap,se=ye&&!!g.iridescenceMap,Se=ye&&!!g.iridescenceThicknessMap,Ae=tt&&!!g.sheenColorMap,w=tt&&!!g.sheenRoughnessMap,P=!!g.specularMap,J=!!g.specularColorMap,de=!!g.specularIntensityMap,C=Pe&&!!g.transmissionMap,te=Pe&&!!g.thicknessMap,ve=!!g.gradientMap,Re=!!g.alphaMap,Ue=g.alphaTest>0,Be=!!g.alphaHash,nt=!!g.extensions,Ce=jn;g.toneMapped&&(Q===null||Q.isXRRenderTarget===!0)&&(Ce=n.toneMapping);let ot=he?D.isCompressedCubeTexture?D.image[0].mipmaps:D.mipmaps:null,Ze={shaderID:Z,shaderType:g.type,shaderName:g.name,vertexShader:Ie,fragmentShader:K,defines:g.defines,customVertexShaderID:we,customFragmentShaderID:be,isRawShaderMaterial:g.isRawShaderMaterial===!0,glslVersion:g.glslVersion,precision:O,batching:ee,batchingColor:ee&&z._colorsTexture!==null,instancing:Me,instancingColor:Me&&z.instanceColor!==null,instancingMorph:Me&&z.morphTexture!==null,outputColorSpace:Q===null?n.outputColorSpace:Q.isXRRenderTarget===!0?Q.texture.colorSpace:mt.workingColorSpace,alphaToCoverage:!!g.alphaToCoverage,map:ae,matcap:xe,envMap:ce,envMapMode:ce&&D.mapping,envMapPMREM:he,envMapMaxLod:he?ot.length-1:null,envMapSize:he?ot[0].width:null,aoMap:Le,lightMap:Ee,bumpMap:Te,normalMap:ue,displacementMap:V,emissiveMap:fe,normalMapObjectSpace:ue&&g.normalMapType===nf,normalMapTangentSpace:ue&&g.normalMapType===El,packedNormalMap:ue&&g.normalMapType===El&&n1(g.normalMap.format),metalnessMap:W,roughnessMap:me,anisotropy:ke,anisotropyMap:qe,clearcoat:R,clearcoatMap:E,clearcoatNormalMap:b,clearcoatRoughnessMap:N,diffuseRoughness:Ge,diffuseRoughnessMap:ie,dispersion:Xe,retroreflection:ze,iridescence:ye,iridescenceMap:se,iridescenceThicknessMap:Se,sheen:tt,sheenColorMap:Ae,sheenRoughnessMap:w,specularMap:P,specularColorMap:J,specularIntensityMap:de,transmission:Pe,transmissionMap:C,thicknessMap:te,gradientMap:ve,opaque:g.transparent===!1&&g.blending===Vr&&g.alphaToCoverage===!1,alphaMap:Re,alphaTest:Ue,alphaHash:Be,combine:g.combine,mapUv:ae&&p(g.map.channel),aoMapUv:Le&&p(g.aoMap.channel),lightMapUv:Ee&&p(g.lightMap.channel),bumpMapUv:Te&&p(g.bumpMap.channel),normalMapUv:ue&&p(g.normalMap.channel),displacementMapUv:V&&p(g.displacementMap.channel),emissiveMapUv:fe&&p(g.emissiveMap.channel),metalnessMapUv:W&&p(g.metalnessMap.channel),roughnessMapUv:me&&p(g.roughnessMap.channel),anisotropyMapUv:qe&&p(g.anisotropyMap.channel),clearcoatMapUv:E&&p(g.clearcoatMap.channel),clearcoatNormalMapUv:b&&p(g.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:N&&p(g.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:ie&&p(g.diffuseRoughnessMap.channel),iridescenceMapUv:se&&p(g.iridescenceMap.channel),iridescenceThicknessMapUv:Se&&p(g.iridescenceThicknessMap.channel),sheenColorMapUv:Ae&&p(g.sheenColorMap.channel),sheenRoughnessMapUv:w&&p(g.sheenRoughnessMap.channel),specularMapUv:P&&p(g.specularMap.channel),specularColorMapUv:J&&p(g.specularColorMap.channel),specularIntensityMapUv:de&&p(g.specularIntensityMap.channel),transmissionMapUv:C&&p(g.transmissionMap.channel),thicknessMapUv:te&&p(g.thicknessMap.channel),alphaMapUv:Re&&p(g.alphaMap.channel),vertexTangents:!!j.attributes.tangent&&(ue||ke),vertexNormals:!!j.attributes.normal,vertexColors:g.vertexColors,vertexAlphas:g.vertexColors===!0&&!!j.attributes.color&&j.attributes.color.itemSize===4,pointsUvs:z.isPoints===!0&&!!j.attributes.uv&&(ae||Re),fog:!!F,useFog:g.fog===!0,fogExp2:!!F&&F.isFogExp2,flatShading:g.wireframe===!1&&(g.flatShading===!0||j.attributes.normal===void 0&&ue===!1&&(g.isMeshLambertMaterial||g.isMeshPhongMaterial||g.isMeshStandardMaterial||g.isMeshPhysicalMaterial)),sizeAttenuation:g.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:ne,skinning:z.isSkinnedMesh===!0,hasPositionAttribute:j.attributes.position!==void 0,morphTargets:j.morphAttributes.position!==void 0,morphNormals:j.morphAttributes.normal!==void 0,morphColors:j.morphAttributes.color!==void 0,morphTargetsCount:pe,morphTextureStride:_e,numSunLights:_.sun.length,numDirLights:_.directional.length,numPointLights:_.point.length,numSpotLights:_.spot.length,numSpotLightMaps:_.spotLightMap.length,numRectAreaLights:_.rectArea.length,numHemiLights:_.hemi.length,numSunLightShadows:_.sunShadowMap.length,numDirLightShadows:_.directionalShadowMap.length,numPointLightShadows:_.pointShadowMap.length,numSpotLightShadows:_.spotShadowMap.length,numSpotLightShadowsWithMaps:_.numSpotLightShadowsWithMaps,numLightProbeGrids:X.filter(He=>He.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:g.dithering,shadowMapEnabled:n.shadowMap.enabled&&U.length>0,shadowMapType:n.shadowMap.type,toneMapping:Ce,decodeVideoTexture:ae&&g.map.isVideoTexture===!0&&mt.getTransfer(g.map.colorSpace)===wt,decodeVideoTextureEmissive:fe&&g.emissiveMap.isVideoTexture===!0&&mt.getTransfer(g.emissiveMap.colorSpace)===wt,premultipliedAlpha:g.premultipliedAlpha,doubleSided:g.side===an,flipSided:g.side===tn,useDepthPacking:g.depthPacking>=0,depthPacking:g.depthPacking||0,index0AttributeName:g.index0AttributeName,extensionClipCullDistance:nt&&g.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(nt&&g.extensions.multiDraw===!0||ee)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:g.customProgramCacheKey()};return Ze.vertexUv1s=l.has(1),Ze.vertexUv2s=l.has(2),Ze.vertexUv3s=l.has(3),l.clear(),Ze}function y(g){let _=[];if(g.shaderID?_.push(g.shaderID):(_.push(g.customVertexShaderID),_.push(g.customFragmentShaderID)),g.defines!==void 0)for(let U in g.defines)_.push(U),_.push(g.defines[U]);return g.isRawShaderMaterial===!1&&(f(_,g),m(_,g)),_.push(g.customProgramCacheKey),_.join()}function f(g,_){g.push(_.precision),g.push(_.outputColorSpace),g.push(_.envMapMode),g.push(_.envMapPMREM),g.push(_.envMapMaxLod),g.push(_.envMapSize),g.push(_.mapUv),g.push(_.alphaMapUv),g.push(_.lightMapUv),g.push(_.aoMapUv),g.push(_.bumpMapUv),g.push(_.normalMapUv),g.push(_.displacementMapUv),g.push(_.emissiveMapUv),g.push(_.metalnessMapUv),g.push(_.roughnessMapUv),g.push(_.anisotropyMapUv),g.push(_.clearcoatMapUv),g.push(_.clearcoatNormalMapUv),g.push(_.clearcoatRoughnessMapUv),g.push(_.diffuseRoughnessMapUv),g.push(_.iridescenceMapUv),g.push(_.iridescenceThicknessMapUv),g.push(_.sheenColorMapUv),g.push(_.sheenRoughnessMapUv),g.push(_.specularMapUv),g.push(_.specularColorMapUv),g.push(_.specularIntensityMapUv),g.push(_.transmissionMapUv),g.push(_.thicknessMapUv),g.push(_.combine),g.push(_.fogExp2),g.push(_.sizeAttenuation),g.push(_.morphTargetsCount),g.push(_.numSunLights),g.push(_.numDirLights),g.push(_.numPointLights),g.push(_.numSpotLights),g.push(_.numSpotLightMaps),g.push(_.numHemiLights),g.push(_.numRectAreaLights),g.push(_.numSunLightShadows),g.push(_.numDirLightShadows),g.push(_.numPointLightShadows),g.push(_.numSpotLightShadows),g.push(_.numSpotLightShadowsWithMaps),g.push(_.numLightProbeGrids),g.push(_.shadowMapType),g.push(_.toneMapping),g.push(_.numClippingPlanes),g.push(_.numClipIntersection),g.push(_.depthPacking)}function m(g,_){s.disableAll(),_.instancing&&s.enable(0),_.instancingColor&&s.enable(1),_.instancingMorph&&s.enable(2),_.matcap&&s.enable(3),_.envMap&&s.enable(4),_.normalMapObjectSpace&&s.enable(5),_.normalMapTangentSpace&&s.enable(6),_.clearcoat&&s.enable(7),_.iridescence&&s.enable(8),_.alphaTest&&s.enable(9),_.vertexColors&&s.enable(10),_.vertexAlphas&&s.enable(11),_.vertexUv1s&&s.enable(12),_.vertexUv2s&&s.enable(13),_.vertexUv3s&&s.enable(14),_.vertexTangents&&s.enable(15),_.anisotropy&&s.enable(16),_.alphaHash&&s.enable(17),_.batching&&s.enable(18),_.dispersion&&s.enable(19),_.retroreflection&&s.enable(24),_.diffuseRoughness&&s.enable(25),_.batchingColor&&s.enable(20),_.gradientMap&&s.enable(21),_.packedNormalMap&&s.enable(22),_.vertexNormals&&s.enable(23),g.push(s.mask),s.disableAll(),_.fog&&s.enable(0),_.useFog&&s.enable(1),_.flatShading&&s.enable(2),_.logarithmicDepthBuffer&&s.enable(3),_.reversedDepthBuffer&&s.enable(4),_.skinning&&s.enable(5),_.morphTargets&&s.enable(6),_.morphNormals&&s.enable(7),_.morphColors&&s.enable(8),_.premultipliedAlpha&&s.enable(9),_.shadowMapEnabled&&s.enable(10),_.doubleSided&&s.enable(11),_.flipSided&&s.enable(12),_.useDepthPacking&&s.enable(13),_.dithering&&s.enable(14),_.transmission&&s.enable(15),_.sheen&&s.enable(16),_.opaque&&s.enable(17),_.pointsUvs&&s.enable(18),_.decodeVideoTexture&&s.enable(19),_.decodeVideoTextureEmissive&&s.enable(20),_.alphaToCoverage&&s.enable(21),_.numLightProbeGrids>0&&s.enable(22),_.hasPositionAttribute&&s.enable(23),g.push(s.mask)}function v(g){let _=h[g.type],U;if(_){let I=Kn[_];U=bf.clone(I.uniforms)}else U=g.uniforms;return U}function A(g,_){let U=d.get(_);return U!==void 0?++U.usedTimes:(U=new e1(n,_,g,r),c.push(U),d.set(_,U)),U}function T(g){if(--g.usedTimes===0){let _=c.indexOf(g);c[_]=c[c.length-1],c.pop(),d.delete(g.cacheKey),g.destroy()}}function S(g){o.remove(g)}function M(){o.dispose()}return{getParameters:x,getProgramCacheKey:y,getUniforms:v,acquireProgram:A,releaseProgram:T,releaseShaderCache:S,programs:c,dispose:M}}function r1(){let n=new WeakMap;function e(s){return n.has(s)}function t(s){let o=n.get(s);return o===void 0&&(o={},n.set(s,o)),o}function i(s){n.delete(s)}function r(s,o,l){n.get(s)[o]=l}function a(){n=new WeakMap}return{has:e,get:t,remove:i,update:r,dispose:a}}function a1(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.materialVariant!==e.materialVariant?n.materialVariant-e.materialVariant:n.z!==e.z?n.z-e.z:n.id-e.id}function Of(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function Bf(){let n=[],e=0,t=[],i=[],r=[];function a(){e=0,t.length=0,i.length=0,r.length=0}function s(h){let p=0;return h.isInstancedMesh&&(p+=2),h.isSkinnedMesh&&(p+=1),p}function o(h,p,x,y,f,m){let v=n[e];return v===void 0?(v={id:h.id,object:h,geometry:p,material:x,materialVariant:s(h),groupOrder:y,renderOrder:h.renderOrder,z:f,group:m},n[e]=v):(v.id=h.id,v.object=h,v.geometry=p,v.material=x,v.materialVariant=s(h),v.groupOrder=y,v.renderOrder=h.renderOrder,v.z=f,v.group=m),e++,v}function l(h,p,x,y,f,m,v){v.reversedDepth===!0&&(f=-f);let A=o(h,p,x,y,f,m);x.transmission>0?i.push(A):x.transparent===!0?r.push(A):t.push(A)}function c(h,p,x,y,f,m){let v=o(h,p,x,y,f,m);x.transmission>0?i.unshift(v):x.transparent===!0?r.unshift(v):t.unshift(v)}function d(h,p){t.length>1&&t.sort(h||a1),i.length>1&&i.sort(p||Of),r.length>1&&r.sort(p||Of)}function u(){for(let h=e,p=n.length;h<p;h++){let x=n[h];if(x.id===null)break;x.id=null,x.object=null,x.geometry=null,x.material=null,x.group=null}}return{opaque:t,transmissive:i,transparent:r,init:a,push:l,unshift:c,finish:u,sort:d}}function s1(){let n=new WeakMap;function e(i,r){let a=n.get(i),s;return a===void 0?(s=new Bf,n.set(i,[s])):r>=a.length?(s=new Bf,a.push(s)):s=a[r],s}function t(){n=new WeakMap}return{get:e,dispose:t}}function o1(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new re,color:new st};break;case"SpotLight":t={position:new re,direction:new re,color:new st,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new re,color:new st,distance:0,decay:0};break;case"HemisphereLight":t={direction:new re,skyColor:new st,groundColor:new st};break;case"RectAreaLight":t={color:new st,position:new re,halfWidth:new re,halfHeight:new re};break}return n[e.id]=t,t}}}function l1(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new rt};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new rt};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new rt,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[e.id]=t,t}}}var c1=0;function d1(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function h1(n){let e=new o1,t=l1(),i={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},r=new re,a=new vt,s=new vt;function o(c){let d=0,u=0,h=0,p=0,x=0,y=0,f=0,m=0,v=0,A=0,T=0,S=0,M=0,g=0,_=0,U=0;c.sort(d1);for(let z=0,X=c.length;z<X;z++){let F=c[z],j=F.color,Y=F.intensity,H=F.distance,D=null;if(F.shadow&&F.shadow.map&&(F.shadow.map.texture.format===Ni?D=F.shadow.map.texture:D=F.shadow.map.depthTexture||F.shadow.map.texture),F.isAmbientLight)d+=j.r*Y,u+=j.g*Y,h+=j.b*Y;else if(F.isSunLight){let Z=e.get(F);if(Z.color.copy(F.color).multiplyScalar(F.intensity),F.castShadow){let O=F.shadow,$=t.get(F);$.shadowIntensity=O.intensity,$.shadowBias=O.bias,$.shadowNormalBias=O.normalBias,$.shadowRadius=O.radius,$.shadowMapSize.copy(O.mapSize).multiply(O.getFrameExtents()),i.sunShadow[x]=$,i.sunShadowMap[x]=D;let pe=O.getViewportCount();for(let _e=0;_e<pe;_e++)i.sunShadowMatrix[y+_e]=O.getMatrix(_e),i.sunShadowCascade[y+_e]=O._cascadeData[_e];y+=pe,x++}i.sun[p]=Z,p++}else if(F.isDirectionalLight){let Z=e.get(F);if(Z.color.copy(F.color).multiplyScalar(F.intensity),F.castShadow){let O=F.shadow,$=t.get(F);$.shadowIntensity=O.intensity,$.shadowBias=O.bias,$.shadowNormalBias=O.normalBias,$.shadowRadius=O.radius,$.shadowMapSize=O.mapSize,i.directionalShadow[f]=$,i.directionalShadowMap[f]=D,i.directionalShadowMatrix[f]=F.shadow.matrix,S++}i.directional[f]=Z,f++}else if(F.isSpotLight){let Z=e.get(F);Z.position.setFromMatrixPosition(F.matrixWorld),Z.color.copy(j).multiplyScalar(Y),Z.distance=H,Z.coneCos=Math.cos(F.angle),Z.penumbraCos=Math.cos(F.angle*(1-F.penumbra)),Z.decay=F.decay,i.spot[v]=Z;let O=F.shadow;if(F.map&&(i.spotLightMap[_]=F.map,_++,O.updateMatrices(F),F.castShadow&&U++),i.spotLightMatrix[v]=O.matrix,F.castShadow){let $=t.get(F);$.shadowIntensity=O.intensity,$.shadowBias=O.bias,$.shadowNormalBias=O.normalBias,$.shadowRadius=O.radius,$.shadowMapSize=O.mapSize,i.spotShadow[v]=$,i.spotShadowMap[v]=D,g++}v++}else if(F.isRectAreaLight){let Z=e.get(F);Z.color.copy(j).multiplyScalar(Y),Z.halfWidth.set(F.width*.5,0,0),Z.halfHeight.set(0,F.height*.5,0),i.rectArea[A]=Z,A++}else if(F.isPointLight){let Z=e.get(F);if(Z.color.copy(F.color).multiplyScalar(F.intensity),Z.distance=F.distance,Z.decay=F.decay,F.castShadow){let O=F.shadow,$=t.get(F);$.shadowIntensity=O.intensity,$.shadowBias=O.bias,$.shadowNormalBias=O.normalBias,$.shadowRadius=O.radius,$.shadowMapSize=O.mapSize,$.shadowCameraNear=O.camera.near,$.shadowCameraFar=O.camera.far,i.pointShadow[m]=$,i.pointShadowMap[m]=D,i.pointShadowMatrix[m]=F.shadow.matrix,M++}i.point[m]=Z,m++}else if(F.isHemisphereLight){let Z=e.get(F);Z.skyColor.copy(F.color).multiplyScalar(Y),Z.groundColor.copy(F.groundColor).multiplyScalar(Y),i.hemi[T]=Z,T++}}A>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=Ve.LTC_FLOAT_1,i.rectAreaLTC2=Ve.LTC_FLOAT_2):(i.rectAreaLTC1=Ve.LTC_HALF_1,i.rectAreaLTC2=Ve.LTC_HALF_2)),i.ambient[0]=d,i.ambient[1]=u,i.ambient[2]=h;let I=i.hash;(I.sunLength!==p||I.directionalLength!==f||I.pointLength!==m||I.spotLength!==v||I.rectAreaLength!==A||I.hemiLength!==T||I.numSunShadows!==x||I.numDirectionalShadows!==S||I.numPointShadows!==M||I.numSpotShadows!==g||I.numSpotMaps!==_)&&(i.sun.length=p,i.directional.length=f,i.spot.length=v,i.rectArea.length=A,i.point.length=m,i.hemi.length=T,i.sunShadow.length=x,i.sunShadowMap.length=x,i.sunShadowMatrix.length=y,i.sunShadowCascade.length=y,i.directionalShadow.length=S,i.directionalShadowMap.length=S,i.directionalShadowMatrix.length=S,i.pointShadow.length=M,i.pointShadowMap.length=M,i.pointShadowMatrix.length=M,i.spotShadow.length=g,i.spotShadowMap.length=g,i.spotLightMatrix.length=g+_-U,i.spotLightMap.length=_,i.numSpotLightShadowsWithMaps=U,I.sunLength=p,I.directionalLength=f,I.pointLength=m,I.spotLength=v,I.rectAreaLength=A,I.hemiLength=T,I.numSunShadows=x,I.numDirectionalShadows=S,I.numPointShadows=M,I.numSpotShadows=g,I.numSpotMaps=_,i.version=c1++)}function l(c,d){let u=0,h=0,p=0,x=0,y=0,f=0,m=d.matrixWorldInverse;for(let v=0,A=c.length;v<A;v++){let T=c[v];if(T.isSunLight){let S=i.sun[u];S.direction.setFromMatrixPosition(T.matrixWorld),S.direction.transformDirection(m),u++}else if(T.isDirectionalLight){let S=i.directional[h];S.direction.setFromMatrixPosition(T.matrixWorld),r.setFromMatrixPosition(T.target.matrixWorld),S.direction.sub(r),S.direction.transformDirection(m),h++}else if(T.isSpotLight){let S=i.spot[x];S.position.setFromMatrixPosition(T.matrixWorld),S.position.applyMatrix4(m),S.direction.setFromMatrixPosition(T.matrixWorld),r.setFromMatrixPosition(T.target.matrixWorld),S.direction.sub(r),S.direction.transformDirection(m),x++}else if(T.isRectAreaLight){let S=i.rectArea[y];S.position.setFromMatrixPosition(T.matrixWorld),S.position.applyMatrix4(m),s.identity(),a.copy(T.matrixWorld),a.premultiply(m),s.extractRotation(a),S.halfWidth.set(T.width*.5,0,0),S.halfHeight.set(0,T.height*.5,0),S.halfWidth.applyMatrix4(s),S.halfHeight.applyMatrix4(s),y++}else if(T.isPointLight){let S=i.point[p];S.position.setFromMatrixPosition(T.matrixWorld),S.position.applyMatrix4(m),p++}else if(T.isHemisphereLight){let S=i.hemi[f];S.direction.setFromMatrixPosition(T.matrixWorld),S.direction.transformDirection(m),f++}}}return{setup:o,setupView:l,state:i}}function zf(n){let e=new h1(n),t=[],i=[],r=[];function a(u){d.camera=u,t.length=0,i.length=0,r.length=0}function s(u){u.isLightProbeGrid?r.push(u):t.push(u)}function o(u){i.push(u)}function l(){e.setup(t),r.sort((u,h)=>u.priority-h.priority||u.id-h.id)}function c(u){e.setupView(t,u)}let d={lightsArray:t,shadowsArray:i,lightProbeGridArray:r,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:a,state:d,setupLights:l,setupLightsView:c,pushLight:s,pushShadow:o}}function u1(n){let e=new WeakMap;function t(r,a=0){let s=e.get(r),o;return s===void 0?(o=new zf(n),e.set(r,[o])):a>=s.length?(o=new zf(n),s.push(o)):o=s[a],o}function i(){e=new WeakMap}return{get:t,dispose:i}}var p1=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,f1=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,m1=[new re(1,0,0),new re(-1,0,0),new re(0,1,0),new re(0,-1,0),new re(0,0,1),new re(0,0,-1)],g1=[new re(0,-1,0),new re(0,-1,0),new re(0,0,1),new re(0,0,-1),new re(0,-1,0),new re(0,-1,0)],Hf=new vt,ts=new re,Hd=new re;function x1(n,e,t){let i=new Ei,r=new rt,a=new rt,s=new Et,o=new Ro,l=new Io,c={},d=t.maxTextureSize,u={[Pi]:tn,[tn]:Pi,[an]:an},h=new un({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new rt},radius:{value:4}},vertexShader:p1,fragmentShader:f1}),p=h.clone();p.defines.HORIZONTAL_PASS=1;let x=new Gt;x.setAttribute("position",new rn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let y=new Dt(x,h),f=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Wa;let m=this.type;this.render=function(M,g,_){if(f.enabled===!1||f.autoUpdate===!1&&f.needsUpdate===!1||M.length===0)return;this.type===Lp&&(et("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Wa);let U=n.getRenderTarget(),I=n.getActiveCubeFace(),z=n.getActiveMipmapLevel(),X=n.state;X.setBlending(Ki),X.buffers.depth.getReversed()===!0?X.buffers.color.setClear(0,0,0,0):X.buffers.color.setClear(1,1,1,1),X.buffers.depth.setTest(!0),X.setScissorTest(!1);let F=m!==this.type;F&&g.traverse(function(j){j.material&&(Array.isArray(j.material)?j.material.forEach(Y=>Y.needsUpdate=!0):j.material.needsUpdate=!0)});for(let j=0,Y=M.length;j<Y;j++){let H=M[j],D=H.shadow;if(D===void 0){et("WebGLShadowMap:",H,"has no shadow.");continue}if(D.autoUpdate===!1&&D.needsUpdate===!1)continue;r.copy(D.mapSize);let Z=D.getFrameExtents();r.multiply(Z),a.copy(D.mapSize),(r.x>d||r.y>d)&&(r.x>d&&(a.x=Math.floor(d/Z.x),r.x=a.x*Z.x,D.mapSize.x=a.x),r.y>d&&(a.y=Math.floor(d/Z.y),r.y=a.y*Z.y,D.mapSize.y=a.y));let O=n.state.buffers.depth.getReversed();if(D.camera._reversedDepth=O,D.map===null||F===!0){if(D.map!==null&&(D.map.depthTexture!==null&&(D.map.depthTexture.dispose(),D.map.depthTexture=null),D.map.dispose()),this.type===Hr){if(H.isPointLight){et("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}D.map=new hn(r.x,r.y,{format:Ni,type:Ln,minFilter:Kt,magFilter:Kt,generateMipmaps:!1}),D.map.texture.name=H.name+".shadowMap",D.map.depthTexture=new di(r.x,r.y,fn),D.map.depthTexture.name=H.name+".shadowMapDepth",D.map.depthTexture.format=Xn,D.map.depthTexture.compareFunction=null,D.map.depthTexture.minFilter=Pt,D.map.depthTexture.magFilter=Pt}else H.isPointLight?(D.map=new is(r.x),D.map.depthTexture=new La(r.x,Pn)):(D.map=new hn(r.x,r.y),D.map.depthTexture=new di(r.x,r.y,Pn)),D.map.depthTexture.name=H.name+".shadowMap",D.map.depthTexture.format=Xn,this.type===Wa?(D.map.depthTexture.compareFunction=O?Cd:Ed,D.map.depthTexture.minFilter=Kt,D.map.depthTexture.magFilter=Kt):(D.map.depthTexture.compareFunction=null,D.map.depthTexture.minFilter=Pt,D.map.depthTexture.magFilter=Pt);D.camera.updateProjectionMatrix()}D.map.isWebGLCubeRenderTarget!==!0&&(D.map.width!==r.x||D.map.height!==r.y)&&D.map.setSize(r.x,r.y);let $=D.map.isWebGLCubeRenderTarget?6:D.getViewportCount();H.isPointLight!==!0&&D.updateMatrices(H,_);let pe=(D.camera.layers.mask&4294967294)!==0?D.camera.layers:_.layers;for(let _e=0;_e<$;_e++){let Ie=D.getCamera(_e);if(H.isPointLight){let K=D.camera,we=D.matrix,be=H.distance||K.far;be!==K.far&&(K.far=be,K.updateProjectionMatrix()),ts.setFromMatrixPosition(H.matrixWorld),K.position.copy(ts),Hd.copy(K.position),Hd.add(m1[_e]),K.up.copy(g1[_e]),K.lookAt(Hd),K.updateMatrixWorld(),we.makeTranslation(-ts.x,-ts.y,-ts.z),Hf.multiplyMatrices(K.projectionMatrix,K.matrixWorldInverse),D._frustum.setFromProjectionMatrix(Hf,K.coordinateSystem,K.reversedDepth)}if(D.map.isWebGLCubeRenderTarget)n.setRenderTarget(D.map,_e),n.clear();else{_e===0&&(n.setRenderTarget(D.map),n.clear());let K=D.getViewport(_e);s.set(a.x*K.x,a.y*K.y,a.x*K.z,a.y*K.w),X.viewport(s)}i=D.getFrustum(_e),T(g,_,Ie,H,pe,this.type)}D.isPointLightShadow!==!0&&this.type===Hr&&v(D,_),D.needsUpdate=!1}m=this.type,f.needsUpdate=!1,n.setRenderTarget(U,I,z)};function v(M,g){let _=e.update(y);h.defines.VSM_SAMPLES!==M.blurSamples&&(h.defines.VSM_SAMPLES=M.blurSamples,p.defines.VSM_SAMPLES=M.blurSamples,h.needsUpdate=!0,p.needsUpdate=!0),M.mapPass===null?M.mapPass=new hn(r.x,r.y,{format:Ni,type:Ln}):(M.mapPass.width!==M.map.width||M.mapPass.height!==M.map.height)&&M.mapPass.setSize(M.map.width,M.map.height),h.uniforms.shadow_pass.value=M.map.depthTexture,h.uniforms.resolution.value.set(M.map.width,M.map.height),h.uniforms.radius.value=M.radius,n.setRenderTarget(M.mapPass),n.clear(),n.renderBufferDirect(g,null,_,h,y,null),p.uniforms.shadow_pass.value=M.mapPass.texture,p.uniforms.resolution.value.set(M.map.width,M.map.height),p.uniforms.radius.value=M.radius,n.setRenderTarget(M.map),n.clear(),n.renderBufferDirect(g,null,_,p,y,null)}function A(M,g,_,U){let I=null,z=_.isPointLight===!0?M.customDistanceMaterial:M.customDepthMaterial;if(z!==void 0)I=z;else if(I=_.isPointLight===!0?l:o,n.localClippingEnabled&&g.clipShadows===!0&&Array.isArray(g.clippingPlanes)&&g.clippingPlanes.length!==0||g.displacementMap&&g.displacementScale!==0||g.alphaMap&&g.alphaTest>0||g.map&&g.alphaTest>0||g.alphaToCoverage===!0){let X=I.uuid,F=g.uuid,j=c[X];j===void 0&&(j={},c[X]=j);let Y=j[F];Y===void 0&&(Y=I.clone(),j[F]=Y,g.addEventListener("dispose",S)),I=Y}if(I.visible=g.visible,I.wireframe=g.wireframe,U===Hr?I.side=g.shadowSide!==null?g.shadowSide:g.side:I.side=g.shadowSide!==null?g.shadowSide:u[g.side],I.alphaMap=g.alphaMap,I.alphaTest=g.alphaToCoverage===!0?.5:g.alphaTest,I.map=g.map,I.clipShadows=g.clipShadows,I.clippingPlanes=g.clippingPlanes,I.clipIntersection=g.clipIntersection,I.displacementMap=g.displacementMap,I.displacementScale=g.displacementScale,I.displacementBias=g.displacementBias,I.wireframeLinewidth=g.wireframeLinewidth,I.linewidth=g.linewidth,_.isPointLight===!0&&I.isMeshDistanceMaterial===!0){let X=n.properties.get(I);X.light=_}return I}function T(M,g,_,U,I,z){if(M.visible===!1)return;if(M.layers.test(I)&&(M.isMesh||M.isLine||M.isPoints)&&(M.castShadow||M.receiveShadow&&z===Hr)&&(!M.frustumCulled||M.intersectsFrustum(i))){M.modelViewMatrix.multiplyMatrices(_.matrixWorldInverse,M.matrixWorld);let j=e.update(M),Y=M.material;if(Array.isArray(Y)){let H=j.groups;for(let D=0,Z=H.length;D<Z;D++){let O=H[D],$=Y[O.materialIndex];if($&&$.visible){let pe=A(M,$,U,z);M.onBeforeShadow(n,M,g,_,j,pe,O),n.renderBufferDirect(_,null,j,pe,M,O),M.onAfterShadow(n,M,g,_,j,pe,O)}}}else if(Y.visible){let H=A(M,Y,U,z);M.onBeforeShadow(n,M,g,_,j,H,null),n.renderBufferDirect(_,null,j,H,M,null),M.onAfterShadow(n,M,g,_,j,H,null)}}let F=M.children;for(let j=0,Y=F.length;j<Y;j++)T(F[j],g,_,U,I,z)}function S(M){M.target.removeEventListener("dispose",S);for(let _ in c){let U=c[_],I=M.target.uuid;I in U&&(U[I].dispose(),delete U[I])}}}function b1(n,e){function t(){let C=!1,te=new Et,ve=null,Re=new Et(0,0,0,0);return{setMask:function(Ue){ve!==Ue&&!C&&(n.colorMask(Ue,Ue,Ue,Ue),ve=Ue)},setLocked:function(Ue){C=Ue},setClear:function(Ue,Be,nt,Ce,ot){ot===!0&&(Ue*=Ce,Be*=Ce,nt*=Ce),te.set(Ue,Be,nt,Ce),Re.equals(te)===!1&&(n.clearColor(Ue,Be,nt,Ce),Re.copy(te))},reset:function(){C=!1,ve=null,Re.set(-1,0,0,0)}}}function i(){let C=!1,te=!1,ve=null,Re=null,Ue=null;return{setReversed:function(Be){if(te!==Be){let nt=e.get("EXT_clip_control");Be?nt.clipControlEXT(nt.LOWER_LEFT_EXT,nt.ZERO_TO_ONE_EXT):nt.clipControlEXT(nt.LOWER_LEFT_EXT,nt.NEGATIVE_ONE_TO_ONE_EXT),te=Be;let Ce=Ue;Ue=null,this.setClear(Ce)}},getReversed:function(){return te},setTest:function(Be){Be?ne(n.DEPTH_TEST):Me(n.DEPTH_TEST)},setMask:function(Be){ve!==Be&&!C&&(n.depthMask(Be),ve=Be)},setFunc:function(Be){if(te&&(Be=ff[Be]),Re!==Be){switch(Be){case uo:n.depthFunc(n.NEVER);break;case po:n.depthFunc(n.ALWAYS);break;case fo:n.depthFunc(n.LESS);break;case Rr:n.depthFunc(n.LEQUAL);break;case mo:n.depthFunc(n.EQUAL);break;case go:n.depthFunc(n.GEQUAL);break;case xo:n.depthFunc(n.GREATER);break;case bo:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}Re=Be}},setLocked:function(Be){C=Be},setClear:function(Be){Ue!==Be&&(Ue=Be,te&&(Be=1-Be),n.clearDepth(Be))},reset:function(){C=!1,ve=null,Re=null,Ue=null,te=!1}}}function r(){let C=!1,te=null,ve=null,Re=null,Ue=null,Be=null,nt=null,Ce=null,ot=null;return{setTest:function(Ze){C||(Ze?ne(n.STENCIL_TEST):Me(n.STENCIL_TEST))},setMask:function(Ze){te!==Ze&&!C&&(n.stencilMask(Ze),te=Ze)},setFunc:function(Ze,He,lt){(ve!==Ze||Re!==He||Ue!==lt)&&(n.stencilFunc(Ze,He,lt),ve=Ze,Re=He,Ue=lt)},setOp:function(Ze,He,lt){(Be!==Ze||nt!==He||Ce!==lt)&&(n.stencilOp(Ze,He,lt),Be=Ze,nt=He,Ce=lt)},setLocked:function(Ze){C=Ze},setClear:function(Ze){ot!==Ze&&(n.clearStencil(Ze),ot=Ze)},reset:function(){C=!1,te=null,ve=null,Re=null,Ue=null,Be=null,nt=null,Ce=null,ot=null}}}let a=new t,s=new i,o=new r,l={},c=new WeakMap,d={},u={},h={},p=new WeakMap,x=[],y=null,f=!1,m=null,v=null,A=null,T=null,S=null,M=null,g=null,_=new st(0,0,0),U=0,I=!1,z=null,X=null,F=null,j=null,Y=null,H=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),D=!1,Z=0,O=n.getParameter(n.VERSION);O.indexOf("WebGL")!==-1?(Z=parseFloat(/^WebGL (\d)/.exec(O)[1]),D=Z>=1):O.indexOf("OpenGL ES")!==-1&&(Z=parseFloat(/^OpenGL ES (\d)/.exec(O)[1]),D=Z>=2);let $=null,pe={},_e=n.getParameter(n.SCISSOR_BOX),Ie=n.getParameter(n.VIEWPORT),K=new Et().fromArray(_e),we=new Et().fromArray(Ie);function be(C,te,ve,Re){let Ue=new Uint8Array(4),Be=n.createTexture();n.bindTexture(C,Be),n.texParameteri(C,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(C,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let nt=0;nt<ve;nt++)C===n.TEXTURE_3D||C===n.TEXTURE_2D_ARRAY?n.texImage3D(te,0,n.RGBA,1,1,Re,0,n.RGBA,n.UNSIGNED_BYTE,Ue):n.texImage2D(te+nt,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,Ue);return Be}let Q={};Q[n.TEXTURE_2D]=be(n.TEXTURE_2D,n.TEXTURE_2D,1),Q[n.TEXTURE_CUBE_MAP]=be(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),Q[n.TEXTURE_2D_ARRAY]=be(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),Q[n.TEXTURE_3D]=be(n.TEXTURE_3D,n.TEXTURE_3D,1,1),a.setClear(0,0,0,1),s.setClear(1),o.setClear(0),ne(n.DEPTH_TEST),s.setFunc(Rr),ue(!1),V(od),ne(n.CULL_FACE),Ee(Ki);function ne(C){d[C]!==!0&&(n.enable(C),d[C]=!0)}function Me(C){d[C]!==!1&&(n.disable(C),d[C]=!1)}function ee(C,te){return C===n.FRAMEBUFFER?h[n.DRAW_FRAMEBUFFER]===te&&h[n.READ_FRAMEBUFFER]===te?!1:(n.bindFramebuffer(n.FRAMEBUFFER,te),h[n.DRAW_FRAMEBUFFER]=te,h[n.READ_FRAMEBUFFER]=te,!0):h[C]===te?!1:(n.bindFramebuffer(C,te),h[C]=te,!0)}function ae(C){return C===n.FRAMEBUFFER&&(C=n.DRAW_FRAMEBUFFER),h[C]||null}function xe(C,te){let ve=x,Re=!1;if(C){ve=p.get(te),ve===void 0&&(ve=[],p.set(te,ve));let Ue=C.textures;if(ve.length!==Ue.length||ve[0]!==n.COLOR_ATTACHMENT0){for(let Be=0,nt=Ue.length;Be<nt;Be++)ve[Be]=n.COLOR_ATTACHMENT0+Be;ve.length=Ue.length,Re=!0}}else ve[0]!==n.BACK&&(ve[0]=n.BACK,Re=!0);Re&&n.drawBuffers(ve)}function ce(C){return y!==C?(n.useProgram(C),y=C,!0):!1}let he={[Qi]:n.FUNC_ADD,[Dp]:n.FUNC_SUBTRACT,[Up]:n.FUNC_REVERSE_SUBTRACT};he[Fp]=n.MIN,he[Op]=n.MAX;let Le={[Bp]:n.ZERO,[zp]:n.ONE,[Hp]:n.SRC_COLOR,[dd]:n.SRC_ALPHA,[$p]:n.SRC_ALPHA_SATURATE,[Xp]:n.DST_COLOR,[Gp]:n.DST_ALPHA,[Vp]:n.ONE_MINUS_SRC_COLOR,[hd]:n.ONE_MINUS_SRC_ALPHA,[qp]:n.ONE_MINUS_DST_COLOR,[Wp]:n.ONE_MINUS_DST_ALPHA,[Yp]:n.CONSTANT_COLOR,[jp]:n.ONE_MINUS_CONSTANT_COLOR,[Zp]:n.CONSTANT_ALPHA,[Jp]:n.ONE_MINUS_CONSTANT_ALPHA};function Ee(C,te,ve,Re,Ue,Be,nt,Ce,ot,Ze){if(C===Ki){f===!0&&(Me(n.BLEND),f=!1);return}if(f===!1&&(ne(n.BLEND),f=!0),C!==Np){if(C!==m||Ze!==I){if((v!==Qi||S!==Qi)&&(n.blendEquation(n.FUNC_ADD),v=Qi,S=Qi),Ze)switch(C){case Vr:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Xa:n.blendFunc(n.ONE,n.ONE);break;case ld:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case cd:n.blendFuncSeparate(n.DST_COLOR,n.ONE_MINUS_SRC_ALPHA,n.ZERO,n.ONE);break;default:Qe("WebGLState: Invalid blending: ",C);break}else switch(C){case Vr:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Xa:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ONE,n.ONE);break;case ld:Qe("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case cd:Qe("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Qe("WebGLState: Invalid blending: ",C);break}A=null,T=null,M=null,g=null,_.set(0,0,0),U=0,m=C,I=Ze}return}Ue=Ue||te,Be=Be||ve,nt=nt||Re,(te!==v||Ue!==S)&&(n.blendEquationSeparate(he[te],he[Ue]),v=te,S=Ue),(ve!==A||Re!==T||Be!==M||nt!==g)&&(n.blendFuncSeparate(Le[ve],Le[Re],Le[Be],Le[nt]),A=ve,T=Re,M=Be,g=nt),(Ce.equals(_)===!1||ot!==U)&&(n.blendColor(Ce.r,Ce.g,Ce.b,ot),_.copy(Ce),U=ot),m=C,I=!1}function Te(C,te){C.side===an?Me(n.CULL_FACE):ne(n.CULL_FACE);let ve=C.side===tn;te&&(ve=!ve),ue(ve),C.blending===Vr&&C.transparent===!1?Ee(Ki):Ee(C.blending,C.blendEquation,C.blendSrc,C.blendDst,C.blendEquationAlpha,C.blendSrcAlpha,C.blendDstAlpha,C.blendColor,C.blendAlpha,C.premultipliedAlpha),s.setFunc(C.depthFunc),s.setTest(C.depthTest),s.setMask(C.depthWrite),a.setMask(C.colorWrite);let Re=C.stencilWrite;o.setTest(Re),Re&&(o.setMask(C.stencilWriteMask),o.setFunc(C.stencilFunc,C.stencilRef,C.stencilFuncMask),o.setOp(C.stencilFail,C.stencilZFail,C.stencilZPass)),W(C.polygonOffset,C.polygonOffsetFactor,C.polygonOffsetUnits),C.alphaToCoverage===!0?ne(n.SAMPLE_ALPHA_TO_COVERAGE):Me(n.SAMPLE_ALPHA_TO_COVERAGE)}function ue(C){z!==C&&(C?n.frontFace(n.CW):n.frontFace(n.CCW),z=C)}function V(C){C!==Ip?(ne(n.CULL_FACE),C!==X&&(C===od?n.cullFace(n.BACK):C===Pp?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):Me(n.CULL_FACE),X=C}function fe(C){C!==F&&(D&&n.lineWidth(C),F=C)}function W(C,te,ve){C?(ne(n.POLYGON_OFFSET_FILL),(j!==te||Y!==ve)&&(j=te,Y=ve,s.getReversed()&&(te=-te,ve=-ve),n.polygonOffset(te,ve))):Me(n.POLYGON_OFFSET_FILL)}function me(C){C?ne(n.SCISSOR_TEST):Me(n.SCISSOR_TEST)}function ke(C){C===void 0&&(C=n.TEXTURE0+H-1),$!==C&&(n.activeTexture(C),$=C)}function R(C,te,ve){ve===void 0&&($===null?ve=n.TEXTURE0+H-1:ve=$);let Re=pe[ve];Re===void 0&&(Re={type:void 0,texture:void 0},pe[ve]=Re),(Re.type!==C||Re.texture!==te)&&($!==ve&&(n.activeTexture(ve),$=ve),n.bindTexture(C,te||Q[C]),Re.type=C,Re.texture=te)}function Ge(){let C=pe[$];C!==void 0&&C.type!==void 0&&(n.bindTexture(C.type,null),C.type=void 0,C.texture=void 0)}function Xe(){try{n.compressedTexImage2D(...arguments)}catch(C){Qe("WebGLState:",C)}}function ze(){try{n.compressedTexImage3D(...arguments)}catch(C){Qe("WebGLState:",C)}}function ye(){try{n.texSubImage2D(...arguments)}catch(C){Qe("WebGLState:",C)}}function tt(){try{n.texSubImage3D(...arguments)}catch(C){Qe("WebGLState:",C)}}function Pe(){try{n.compressedTexSubImage2D(...arguments)}catch(C){Qe("WebGLState:",C)}}function qe(){try{n.compressedTexSubImage3D(...arguments)}catch(C){Qe("WebGLState:",C)}}function E(){try{n.texStorage2D(...arguments)}catch(C){Qe("WebGLState:",C)}}function b(){try{n.texStorage3D(...arguments)}catch(C){Qe("WebGLState:",C)}}function N(){try{n.texImage2D(...arguments)}catch(C){Qe("WebGLState:",C)}}function ie(){try{n.texImage3D(...arguments)}catch(C){Qe("WebGLState:",C)}}function se(C){return u[C]!==void 0?u[C]:n.getParameter(C)}function Se(C,te){u[C]!==te&&(n.pixelStorei(C,te),u[C]=te)}function Ae(C){K.equals(C)===!1&&(n.scissor(C.x,C.y,C.z,C.w),K.copy(C))}function w(C){we.equals(C)===!1&&(n.viewport(C.x,C.y,C.z,C.w),we.copy(C))}function P(C,te){let ve=c.get(te);ve===void 0&&(ve=new WeakMap,c.set(te,ve));let Re=ve.get(C);Re===void 0&&(Re=n.getUniformBlockIndex(te,C.name),n.uniformBlockBinding(te,Re,Re),ve.set(C,Re))}function J(C,te,ve){let Ue=c.get(te).get(C);l[Ue]!==ve&&(n.bindBufferBase(n.UNIFORM_BUFFER,Ue,ve),l[Ue]=ve)}function de(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),s.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),n.pixelStorei(n.PACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,n.BROWSER_DEFAULT_WEBGL),n.pixelStorei(n.PACK_ROW_LENGTH,0),n.pixelStorei(n.PACK_SKIP_PIXELS,0),n.pixelStorei(n.PACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_ROW_LENGTH,0),n.pixelStorei(n.UNPACK_IMAGE_HEIGHT,0),n.pixelStorei(n.UNPACK_SKIP_PIXELS,0),n.pixelStorei(n.UNPACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_SKIP_IMAGES,0),d={},u={},$=null,pe={},h={},l={},p=new WeakMap,x=[],y=null,f=!1,m=null,v=null,A=null,T=null,S=null,M=null,g=null,_=new st(0,0,0),U=0,I=!1,z=null,X=null,F=null,j=null,Y=null,K.set(0,0,n.canvas.width,n.canvas.height),we.set(0,0,n.canvas.width,n.canvas.height),a.reset(),s.reset(),o.reset()}return{buffers:{color:a,depth:s,stencil:o},enable:ne,disable:Me,bindFramebuffer:ee,getBoundFramebuffer:ae,drawBuffers:xe,useProgram:ce,setBlending:Ee,setMaterial:Te,setFlipSided:ue,setCullFace:V,setLineWidth:fe,setPolygonOffset:W,setScissorTest:me,activeTexture:ke,bindTexture:R,unbindTexture:Ge,compressedTexImage2D:Xe,compressedTexImage3D:ze,texImage2D:N,texImage3D:ie,pixelStorei:Se,getParameter:se,updateUBOMapping:P,uniformBlockBinding:J,texStorage2D:E,texStorage3D:b,texSubImage2D:ye,texSubImage3D:tt,compressedTexSubImage2D:Pe,compressedTexSubImage3D:qe,scissor:Ae,viewport:w,reset:de}}function y1(n,e,t,i,r,a,s){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new rt,d=new WeakMap,u=new Set,h,p=new WeakMap,x=new Set,y=new FinalizationRegistry(E=>x.delete(E)),f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(E,b){return f?new OffscreenCanvas(E,b):_a("canvas")}function v(E,b,N){let ie=1,se=qe(E);if((se.width>N||se.height>N)&&(ie=N/Math.max(se.width,se.height)),ie<1)if(typeof HTMLImageElement<"u"&&E instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&E instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&E instanceof ImageBitmap||typeof VideoFrame<"u"&&E instanceof VideoFrame){let Se=Math.floor(ie*se.width),Ae=Math.floor(ie*se.height);h===void 0&&(h=m(Se,Ae));let w=b?m(Se,Ae):h;return w.width=Se,w.height=Ae,w.getContext("2d").drawImage(E,0,0,Se,Ae),et("WebGLRenderer: Texture has been resized from ("+se.width+"x"+se.height+") to ("+Se+"x"+Ae+")."),w}else return"data"in E&&et("WebGLRenderer: Image in DataTexture is too big ("+se.width+"x"+se.height+")."),E;return E}function A(E){return E.type===fn&&(e.has("OES_texture_float_linear")===!1||e.has("EXT_color_buffer_float")===!1)?!1:E.generateMipmaps}function T(E){n.generateMipmap(E)}function S(E){return E.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:E.isWebGL3DRenderTarget?n.TEXTURE_3D:E.isWebGLArrayRenderTarget||E.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function M(E,b,N,ie,se,Se=!1){if(E!==null){if(n[E]!==void 0)return n[E];et("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+E+"'")}let Ae;ie&&(Ae=e.get("EXT_texture_norm16"),Ae||et("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let w=b;if(b===n.RED&&(N===n.FLOAT&&(w=n.R32F),N===n.HALF_FLOAT&&(w=n.R16F),N===n.UNSIGNED_BYTE&&(w=n.R8),N===n.UNSIGNED_SHORT&&Ae&&(w=Ae.R16_EXT),N===n.SHORT&&Ae&&(w=Ae.R16_SNORM_EXT)),b===n.RED_INTEGER&&(N===n.UNSIGNED_BYTE&&(w=n.R8UI),N===n.UNSIGNED_SHORT&&(w=n.R16UI),N===n.UNSIGNED_INT&&(w=n.R32UI),N===n.BYTE&&(w=n.R8I),N===n.SHORT&&(w=n.R16I),N===n.INT&&(w=n.R32I)),b===n.RG&&(N===n.FLOAT&&(w=n.RG32F),N===n.HALF_FLOAT&&(w=n.RG16F),N===n.UNSIGNED_BYTE&&(w=n.RG8),N===n.UNSIGNED_SHORT&&Ae&&(w=Ae.RG16_EXT),N===n.SHORT&&Ae&&(w=Ae.RG16_SNORM_EXT)),b===n.RG_INTEGER&&(N===n.UNSIGNED_BYTE&&(w=n.RG8UI),N===n.UNSIGNED_SHORT&&(w=n.RG16UI),N===n.UNSIGNED_INT&&(w=n.RG32UI),N===n.BYTE&&(w=n.RG8I),N===n.SHORT&&(w=n.RG16I),N===n.INT&&(w=n.RG32I)),b===n.RGB_INTEGER&&(N===n.UNSIGNED_BYTE&&(w=n.RGB8UI),N===n.UNSIGNED_SHORT&&(w=n.RGB16UI),N===n.UNSIGNED_INT&&(w=n.RGB32UI),N===n.BYTE&&(w=n.RGB8I),N===n.SHORT&&(w=n.RGB16I),N===n.INT&&(w=n.RGB32I)),b===n.RGBA_INTEGER&&(N===n.UNSIGNED_BYTE&&(w=n.RGBA8UI),N===n.UNSIGNED_SHORT&&(w=n.RGBA16UI),N===n.UNSIGNED_INT&&(w=n.RGBA32UI),N===n.BYTE&&(w=n.RGBA8I),N===n.SHORT&&(w=n.RGBA16I),N===n.INT&&(w=n.RGBA32I)),b===n.RGB&&(N===n.UNSIGNED_SHORT&&Ae&&(w=Ae.RGB16_EXT),N===n.SHORT&&Ae&&(w=Ae.RGB16_SNORM_EXT),N===n.UNSIGNED_INT_5_9_9_9_REV&&(w=n.RGB9_E5),N===n.UNSIGNED_INT_10F_11F_11F_REV&&(w=n.R11F_G11F_B10F)),b===n.RGBA){let P=Se?va:mt.getTransfer(se);N===n.FLOAT&&(w=n.RGBA32F),N===n.HALF_FLOAT&&(w=n.RGBA16F),N===n.UNSIGNED_BYTE&&(w=P===wt?n.SRGB8_ALPHA8:n.RGBA8),N===n.UNSIGNED_SHORT&&Ae&&(w=Ae.RGBA16_EXT),N===n.SHORT&&Ae&&(w=Ae.RGBA16_SNORM_EXT),N===n.UNSIGNED_SHORT_4_4_4_4&&(w=n.RGBA4),N===n.UNSIGNED_SHORT_5_5_5_1&&(w=n.RGB5_A1)}return(w===n.R16F||w===n.R32F||w===n.RG16F||w===n.RG32F||w===n.RGBA16F||w===n.RGBA32F)&&e.get("EXT_color_buffer_float"),w}function g(E,b){let N;return E?b===null||b===Pn||b===tr?N=n.DEPTH24_STENCIL8:b===fn?N=n.DEPTH32F_STENCIL8:b===Gr&&(N=n.DEPTH24_STENCIL8,et("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):b===null||b===Pn||b===tr?N=n.DEPTH_COMPONENT24:b===fn?N=n.DEPTH_COMPONENT32F:b===Gr&&(N=n.DEPTH_COMPONENT16),N}function _(E,b){return A(E)===!0||E.isFramebufferTexture&&E.minFilter!==Pt&&E.minFilter!==Kt?Math.log2(Math.max(b.width,b.height))+1:E.mipmaps.length>0?E.mipmaps.length:E.isCompressedTexture&&Array.isArray(E.image)?b.mipmaps.length:1}function U(E){let b=new WeakRef(E);i.get(E).__ref=b,x.add(b),y.register(E,b,b)}function I(E){let b=i.get(E).__ref;b!==void 0&&(x.delete(b),y.unregister(b))}function z(E){F(E.target)}function X(E){j(E.target)}function F(E){E.removeEventListener("dispose",z),I(E),H(E),E.isVideoTexture&&d.delete(E),E.isHTMLTexture&&u.delete(E)}function j(E){E.removeEventListener("dispose",X),I(E),Z(E)}function Y(){for(let E of x){let b=E.deref();b!==void 0&&(b.isRenderTarget===!0?j(b):F(b))}x.clear(),u.clear()}function H(E){let b=i.get(E);if(b.__webglInit===void 0)return;let N=E.source,ie=p.get(N);if(ie){let se=ie[b.__cacheKey];se.usedTimes--,se.usedTimes===0&&D(E),Object.keys(ie).length===0&&p.delete(N)}i.remove(E)}function D(E){let b=i.get(E);n.deleteTexture(b.__webglTexture);let N=E.source,ie=p.get(N);delete ie[b.__cacheKey],s.memory.textures--}function Z(E){let b=i.get(E);b.__depthDisposeCallback&&b.__depthDisposeCallback();let N=E.depthTexture;if(N&&N.renderTarget===E&&F(N),E.isWebGLCubeRenderTarget)for(let se=0;se<6;se++){if(Array.isArray(b.__webglFramebuffer[se]))for(let Se=0;Se<b.__webglFramebuffer[se].length;Se++)n.deleteFramebuffer(b.__webglFramebuffer[se][Se]);else n.deleteFramebuffer(b.__webglFramebuffer[se]);b.__webglDepthbuffer&&n.deleteRenderbuffer(b.__webglDepthbuffer[se])}else{if(Array.isArray(b.__webglFramebuffer))for(let se=0;se<b.__webglFramebuffer.length;se++)n.deleteFramebuffer(b.__webglFramebuffer[se]);else n.deleteFramebuffer(b.__webglFramebuffer);if(b.__webglDepthbuffer&&n.deleteRenderbuffer(b.__webglDepthbuffer),b.__webglMultisampledFramebuffer&&n.deleteFramebuffer(b.__webglMultisampledFramebuffer),b.__webglColorRenderbuffer)for(let se=0;se<b.__webglColorRenderbuffer.length;se++)b.__webglColorRenderbuffer[se]&&n.deleteRenderbuffer(b.__webglColorRenderbuffer[se]);b.__webglDepthRenderbuffer&&n.deleteRenderbuffer(b.__webglDepthRenderbuffer)}let ie=E.textures;for(let se=0,Se=ie.length;se<Se;se++){let Ae=i.get(ie[se]);Ae.__webglTexture&&(n.deleteTexture(Ae.__webglTexture),s.memory.textures--),i.remove(ie[se])}i.remove(E)}let O=0;function $(){O=0}function pe(){return O}function _e(E){O=E}function Ie(){let E=O;return E>=r.maxTextures&&et("WebGLTextures: Trying to use "+(E+1)+" texture units while this GPU supports only "+r.maxTextures),O+=1,E}function K(E){let b=[];return b.push(E.wrapS),b.push(E.wrapT),b.push(E.wrapR||0),b.push(E.magFilter),b.push(E.minFilter),b.push(E.anisotropy),b.push(E.internalFormat),b.push(E.format),b.push(E.type),b.push(E.generateMipmaps),b.push(E.mipmapsAutoUpdate),b.push(E.premultiplyAlpha),b.push(E.flipY),b.push(E.unpackAlignment),b.push(E.colorSpace),b.join()}function we(E,b){let N=i.get(E);if(E.isVideoTexture&&tt(E),E.isRenderTargetTexture===!1&&E.isExternalTexture!==!0&&E.version>0&&N.__version!==E.version){let ie=E.image;if(ie===null)et("WebGLRenderer: Texture marked for update but no image data found.");else if(ie.complete===!1)et("WebGLRenderer: Texture marked for update but image is incomplete");else{Ee(N,E,b);return}}else E.isExternalTexture&&(N.__webglTexture=E.sourceTexture?E.sourceTexture:null);t.bindTexture(n.TEXTURE_2D,N.__webglTexture,n.TEXTURE0+b)}function be(E,b){let N=i.get(E);if(E.isRenderTargetTexture===!1&&E.version>0&&N.__version!==E.version){Ee(N,E,b);return}else E.isExternalTexture&&(N.__webglTexture=E.sourceTexture?E.sourceTexture:null);t.bindTexture(n.TEXTURE_2D_ARRAY,N.__webglTexture,n.TEXTURE0+b)}function Q(E,b){let N=i.get(E);if(E.isRenderTargetTexture===!1&&E.version>0&&N.__version!==E.version){Ee(N,E,b);return}t.bindTexture(n.TEXTURE_3D,N.__webglTexture,n.TEXTURE0+b)}function ne(E,b){let N=i.get(E);if(E.version>0&&N.__version!==E.version){Te(N,E,b);return}t.bindTexture(n.TEXTURE_CUBE_MAP,N.__webglTexture,n.TEXTURE0+b)}let Me={[yo]:n.REPEAT,[Vn]:n.CLAMP_TO_EDGE,[vo]:n.MIRRORED_REPEAT},ee={[Pt]:n.NEAREST,[Wo]:n.NEAREST_MIPMAP_NEAREST,[_d]:n.NEAREST_MIPMAP_LINEAR,[Kt]:n.LINEAR,[ef]:n.LINEAR_MIPMAP_NEAREST,[er]:n.LINEAR_MIPMAP_LINEAR},ae={[af]:n.NEVER,[Rd]:n.ALWAYS,[sf]:n.LESS,[Ed]:n.LEQUAL,[of]:n.EQUAL,[Cd]:n.GEQUAL,[lf]:n.GREATER,[cf]:n.NOTEQUAL};function xe(E,b){let N=b.magFilter,ie=b.minFilter;if(b.type===fn&&b.format!==Xn&&b.format!==Zn&&e.has("OES_texture_float_linear")===!1&&((N!==Pt||ie!==Pt&&ie!==Wo)&&Gn("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering."),N=Pt,ie=ie!==Pt&&ie!==Kt&&b.mipmaps.length>0?Wo:Pt),n.texParameteri(E,n.TEXTURE_WRAP_S,Me[b.wrapS]),n.texParameteri(E,n.TEXTURE_WRAP_T,Me[b.wrapT]),(E===n.TEXTURE_3D||E===n.TEXTURE_2D_ARRAY)&&n.texParameteri(E,n.TEXTURE_WRAP_R,Me[b.wrapR]),n.texParameteri(E,n.TEXTURE_MAG_FILTER,ee[N]),n.texParameteri(E,n.TEXTURE_MIN_FILTER,ee[ie]),b.compareFunction&&(n.texParameteri(E,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(E,n.TEXTURE_COMPARE_FUNC,ae[b.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(b.magFilter===Pt||b.minFilter!==_d&&b.minFilter!==er||b.type===fn&&e.has("OES_texture_float_linear")===!1)return;if(b.anisotropy>1||i.get(b).__currentAnisotropy){let se=e.get("EXT_texture_filter_anisotropic");n.texParameterf(E,se.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(b.anisotropy,r.getMaxAnisotropy())),i.get(b).__currentAnisotropy=b.anisotropy}}}function ce(E,b){let N=!1;E.__webglInit===void 0&&(E.__webglInit=!0,b.addEventListener("dispose",z),U(b));let ie=b.source,se=p.get(ie);se===void 0&&(se={},p.set(ie,se));let Se=K(b);if(Se!==E.__cacheKey){se[Se]===void 0&&(se[Se]={texture:n.createTexture(),usedTimes:0},s.memory.textures++,N=!0),se[Se].usedTimes++;let Ae=se[E.__cacheKey];Ae!==void 0&&(se[E.__cacheKey].usedTimes--,Ae.usedTimes===0&&D(b)),E.__cacheKey=Se,E.__webglTexture=se[Se].texture}return N}function he(E,b,N){return Math.floor(Math.floor(E/N)/b)}function Le(E,b,N,ie){let Se=E.updateRanges;if(Se.length===0)t.texSubImage2D(n.TEXTURE_2D,0,0,0,b.width,b.height,N,ie,b.data);else{Se.sort((de,C)=>de.start-C.start);let Ae=0;for(let de=1;de<Se.length;de++){let C=Se[Ae],te=Se[de],ve=C.start+C.count,Re=he(te.start,b.width,4),Ue=he(C.start,b.width,4);te.start<=ve+1&&Re===Ue&&he(te.start+te.count-1,b.width,4)===Re?C.count=Math.max(C.count,te.start+te.count-C.start):(++Ae,Se[Ae]=te)}Se.length=Ae+1;let w=t.getParameter(n.UNPACK_ROW_LENGTH),P=t.getParameter(n.UNPACK_SKIP_PIXELS),J=t.getParameter(n.UNPACK_SKIP_ROWS);t.pixelStorei(n.UNPACK_ROW_LENGTH,b.width);for(let de=0,C=Se.length;de<C;de++){let te=Se[de],ve=Math.floor(te.start/4),Re=Math.ceil(te.count/4),Ue=ve%b.width,Be=Math.floor(ve/b.width),nt=Re,Ce=1;t.pixelStorei(n.UNPACK_SKIP_PIXELS,Ue),t.pixelStorei(n.UNPACK_SKIP_ROWS,Be),t.texSubImage2D(n.TEXTURE_2D,0,Ue,Be,nt,Ce,N,ie,b.data)}E.clearUpdateRanges(),t.pixelStorei(n.UNPACK_ROW_LENGTH,w),t.pixelStorei(n.UNPACK_SKIP_PIXELS,P),t.pixelStorei(n.UNPACK_SKIP_ROWS,J)}}function Ee(E,b,N){let ie=n.TEXTURE_2D;(b.isDataArrayTexture||b.isCompressedArrayTexture)&&(ie=n.TEXTURE_2D_ARRAY),b.isData3DTexture&&(ie=n.TEXTURE_3D);let se=ce(E,b),Se=b.source;t.bindTexture(ie,E.__webglTexture,n.TEXTURE0+N);let Ae=i.get(Se);if(Se.version!==Ae.__version||se===!0){if(t.activeTexture(n.TEXTURE0+N),(typeof ImageBitmap<"u"&&b.image instanceof ImageBitmap)===!1){let Ce=mt.getPrimaries(mt.workingColorSpace),ot=b.colorSpace===pi?null:mt.getPrimaries(b.colorSpace),Ze=b.colorSpace===pi||Ce===ot?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,b.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ze)}t.pixelStorei(n.UNPACK_ALIGNMENT,b.unpackAlignment);let P=v(b.image,!1,r.maxTextureSize);P=Pe(b,P);let J=a.convert(b.format,b.colorSpace),de=a.convert(b.type),C=M(b.internalFormat,J,de,b.normalized,b.colorSpace,b.isVideoTexture);xe(ie,b);let te,ve=b.mipmaps,Re=b.isVideoTexture!==!0,Ue=Ae.__version===void 0||se===!0,Be=Se.dataReady,nt=_(b,P);if(b.isDepthTexture)C=g(b.format===Zn,b.type),Ue&&(Re?t.texStorage2D(n.TEXTURE_2D,1,C,P.width,P.height):t.texImage2D(n.TEXTURE_2D,0,C,P.width,P.height,0,J,de,null));else if(b.isDataTexture)if(ve.length>0){Re&&Ue&&t.texStorage2D(n.TEXTURE_2D,nt,C,ve[0].width,ve[0].height);for(let Ce=0,ot=ve.length;Ce<ot;Ce++)te=ve[Ce],Re?Be&&t.texSubImage2D(n.TEXTURE_2D,Ce,0,0,te.width,te.height,J,de,te.data):t.texImage2D(n.TEXTURE_2D,Ce,C,te.width,te.height,0,J,de,te.data);b.generateMipmaps=!1}else Re?(Ue&&t.texStorage2D(n.TEXTURE_2D,nt,C,P.width,P.height),Be&&Le(b,P,J,de)):t.texImage2D(n.TEXTURE_2D,0,C,P.width,P.height,0,J,de,P.data);else if(b.isCompressedTexture)if(b.isCompressedArrayTexture){Re&&Ue&&t.texStorage3D(n.TEXTURE_2D_ARRAY,nt,C,ve[0].width,ve[0].height,P.depth);for(let Ce=0,ot=ve.length;Ce<ot;Ce++)if(te=ve[Ce],b.format!==Nn)if(J!==null)if(Re){if(Be)if(b.layerUpdates.size>0){let Ze=Bd(te.width,te.height,b.format,b.type);for(let He of b.layerUpdates){let lt=te.data.subarray(He*Ze/te.data.BYTES_PER_ELEMENT,(He+1)*Ze/te.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,Ce,0,0,He,te.width,te.height,1,J,lt)}}else t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,Ce,0,0,0,te.width,te.height,P.depth,J,te.data)}else t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,Ce,C,te.width,te.height,P.depth,0,te.data,0,0);else et("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Re?Be&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,Ce,0,0,0,te.width,te.height,P.depth,J,de,te.data):t.texImage3D(n.TEXTURE_2D_ARRAY,Ce,C,te.width,te.height,P.depth,0,J,de,te.data);b.layerUpdates.size>0&&b.clearLayerUpdates()}else{Re&&Ue&&t.texStorage2D(n.TEXTURE_2D,nt,C,ve[0].width,ve[0].height);for(let Ce=0,ot=ve.length;Ce<ot;Ce++)te=ve[Ce],b.format!==Nn?J!==null?Re?Be&&t.compressedTexSubImage2D(n.TEXTURE_2D,Ce,0,0,te.width,te.height,J,te.data):t.compressedTexImage2D(n.TEXTURE_2D,Ce,C,te.width,te.height,0,te.data):et("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Re?Be&&t.texSubImage2D(n.TEXTURE_2D,Ce,0,0,te.width,te.height,J,de,te.data):t.texImage2D(n.TEXTURE_2D,Ce,C,te.width,te.height,0,J,de,te.data)}else if(b.isDataArrayTexture)if(Re){if(Ue&&t.texStorage3D(n.TEXTURE_2D_ARRAY,nt,C,P.width,P.height,P.depth),Be)if(b.layerUpdates.size>0){let Ce=Bd(P.width,P.height,b.format,b.type);for(let ot of b.layerUpdates){let Ze=P.data.subarray(ot*Ce/P.data.BYTES_PER_ELEMENT,(ot+1)*Ce/P.data.BYTES_PER_ELEMENT);t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,ot,P.width,P.height,1,J,de,Ze)}b.clearLayerUpdates()}else t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,P.width,P.height,P.depth,J,de,P.data)}else t.texImage3D(n.TEXTURE_2D_ARRAY,0,C,P.width,P.height,P.depth,0,J,de,P.data);else if(b.isData3DTexture)Re?(Ue&&t.texStorage3D(n.TEXTURE_3D,nt,C,P.width,P.height,P.depth),Be&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,P.width,P.height,P.depth,J,de,P.data)):t.texImage3D(n.TEXTURE_3D,0,C,P.width,P.height,P.depth,0,J,de,P.data);else if(b.isFramebufferTexture){if(Ue)if(Re)t.texStorage2D(n.TEXTURE_2D,nt,C,P.width,P.height);else{let Ce=P.width,ot=P.height;for(let Ze=0;Ze<nt;Ze++)t.texImage2D(n.TEXTURE_2D,Ze,C,Ce,ot,0,J,de,null),Ce>>=1,ot>>=1}}else if(b.isHTMLTexture){if(typeof n.texElementSubImage2D=="function"){let Ce=n.canvas;if(Ce.getAttribute("content")!=="drawable"&&Ce.setAttribute("content","drawable"),P.hasAttribute("drawable")||P.setAttribute("drawable",""),P.parentNode!==Ce){Ce.appendChild(P),u.add(b),Ce.onpaint=lt=>{let Ut=lt.changedElements;for(let Mn of u)Ut.includes(Mn.image)&&(Mn.needsUpdate=!0)},Ce.requestPaint();return}let ot;try{ot=Ce.getElementImageDefaultSize(P)}catch(lt){if(lt.name!=="InvalidStateError")throw lt;Ce.requestPaint();return}let Ze=Math.ceil(ot.width),He=Math.ceil(ot.height);if(Ze===0||He===0)return;(Ue||E.__width!==Ze||E.__height!==He)&&(t.texImage2D(n.TEXTURE_2D,0,n.RGBA8,Ze,He,0,n.RGBA,n.UNSIGNED_BYTE,null),E.__width=Ze,E.__height=He),n.texElementSubImage2D(n.TEXTURE_2D,0,0,0,P,{width:Ze,height:He}),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE)}}else if(ve.length>0){if(Re&&Ue){let Ce=qe(ve[0]);t.texStorage2D(n.TEXTURE_2D,nt,C,Ce.width,Ce.height)}for(let Ce=0,ot=ve.length;Ce<ot;Ce++)te=ve[Ce],Re?Be&&t.texSubImage2D(n.TEXTURE_2D,Ce,0,0,J,de,te):t.texImage2D(n.TEXTURE_2D,Ce,C,J,de,te);b.generateMipmaps=!1}else if(Re){if(Ue){let Ce=qe(P);t.texStorage2D(n.TEXTURE_2D,nt,C,Ce.width,Ce.height)}Be&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,J,de,P)}else t.texImage2D(n.TEXTURE_2D,0,C,J,de,P);A(b)&&b.mipmapsAutoUpdate===!0&&T(ie),Ae.__version=Se.version,b.onUpdate&&b.onUpdate(b)}E.__version=b.version}function Te(E,b,N){if(b.image.length!==6)return;let ie=ce(E,b),se=b.source;t.bindTexture(n.TEXTURE_CUBE_MAP,E.__webglTexture,n.TEXTURE0+N);let Se=i.get(se);if(se.version!==Se.__version||ie===!0){t.activeTexture(n.TEXTURE0+N);let Ae=mt.getPrimaries(mt.workingColorSpace),w=b.colorSpace===pi?null:mt.getPrimaries(b.colorSpace),P=b.colorSpace===pi||Ae===w?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,b.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),t.pixelStorei(n.UNPACK_ALIGNMENT,b.unpackAlignment),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,P);let J=b.isCompressedTexture||b.image[0].isCompressedTexture,de=b.image[0]&&b.image[0].isDataTexture,C=[];for(let He=0;He<6;He++)!J&&!de?C[He]=v(b.image[He],!0,r.maxCubemapSize):C[He]=de?b.image[He].image:b.image[He],C[He]=Pe(b,C[He]);let te=C[0],ve=a.convert(b.format,b.colorSpace),Re=a.convert(b.type),Ue=M(b.internalFormat,ve,Re,b.normalized,b.colorSpace),Be=b.isVideoTexture!==!0,nt=Se.__version===void 0||ie===!0,Ce=se.dataReady,ot=_(b,te);xe(n.TEXTURE_CUBE_MAP,b);let Ze;if(b.isDepthTexture){if(Ue=g(b.format===Zn,b.type),nt)if(Be)t.texStorage2D(n.TEXTURE_CUBE_MAP,1,Ue,te.width,te.height);else for(let He=0;He<6;He++)t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,0,Ue,te.width,te.height,0,ve,Re,null)}else if(J){Be&&nt&&t.texStorage2D(n.TEXTURE_CUBE_MAP,ot,Ue,te.width,te.height);for(let He=0;He<6;He++){Ze=C[He].mipmaps;for(let lt=0;lt<Ze.length;lt++){let Ut=Ze[lt];b.format!==Nn?ve!==null?Be?Ce&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,lt,0,0,Ut.width,Ut.height,ve,Ut.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,lt,Ue,Ut.width,Ut.height,0,Ut.data):et("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Be?Ce&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,lt,0,0,Ut.width,Ut.height,ve,Re,Ut.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,lt,Ue,Ut.width,Ut.height,0,ve,Re,Ut.data)}}}else{if(Ze=b.mipmaps,Be&&nt){Ze.length>0&&ot++;let He=qe(C[0]);t.texStorage2D(n.TEXTURE_CUBE_MAP,ot,Ue,He.width,He.height)}for(let He=0;He<6;He++)if(de){Be?Ce&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,0,0,0,C[He].width,C[He].height,ve,Re,C[He].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,0,Ue,C[He].width,C[He].height,0,ve,Re,C[He].data);for(let lt=0;lt<Ze.length;lt++){let Mn=Ze[lt].image[He].image;Be?Ce&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,lt+1,0,0,Mn.width,Mn.height,ve,Re,Mn.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,lt+1,Ue,Mn.width,Mn.height,0,ve,Re,Mn.data)}}else{Be?Ce&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,0,0,0,ve,Re,C[He]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,0,Ue,ve,Re,C[He]);for(let lt=0;lt<Ze.length;lt++){let Ut=Ze[lt];Be?Ce&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,lt+1,0,0,ve,Re,Ut.image[He]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+He,lt+1,Ue,ve,Re,Ut.image[He])}}}A(b)&&b.mipmapsAutoUpdate===!0&&T(n.TEXTURE_CUBE_MAP),Se.__version=se.version,b.onUpdate&&b.onUpdate(b)}E.__version=b.version}function ue(E,b,N,ie,se,Se){let Ae=a.convert(N.format,N.colorSpace),w=a.convert(N.type),P=M(N.internalFormat,Ae,w,N.normalized,N.colorSpace),J=i.get(b),de=i.get(N);if(de.__renderTarget=b,!J.__hasExternalTextures){let C=Math.max(1,b.width>>Se),te=Math.max(1,b.height>>Se);se===n.TEXTURE_3D||se===n.TEXTURE_2D_ARRAY?t.texImage3D(se,Se,P,C,te,b.depth,0,Ae,w,null):t.texImage2D(se,Se,P,C,te,0,Ae,w,null)}t.bindFramebuffer(n.FRAMEBUFFER,E),ye(b)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,ie,se,de.__webglTexture,0,ze(b)):(se===n.TEXTURE_2D||se>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&se<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,ie,se,de.__webglTexture,Se),t.bindFramebuffer(n.FRAMEBUFFER,null)}function V(E,b,N){if(n.bindRenderbuffer(n.RENDERBUFFER,E),b.depthBuffer){let ie=b.depthTexture,se=ie&&ie.isDepthTexture?ie.type:null,Se=g(b.stencilBuffer,se),Ae=b.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;ye(b)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,ze(b),Se,b.width,b.height):N?n.renderbufferStorageMultisample(n.RENDERBUFFER,ze(b),Se,b.width,b.height):n.renderbufferStorage(n.RENDERBUFFER,Se,b.width,b.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,Ae,n.RENDERBUFFER,E)}else{let ie=b.textures;for(let se=0;se<ie.length;se++){let Se=ie[se],Ae=a.convert(Se.format,Se.colorSpace),w=a.convert(Se.type),P=M(Se.internalFormat,Ae,w,Se.normalized,Se.colorSpace);ye(b)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,ze(b),P,b.width,b.height):N?n.renderbufferStorageMultisample(n.RENDERBUFFER,ze(b),P,b.width,b.height):n.renderbufferStorage(n.RENDERBUFFER,P,b.width,b.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function fe(E,b,N){let ie=b.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(n.FRAMEBUFFER,E),!(b.depthTexture&&b.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let se=i.get(b.depthTexture);se.__renderTarget=b;let Se=ie?b.depthTexture.image[0]:b.depthTexture.image;(!se.__webglTexture||Se.width!==b.width||Se.height!==b.height)&&(Se.width=b.width,Se.height=b.height,b.depthTexture.needsUpdate=!0),ie?ne(b.depthTexture,0):we(b.depthTexture,0);let Ae=se.__webglTexture,w=ze(b),P=ie?n.TEXTURE_CUBE_MAP_POSITIVE_X+N:n.TEXTURE_2D,J=b.depthTexture.format===Zn?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;if(b.depthTexture.format===Xn)ye(b)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,J,P,Ae,0,w):n.framebufferTexture2D(n.FRAMEBUFFER,J,P,Ae,0);else if(b.depthTexture.format===Zn)ye(b)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,J,P,Ae,0,w):n.framebufferTexture2D(n.FRAMEBUFFER,J,P,Ae,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function W(E){let b=i.get(E),N=E.isWebGLCubeRenderTarget===!0;if(b.__boundDepthTexture!==E.depthTexture){let ie=E.depthTexture;if(b.__depthDisposeCallback&&b.__depthDisposeCallback(),ie){let se=()=>{delete b.__boundDepthTexture,delete b.__depthDisposeCallback,ie.removeEventListener("dispose",se)};ie.addEventListener("dispose",se),b.__depthDisposeCallback=se}b.__boundDepthTexture=ie}if(E.depthTexture&&!b.__autoAllocateDepthBuffer)if(N)for(let ie=0;ie<6;ie++)fe(b.__webglFramebuffer[ie],E,ie);else E.texture.mipmaps.length>0?fe(b.__webglFramebuffer[0],E,0):fe(b.__webglFramebuffer,E,0);else if(N){b.__webglDepthbuffer=[];for(let ie=0;ie<6;ie++)if(t.bindFramebuffer(n.FRAMEBUFFER,b.__webglFramebuffer[ie]),b.__webglDepthbuffer[ie]===void 0)b.__webglDepthbuffer[ie]=n.createRenderbuffer(),V(b.__webglDepthbuffer[ie],E,!1);else{let se=E.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Se=b.__webglDepthbuffer[ie];n.bindRenderbuffer(n.RENDERBUFFER,Se),n.framebufferRenderbuffer(n.FRAMEBUFFER,se,n.RENDERBUFFER,Se)}}else if(E.texture.mipmaps.length>0?t.bindFramebuffer(n.FRAMEBUFFER,b.__webglFramebuffer[0]):t.bindFramebuffer(n.FRAMEBUFFER,b.__webglFramebuffer),b.__webglDepthbuffer===void 0)b.__webglDepthbuffer=n.createRenderbuffer(),V(b.__webglDepthbuffer,E,!1);else{let se=E.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Se=b.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,Se),n.framebufferRenderbuffer(n.FRAMEBUFFER,se,n.RENDERBUFFER,Se)}t.bindFramebuffer(n.FRAMEBUFFER,null)}function me(E,b,N){let ie=i.get(E);b!==void 0&&ue(ie.__webglFramebuffer,E,E.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),N!==void 0&&W(E)}function ke(E){let b=E.texture,N=i.get(E),ie=i.get(b);E.addEventListener("dispose",X),U(E);let se=E.textures,Se=E.isWebGLCubeRenderTarget===!0,Ae=se.length>1;if(Ae||(ie.__webglTexture===void 0&&(ie.__webglTexture=n.createTexture()),ie.__version=b.version,s.memory.textures++),Se){N.__webglFramebuffer=[];for(let w=0;w<6;w++)if(b.mipmaps.length>0){N.__webglFramebuffer[w]=[];for(let P=0;P<b.mipmaps.length;P++)N.__webglFramebuffer[w][P]=n.createFramebuffer()}else N.__webglFramebuffer[w]=n.createFramebuffer()}else{if(b.mipmaps.length>0){N.__webglFramebuffer=[];for(let w=0;w<b.mipmaps.length;w++)N.__webglFramebuffer[w]=n.createFramebuffer()}else N.__webglFramebuffer=n.createFramebuffer();if(Ae)for(let w=0,P=se.length;w<P;w++){let J=i.get(se[w]);J.__webglTexture===void 0&&(J.__webglTexture=n.createTexture(),s.memory.textures++)}if(E.samples>0&&ye(E)===!1){N.__webglMultisampledFramebuffer=n.createFramebuffer(),N.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,N.__webglMultisampledFramebuffer);for(let w=0;w<se.length;w++){let P=se[w];N.__webglColorRenderbuffer[w]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,N.__webglColorRenderbuffer[w]);let J=a.convert(P.format,P.colorSpace),de=a.convert(P.type),C=M(P.internalFormat,J,de,P.normalized,P.colorSpace,E.isXRRenderTarget===!0),te=ze(E);n.renderbufferStorageMultisample(n.RENDERBUFFER,te,C,E.width,E.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+w,n.RENDERBUFFER,N.__webglColorRenderbuffer[w])}n.bindRenderbuffer(n.RENDERBUFFER,null),E.depthBuffer&&(N.__webglDepthRenderbuffer=n.createRenderbuffer(),V(N.__webglDepthRenderbuffer,E,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if(Se){t.bindTexture(n.TEXTURE_CUBE_MAP,ie.__webglTexture),xe(n.TEXTURE_CUBE_MAP,b);for(let w=0;w<6;w++)if(b.mipmaps.length>0)for(let P=0;P<b.mipmaps.length;P++)ue(N.__webglFramebuffer[w][P],E,b,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+w,P);else ue(N.__webglFramebuffer[w],E,b,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+w,0);A(b)?T(n.TEXTURE_CUBE_MAP):b.mipmaps.length>0&&n.texParameteri(n.TEXTURE_CUBE_MAP,n.TEXTURE_MAX_LEVEL,b.mipmaps.length-1),t.unbindTexture()}else if(Ae){for(let w=0,P=se.length;w<P;w++){let J=se[w],de=i.get(J),C=n.TEXTURE_2D;(E.isWebGL3DRenderTarget||E.isWebGLArrayRenderTarget)&&(C=E.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(C,de.__webglTexture),xe(C,J),ue(N.__webglFramebuffer,E,J,n.COLOR_ATTACHMENT0+w,C,0),A(J)&&T(C)}t.unbindTexture()}else{let w=n.TEXTURE_2D;if((E.isWebGL3DRenderTarget||E.isWebGLArrayRenderTarget)&&(w=E.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(w,ie.__webglTexture),xe(w,b),b.mipmaps.length>0)for(let P=0;P<b.mipmaps.length;P++)ue(N.__webglFramebuffer[P],E,b,n.COLOR_ATTACHMENT0,w,P);else ue(N.__webglFramebuffer,E,b,n.COLOR_ATTACHMENT0,w,0);A(b)?T(w):b.mipmaps.length>0&&n.texParameteri(w,n.TEXTURE_MAX_LEVEL,b.mipmaps.length-1),t.unbindTexture()}E.depthBuffer&&W(E)}function R(E){let b=E.textures;for(let N=0,ie=b.length;N<ie;N++){let se=b[N];if(A(se)&&se.mipmapsAutoUpdate===!0){let Se=S(E),Ae=i.get(se).__webglTexture;t.bindTexture(Se,Ae),T(Se),t.unbindTexture()}}}let Ge=[];function Xe(E){if(E.samples>0){if(ye(E)===!1){let b=E.textures,N=E.width,ie=E.height,se=n.COLOR_BUFFER_BIT,Se=E.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,Ae=i.get(E),w=b.length>1;if(w)for(let J=0;J<b.length;J++)t.bindFramebuffer(n.FRAMEBUFFER,Ae.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+J,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,Ae.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+J,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,Ae.__webglMultisampledFramebuffer),E.texture.mipmaps.length>0?t.bindFramebuffer(n.DRAW_FRAMEBUFFER,Ae.__webglFramebuffer[0]):t.bindFramebuffer(n.DRAW_FRAMEBUFFER,Ae.__webglFramebuffer);for(let J=0;J<b.length;J++){if(E.resolveDepthBuffer&&(E.depthBuffer&&(se|=n.DEPTH_BUFFER_BIT),E.stencilBuffer&&E.resolveStencilBuffer&&(se|=n.STENCIL_BUFFER_BIT)),w){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,Ae.__webglColorRenderbuffer[J]);let de=i.get(b[J]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,de,0)}n.blitFramebuffer(0,0,N,ie,0,0,N,ie,se,n.NEAREST),l===!0&&(Ge.length=0,Ge.push(n.COLOR_ATTACHMENT0+J),E.depthBuffer&&E.storeMultisampledDepthBuffer===!1&&Ge.push(Se),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,Ge))}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),w)for(let J=0;J<b.length;J++){t.bindFramebuffer(n.FRAMEBUFFER,Ae.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+J,n.RENDERBUFFER,Ae.__webglColorRenderbuffer[J]);let de=i.get(b[J]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,Ae.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+J,n.TEXTURE_2D,de,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,Ae.__webglMultisampledFramebuffer)}else if(E.depthBuffer&&E.storeMultisampledDepthBuffer===!1&&l){let b=E.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[b])}}}function ze(E){return Math.min(r.maxSamples,E.samples)}function ye(E){let b=i.get(E);return E.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&b.__useRenderToTexture!==!1}function tt(E){let b=s.render.frame;d.get(E)!==b&&(d.set(E,b),E.update())}function Pe(E,b){let N=E.colorSpace,ie=E.format,se=E.type;return E.isCompressedTexture===!0||E.isVideoTexture===!0||N!==ya&&N!==pi&&(mt.getTransfer(N)===wt?(ie!==Nn||se!==sn)&&et("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Qe("WebGLTextures: Unsupported texture color space:",N)),b}function qe(E){return typeof HTMLImageElement<"u"&&E instanceof HTMLImageElement?(c.width=E.naturalWidth||E.width,c.height=E.naturalHeight||E.height):typeof VideoFrame<"u"&&E instanceof VideoFrame?(c.width=E.displayWidth,c.height=E.displayHeight):(c.width=E.width,c.height=E.height),c}this.allocateTextureUnit=Ie,this.resetTextureUnits=$,this.getTextureUnits=pe,this.setTextureUnits=_e,this.setTexture2D=we,this.setTexture2DArray=be,this.setTexture3D=Q,this.setTextureCube=ne,this.rebindTextures=me,this.setupRenderTarget=ke,this.updateRenderTargetMipmap=R,this.updateMultisampleRenderTarget=Xe,this.setupDepthRenderbuffer=W,this.setupFrameBufferTexture=ue,this.useMultisampledRTT=ye,this.dispose=Y}function v1(n,e){function t(i,r=pi){let a,s=mt.getTransfer(r);if(i===sn)return n.UNSIGNED_BYTE;if(i===qo)return n.UNSIGNED_SHORT_4_4_4_4;if(i===$o)return n.UNSIGNED_SHORT_5_5_5_1;if(i===Md)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===kd)return n.UNSIGNED_INT_10F_11F_11F_REV;if(i===wd)return n.BYTE;if(i===Sd)return n.SHORT;if(i===Gr)return n.UNSIGNED_SHORT;if(i===Xo)return n.INT;if(i===Pn)return n.UNSIGNED_INT;if(i===fn)return n.FLOAT;if(i===Ln)return n.HALF_FLOAT;if(i===Td)return n.ALPHA;if(i===Ad)return n.RGB;if(i===Nn)return n.RGBA;if(i===Xn)return n.DEPTH_COMPONENT;if(i===Zn)return n.DEPTH_STENCIL;if(i===Yo)return n.RED;if(i===jo)return n.RED_INTEGER;if(i===Ni)return n.RG;if(i===Zo)return n.RG_INTEGER;if(i===Jo)return n.RGBA_INTEGER;if(i===Ya||i===ja||i===Za||i===Ja)if(s===wt)if(a=e.get("WEBGL_compressed_texture_s3tc_srgb"),a!==null){if(i===Ya)return a.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===ja)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===Za)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Ja)return a.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(a=e.get("WEBGL_compressed_texture_s3tc"),a!==null){if(i===Ya)return a.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===ja)return a.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===Za)return a.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Ja)return a.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===Ko||i===Qo||i===el||i===tl)if(a=e.get("WEBGL_compressed_texture_pvrtc"),a!==null){if(i===Ko)return a.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===Qo)return a.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===el)return a.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===tl)return a.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===nl||i===il||i===rl||i===al||i===sl||i===Ka||i===ol)if(a=e.get("WEBGL_compressed_texture_etc"),a!==null){if(i===nl||i===il)return s===wt?a.COMPRESSED_SRGB8_ETC2:a.COMPRESSED_RGB8_ETC2;if(i===rl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:a.COMPRESSED_RGBA8_ETC2_EAC;if(i===al)return a.COMPRESSED_R11_EAC;if(i===sl)return a.COMPRESSED_SIGNED_R11_EAC;if(i===Ka)return a.COMPRESSED_RG11_EAC;if(i===ol)return a.COMPRESSED_SIGNED_RG11_EAC}else return null;if(i===ll||i===cl||i===dl||i===hl||i===ul||i===pl||i===fl||i===ml||i===gl||i===xl||i===bl||i===yl||i===vl||i===_l)if(a=e.get("WEBGL_compressed_texture_astc"),a!==null){if(i===ll)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:a.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===cl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:a.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===dl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:a.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===hl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:a.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===ul)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:a.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===pl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:a.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===fl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:a.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===ml)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:a.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===gl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:a.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===xl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:a.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===bl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:a.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===yl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:a.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===vl)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:a.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===_l)return s===wt?a.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:a.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===wl||i===Sl||i===Ml)if(a=e.get("EXT_texture_compression_bptc"),a!==null){if(i===wl)return s===wt?a.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:a.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===Sl)return a.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===Ml)return a.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===kl||i===Tl||i===Qa||i===Al)if(a=e.get("EXT_texture_compression_rgtc"),a!==null){if(i===kl)return a.COMPRESSED_RED_RGTC1_EXT;if(i===Tl)return a.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===Qa)return a.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Al)return a.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===tr?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:t}}var _1=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,w1=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,jd=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let i=new Na(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=i}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,i=new un({vertexShader:_1,fragmentShader:w1,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Dt(new Zi(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Zd=class extends qn{constructor(e,t){super();let i=this,r=null,a=1,s=null,o="local-floor",l=1,c=null,d=null,u=null,h=null,p=null,x=null,y=typeof XRWebGLBinding<"u",f=new jd,m={},v=t.getContextAttributes(),A=null,T=null,S=[],M=[],g=new rt,_=null,U=null,I=new dn;I.viewport=new Et;let z=new dn;z.viewport=new Et;let X=[I,z],F=new Go,j=null,Y=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(K){let we=S[K];return we===void 0&&(we=new Ur,S[K]=we),we.getTargetRaySpace()},this.getControllerGrip=function(K){let we=S[K];return we===void 0&&(we=new Ur,S[K]=we),we.getGripSpace()},this.getHand=function(K){let we=S[K];return we===void 0&&(we=new Ur,S[K]=we),we.getHandSpace()};function H(K){let we=M.indexOf(K.inputSource);if(we===-1)return;let be=S[we];be!==void 0&&(be.update(K.inputSource,K.frame,c||s),be.dispatchEvent({type:K.type,data:K.inputSource}))}function D(){r.removeEventListener("select",H),r.removeEventListener("selectstart",H),r.removeEventListener("selectend",H),r.removeEventListener("squeeze",H),r.removeEventListener("squeezestart",H),r.removeEventListener("squeezeend",H),r.removeEventListener("end",D),r.removeEventListener("inputsourceschange",Z);for(let K=0;K<S.length;K++){let we=M[K];we!==null&&(M[K]=null,S[K].disconnect(we))}j=null,Y=null,f.reset();for(let K in m)delete m[K];if(e.setRenderTarget(A),p=null,h=null,u=null,r=null,T=null,Ie.stop(),i.isPresenting=!1,e.setPixelRatio(_),e.setSize(g.width,g.height,!1),U!==null){let K=U.camera;K.fov=U.fov,K.zoom=U.zoom,K.updateProjectionMatrix(),U=null}i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(K){a=K,i.isPresenting===!0&&et("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(K){o=K,i.isPresenting===!0&&et("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||s},this.setReferenceSpace=function(K){c=K},this.getBaseLayer=function(){return h!==null?h:p},this.getBinding=function(){return u===null&&y&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return x},this.getSession=function(){return r},this.setSession=async function(K){if(r=K,r!==null){if(A=e.getRenderTarget(),r.addEventListener("select",H),r.addEventListener("selectstart",H),r.addEventListener("selectend",H),r.addEventListener("squeeze",H),r.addEventListener("squeezestart",H),r.addEventListener("squeezeend",H),r.addEventListener("end",D),r.addEventListener("inputsourceschange",Z),v.xrCompatible!==!0&&await t.makeXRCompatible(),_=e.getPixelRatio(),e.getSize(g),y&&"createProjectionLayer"in XRWebGLBinding.prototype){let be=null,Q=null,ne=null;v.depth&&(ne=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,be=v.stencil?Zn:Xn,Q=v.stencil?tr:Pn);let Me={colorFormat:t.RGBA8,depthFormat:ne,scaleFactor:a};u=this.getBinding(),h=u.createProjectionLayer(Me),r.updateRenderState({layers:[h]}),e.setPixelRatio(1),e.setSize(h.textureWidth,h.textureHeight,!1),T=new hn(h.textureWidth,h.textureHeight,{format:Nn,type:sn,depthTexture:new di(h.textureWidth,h.textureHeight,Q,void 0,void 0,void 0,void 0,void 0,void 0,be),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:h.ignoreDepthValues===!1,resolveStencilBuffer:h.ignoreDepthValues===!1,storeMultisampledDepthBuffer:h.ignoreDepthValues===!1,storeMultisampledStencilBuffer:h.ignoreDepthValues===!1})}else{let be={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:a};p=new XRWebGLLayer(r,t,be),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),T=new hn(p.framebufferWidth,p.framebufferHeight,{format:Nn,type:sn,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}T.isXRRenderTarget=!0,this.setFoveation(l),c=null,s=await r.requestReferenceSpace(o),Ie.setContext(r),Ie.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return f.getDepthTexture()};function Z(K){for(let we=0;we<K.removed.length;we++){let be=K.removed[we],Q=M.indexOf(be);Q>=0&&(M[Q]=null,S[Q].disconnect(be))}for(let we=0;we<K.added.length;we++){let be=K.added[we],Q=M.indexOf(be);if(Q===-1){for(let Me=0;Me<S.length;Me++)if(Me>=M.length){M.push(be),Q=Me;break}else if(M[Me]===null){M[Me]=be,Q=Me;break}if(Q===-1)break}let ne=S[Q];ne&&ne.connect(be)}}function O(K,we){we===null?K.matrixWorld.copy(K.matrix):K.matrixWorld.multiplyMatrices(we.matrixWorld,K.matrix),K.matrixWorldInverse.copy(K.matrixWorld).invert()}this.updateCamera=function(K){if(r===null)return;let we=K.near,be=K.far;f.texture!==null&&(f.depthNear>0&&(we=f.depthNear),f.depthFar>0&&(be=f.depthFar)),F.near=z.near=I.near=we,F.far=z.far=I.far=be,(j!==F.near||Y!==F.far)&&(r.updateRenderState({depthNear:F.near,depthFar:F.far}),j=F.near,Y=F.far),F.layers.mask=K.layers.mask|6,I.layers.mask=F.layers.mask&-5,z.layers.mask=F.layers.mask&-3;let Q=K.parent,ne=F.cameras;O(F,Q);for(let Me=0;Me<ne.length;Me++)O(ne[Me],Q);F.projectionMatrix.copy(I.projectionMatrix),F.projectionMatrixInverse.copy(I.projectionMatrixInverse),U===null&&K.isPerspectiveCamera&&(U={camera:K,fov:K.fov,zoom:K.zoom}),$(K,F,Q)};function $(K,we,be){be===null?K.matrix.copy(we.matrixWorld):(K.matrix.copy(be.matrixWorld),K.matrix.invert(),K.matrix.multiply(we.matrixWorld)),K.matrix.decompose(K.position,K.quaternion,K.scale),K.updateMatrixWorld(!0),K.projectionMatrix.copy(we.projectionMatrix),K.projectionMatrixInverse.copy(we.projectionMatrixInverse),K.isPerspectiveCamera&&(K.fov=Lr*2*Math.atan(1/K.projectionMatrix.elements[5]),K.zoom=1)}this.getCamera=function(){return F},this.getFoveation=function(){if(!(h===null&&p===null))return l},this.setFoveation=function(K){l=K,h!==null&&(h.fixedFoveation=K),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=K)},this.hasDepthSensing=function(){return f.texture!==null},this.getDepthSensingMesh=function(){return f.getMesh(F)},this.getCameraTexture=function(K){return m[K]};let pe=null;function _e(K,we){if(d=we.getViewerPose(c||s),x=we,d!==null){let be=d.views;p!==null&&(e.setRenderTargetFramebuffer(T,p.framebuffer),e.setRenderTarget(T));let Q=!1;be.length!==F.cameras.length&&(F.cameras.length=0,Q=!0);for(let ae=0;ae<be.length;ae++){let xe=be[ae],ce=null;if(p!==null)ce=p.getViewport(xe);else{let Le=u.getViewSubImage(h,xe);ce=Le.viewport,ae===0&&(e.setRenderTargetTextures(T,Le.colorTexture,Le.depthStencilTexture),e.setRenderTarget(T))}let he=X[ae];he===void 0&&(he=new dn,he.layers.enable(ae),he.viewport=new Et,X[ae]=he),he.matrix.fromArray(xe.transform.matrix),he.matrix.decompose(he.position,he.quaternion,he.scale),he.projectionMatrix.fromArray(xe.projectionMatrix),he.projectionMatrixInverse.copy(he.projectionMatrix).invert(),he.viewport.set(ce.x,ce.y,ce.width,ce.height),ae===0&&(F.matrix.copy(he.matrix),F.matrix.decompose(F.position,F.quaternion,F.scale)),Q===!0&&F.cameras.push(he)}let ne=r.enabledFeatures;if(ne&&ne.includes("depth-sensing")&&r.depthUsage=="gpu-optimized"&&y){u=i.getBinding();let ae=u.getDepthInformation(be[0]);ae&&ae.isValid&&ae.texture&&f.init(ae,r.renderState)}if(ne&&ne.includes("camera-access")&&y){e.state.unbindTexture(),u=i.getBinding();for(let ae=0;ae<be.length;ae++){let xe=be[ae].camera;if(xe){let ce=m[xe];ce||(ce=new Na,m[xe]=ce);let he=u.getCameraImage(xe);ce.sourceTexture=he}}}}for(let be=0;be<S.length;be++){let Q=M[be],ne=S[be];Q!==null&&ne!==void 0&&ne.update(Q,we,c||s)}pe&&pe(K,we),we.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:we}),x=null}let Ie=new Vf;Ie.setAnimationLoop(_e),this.setAnimationLoop=function(K){pe=K},this.dispose=function(){}}},S1=new vt,Kf=new at;Kf.set(-1,0,0,0,1,0,0,0,1);function M1(n,e){function t(f,m){f.matrixAutoUpdate===!0&&f.updateMatrix(),m.value.copy(f.matrix)}function i(f,m){m.color.getRGB(f.fogColor.value,Ud(n)),m.isFog?(f.fogNear.value=m.near,f.fogFar.value=m.far):m.isFogExp2&&(f.fogDensity.value=m.density)}function r(f,m,v,A,T){m.isNodeMaterial?m.uniformsNeedUpdate=!1:m.isMeshBasicMaterial?a(f,m):m.isMeshLambertMaterial?(a(f,m),m.envMap&&(f.envMapIntensity.value=m.envMapIntensity)):m.isMeshToonMaterial?(a(f,m),u(f,m)):m.isMeshPhongMaterial?(a(f,m),d(f,m),m.envMap&&(f.envMapIntensity.value=m.envMapIntensity)):m.isMeshStandardMaterial?(a(f,m),h(f,m),m.isMeshPhysicalMaterial&&p(f,m,T)):m.isMeshMatcapMaterial?(a(f,m),x(f,m)):m.isMeshDepthMaterial?a(f,m):m.isMeshDistanceMaterial?(a(f,m),y(f,m)):m.isMeshNormalMaterial?a(f,m):m.isLineBasicMaterial?(s(f,m),m.isLineDashedMaterial&&o(f,m)):m.isPointsMaterial?l(f,m,v,A):m.isSpriteMaterial?c(f,m):m.isShadowMaterial?(f.color.value.copy(m.color),f.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function a(f,m){f.opacity.value=m.opacity,m.color&&f.diffuse.value.copy(m.color),m.emissive&&f.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(f.map.value=m.map,t(m.map,f.mapTransform)),m.alphaMap&&(f.alphaMap.value=m.alphaMap,t(m.alphaMap,f.alphaMapTransform)),m.bumpMap&&(f.bumpMap.value=m.bumpMap,t(m.bumpMap,f.bumpMapTransform),f.bumpScale.value=m.bumpScale,m.side===tn&&(f.bumpScale.value*=-1)),m.normalMap&&(f.normalMap.value=m.normalMap,t(m.normalMap,f.normalMapTransform),f.normalScale.value.copy(m.normalScale),m.side===tn&&f.normalScale.value.negate()),m.displacementMap&&(f.displacementMap.value=m.displacementMap,t(m.displacementMap,f.displacementMapTransform),f.displacementScale.value=m.displacementScale,f.displacementBias.value=m.displacementBias),m.emissiveMap&&(f.emissiveMap.value=m.emissiveMap,t(m.emissiveMap,f.emissiveMapTransform)),m.specularMap&&(f.specularMap.value=m.specularMap,t(m.specularMap,f.specularMapTransform)),m.alphaTest>0&&(f.alphaTest.value=m.alphaTest);let v=e.get(m),A=v.envMap,T=v.envMapRotation;A&&(f.envMap.value=A,f.envMapRotation.value.setFromMatrix4(S1.makeRotationFromEuler(T)).transpose(),A.isCubeTexture&&A.isRenderTargetTexture===!1&&f.envMapRotation.value.premultiply(Kf),f.reflectivity.value=m.reflectivity,f.ior.value=m.ior,f.refractionRatio.value=m.refractionRatio),m.lightMap&&(f.lightMap.value=m.lightMap,f.lightMapIntensity.value=m.lightMapIntensity,t(m.lightMap,f.lightMapTransform)),m.aoMap&&(f.aoMap.value=m.aoMap,f.aoMapIntensity.value=m.aoMapIntensity,t(m.aoMap,f.aoMapTransform))}function s(f,m){f.diffuse.value.copy(m.color),f.opacity.value=m.opacity,m.map&&(f.map.value=m.map,t(m.map,f.mapTransform))}function o(f,m){f.dashSize.value=m.dashSize,f.totalSize.value=m.dashSize+m.gapSize,f.scale.value=m.scale}function l(f,m,v,A){f.diffuse.value.copy(m.color),f.opacity.value=m.opacity,f.size.value=m.size*v,f.scale.value=A*.5,m.map&&(f.map.value=m.map,t(m.map,f.uvTransform)),m.alphaMap&&(f.alphaMap.value=m.alphaMap,t(m.alphaMap,f.alphaMapTransform)),m.alphaTest>0&&(f.alphaTest.value=m.alphaTest)}function c(f,m){f.diffuse.value.copy(m.color),f.opacity.value=m.opacity,f.rotation.value=m.rotation,m.map&&(f.map.value=m.map,t(m.map,f.mapTransform)),m.alphaMap&&(f.alphaMap.value=m.alphaMap,t(m.alphaMap,f.alphaMapTransform)),m.alphaTest>0&&(f.alphaTest.value=m.alphaTest)}function d(f,m){f.specular.value.copy(m.specular),f.shininess.value=Math.max(m.shininess,1e-4)}function u(f,m){m.gradientMap&&(f.gradientMap.value=m.gradientMap)}function h(f,m){f.metalness.value=m.metalness,m.metalnessMap&&(f.metalnessMap.value=m.metalnessMap,t(m.metalnessMap,f.metalnessMapTransform)),f.roughness.value=m.roughness,m.roughnessMap&&(f.roughnessMap.value=m.roughnessMap,t(m.roughnessMap,f.roughnessMapTransform)),m.envMap&&(f.envMapIntensity.value=m.envMapIntensity)}function p(f,m,v){f.ior.value=m.ior,m.diffuseRoughness>0&&(f.diffuseRoughness.value=m.diffuseRoughness,m.diffuseRoughnessMap&&(f.diffuseRoughnessMap.value=m.diffuseRoughnessMap,t(m.diffuseRoughnessMap,f.diffuseRoughnessMapTransform))),m.sheen>0&&(f.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),f.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(f.sheenColorMap.value=m.sheenColorMap,t(m.sheenColorMap,f.sheenColorMapTransform)),m.sheenRoughnessMap&&(f.sheenRoughnessMap.value=m.sheenRoughnessMap,t(m.sheenRoughnessMap,f.sheenRoughnessMapTransform))),m.clearcoat>0&&(f.clearcoat.value=m.clearcoat,f.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(f.clearcoatMap.value=m.clearcoatMap,t(m.clearcoatMap,f.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(f.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,t(m.clearcoatRoughnessMap,f.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(f.clearcoatNormalMap.value=m.clearcoatNormalMap,t(m.clearcoatNormalMap,f.clearcoatNormalMapTransform),f.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===tn&&f.clearcoatNormalScale.value.negate())),m.dispersion>0&&(f.dispersion.value=m.dispersion),m.retroreflectivity>0&&(f.retroreflectivity.value=m.retroreflectivity),m.iridescence>0&&(f.iridescence.value=m.iridescence,f.iridescenceIOR.value=m.iridescenceIOR,f.iridescenceThicknessMinimum.value=m.iridescenceThicknessMinimum,f.iridescenceThicknessMaximum.value=m.iridescenceThicknessMaximum,m.iridescenceMap&&(f.iridescenceMap.value=m.iridescenceMap,t(m.iridescenceMap,f.iridescenceMapTransform)),m.iridescenceThicknessMap&&(f.iridescenceThicknessMap.value=m.iridescenceThicknessMap,t(m.iridescenceThicknessMap,f.iridescenceThicknessMapTransform))),m.transmission>0&&(f.transmission.value=m.transmission,f.transmissionSamplerMap.value=v.texture,f.transmissionSamplerSize.value.set(v.width,v.height),m.transmissionMap&&(f.transmissionMap.value=m.transmissionMap,t(m.transmissionMap,f.transmissionMapTransform)),f.thickness.value=m.thickness,m.thicknessMap&&(f.thicknessMap.value=m.thicknessMap,t(m.thicknessMap,f.thicknessMapTransform)),f.attenuationDistance.value=m.attenuationDistance,f.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(f.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(f.anisotropyMap.value=m.anisotropyMap,t(m.anisotropyMap,f.anisotropyMapTransform))),f.specularIntensity.value=m.specularIntensity,f.specularColor.value.copy(m.specularColor),m.specularColorMap&&(f.specularColorMap.value=m.specularColorMap,t(m.specularColorMap,f.specularColorMapTransform)),m.specularIntensityMap&&(f.specularIntensityMap.value=m.specularIntensityMap,t(m.specularIntensityMap,f.specularIntensityMapTransform))}function x(f,m){m.matcap&&(f.matcap.value=m.matcap)}function y(f,m){let v=e.get(m).light;f.referencePosition.value.setFromMatrixPosition(v.matrixWorld),f.nearDistance.value=v.shadow.camera.near,f.farDistance.value=v.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:r}}function k1(n,e,t,i){let r={},a={};function s(v,A){let T=A.program;i.uniformBlockBinding(v,T,r[v.id])}function o(v,A){let T=r[v.id];T===void 0&&(x(v),T=l(v),r[v.id]=T,v.addEventListener("dispose",f));let S=A.program;i.updateUBOMapping(v,S);let M=e.render.frame;a[v.id]!==M&&(c(v),a[v.id]=M)}function l(v){let A=n.createBuffer(),T=v.__size,S=v.usage;return n.bindBuffer(n.UNIFORM_BUFFER,A),n.bufferData(n.UNIFORM_BUFFER,T,S),n.bindBuffer(n.UNIFORM_BUFFER,null),A}function c(v){let A=r[v.id],T=v.uniforms,S=v.__cache;n.bindBuffer(n.UNIFORM_BUFFER,A);for(let M=0,g=T.length;M<g;M++){let _=T[M];if(Array.isArray(_))for(let U=0,I=_.length;U<I;U++)d(_[U],M,U,S);else d(_,M,0,S)}n.bindBuffer(n.UNIFORM_BUFFER,null)}function d(v,A,T,S){if(h(v,A,T,S)===!0){let M=v.__offset,g=v.value;if(Array.isArray(g)){let _=0;for(let U=0;U<g.length;U++){let I=g[U],z=y(I,!0);u(I,v.__data,_),_+=z.storage/Float32Array.BYTES_PER_ELEMENT}}else u(g,v.__data,0);n.bufferSubData(n.UNIFORM_BUFFER,M,v.__data)}}function u(v,A,T){typeof v=="number"||typeof v=="boolean"?A[T]=v:v.isMatrix3?(A[T]=v.elements[0],A[T+1]=v.elements[1],A[T+2]=v.elements[2],A[T+3]=0,A[T+4]=v.elements[3],A[T+5]=v.elements[4],A[T+6]=v.elements[5],A[T+7]=0,A[T+8]=v.elements[6],A[T+9]=v.elements[7],A[T+10]=v.elements[8],A[T+11]=0):ArrayBuffer.isView(v)?A.set(v.subarray(0,A.length-T),T):v.toArray(A,T)}function h(v,A,T,S){let M=v.value,g=A+"_"+T;if(Array.isArray(M)){S[g]===void 0&&(S[g]=[]);let _=S[g],U=!1;for(let I=0;I<M.length;I++)p(M[I],_,I)===!0&&(U=!0);return U}return p(M,S,g)}function p(v,A,T){if(A[T]===void 0)return typeof v=="number"||typeof v=="boolean"?A[T]=v:ArrayBuffer.isView(v)?A[T]=v.slice():A[T]=v.clone(),!0;{let S=A[T];if(typeof v=="number"||typeof v=="boolean"){if(S!==v)return A[T]=v,!0}else{if(ArrayBuffer.isView(v))return!0;if(S.equals(v)===!1)return S.copy(v),!0}}return!1}function x(v){let A=v.uniforms,T=0,S=16;for(let g=0,_=A.length;g<_;g++){let U=Array.isArray(A[g])?A[g]:[A[g]];for(let I=0,z=U.length;I<z;I++){let X=U[I],F=Array.isArray(X.value)?X.value:[X.value],j=Array.isArray(A[g])||Array.isArray(X.value),Y=T;for(let D=0,Z=F.length;D<Z;D++){let O=F[D],$=y(O,j),pe=T%S,_e=pe%$.boundary,Ie=pe+_e;T+=_e,Ie!==0&&S-Ie<$.storage&&(T+=S-Ie),D===0&&(Y=T),T+=$.storage}let H=X.type==="int"?Int32Array:X.type==="uint"?Uint32Array:Float32Array;X.__data=new H((T-Y)/Float32Array.BYTES_PER_ELEMENT),X.__offset=Y}}let M=T%S;return M>0&&(T+=S-M),v.__size=T,v.__cache={},this}function y(v,A){let T={boundary:0,storage:0};return typeof v=="number"||typeof v=="boolean"?(T.boundary=4,T.storage=4):v.isVector2?(T.boundary=8,T.storage=8):v.isVector3||v.isColor?(T.boundary=16,T.storage=12):v.isVector4?(T.boundary=16,T.storage=16):v.isMatrix3?(T.boundary=16,T.storage=48):v.isMatrix4?(T.boundary=16,T.storage=64):v.isTexture?et("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(v)?(T.boundary=16,T.storage=v.byteLength):et("WebGLRenderer: Unsupported uniform value type.",v),A===!0&&(T.boundary=16,T.storage=Math.ceil(T.storage/16)*16),T}function f(v){let A=v.target;A.removeEventListener("dispose",f),n.deleteBuffer(r[A.id]),delete r[A.id],delete a[A.id]}function m(){for(let v in r)n.deleteBuffer(r[v]);r={},a={}}return{bind:s,update:o,dispose:m}}var T1=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),Jn=null;function A1(){return Jn===null&&(Jn=new Aa(T1,16,16,Ni,Ln),Jn.name="DFG_LUT",Jn.minFilter=Kt,Jn.magFilter=Kt,Jn.wrapS=Vn,Jn.wrapT=Vn,Jn.generateMipmaps=!1,Jn.needsUpdate=!0),Jn}var Dl=class{constructor(e={}){let{canvas:t=hf(),context:i=null,depth:r=!0,stencil:a=!1,alpha:s=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:d="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:h=!1,outputBufferType:p=sn}=e;this.isWebGLRenderer=!0;let x;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");x=i.getContextAttributes().alpha}else x=s;let y=p,f=new Set([Jo,Zo,jo]),m=new Set([sn,Pn,Gr,tr,qo,$o]),v=new Uint32Array(4),A=new Int32Array(4),T={textures:[],min:[],max:[],resolution:[],intensity:[]},S=null,M=null,g=[],_=[],U=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=jn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let I=this,z=!1,X=null,F=null,j=null,Y=null;this._outputColorSpace=Jt;let H=0,D=0,Z=null,O=-1,$=null,pe=new Et,_e=new Et,Ie=null,K=new st(0),we=0,be=t.width,Q=t.height,ne=1,Me=null,ee=null,ae=new Et(0,0,be,Q),xe=new Et(0,0,be,Q),ce=!1,he=new Ei,Le=new To,Ee=!1,Te=!1,ue=new vt,V=new re,fe=new Et,W={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},me=!1;function ke(){return Z===null?ne:1}let R=i;function Ge(k,q){return t.getContext(k,q)}let Xe,ze,ye,tt,Pe,qe,E,b,N,ie,se,Se,Ae,w,P,J,de,C,te,ve,Re,Ue,Be;try{let k={alpha:!0,depth:r,stencil:a,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:d,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"188"}`),t.addEventListener("webglcontextlost",ot,!1),t.addEventListener("webglcontextrestored",Ze,!1),t.addEventListener("webglcontextcreationerror",He,!1),R===null){let q="webgl2";if(R=Ge(q,k),R===null)throw Ge(q)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}nt()}catch(k){throw t.removeEventListener("webglcontextlost",ot,!1),t.removeEventListener("webglcontextrestored",Ze,!1),t.removeEventListener("webglcontextcreationerror",He,!1),Qe("WebGLRenderer: "+k.message),k}function nt(){Xe=new Oy(R),Xe.init(),Re=new v1(R,Xe),ze=new Ay(R,Xe,e,Re),ye=new b1(R,Xe),ze.reversedDepthBuffer&&h&&ye.buffers.depth.setReversed(!0),F=R.createFramebuffer(),j=R.createFramebuffer(),Y=R.createFramebuffer(),tt=new Hy(R),Pe=new r1,qe=new y1(R,Xe,ye,Pe,ze,Re,tt),E=new Fy(I),b=new z0(R),Ue=new ky(R,b),N=new By(R,b,tt,Ue),ie=new Gy(R,N,b,Ue,tt),C=new Vy(R,ze,qe),P=new Ey(Pe),se=new i1(I,E,Xe,ze,Ue,P),Se=new M1(I,Pe),Ae=new s1,w=new u1(Xe),de=new My(I,E,ye,ie,x,l),J=new x1(I,ie,ze),Be=new k1(R,tt,ze,ye),te=new Ty(R,Xe,tt),ve=new zy(R,Xe,tt),tt.programs=se.programs,I.capabilities=ze,I.extensions=Xe,I.properties=Pe,I.renderLists=Ae,I.shadowMap=J,I.state=ye,I.info=tt}y!==sn&&(U=new Xy(y,t.width,t.height,o,r,a));let Ce=new Zd(I,R);this.xr=Ce,this.getContext=function(){return R},this.getContextAttributes=function(){return R.getContextAttributes()},this.forceContextLoss=function(){let k=Xe.get("WEBGL_lose_context");k&&k.loseContext()},this.forceContextRestore=function(){let k=Xe.get("WEBGL_lose_context");k&&k.restoreContext()},this.getPixelRatio=function(){return ne},this.setPixelRatio=function(k){k===void 0||k===ne||(ne=k,this.setSize(be,Q,!1))},this.getSize=function(k){return k.set(be,Q)},this.setSize=function(k,q,ge=!0){if(Ce.isPresenting){et("WebGLRenderer: Can't change size while VR device is presenting.");return}be=k,Q=q,t.width=Math.floor(k*ne),t.height=Math.floor(q*ne),ge===!0&&(t.style.width=k+"px",t.style.height=q+"px"),U!==null&&U.setSize(t.width,t.height),this.setViewport(0,0,k,q)},this.getDrawingBufferSize=function(k){return k.set(be*ne,Q*ne).floor()},this.setDrawingBufferSize=function(k,q,ge){be=k,Q=q,ne=ge,t.width=Math.floor(k*ge),t.height=Math.floor(q*ge),U!==null&&U.setSize(t.width,t.height),this.setViewport(0,0,k,q)},this.setEffects=function(k){if(y===sn){Qe("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(k){for(let q=0;q<k.length;q++)if(k[q].isOutputPass===!0){et("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}U.setEffects(k||[])},this.getCurrentViewport=function(k){return k.copy(pe)},this.getViewport=function(k){return k.copy(ae)},this.setViewport=function(k,q,ge,oe){k.isVector4?ae.set(k.x,k.y,k.z,k.w):ae.set(k,q,ge,oe),ye.viewport(pe.copy(ae).multiplyScalar(ke()).round())},this.getScissor=function(k){return k.copy(xe)},this.setScissor=function(k,q,ge,oe){k.isVector4?xe.set(k.x,k.y,k.z,k.w):xe.set(k,q,ge,oe),ye.scissor(_e.copy(xe).multiplyScalar(ke()).round())},this.getScissorTest=function(){return ce},this.setScissorTest=function(k){ye.setScissorTest(ce=k)},this.setOpaqueSort=function(k){Me=k},this.setTransparentSort=function(k){ee=k},this.getClearColor=function(k){return k.copy(de.getClearColor())},this.setClearColor=function(){de.setClearColor(...arguments)},this.getClearAlpha=function(){return de.getClearAlpha()},this.setClearAlpha=function(){de.setClearAlpha(...arguments)},this.clear=function(k=!0,q=!0,ge=!0){let oe=0;if(k){let le=!1;if(Z!==null){let Fe=Z.texture.format;le=f.has(Fe)}if(le){let Fe=Z.texture.type,$e=m.has(Fe),Oe=de.getClearColor(),We=de.getClearAlpha(),Ke=Oe.r,it=Oe.g,ft=Oe.b;$e?(v[0]=Ke,v[1]=it,v[2]=ft,v[3]=We,R.clearBufferuiv(R.COLOR,0,v)):(A[0]=Ke,A[1]=it,A[2]=ft,A[3]=We,R.clearBufferiv(R.COLOR,0,A))}else oe|=R.COLOR_BUFFER_BIT}q&&(oe|=R.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),ge&&(oe|=R.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),oe!==0&&R.clear(oe)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(k){k.setRenderer(this),X=k},this.dispose=function(){t.removeEventListener("webglcontextlost",ot,!1),t.removeEventListener("webglcontextrestored",Ze,!1),t.removeEventListener("webglcontextcreationerror",He,!1),U!==null&&U.dispose(),de.dispose(),Ae.dispose(),w.dispose(),qe.dispose(),Pe.dispose(),E.dispose(),ie.dispose(),N.dispose(),Ue.dispose(),Be.dispose(),se.dispose(),Ce.dispose(),Ce.removeEventListener("sessionstart",Kd),Ce.removeEventListener("sessionend",Qd),Di.stop()};function ot(k){k.preventDefault(),Pd("WebGLRenderer: Context Lost."),z=!0}function Ze(){Pd("WebGLRenderer: Context Restored."),z=!1;let k=tt.autoReset,q=J.enabled,ge=J.autoUpdate,oe=J.needsUpdate,le=J.type;nt(),tt.autoReset=k,J.enabled=q,J.autoUpdate=ge,J.needsUpdate=oe,J.type=le}function He(k){Qe("WebGLRenderer: A WebGL context could not be created. Reason: ",k.statusMessage)}function lt(k){let q=k.target;q.removeEventListener("dispose",lt),Ut(q)}function Ut(k){Mn(k),Pe.remove(k)}function Mn(k){let q=Pe.get(k).programs;q!==void 0&&(q.forEach(function(ge){se.releaseProgram(ge)}),(k.isShaderMaterial||k.isNodeMaterial)&&se.releaseShaderCache(k))}this.renderBufferDirect=function(k,q,ge,oe,le,Fe){q===null&&(q=W);let $e=le.isMesh&&le.matrixWorld.determinantAffine()<0,Oe=sm(k,q,ge,oe,le);ye.setMaterial(oe,$e);let We=ge.index,Ke=1;if(oe.wireframe===!0){if(We=N.getWireframeAttribute(ge),We===void 0)return;Ke=2}let it=ge.drawRange,ft=ge.attributes.position,je=it.start*Ke,ut=(it.start+it.count)*Ke;Fe!==null&&(je=Math.max(je,Fe.start*Ke),ut=Math.min(ut,(Fe.start+Fe.count)*Ke)),We!==null?(je=Math.max(je,0),ut=Math.min(ut,We.count)):ft!=null&&(je=Math.max(je,0),ut=Math.min(ut,ft.count));let Lt=ut-je;if(Lt<0||Lt===1/0)return;Ue.setup(le,oe,Oe,ge,We);let At,kt=te;if(We!==null&&(At=b.get(We),kt=ve,kt.setIndex(At)),le.isMesh)oe.wireframe===!0?(ye.setLineWidth(oe.wireframeLinewidth*ke()),kt.setMode(R.LINES)):kt.setMode(R.TRIANGLES);else if(le.isLine){let Xt=oe.linewidth;Xt===void 0&&(Xt=1),ye.setLineWidth(Xt*ke()),le.isLineSegments?kt.setMode(R.LINES):le.isLineLoop?kt.setMode(R.LINE_LOOP):kt.setMode(R.LINE_STRIP)}else le.isPoints?kt.setMode(R.POINTS):le.isSprite&&kt.setMode(R.TRIANGLES);if(le.isBatchedMesh)if(Xe.get("WEBGL_multi_draw"))kt.renderMultiDraw(le._multiDrawStarts,le._multiDrawCounts,le._multiDrawCount);else{let Xt=le._multiDrawStarts,Ye=le._multiDrawCounts,Zt=le._multiDrawCount,_t=We?b.get(We).bytesPerElement:1,Ui=Pe.get(oe).currentProgram.getUniforms();for(let qt=0;qt<Zt;qt++)Ui.setValue(R,"_gl_DrawID",qt),kt.render(Xt[qt]/_t,Ye[qt])}else if(le.isInstancedMesh)kt.renderInstances(je,Lt,le.count);else if(ge.isInstancedBufferGeometry){let Xt=ge._maxInstanceCount!==void 0?ge._maxInstanceCount:1/0,Ye=Math.min(ge.instanceCount,Xt);kt.renderInstances(je,Lt,Ye)}else kt.render(je,Lt)};function Jd(k,q,ge,oe){X!==null&&k.isNodeMaterial&&X.setObject(oe,k),Ee===!0&&P.setState(k,ge,!1),k.transparent===!0&&k.side===an&&k.forceSinglePass===!1?(k.side=tn,k.needsUpdate=!0,Yr(k,q,oe),k.side=Pi,k.needsUpdate=!0,Yr(k,q,oe),k.side=an):Yr(k,q,oe)}this.compile=function(k,q,ge=null){ge===null&&(ge=k),X!==null&&X.renderStart(k,q,ge),M=w.get(ge),M.init(q),_.push(M),ge.traverseVisible(function(le){le.isLight&&le.layers.test(q.layers)&&(M.pushLight(le),le.castShadow&&M.pushShadow(le))}),k!==ge&&k.traverseVisible(function(le){le.isLight&&le.layers.test(q.layers)&&(M.pushLight(le),le.castShadow&&M.pushShadow(le))}),M.setupLights(),X!==null&&X.updateLights(M.state.lightsArray),Te=this.localClippingEnabled,Ee=P.init(this.clippingPlanes,Te),Ee===!0&&P.setGlobalState(this.clippingPlanes,q),X!==null&&J.render(M.state.shadowsArray,ge,q);let oe=new Set;return k.traverse(function(le){if(!(le.isMesh||le.isPoints||le.isLine||le.isSprite))return;let Fe=le.material;if(Fe)if(Array.isArray(Fe))for(let $e=0;$e<Fe.length;$e++){let Oe=Fe[$e];Jd(Oe,ge,q,le),oe.add(Oe)}else Jd(Fe,ge,q,le),oe.add(Fe)}),M=_.pop(),X!==null&&X.renderEnd(),oe},this.compileAsync=function(k,q,ge=null){let oe=this.compile(k,q,ge);return new Promise(le=>{function Fe(){if(oe.forEach(function($e){let We=Pe.get($e).currentProgram;(We===void 0||We.isReady())&&oe.delete($e)}),oe.size===0){le(k);return}setTimeout(Fe,10)}Xe.get("KHR_parallel_shader_compile")!==null?Fe():setTimeout(Fe,10)})};let Ol=null;function rm(k){Ol&&Ol(k)}function Kd(){Di.stop()}function Qd(){Di.start()}let Di=new Vf;Di.setAnimationLoop(rm),typeof self<"u"&&Di.setContext(self),this.setAnimationLoop=function(k){Ol=k,Ce.setAnimationLoop(k),k===null?Di.stop():Di.start()},Ce.addEventListener("sessionstart",Kd),Ce.addEventListener("sessionend",Qd),this.render=function(k,q){if(q!==void 0&&q.isCamera!==!0){Qe("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(z===!0)return;X!==null&&X.renderStart(k,q);let ge=Ce.enabled===!0&&Ce.isPresenting===!0,oe=U!==null&&(Z===null||ge)&&U.begin(I,Z);if(k.matrixWorldAutoUpdate===!0&&k.updateMatrixWorld(),q.parent===null&&q.matrixWorldAutoUpdate===!0&&q.updateMatrixWorld(),Ce.enabled===!0&&Ce.isPresenting===!0&&(U===null||U.isCompositing()===!1)&&(Ce.cameraAutoUpdate===!0&&Ce.updateCamera(q),q=Ce.getCamera()),k.isScene===!0&&k.onBeforeRender(I,k,q,Z),M=w.get(k,_.length),M.init(q),M.state.textureUnits=qe.getTextureUnits(),_.push(M),ue.multiplyMatrices(q.projectionMatrix,q.matrixWorldInverse),q.isArrayCamera?Le.setFromArrayCamera(q):he.setFromProjectionMatrix(ue,Sn,q.reversedDepth),Te=this.localClippingEnabled,Ee=P.init(this.clippingPlanes,Te),S=Ae.get(k,g.length),S.init(),g.push(S),this.info.render.frame++,Ce.enabled===!0&&Ce.isPresenting===!0){let $e=I.xr.getDepthSensingMesh();$e!==null&&Bl($e,q,-1/0,I.sortObjects)}Bl(k,q,0,I.sortObjects),S.finish(),X!==null&&X.updateLights(M.state.lightsArray),I.sortObjects===!0&&S.sort(Me,ee),me=Ce.enabled===!1||Ce.isPresenting===!1||Ce.hasDepthSensing()===!1,me&&de.addToRenderList(S,k),this.info.autoReset===!0&&this.info.reset(),Ee===!0&&P.beginShadows();let le=M.state.shadowsArray;if(J.render(le,k,q),Ee===!0&&P.endShadows(),(oe&&U.hasRenderPass())===!1){let $e=S.opaque,Oe=S.transmissive;if(M.setupLights(),q.isArrayCamera){let We=q.cameras;if(Oe.length>0)for(let Ke=0,it=We.length;Ke<it;Ke++){let ft=We[Ke];th($e,Oe,k,ft)}me&&de.render(k);for(let Ke=0,it=We.length;Ke<it;Ke++){let ft=We[Ke];eh(S,k,ft,ft.viewport)}}else Oe.length>0&&th($e,Oe,k,q),me&&de.render(k),eh(S,k,q)}Z!==null&&D===0&&(qe.updateMultisampleRenderTarget(Z),qe.updateRenderTargetMipmap(Z)),oe&&U.end(I),k.isScene===!0&&k.onAfterRender(I,k,q),Ue.resetDefaultState(),O=-1,$=null,_.pop(),_.length>0?(M=_[_.length-1],qe.setTextureUnits(M.state.textureUnits),Ee===!0&&P.setGlobalState(I.clippingPlanes,M.state.camera)):M=null,g.pop(),g.length>0?S=g[g.length-1]:S=null,X!==null&&X.renderEnd()};function Bl(k,q,ge,oe){if(k.visible===!1)return;if(k.layers.test(q.layers)){if(k.isGroup)ge=k.renderOrder;else if(k.isLOD)k.autoUpdate===!0&&k.update(q);else if(k.isLight)M.pushLight(k),k.castShadow&&M.pushShadow(k);else if(k.isSprite){let $e=q.isArrayCamera?Le:he;if(!k.frustumCulled||k.intersectsFrustum($e)){oe&&fe.setFromMatrixPosition(k.matrixWorld).applyMatrix4(ue);let Oe=ie.update(k),We=k.material;We.visible&&S.push(k,Oe,We,ge,fe.z,null,q)}}else if(k.isMesh||k.isLine||k.isPoints){let $e=q.isArrayCamera?Le:he;if(!k.frustumCulled||k.intersectsFrustum($e)){let Oe=ie.update(k),We=k.material;if(oe&&(k.boundingSphere!==void 0?(k.boundingSphere===null&&k.computeBoundingSphere(),fe.copy(k.boundingSphere.center)):(Oe.boundingSphere===null&&Oe.computeBoundingSphere(),fe.copy(Oe.boundingSphere.center)),fe.applyMatrix4(k.matrixWorld).applyMatrix4(ue)),Array.isArray(We)){let Ke=Oe.groups;for(let it=0,ft=Ke.length;it<ft;it++){let je=Ke[it],ut=We[je.materialIndex];ut&&ut.visible&&S.push(k,Oe,ut,ge,fe.z,je,q)}}else We.visible&&S.push(k,Oe,We,ge,fe.z,null,q)}}}let Fe=k.children;for(let $e=0,Oe=Fe.length;$e<Oe;$e++)Bl(Fe[$e],q,ge,oe)}function eh(k,q,ge,oe){let{opaque:le,transmissive:Fe,transparent:$e}=k;M.setupLightsView(ge),Ee===!0&&P.setGlobalState(I.clippingPlanes,ge),oe&&ye.viewport(pe.copy(oe)),le.length>0&&ss(le,q,ge),Fe.length>0&&ss(Fe,q,ge),$e.length>0&&ss($e,q,ge),ye.buffers.depth.setTest(!0),ye.buffers.depth.setMask(!0),ye.buffers.color.setMask(!0),ye.setPolygonOffset(!1)}function th(k,q,ge,oe){if((ge.isScene===!0?ge.overrideMaterial:null)!==null)return;if(M.state.transmissionRenderTarget[oe.id]===void 0){let je=Xe.has("EXT_color_buffer_half_float")||Xe.has("EXT_color_buffer_float");M.state.transmissionRenderTarget[oe.id]=new hn(1,1,{generateMipmaps:!0,type:je?Ln:sn,minFilter:er,samples:Math.max(4,ze.samples),stencilBuffer:a,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:mt.workingColorSpace})}let Fe=M.state.transmissionRenderTarget[oe.id],$e=oe.viewport||pe;Fe.setSize($e.z*I.transmissionResolutionScale,$e.w*I.transmissionResolutionScale);let Oe=I.getRenderTarget(),We=I.getActiveCubeFace(),Ke=I.getActiveMipmapLevel();I.setRenderTarget(Fe),I.getClearColor(K),we=I.getClearAlpha(),we<1&&I.setClearColor(16777215,.5),I.clear(),me&&de.render(ge);let it=I.toneMapping;I.toneMapping=jn;let ft=oe.viewport;if(oe.viewport!==void 0&&(oe.viewport=void 0),M.setupLightsView(oe),Ee===!0&&P.setGlobalState(I.clippingPlanes,oe),ss(k,ge,oe),qe.updateMultisampleRenderTarget(Fe),qe.updateRenderTargetMipmap(Fe),Xe.has("WEBGL_multisampled_render_to_texture")===!1){let je=!1;for(let ut=0,Lt=q.length;ut<Lt;ut++){let At=q[ut],{object:kt,geometry:Xt,material:Ye,group:Zt}=At;if(Ye.side===an&&kt.layers.test(oe.layers)){let _t=Ye.side;Ye.side=tn,Ye.needsUpdate=!0,nh(kt,ge,oe,Xt,Ye,Zt),Ye.side=_t,Ye.needsUpdate=!0,je=!0}}je===!0&&(qe.updateMultisampleRenderTarget(Fe),qe.updateRenderTargetMipmap(Fe))}I.setRenderTarget(Oe,We,Ke),I.setClearColor(K,we),ft!==void 0&&(oe.viewport=ft),I.toneMapping=it}function ss(k,q,ge){let oe=q.isScene===!0?q.overrideMaterial:null;for(let le=0,Fe=k.length;le<Fe;le++){let $e=k[le],{object:Oe,geometry:We,group:Ke}=$e,it=$e.material;it.allowOverride===!0&&oe!==null&&(it=oe),Oe.layers.test(ge.layers)&&nh(Oe,q,ge,We,it,Ke)}}function nh(k,q,ge,oe,le,Fe){X!==null&&le.isNodeMaterial&&X.setObject(k,le),k.onBeforeRender(I,q,ge,oe,le,Fe),k.modelViewMatrix.multiplyMatrices(ge.matrixWorldInverse,k.matrixWorld),k.normalMatrix.getNormalMatrix(k.modelViewMatrix),le.onBeforeRender(I,q,ge,oe,k,Fe),le.transparent===!0&&le.side===an&&le.forceSinglePass===!1?(le.side=tn,le.needsUpdate=!0,I.renderBufferDirect(ge,q,oe,le,k,Fe),le.side=Pi,le.needsUpdate=!0,I.renderBufferDirect(ge,q,oe,le,k,Fe),le.side=an):I.renderBufferDirect(ge,q,oe,le,k,Fe),k.onAfterRender(I,q,ge,oe,le,Fe)}function ih(k){let q=0;for(let ge of k)ge.texture!==null&&q++;return q}function Yr(k,q,ge){q.isScene!==!0&&(q=W);let oe=Pe.get(k),le=M.state.lights,Fe=M.state.shadowsArray,$e=le.state.version,Oe=se.getParameters(k,le.state,Fe,q,ge,M.state.lightProbeGridArray),We=se.getProgramCacheKey(Oe),Ke=oe.programs;oe.environment=k.isMeshStandardMaterial||k.isMeshLambertMaterial||k.isMeshPhongMaterial?q.environment:null,oe.fog=q.fog;let it=k.isMeshStandardMaterial||k.isMeshLambertMaterial&&!k.envMap||k.isMeshPhongMaterial&&!k.envMap;oe.envMap=E.get(k.envMap||oe.environment,it),oe.envMapRotation=oe.environment!==null&&k.envMap===null?q.environmentRotation:k.envMapRotation,Ke===void 0&&(k.addEventListener("dispose",lt),Ke=new Map,oe.programs=Ke,oe.programVariants=new Map);let ft=Ke.get(We);if(ft!==void 0){if(oe.currentProgram===ft&&oe.lightsStateVersion===$e)return ah(k,Oe),ft}else Oe.uniforms=se.getUniforms(k),X!==null&&k.isNodeMaterial&&X.build(k,ge,Oe),k.onBeforeCompile(Oe,I),ft=se.acquireProgram(Oe,We),Ke.set(We,ft),oe.uniforms=Oe.uniforms;let je=oe.uniforms;return(!k.isShaderMaterial&&!k.isRawShaderMaterial||k.clipping===!0)&&(je.clippingPlanes=P.uniform),ah(k,Oe),oe.needsLights=lm(k),oe.lightsStateVersion=$e,oe.needsLights&&(je.ambientLightColor.value=le.state.ambient,je.sunLights.value=le.state.sun,je.sunLightShadows.value=le.state.sunShadow,je.directionalLights.value=le.state.directional,je.directionalLightShadows.value=le.state.directionalShadow,je.spotLights.value=le.state.spot,je.spotLightShadows.value=le.state.spotShadow,je.rectAreaLights.value=le.state.rectArea,je.ltc_1.value=le.state.rectAreaLTC1,je.ltc_2.value=le.state.rectAreaLTC2,je.pointLights.value=le.state.point,je.pointLightShadows.value=le.state.pointShadow,je.hemisphereLights.value=le.state.hemi,je.sunShadowMatrix.value=le.state.sunShadowMatrix,je.sunShadowCascade.value=le.state.sunShadowCascade,je.directionalShadowMatrix.value=le.state.directionalShadowMatrix,je.spotLightMatrix.value=le.state.spotLightMatrix,je.spotLightMap.value=le.state.spotLightMap,je.pointShadowMatrix.value=le.state.pointShadowMatrix),oe.numLightProbeGrids=ih(M.state.lightProbeGridArray),oe.currentProgram=ft,oe.uniformsList=null,ft}function am(k,q,ge,oe,le){let Fe=Pe.get(k),$e=Fe.currentProgram.id+","+oe+","+le,Oe=Fe.programVariants.get($e);return Oe===void 0?(Oe=Yr(k,q,ge),Fe.programVariants.set($e,Oe)):(Fe.currentProgram=Oe,Fe.uniformsList=null,Fe.outputColorSpace=oe,Fe.toneMapping=le),Oe}function rh(k){if(k.uniformsList===null){let q=k.currentProgram.getUniforms();k.uniformsList=Xr.seqWithValue(q.seq,k.uniforms)}return k.uniformsList}function ah(k,q){let ge=Pe.get(k);ge.outputColorSpace=q.outputColorSpace,ge.batching=q.batching,ge.batchingColor=q.batchingColor,ge.instancing=q.instancing,ge.instancingColor=q.instancingColor,ge.instancingMorph=q.instancingMorph,ge.skinning=q.skinning,ge.morphTargets=q.morphTargets,ge.morphNormals=q.morphNormals,ge.morphColors=q.morphColors,ge.morphTargetsCount=q.morphTargetsCount,ge.numClippingPlanes=q.numClippingPlanes,ge.numIntersection=q.numClipIntersection,ge.vertexAlphas=q.vertexAlphas,ge.vertexTangents=q.vertexTangents,ge.toneMapping=q.toneMapping}function sm(k,q,ge,oe,le){q.isScene!==!0&&(q=W),qe.resetTextureUnits();let Fe=q.fog,$e=oe.isMeshStandardMaterial||oe.isMeshLambertMaterial||oe.isMeshPhongMaterial?q.environment:null,Oe=Z===null?I.outputColorSpace:Z.isXRRenderTarget===!0?Z.texture.colorSpace:mt.workingColorSpace,We=oe.isMeshStandardMaterial||oe.isMeshLambertMaterial&&!oe.envMap||oe.isMeshPhongMaterial&&!oe.envMap,Ke=E.get(oe.envMap||$e,We),it=oe.vertexColors===!0&&!!ge.attributes.color&&ge.attributes.color.itemSize===4,ft=!!ge.attributes.tangent&&(!!oe.normalMap||oe.anisotropy>0),je=!!ge.morphAttributes.position,ut=!!ge.morphAttributes.normal,Lt=!!ge.morphAttributes.color,At=jn;oe.toneMapped&&(Z===null||Z.isXRRenderTarget===!0)&&(At=I.toneMapping);let kt=ge.morphAttributes.position||ge.morphAttributes.normal||ge.morphAttributes.color,Xt=kt!==void 0?kt.length:0,Ye=Pe.get(oe),Zt=M.state.lights;if(Ee===!0&&(Te===!0||k!==$)){let Ct=k===$&&oe.id===O;P.setState(oe,k,Ct)}let _t=!1,Ui=!1;oe.version===Ye.__version?Ye.needsLights&&Ye.lightsStateVersion!==Zt.state.version||le.isBatchedMesh&&Ye.batching===!1||!le.isBatchedMesh&&Ye.batching===!0||le.isBatchedMesh&&Ye.batchingColor===!0&&le._colorsTexture===null||le.isBatchedMesh&&Ye.batchingColor===!1&&le._colorsTexture!==null||le.isInstancedMesh&&Ye.instancing===!1||!le.isInstancedMesh&&Ye.instancing===!0||le.isSkinnedMesh&&Ye.skinning===!1||!le.isSkinnedMesh&&Ye.skinning===!0||le.isInstancedMesh&&Ye.instancingColor===!0&&le.instanceColor===null||le.isInstancedMesh&&Ye.instancingColor===!1&&le.instanceColor!==null||le.isInstancedMesh&&Ye.instancingMorph===!0&&le.morphTexture===null||le.isInstancedMesh&&Ye.instancingMorph===!1&&le.morphTexture!==null||Ye.envMap!==Ke||oe.fog===!0&&Ye.fog!==Fe||Ye.numClippingPlanes!==void 0&&(Ye.numClippingPlanes!==P.numPlanes||Ye.numIntersection!==P.numIntersection)||Ye.vertexAlphas!==it||Ye.vertexTangents!==ft||Ye.morphTargets!==je||Ye.morphNormals!==ut||Ye.morphColors!==Lt||Ye.morphTargetsCount!==Xt||Ye.numLightProbeGrids!==ih(M.state.lightProbeGridArray)?_t=!0:(Ye.outputColorSpace!==Oe||Ye.toneMapping!==At)&&(Ui=!0):(_t=!0,Ye.__version=oe.version);let qt=Ye.currentProgram;(_t===!0||Ui===!0)&&(qt=Ui===!0?am(oe,q,le,Oe,At):Yr(oe,q,le),X&&oe.isNodeMaterial&&X.onUpdateProgram(oe,qt,Ye));let os=!1,fi=!1,Fi=!1,xt=qt.getUniforms(),Ht=Ye.uniforms;if(ye.useProgram(qt.program)&&(os=!0,fi=!0,Fi=!0),oe.id!==O&&(O=oe.id,fi=!0),os||$!==k){ye.buffers.depth.getReversed()&&k.reversedDepth!==!0&&(k._reversedDepth=!0,k.updateProjectionMatrix()),xt.setValue(R,"projectionMatrix",k.projectionMatrix),xt.setValue(R,"viewMatrix",k.matrixWorldInverse);let Ot=xt.map.cameraPosition;Ot!==void 0&&Ot.setValue(R,V.setFromMatrixPosition(k.matrixWorld)),ze.logarithmicDepthBuffer&&xt.setValue(R,"logDepthBufFC",2/(Math.log(k.far+1)/Math.LN2)),(oe.isMeshPhongMaterial||oe.isMeshToonMaterial||oe.isMeshLambertMaterial||oe.isMeshBasicMaterial||oe.isMeshStandardMaterial||oe.isShaderMaterial)&&xt.setValue(R,"isOrthographic",k.isOrthographicCamera===!0),$!==k&&($=k,fi=!0,Fi=!0)}if(Ye.needsLights&&(Zt.state.sunShadowMap.length>0&&xt.setValue(R,"sunShadowMap",Zt.state.sunShadowMap,qe),Zt.state.directionalShadowMap.length>0&&xt.setValue(R,"directionalShadowMap",Zt.state.directionalShadowMap,qe),Zt.state.spotShadowMap.length>0&&xt.setValue(R,"spotShadowMap",Zt.state.spotShadowMap,qe),Zt.state.pointShadowMap.length>0&&xt.setValue(R,"pointShadowMap",Zt.state.pointShadowMap,qe)),le.isSkinnedMesh){xt.setOptional(R,le,"bindMatrix"),xt.setOptional(R,le,"bindMatrixInverse");let Ct=le.skeleton;Ct&&(Ct.boneTexture===null&&Ct.computeBoneTexture(),xt.setValue(R,"boneTexture",Ct.boneTexture,qe))}le.isBatchedMesh&&(xt.setOptional(R,le,"batchingTexture"),xt.setValue(R,"batchingTexture",le._matricesTexture,qe),xt.setOptional(R,le,"batchingIdTexture"),xt.setValue(R,"batchingIdTexture",le._indirectTexture,qe),xt.setOptional(R,le,"batchingColorTexture"),le._colorsTexture!==null&&xt.setValue(R,"batchingColorTexture",le._colorsTexture,qe));let kn=ge.morphAttributes;if((kn.position!==void 0||kn.normal!==void 0||kn.color!==void 0)&&C.update(le,ge,qt),(fi||Ye.receiveShadow!==le.receiveShadow)&&(Ye.receiveShadow=le.receiveShadow,xt.setValue(R,"receiveShadow",le.receiveShadow)),(oe.isMeshStandardMaterial||oe.isMeshLambertMaterial||oe.isMeshPhongMaterial)&&oe.envMap===null&&q.environment!==null&&(Ht.envMapIntensity.value=q.environmentIntensity),Ht.dfgLUT!==void 0&&(Ht.dfgLUT.value=A1()),fi){if(xt.setValue(R,"toneMappingExposure",I.toneMappingExposure),Ye.needsLights&&om(Ht,Fi),Fe&&oe.fog===!0&&Se.refreshFogUniforms(Ht,Fe),Se.refreshMaterialUniforms(Ht,oe,ne,Q,M.state.transmissionRenderTarget[k.id]),Ye.needsLights&&Ye.numLightProbeGrids>0){let Ct=T,Ot=0;for(let Dn of M.state.lightProbeGridArray)Dn.texture!==null&&(Ct.textures[Ot]=Dn.texture,Ct.min[Ot]=Dn.boundingBox.min,Ct.max[Ot]=Dn.boundingBox.max,Ct.resolution[Ot]=Dn.resolution,Ct.intensity[Ot]=Dn.intensity,Ot++);for(let Dn in Ct)Ct[Dn].length=Ot;Ht.probesSH.value=Ct.textures,Ht.probesMin.value=Ct.min,Ht.probesMax.value=Ct.max,Ht.probesResolution.value=Ct.resolution,Ht.probesIntensity.value=Ct.intensity}Xr.upload(R,rh(Ye),Ht,qe)}if(oe.isShaderMaterial&&oe.uniformsNeedUpdate===!0&&(Xr.upload(R,rh(Ye),Ht,qe),oe.uniformsNeedUpdate=!1),oe.isSpriteMaterial&&xt.setValue(R,"center",le.center),xt.setValue(R,"modelViewMatrix",le.modelViewMatrix),xt.setValue(R,"normalMatrix",le.normalMatrix),xt.setValue(R,"modelMatrix",le.matrixWorld),oe.uniformsGroups!==void 0){let Ct=oe.uniformsGroups;for(let Ot=0,Dn=Ct.length;Ot<Dn;Ot++){let oh=Ct[Ot];Be.update(oh,qt),Be.bind(oh,qt)}}return qt}function om(k,q){k.ambientLightColor.needsUpdate=q,k.sunLights.needsUpdate=q,k.sunLightShadows.needsUpdate=q,k.directionalLights.needsUpdate=q,k.directionalLightShadows.needsUpdate=q,k.pointLights.needsUpdate=q,k.pointLightShadows.needsUpdate=q,k.spotLights.needsUpdate=q,k.spotLightShadows.needsUpdate=q,k.rectAreaLights.needsUpdate=q,k.hemisphereLights.needsUpdate=q}function lm(k){return k.isMeshLambertMaterial||k.isMeshToonMaterial||k.isMeshPhongMaterial||k.isMeshStandardMaterial||k.isShadowMaterial||k.isShaderMaterial&&k.lights===!0}this.getActiveCubeFace=function(){return H},this.getActiveMipmapLevel=function(){return D},this.getRenderTarget=function(){return Z},this.setRenderTargetTextures=function(k,q,ge){let oe=Pe.get(k);oe.__autoAllocateDepthBuffer=k.resolveDepthBuffer===!1,oe.__autoAllocateDepthBuffer===!1&&(oe.__useRenderToTexture=!1),Pe.get(k.texture).__webglTexture=q,Pe.get(k.depthTexture).__webglTexture=oe.__autoAllocateDepthBuffer?void 0:ge,oe.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(k,q){let ge=Pe.get(k);ge.__webglFramebuffer=q,ge.__useDefaultFramebuffer=q===void 0},this.setRenderTarget=function(k,q=0,ge=0){Z=k,H=q,D=ge;let oe=null,le=!1,Fe=!1;if(k){let Oe=Pe.get(k);if(Oe.__useDefaultFramebuffer!==void 0){ye.bindFramebuffer(R.FRAMEBUFFER,Oe.__webglFramebuffer),pe.copy(k.viewport),_e.copy(k.scissor),Ie=k.scissorTest,ye.viewport(pe),ye.scissor(_e),ye.setScissorTest(Ie),O=-1;return}else if(Oe.__webglFramebuffer===void 0)qe.setupRenderTarget(k);else if(Oe.__hasExternalTextures)qe.rebindTextures(k,Pe.get(k.texture).__webglTexture,Pe.get(k.depthTexture).__webglTexture);else if(k.depthBuffer){let it=k.depthTexture;if(Oe.__boundDepthTexture!==it){if(it!==null&&Pe.has(it)&&(k.width!==it.image.width||k.height!==it.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");qe.setupDepthRenderbuffer(k)}}let We=k.texture;(We.isData3DTexture||We.isDataArrayTexture||We.isCompressedArrayTexture)&&(Fe=!0);let Ke=Pe.get(k).__webglFramebuffer;k.isWebGLCubeRenderTarget?(Array.isArray(Ke[q])?oe=Ke[q][ge]:oe=Ke[q],le=!0):k.samples>0&&qe.useMultisampledRTT(k)===!1?oe=Pe.get(k).__webglMultisampledFramebuffer:Array.isArray(Ke)?oe=Ke[ge]:oe=Ke,pe.copy(k.viewport),_e.copy(k.scissor),Ie=k.scissorTest}else pe.copy(ae).multiplyScalar(ne).round(),_e.copy(xe).multiplyScalar(ne).round(),Ie=ce;if(ge!==0&&(oe=F),ye.bindFramebuffer(R.FRAMEBUFFER,oe)&&ye.drawBuffers(k,oe),ye.viewport(pe),ye.scissor(_e),ye.setScissorTest(Ie),le){let Oe=Pe.get(k.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_CUBE_MAP_POSITIVE_X+q,Oe.__webglTexture,ge)}else if(Fe){let Oe=q;for(let We=0;We<k.textures.length;We++){let Ke=Pe.get(k.textures[We]);R.framebufferTextureLayer(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0+We,Ke.__webglTexture,ge,Oe)}}else if(k!==null&&ge!==0){let Oe=Pe.get(k.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,Oe.__webglTexture,ge)}O=-1};function sh(k){let q=Pe.get(k);return(q.__readFormat!==k.format||q.__readType!==k.type)&&(q.__readFormat=k.format,q.__readType=k.type,q.__formatReadable=ze.textureFormatReadable(k.format),q.__typeReadable=ze.textureTypeReadable(k.type)),q}this.readRenderTargetPixels=function(k,q,ge,oe,le,Fe,$e,Oe=0){if(!(k&&k.isWebGLRenderTarget)){Qe("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let We=Pe.get(k).__webglFramebuffer;if(k.isWebGLCubeRenderTarget&&$e!==void 0&&(We=We[$e]),Array.isArray(We)&&(We=We[0]),We){let Ke=ye.getBoundFramebuffer(R.READ_FRAMEBUFFER);ye.bindFramebuffer(R.READ_FRAMEBUFFER,We);try{let it=k.textures[Oe],ft=it.format,je=it.type;k.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+Oe);let ut=sh(it);if(ut.__formatReadable===!1){Qe("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(ut.__typeReadable===!1){Qe("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}q>=0&&q<=k.width-oe&&ge>=0&&ge<=k.height-le&&R.readPixels(q,ge,oe,le,Re.convert(ft),Re.convert(je),Fe)}finally{ye.bindFramebuffer(R.READ_FRAMEBUFFER,Ke)}}},this.readRenderTargetPixelsAsync=async function(k,q,ge,oe,le,Fe,$e,Oe=0){if(!(k&&k.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let We=Pe.get(k).__webglFramebuffer;if(k.isWebGLCubeRenderTarget&&$e!==void 0&&(We=We[$e]),Array.isArray(We)&&(We=We[0]),We)if(q>=0&&q<=k.width-oe&&ge>=0&&ge<=k.height-le){let Ke=ye.getBoundFramebuffer(R.READ_FRAMEBUFFER);ye.bindFramebuffer(R.READ_FRAMEBUFFER,We);let it=k.textures[Oe],ft=it.format,je=it.type;k.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+Oe);let ut=sh(it);if(ut.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(ut.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Lt=R.createBuffer();R.bindBuffer(R.PIXEL_PACK_BUFFER,Lt),R.bufferData(R.PIXEL_PACK_BUFFER,Fe.byteLength,R.STREAM_READ),R.readPixels(q,ge,oe,le,Re.convert(ft),Re.convert(je),0),R.bindBuffer(R.PIXEL_PACK_BUFFER,null),ye.bindFramebuffer(R.READ_FRAMEBUFFER,Ke);let At=R.fenceSync(R.SYNC_GPU_COMMANDS_COMPLETE,0);return R.flush(),await pf(R,At,4),R.bindBuffer(R.PIXEL_PACK_BUFFER,Lt),R.getBufferSubData(R.PIXEL_PACK_BUFFER,0,Fe),R.bindBuffer(R.PIXEL_PACK_BUFFER,null),R.deleteBuffer(Lt),R.deleteSync(At),Fe}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(k,q=null,ge=0){let oe=Math.pow(2,-ge),le=Math.floor(k.image.width*oe),Fe=Math.floor(k.image.height*oe),$e=q!==null?q.x:0,Oe=q!==null?q.y:0;qe.setTexture2D(k,0),ye.activeTexture(R.TEXTURE0),R.copyTexSubImage2D(R.TEXTURE_2D,ge,0,0,$e,Oe,le,Fe),ye.unbindTexture()},this.copyTextureToTexture=function(k,q,ge=null,oe=null,le=0,Fe=0){let $e,Oe,We,Ke,it,ft,je,ut,Lt,At=k.isCompressedTexture?k.mipmaps[Fe]:k.image;if(ge!==null)$e=ge.max.x-ge.min.x,Oe=ge.max.y-ge.min.y,We=ge.isBox3?ge.max.z-ge.min.z:1,Ke=ge.min.x,it=ge.min.y,ft=ge.isBox3?ge.min.z:0;else{let xt=Math.pow(2,-le);$e=Math.floor(k.width*xt),Oe=Math.floor(k.height*xt),k.isDataArrayTexture?We=At.depth:k.isData3DTexture?We=Math.floor(At.depth*xt):We=1,Ke=0,it=0,ft=0}oe!==null?(je=oe.x,ut=oe.y,Lt=oe.z):(je=0,ut=0,Lt=0);let kt=Re.convert(q.format),Xt=Re.convert(q.type),Ye;q.isData3DTexture?(qe.setTexture3D(q,0),Ye=R.TEXTURE_3D):q.isDataArrayTexture||q.isCompressedArrayTexture?(qe.setTexture2DArray(q,0),Ye=R.TEXTURE_2D_ARRAY):(qe.setTexture2D(q,0),Ye=R.TEXTURE_2D),ye.activeTexture(R.TEXTURE0),ye.pixelStorei(R.UNPACK_FLIP_Y_WEBGL,q.flipY),ye.pixelStorei(R.UNPACK_PREMULTIPLY_ALPHA_WEBGL,q.premultiplyAlpha),ye.pixelStorei(R.UNPACK_ALIGNMENT,q.unpackAlignment);let Zt=ye.getParameter(R.UNPACK_ROW_LENGTH),_t=ye.getParameter(R.UNPACK_IMAGE_HEIGHT),Ui=ye.getParameter(R.UNPACK_SKIP_PIXELS),qt=ye.getParameter(R.UNPACK_SKIP_ROWS),os=ye.getParameter(R.UNPACK_SKIP_IMAGES);ye.pixelStorei(R.UNPACK_ROW_LENGTH,At.width),ye.pixelStorei(R.UNPACK_IMAGE_HEIGHT,At.height),ye.pixelStorei(R.UNPACK_SKIP_PIXELS,Ke),ye.pixelStorei(R.UNPACK_SKIP_ROWS,it),ye.pixelStorei(R.UNPACK_SKIP_IMAGES,ft);let fi=k.isDataArrayTexture||k.isData3DTexture,Fi=q.isDataArrayTexture||q.isData3DTexture;if(k.isDepthTexture){let xt=Pe.get(k),Ht=Pe.get(q),kn=Pe.get(xt.__renderTarget),Ct=Pe.get(Ht.__renderTarget);ye.bindFramebuffer(R.READ_FRAMEBUFFER,kn.__webglFramebuffer),ye.bindFramebuffer(R.DRAW_FRAMEBUFFER,Ct.__webglFramebuffer);for(let Ot=0;Ot<We;Ot++)fi&&(R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,Pe.get(k).__webglTexture,le,ft+Ot),R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,Pe.get(q).__webglTexture,Fe,Lt+Ot)),R.blitFramebuffer(Ke,it,Ke+$e,it+Oe,je,ut,je+$e,ut+Oe,R.DEPTH_BUFFER_BIT,R.NEAREST);ye.bindFramebuffer(R.READ_FRAMEBUFFER,null),ye.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else if(le!==0||k.isRenderTargetTexture||Pe.has(k)){let xt=Pe.get(k),Ht=Pe.get(q);ye.bindFramebuffer(R.READ_FRAMEBUFFER,j),ye.bindFramebuffer(R.DRAW_FRAMEBUFFER,Y);for(let kn=0;kn<We;kn++)fi?R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,xt.__webglTexture,le,ft+kn):R.framebufferTexture2D(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,xt.__webglTexture,le),Fi?R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,Ht.__webglTexture,Fe,Lt+kn):R.framebufferTexture2D(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,Ht.__webglTexture,Fe),le!==0?R.blitFramebuffer(Ke,it,Ke+$e,it+Oe,je,ut,je+$e,ut+Oe,R.COLOR_BUFFER_BIT,R.NEAREST):Fi?R.copyTexSubImage3D(Ye,Fe,je,ut,Lt+kn,Ke,it,$e,Oe):R.copyTexSubImage2D(Ye,Fe,je,ut,Ke,it,$e,Oe);ye.bindFramebuffer(R.READ_FRAMEBUFFER,null),ye.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else Fi?k.isDataTexture||k.isData3DTexture?R.texSubImage3D(Ye,Fe,je,ut,Lt,$e,Oe,We,kt,Xt,At.data):q.isCompressedArrayTexture?R.compressedTexSubImage3D(Ye,Fe,je,ut,Lt,At.width,At.height,We,kt,At.data):R.texSubImage3D(Ye,Fe,je,ut,Lt,$e,Oe,We,kt,Xt,At):k.isDataTexture?R.texSubImage2D(R.TEXTURE_2D,Fe,je,ut,$e,Oe,kt,Xt,At.data):k.isCompressedTexture?R.compressedTexSubImage2D(R.TEXTURE_2D,Fe,je,ut,At.width,At.height,kt,At.data):R.texSubImage2D(R.TEXTURE_2D,Fe,je,ut,$e,Oe,kt,Xt,At);ye.pixelStorei(R.UNPACK_ROW_LENGTH,Zt),ye.pixelStorei(R.UNPACK_IMAGE_HEIGHT,_t),ye.pixelStorei(R.UNPACK_SKIP_PIXELS,Ui),ye.pixelStorei(R.UNPACK_SKIP_ROWS,qt),ye.pixelStorei(R.UNPACK_SKIP_IMAGES,os),Fe===0&&q.generateMipmaps===!0&&q.mipmapsAutoUpdate===!0&&R.generateMipmap(Ye),ye.unbindTexture()},this.initRenderTarget=function(k){Pe.get(k).__webglFramebuffer===void 0&&qe.setupRenderTarget(k)},this.initTexture=function(k){k.isCubeTexture?qe.setTextureCube(k,0):k.isData3DTexture?qe.setTexture3D(k,0):k.isDataArrayTexture||k.isCompressedArrayTexture?qe.setTexture2DArray(k,0):qe.setTexture2D(k,0),ye.unbindTexture()},this.resetState=function(){H=0,D=0,Z=null,ye.reset(),Ue.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Sn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=mt._getDrawingBufferColorSpace(e),t.unpackColorSpace=mt._getUnpackColorSpace()}};var ht=(...n)=>new re(...n),em=Math.PI;function tm(n,e=!1){let t=9871,i=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296,r=()=>i()-.5,a=new Wn,s=[],o=[],l=new hi({vertexColors:!0,roughness:.86,side:an});a.name="The Knowledge Tree";let c=[],d=[],u=[],h=[],p=[];function x(H,D,Z=0,O=0,$=0){p.push(O,$),h.push(Z),c.push(H.x,H.y,H.z),d.push(D.r,D.g,D.b)}function y(H){let D=new Gt;D.setAttribute("uv",new Mt(p,2)),D.setAttribute("flex",new Mt(h,1)),D.setAttribute("position",new Mt(c,3)),D.setAttribute("color",new Mt(d,3)),D.setIndex(u),D.computeVertexNormals();let Z=new Dt(D,l);Z.name=H,a.add(Z),c=[],d=[],u=[],h=[],p=[]}function f(H,D,Z,O=8,$=10){let pe=$,_e=O;e&&D<.1&&(O=4,$=3);let Ie=new Ua(H),K=Ie.computeFrenetFrames($,!1),we=c.length/3,be=Array.from({length:O},()=>new st().setHSL(.065+i()*.014,.33+i()*.13,.16+i()*.15));for(let Q=0;Q<=$;Q++){let ne=Q/$,Me=Ie.getPointAt(ne),ee=Z+(D-Z)*Math.pow(1-ne,1.21);for(let ae=0;ae<O;ae++){let xe=ae*2*em/O+ne*.65,ce=we+Q*O+ae,he=we+Q*O+(ae+1)%O,Le=ee*(1+.105*Math.sin(ae*7+ne*8)+r()*.092);x(Me.clone().addScaledVector(K.normals[Q],Math.cos(xe)*Le).addScaledVector(K.binormals[Q],Math.sin(xe)*Le),be[ae].clone().multiplyScalar(.82+.28*i())),Q&&u.push(ce-O,he-O,ce,he-O,he,ce)}}for(let Q=(4+$)*O;Q<(4+pe)*_e;Q++)i()}function m(H,D=1,Z=52){let O=H.x*5+H.z*3+H.y,$=[];for(let pe=0;pe<5;pe++){let _e=O+2.39996*pe,Ie=ht(Math.cos(_e),.52+.35*Math.sin(_e*2),Math.sin(_e)).normalize();if($.push(Ie),e&&pe%2===1)continue;let K=c.length/3,we=ht(-Ie.z,0,Ie.x).multiplyScalar(.014*D),be=new st(6836275);x(H.clone().add(we),be),x(H.clone().sub(we),be),x(H.clone().addScaledVector(Ie,.52*D),be,.25),u.push(K,K+1,K+2)}for(let pe=0;pe<Z;pe++){let _e=O+pe*2.39996+i()*.44,Ie=$[pe%5],K=ht(Math.cos(_e),r()*1.25+.18,Math.sin(_e)).addScaledVector(Ie,.82).normalize(),we=ht(-K.z,r()*.72,K.x).normalize(),be=H.clone().addScaledVector(Ie,(.045+.46*i())*D),Q=(.23+i()*.26)*D,ne=c.length/3,Me=i(),ee=i(),ae=i(),xe=i();if(e&&(pe%5===1||pe%5===3))continue;let ce=new st().setHSL(.204+.104*Me,.39+.31*ee,.145+.164*ae);ce.multiplyScalar(Math.max(.37,.67+.4*xe+.23*K.y+.11*H.z)),x(be,ce.clone().multiplyScalar(.52),.06,.5,0);let he=e?1:3;for(let Ee=1;Ee<=he;Ee++){let Te=Ee/(he+1),ue=.21*Te*Te,V=be.clone().addScaledVector(K,Q*Te).add(ht(0,-Q*ue,0)),fe=Q*.265*Math.pow(Math.sin(Te*em),.78)*(1.13-Te*.24),W=we.clone().multiplyScalar(fe);W.y+=Q*.035*Math.sin(_e+4*Te),x(V.clone().add(W),ce,Te,1,Te),x(V.clone().add(ht(0,Q*.078,0)),ce.clone().multiplyScalar(1.22),Te,.5,Te),x(V.clone().sub(W),ce.clone().multiplyScalar(.8),Te,0,Te);let me=ne+1+(Ee-1)*3;Ee===1?u.push(ne,me,me+1,ne,me+1,me+2):u.push(me-3,me,me+1,me-3,me+1,me-2,me-2,me+1,me+2,me-2,me+2,me-1)}let Le=c.length/3;x(be.clone().addScaledVector(K,Q).add(ht(0,-Q*.21,0)),ce.clone().multiplyScalar(1.1),1,.5,1),u.push(Le-3,Le,Le-2,Le-2,Le,Le-1)}}let v=[ht(0,0,0),ht(-.2,.66,.1),ht(.06,1.48,0),ht(-.16,2.3,-.15),ht(.2,3.4,-.28),ht(-.23,4.6,-.42),ht(.18,5.68,-.5),ht(0,6.84,-.4)];f(v,.61,.06,36,62);for(let H=0;H<15;H++){let D=H*2.4,Z=ht(Math.cos(D),0,Math.sin(D)),O=Z.clone().multiplyScalar(1.1+i()*1.1);f([v[1].clone().addScaledVector(Z,.19),Z.clone().multiplyScalar(.65).setY(.21),O.clone().multiplyScalar(.65).setY(.12),O],.245,.014,9)}y("Twisted trunk and roots");let A=[[-3.68,2.68,.5],[-2.6,3.95,1.65],[-3.64,5.05,-.65],[-2.45,6.28,.23],[-1.27,5.1,1.61],[0,7.13,.1],[1.44,6.07,1.21],[3.08,5.55,-.38],[3.83,3.92,.5],[2.7,2.56,1.14],[1.34,3.75,1.84],[-1.1,3.14,2.25],[.08,4.44,2.32]],T=new Fa([[0,-.75],[.28,-.9],[.57,-.87],[.83,-.6],[.98,-.19],[1,.31],[.88,.69],[.62,.87],[.39,.89],[.21,.79],[0,.59]].map(([H,D])=>new rt(H,D)),e?18:32),S=T.attributes.position;for(let H=0;H<S.count;H++){let D=S.getX(H),Z=S.getY(H),O=S.getZ(H),$=Math.cos(Math.atan2(O,D)*5);S.setXYZ(H,D*(1+.029*$),Z*(1+.048*$*Math.hypot(D,O)),O*(1+.029*$))}T.computeVertexNormals();let M=T.attributes.normal;for(let H=0;H<S.count;H++)Math.hypot(S.getX(H),S.getZ(H))<1e-4&&M.setXYZ(H,0,Math.sign(S.getY(H)),0);let g=new Da(.039,.062,.58,7),_=new Br(1,e?6:10,e?4:6),U=_.attributes.position;for(let H=0;H<U.count;H++){let D=U.getX(H),Z=U.getY(H),O=U.getZ(H);U.setXYZ(H,D,Z*(1.06-D*D)*.28+.18*Math.sin(D*3),O*(1.06-D*D))}_.computeVertexNormals();let I=new hi({color:6434833}),z=new hi({color:10080056});function X(H,D,Z){let O=new Wn,$=new hi({color:new st().setHSL((.984+i()*.028)%1,.9,.4+i()*.085),roughness:.32,metalness:.018}),pe=new Dt(T,$),_e=new Dt(g,I),Ie=new Dt(_,z);_e.position.set(.06,.9,0),_e.rotation.z=-.25,Ie.position.set(.63,1.22,0),Ie.scale.set(.68,.32,.28),Ie.rotation.z=.48,Ie.rotation.x=.8,O.add(pe,_e,Ie),O.position.copy(H),O.rotation.set(.15,r()*1.9,r()*.3),O.scale.setScalar(D===7?.216:.26),O.name="Branch "+(D+1)+" \u2022 Book "+(Z+1),a.add(O),s.push({group:O,body:pe,i:D,j:Z})}A.forEach(([H,D,Z],O)=>{let $=ht(H,D,Z),pe=ht(H,D+.4,Z-.34),_e=v[Math.max(1,Math.floor(D-1.65))],Ie=_e.clone().lerp(pe,.54).add(ht(r()*.65,-.27,r()*.36));o.push($);let K=_e.clone().lerp(Ie,.44).add(ht(O%2?-.2:.17,.18,.14*Math.sin(O)));f([_e,K,Ie,pe.clone().lerp(Ie,.26).add(ht(.18,.08,-.23)),pe],.225,.043,11,16);for(let be=0;be<12;be++){let Q=be*2.4,ne=.45+i()*.61,Me=pe.clone().add(ht(Math.cos(Q)*ne,r()*.86+.13,Math.sin(Q)*.63-.48)),ee=be%3?pe:Ie;f([ee,ee.clone().lerp(Me,.6).add(ht(.14*r(),.25,.12)),Me],.048,.009,5,5),m(Me,.75+i()*.5,39)}for(let be=0;be<n[O];be++){let Q=$.clone().add(ht(n[O]>2?(be%3-1)*.61:(be-(n[O]-1)/2)*.71,n[O]>2?.23-Math.floor(be/3)*.64+Math.sin(be*3.7)*.11:r()*.27,.96+i()*.12));f([pe,Q.clone().add(ht(.05,.49,-.24)),Q.clone().add(ht(.035,.3,0))],.041,.013,5,5),X(Q,O,be)}let we=t;for(let be of s.filter(Q=>Q.i===O)){let ne=be.group.position.clone().add(ht(.035,.32,-.03));for(let Me of[-1,1]){let ee=ne.clone().add(ht(Me*.24,.13+i()*.13,-.08));f([ne,ne.clone().lerp(ee,.5).add(ht(0,.036,0)),ee],.013,.004,4,3),m(ee,.36,e?4:6)}}t=we,y("Bough "+(O+1))});for(let H=0;H<14;H++){let D=H*2.4,Z=2.65+i()*3.56,O=ht(Math.cos(D)*3,Z,-1.9+Math.sin(D)),$=v[Math.floor(Z-1)];f([$,$.clone().lerp(O,.55).add(ht(0,-.25,0)),O],.15,.023),m(O,1.4,120)}for(let H=0;H<80;H++){let D=i()*6.28,Z=i()*2;m(ht(Math.sin(D)*Z,.01,Math.cos(D)*Z),.24,8)}for(let H=0;H<600;H++){let D=H*2.39996,Z=Math.sqrt(i())*2.28,O=Math.cos(D)*Z,$=Math.sin(D)*Z,pe=.27*Math.sqrt(1-(Z/2.33)**2)-.215,_e=new st().setHSL(.215+r()*.105,.45,.12+i()*.18);for(let Ie=0;Ie<4;Ie++){let K=c.length/3,we=r()*.15,be=r()*.15;x(ht(O-.018,pe,$),_e),x(ht(O+.018,pe,$+.015),_e),x(ht(O+we,pe+.055+i()*.135,$+be),_e.clone().multiplyScalar(1.8),.45),u.push(K,K+1,K+2)}}y("Back canopy and ground cover");for(let H=0;H<31;H++){let D=(H%2?-1:1)*(.58+i()*2.45),Z=2.72+i()*3.4,O=i()*1.65-.25,$=ht(D*.51,Z-.52,O*.65),pe=ht(D,Z,O);f([v[2+Math.floor((Z-2.7)*.68)],$,pe.clone().add(ht(-.27,.05,-.2)),pe],.086,.014,6,8);for(let _e=0;_e<3;_e++)m(pe.clone().add(ht(r()*.68,r()*.38,r()*.78)),.72,25)}y("Young shoots");let F=new Dt(new Br(1,48,16),new hi({color:2373919,roughness:1}));F.scale.set(2.33,.27,2.33),F.position.y=-.21,F.name="Moss",a.add(F);for(let H of a.children){let D=H.geometry?.attributes.position,Z=H.geometry?.attributes.flex;if(!Z)continue;let O=H.geometry.index.array,$=[];for(let pe=0;pe<O.length;pe+=3){let _e=O[pe],Ie=O[pe+1],K=O[pe+2];if(Z.getX(_e)>0){let we=(D.getX(_e)+D.getX(Ie)+D.getX(K))/3,be=(D.getY(_e)+D.getY(Ie)+D.getY(K))/3,Q=(D.getZ(_e)+D.getZ(Ie)+D.getZ(K))/3;if(s.some(ne=>{let Me=ne.group.position;return Q>Me.z-.05&&Math.abs(we-Me.x)<.34&&(we-Me.x)**2+(be-Me.y-(Q-Me.z)*.115)**2<.108}))continue}$.push(_e,Ie,K)}H.geometry.setIndex($)}let j=new Float32Array(20736);function Y(H,D,Z){let O=Math.floor((H+D*.51+6)*8),$=Math.floor((Z-D*.6+10)*8);return O+144*$}return a.children.filter(H=>H.geometry?.attributes.flex).forEach(H=>{let{position:D,color:Z,flex:O}=H.geometry.attributes;for(let $=0;$<D.count;$++){let pe=D.getX($),_e=D.getY($),Ie=D.getZ($),K=Y(pe,_e,Ie);O.getX($)>.45&&(j[K]=Math.max(j[K],_e))}}),a.children.filter(H=>H.geometry?.attributes.flex).forEach(H=>{let{position:D,color:Z,flex:O}=H.geometry.attributes;for(let $=0;$<D.count;$++){let pe=D.getX($),_e=D.getY($),Ie=D.getZ($),K=Y(pe,_e,Ie),we=1;for(let be of[0,1,-1,144,-144])we-=Math.min(.114,Math.max(0,(j[K+be]-_e-.12)*.088));O.getX($)||(we*=.76+.1*Math.sin(pe*76+Math.sin(_e*3)+Ie*54)),Z.setXYZ($,Z.getX($)*we,Z.getY($)*we,Z.getZ($)*we)}}),{root:a,fruit:s,anchors:o}}function nm(n,e,t,i){let r=new Dl({alpha:!0,antialias:!0,powerPreference:"low-power"}),a=r.domElement;a.setAttribute("aria-label","3D apple tree. Drag sideways to turn it. Choose a book using an apple or the branch list."),n.prepend(a);let s=matchMedia("(max-width:820px)"),o=new Sa,l=new Ji(-6,6,5,-5,.1,100);l.position.set(0,6.5,22),l.lookAt(0,3.95,0);let{root:c,fruit:d,anchors:u}=tm(e.map(b=>b.books.length),s.matches);c.getObjectByName("Moss").visible=!1,o.add(c,new za(16774876,8807241,1.02));function h(b,N,ie,se,Se){let Ae=new Va(se,Se);Ae.position.set(b,N,ie),o.add(Ae)}h(-5,10,6,16772555,2.12),h(4,6,-5,16768905,2.35),h(3,2,3,13757183,.52);let p={value:0},x=new re(0,1,0),y=document.createElement("canvas");y.width=512,y.height=256;let f=y.getContext("2d"),m=462,v=()=>(m=1664525*m+1013904223>>>0)/4294967296;f.fillStyle="#fff4dd",f.fillRect(0,0,512,256);for(let b=0;b<540;b++){let N=v()*512,ie=v()*256;f.fillStyle=v()<.5?"#87362632":"#ffd76c31",f.beginPath(),f.ellipse(N,ie,v()*4,v()*70,.055,0,2*Math.PI),f.fill()}for(let b=0;b<2300;b++)f.fillStyle=v()<.7?"#fffbd699":"#76372b73",f.fillRect(v()*512,v()*256,1.5,1.2);let A=new Pa(y);A.colorSpace=Jt;for(let b of d)b.body.material.map=A,b.body.material.roughness=.37,b.body.material.onBeforeCompile=N=>{N.fragmentShader=N.fragmentShader.replace("#include <map_fragment>",`
    #include <map_fragment>
    float fleck=smoothstep(.89,1.,texture2D(map,vMapUv).g);
    float blush=smoothstep(.48,.99,vMapUv.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.31,.052),.38*blush);
    diffuseColor.rgb*=.87+.13*smoothstep(.0,.22,vMapUv.y);
    diffuseColor.rgb+=vec3(.045,.031,.011)*fleck;
   `)};let T=new Dt(new Zi(6.45,5.6),new un({transparent:!0,depthWrite:!1,side:an,vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 v;void main(){gl_FragColor=vec4(.012,.022,.008,.89*(1.-smoothstep(.07,.5,length(v-.5))));}"}));T.rotation.x=-Math.PI*.5,T.position.y=-.024,c.add(T);let S=new Gt,M=[];for(let b=0;b<82;b++)M.push(5.9*Math.sin(b*8.1),.35+8*(b*.618%1),-2.4+4*Math.cos(b*12.7));S.setAttribute("position",new Mt(M,3));let g=new Ra(S,new un({uniforms:{time:p},transparent:!0,depthWrite:!1,blending:Xa,vertexShader:`uniform float time;varying float fade;
  void main(){vec3 p=position;float phase=time*.52+position.x*5.;
   p.xy+=vec2(sin(phase),cos(phase*.65))*.26;
   fade=.18+.17*sin(phase+position.y);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=2.8+2.*sin(phase);}`,fragmentShader:"varying float fade;void main(){gl_FragColor=vec4(1.,.85,.5,fade*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}"}));o.add(g);let _=new Ga,U=new rt,I=e.map((b,N)=>{let ie=document.createElement("button");return ie.hidden=!0,ie.className="ko-dot",ie.textContent=N+1,ie.title=b.t,ie.setAttribute("aria-label",b.t),ie.style.setProperty("--h",b.h),ie.onclick=()=>t(N),n.append(ie),ie}),z=NaN,X=1,F,j,Y=-1,H=0,D=1,Z,O=0,$=0,pe=0,_e=matchMedia("(prefers-reduced-motion:reduce)");function Ie(b){let N=b.clone().applyMatrix4(c.matrixWorld).project(l);return[(N.x+1)*F/2,(1-N.y)*j/2]}c.children[0].material.onBeforeCompile=b=>{b.uniforms.koTime=p,b.fragmentShader=`varying vec2 blade; varying vec3 koLocal;
`+b.fragmentShader.replace("#include <color_fragment>",`
   #include <color_fragment>
   if(blade.y>.001){
    float edge=abs(blade.x-.5)*2.;
    float vein=1.-smoothstep(.01,.045,edge);
    float fine=abs(fract(8.*blade.y-1.65*edge)-.5);
    float contrast=1.-smoothstep(.05,.35,fwidth(blade.y)*6.);
    diffuseColor.rgb*=.91+.09*sin(koLocal.y*3.+koLocal.x*.8+koLocal.z*1.2);
    diffuseColor.rgb*=1.+contrast*(.31*vein+.11*(1.-smoothstep(.0,.08,fine)));
    if(edge>.955+.045*sin(blade.y*86.))discard;
   }else if(diffuseColor.r>diffuseColor.g){
    float cut=sin(koLocal.x*105.+koLocal.z*87.+4.*sin(koLocal.y*4.+koLocal.z*11.));
    diffuseColor.rgb*=.83+.17*cut+.1*sin(koLocal.z*216.+koLocal.x*148.+koLocal.y*13.);
   }
  `),b.vertexShader=`uniform float koTime; attribute float flex; varying vec2 blade; varying vec3 koLocal;
`+b.vertexShader.replace("#include <begin_vertex>",`
    #include <begin_vertex>
    koLocal=position;blade=uv;
    float gust=.67+.33*sin(koTime*.51+position.x*.4);
    float wave=gust*sin(koTime*1.4+position.x*1.5+position.z*.5);
    float flutter=sin(koTime*3.5+position.y*3.1+position.z*2.);
    transformed.x+=smoothstep(.5,5.,position.y)*(.024*wave+.039*flex*flutter);
    transformed.y+=flex*.037*(wave+flutter*.65); transformed.z+=flex*.055*wave;
  `)};let K=c.children.filter(b=>b.geometry?.attributes.flex),we=new Gt;for(let b of Object.keys(K[0].geometry.attributes)){let N=K.map(Se=>Se.geometry.attributes[b]),ie=new Float32Array(N.reduce((Se,Ae)=>Se+Ae.array.length,0)),se=0;for(let Se of N)ie.set(Se.array,se),se+=Se.array.length;we.setAttribute(b,new rn(ie,N[0].itemSize))}let be=new Uint32Array(K.reduce((b,N)=>b+N.geometry.index.count,0)),Q=0,ne=0;for(let b of K){for(let N of b.geometry.index.array)be[Q++]=N+ne;ne+=b.geometry.attributes.position.count,c.remove(b),b.geometry.dispose()}we.setIndex(new rn(be,1)),c.add(new Dt(we,K[0].material));let Me=[0,1,2].map(b=>{let N=d[0].group.children[b],ie=N.material;if(!b){let Se=ie.clone();Se.color.setHex(16777215),Se.onBeforeCompile=ie.onBeforeCompile,N.userData.batchMaterial=Se}let se=new Ca(N.geometry,N.userData.batchMaterial||N.material,d.length);se.frustumCulled=!1,c.add(se);for(let Se of d)Se.group.visible=!1,Se.group.children[b].updateMatrix();return se}),ee=new vt,ae=new st;function xe(){for(let b=0;b<d.length;b++){let{body:N,group:ie}=d[b];ie.updateMatrix();for(let se=0;se<3;se++)Me[se].setMatrixAt(b,ee.multiplyMatrices(ie.matrix,ie.children[se].matrix));ae.copy(N.material.color),ae.add(N.material.emissive),Y>=0&&d[b].i!==Y?ae.multiplyScalar(.35):b%4===1?ae.g+=.068:b%4===2&&ae.multiplyScalar(.8),Me[0].setColorAt(b,ae)}Me[0].instanceColor.needsUpdate=!0;for(let b of Me)b.instanceMatrix.needsUpdate=!0}let ce,he,Le=!0,Ee,Te=!1,ue=0,V=0,fe=n.parentElement.querySelector("[data-op=motion]");function W(){return!Te&&!_e.matches}function me(){fe.hidden=_e.matches,fe.textContent=Te?"\u25B6":"\u2161",fe.title=Te?"Resume breeze":"Pause breeze",fe.setAttribute("aria-label",fe.title)}me();function ke(){let b=he?.group.position||u[Y];if(!b)return[0,0,D];let N=b.clone().applyAxisAngle(x,H);return[N.x,N.y-3.95-N.z*.115,(he?2.25:1.62)*D]}function R(b=850){H=c.rotation.y+Math.atan2(Math.sin(H-c.rotation.y),Math.cos(H-c.rotation.y));let[N,ie,se]=ke();ce={from:[$,pe,X,c.rotation.y],to:[N,ie,se,H],duration:b,start:performance.now(),arc:Math.min(.38,Math.hypot(N-$,ie-pe)*.061)},ze()}function Ge(b){if(O=0,!F||!j||!Le||document.hidden||document.querySelector("#btr-reader:not([hidden])"))return;let N=V?Math.min(120,b-V):0;if(V=b,ce){let Se=W()?Math.min(1,(b-ce.start)/ce.duration):1,Ae=Se*Se*Se*(10+Se*(-15+6*Se)),w=4*Ae*(1-Ae),[P,J,de,C]=ce.from.map((te,ve)=>Cl.lerp(te,ce.to[ve],Ae));$=P,pe=J+.28*ce.arc*w,X=de*(1-ce.arc*w),c.rotation.y=C,Se>=1&&(ce=null)}W()&&(ue+=N*.001),p.value=ue;for(let Se of d)Se.baseRot??=Se.group.rotation.z,Se.group.rotation.z=Se.baseRot+.046*Math.sin(1.42*ue+Se.group.position.x*1.5+Se.j*.26);l.position.x=$,l.position.y=6.5+pe,l.zoom=X,l.updateProjectionMatrix(),xe(),r.render(o,l);let ie=[c.rotation.y,l.zoom,$,pe,Y].join("/");if(!ce&&z===ie&&I[0].style.transform){Xe(b);return}z=ie;let se=[];u.forEach((Se,Ae)=>{let[w,P]=Ie(Se.clone().add(new re(0,Ae===7?-1.08:-.73,.95))),J=Y!==-1&&Ae!==Y||w<13||w>F-13||P<13||P>j-13||se.some(([de,C])=>Math.hypot(w-de,P-C)<29);I[Ae].hidden=J,J||(se.push([w,P]),I[Ae].style.transform="translate(-50%,-50%) translate("+w+"px,"+P+"px)")}),ce?ze():Xe(b)}function Xe(b){if(!W())return;let N=s.matches?66:43,ie=performance.now()-b;Ee=setTimeout(ze,Math.max(8,N-ie-12,Math.min(210,ie*.8)))}function ze(){clearTimeout(Ee),O||(O=requestAnimationFrame(Ge))}new IntersectionObserver(([b])=>{Le=b.isIntersecting,Le&&ze()},{rootMargin:"12px"}).observe(n),document.addEventListener("visibilitychange",ze),document.addEventListener("ko-wake",ze),_e.onchange=()=>{me(),ze()};function ye(){if(z=NaN,F=n.clientWidth,j=n.clientHeight,!F||!j)return;let b=Math.min(s.matches?1.35:1.65,devicePixelRatio,Math.sqrt((s.matches?34e4:12e5)/(F*j)));r.setDrawingBufferSize(F,j,b);let N=Math.max(10.15,10.95*j/F);l.top=N/2,l.bottom=-l.top,l.right=N*F/j/2,l.left=-l.right,ze()}new ResizeObserver(ye).observe(n),ye();function tt(b){let N=a.getBoundingClientRect(),ie=b.clientX-N.left,se=b.clientY-N.top;U.set(ie/F*2-1,1-se/j*2),_.setFromCamera(U,l);let Se=_.intersectObject(Me[0],!1)[0];if(Se)return d[Se.instanceId];let Ae,w=b.pointerType==="touch"?19:10;for(let P of d){let[J,de]=Ie(P.group.position),C=Math.hypot(ie-J,se-de);C<w&&(Ae=P,w=C)}return Ae}let Pe,qe;function E(b){qe=b;for(let N of d){let ie=b===N;N.body.material.emissive.setHex(ie?16737047:N.i===Y?7672832:2686976),N.group.scale.setScalar((N.i===7?.216:.26)*(1+.069*Math.sin(21*N.i+9*N.j))*(ie?1.2:1))}ze()}return a.oncontextmenu=b=>b.preventDefault(),a.onpointerdown=b=>{if(!b.isPrimary)return;Z={x:b.clientX,y:b.clientY,angle:c.rotation.y},a.setPointerCapture(b.pointerId);let N=tt(b);N&&b.pointerType!=="mouse"&&(E(N),i(N.i,N.j),Pe=setTimeout(()=>{Z&&(Z.inspect=!0)},360))},a.onpointermove=b=>{if(Z){Math.hypot(b.clientX-Z.x,b.clientY-Z.y)>7&&(clearTimeout(Pe),i(),Z.moved=!0),Math.abs(b.clientX-Z.x)>7&&(H=Z.angle+(b.clientX-Z.x)*4/F,ce=null,c.rotation.y=H,[$,pe,X]=ke(),ze());return}let N=tt(b);a.style.cursor=N?"pointer":"grab",b.pointerType==="mouse"&&i(N?.i,N?.j),(N||he)!==qe&&E(N||he)},a.onpointercancel=()=>{clearTimeout(Pe),Z=null,i(),E(he)},a.onpointerleave=()=>{Z||(i(),E(he))},a.onpointerup=b=>{if(!Z||!b.isPrimary)return;clearTimeout(Pe),i();let{inspect:N,moved:ie}=Z;if(Z=null,!ie){let se=tt(b);se&&t(se.i,se.j,{x:b.clientX,y:b.clientY,inspect:N})}},{snapshot(){return{active:Y,angle:H,zoom:D,selected:he}},restore(b){Y=b.active,H=b.angle,D=b.zoom,he=b.selected,E(he),R(540)},highlight(b){I.forEach((N,ie)=>N.classList.toggle("ko-highlight",b===ie));for(let N of d)N.body.material.emissive.setHex(N.i===b?15025162:N.i===Y?7672832:2293760);ze()},focus(b,N){i(),I.forEach(ie=>ie.classList.remove("ko-highlight")),he=d.find(ie=>ie.i===b&&ie.j===N),z=NaN,Y=b,H=b<0?0:-u[b].x*.038,D=1,E(he),R()},control(b){if(b==="motion"){Te=!Te,me(),ze();return}b==="home"?(H=0,D=1,Y=-1,he=null,E()):b==="left"||b==="right"?H+=b==="left"?-.38:.38:D=Cl.clamp(D*(b==="in"?1.25:.8),.72,2.75),R(b==="home"?850:390)}}}var im=`#tree[hidden],#orchard [hidden],#orchard[hidden],#ko-view[hidden]{display:none!important}
#orchard,#ko-view{max-width:1040px;margin:8px auto 0}
#ko-view,#orchard .ko-head,.ko-tools,.ko-row,.ko-actions,#ko-read header,#ko-read footer{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#ko-view{margin:12px auto;gap:6px}
#ko-view small{margin-left:auto;color:var(--muted)}
:is(#ko-view,#orchard,#ko-read) button,#ko-read select{color:inherit;background:var(--card);font:600 .88rem/1.32 var(--sans);border:1px solid var(--line);border-radius:11px;min-height:40px;padding:8px 13px;cursor:pointer}
:is(#ko-view,#orchard,#ko-read) button:hover{border-color:var(--accent);color:var(--accent)}
:is(#ko-view,#orchard,#ko-read) :focus-visible{outline:3px solid var(--accent);outline-offset:2px}
#ko-view [aria-pressed=true],#orchard .ko-primary,#ko-read [aria-pressed=true]{background:var(--accent);color:var(--accent-ink)}
#orchard{display:grid;grid-template-columns:266px minmax(0,1fr);gap:12px;position:relative}
#ko-side,.ko-world{border:1px solid var(--line);border-radius:19px;background:var(--bg2)}
.ko-world{position:relative;overflow:hidden;background:radial-gradient(ellipse at 50% 89%,#39432a55,transparent 40%),radial-gradient(ellipse at 48% 42%,#354b32,#14271f 57%,#0c1713 88%)}
.ko-world:before{content:'';position:absolute;bottom:7%;width:56%;height:10%;left:22%;background:radial-gradient(ellipse,#030703ee,transparent 67%)}
#ko-side{height:clamp(575px,66vh,670px);overflow:auto;padding:13px;scrollbar-width:thin}
#ko-stage{position:absolute;inset:0 0 48px}
#ko-stage canvas{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab}
#ko-stage canvas:active{cursor:grabbing}
#ko-stage .ko-dot,.ko-number{display:grid;place-items:center;background:hsl(var(--h) 48% 29%);color:white;border:1px solid hsl(var(--h) 62% 72%);border-radius:50%;font:700 13px var(--sans);width:26px;height:26px;min-height:0;padding:0;flex:none}
#ko-stage .ko-dot{position:absolute;left:0;top:0;box-shadow:0 2px 8px #000c;width:30px;height:30px}
#ko-stage .ko-dot:hover{background:#fff;color:black}
.ko-tools{position:absolute;bottom:10px;left:0;right:0;justify-content:center;gap:5px}
#orchard .ko-tools button{font-size:18px;min-width:41px;background:#101d17e8;color:#f9eed9}
#orchard .ko-tools [data-op=home]{font-size:13px}
#orchard .ko-row{width:100%;border:1px solid transparent;background:transparent;text-align:left;flex-wrap:nowrap;padding:5px;min-height:37px;gap:9px}
#orchard .ko-row:hover{background:var(--card);border-color:var(--line)}
#orchard .ko-row small{margin-left:auto;color:var(--muted);font-weight:400}
#orchard .ko-head{justify-content:space-between;padding:3px 6px 9px;color:var(--accent);font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase}
#ko-side h2{font:600 1.34rem/1.22 var(--serif);margin:16px 0 9px}
#ko-side p,#ko-side a,#ko-side small{font:.86rem/1.5 var(--sans);color:var(--muted)}
#ko-side a{display:inline-block;margin:12px 0;color:var(--accent)}
#ko-side .ko-book{display:block;text-align:left;width:100%;padding:12px;margin:10px 0;font:600 1rem/1.25 var(--serif)}
#ko-side .ko-book small{display:block;margin-top:6px}
#ko-side .ko-primary{width:100%;margin:6px 0}
#ko-side .ko-ch{display:block;text-align:left;border:0;border-bottom:1px solid var(--line);border-radius:0;background:none;width:100%;padding:12px 2px;font-weight:450}
#ko-side input{background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:9px;padding:10px;width:100%;font:16px var(--sans);margin-top:10px}
#ko-read{width:100%;height:100dvh;max-width:none;max-height:none;box-sizing:border-box;margin:0;padding:0;border:0;background:var(--bg);color:var(--ink);overflow:auto;overscroll-behavior:contain}
body:has(#ko-read[open]){overflow:hidden}
#ko-read header,#ko-read footer{position:sticky;top:0;z-index:3;background:var(--bg2);padding:10px max(12px,calc((100% - 990px)/2));border-bottom:1px solid var(--line);justify-content:center}
#ko-read footer{top:auto;bottom:0;border-top:1px solid var(--line);justify-content:space-between;padding-bottom:max(10px,env(safe-area-inset-bottom))}
#ko-read select{min-width:0;flex:1;width:120px;max-width:460px;text-overflow:ellipsis}
#ko-read .ko-paper{width:min(100% - 36px,69ch);margin:32px auto 72px;font:calc(1.2rem * var(--ko-size,1))/1.76 var(--serif)}
#ko-read .chaptertext{font:inherit;color:inherit;max-width:none}
#ko-read h1{font:600 1.68em/1.18 var(--serif);overflow-wrap:anywhere}
#ko-read .ko-title{font:600 .91rem/1.6 var(--sans);color:var(--accent)}
#ko-read progress{position:absolute;bottom:-3px;left:0;width:100%;accent-color:var(--accent);height:4px;border:0}
#ko-read.light{--bg:#f6efdc;--bg2:#ece2ca;--card:#fff9e9;--line:#c7b995;--ink:#28251e;--accent:#35613f;--accent-ink:#fff;--muted:#645e50;color-scheme:light}
#ko-read button:disabled{opacity:.45;cursor:default}
@media(max-width:820px){
 #orchard{display:flex;flex-direction:column-reverse}
 #ko-side{height:auto;max-height:none;padding:12px}
 .ko-world{height:clamp(340px,97vw,530px)}
 .ko-grid{display:grid;grid-template-columns:1fr 1fr;gap:4px}
 #orchard .ko-row{padding:4px;min-height:44px;font-size:.8rem;gap:5px;background:var(--card)}
 #ko-view small{order:4;width:100%;margin:3px 0}
 #ko-view button{padding:8px 11px}
 #orchard[data-detail] .ko-world{height:clamp(245px,68vw,360px)}
 #ko-read header{gap:4px;padding:8px}
 #ko-read header button,#ko-read select{padding:7px;font-size:.82rem}
 #ko-read footer{gap:4px;font-size:13px}
 #ko-read footer button{padding:7px 9px}
 #ko-read .ko-paper{font-size:calc(1.1rem * var(--ko-size,1))}
}
@media(max-width:370px){.ko-grid{grid-template-columns:1fr}#ko-read header select{order:5;flex-basis:100%}}
#orchard,#ko-view{scroll-margin-top:138px}
#ko-side [aria-pressed=true]{color:var(--accent);border-color:var(--accent)}
#ko-read .chaptertext .pg{display:inline-block}
#ko-read .chaptertext .mspark{display:none}
#ko-read .ko-paper{overflow-wrap:anywhere}
#ko-read .ko-paper a{font:500 .95rem var(--sans)}
#ko-read footer,#ko-read header{position:sticky;inset-inline:auto;box-sizing:border-box;width:100%}
#ko-read progress{display:block;margin:0}
@media(max-width:820px){#orchard,#ko-view{scroll-margin-top:132px}#ko-read header,#ko-read footer{min-height:58px}}

/* Reader chrome stays in the layout, so hiding it never moves the text. */
#ko-read {background:radial-gradient(ellipse at 50% 24%,#233128 0%,#131d18 65%,#0e1712);--ko-rule:#e1bc78;--ko-edge:#e5d8af26;overscroll-behavior:contain}
#ko-read.light{background:radial-gradient(ellipse at center,#fffbef,#f6efde 72%,#e9dfc9);--ko-rule:#89522b;--ko-edge:#68431735}
#ko-read .ko-paper{max-width:63ch;line-height:1.8;margin-top:clamp(38px,7vh,90px);text-rendering:optimizeLegibility}
#ko-read .ko-title,#ko-read .ko-meta,#ko-read h1,#ko-read .ko-leaf{text-align:center;text-wrap:balance}
#ko-read .ko-title{font:italic 1.02rem/1.55 var(--serif);color:var(--muted)}
#ko-read .ko-meta{font:600 11px/1.5 var(--sans);letter-spacing:.14em;color:var(--ko-rule);text-transform:uppercase;margin:24px 0 14px}
#ko-read h1{margin:0 auto;line-height:1.15;font-size:clamp(1.7rem,3.45vw,2.7rem);font-weight:500}
#ko-read .ko-leaf{display:flex;align-items:center;justify-content:center;gap:18px;color:var(--ko-rule);font:28px Georgia,serif;margin:22px auto 32px}
#ko-read .ko-leaf:before,#ko-read .ko-leaf:after{content:'';width:64px;border-top:1px solid var(--ko-edge)}
#ko-read .chaptertext p{hyphens:manual;text-wrap:pretty;margin:0 0 1.05em}
#ko-read .ko-drop:first-letter{float:left;color:var(--ko-rule);font:500 3.55em/.92 var(--serif);padding:.08em .1em 0 0}
#ko-read .ko-pinned{box-shadow:-3px 0 var(--ko-rule);padding-left:.7em;background:linear-gradient(90deg,var(--ko-edge),transparent)}
#ko-read header,#ko-read footer{background:color-mix(in srgb,var(--bg) 95%,transparent);transition:transform .28s ease,opacity .25s;backdrop-filter:blur(12px)}
#ko-read footer{font:500 13px var(--sans);color:var(--muted)}
#ko-read.quiet header{transform:translateY(-105%);opacity:0}
#ko-read.quiet footer{transform:translateY(105%);opacity:0}
#ko-read .ko-toast{position:fixed;left:50%;bottom:13%;transform:translateX(-50%);border-radius:30px;background:var(--ink);color:var(--bg);font:600 .85rem var(--sans);padding:11px 18px;z-index:5;pointer-events:none;white-space:nowrap}
#ko-read .ko-toast:empty{display:none}
#ko-read progress{position:fixed;top:0;bottom:auto;left:0;z-index:6;appearance:none;height:3px;background:transparent}
#ko-read progress::-webkit-progress-bar{background:transparent}
#ko-read progress::-webkit-progress-value{background:var(--ko-rule)}
#ko-read [data-do=mark]{color:var(--ko-rule)}
#ko-read .ko-paper>a{display:block;text-align:center;padding:16px 0;border-top:1px solid var(--ko-edge)}
#orchard .ko-tools [data-op=motion]{min-width:34px;padding:6px;font-size:14px}
@media(max-width:600px){
 #ko-read header select{order:5;flex-basis:100%;min-height:35px}
 #ko-read header button{font-size:clamp(11px,3.2vw,14px);padding:6px clamp(6px,2vw,12px)}
 #ko-read .ko-paper{width:calc(100% - 42px);line-height:1.7}
 #ko-read .ko-meta{font-size:10px}
 #ko-read .ko-title{font-size:.93rem}
 #ko-read .ko-leaf{margin:15px auto 23px}
 #ko-read .ko-drop:first-letter{font-size:3.24em}
}
@media(max-width:365px){#orchard .ko-tools button{min-width:34px;padding:7px 8px}}
@media(prefers-reduced-motion:reduce){#ko-read header,#ko-read footer{transition:none}}
#ko-read .ko-pinned{padding-left:0;box-shadow:-4px 0 var(--ko-rule)}
.ko-world{background:radial-gradient(ellipse at 36% 9%,#d1b5752e,transparent 48%),radial-gradient(ellipse at 50% 89%,#39432a55,transparent 40%),radial-gradient(ellipse at 48% 42%,#354b32,#14271f 57%,#0c1713 88%)}
@media(max-width:820px) and (prefers-reduced-motion:no-preference){.ko-world{transition:height .5s cubic-bezier(.4,0,.2,1)}}

body:has(#ko-volume[open]){overflow:hidden}
#ko-volume[open]{width:100%;height:100dvh;max-width:none;max-height:none;box-sizing:border-box;position:fixed;inset:0;margin:0;padding:0;border:0;overflow:hidden;display:grid;grid-template-rows:auto minmax(0,1fr) auto;color:#f7efd9;font:500 14px/1.4 var(--sans);background:radial-gradient(ellipse at 45% 44%,#39483a,#18251f 56%,#0c1613);isolation:isolate}
#ko-volume::backdrop{background:#08120da6}
#ko-volume .kv-top,#ko-volume .kv-bottom{display:flex;align-items:center;justify-content:center;gap:10px;position:relative;z-index:2;box-sizing:border-box}
#ko-volume .kv-top{padding:max(12px,env(safe-area-inset-top)) 12px 8px}
#ko-volume .kv-bottom{padding:10px 10px max(14px,env(safe-area-inset-bottom));text-align:center;gap:20px}
#ko-volume .kv-bottom strong,#ko-volume .kv-bottom small{display:block}
#ko-volume .kv-bottom small{color:#b5c5b8;font-size:12px;margin-top:2px}
#ko-volume .kv-bottom strong{font-size:14px;font-weight:560}
#ko-volume .kv-bottom button{font:22px/1 var(--sans);min-width:54px}
#ko-volume button,#ko-volume select{margin:0;padding:8px 14px;min-height:44px;min-width:44px;border:1px solid #b7cbac42;border-radius:11px;background:#22332b;color:inherit;font:600 14px/1.2 var(--sans);cursor:pointer}
#ko-volume select{flex:1;max-width:460px;min-width:0;text-overflow:ellipsis}
#ko-volume button:disabled{opacity:.36;cursor:default}
#ko-volume button:hover:not(:disabled),#ko-volume :focus-visible{color:#f3d297;border-color:#f3d297}
#ko-volume .kv-stage{position:relative;min-width:0;min-height:0}
#ko-volume canvas{display:block;position:absolute;inset:0;width:100%;height:100%;cursor:pointer;touch-action:pinch-zoom;filter:drop-shadow(0 14px 16px #050a07a8)}
#ko-volume .kv-state{position:absolute;inset:42% 0 auto;text-align:center;pointer-events:none}
#ko-volume .kv-copy{position:absolute;clip-path:inset(100%);height:1px;width:1px;overflow:hidden}
#orchard .ko-scroll{display:block;width:100%;margin:2px 0 12px}
@media(max-width:650px){
 #ko-volume .kv-top{flex-wrap:wrap;gap:6px;padding:8px 10px 3px}
 #ko-volume .kv-top button{padding:6px 10px;font-size:13px}
 #ko-volume select{flex-basis:100%;order:1;max-width:none;font-size:15px}
 #ko-volume .kv-bottom{gap:8px;padding-inline:6px;justify-content:space-evenly}
 #ko-volume .kv-bottom strong{font-size:13px}
 #ko-volume .kv-bottom small{font-size:11px}
 #ko-volume .kv-bottom button{min-width:44px;padding:6px}
}
@media(max-height:530px){
 #ko-volume .kv-top{flex-wrap:nowrap;padding:3px 6px;gap:4px}
 #ko-volume .kv-top button,#ko-volume .kv-top select{min-height:34px;font-size:12px;padding:5px}
 #ko-volume .kv-bottom{padding:2px}
 #ko-volume .kv-bottom button{min-height:34px}
 #ko-volume .kv-bottom small{display:none}
}
@media(prefers-reduced-motion:no-preference){#ko-volume[open]{animation:kv-enter .42s ease-out}@keyframes kv-enter{from{opacity:0}to{opacity:1}}}
#ko-volume[open]{grid-template-columns:minmax(0,1fr)}
#ko-volume .kv-top,#ko-volume .kv-bottom{min-width:0;max-width:100%}
#ko-volume .kv-top select{width:100%;box-sizing:border-box}
#ko-volume .kv-copy{pointer-events:none}
@media(max-width:370px){#ko-volume .kv-top button{padding:6px;min-width:40px}#ko-volume .kv-top{gap:4px}}

#ko-volume .kv-bottom>div{width:min(38vw,330px);min-width:0}
#ko-volume .kv-bottom input{display:block;box-sizing:border-box;width:100%;height:21px;cursor:pointer;margin:0;padding:0;accent-color:#d5b87d;background:transparent;border:0}
#ko-volume .kv-bottom small{margin:0}
@media(max-width:650px){#ko-volume .kv-bottom>div{width:calc(100% - 112px)}}
@media(max-height:530px){#ko-volume .kv-bottom>div{width:min(50vw,300px)}}

/* A continuous clearing around the original branch key and tree. */
body.ko-library{--bg:#0b1714;--bg2:#10201b;--card:#172b24;--ink:#f7edd4;--accent:#e3c187;--accent-ink:#142019;--line:#d7c49030;--muted:#bec7b9;background:#0b1714;margin:0}
.ko-library .kt-bar{background:#0a1613f5;border-color:#f4dbac1a}
.ko-library .kt-bar .brand{color:var(--accent);letter-spacing:.015em}
.ko-library #main{max-width:1280px;padding:0 clamp(14px,3vw,42px) 60px}
.ko-library #ko-haven{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;padding:24px 0 10px;isolation:isolate}
#ko-haven:before{content:"";position:absolute;inset:0 calc(50% - 50vw);pointer-events:none;z-index:-2;background:radial-gradient(ellipse at 65% 42%,#3f503340,transparent 70%);overflow:hidden}
.ko-library{overflow-x:clip}
#main:has(> #tree #ktTree) #ko-haven .hero{padding:0;margin:0;max-width:none}
#main:has(> #tree #ktTree) #ko-haven .hero-text{display:block}
#main:has(> #tree #ktTree) #ko-haven .hero h1{font:500 clamp(34px,3.6vw,54px)/1.08 var(--serif);letter-spacing:-.042em;text-wrap:balance}
#ko-haven .lede{position:absolute;width:1px;height:1px;clip-path:inset(100%);overflow:hidden}
#main:has(> #tree #ktTree) #ko-haven .figures{display:flex;gap:12px;align-items:baseline;margin:7px 0;color:#c8cfc0}
#main:has(> #tree #ktTree) #ko-haven .figures li{font:500 13px var(--sans);border:0}
#main:has(> #tree #ktTree) #ko-haven .figures b{display:inline;color:var(--accent);font:600 15px var(--serif);margin:0 3px 0 0}
#ko-view{margin:0;padding:5px;border-radius:16px;background:#0c1714c9;border:1px solid var(--line);gap:3px}
#ko-view button{background:none;border:none;color:var(--muted);min-height:42px}
#ko-view [aria-pressed=true]{background:#e1c18d;color:#12221b}
#ko-view [data-resume]{color:var(--accent)}
#orchard{grid-column:1/-1;max-width:none;width:100%;gap:0;grid-template-columns:clamp(248px,23vw,308px) minmax(0,1fr);margin:13px 0 0}
#ko-side{min-width:0;position:relative;z-index:2;background:linear-gradient(120deg,#14261fed,#0b1815cc);height:clamp(616px,72svh,800px);border-color:#dac89736;padding:16px 17px;scrollbar-color:#7b8d75 transparent}
#ko-side .ko-head{letter-spacing:.15em;padding:4px 4px 14px}
#ko-side .ko-head span{color:var(--muted);letter-spacing:.03em;text-transform:none;font-weight:400}
#ko-side .ko-grid{display:grid;grid-template-rows:repeat(13,1fr);height:calc(100% - 33px)}
#orchard #ko-side .ko-row{background:transparent;font-size:15px;font-weight:500;gap:12px;color:var(--ink);border-radius:0;border:0;border-top:1px solid #ffffff10;transition:background .15s}
#orchard #ko-side .ko-row:hover,#orchard #ko-side .ko-row:focus-visible{color:#ffe9b6;background:#c4b88c15}
#ko-side .ko-number,#ko-stage .ko-dot{background:hsl(var(--h) 33% 18%);border-color:hsl(var(--h) 41% 62%);color:#fff4d6;box-shadow:inset 0 0 0 2px #07120f40,0 2px 9px #0004}
#ko-stage .ko-dot.ko-highlight{background:#ffe3a4;color:#193022;box-shadow:0 0 28px 8px #efbf59ad}
#orchard .ko-world{overflow:visible;background:transparent;border:none;isolation:isolate}
#orchard .ko-world:after{content:"";pointer-events:none;position:absolute;inset:-14% -14% -6%;z-index:-2;background:linear-gradient(#0b1714 0%,transparent 28%,transparent 85%,#0b1714 100%),var(--ko-forest) center center/100% 100% no-repeat;mask-image:linear-gradient(90deg,transparent,#000 18%,#000 80%,transparent)}
#orchard .ko-world:before{z-index:-1;bottom:10%;height:18%;width:63%;left:18%}
#ko-stage{inset:12px 0 48px;overflow:hidden;mask-image:linear-gradient(transparent,#000 4%,#000 95%,transparent)}
#orchard .ko-world>small{position:absolute;top:-9px;left:50%;transform:translateX(-50%);width:100%;text-align:center;color:#e4e6cf;font:500 13px var(--sans);text-shadow:0 1px 4px black}
#orchard .ko-tools{bottom:3px}
#orchard .ko-tools button{border-color:#e7cf9438;min-height:44px}
#ko-preview{position:absolute;left:50%;bottom:59px;transform:translateX(-50%);pointer-events:none;width:min(94%,430px);padding:13px 19px;background:#0c1916f5;border:1px solid #c5ac70a3;box-shadow:0 9px 34px #07100fcc;border-radius:14px;text-align:center;z-index:4}
#ko-preview strong{display:block;font:500 21px/1.16 var(--serif);margin:4px auto}
#ko-preview small{font:600 11px var(--sans);color:var(--accent);text-transform:uppercase;letter-spacing:.14em}
#ko-preview span{font:13px var(--sans);color:var(--muted)}
#ko-haven .ko-cont{grid-column:1/-1;display:flex;align-items:center;gap:16px;background:#16261e;padding:16px 20px;border:1px solid var(--line);color:var(--ink);border-radius:14px;margin-top:16px;cursor:pointer;text-align:left}
#ko-haven .ko-cont[hidden],#ko-preview[hidden],.ko-menu{display:none}
.ko-cont span,.ko-cont small{color:var(--accent);font:600 13px var(--sans);flex-shrink:0}
.ko-cont small{margin-left:auto}
.ko-cont b{font:500 20px var(--serif);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#ko-side .ko-book{display:flow-root;background:#fff1bd07;min-height:108px;padding:12px 10px}
#ko-side .ko-jacket,.ko-library .card.book .ko-jacket{float:left;display:grid;place-items:center;width:49px;height:74px;box-shadow:1px 3px 6px #0008,inset 4px 0 1px #0006,inset 6px 0 1px #ffffff25;outline:1px solid #d9bb6d8a;outline-offset:-6px;background:linear-gradient(125deg,#fff2,transparent),hsl(var(--cover) 35% 22%);color:#e3c487;font:24px Georgia;border-radius:3px 5px 5px 3px;margin:0 12px 8px 0}
.ko-library #main>#hook{margin:26px auto 16px;max-width:820px;border:0;text-align:center;padding:18px 0}
.ko-library #main>#hook .hk{letter-spacing:.15em;margin-bottom:5px}
.ko-library #main>#hook a{font-size:1.28rem}
.ko-library #main>section:not(#tree):not(#orchard){border-top:1px solid var(--line);padding-top:24px}
.ko-library #main>section h2{font-weight:500}
#ko-volume[open],#ko-read:not(.light){background:linear-gradient(#071512de,#14231ad9 65%,#081611ec),var(--ko-forest) center/cover fixed}
@media(max-width:960px){
 .ko-library #ko-haven{padding-top:17px}
 #ko-view button{padding:7px 9px;font-size:13px}
 #main:has(> #tree #ktTree) #ko-haven .figures{gap:8px}
 #ko-side{padding:14px 12px}
}
@media(max-width:820px){
 .ko-library .kt-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:8px 14px;justify-content:space-between}
 .ko-library .kt-bar .brand{font-size:16px;margin-right:auto}
 .ko-library .kt-bar .nav{display:none}
 .ko-library .kt-bar .nav.ko-expanded{display:flex;flex-basis:100%;flex-wrap:wrap;mask-image:none;margin:0;padding:0}
 .ko-library .kt-bar .ko-menu{display:block;border:0;color:var(--accent);padding:6px;background:none;font:600 13px var(--sans)}
 .ko-library .kt-bar .adult-toggle{padding:6px;font-size:12px}
 .ko-library .adult-note{font-size:12px;padding:7px 14px;gap:6px}
 .ko-library .adult-note .an-actions{margin:0}
 .ko-library #ko-haven{display:block}
 #ko-view{margin:9px 0 0;justify-content:space-evenly;padding:2px}
 #ko-view button{flex:auto;min-height:40px}
 #ko-haven .hero h1{text-align:center}
 #main:has(> #tree #ktTree) #ko-haven .figures{justify-content:center;flex-wrap:wrap;gap:4px 10px}
 #main:has(> #tree #ktTree) #ko-haven .figures li{font-size:11px}
 #main:has(> #tree #ktTree) #ko-haven .figures b{font-size:13px}
 #orchard{margin-top:22px;scroll-margin-top:85px}
 #orchard .ko-world{height:clamp(345px,104vw,552px)}
 #orchard[data-detail] .ko-world{height:clamp(255px,68vw,345px)}
 #orchard .ko-world:after{inset:-7% -18% -2%}
 #orchard .ko-tools{bottom:0}
 #ko-stage{inset:9px -7px 42px}
 #ko-side{height:auto;max-height:none;margin-top:12px;padding:12px;scroll-margin-top:64px}
 #ko-side .ko-grid{height:auto;grid-template-rows:none;grid-template-columns:1fr 1fr;column-gap:8px}
 #orchard #ko-side .ko-row{padding:5px 1px;gap:6px;font-size:13px;min-height:44px}
 #orchard #ko-side .ko-row small{font-size:11px}
 #ko-side .ko-number{width:24px;height:24px}
 .ko-library #main #ko-haven .ko-cont{flex-wrap:wrap;gap:5px;padding:11px 14px}
 .ko-cont b{flex-basis:100%;order:2}
 .ko-library #main>#hook{margin-top:0}
 #ko-preview strong{font-size:17px}
}
@media(max-width:370px){
 #ko-side .ko-grid{grid-template-columns:1fr}
 #main:has(> #tree #ktTree) #ko-haven .figures li:nth-child(3){display:none}
 #ko-view button{padding:5px 6px;font-size:12px}
 .ko-library .kt-bar .brand svg{display:none}
 .ko-library .kt-bar{gap:5px;padding-inline:10px}
}
.ko-library #ko-haven>.hero,.ko-library #ko-view,.ko-library #ko-haven .ko-cont{position:relative;z-index:4}
.ko-library #main{overflow-x:clip}
.ko-library #ko-haven:before{inset:0}
#ko-haven .ko-world:after{top:-10%;bottom:-10%;mask-image:linear-gradient(90deg,transparent,#000 16%,#000 81%,transparent)}
.ko-library #main>#hook{border:0}
#ko-haven .ko-world:before{bottom:7%;opacity:.7}
.ko-library .ko-about{font-size:.87rem;text-align:center;color:var(--muted);margin:34px auto 0}
@media(max-width:820px){
 .ko-library .kt-bar{display:grid;grid-template-columns:minmax(0,1fr) auto auto;grid-template-areas:"bra toggle menu" "nav nav nav";column-gap:6px;row-gap:0}
 .ko-library .kt-bar .brand{grid-area:bra;margin:0;font-size:clamp(14px,4.1vw,17px)}
 .ko-library .kt-bar .ko-menu{grid-area:menu;padding:8px 0}
 .ko-library .kt-bar .adult-toggle{grid-area:toggle}
 .ko-library .kt-bar .nav{grid-area:nav;min-width:0}
 .ko-library #ko-haven .ko-world:after{top:-5%;bottom:-1%}
 #ko-haven #ko-side{margin-top:10px}
 #ko-view{margin-bottom:12px}
 #ko-haven #orchard{margin-top:21px}
}

.ko-library .card.book .fruitdot{display:none}
.ko-library .card.book .ko-jacket{grid-row:1/3;margin:0 8px 0 0}
.ko-library .card.book{display:grid;align-items:start;grid-template-columns:auto 1fr;gap:5px 10px;background:linear-gradient(112deg,#1b2b23,#101e1a);border:1px solid var(--line)}
.ko-library .card.book:hover{border-color:var(--accent)}
.ko-library .card.book .ct,.ko-library .card.book .cm{grid-column:2}
.ko-library #main #hook{border:0;padding-inline:12px}
.ko-library .tvn-card,.ko-library .spark-box{background:linear-gradient(130deg,#192a22,#0e1e18);border-color:#e6b9634d}
#ko-volume canvas{cursor:grab}
#ko-volume canvas:active{cursor:grabbing}
#ko-volume .kv-bottom input{height:26px}

.ko-library #main:has(> #tree #ktTree)>#hook{position:relative;z-index:1;border-left:0}
#ko-haven .ko-world:after{background-image:linear-gradient(#0b1714,transparent 20%,transparent 76%,#0b1714 96%),var(--ko-forest)}
#ko-catalog .ko-catalog-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:18px}
#ko-catalog h2{margin:0;font:500 2rem var(--serif)}
#ko-catalog select{font:inherit;background:var(--bg2);color:var(--ink);padding:10px;border:1px solid var(--line);border-radius:9px}
#ko-catalog button.card{font-family:var(--sans);text-align:left;color:var(--ink);cursor:pointer;grid-template-rows:1fr auto}
#ko-catalog button.card .cm{line-height:1.4}
#ko-catalog button.card .ct{font:500 1.1rem/1.23 var(--serif)}
#ko-catalog .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,318px),1fr))}
.ko-library #main #ko-catalog{margin-top:36px;position:relative;z-index:2}
.ko-library #ko-view button,.ko-library .kt-bar .ko-menu{min-height:44px}
.ko-library .kt-bar .ko-menu{padding-inline:8px}
@media(max-width:820px){.ko-library .kt-bar{grid-template-columns:1fr auto;grid-template-areas:"bra menu" "nav nav"}}
#ko-catalog{scroll-margin-top:80px;padding-bottom:2rem}
#ko-catalog [hidden]{display:none!important}
#ko-catalog input{width:100%;box-sizing:border-box;font:16px var(--sans);padding:13px;border-radius:10px;background:var(--bg2);color:var(--ink);border:1px solid var(--line)}
#ko-catalog .ko-summary{display:flex;justify-content:space-between;gap:8px;margin:12px 0 18px;font-size:14px}
.ko-case{position:relative;isolation:isolate}
.ko-case img{display:block;width:100%;height:auto}
.ko-bindings{position:absolute;inset:0}
#ko-catalog .ko-bindings>*{display:block;position:absolute;background:none;border:none;margin:0;padding:0;cursor:pointer;border-radius:3px;transition:box-shadow .18s}
#ko-catalog .ko-bindings>*:is(:hover,:focus-visible){box-shadow:0 0 0 2px #ffe3a9,0 0 20px #ffdc88aa;z-index:1}
#ko-catalog .ko-result{display:grid;align-content:start;text-align:left;font:1.15rem/1.3 var(--serif);background:var(--bg2);padding:16px;color:var(--ink);border:1px solid var(--line);border-radius:10px;cursor:pointer;gap:8px}
#ko-catalog .ko-result small{font:14px/1.5 var(--sans)}
#ko-catalog .ko-result:hover{border-color:#edcb94}
#ko-catalog .ko-actions{display:flex;gap:4px;margin:0}
#ko-catalog .ko-actions button{cursor:pointer;font:14px var(--sans);border-radius:8px;border:1px solid var(--line);background:var(--bg2);color:var(--ink);padding:12px}
#ko-catalog .ko-actions [aria-pressed=true]{background:#eac890;color:#18251f}
@media(max-width:420px){#ko-catalog h2{font-size:1.5rem}#ko-catalog .ko-actions button{padding:12px 8px}}
#ko-catalog .ko-current{cursor:pointer;width:100%;text-align:left;display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;margin:0 0 14px;padding:14px 16px;color:#eac890;background:var(--bg2);border:1px solid var(--line);border-radius:10px;font:14px var(--sans)}
#ko-catalog .ko-current b{flex:1 1 240px;color:var(--ink);font:1.15rem var(--serif)}
#ko-catalog input::placeholder{color:#b2c3bb;opacity:1}
#research{position:relative;z-index:2;margin:38px 0;scroll-margin-top:78px;border-block:1px solid var(--line);padding:24px 0 28px;--gold:#eac890;color:var(--ink);font-family:var(--sans)}
#research h2,#research h3{margin:0;font:500 2.1rem/1.15 var(--serif);letter-spacing:-.025em}
#research h3{font-size:1.4rem;margin:6px 0}
#research .rs-row,#research .rs-tools,#research .rs-tabs{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between}
#research .rs-row{margin:0 0 15px}
#research .rs-tools{justify-content:flex-start;margin-top:16px}
#research :is(button,select,input,textarea){background:var(--bg2);border:1px solid var(--line);border-radius:10px;color:var(--ink);font:500 15px/1.3 var(--sans);padding:11px 14px;min-height:44px;max-width:100%;box-sizing:border-box;min-width:0}
#research :is(select,button){cursor:pointer}
#research input{flex:1 1 150px;font-size:16px;padding:14px}
#research :is(input,textarea)::placeholder{color:#b4c2bb}
#research :is(button:hover,select:hover){border-color:var(--gold)}
#research :is(button[aria-pressed=true],form button,.rs-tools button:first-child){background:var(--gold);color:#17281e}
#research button:disabled{opacity:.45;cursor:default}
#research .rs-tools :is(button,a){font-size:14px;padding:9px 11px}
#research small{color:#bfcbc3;line-height:1.55;font-size:14px;overflow-wrap:anywhere}
#research .rs-grid,#research .rs-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:14px 0}
#research .rs-card{border:1px solid var(--line);border-radius:16px;background:linear-gradient(130deg,#192e24,#101f1a);padding:clamp(16px,2vw,28px);overflow-wrap:anywhere}
#research .rs-card strong{display:block;font:500 14px var(--sans);color:var(--gold);margin-bottom:12px}
#research blockquote{font:400 1.16rem/1.62 var(--serif);margin:20px 0 14px;padding:0;border:0;white-space:pre-line;color:#f5eedb}
#research mark{background:#ebce87;color:#30250f;border-radius:3px}
#research .rs-col select{display:block;width:100%;margin-bottom:10px}
#research .rs-col blockquote{max-height:49vh;overflow:auto;padding-right:6px}
#research textarea{width:100%;display:block;margin:15px 0;min-height:100px;font-size:16px}
#research .rs-message:not(:empty){position:fixed;z-index:100;bottom:22px;left:50%;transform:translateX(-50%);background:#ffe6ae;color:#152217;padding:12px 18px;border-radius:15px;width:max-content;max-width:88vw;box-shadow:0 12px 45px #0006}
body.ko-library #btr-reader [hidden],body.ko-library #btr-reader[hidden]{display:none!important}
body.ko-library #btr-reader{z-index:100000}
@media(max-width:760px){
 #research .rs-grid,#research .rs-columns{grid-template-columns:minmax(0,1fr)}
 #research .rs-tabs{width:100%;gap:4px;display:grid;grid-template-columns:1fr 1fr}
 #research .rs-tabs button{font-size:14px;padding-inline:6px}
 #research .rs-row>select{width:100%}
 #research .rs-col blockquote{max-height:32vh}
 #research .rs-card{padding:16px}
}

/* A single reading room, with a subject index at the edge of the canopy. */
body.ko-library #main>section[hidden],body.ko-library #ko-haven[hidden],.ko-dock,#orchard.flat .ko-world{display:none!important}
.ko-library .kt-bar .nav a[aria-current=page],.ko-dock [aria-current=page]{color:#f2cd91;background:none;border-bottom:1px solid #dcb97f;border-radius:0}
.ko-library #main{min-height:85svh}
#orchard{grid-template-columns:clamp(309px,28vw,358px) minmax(0,1fr)}
#orchard.flat{grid-template-columns:1fr}
#orchard.flat #ko-side{height:auto}
#orchard.flat .ko-grid{grid-template-columns:1fr 1fr;grid-template-rows:none}
#ko-side{background:linear-gradient(100deg,#0c1c16ab,transparent);border:0;border-top:1px solid #b99a635c;border-bottom:1px solid #b99a635c;border-radius:0;padding:14px 8px;scrollbar-width:thin}
#orchard #ko-side .ko-row{font:500 clamp(15px,1.24vw,18px)/1.13 var(--serif);padding:5px 2px;min-height:40px;gap:10px}
#orchard #ko-side .ko-row small{font:20px var(--serif);color:#baa478}
#ko-side .ko-number{flex:none;font:500 13px var(--sans)}
#ko-side .ko-head{font-size:12px;color:#e5c995}
#ko-side h2{font:500 1.86rem/1.12 var(--serif);margin:16px 0;color:#ffe8bf}
#ko-view{background:none;border:0}
#ko-view button,#orchard .ko-tools button,#research button,#ko-catalog .ko-actions button{border-radius:5px}
#ko-view [data-explore]{color:#eed3a2;border-left:1px solid #dfc79544;padding-left:18px;border-radius:0}
#ko-view [aria-pressed=true]{color:#f6d9ac;background:#dac48712}
#ko-side .ko-topics{display:grid;margin-bottom:18px}
#ko-side .ko-topics button,#ko-side .ko-shelf-link,#ko-side [data-back]{display:flex;align-items:center;justify-content:space-between;text-align:left;padding:10px 3px;font:500 17px var(--serif);min-height:44px;background:none;border-radius:0;border:0;border-bottom:1px solid var(--line)}
#ko-side .ko-topics span,#ko-side .ko-shelf-link,#ko-side [data-back]{color:#ebc58d}
#ko-side .ko-shelf-link,#ko-side [data-back]{font:500 14px var(--sans);border:0}
#ko-side .ko-book{border:0;border-top:1px solid var(--line);background:transparent;padding:12px 2px;border-radius:0}
#ko-stage .ko-dot{font:600 14px var(--serif);border:1px solid #e5ca88a1;background:#132b20ed;box-shadow:0 3px 12px #000a}
#ko-stage .ko-dot:is(:hover,.ko-highlight){background:#f1cf94;color:#172b20}
#ko-catalog .ko-context,.rs-trail{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}
#ko-catalog .ko-context button,#research .rs-trail button{padding:7px 0;border:0;background:none;color:#edd0a2;cursor:pointer;font:500 15px var(--sans);text-align:left;min-height:44px}
#ko-catalog .ko-bindings .ko-dim{background:#0b130fbd;box-shadow:0 0 9px 4px #0b130fab}
#ko-catalog .ko-bindings:has(.ko-dim)>:not(.ko-dim){box-shadow:0 0 0 2px #ffda96,0 0 24px #ffc87688}
#ko-catalog .ko-result,#research .rs-card{border:0;border-top:1px solid #d6be8852;border-radius:0;background:linear-gradient(#dbc99308,transparent);padding:20px 10px}
#ko-catalog .grid{margin-top:24px}
#research{margin:0 auto;max-width:1120px;border:0}
#research h2,#ko-catalog h2{font:500 clamp(2rem,3.8vw,3.4rem)/1.1 var(--serif);color:#ffedc9}
#research .rs-shelf{display:flex;gap:clamp(18px,3.5vw,46px);padding:20px 12px 26px;overflow:auto;align-items:flex-start;margin-bottom:26px;background:linear-gradient(transparent 60%,#80653a14);border-bottom:4px double #d6b77a66}
#research .rs-shelf>div{width:168px;flex:none;text-align:center}
#research .rs-shelf button{border:0;background:none;padding:0;color:#e1bd84;line-height:1.4;font-size:13px}
#research .rs-shelf button:first-child{display:grid;gap:8px;width:100%;color:#f4e9cd}
#research .rs-shelf b{font:500 16px/1.18 var(--serif);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#research .rs-shelf small{font-size:12px}
#research .rs-shelf .rr-cover{width:112px;font-size:12px;aspect-ratio:2/3;margin:0 auto 6px;box-shadow:1px 2px #d4b67e,3px 4px #7a6745,4px 5px #cbb88f,6px 13px 20px #0008;transition:transform .24s}
#research .rs-shelf button:hover .rr-cover{transform:translateY(-4px)}
#research .rs-card figure{float:right;width:37%;margin:12px 0 14px 15px}
#research .rs-card img{display:block;width:100%;max-height:230px;object-fit:contain;background:#e9ddbd;filter:sepia(.18)}
#research figcaption{font:italic 14px/1.3 var(--serif);padding-top:5px;color:#dac9a9}
#research .rs-tools{clear:both;gap:4px}
#research .rs-tools :is(button,a){border:none;background:transparent;color:#e4c99a;padding-inline:8px}
#research .rs-tools button:first-child{background:#dfc590;color:#172420;padding-inline:18px}
#research .rs-personal{margin:16px 0 34px}
#research .rs-personal>div{display:flex;align-items:center;justify-content:space-between;border-top:1px solid var(--line)}
#research .rs-personal button{background:none;border:none;text-align:left;color:#edca94}
#research .rs-personal button:first-child{font:500 19px var(--serif);color:var(--ink)}
#research .rs-personal button:last-child{flex:none}
#research .rs-tabs:has(>button:only-child),#research .rs-tabs:not(:has(button:not([hidden]))){display:none}
#research .rs-message{pointer-events:none}
@media(max-width:820px){
 .ko-library .kt-bar .nav{display:none!important}
 .ko-library .kt-bar{display:flex;justify-content:center}
 .ko-library .kt-bar .brand{margin:0 auto}
 body.ko-library{padding-bottom:calc(70px + env(safe-area-inset-bottom))}
 body.ko-library .ko-dock{position:fixed;display:grid!important;bottom:0;left:0;right:0;background:#0d1d17f7;border-top:1px solid #b490574d;grid-template-columns:repeat(4,1fr);z-index:450;box-shadow:0 -6px 25px #07120c80;padding:0 6px env(safe-area-inset-bottom)}
 .ko-dock a{font:500 14px var(--sans);text-decoration:none;text-align:center;display:grid;place-content:center;color:#efeadb;min-height:57px}
 .ko-dock [aria-current=page]{border-bottom:0;box-shadow:inset 0 2px #e8c68c;background:#e4b0750a}
 #ko-haven #orchard{display:flex;flex-direction:column;margin-top:14px}
 #orchard .ko-world{order:-1;height:clamp(280px,92vw,440px)}
 #orchard[data-detail] .ko-world,#ko-haven:has(#orchard[data-detail]) .hero,#ko-haven:has(#orchard[data-detail]) #ko-view{display:none}
 #ko-haven:has(#orchard[data-detail]) #orchard{margin-top:0}
 #ko-haven #ko-side{padding:6px 3px;height:auto}
 #ko-side .ko-grid,#orchard.flat .ko-grid{grid-template-columns:1fr;gap:0}
 #orchard #ko-side .ko-row{min-height:48px;font-size:17px}
 #ko-side .ko-topics button{font-size:19px;min-height:51px}
 #ko-view button{font-size:13px;padding:6px;min-height:42px}
 #ko-view [data-explore]{padding-left:8px}
 #research,#ko-catalog{scroll-margin-top:48px}
 #research .rs-cols,#research .rs-grid{grid-template-columns:minmax(0,1fr)}
 #research .rs-shelf{gap:16px;padding-inline:0;scroll-snap-type:x proximity}
 #research .rs-shelf>div{width:137px;scroll-snap-align:start}
 #research .rs-tabs{display:flex;width:auto}
 #research .rs-message:not(:empty){bottom:calc(68px + env(safe-area-inset-bottom))}
 .ko-library #main{padding-bottom:14px}
}
@media(prefers-reduced-motion:reduce){#research .rs-shelf .rr-cover{transition:none}}
#ko-haven.flat #tree .tree-key{display:none!important}
#ko-haven.flat #tree{grid-column:1/-1}
#ko-haven.flat:has([data-detail]) #tree{display:none}
#ko-haven #orchard.flat #ko-side:has(h2){max-width:700px;margin:auto;width:100%}
#ko-haven.flat .tree-stage{max-height:65vh}
#ko-haven.flat svg.tree{max-height:63vh}
#ko-side .ko-book .ko-jacket{background:linear-gradient(100deg,#0005,transparent 15%),hsl(var(--cover) 22% 22%);color:#e6cd94}
#ko-stage .ko-dot{border-color:hsl(var(--h) 45% 68%)}
@media(max-width:820px){
 #ko-catalog.filtered{display:flex;flex-direction:column}
 #ko-catalog.filtered .ko-case{order:2;margin-top:18px}
 #ko-catalog.filtered .grid{margin-top:0}
 #ko-catalog.filtered .ko-result{padding:14px 4px}
 #ko-haven #ko-view:has([data-resume]:not([hidden])) button{font-size:12px;padding-inline:4px}
 #ko-haven:has([data-detail]) .ko-cont{display:none}
}
/* Source plates, cloth bindings and the reader's shelves */
#ko-side .ko-plate{display:flex;align-items:center;gap:14px;width:100%;text-align:left;border:0;border-block:1px solid #dbc08644;background:#b0996610;border-radius:0;margin:0 0 8px;padding:9px 10px;color:#e9d4ac;font:italic 16px/1.24 var(--serif)}
#ko-side .ko-plate img:not(.rr-cover-real){width:42%;height:88px;object-fit:contain;background:#e5d7b7;filter:sepia(.32)}
#ko-side .ko-source>.rr-cover,#ko-side .ko-book .rr-cover{width:49px;font-size:5px;flex:none}
#ko-side .ko-book .rr-cover{float:left;margin-right:12px}
#research .rs-lead{background:radial-gradient(ellipse at 20% 0,#31433170,transparent),linear-gradient(110deg,#1b3026,#12221c);border:1px solid #cbb48054;border-inline:0;display:flow-root;padding:clamp(17px,3vw,38px);margin-top:22px}
#research .rs-lead blockquote{font:400 clamp(20px,1.64vw,26px)/1.5 var(--serif);max-width:54em;text-wrap:pretty}
#research .rs-lead figure{width:32%;margin:5px 0 20px 34px}
#research .rs-lead img{max-height:282px}
#research mark{color:inherit;background:#e1be7226;border-bottom:1px solid #ddb36f}
#research .rs-shelf,#ko-catalog .ko-gathered{display:flex;gap:24px;align-items:start;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:thin;padding:30px 16px 25px;margin:18px 0 30px;background:linear-gradient(transparent 25%,#39271933),linear-gradient(0deg,#1f1007 0,#9e6940 3px,#4a2a16 6px,#8e5a32 10px,#23160c 12px,transparent 32px),radial-gradient(ellipse at 50% 90%,#53331c70,transparent 75%);border:0;justify-content:safe center}
#ko-catalog .ko-gathered>div,#research .rs-shelf>div{width:170px;text-align:center;flex:none;scroll-snap-align:start}
#ko-catalog .ko-gathered button,#ko-catalog .ko-gathered a{background:none;color:var(--ink);width:100%;border:0;display:grid;gap:9px;cursor:pointer;font-family:var(--serif)}
#ko-catalog .ko-gathered .rr-cover,#ko-catalog .ko-gathered button>img,#ko-catalog .ko-gathered a>img{margin:auto;display:flex;width:126px;aspect-ratio:2/3;font-size:12px;box-shadow:3px 2px #cfb986,7px 8px 19px #0007}
#ko-catalog .ko-gathered .rr-cover:hover{transform:translateY(-4px)}
#ko-catalog .ko-gathered b{font-size:17px;font-weight:500}
#ko-catalog .ko-gathered small{font:13px var(--sans);color:#ccc5ad}
#research .rs-shelf .rr-cover{width:125px}
#research .rs-shelf b{display:block;overflow:visible;font-size:17px}
#research .rs-shelf>div>button:last-child{font-size:14px;min-height:42px}
#research .rs-tools .rs-options{display:flex;align-items:center;flex-wrap:wrap}
#research .rs-options summary,#research .rs-manage summary{cursor:pointer;color:#e6c895;font:500 14px var(--sans);padding:14px 9px}
#research .rs-options[open]{flex-basis:100%}
#research .rs-options[open] summary{border-top:1px solid var(--line)}
#research .rs-tools .rs-options button{background:none;color:#eed2a1;min-height:44px}
#research .rs-gallery{display:grid;grid-template-columns:repeat(4,1fr);gap:15px;margin:15px 0 32px}
#research .rs-gallery button{padding:0;background:none;border:none;color:#efe4cc;text-align:left;font:17px/1.3 var(--serif);align-self:start}
#research .rs-gallery img{width:100%;height:162px;object-fit:contain;background:#ebdfc4;filter:sepia(.28);display:block;margin-bottom:12px}
#research .rs-explore{margin:30px 0}
#research .rs-explore .rs-trail,#research .rs-trail:last-child{justify-content:start;gap:5px 20px}
#research .rs-explore h3,#research .rs-personal+h3,#research .rs-resume+h3{margin:24px 0 12px}
#research .rs-explore>button,#research .rs-personal>button{border:0;text-align:left;display:block;border-bottom:1px solid #c7b58a33;background:none;border-radius:0;width:100%;padding:12px 0;color:#eee0c1;font:18px var(--serif)}
#research .rs-resume{display:flex;align-items:center;justify-content:center;width:100%;padding:32px;gap:36px;background:radial-gradient(ellipse at 50% 20%,#724e2a66,transparent),#191c14;border:1px solid #ebc67f44;border-radius:0;text-align:left;margin-bottom:26px}
#research .rs-resume b{display:block;margin:10px 0;font:500 clamp(22px,3vw,36px)/1.15 var(--serif);color:#f7e8c9}
#research .rs-resume>.rr-cover{width:148px;font-size:14px;box-shadow:2px 2px #a68650,4px 4px #c7ae84,10px 15px 24px #0009;transform:rotate(-4deg)}
#research .rs-resume em{display:block;font:500 15px var(--sans);color:#f0c885;margin-top:15px}
#research .rs-manage{display:inline-block;vertical-align:top;margin-right:12px}
#research .rs-manage[open]{display:block}
#research .rs-sides{display:none}
@media(max-width:760px){
 #research .rs-sides{display:grid;grid-template-columns:1fr 1fr;gap:7px;position:sticky;top:48px;z-index:4;background:#0d1b16;padding:6px 0}
 #research .rs-sides button{text-overflow:ellipsis;white-space:nowrap;overflow:hidden;padding:8px;font-size:14px}
 #research .rs-columns[data-side="0"]>.rs-col+*,#research .rs-columns[data-side="1"]>.rs-col:first-child{display:none}
 #research .rs-col blockquote{max-height:43svh}
 #research .rs-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
 #research .rs-gallery img{height:122px}
 #research .rs-shelf>div,#ko-catalog .ko-gathered>div{width:138px}
 #research .rs-shelf,#ko-catalog .ko-gathered{gap:16px;padding-inline:4px}
 #research .rs-lead figure{width:36%;margin:10px 0 10px 12px}
 #research .rs-lead blockquote{font-size:19px}
 #research .rs-resume{gap:20px;padding:20px 14px}
 #research .rs-resume>.rr-cover{width:84px;font-size:9px;flex:none}
 #research .rs-card figcaption{font-size:12px}
 #research .rs-tools{gap:1px}
 #research .rs-tools :is(button,summary){font-size:13px;padding:10px 6px}
 #research .rs-tools button:first-child{padding:10px}
}
@media(min-width:821px) and (max-height:820px){
 #ko-haven #ko-side{height:max(550px,calc(100svh - 195px));padding:6px 8px}
 #ko-haven #ko-side .ko-row{min-height:36px;padding:3px;font-size:16px}
 #ko-haven #orchard{margin-top:6px}
 #main #ko-haven{padding-top:14px}
}
#research .rs-trail{flex-wrap:wrap}
#research .rs-explore .rs-trail{display:flex;gap:4px 24px;flex-wrap:wrap}
#research .rs-card{scroll-margin-top:72px}
#research .rs-card.rs-return{border-top-color:#ebbf79}
#research .rs-lead:has(figure) .rs-tools{clear:none}
#research .rs-lead:has(figure){min-height:260px}
#research .rs-lead figure img{max-height:245px}
#research .rs-explore>button:hover,#research .rs-personal>button:hover,#research .rs-trail button:hover{text-decoration:underline}
#research .rs-options[open] summary{display:inline-block}
@media(max-width:760px){
 #research .rs-explore .rs-trail{display:grid;grid-template-columns:1fr 1fr;gap:3px 14px}
 #research .rs-explore .rs-trail button{border-bottom:1px solid #cdb07b35;border-radius:0}
 #research .rs-trail:last-child button{min-width:33%}
 #research .rs-lead:has(figure) .rs-tools{clear:both}
 #research .rs-lead figcaption{overflow-wrap:anywhere}
 #research .rs-lead figure{margin-top:18px}
 #research .rs-explore h3{font-size:1.48rem}
}
`;var C1="/site/orchard/forest.webp",Qn=n=>document.querySelector(n),Wt=(n,e={})=>Object.assign(document.createElement(n),e),Tt=n=>String(n).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"),rs=(n,e)=>{try{return JSON.parse(localStorage.getItem("ko-"+n))??e}catch{return e}};function as(n,e){try{return localStorage.setItem("ko-"+n,JSON.stringify(e)),!0}catch{return!1}}var R1=new URL("./",document.baseURI),I1=n=>new URL(n,R1).href;async function P1(){let n=Qn("#tree"),e=window.koIndex||await fetch(I1("search.json")).then(w=>w.json()),t=await Un(),i=new Map(t.map(w=>[w.slug,w])),r=[...n.querySelectorAll(".tree-key button")],a=e.filter(w=>w.k==="Book"),s=e.filter(w=>w.k==="Chapter"),o=r.map((w,P)=>{let J=e.find(de=>de.k==="Branch"&&de.u==="areas/"+w.dataset.branch+"/");return{...J,h:w.style.getPropertyValue("--h"),name:J.t,area:w.dataset.branch,topics:Gu[w.dataset.branch],books:a.filter(de=>de.a===J.t)}});a.forEach(w=>{w.ch=s.filter(P=>P.u.startsWith(w.u)).sort((P,J)=>parseInt(P.u.split("/").pop())-parseInt(J.u.split("/").pop())),[w.name,w.by]=w.t.split(" \u2014 ")});let l=rs("marks",{}),c=rs("saved",[]),d=rs("last",""),u=w=>w.u.split("/")[1],h=w=>({slug:u(w),title:w.name,author:w.by,url:"/archive#read/"+u(w)}),p=w=>Kr(h(w))||c.includes(w.u);function x(w){let P=c.includes(w.u);return P&&(c=c.filter(J=>J!==w.u),as("saved",c)),(!P||Kr(h(w)))&&ys(h(w)),p(w)}let y=Wt("div",{id:"ko-view"}),f=Wt("section",{id:"orchard"});document.head.append(Wt("style",{textContent:im})),y.innerHTML='<button data-mode="3d">3D tree</button><button data-mode="2d">2D tree</button><button data-explore>Discover</button><button data-resume hidden>Resume</button><small>Drag to turn \xB7 Pick an apple to open a book</small>',f.innerHTML='<div id="ko-side" aria-label="Explore branches" role="region"></div><div class="ko-world"><div id="ko-stage"></div><div class="ko-tools">'+[["left","\u21B6","Rotate left"],["out","\u2212","Zoom out"],["home","Reset","Reset tree"],["in","+","Zoom in"],["right","\u21B7","Rotate right"],["motion","\u2161","Pause breeze"]].map(([w,P,J])=>'<button data-op="'+w+'" aria-label="'+J+'">'+P+"</button>").join("")+"</div></div>";let m=Wt("div",{id:"ko-haven"}),v=Qn("#main .hero");n.before(m),m.append(v,y,f),document.head.append(Wt("style",{textContent:Wu.replaceAll("#archive-market","body.ko-library")})),document.body.classList.add("ko-library"),document.body.style.setProperty("--ko-forest","url("+C1+")");let A=Qn(".kt-bar .nav");A.innerHTML=["Tree","Library","Search","My library"].map((w,P)=>'<a href="#'+["tree","library","search","projects"][P]+'" data-page="'+P+'">'+w+"</a>").join("");let T=[...A.children],S=A.cloneNode(!0);S.className="ko-dock",S.setAttribute("aria-label","Library navigation"),document.body.append(S);let M=0,g,_=!0,U="",I=["tree","library","search","projects"];function z(w){if(_||!g)return;let P="#"+w;P!==location.hash&&(history.pushState({browse:!0},"",new URL(P,location.href).href),U=P)}function X(){if(location.hash.startsWith("#read/")||U===location.hash&&g)return;_=!0;let[w,P,J]=location.hash.slice(1).split("/"),de=o.findIndex(C=>C.u==="areas/"+P+"/");de>=0?(F(0),Pe(de),o[de].topics[Number(J)]&&qe(Number(J)),w==="library"&&j(1)):w==="discover"?(F(2,0),g.show("Discover")):(w==="library"&&(V=-1,Ee=null),j(Math.max(0,I.indexOf(w)))),U=location.hash,_=!1}function F(w,P=w){M=w,m.hidden=w!==0,n.hidden=w!==0||fe!=="2d",O.hidden=w!==1,g.root.hidden=w<2,matchMedia("(prefers-reduced-motion:reduce)").matches||(w===0?m:w===1?O:g.root).animate([{opacity:.25,transform:"translateY(7px)"},{opacity:1,transform:"none"}],{duration:260,easing:"ease-out"});for(let J of[...T,...S.children])+J.dataset.page===P?J.setAttribute("aria-current","page"):J.removeAttribute("aria-current");w||document.dispatchEvent(new Event("ko-wake"))}function j(w){F(w),w!==1&&z(I[w]),w===0&&(ye(),Ge(fe)),w===1&&(Ee?.refs.length||Ee?.pdf?Ee.shelf():V>=0&&!o[V].books.length?Me(V,[...new Set(o[V].topics.flatMap(P=>P.refs.map(J=>J[0])))]):Me(V)),w===2&&g.search(),w===3&&g.show("Projects"),window.scrollTo({top:0,behavior:"instant"})}for(let w of[A,S])w.onclick=P=>{let J=P.target.closest("[data-page]");J&&(P.preventDefault(),j(+J.dataset.page))};let Y=Wt("button",{className:"ko-cont",hidden:!0});f.after(Y),Y.onclick=()=>y.querySelector("[data-resume]").click();let H=y.querySelector("small"),D=Qn(".foot"),Z=Qn(".kt-bar .brand");Z&&(Z.lastChild.textContent="Break Thy Rule",Z.href="https://breakthyrule.com/"),document.querySelectorAll('template[id^="kt-br-"]').forEach(w=>{for(let P of w.content.querySelectorAll(".eyebrow,.muted"))P.children.length||(P.textContent=P.textContent.replace(/(\d+) read/g,"$1 available").replace("Waiting next \xB7 water one to vote","Reading queue"))}),document.querySelectorAll("#hook, #tvn, .spark-of-day, #areas, .adult-toggle, #adultNote, #whatsnew, .hero .lede, .figures li:nth-child(3)").forEach(w=>w.remove());let O=Qn("#ko-catalog")||Wt("section",{id:"ko-catalog"});O.isConnected||Qn("#main>section:last-of-type").replaceWith(O);let $=window.showroomBooks||[],pe={desk:"desk-1b7186f9eb",tablet:"tablet-5e8a0f8591",large:"large-a76104af52",phone:"phone-330a29dcda"};O.innerHTML=`<div class="ko-catalog-head"><h2>Library</h2><div class="ko-actions"><button data-layout="case" aria-pressed="true">Bookcase</button><button data-layout="list" aria-pressed="false">List</button></div></div>
 <div class="ko-context"></div>
 <button class="ko-current" hidden></button>
 <input type="search" aria-label="Search titles, authors, subjects and chapter headings" placeholder="Title, author, subject or chapter heading">
 <div class="ko-summary"><span role="status"></span><a href="/archive.html#read">Archive \u2197</a></div>
 <div class="ko-case"><img alt="" loading="lazy"><div class="ko-bindings"></div></div><div class="grid" hidden></div>`;let _e=O.querySelector("input"),Ie=O.querySelector(".ko-case"),K=O.querySelector(".grid"),we=Wt("div",{className:"rs-shelf ko-gathered",hidden:!0});Ie.before(we);let be=[...$.map((w,P)=>({key:"pdf-"+P,title:w.title,by:w.author,area:w.tag,pdf:w.url})),...a.map((w,P)=>({key:w.u.split("/")[1],title:w.name,by:w.by,area:w.a,i:P}))];function Q(w,P,J=""){let de=Tt(w.title+" \u2014 "+w.by+(w.pdf?" \xB7 PDF \u2197":"")),C=w.pdf?"a":"button";return"<"+C+(w.pdf?' target="_blank" rel="noopener" href="'+Tt(w.pdf)+'"':' type="button" data-ref="'+w.i+'"')+' aria-label="'+de+'" title="'+de+'" '+J+">"+P+"</"+C+">"}let ne=null;function Me(w,P,J){z(w<0?"library":"library/"+o[w].u.split("/")[1]+(Ee?"/"+Ee.k:"")),ne=P||(w>=0?o[w].books.map(u):null),ne?.length||(ne=null);let de=O.querySelector(".ko-context");de.innerHTML=ne?"<button data-return>\u2190 "+Tt(J||o[w].name)+"</button><button data-clear>All titles</button>":"",O.classList.toggle("filtered",!!ne),_e.value="",ce(!1)}let ee;function ae(){let w=dh().name;ee!==w&&(ee=w,Ie.querySelector("img").src=window.koShelf?.[ee]||"/images/bookcase/"+pe[ee]+".webp",Ie.querySelector(".ko-bindings").innerHTML=be.map(P=>{let J=hh[ee][P.key];if(!J)return"";let[de,C,te,ve]=J;return Q(P,"",'data-key="'+P.key+'" style="left:'+de+"%;top:"+C+"%;width:"+te+"%;height:"+ve+'%"')}).join(""))}ae(),addEventListener("resize",ae);function xe(){let w=_e.value.toLowerCase().trim().split(/\s+/).filter(Boolean),P=de=>w.every(C=>de.toLowerCase().includes(C)),J=[];for(let de of be.slice().sort((C,te)=>C.title.localeCompare(te.title))){if(ne&&!ne.includes(de.key))continue;let C=[de.title,de.by,de.area,de.pdf?"PDF":""].join(" ");P(C)?J.push(Q(de,"<b>"+Tt(de.title)+"</b><small>"+Tt(de.by)+" \xB7 "+Tt(de.area)+(de.pdf?" \xB7 PDF \u2197":"")+"</small>",'class="ko-result"')):de.pdf||a[de.i].ch.forEach((te,ve)=>{let Re=te.t.split(" \u2014 ")[0];P(C+" "+Re)&&J.push('<button class="ko-result" data-ref="'+de.i+'" data-chapter="'+ve+'"><b>'+Tt(Re)+"</b><small>"+Tt(de.title)+" \xB7 "+Tt(de.by)+"</small></button>")})}if(K.innerHTML=J.join(""),we.hidden=!ne||K.hidden===!1,!we.hidden){Ie.hidden=!0,we.replaceChildren();for(let de of ne){let C=be.find(ve=>ve.key===de);if(!C)continue;let te=Wt("div",{innerHTML:Q(C,"<b>"+Tt(C.title)+"</b><small>"+Tt(C.by)+"</small>")});te.firstChild.prepend(C.pdf?Wt("img",{alt:"",src:$[+de.slice(4)].cover}):on(i.get(de))),we.append(te)}}O.querySelector("[role=status]").textContent=w.length?J.length?J.length+" result"+(J.length===1?"":"s"):"No matches in titles, authors, subjects or chapter headings.":ne?ne.length+" matching titles":a.length+" books \xB7 "+$.length+" PDFs"}function ce(w){Ie.hidden=w,K.hidden=!w;for(let P of O.querySelectorAll("[data-layout]"))P.setAttribute("aria-pressed",String(w===(P.dataset.layout==="list")));xe()}_e.oninput=()=>ce(!!_e.value.trim()),O.onclick=w=>{if(w.target.closest("[data-clear]")){Me(-1);return}if(w.target.closest("[data-return]")){Ee?qe(Ee.k):(F(0),Pe(V));return}let P=w.target.closest("[data-layout]");if(P){P.dataset.layout==="case"&&(_e.value=""),ce(P.dataset.layout==="list");return}let J=w.target.closest("[data-ref]");J&&N(a[+J.dataset.ref],J.dataset.chapter==null?null:+J.dataset.chapter)},ce(!1),n.addEventListener("click",w=>{let P=w.target.closest(".fruit,.limb-link,.tree-key button");if(!P||w.ctrlKey||w.metaKey)return;let J=a.find(C=>u(C)===P.dataset.id),de=r.findIndex(C=>C.dataset.branch===P.dataset.branch);!J&&de<0||(w.preventDefault(),w.stopPropagation(),J?N(J):Pe(de))},!0),D&&(D.innerHTML='<a href="/archive.html#read">Archive</a> \xB7 <a href="timeline.html">Timeline</a> \xB7 <span>Transcribed editions may contain OCR errors.</span>'),document.querySelectorAll(".tree .blabel,.tree .bcount,.tree-key button").forEach(w=>{for(let P of w.childNodes)P.nodeType===3&&(P.textContent=P.textContent.replace(/(\d+) read/g,"$1 available"))}),f.querySelector(".ko-world").prepend(H);let he=Wt("div",{id:"ko-preview",hidden:!0});f.querySelector(".ko-world").append(he);function Le(w,P){if(he.hidden=w===void 0,he.hidden)return;let J=o[w].books[P];he.innerHTML="<small>"+Tt(o[w].name)+"</small><strong>"+Tt(J.name)+"</strong><span>"+Tt(J.by)+"</span>"}let Ee=null,Te=null,ue,V=-1,fe="3d",W=null,me=Qn("#ko-side"),ke=()=>matchMedia("(max-width:820px)").matches;function R(){let w=a.find(J=>J.u===d);y.querySelector("[data-resume]").hidden=Y.hidden=!w;let P=O.querySelector(".ko-current");P.hidden=!w,w&&(P.innerHTML="<span>Continue reading</span><b>"+Tt(w.name)+"</b><span>Resume \u2192</span>",P.onclick=Y.onclick),w&&(Y.innerHTML="<span>Last opened</span><b>"+Tt(w.name)+"</b><small>Resume \u2192</small>")}function Ge(w){fe=w,f.hidden=!1,n.hidden=w==="3d",f.classList.toggle("flat",w==="2d"),w==="2d"?f.before(n):m.after(n),y.querySelectorAll("[data-mode]").forEach(P=>P.setAttribute("aria-pressed",P.dataset.mode===w)),m.classList.toggle("flat",w==="2d"),H.textContent=matchMedia("(pointer:coarse)").matches?"Tap for book \xB7 Hold for details \xB7 Drag to rotate":"Apples open books \xB7 Numbers select branches",as("mode",w)}function Xe(){me.scrollTop=0;let w=matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth";ke()||fe==="2d"?window.scrollTo({top:0,behavior:"instant"}):(y.getBoundingClientRect().top<0||me.getBoundingClientRect().bottom>innerHeight)&&y.scrollIntoView({block:"start",behavior:w})}let ze=w=>"<button data-back>\u2190 "+w+"</button>";function ye(){z("tree"),n.hidden=fe!=="2d",Ee=null,V=-1,W=null,ue?.focus(-1),f.removeAttribute("data-detail"),me.innerHTML='<div class="ko-head">Subjects <span>65 topics</span></div><div class="ko-grid">'+o.map((w,P)=>'<button class="ko-row" data-i="'+P+'"><span class="ko-number" style="--h:'+w.h+'">'+(P+1)+"</span>"+Tt(w.name)+'<small aria-hidden="true">\u203A</small></button>').join("")+"</div>",me.scrollTop=0;for(let w of me.querySelectorAll("[data-i]"))w.onpointerenter=()=>ue?.highlight(+w.dataset.i),w.onpointerleave=()=>ue?.highlight(-1),w.onfocus=w.onpointerenter,w.onblur=w.onpointerleave}let tt=w=>'<button class="ko-book" data-book="'+a.indexOf(w)+'"><span aria-hidden="true" class="ko-jacket" style="--cover:'+(a.indexOf(w)*53+138)%360+'">\u2766</span>'+Tt(w.name)+"<small>"+Tt(w.by)+"</small><small>"+(l[w.u]?"Resume":w.ch.length+" chapters")+(p(w)?" \xB7 Saved":"")+"</small></button>";function Pe(w,P,J){let de=o[w];if(P!==void 0){if(J?.inspect){Se(de.books[P]);return}let te=ue.snapshot(),ve=W,Re=V,Ue=scrollY;return W=de.books[P],ue.focus(w,P),Te=()=>{W=ve,V=Re,ue.restore(te),window.scrollTo({top:Ue,behavior:"instant"})},ie(J)}z("subject/"+de.u.split("/")[1]),Ee=null,V=w,W=null,ue?.focus(w),n.hidden=!0,f.dataset.detail="",me.innerHTML=ze("All subjects")+"<h2>"+Tt(de.t)+'</h2><div class="ko-topics">'+de.topics.map((te,ve)=>'<button data-topic="'+ve+'">'+Tt(te.name)+"<span>\u203A</span></button>").join("")+"</div>"+(de.books.length?'<button class="ko-shelf-link" data-related>On the shelf \xB7 '+de.books.length+" \u2197</button>"+de.books.map(tt).join(""):'<button class="ko-shelf-link" data-related>Related books \u2197</button>');let C=Hl[de.area];if(C){let te=Wt("button",{className:"ko-plate",title:C.title}),ve=Wt("img",{src:window.koPlates?.[C.src]||C.src,alt:C.cap});te.append(ve,Wt("span",{textContent:C.cap})),te.onclick=()=>nn(C.slug,C.c,Math.max(0,C.b)),me.querySelector("h2").after(te)}if(!C){let te=i.get(de.books.length?u(de.books[0]):de.topics.find(ve=>ve.refs.length)?.refs[0][0]);if(te){let ve=Wt("button",{className:"ko-plate ko-source"});ve.append(on(te,"rr-cover-s"),Wt("span",{textContent:te.title+" \xB7 "+te.year})),ve.onclick=()=>nn(te.slug),me.querySelector("h2").after(ve)}}for(let te of me.querySelectorAll("[data-book]")){let ve=i.get(u(a[+te.dataset.book]));ve&&te.querySelector(".ko-jacket").replaceWith(on(ve,"rr-cover-s"))}Xe()}function qe(w){let P=o[V],J=P.topics[w],de=[...new Set(J.refs.map(te=>te[0]))],C=J.name==="World's Fairs"?$.find(te=>te.file.includes("worlds-fairs")):null;C&&de.unshift("pdf-"+$.indexOf(C)),z("subject/"+P.u.split("/")[1]+"/"+w),Ee={...J,k:w,pdf:C,subject:P.name,back:()=>{F(0),Pe(V)},shelf:()=>{F(1),Me(V,de,J.name),window.scrollTo(0,0)}},F(2,0),g.topic(Ee),window.scrollTo(0,0)}let E=rs("pins",{});function b(){let w=0;for(let P of a){let J=vn(P.u.split("/")[1]);J?.c>=0&&(l[P.u]={n:J.c,b:J.b},J.at>w&&(w=J.at,d=P.u))}d&&(as("last",d),as("marks",l)),R()}function N(w,P=null,J=0){let de=w.u.split("/")[1],C=vn(de);return nn(de,P??C?.c??l[w.u]?.n??0,P==null?C?.b||0:J,{resumePage:P==null})}function ie(w){if(N(W),w&&!matchMedia("(prefers-reduced-motion: reduce)").matches){let P=Qn("#btr-reader");P&&P.animate([{opacity:0,transform:"scale(.55)",transformOrigin:w.x+"px "+w.y+"px"},{opacity:1,transform:"scale(1)"}],{duration:380,easing:"cubic-bezier(.2,.7,.2,1)"})}}async function se(w,P=!1,J=null){let de=W;if(!J)return N(de,P?null:w);let C=(await gn(de.u.split("/")[1])).chapters[w];N(de,w,Math.max(0,C.b.findIndex(te=>te[0]==="p"&&te[1].includes(J.text.slice(0,38)))))}document.addEventListener("btr:reader-closed",()=>{b(),M===3&&g.show("Projects"),Te?.(),Te=null,document.dispatchEvent(new Event("ko-wake"))});function Se(w){W=w,f.dataset.detail="",V=o.findIndex(de=>de.books.includes(w)),ue?.focus(V,o[V].books.indexOf(w));let P=l[w.u],J=p(w);if(me.innerHTML='<div class="ko-actions">'+ze(o[V].name)+'<button data-save aria-pressed="'+J+'">'+(J?"Saved \u2713":"Save")+"</button></div><h2>"+Tt(w.name)+"</h2><p>"+Tt(w.by)+'</p><button class="ko-primary" data-start>'+(P?"Resume":"Start reading")+" \u2192</button><p>"+Tt(w.a)+'</p><a rel="noopener" target="_blank" href="'+ju[w.u]+'">Original scan \u2197</a><div class="ko-head">'+w.ch.length+" chapters</div>"+w.ch.map((de,C)=>'<button class="ko-ch" data-ch="'+C+'">'+(P?.n===C?"\u25C6 ":"")+Tt(de.t.split(" \u2014 ")[0])+"</button>").join(""),E[w.u]?.length){let de=Wt("div",{innerHTML:'<div class="ko-head">Marked passages</div>'+E[w.u].map(({n:C,text:te},ve)=>'<button class="ko-ch" data-pin="'+ve+'"><small>'+Tt(i.get(u(w)).chapters[C])+"</small><br>"+Tt(te)+"\u2026</button>").join("")});me.querySelector("[data-start]").after(de)}Xe()}y.onclick=w=>{let P=w.target.closest("button");P&&(P.dataset.mode&&(ye(),Ge(P.dataset.mode)),P.hasAttribute("data-explore")&&(z("discover"),F(2,0),g.show("Discover"),window.scrollTo(0,0)),P.hasAttribute("data-resume")&&N(a.find(J=>J.u===d)))},f.onclick=w=>{let P=w.target.closest("button");if(!P)return;let J=P.dataset;if(J.op)J.op==="home"?ye():ue?.control(J.op);else if(J.i!=null)Pe(+J.i);else if(J.book!=null)Se(a[+J.book]);else if(J.topic!=null)qe(+J.topic);else if("related"in J){let de=o[V];F(1),Me(V,de.books.length?null:[...new Set(de.topics.flatMap(C=>C.refs.map(te=>te[0])))]),window.scrollTo(0,0)}else if("back"in J)W?Pe(V):(ye(),Xe());else if("save"in J){let de=x(W),C=as("saved",c);P.setAttribute("aria-pressed",de),P.textContent=de?C?"Saved \u2713":"Saved this session":"Save"}else if(J.pin!=null){let de=E[W.u][+J.pin];se(de.n,!1,de)}else J.ch!=null?se(+J.ch):"start"in J&&se(l[W.u]?.n||0,!0)};try{ue=nm(Qn("#ko-stage"),o,Pe,Le)}catch(w){console.warn("3D unavailable",w),f.querySelector(".ko-world").hidden=!0,f.style.display="block",y.querySelector('[data-mode="3d"]').textContent="List"}ye(),b(),Ge(ue?rs("mode","3d"):"2d"),g=Yu(O,{entries:t,branches:o,artwork:Hl,topic(w){let P=o.findIndex(J=>J.topics.some(de=>de.name===w));P<0||(F(0),Pe(P),qe(o[P].topics.findIndex(J=>J.name===w)))},home:()=>j(0),projects:()=>j(3),favorite:w=>p(a.find(P=>u(P)===w.slug)),star:w=>x(a.find(P=>u(P)===w.slug)),personal:()=>a.filter(w=>p(w)||vn(u(w))).sort((w,P)=>(vn(u(P))?.at||0)-(vn(u(w))?.at||0)).map(w=>({entry:i.get(u(w)),name:w.name,by:w.by,chapter:vn(u(w))?.c,saved:p(w),open:()=>N(w),star:()=>x(w)}))}),U=null,location.hash.startsWith("#read/")?(j(0),_=!1):X(),addEventListener("popstate",X),Ps();let Ae=new URLSearchParams(location.search).get("read");if(Ae){let w=a.find(P=>P.u.split("/")[1]===Ae.split("/")[0]);if(w){Ge("3d"),Se(w);let P=w.ch.findIndex(J=>J.u==="books/"+Ae);se(P<0?l[w.u]?.n||0:P,P<0)}}}P1().catch(console.error);})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
