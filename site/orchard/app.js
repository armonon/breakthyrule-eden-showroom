(()=>{var nm=Object.defineProperty;var Fl=(n,e,t)=>()=>{if(t)throw t[0];try{return n&&(e=n(n=0)),e}catch(i){throw t=[i],i}};var rh=(n,e)=>{for(var t in e)nm(n,t,{get:e[t],enumerable:!0})};function P(n,e={},...t){let i=document.createElement(n);for(let[r,s]of Object.entries(e))s==null||s===!1||(r==="data"?Object.assign(i.dataset,s):r==="style"?i.style.cssText=s:r.startsWith("aria")||r==="role"||r==="for"||r==="inert"?i.setAttribute(r==="for"?"for":r.replace(/^aria([A-Z])/,(a,o)=>"aria-"+o.toLowerCase()),s===!0?"":s):i[r]=s);return i.append(...t.flat(3).filter(r=>r!=null&&r!==!1)),i}function un(n,e=18){let t=document.createElementNS("http://www.w3.org/2000/svg","svg");for(let[r,s]of Object.entries({viewBox:"0 0 24 24",width:e,height:e,fill:"none",stroke:"currentColor","stroke-width":1.7,"stroke-linecap":"round","stroke-linejoin":"round","aria-hidden":"true",class:"rr-icon"}))t.setAttribute(r,s);let i=document.createElementNS("http://www.w3.org/2000/svg","path");return i.setAttribute("d",im[n]||""),(n==="play"||n==="stop")&&i.setAttribute("fill","currentColor"),t.append(i),t}function Je(n,{icon:e,className:t="rr-btn",title:i,onclick:r,pressed:s,hideLabel:a}={}){let o=P("button",{type:"button",className:t,title:i||(a?n:void 0),onclick:r},e&&un(e),P("span",{className:a?"rr-sr":"rr-btn-label",textContent:n}));return s!==void 0&&o.setAttribute("aria-pressed",String(s)),o}function tr(n,e=""){let t=rm(n,e);if(!n.cover)return t;let i=P("img",{className:"rr-cover-real",alt:"",loading:"lazy",decoding:"async",src:n.cover});return i.onerror=()=>{i.remove(),t.classList.remove("is-real")},t.classList.add("is-real"),t.append(i),t}function rm(n,e){return P("span",{className:"rr-cover "+e,style:`--h:${n.hue}`,ariaHidden:"true"},P("span",{className:"rr-cover-title",textContent:n.title.split(/[:,;(]| or, | or the /)[0].trim()}),P("span",{className:"rr-cover-rule"}),P("span",{className:"rr-cover-author",textContent:n.author}))}function wt(n,{action:e,onAction:t,ms:i=3800}={}){let r=document.getElementById("rr-toast");r||(r=P("div",{id:"rr-toast",className:"rr-toast",role:"status",ariaLive:"polite"}),document.body.append(r)),r.replaceChildren(P("span",{textContent:n})),e&&r.append(P("button",{type:"button",textContent:e,onclick:()=>{r.classList.remove("is-on"),t?.()}})),([...document.querySelectorAll("dialog[open]")].at(-1)||document.body).append(r),requestAnimationFrame(()=>r.classList.add("is-on")),clearTimeout(hh),hh=setTimeout(()=>r.classList.remove("is-on"),i)}function uh(n,e=""){let t=P("div",{className:"rr-dialog-body"}),i=Je("Close",{icon:"close",className:"rr-icon-btn",hideLabel:!0}),r=P("dialog",{className:"rr-dialog "+e,ariaLabel:n},P("header",{className:"rr-dialog-head"},P("h2",{textContent:n}),i),t);return i.onclick=()=>r.close(),r.addEventListener("click",s=>{s.target===r&&r.close()}),r.addEventListener("close",()=>r.remove()),document.body.append(r),{box:r,body:t,open(){return r.showModal(),r}}}var im,hh,hi,Xr,ui=Fl(()=>{im={back:"M15 5l-7 7 7 7",next:"M9 5l7 7-7 7",close:"M6 6l12 12M18 6L6 18",list:"M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",search:"M11 4a7 7 0 105 12l4 4M11 4a7 7 0 015 12",play:"M8 5l11 7-11 7z",pause:"M8 5v14M16 5v14",stop:"M7 7h10v10H7z",mark:"M7 4h10v16l-5-4-5 4z",type:"M4 19l5-14 5 14M6 14h6M15 19l3-8 3 8M16 16.5h4",note:"M5 5h14v10H10l-5 4z",quote:"M5 17c3 0 4-2 4-5H6V7h5v5M13 17c3 0 4-2 4-5h-3V7h5v5",pen:"M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3",copy:"M9 9h10v11H9zM5 15V4h10",shirt:"M8 4l-5 3 2 4 3-1v10h8V10l3 1 2-4-5-3c-1 2-7 2-8 0z",share:"M12 15V4M8 8l4-4 4 4M5 13v6h14v-6",dice:"M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01",star:"M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.2-4.1 5.8-.8z",card:"M3 6h18v12H3zM7 10h5M7 14h8M16 10h1",check:"M5 12l5 5 9-10",down:"M6 9l6 6 6-6",spark:"M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z",voice:"M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3",sun:"M12 4V2M12 22v-2M4 12H2M22 12h-2M6 6L4.5 4.5M19.5 19.5L18 18M18 6l1.5-1.5M4.5 19.5L6 18M12 7a5 5 0 100 10 5 5 0 000-10z",book:"M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13",people:"M9 11a3 3 0 100-6 3 3 0 000 6zM3 19c0-3 3-5 6-5s6 2 6 5M17 11a2.5 2.5 0 100-5M17 14c2 0 4 2 4 5",trash:"M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",image:"M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01",out:"M14 5h5v5M19 5l-8 8M11 6H5v13h13v-6"};hh=0;hi=()=>matchMedia("(prefers-reduced-motion:reduce)").matches,Xr=(n,e,t=e+"s")=>`${n.toLocaleString()} ${n===1?e:t}`});var Kh={};rh(Kh,{drawCard:()=>jh,drawPrint:()=>Jh,openQuoteCard:()=>Rm,sendToLab:()=>Kl,wearPicture:()=>Ql});async function Xh(n){if(n.load){document.querySelector(`link[data-rdr-font-card="${n.load}"]`)||document.head.append(P("link",{rel:"stylesheet",href:`https://fonts.googleapis.com/css2?family=${n.load}&display=swap`,data:{rdrFontCard:n.load}}));try{await Promise.race([document.fonts.load("40px "+n.font.split(",")[0]),new Promise(e=>setTimeout(e,2500))])}catch{}}}function Gh(n,e,t){let i=[],r="";for(let s of e.split(/\s+/)){let a=r?r+" "+s:s;r&&n.measureText(a).width>t?(i.push(r),r=s):r=a}return r&&i.push(r),i}function $h(n,e,t,i,r,s,a,o){for(let d=s;d>=a;d-=2){n.font=`${d}px ${t}`;let u=Gh(n,e,i);if(u.length*d*o<=r&&u.every(h=>n.measureText(h).width<=i))return{size:d,lines:u}}n.font=`${a}px ${t}`;let l=Gh(n,e,i),c=Math.max(1,Math.floor(r/(a*o)));return l.length>c&&(l.length=c,l[c-1]=l[c-1].replace(/\s*\S*$/,"")+"\u2026"),{size:a,lines:l}}async function jh(n,{quote:e,title:t,author:i,year:r,page:s,look:a="paper",shape:o="portrait"}){let l=ir[a]||ir.paper,[c,d]=Jl[o]||Jl.portrait;await Xh(l),n.width=c,n.height=d;let u=n.getContext("2d"),h=96;if(u.fillStyle=l.bg,u.fillRect(0,0,c,d),a==="paper"||a==="typewriter"){u.globalAlpha=.035,u.fillStyle="#000";for(let A=0,M=7;A<2600;A++){M=M*16807%2147483647;let S=M%c;M=M*16807%2147483647,u.fillRect(S,M%d,2,2)}u.globalAlpha=1}u.textBaseline="alphabetic",u.fillStyle=l.soft,u.font="600 24px Arial, Helvetica, sans-serif";try{u.letterSpacing="5px"}catch{}u.fillText("BREAK THY RULE  \xB7  THE ANONYMOUS ARCHIVE",h,h+8);try{u.letterSpacing="0px"}catch{}u.fillStyle=l.accent,u.fillRect(h,h+34,c-h*2,3);let p=d-h-150;u.fillStyle=l.accent,u.fillRect(h,p,84,3),u.fillStyle=l.ink,u.font=`700 40px ${l.font}`,u.fillText(Ui(i||"Unknown",44),h,p+62),u.fillStyle=l.soft,u.font=`italic 30px ${l.font}`,u.fillText(Ui(Zh({title:t,year:r,page:s}),62),h,p+108),u.font="24px Arial, Helvetica, sans-serif",u.fillText("breakthyrule.com/archive",h,p+152);let x=await Cm();x&&(u.imageSmoothingEnabled=!l.crisp,u.drawImage(x,c-h-84,p+70,84,84));let v=h+150,f=p-56-v;u.fillStyle=l.accent,u.font=`700 190px ${l.font}`,u.fillText("\u201C",h-10,v+62);let m=Ui(Yh(e),900),y=$h(u,m,l.font,c-h*2,f,a==="bitmap"?96:78,26,1.34);u.fillStyle=l.ink,u.font=`${y.size}px ${l.font}`;let k=v+70+Math.max(0,(f-70-y.lines.length*y.size*1.34)/2)+y.size;if(y.lines.forEach((A,M)=>u.fillText(A,h,k+M*y.size*1.34)),l.crisp){let A=u.getImageData(0,0,c,d),M=A.data;for(let S=0;S<M.length;S+=4){let g=(M[S]*3+M[S+1]*6+M[S+2])/10<150?0:255;M[S]=M[S+1]=M[S+2]=g}u.putImageData(A,0,0)}return n}async function Jh(n,{quote:e,title:t,author:i,year:r,page:s,look:a="paper",ink:o="#111111"}){let l=ir[a]||ir.paper,c=2400,d=3e3,u=150;await Xh(l),n.width=c,n.height=d;let h=n.getContext("2d");h.clearRect(0,0,c,d),h.fillStyle=o,h.textBaseline="alphabetic",h.font=`700 420px ${l.font}`,h.fillText("\u201C",u-20,u+330);let p=u+420,x=d-u-250,v=$h(h,Ui(Yh(e),700),l.font,c-u*2,x-p-60,190,60,1.32);h.font=`${v.size}px ${l.font}`,v.lines.forEach((m,y)=>h.fillText(m,u,p+v.size+y*v.size*1.32));let f=Math.min(x,p+v.lines.length*v.size*1.32+120);return h.fillRect(u,f,220,8),h.font=`700 92px ${l.font}`,h.fillText(Ui(i||"",40),u,f+140),h.font=`italic 70px ${l.font}`,h.fillText(Ui(Zh({title:t,year:r,page:s}),58),u,f+240),n}function Kl(n,e){try{sessionStorage.setItem("btr-lab-print",JSON.stringify({name:e.slice(0,80),dataUrl:n,at:Date.now()}))}catch{return wt("This picture is too large to hand over. Save it and upload it in the Lab."),!1}return location.href="/lab?print=page",!0}async function Ql(n,e){wt("Fetching the picture for the Lab\u2026");try{let t=await fetch(n),i=await t.blob();if(!t.ok||i.size>29e5)throw new Error("picture");Kl(await new Promise((r,s)=>{let a=new FileReader;a.onload=()=>r(a.result),a.onerror=s,a.readAsDataURL(i)}),e)}catch{wt("This picture could not be fetched. Try again in a moment.")}}function Rm(n){let e={look:ir[n.look]?n.look:"paper",shape:"portrait",ink:jl[0][0],mode:"card"},{box:t,body:i,open:r}=uh("Quote card","qc"),s=P("canvas",{className:"qc-canvas",role:"img",ariaLabel:`Quote card: \u201C${Ui(n.quote,140)}\u201D ${n.author}, ${n.title}`}),a=P("div",{className:"qc-stage"},s),o=P("div",{className:"qc-controls"}),l=0;async function c(){let h=++l,p=document.createElement("canvas");e.mode==="card"?await jh(p,{...n,...e}):await Jh(p,{...n,...e}),h===l&&(s.width=p.width,s.height=p.height,s.getContext("2d").drawImage(p,0,0),a.dataset.mode=e.mode,a.dataset.shape=e.mode==="card"?e.shape:"print",a.style.background=e.mode==="wear"?jl.find(x=>x[0]===e.ink)[2]:"")}let d=(h,p,x,v)=>P("div",{className:"qc-group"},P("h3",{textContent:h}),P("div",{className:"qc-options",role:"radiogroup",ariaLabel:h},...p.map(([f,m,y])=>P("button",{type:"button",role:"radio",className:"qc-option",ariaChecked:String(f===x),data:y?{swatch:f}:{},style:y?`--swatch:${y}`:"",onclick:()=>{v(f),u(),o.querySelector(`[aria-label="${h}"] [aria-checked="true"]`)?.focus()}},m))));function u(){let h=e.mode==="wear";o.replaceChildren(P("div",{className:"qc-modes",role:"tablist",ariaLabel:"What to make"},...[["card","Picture to share"],["wear","Print to wear"]].map(([p,x])=>P("button",{type:"button",role:"tab",ariaSelected:String(e.mode===p),className:"qc-mode",onclick:()=>{e.mode=p,u(),o.querySelector('[aria-selected="true"]')?.focus()}},x))),h?d("Lettering",[["paper","Serif"],["typewriter","Typewriter"],["bitmap","Bitmap"]],e.look==="night"?"paper":e.look,p=>{e.look=p}):d("Style",Object.entries(ir).map(([p,x])=>[p,x.name]),e.look,p=>{e.look=p}),h?d("Ink",jl.map(([p,x])=>[p,x,p]),e.ink,p=>{e.ink=p}):d("Shape",Object.entries(Jl).map(([p,x])=>[p,x[2]]),e.shape,p=>{e.shape=p}),h?P("div",{className:"qc-actions"},P("p",{className:"qc-help",textContent:"The words go to the Garment Lab as your own graphic. There you choose the garment, colour and where it prints."}),Je("Take it to the Garment Lab",{icon:"shirt",className:"rr-btn rr-btn-solid",onclick:()=>Kl(s.toDataURL("image/png"),`${n.title}${n.page?" p. "+n.page:""}`)})):P("div",{className:"qc-actions"},Je("Save picture",{icon:"share",className:"rr-btn rr-btn-solid",onclick:async()=>{let p=await Wh(s),x=URL.createObjectURL(p);P("a",{href:x,download:qh(n)}).click(),setTimeout(()=>URL.revokeObjectURL(x),4e3),wt("Saved to your downloads.")}}),navigator.canShare&&Je("Share\u2026",{className:"rr-btn",onclick:async()=>{let p=new File([await Wh(s)],qh(n),{type:"image/png"});try{navigator.canShare({files:[p]})?await navigator.share({files:[p],title:n.title,text:n.link}):await navigator.share({title:n.title,text:`\u201C${n.quote}\u201D \u2014 ${n.author}`,url:n.link})}catch{}}}),Je("Copy link to the passage",{className:"rr-btn",onclick:async()=>{try{await navigator.clipboard.writeText(n.link),wt("Link copied.")}catch{wt("Copying is blocked in this browser.")}}}))),c(),o.querySelector('[aria-selected="true"]')?.setAttribute("tabindex","0")}return i.append(a,o),u(),r(),t}var Jl,ir,jl,Hh,Cm,Yh,Ui,Zh,Wh,qh,ec=Fl(()=>{ui();Jl={portrait:[1080,1350,"Portrait"],square:[1080,1080,"Square"],story:[1080,1920,"Story"]},ir={paper:{name:"Paper",bg:"#f4eedd",ink:"#2a2924",soft:"#6d6a5c",accent:"#4c692f",font:'Georgia, "Iowan Old Style", "Times New Roman", serif'},night:{name:"Night",bg:"#151a11",ink:"#e6ead9",soft:"#9aa58b",accent:"#a5c581",font:'Georgia, "Iowan Old Style", "Times New Roman", serif'},typewriter:{name:"Typewriter",bg:"#efe9dc",ink:"#26241f",soft:"#6b665b",accent:"#8a2d1c",font:'"Special Elite", "Courier New", monospace',load:"Special+Elite"},bitmap:{name:"Bitmap",bg:"#ffffff",ink:"#000000",soft:"#000000",accent:"#000000",font:'"VT323", "Courier New", monospace',load:"VT323",crisp:!0}},jl=[["#111111","Black ink","#e9e4d6"],["#ffffff","White ink","#16170f"],["#8a2d1c","Red ink","#e9e4d6"]],Hh=null,Cm=()=>Hh||(Hh=new Promise(n=>{let e=new Image;e.onload=()=>n(e),e.onerror=()=>n(null),e.src="/assets/favicon-smooth-512.png"}));Yh=n=>(n=n.trim(),(/^[a-z]/.test(n)?"\u2026":"")+n+(/[.!?…”"’')\]]$/.test(n)?"":"\u2026")),Ui=(n,e)=>n.length>e?n.slice(0,e-1).replace(/\s+\S*$/,"")+"\u2026":n,Zh=({title:n,year:e,page:t})=>[n+(e?" ("+e+")":""),t?"p. "+t:""].filter(Boolean).join(", ");Wh=n=>new Promise(e=>n.toBlob(e,"image/png")),qh=n=>"break-thy-rule-"+(n.title||"page").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,40)+(n.page?"-p"+n.page:"")+".png"});var uu={};rh(uu,{COMMUNITY_CATEGORIES:()=>lr,NAME_MAX:()=>ac,cleanGuestName:()=>Kr,createCommunityClient:()=>hu,mountCommunityFeed:()=>ng,publicHttpURL:()=>du});function du(n){if(typeof n!="string")return null;try{let e=new URL(n);return["http:","https:"].includes(e.protocol)&&!e.username&&!e.password?e.href:null}catch{return null}}function ou(n){let e=Le("p",{className:"forum-post-body"}),t=0;for(let i of n.matchAll(/https?:\/\/[^\s<>"']+/gi)){let r=i[0].replace(/[.,!?;:)\]}]+$/,""),s=du(r);s&&(e.append(n.slice(t,i.index),Le("a",{href:s,textContent:r,target:"_blank",rel:"noopener noreferrer ugc"})),t=i.index+r.length)}return e.append(n.slice(t)),e}function lu(n){let e=Sa(n),t=Le("div",{className:"forum-person"},Le("span",{className:"forum-avatar",textContent:e.slice(0,1).toUpperCase(),ariaHidden:"true"}),Le("strong",{textContent:e})),i=n.createdAt?new Date(n.createdAt):null;return i&&Number.isFinite(i.getTime())&&t.append(Le("time",{dateTime:i.toISOString(),textContent:i.toLocaleString(void 0,{dateStyle:"medium",timeStyle:"short"})})),t}function hu({fetchImpl:n=globalThis.fetch.bind(globalThis)}={}){let e=null,t=null;async function i(s,{method:a="GET",body:o,csrfToken:l}={}){let c=new AbortController,d=setTimeout(()=>c.abort(),2e4);try{let u=await n(Zm+s,{method:a,cache:"no-store",redirect:"error",credentials:s.startsWith("/feed")?"omit":"same-origin",signal:c.signal,headers:{Accept:"application/json",...o?{"Content-Type":"application/json"}:{},...l?{"X-CSRF-Token":l}:{}},...o?{body:JSON.stringify(o)}:{}}),h=await u.json().catch(()=>({}));if(!u.ok){let p=new Error(typeof h.error=="string"?h.error.slice(0,350):"The conversation could not be reached. Please try again.");throw p.code=h.code,p.status=u.status,[401,403].includes(u.status)&&(e=null),p}return h}catch(u){throw u.status?u:new Error("We could not confirm the request. Your draft is kept; try again in a moment.")}finally{clearTimeout(d)}}async function r(){if(e)return e;if(t)return t;t=(async()=>{let s=await i("/session");if(s?.guest||(s=await i("/session",{method:"POST",body:{}})),typeof s?.guest?.name!="string"||typeof s.csrfToken!="string"||!s.csrfToken)throw new Error("Your guest identity could not be prepared. Please try again.");return e=s,s})();try{return await t}finally{t=null}}return{request:i,ensureSession:r}}function jm(){try{return globalThis.sessionStorage}catch{return null}}function cu(n,e){try{let t=JSON.parse(n?.getItem(e)||"null");if(t&&typeof t.body=="string")return{body:t.body.slice(0,2e3),category:Jr(t.category).id,requestId:typeof t.requestId=="string"?t.requestId:"",signature:typeof t.signature=="string"?t.signature:""}}catch{}return{body:"",category:"general",requestId:"",signature:""}}function Jm(n,e,t){try{n?.setItem(e,JSON.stringify(t))}catch{}}function Km(n,e){try{n?.removeItem(e)}catch{}}function Kr(n){return String(n??"").replace(/[\u0000-\u001f\u007f]+/g," ").replace(/\s+/g," ").trim().slice(0,ac).trim()}function Qm(n){try{return Kr(n?.getItem("btr-forum-name"))}catch{return""}}function eg(n,e){try{e?n?.setItem("btr-forum-name",e):n?.removeItem("btr-forum-name")}catch{}}function ng(n,{fetchFeed:e=globalThis.fetch.bind(globalThis),storage:t=jm(),makeRequestId:i=()=>globalThis.crypto.randomUUID()}={}){let r=hu({fetchImpl:e}),s=[],a=!1,o=!1,l=null,c=!1,d="all",u=null,h=null,p=0,x=null,v=null,f=[],m=null,y="",k=null,A=!1,M=new Map,S=new Map,g=Le("aside",{className:"forum-category-sidebar",ariaLabel:"Conversation categories"}),_=Le("nav",{className:"forum-categories",ariaLabel:"Filter conversations"}),L=Le("h2",{id:"forum-feed-heading",tabIndex:-1,textContent:"All conversations"}),C=Le("p",{className:"forum-status",role:"status",ariaLive:"polite"}),B=gi("Refresh","forum-button forum-button-quiet"),W=gi("New topic","forum-button forum-button-primary"),F=Le("ol",{className:"forum-posts",id:"forum-conversations",ariaLabel:"Public conversations"}),Y=Le("div",{className:"forum-list-heading",ariaHidden:"true"},Le("span",{textContent:"Discussion"}),Le("span",{textContent:"Started by"}),Le("span",{textContent:"Replies"})),K=gi("Load more conversations","forum-button forum-button-more");K.hidden=!0;let O=Le("section",{className:"forum-feed-view",ariaLabel:"Conversation list"}),I=Le("h2",{tabIndex:-1,textContent:"Conversation"}),$=Le("p",{className:"forum-status",role:"status",ariaLive:"polite"}),V=gi("\u2190 Back to conversations","forum-button forum-button-quiet"),Z=gi("Try again","forum-button forum-button-quiet");Z.hidden=!0;let de=Le("div",{className:"forum-thread-content"}),be=gi("Load more replies","forum-button forum-button-more forum-comments-more");be.hidden=!0;let Ce=Le("p",{className:"forum-status",role:"status",ariaLive:"polite"}),ee=Le("section",{className:"forum-thread-view",hidden:!0,ariaLabel:"Selected conversation"},V,Le("div",{className:"forum-thread-heading"},I),$,Z,de),q=ge("post",null,ye);q.form.hidden=!0;let te=gi("Keep draft & close","forum-button forum-button-quiet");te.addEventListener("click",()=>{q.form.hidden=!0,W.setAttribute("aria-expanded","false"),W.focus()}),q.tools.prepend(te);let xe=Le("div",{className:"forum-toolbar"},Le("div",{},Le("p",{className:"forum-eyebrow",textContent:"THE CONVERSATIONS"}),L),Le("div",{className:"forum-toolbar-actions"},B,W));O.append(xe,q.form,C,Y,F,K);let oe=Le("div",{className:"forum-main"},O,ee);for(let Q of lr){let ve=Le("button",{type:"button",className:"forum-category"},Le("span",{className:"forum-category-icon",textContent:Q.icon,ariaHidden:"true"}),Le("span",{textContent:Q.label}));ve.setAttribute("aria-pressed",String(Q.id===d)),ve.setAttribute("aria-controls","forum-conversations"),ve.addEventListener("click",()=>{d=Q.id,pe(!1),se()}),S.set(Q.id,ve),_.append(ve)}g.append(Le("p",{className:"forum-eyebrow",textContent:"Boards"}),_,Le("div",{className:"forum-sidebar-note"},Le("span",{className:"forum-sidebar-mark",textContent:"\u2733",ariaHidden:"true"}),Le("p",{textContent:"A place for the things you make, find, wear, and wonder about."}),Le("small",{textContent:"Public conversations, connected to The Circle / CreatingCo."}))),n.className="btr-forum-workspace",n.replaceChildren(g,oe),n.setAttribute("aria-busy","false"),W.setAttribute("aria-controls","forum-post-compose"),W.setAttribute("aria-expanded","false"),W.addEventListener("click",()=>{q.form.hidden=!1,W.setAttribute("aria-expanded","true"),!q.textarea.value.trim()&&d!=="all"&&(q.select.value=d),q.textarea.focus(),q.form.scrollIntoView?.({block:"nearest",behavior:"smooth"})}),B.addEventListener("click",()=>fe({refresh:!0})),K.addEventListener("click",()=>fe({more:!0})),V.addEventListener("click",()=>pe(!0)),Z.addEventListener("click",()=>{h&&re(h,x)}),be.addEventListener("click",Te);function ge(Q,ve,Ee){let R="btr-forum:draft:"+(Q==="post"?"new":"reply:"+ve),He=cu(t,R),qe=!1,We=Q==="post"?"forum-post-compose":"forum-reply-compose",Se=Le("textarea",{id:We+"-text",name:"body",value:He.body,maxLength:2e3,required:!0,rows:Q==="post"?4:3,placeholder:Q==="post"?"An idea, a question, a work in progress\u2026":"Add your thought to the conversation\u2026"}),at=Le("select",{id:We+"-category",name:"category"},lr.filter(J=>J.id!=="all").map(J=>Le("option",{value:J.id,textContent:J.label,selected:J.id===He.category})));at.value=He.category;let Pe=Le("input",{id:We+"-name",name:"name",type:"text",value:Qm(t),maxLength:ac,autocomplete:"nickname",placeholder:"Leave empty to post as a guest"}),Ge=Le("p",{className:"forum-guest-identity"}),E=()=>{let J=Kr(Pe.value);Ge.textContent=J?"Posting as "+J:y?"Posting as "+y:"Posting as a guest \xB7 no account needed"};E();let b=Le("span",{className:"forum-character-count",textContent:Se.value.length+" / 2000"}),N=Le("p",{className:"forum-compose-help",id:We+"-help",textContent:"Text conversations are public and shared with The Circle. Your draft is kept until you publish."});Se.setAttribute("aria-describedby",N.id);let ne=Le("p",{className:"forum-compose-status",role:"status",ariaLive:"polite"}),w=Le("button",{type:"submit",className:"forum-button forum-button-primary",textContent:Q==="post"?"Publish conversation":"Publish reply"}),U=Le("div",{className:"forum-compose-tools"},b,w),j=Le("form",{className:"forum-composer",id:We,noValidate:!0},Le("div",{className:"forum-compose-heading"},Le("h3",{textContent:Q==="post"?"New conversation":"Reply"}),Ge),Le("label",{className:"forum-compose-name"},Le("span",{textContent:"Your name (optional)"}),Pe),Q==="post"?Le("label",{className:"forum-compose-category"},Le("span",{textContent:"Choose a corner"}),at):null,Le("label",{className:"forum-compose-body"},Le("span",{textContent:Q==="post"?"Your conversation":"Your reply"}),Se),N,ne,U),H=()=>{He.body=Se.value,He.category=at.value,Jm(t,R,He),b.textContent=Se.value.length+" / 2000"};return Se.addEventListener("input",H),at.addEventListener("change",H),Pe.addEventListener("input",()=>{eg(t,Kr(Pe.value)),E()}),j.addEventListener("submit",async J=>{if(J.preventDefault(),qe)return;let we=Se.value.trim();if(!we||we.length>2e3){ne.textContent="Write between 1 and 2,000 characters.",Se.focus();return}let De=Kr(Pe.value),D=Q==="post"?{body:we,category:Jr(at.value).id}:{body:we,postId:ve};De&&(D.name=De);let me=JSON.stringify(D);(!He.requestId||He.signature!==me)&&(He.requestId=i(),He.signature=me),H(),qe=!0,Se.readOnly=!0,at.disabled=!0,w.disabled=!0,j.setAttribute("aria-busy","true"),ne.textContent="Preparing your guest identity\u2026",globalThis.btrApple?.(ne),w.textContent="Publishing\u2026";try{let Me=await r.ensureSession();y=Me.guest.name,E(),q.showIdentity(),m&&m.showIdentity(),ne.textContent="Publishing your "+(Q==="post"?"conversation":"reply")+"\u2026";let Re=await r.request(Q==="post"?"/posts":"/replies",{method:"POST",csrfToken:Me.csrfToken,body:{...D,requestId:He.requestId}}),Ne=Q==="post"?Re.post:Re.reply;if(!Bi(Ne))throw new Error("We could not confirm publication. Your draft is kept; try again in a moment.");let Oe=cu(t,R);Oe.requestId===He.requestId&&Oe.body.trim()===we&&(Q!=="post"||Oe.category===D.category)&&Km(t,R),He={body:"",category:at.value,requestId:"",signature:""},Se.value="",b.textContent="0 / 2000",ne.textContent=Q==="post"?"Your conversation is published.":"Your reply is published.",Ee(Ne,D)}catch(Me){ne.textContent=Me.message||"Your message could not be published. Your draft is kept; please try again."}finally{qe=!1,Se.readOnly=!1,at.disabled=!1,w.disabled=!1,j.setAttribute("aria-busy","false"),w.textContent=Q==="post"?"Publish conversation":"Publish reply"}}),{form:j,textarea:Se,select:at,tools:U,identity:Ge,showIdentity:E}}function he(Q,ve=!1){let Ee=Jr(Q.category),R=Q.body.trim()?Q.body:"This post has no text.";if(ve)return Le("article",{className:"forum-post"},Le("div",{className:"forum-post-header"},lu(Q),Le("span",{className:"forum-category-tag",textContent:Ee.label})),ou(R));let He=R.split(/\r\n?|\n/).map(U=>U.trim()).filter(Boolean),qe=Array.from(He[0]||"Untitled conversation"),We=qe.length>95?qe.slice(0,94).join("").trimEnd()+"\u2026":qe.join(""),Se=[...qe.length>95?[qe.slice(94).join("")]:[],...He.slice(1)].join(" ").replace(/\s+/g," ").trim(),at=Array.from(Se),Pe=at.length>160?at.slice(0,159).join("").trimEnd()+"\u2026":Se,Ge=gi(We,"forum-topic-title forum-thread-open");Ge.setAttribute("aria-label","Open the conversation by "+Sa(Q)),Ge.addEventListener("click",()=>re(Q.id,Ge));let E=Le("div",{className:"forum-topic-main"},Ge,Le("span",{className:"forum-category-tag",textContent:Ee.label}),Pe?Le("p",{className:"forum-topic-excerpt",textContent:Pe}):null),b=Le("div",{className:"forum-topic-author"},Le("strong",{textContent:Sa(Q)})),N=Q.createdAt?new Date(Q.createdAt):null;N&&Number.isFinite(N.getTime())&&b.append(Le("time",{dateTime:N.toISOString(),textContent:N.toLocaleString(void 0,{dateStyle:"medium",timeStyle:"short"})}));let ne=Number.isSafeInteger(Q.comments)&&Q.comments>=0?Q.comments:null,w=ne===0?Le("div",{className:"forum-topic-replies is-open"},Le("small",{textContent:"Be the first to reply"})):Le("div",{className:"forum-topic-replies"},Le("strong",{textContent:ne===null?"\u2014":String(ne)}),Le("small",{textContent:ne===1?" reply":" replies"}));return Le("article",{className:"forum-topic-row"},E,b,w)}function se(){for(let[R,He]of S)He.setAttribute("aria-pressed",String(R===d));L.textContent=lr.find(R=>R.id===d).label;let Q=s.filter(R=>d==="all"||Jr(R.category).id===d),ve=Q.filter(tg),Ee=ve.length>1?Q.filter(R=>!ve.includes(R)):Q;F.replaceChildren(...Ee.map(R=>Le("li",{},he(R)))),ve.length>1&&F.append(Le("li",{className:"forum-hellos"},Le("details",{},Le("summary",{textContent:`${ve.length} people said hello`}),Le("ol",{},ve.map(R=>Le("li",{},he(R))))))),!Q.length&&a&&F.append(Le("li",{className:"forum-empty"},Le("span",{textContent:"\u21B3",ariaHidden:"true"}),Le("h3",{textContent:s.length?"A little room for your idea.":"The table is open."}),Le("p",{textContent:s.length?"No conversations in this corner among the posts loaded so far. Start one"+(l?", or load more below.":"."):"No public conversations to show yet. Start one above."}))),K.hidden=!l,o||(C.textContent=a?`${Q.length} of ${s.length} loaded conversations`+(c||l?" \xB7 more to explore":"")+".":"Choose a corner, or start with everything.")}async function fe({refresh:Q=!1,more:ve=!1}={}){if(!(o||ve&&!l||a&&!Q&&!ve)){o=!0,u=new Map,B.disabled=!0,K.disabled=!0,F.setAttribute("aria-busy","true"),C.textContent=ve?"Loading more conversations\u2026":s.length?"Refreshing conversations\u2026":"Loading public conversations\u2026",globalThis.btrApple?.(C);try{let Ee=await r.request("/feed"+(ve?"?cursor="+encodeURIComponent(l):""));if(!Array.isArray(Ee?.posts))throw new Error("Invalid feed");let R=Ee.posts.filter(Bi).slice(0,20);s=[...new Map([...u.values(),...ve?s:[],...R.filter(He=>!u.has(He.id))].map(He=>[He.id,He])).values()],a=!0,c=Ee.hasMore===!0,l=typeof Ee.nextCursor=="string"&&Ee.nextCursor?Ee.nextCursor:null,B.textContent="Refresh",se(),C.textContent=`${s.filter(He=>d==="all"||Jr(He.category).id===d).length} of ${s.length} loaded conversations`+(c||l?" \xB7 more to explore":"")+"."}catch{C.textContent=s.length?"The latest conversations could not be loaded. The posts already here are kept.":"The conversations could not be loaded. Please try again.",B.textContent="Try again"}finally{o=!1,u=null,B.disabled=!1,K.disabled=!1,F.setAttribute("aria-busy","false")}}}function pe(Q){p++,h=null,v=null,m=null,ee.hidden=!0,O.hidden=!1,Q&&(x?.isConnected?x:L).focus()}function le(){let Q=Le("ol",{className:"forum-replies",ariaLabel:"Conversation replies"}),ve=new Map(f.map(Ee=>[Ee.id,Ee]));for(let Ee of f){let R=Ee.parent&&ve.get(Ee.parent);Q.append(Le("li",{className:"forum-reply"},lu(Ee),R?Le("p",{className:"forum-reply-context",textContent:"In reply to "+Sa(R)}):null,ou(Ee.body)))}return f.length||Q.append(Le("li",{className:"forum-replies-empty",textContent:"No replies yet. Bring your perspective."})),Q}function Ie(){be.hidden=!k,de.replaceChildren(he(v,!0),Le("div",{className:"forum-replies-heading"},Le("h3",{textContent:"The conversation"}),Le("span",{textContent:f.length+" loaded "+(f.length===1?"reply":"replies")})),le(),be,Ce,m.form)}function _e(Q,ve,Ee){let R=M.get(Q)||new Map,He=[...new Map([...ve,...Ee,...R.values()].map(qe=>[qe.id,qe])).values()];for(let qe of Ee)R.delete(qe.id);return R.size||M.delete(Q),He.sort((qe,We)=>(Date.parse(qe.createdAt)||0)-(Date.parse(We.createdAt)||0))}function ke(Q){if(!Number.isSafeInteger(Q.comments)||Q.comments<0)return;let ve=Math.max(Q.comments,v?.id===Q.id?f.length:0,M.get(Q.id)?.size||0),Ee=s.find(R=>R.id===Q.id);Ee&&(Ee.comments=ve,u?.set(Q.id,Ee),se()),v?.id===Q.id&&(v.comments=ve)}async function Te(){if(A||!k||!h)return;let Q=h,ve=p;A=!0,be.disabled=!0,Ce.textContent="Loading more replies\u2026",globalThis.btrApple?.(Ce);try{let Ee=await r.request("/feed?post="+encodeURIComponent(Q)+"&commentCursor="+encodeURIComponent(k));if(ve!==p)return;if(!Bi(Ee.post)||Ee.post.id!==Q||!Array.isArray(Ee.comments))throw new Error("More replies could not be loaded. Please try again.");f=_e(Q,f,Ee.comments.filter(Bi)),k=typeof Ee.nextCommentsCursor=="string"&&Ee.nextCommentsCursor?Ee.nextCommentsCursor:null,ke(Ee.post),Ie(),Ce.textContent="More replies loaded."}catch(Ee){ve===p&&(Ce.textContent=Ee.message)}finally{ve===p&&(A=!1,be.disabled=!1)}}async function re(Q,ve){let Ee=++p;h=Q,x=ve,v=null,m=null,k=null,A=!1,be.disabled=!1,Ce.textContent="",O.hidden=!0,ee.hidden=!1,Z.hidden=!0,de.replaceChildren(),$.textContent="Loading this conversation\u2026",globalThis.btrApple?.($),de.setAttribute("aria-busy","true"),I.focus({preventScroll:!0}),ee.scrollIntoView?.({block:"start",behavior:"smooth"});try{let R=await r.request("/feed?post="+encodeURIComponent(Q));if(Ee!==p)return;if(!Bi(R.post)||R.post.id!==Q||!Array.isArray(R.comments))throw new Error("This conversation could not be loaded. Please try again.");v=R.post,f=_e(Q,[],R.comments.filter(Bi)),k=typeof R.nextCommentsCursor=="string"&&R.nextCommentsCursor?R.nextCommentsCursor:null,ke(R.post),m=ge("reply",Q,He=>{M.has(Q)||M.set(Q,new Map),M.get(Q).set(He.id,He),h===Q&&v&&m&&(f=_e(Q,f,[]),Ie(),$.textContent="Your reply is published."),r.request("/feed?post="+encodeURIComponent(Q)).then(qe=>{Bi(qe.post)&&qe.post.id===Q&&ke(qe.post)}).catch(()=>{})}),Ie(),$.textContent=k?"More replies are available below.":"Read, reply, and stay awhile. No account needed."}catch(R){if(Ee!==p)return;$.textContent=R.message,Z.hidden=!1}finally{Ee===p&&de.setAttribute("aria-busy","false")}}function ye(Q,ve){s=[Q,...s.filter(Ee=>Ee.id!==Q.id)],a=!0,u?.set(Q.id,Q),pe(!1),d=ve.category,q.form.hidden=!0,W.setAttribute("aria-expanded","false"),se(),C.textContent="Your conversation is published.",L.focus({preventScroll:!0})}return se(),{load:fe}}var Zm,lr,Jr,Le,gi,Bi,Sa,ac,tg,pu=Fl(()=>{Zm="/api/community",lr=Object.freeze([{id:"all",label:"All conversations",icon:"\u25CC"},{id:"general",label:"General",icon:"\u21B3"},{id:"garments",label:"Garments & style",icon:"\u25C7"},{id:"art",label:"Art & process",icon:"\u2733"},{id:"music",label:"Music",icon:"\u224B"},{id:"reading",label:"Reading room",icon:"\u25A4"}]),Jr=n=>lr.find(e=>e.id===n&&n!=="all")||lr[1],Le=(n,e={},...t)=>{let i=Object.assign(document.createElement(n),e);return i.append(...t.flat().filter(r=>r!=null)),i},gi=(n,e="forum-button")=>Le("button",{type:"button",className:e,textContent:n});Bi=n=>n&&typeof n=="object"&&typeof n.id=="string"&&n.id.length>0&&typeof n.body=="string",Sa=n=>typeof n.name=="string"&&n.name.trim()?n.name:"Community member";ac=40;tg=n=>!n.comments&&n.body.trim().length<40&&/^(?:hi|hey|hello|yo|sup|test|good (?:morning|evening)|is any(?:one|body)|any(?:one|body))\b/i.test(n.body.trim())});window.showroomBooks=[{title:"Codex Magica",author:"Texe Marrs",tag:"Symbols",cover:"codex-magica.webp",file:"Codex Magica Secret Signs, Mysterious Symbols, and Hidden Codes of the Illuminati.pdf",sizeMB:31.4},{title:"Symbols of the Illuminati",author:"Unknown",tag:"Symbols",cover:"symbols-illuminati.webp",file:"Symbols Of The Illuminati.pdf",sizeMB:2.3},{title:"The Book of Formulas",author:"Wilhelm Quintscher",tag:"Grimoire",cover:"book-of-formulas.webp",file:"the book of formulas wilhelm quintscher.pdf",sizeMB:.3},{title:"The Papacy and the Illuminati",author:"John Litteral",tag:"History",cover:"papacy-illuminati.webp",file:"THE PAPACY AND THE ILLUMINATI.pdf",sizeMB:.4},{title:"Terrorism and the Illuminati",author:"David Livingstone",tag:"History",cover:"terrorism-illuminati.webp",file:"Terrorism and the Illuminati - a three thousand year history - David Livingstone.pdf",sizeMB:1.9},{title:"Warfare, Secret Society & Spirit",author:"Various",tag:"Mind Control",cover:"warfare-secret-society.webp",file:"Warfare Secret Society Spirit Mkultra Monarch Mind Control illuminati freemasons Kabbalah.pdf",sizeMB:74.4},{title:"The New Money System",author:"Fritz Springmeier",tag:"Finance",cover:"new-money-system.webp",file:"The New Money System Springmeier NWO Illuminati Freemasons.pdf",sizeMB:.1},{title:"The Bible Unveiled",author:"Daniel Vandinja",tag:"Scripture",cover:"bible-unveiled.webp",file:"The BIBLE Unveiled - Daniel Vandinja.pdf",sizeMB:43.1},{title:"American World's Fairs: Buildings, Grounds & Landscapes",author:"The Daily Apple",tag:"Architecture",cover:"american-worlds-fairs-architecture-and-landscapes.jpg",file:"american-worlds-fairs-architecture-and-landscapes.pdf",url:"/library/american-worlds-fairs-architecture-and-landscapes.pdf",sizeMB:17.8,pages:{count:56,ratio:.7143,base:"/library/pages/american-worlds-fairs-architecture-and-landscapes/"}}].map(n=>({...n,cover:"/library/covers/"+n.cover,url:n.url||"https://breakthyrule-co.netlify.app/library/"+encodeURIComponent(n.file)}));var sh=[{name:"phone",most:500,wide:372},{name:"large",most:640,wide:540},{name:"tablet",most:1e3,wide:760},{name:"desk",most:1/0,wide:1180}],ah=()=>sh.find(n=>matchMedia(`(max-width:${n.most}px)`).matches)||sh.at(-1);var oh={phone:{"pdf-0":[10.23,3.64,24.75,10.67],"pdf-1":[37.65,3.77,24.7,10.6],"pdf-2":[64.98,3.82,24.68,10.57],"pdf-3":[10.34,17.39,24.68,10.57],"pdf-4":[37.65,17.36,24.7,10.59],"pdf-5":[65.04,17.21,24.78,10.71],"pdf-6":[10.35,30.99,24.67,10.56],"pdf-7":[37.62,30.87,24.76,10.68],"pdf-8":[65.01,30.91,24.74,10.65],"mace-history-of-a-mouthful-of-bread":[8.8,46.44,12.09,13.4],"hamilton-incubation":[21.06,46.42,9.36,13.45],"clodd-myths-and-dreams":[30.65,44.57,9.5,15.27],"arnold-forster-studies-in-dreams":[40.26,44.58,8.9,15.23],"lang-book-of-dreams-and-ghosts":[49.26,45.81,10.19,14.03],"ribot-psychology-of-attention":[59.71,47.06,8.97,12.77],"ellis-world-of-dreams":[68.8,45.19,9.69,14.64],"layard-discoveries-at-nineveh":[78.87,44.55,11.9,15.33],"stein-sand-buried-ruins-of-khotan":[8.59,62.93,14.4,15.28],"wilson-agriculture-of-the-hidatsa":[23.27,64.79,9.27,13.4],"earle-home-life-in-colonial-days":[32.76,64.17,10.94,14.03],"lang-historical-mysteries":[43.79,64.84,10.34,13.45],"brewster-letters-on-natural-magic":[54.27,62.9,12.99,15.25],"vitruvius-ten-books-on-architecture":[67.42,65.41,11.33,12.78],"ditchfield-vanishing-england":[78.89,64.8,11.67,13.42],"mackay-extraordinary-popular-delusions":[8.68,83.25,10.78,13.45],"hulme-cryptography":[19.47,81.35,7.49,15.31],"waite-real-history-of-the-rosicrucians":[27.26,81.94,10.5,14.67],"olcott-sun-lore-of-all-ages":[37.89,83.17,8.05,13.41],"lockyer-dawn-of-astronomy":[46.1,82.54,9.71,14.03],"lethaby-architecture-mysticism-and-myth":[56.08,82.57,8.7,14.05],"matthews-mazes-and-labyrinths":[64.87,83.88,7.42,12.82],"bulfinch-age-of-fable":[72.25,81.18,10.53,15.23],"hulme-symbolism-in-christian-art":[82.92,82.41,7.98,13.98]},large:{"pdf-0":[12.77,3.97,22.35,15.25],"pdf-1":[38.85,4.09,22.3,15.16],"pdf-2":[64.83,4.14,22.29,15.13],"pdf-3":[12.88,22.58,22.29,15.13],"pdf-4":[38.85,22.55,22.3,15.16],"pdf-5":[64.9,22.42,22.38,15.29],"pdf-6":[12.89,41.03,22.28,15.11],"pdf-7":[38.82,40.95,22.36,15.26],"pdf-8":[64.87,40.97,22.34,15.22],"mace-history-of-a-mouthful-of-bread":[6.24,61.5,8.34,14.67],"hamilton-incubation":[14.64,61.54,6.46,14.73],"clodd-myths-and-dreams":[21.31,59.45,6.55,16.71],"arnold-forster-studies-in-dreams":[27.98,59.43,6.14,16.67],"lang-book-of-dreams-and-ghosts":[34.14,60.83,7.03,15.36],"ribot-psychology-of-attention":[41.37,62.18,6.19,13.98],"ellis-world-of-dreams":[47.63,60.13,6.69,16.02],"layard-discoveries-at-nineveh":[54.52,59.49,8.21,16.78],"stein-sand-buried-ruins-of-khotan":[62.72,59.46,9.69,16.73],"wilson-agriculture-of-the-hidatsa":[72.58,61.5,6.24,14.67],"earle-home-life-in-colonial-days":[78.98,60.82,7.36,15.36],"lang-historical-mysteries":[86.52,61.54,6.96,14.72],"brewster-letters-on-natural-magic":[6.33,79.5,8.25,16.69],"vitruvius-ten-books-on-architecture":[14.6,82.28,7.2,14],"ditchfield-vanishing-england":[21.86,81.63,7.41,14.69],"mackay-extraordinary-popular-delusions":[29.34,81.7,8.4,14.72],"hulme-cryptography":[37.74,79.63,5.84,16.76],"waite-real-history-of-the-rosicrucians":[43.77,80.27,8.19,16.06],"olcott-sun-lore-of-all-ages":[52.05,81.62,6.27,14.69],"lockyer-dawn-of-astronomy":[58.43,80.93,7.57,15.36],"lethaby-architecture-mysticism-and-myth":[66.2,80.96,6.77,15.38],"matthews-mazes-and-labyrinths":[73.06,82.38,5.79,14.04],"bulfinch-age-of-fable":[78.74,79.46,8.2,16.67],"hulme-symbolism-in-christian-art":[87.04,80.81,6.22,15.3]},tablet:{"pdf-0":[6.34,5.31,15.8,17.68],"pdf-1":[24.27,5.44,15.76,17.57],"pdf-2":[42.13,5.49,15.75,17.53],"pdf-3":[59.96,5.48,15.75,17.54],"pdf-4":[77.81,5.44,15.76,17.57],"pdf-5":[11.88,27.44,15.81,17.74],"pdf-6":[32.1,27.62,15.74,17.52],"pdf-7":[52.16,27.48,15.8,17.7],"pdf-8":[72.27,27.51,15.79,17.65],"mace-history-of-a-mouthful-of-bread":[4.98,52.33,6.65,17.89],"hamilton-incubation":[11.62,52.34,5.14,17.96],"clodd-myths-and-dreams":[16.98,49.72,5.22,20.5],"arnold-forster-studies-in-dreams":[22.32,49.72,4.86,20.44],"lang-book-of-dreams-and-ghosts":[27.16,51.46,5.6,18.77],"ribot-psychology-of-attention":[32.93,53.2,4.38,17.01],"ellis-world-of-dreams":[37.38,50.59,5.33,19.62],"layard-discoveries-at-nineveh":[42.81,49.72,6.54,20.58],"stein-sand-buried-ruins-of-khotan":[49.39,49.72,7.72,20.51],"wilson-agriculture-of-the-hidatsa":[57.24,52.33,4.97,17.89],"earle-home-life-in-colonial-days":[62.34,51.46,5.86,18.77],"lang-historical-mysteries":[68.61,51.88,9.43,18.41],"brewster-letters-on-natural-magic":[5.06,74.85,6.96,20.47],"vitruvius-ten-books-on-architecture":[12.02,78.38,6.07,17.03],"ditchfield-vanishing-england":[18.14,77.53,6.25,17.91],"mackay-extraordinary-popular-delusions":[24.42,77.6,7.09,17.96],"hulme-cryptography":[31.52,74.96,4.26,20.56],"waite-real-history-of-the-rosicrucians":[35.95,75.8,6.92,19.66],"olcott-sun-lore-of-all-ages":[42.94,77.52,5.29,17.91],"lockyer-dawn-of-astronomy":[48.32,76.65,6.39,18.77],"lethaby-architecture-mysticism-and-myth":[54.86,76.67,5.71,18.79],"matthews-mazes-and-labyrinths":[60.62,78.47,4.89,17.08],"bulfinch-age-of-fable":[65.48,74.82,6.92,20.44],"hulme-symbolism-in-christian-art":[72.77,76.14,9.31,19.11]},desk:{"pdf-0":[4.33,10.27,8.93,30.38],"pdf-1":[14.71,10.43,8.91,30.17],"pdf-2":[25.01,10.49,8.9,30.09],"pdf-3":[35.28,10.48,8.9,30.1],"pdf-4":[45.55,10.43,8.91,30.16],"pdf-5":[55.84,10.19,8.94,30.49],"pdf-6":[66.09,10.51,8.9,30.07],"pdf-7":[76.45,10.24,8.93,30.42],"pdf-8":[86.72,10.32,8.92,30.32],"mace-history-of-a-mouthful-of-bread":[3.5,55.11,4.34,36.14],"hamilton-incubation":[7.77,55.13,3.36,36.28],"clodd-myths-and-dreams":[11.34,49.84,3.41,41.41],"arnold-forster-studies-in-dreams":[14.87,49.84,3.17,41.3],"lang-book-of-dreams-and-ghosts":[17.98,53.36,3.66,37.93],"ribot-psychology-of-attention":[21.77,56.87,2.86,34.37],"ellis-world-of-dreams":[24.68,51.6,3.48,39.63],"layard-discoveries-at-nineveh":[28.15,49.84,4.27,41.57],"stein-sand-buried-ruins-of-khotan":[32.5,49.84,5.04,41.44],"wilson-agriculture-of-the-hidatsa":[37.64,55.11,3.25,36.15],"earle-home-life-in-colonial-days":[40.97,53.36,3.83,37.92],"lang-historical-mysteries":[44.82,55.13,3.62,36.27],"brewster-letters-on-natural-magic":[48.51,49.84,4.55,41.36],"vitruvius-ten-books-on-architecture":[53.11,56.87,3.97,34.4],"ditchfield-vanishing-england":[57.13,55.12,4.08,36.19],"mackay-extraordinary-popular-delusions":[61.3,55.13,4.63,36.28],"hulme-cryptography":[65.92,49.84,2.79,41.53],"waite-real-history-of-the-rosicrucians":[68.77,51.6,4.52,39.72],"olcott-sun-lore-of-all-ages":[73.33,55.12,3.46,36.18],"lockyer-dawn-of-astronomy":[76.84,53.36,4.17,37.93],"lethaby-architecture-mysticism-and-myth":[81.14,53.36,3.73,37.97],"matthews-mazes-and-labyrinths":[84.96,56.89,3.2,34.51],"bulfinch-age-of-fable":[87.95,49.84,4.52,41.3],"hulme-symbolism-in-christian-art":[92.51,53.35,3.43,37.78]}};var lh="btr-research-v1";function er(){try{let n=JSON.parse(localStorage.getItem(lh));if(n?.projects?.[n.current])return n}catch{}return{current:0,projects:[{name:"Reading notes",items:[]}]}}function Ol(n){try{localStorage.setItem(lh,JSON.stringify(n))}catch{return!1}return document.dispatchEvent(new Event("btr:research")),!0}function sa(n,e,t,i,r){let{slug:s,title:a,year:o,author:l,scan:c}=n;return{slug:s,title:a,year:o,author:l,scan:c,c:e,b:t,text:i,page:r,note:"",heading:n.chapters[e].t}}function aa(n){let e=er(),t=e.projects[e.current].items;return t.some(i=>i.slug===n.slug&&i.c===n.c&&i.b===n.b&&i.text===n.text)?"Already saved":(t.unshift(n),Ol(e)?"Saved to "+e.projects[e.current].name:"Storage unavailable")}var ch=n=>"https://breakthyrule.com/archive#read/"+n.slug+"/"+(n.c+1)+"/b"+n.b,dh=n=>[n.author,n.title,n.year,"ch. "+(n.c+1),"block "+(n.b+1),n.page?"p. "+n.page:""].filter(Boolean).join(", ");ui();var sm={"arnold-forster-studies-in-dreams":[[0,0,0,"FOEEWORD","FOREWORD"],[0,1,2626,"wiiich","which"],[0,1,3286,"Hmitation","limitation"],[0,15,21,"analogTies","analogies"],[0,17,568,"knowTi","known"],[0,20,765,"Avith","with"],[2,15,1707,"vagTie","vague"],[2,28,510,"unfamiHar","unfamiliar"],[2,28,539,"Httle","little"],[3,33,272,"disHke","dislike"],[4,29,2041,"difiScult","difficult"],[8,14,287,"Avith","with"],[10,17,140,"hiUs","hills"],[10,17,727,"stamjDede","stampede"],[12,8,61,"tranquilKty","tranquility"],[12,11,289,"foUomng","following"],[12,17,669,"Avith","with"],[14,11,48,"quaUty","quality"],[15,6,504,"Avith","with"]],"brewster-letters-on-natural-magic":[[3,1,53,"TJie","The"],[3,3,4123,"othei","other"],[3,5,5536,"tJie","the"],[5,8,3503,"trutTi","truth"],[7,23,67,"veiy","very"],[8,13,168,"distiRctly","distinctly"],[10,11,305,"Avill","will"],[14,38,1058,"wliicli","which"],[16,1,0,"MecJianical","Mechanical"],[16,107,1136,"haVe","have"],[19,3,20,"TJie","The"],[19,3,454,"TJie","The"]],"bulfinch-age-of-fable":[[0,8,570,"wThich","which"],[4,7,60,"Avhich","which"],[11,27,324,"wThen","when"],[11,45,28,"swTorn","sworn"],[13,11,2249,"wThich","which"],[13,23,85,"tKe","the"],[14,50,1128,"bewTailing","bewailing"],[20,7,197,"wrere","were"],[23,6,436,"flowTers","flowers"],[23,8,696,"wTas","was"],[26,53,385,"Cy- clops","Cyclops"],[28,30,604,"wrere","were"],[28,48,738,"Tiie","The"],[32,3,872,"wTere","were"],[35,43,226,"wTas","was"],[40,11,606,"wrere","were"],[41,7,377,"wrere","were"]],"ditchfield-vanishing-england":[[13,24,1659,"Avill","will"]],"earle-home-life-in-colonial-days":[[7,2,499,"imporTant","important"]],"hulme-cryptography":[[0,1,635,"wi-iting","writing"],[0,24,1022,"wliicli","which"],[0,32,104,"wliicli","which"],[0,28,207,"hoAvever","however"],[1,4,156,"apjDear","appear"],[1,5,223,"Avill","will"],[1,36,1113,"aflBrmative","affirmative"],[2,1,259,"knoTvledge","knowledge"],[2,3,655,"accompHshed","accomplished"],[2,17,1061,"wliicli","which"],[2,84,1029,"Avhich","which"],[2,114,168,"Avould","would"],[2,114,620,"foUows","follows"]],"hulme-symbolism-in-christian-art":[[1,89,306,"Avent","went"],[5,33,748,"othei","other"]],"lang-book-of-dreams-and-ghosts":[[0,13,43,"pubHcly","publicly"],[1,2,218,"difBculty","difficulty"],[2,14,47,"medalHon","medallion"],[5,1,1218,"pecuHarity","peculiarity"],[5,53,658,"incHnation","inclination"],[6,21,212,"Httle","little"],[6,32,240,"handHng","handling"],[8,30,57,"ofBcers","officers"],[8,74,79,"decHned","declined"],[10,43,9,"sHghtly","slightly"],[10,52,1564,"RebelHon","Rebellion"],[11,5,368,"WiUiam","William"],[11,10,449,"CathoHc","Catholic"],[11,93,354,"Httle","little"],[12,5,38,"assemHly","assembly"],[12,42,272,"unHkely","unlikely"],[14,13,33,"famiHar","familiar"],[14,15,214,"reHshing","relishing"]],"lang-historical-mysteries":[[1,51,526,"iiis","his"],[2,37,425,"stiU","still"],[3,1,640,"oiFer","offer"],[8,34,513,"waUs","walls"],[8,40,451,"Avhich","which"],[14,5,565,"diflBculties","difficulties"]],"layard-discoveries-at-nineveh":[[3,18,149,"tiian","than"],[3,39,1239,"proTide","provide"],[3,46,1618,"fuU","full"],[4,64,514,"foEowing","following"],[6,14,463,"proTided","provided"],[6,16,332,"tiieir","their"],[6,16,454,"tiieir","their"],[6,37,388,"difiiculty","difficulty"],[6,48,1041,"Tiie","The"],[6,66,356,"bctWCCn","between"],[7,15,372,"fcHintain","fountain"],[7,18,145,"weU","well"],[7,28,355,"iUustrations","illustrations"],[7,41,470,"seTere","severe"],[7,44,1082,"vaUey","valley"],[8,29,423,"tiie","the"],[8,55,331,"aiFord","afford"],[8,67,1236,"reaUy","really"],[8,97,1136,"dweUing","dwelling"],[8,138,737,"puUed","pulled"],[9,14,1101,"tiieir","their"],[9,70,316,"tiiat","that"],[9,106,189,"beUeving","believing"],[9,117,126,"veiy","very"],[10,7,388,"difiPerent","different"],[10,95,2868,"miUet","millet"],[10,100,185,"eccasionaUj","occasionally"],[11,68,864,"fuU","full"],[13,10,0,"soDgs","songs"],[13,10,581,"viUage","village"],[14,92,762,"tiie","the"],[14,149,56,"witii","with"],[14,165,165,"tiiere","there"]],"lethaby-architecture-mysticism-and-myth":[[2,21,83,"ChampoUion","Champollion"],[6,83,24,"Hght","Light"],[8,32,109,"alUed","allied"],[11,24,1205,"tKe","the"],[11,36,0,"ChampoUion","Champollion"]],"lockyer-dawn-of-astronomy":[[0,2,117,"inquiiy","inquiry"],[0,14,660,"inquiiy","inquiry"],[0,6,236,"fiiends","friends"],[0,8,42,"veiy","very"],[0,8,974,"veiy","very"],[0,8,1290,"oiientation","orientation"],[0,15,156,"inquiiies","inquiries"],[1,2,24,"wliicli","which"],[1,2,230,"Avhich","which"],[1,26,71,"opjDosed","opposed"],[2,9,773,"interjDretation","interpretation"],[3,14,643,"difiicult","difficult"],[3,21,179,"efPects","effects"],[3,39,168,"worsHp","worship"],[3,104,419,"efForts","efforts"],[3,104,448,"Avith","with"],[4,11,331,"inWsible","invisible"],[4,13,196,"Avill","will"],[4,25,167,"Avith","with"],[5,2,93,"wliicli","which"],[6,11,711,"Hkely","likely"],[6,17,358,"Avould","would"],[8,4,317,"Avhich","which"],[8,42,459,"tiie","the"],[8,50,117,"difPerence","difference"],[8,52,375,"efFectually","effectually"],[9,32,434,"aiTived","arrived"],[9,32,611,"tJie","the"],[9,72,522,"Avould","would"],[9,82,550,"Avere","were"],[10,43,118,"toAvards","towards"],[10,55,203,"Avhich","which"],[10,62,273,"Avould","would"],[11,14,181,"fouAd","found"],[11,46,50,"suflBicient","sufficient"],[11,48,13,"obHquity","obliquity"],[12,5,410,"Avould","would"],[12,41,43,"difiiculty","difficulty"],[12,42,68,"inquiiies","inquiries"],[12,44,300,"Avere","were"],[12,44,741,"tAvo","two"],[12,62,303,"Avith","with"],[12,68,185,"drawTi","drawn"],[13,3,700,"suniise","sunrise"],[13,21,746,"yeai","year"],[14,62,279,"Avould","would"],[15,12,35,"refeiTed","referred"],[15,28,695,"rejDresents","represents"],[15,40,777,"decHnation","declination"],[16,2,161,"Avere","were"],[16,7,414,"Avith","with"],[17,4,260,"difFerence","difference"],[17,10,44,"wliicli","which"],[17,10,119,"temjDle","temple"],[18,17,224,"haWng","having"],[18,19,75,"tAventieth","twentieth"],[18,28,368,"Avith","with"],[18,41,391,"Avere","were"],[18,46,115,"Avere","were"],[18,45,16,"tAvo","two"],[18,45,140,"Avhich","which"],[18,45,200,"Avhich","which"],[18,45,463,"throAvn","thrown"],[18,46,155,"Avesterly","westerly"],[18,48,253,"Avould","would"],[18,71,89,"ampHtude","amplitude"],[20,19,162,"coiTecting","correcting"],[20,25,3,"Avill","will"],[21,65,60,"wliicli","which"],[21,69,102,"Avhich","which"],[21,86,127,"Avhich","which"],[22,3,47,"Avere","were"],[22,9,58,"obWously","obviously"],[23,20,5,"wliicli","which"],[23,169,110,"haWng","having"],[24,3,236,"agTiculturist","agriculturist"],[24,20,285,"agiicultural","agricultural"],[24,30,50,"giVe","give"],[25,29,3,"Avill","will"],[26,22,51,"Avith","with"],[28,99,67,"Avere","were"],[28,112,27,"acknoAvledged","acknowledged"],[28,119,733,"fiUed","filled"],[29,3,84,"shoAv","show"],[29,77,1219,"Avere","were"],[30,80,16,"foUowing","following"],[30,418,0,"HiUs","Hills"],[31,10,355,"AmpHtude","Amplitude"],[31,35,1541,"decHnation","declination"],[32,12,77,"authoiities","authorities"],[32,32,174,"authoiities","authorities"],[32,34,281,"suniise","sunrise"],[32,58,173,"outHne","outline"],[32,60,105,"attiibuted","attributed"],[32,87,214,"yeai","year"],[33,2,120,"resembHng","resembling"],[33,2,237,"ampHtude","amplitude"],[33,22,11,"oiigin","origin"],[33,56,156,"inquiiy","inquiry"],[33,56,352,"probabiHty","probability"],[33,157,221,"Avere","were"],[34,4,98,"pjTamid","pyramid"],[34,60,4,"unHke","unlike"],[35,26,70,"refeiTed","referred"],[35,36,249,"symboLs","symbols"],[35,37,215,"spiing","spring"],[35,41,390,"suniise","sunrise"],[35,56,265,"veiy","very"],[35,63,112,"veiy","very"],[35,76,57,"othei","other"],[35,90,350,"Avhich","which"],[36,8,131,"Avith","with"],[36,64,69,"oflFspring","offspring"],[36,68,199,"othei","other"],[37,9,490,"symboKcally","symbolically"],[37,19,1406,"knowTi","known"],[37,21,820,"Hght","Light"],[37,27,982,"oiiginally","originally"],[37,53,161,"estabKshed","established"],[37,60,158,"spiing","spring"],[37,62,88,"oiiginated","originated"],[37,63,463,"occuiTed","occurred"],[37,82,146,"estabHshed","established"],[37,159,172,"piiceless","priceless"],[37,202,54,"veiy","very"],[37,202,362,"authoiities","authorities"],[38,44,281,"surpiising","surprising"],[38,74,86,"oiiented","oriented"],[38,141,381,"veiy","very"],[38,152,87,"oiientation","orientation"]],"mace-history-of-a-mouthful-of-bread":[[34,28,1525,"outliDes","outlines"],[37,22,485,"moUusks","mollusks"],[38,24,1423,"othei","other"]],"mackay-extraordinary-popular-delusions":[[1,64,196,"wTas","was"],[1,64,226,"wThen","when"],[1,151,1561,"wrere","were"],[2,258,380,"wThich","which"],[2,258,708,"wTere","were"],[4,12,713,"wTere","were"],[4,162,2443,"wTere","were"],[4,15,541,"iiis","his"],[4,15,635,"iiis","his"],[4,74,1298,"twTo","two"],[4,101,648,"throAvn","thrown"],[4,157,1620,"wliicli","which"],[4,157,3086,"wrere","were"],[4,311,495,"wrere","were"],[4,191,1375,"amoDg","among"],[4,205,309,"Avith","with"],[4,329,969,"Avith","with"],[4,379,426,"Avith","with"],[4,205,760,"Avould","would"],[4,273,965,"wTas","was"],[6,157,883,"Avill","will"],[7,33,1005,"wTas","was"]],"matthews-mazes-and-labyrinths":[[12,15,330,"wTould","would"]],"ribot-psychology-of-attention":[[1,11,364,"feeHng","feeling"],[2,90,7,"feeHng","feeling"],[4,13,920,"sHght","slight"]],"stein-sand-buried-ruins-of-khotan":[[0,1,103,"inteUigible","intelligible"],[0,8,174,"accompHshing","accomplishing"],[0,20,717,"faciUties","facilities"],[0,20,844,"wiU","will"],[0,42,785,"accompUshed","accomplished"],[1,12,156,"prevaiUng","prevailing"],[1,12,780,"suppUes","supplies"],[2,2,437,"cooUes","coolies"],[2,17,182,"obUged","obliged"],[2,21,580,"pjTamid","pyramid"],[2,28,926,"PoHtical","Political"],[2,30,219,"vaUeys","valleys"],[3,22,1019,"cHmbs","climbs"],[3,24,1023,"fertiHty","fertility"],[3,32,377,"intelHgent","intelligent"],[4,21,187,"stiU","still"],[4,21,690,"deUghtfully","delightfully"],[4,22,403,"swoUen","swollen"],[6,30,523,"waUs","walls"],[7,20,960,"eWdently","evidently"],[8,2,453,"weU","well"],[9,6,105,"Httle","little"],[9,41,662,"strewTi","strewn"],[10,14,1040,"deUghtfully","delightfully"],[10,17,682,"reaUsed","realised"],[10,32,457,"cuHnary","culinary"],[10,38,79,"travelUng","travelling"],[12,6,766,"viUage","village"],[12,14,790,"eWdent","evident"],[13,37,62,"faUing","falling"],[14,10,86,"soUd","solid"],[14,25,77,"sunHght","sunlight"],[14,33,578,"Hght","Light"],[15,15,1093,"tiieir","their"],[16,13,358,"earUer","earlier"],[17,22,534,"stiU","still"],[17,25,858,"tiieir","their"],[18,7,1719,"showTi","shown"],[18,14,414,"resembUng","resembling"],[18,14,1895,"beUeve","believe"],[19,3,709,"wTiting","writing"],[19,23,334,"tiie","the"],[20,15,155,"dweUings","dwellings"],[20,28,344,"pubUcation","publication"],[20,28,632,"earUer","earlier"],[20,35,995,"suppUed","supplied"],[21,9,702,"Httle","little"],[22,31,1253,"towTi","town"],[23,12,523,"difiSculties","difficulties"],[23,25,461,"dweUing","dwelling"],[23,30,677,"deUghtful","delightful"],[24,18,333,"faiUngs","failings"],[24,36,87,"Httle","little"],[25,40,1116,"symboUse","symbolise"],[26,2,1209,"wTitten","written"],[26,26,841,"stiU","still"],[27,10,793,"Hght","Light"],[27,12,296,"deaUng","dealing"],[29,14,388,"stUl","still"],[29,21,480,"wiUows","willows"],[30,10,442,"tiie","the"],[30,10,618,"sHght","slight"],[30,14,1301,"Httle","little"],[30,15,600,"Httle","little"],[33,2,874,"deUghtfully","delightfully"],[33,12,246,"Httle","little"],[33,22,126,"pubUc","public"],[33,22,227,"bustUng","bustling"]],"vitruvius-ten-books-on-architecture":[[80,23,4,"VITRUVroS","VITRUVIUS"],[81,11,195,"VITRUVroS","VITRUVIUS"]],"waite-real-history-of-the-rosicrucians":[[4,2,270,"earKest","earliest"]],"wilson-agriculture-of-the-hidatsa":[[5,536,199,"awTay","away"],[8,5,23,"somewThat","somewhat"],[8,6,60,"wrere","were"]]};function ph(n){for(let[e,t,i,r,s]of(sm[n.slug]||[]).slice().sort((a,o)=>o[2]-a[2])){let a=n.chapters[e]?.b[t];typeof a?.[1]=="string"&&a[1].startsWith(r,i)&&(a[1]=a[1].slice(0,i)+s+a[1].slice(i+r.length))}return n}var am="/site/data/reading/",Bl=null;var pi=new Map;var yh=async(n,e)=>{if(n=globalThis.koArchive?n.split("?")[0]:n,globalThis.koArchive?.[n]){let i=Uint8Array.from(atob(globalThis.koArchive[n]),r=>r.charCodeAt(0));return new Response(new Blob([i]).stream().pipeThrough(new DecompressionStream("gzip"))).json()}let t=await fetch(am+n,e);if(!t.ok)throw new Error("unavailable");return t.json()},om=async()=>(await _h()).rev||"1";function _h(){return Bl||(Bl=yh("index.json",{cache:"no-cache"}).catch(n=>{throw Bl=null,n}))}async function fi(){return(await _h()).books}async function _n(n){if(pi.has(n))return pi.get(n);if(wh(n))return pi.set(n,hm(n).catch(e=>{throw pi.delete(n),e})),pi.get(n);if(!/^[a-z0-9-]+$/.test(n))throw new Error("unknown book");return pi.set(n,om().then(e=>yh(n+".json?v="+e)).then(ph).catch(e=>{throw pi.delete(n),e})),pi.get(n)}var lm=/^(?:pg-\d{1,7}|ia-[A-Za-z0-9][A-Za-z0-9._-]{0,99})$/,wh=n=>lm.test(String(n)),zl=new Map;function cm(n,e){if(!(!wh(n)||!e?.title)){zl.set(n,e);try{sessionStorage.setItem("btr-book-"+n,JSON.stringify({title:String(e.title).slice(0,240),author:String(e.author||"").slice(0,160)}))}catch{}}}function dm(n){if(zl.has(n))return zl.get(n);try{return JSON.parse(sessionStorage.getItem("btr-book-"+n)||"null")||{}}catch{return{}}}async function fh(n){for(let e of n){if(e===null){await new Promise(t=>setTimeout(t,1200));continue}try{let t=await fetch(e);if(t.ok){let i=await t.text();if(i.length>400&&!/^\s*<(?:!doctype|html)/i.test(i))return i}}catch{}}throw new Error("unavailable")}async function hm(n){let e=n.slice(3),t=dm(n);if(n.startsWith("pg-")){let a=await fh(["/api/book-text?pg="+e,`https://www.gutenberg.org/cache/epub/${e}/pg${e}.txt`]);return bh(n,a,{...t,credit:"Project Gutenberg",source:"https://www.gutenberg.org/ebooks/"+e})}let i=t.title?null:fetch(`https://archive.org/metadata/${encodeURIComponent(e)}/metadata`,{signal:AbortSignal.timeout?.(8e3)}).then(a=>a.json()).then(({result:a={}})=>({title:[a.title].flat()[0],author:[a.creator].flat().filter(Boolean).slice(0,2).join(", ")})).catch(()=>null),r=await fh([`https://archive.org/download/${encodeURIComponent(e)}/${encodeURIComponent(e)}_djvu.txt`,"/api/book-text?ia="+encodeURIComponent(e),null,"/api/book-text?ia="+encodeURIComponent(e)]),s=await i;return s?.title&&cm(n,s),bh(n,r,{...t,...s?.title?s:{},credit:"Internet Archive",scan:e,source:"https://archive.org/details/"+e,ocr:!0})}var Di=n=>String(n).normalize("NFKD").replace(/[^\p{L}]+/gu,"").toLowerCase(),ca=n=>{let e=(n.match(/\p{Lu}/gu)||[]).length;return e>3&&e>(n.match(/\p{Ll}/gu)||[]).length*2},Vl=n=>/^[\p{L}\d .,:;'’&()—-]+$/u.test(n)&&!/^\W*\S*\d|\b(?=\S*\d)(?=\S*[a-z])\S+|\s\S{1,2}$/i.test(n)&&!/^\p{L}{1,2} \p{Lu}{3}/u.test(n),um=/digiti[sz]ed (?:by|for)|internet archive|archive\.org|microsoft corporation|google|university of toronto|^\W*(?:printed in|all rights reserved|copyright,? \d{4})|this is a digital copy|book search|http:\/\//i;function pm(n){let e=String(n).replace(/\r\n?/g,`
`).replace(/\u00ad/g,"").split(/\n[ \t]*\n+/).map(d=>d.split(`
`).map(u=>u.replace(/\s+/g," ").trim()).filter(Boolean)).filter(d=>d.length),t=new Map,i=d=>d.length===1&&d[0].length<=90;for(let d of e)if(i(d)){let u=Di(d[0]);u.length>3&&t.set(u,(t.get(u)||0)+1)}let r=[...t].filter(([,d])=>d>=4).map(([d])=>d),s=new Map;for(let[d,u]of t)d.length>6&&s.set(d.slice(0,7),(s.get(d.slice(0,7))||0)+u);let a=(d,u)=>{if(d===u)return!0;if(Math.abs(d.length-u.length)>2||d.length<8)return!1;let h=0;for(let p=0,x=0;p<d.length&&x<u.length;p++,x++)if(d[p]!==u[x]){if(++h>2)return!1;d.length>u.length&&d[p+1]===u[x]?p++:u.length>d.length&&d[p]===u[x+1]&&x++}return!0},o=[],l=new Set,c=!0;for(let d=0;d<e.length;d++){let u=e[d],h=u[0],p=Di(h);if(u.length<=3&&um.test(u.join(" "))&&u.join(" ").length<260)continue;if(i(u)){if(/^\W*(?:\d{1,4}|[ivxlc]{1,7})\W*$/.test(h)&&!/^[IVXLC]+\.?$/.test(h))continue;let f=/^[IVXLC]{1,7}\.?$/.test(h),m=e[d+1];if(f&&m&&m.length<=2&&m.join(" ").length<=90&&/\p{Lu}{3}/u.test(m[0])&&!/\d/.test(m[0])){let M=m.join(" ");o.push({head:`${h.replace(/\.$/,"")}. ${M}`}),l.add(Di(M)),d++,c=!1;continue}let y=/^(?:chapter|chap|book|part|section|lecture)\.? +[\dIVXLC]{1,7}\.?$/i.test(h);if(!y&&ca(h)&&p.length>6&&s.get(p.slice(0,7))>=5){if(l.has(p.slice(0,7))||!Vl(h))continue;l.add(p.slice(0,7)),o.push({head:h.replace(/\.$/,"")});continue}let k=/^\W*\d{1,4}\b.{3,}$|^.{3,}\b\d{1,4}\W*$/.test(h),A=Di(h).length>3&&(h.match(/\p{Lu}/gu)||[]).length>(h.match(/\p{Ll}/gu)||[]).length*2;if(y&&!(l.has(p)&&t.get(p)>=4)){l.add(p);let M=m&&i(m)&&m[0].length>3&&!/\d\W*$/.test(m[0])&&!/^(?:chapter|chap|book|part|section)\b/i.test(m[0])?m[0]:"";M&&(l.add(Di(M)),d++),o.push({head:h.replace(/\.$/,"")+(M?": "+M.replace(/\.$/,""):"")}),c=!1;continue}if(p.length>3&&r.some(M=>a(M,p)||M.length>7&&p.includes(M)&&p.length-M.length<12)){if(k||l.has(p)||!A||c||!Vl(h))continue;l.add(p),o.push({head:h});continue}if(k&&A&&!/^(?:chapter|book|part|section|canto|letter|lecture|appendix)\b/i.test(h)||p.length<h.length*.45)continue}let x=u.join(`
`).replace(/(\p{L})-\s*\n(?=\p{Ll})/gu,"$1").replace(/\s+/g," ").replace(/ +([;:,.!?])/g,"$1").replace(/([“‘(]) +/g,"$1").trim();if(x.length>60&&Di(x).length<x.length*.55)continue;let v=o.at(-1);if(v?.text&&x.length>1&&!/[.!?:;"”’)\]*—]$/.test(v.text)&&/^[\p{Ll}(,;]/u.test(x)&&v.text.length>60){v.text=/\p{L}-$/u.test(v.text)?v.text.slice(0,-1)+x:v.text+" "+x;continue}x.length>200&&(c=!1),o.push({text:x})}return o}var Sh=/^(?:chapter|book|part|canto|act|scene|letter|section|volume|lecture|preface|introduction|prologue|epilogue|appendix|conclusion|foreword|contents|dedication|notes?)\b[^.!?]{0,70}\.?$|^[IVXLC]{1,7}\.?$/i,Mh="(?:[\\dIVXLC]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:the )?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last))",$r=new RegExp("^(?:chapter|chap\\.|book|part|canto|act|scene|letter|section|volume|vol\\.|lecture|stave|fable|tale|adventure|number|no\\.) *"+Mh+"\\b","i"),oa=new RegExp("^(?:chapter|chap\\.|book|part|canto|act|scene|letter|section|volume|vol\\.|lecture|stave|fable|tale|adventure) *"+Mh+"[.:]?$|^(?:[IVXLC]{1,7}|\\d{1,3})\\.?$","i"),fm=new RegExp("^((?:chapter|book|part|canto|act|scene|letter|section|volume|lecture|stave) (?:[IVXLC]+|\\d+)) (?=[\\p{Lu}\u201C])","iu"),mh=/^(?:book|part|volume|vol\.|act)\b/i,nr=n=>n.toLowerCase().normalize("NFKD").replace(/[^a-z\d]+/g,""),la=n=>n.replace(/\s*--+\s*/g,"\u2014").replace(/(^|[\s(\[—‘'])"/g,"$1\u201C").replace(/"/g,"\u201D").replace(/(\p{L})'(?=\p{L})/gu,"$1\u2019").replace(/_([^_]{1,300})_/g,"$1").replace(/(^|\s)=([^=]{1,200})=(?=[\s.,;:]|$)/g,"$1$2").replace(/(?<=[\p{L}.,;:!?”’)])\[(\d{1,3})\]/gu,(e,t)=>t.replace(/\d/g,i=>"\u2070\xB9\xB2\xB3\u2074\u2075\u2076\u2077\u2078\u2079"[i])).replace(/\s+/g," ").trim();function mm(n){let e=[],t=[],i=9;for(let v of[...n.split(`
`),""]){if(v.trim()){t.push(v);continue}t.length&&(e.push({lines:t,gap:i,text:t.map(f=>f.trim()).join(" ").replace(/\s+/g," ").replace(/^(?:[—–-]+|\[) ?([IVXLC]+|\d{1,3}) ?(?:[—–-]+|\])$/,"$1")}),t=[],i=0),i++}let r=new Map,s=e.findIndex(v=>/^(?:table of )?contents\b.{0,30}$/i.test(v.lines[0].trim())&&v.text.length<9e3),a=0;if(s>=0){let v=s,f=m=>{for(let y of m){let k=y.trim().replace(/(?:[\s.]{3,}|\s{2,})[\dxvil]{1,5}$/i,""),A=nr(k);(A.length>2||oa.test(k))&&r.set(A,k.replace(/\s+/g," "))}};for(f(e[v].lines.slice(1)),v++;v<e.length;v++){let{lines:m,text:y}=e[v];if((m.length>1?m.filter(A=>A.trim().length>62).length>m.length*.5:y.length>110)||m.length<=3&&(r.has(nr(y))||r.has(nr(m[0])))||v>s+1&&e[v].gap>3&&$r.test(y)&&r.size>3)break;f(m)}r.size>1?a=v:r.clear()}let o=r.size>3,l=[],c=v=>v.replace(/\s*\[(?:Illustration|Footnote)[^\]]*\]?/gi,"").replace(/\s*[.:]$/,"").trim(),d={t:"Opening pages",b:[]},u=0,h=[...r.values()].some(v=>/^II\.? /.test(v)),p=v=>{if(v=la(c(v)),/[\[]/.test(v)||(v=v.replace(/\.?\]/g,"")),v=v.replace(fm,"$1. "),h&&(v=v.replace(/^([IVXLC]{1,7}) (?=\p{Lu})/u,"$1. ")),u=0,d.head&&!d.b.length){mh.test(d.t)&&!mh.test(v)?d={t:d.t+" \xB7 "+v,b:[],head:!0}:d={t:v,b:[["h",d.t]],head:!0};return}d.b.length&&l.push(d),d={t:v,b:[],head:!0}};for(let v=0;v<e.length;v++){if(s>=0&&v>=s&&v<a)continue;let{lines:f,gap:m,text:y}=e[v],k=e[v+1],A=nr(y);if(/^\[Illustration[^\]]*\]$/i.test(y)||/^\[Illustration:?\s*\] *\P{Ll}{3,120}$/u.test(y.replace(/^\[illustration/i,"[Illustration"))&&y.length<160){let B=y.replace(/^\[Illustration:?\s*|\]\s*/gi,"").trim();B&&d.head&&d.b.push(["c",la(B)]);continue}if(/^[\s*·•.—-]+$/.test(y)){d.b.length&&d.b.push(["h","\u2766"]);continue}let M=f.length<=4&&y.length<=170,S=nr(f[0]);if(M&&(m>1||oa.test(y)&&$r.test(y))&&(r.has(A)||$r.test(y)&&!/[,;]$/.test(y)&&(y.length<90||f[0].trim().length<40)||Sh.test(y)&&y.length<=90&&!(o&&/^[IVXLC\d]+\.?$/i.test(y)))){let B=r.has(A)?r.get(A):y,W=k&&k.lines.length<=3&&k.text.length<=110?k.text:"";W&&(r.has(A+nr(W))||oa.test(y)&&!$r.test(W)&&!oa.test(W)&&!/^["“‘'\[(]/.test(W)&&!/[,;?!]$/.test(W)&&(!/\.$/.test(W)||W===W.toUpperCase())&&e[v+2]?.text.length>60)&&(B=y.replace(/[.:]$/,"")+". "+W,v++),p(B);continue}if(M&&m>2&&!/[,;]$/.test(y)&&y.length<80&&(r.has(S)&&S.length>5||y===y.toUpperCase()&&/\p{Lu}{3}/u.test(y)&&d.b.length>3)){p(y);continue}let g=f.filter(B=>/^\s*["“‘'(\[_—]*\p{Lu}/u.test(B)).length,_=f.every(B=>/^\s{2,}\S/.test(B)),L=Math.max(...f.slice(0,-1).map(B=>B.trim().length));if(f.length>1&&L<64&&(_?g>f.length*.5:g>f.length*(/^[\p{Lu} .’']{3,30}\.?$/u.test(f[0].trim())?.5:.8)&&(f.length>2||L<50))){for(let[B,W]of f.entries())d.b.push(["p",la(W).replace(/^_|_$|(?<=[(\s“‘])_|_(?=[).,;:!?”’\s])/g,""),"","v",...B?[]:[1]]),u+=W.trim().split(/\s+/).length;continue}let C=y.split(" ").length;if(u>(d.head?14e3:3200)&&d.b.length){let B=d.t.replace(/ \(\d+\)$/,""),W=Number(/ \((\d+)\)$/.exec(d.t)?.[1]||1)+1,F=d.head;l.push(d),d={t:`${B} (${W})`,b:[],head:F},u=0}d.b.push(["p",la(y)]),u+=C}d.b.length&&l.push(d);let x=v=>v.b.reduce((f,m)=>f+m[1].split(" ").length,0);for(let v=l.length-2;v>=0;v--)if(x(l[v])<25&&!(l[v].head&&$r.test(l[v].t))){let[f]=l.splice(v,1);l[v].b.unshift(...f.head?[["h",f.t]]:[],...f.b)}for(let v of l)delete v.head,v.b.some(f=>f[0]==="p")||v.b.push(["p",v.t]);return l}var gm=n=>{let e=!1;return n.replace(/ ?["“”] ?/g,(t,i)=>{let r=i?n[i-1]:"",s=n[i+t.length]||"",a=t[0]===" ",o=t.at(-1)===" "&&t.length>1,l=!r||a&&!o||/[(\[—-]/.test(r)&&!a?!0:o&&!a||!s?!1:!e;return e=l,l?(r&&(a||o)&&!/[(\[—-]/.test(r)?" ":"")+"\u201C":"\u201D"+(s&&(a||o)&&!/[,.;:!?)\]]/.test(s)?" ":"")}).replace(/(\p{L}) ?' ?s\b/gu,"$1\u2019s").replace(/(\p{L})'(?=\p{L})/gu,"$1\u2019")},Hl={tlie:"the",tbe:"the",tiie:"the",thc:"the",tlic:"the",tlien:"then",tliey:"they",tliis:"this",tbis:"this",tliat:"that",tbat:"that",tliere:"there",tlieir:"their",tbeir:"their",tlian:"than",tbey:"they",wbich:"which",whicli:"which",wliich:"which",wlien:"when",wben:"when",wlio:"who",wbo:"who",witli:"with",witb:"with",liis:"his",liim:"him",liave:"have",bave:"have",aud:"and",arid:"arid",sucli:"such",mucli:"much",eacli:"each",otlier:"other",otber:"other",notliing:"nothing",witliout:"without",altliough:"although",tlirough:"through",tbrough:"through",onlv:"only",verv:"very",manv:"many",anv:"any"};delete Hl.arid;var xm=new RegExp("\\b(?:"+Object.keys(Hl).join("|")+")\\b","gi"),bm=n=>n.replace(/(?<![\p{L}])\p{Ll}+[HU]\p{Ll}+(?!\p{L})/gu,e=>e.replace(/[HU]/,"li")).replace(xm,e=>{let t=Hl[e.toLowerCase()];return e===e.toUpperCase()?t.toUpperCase():/^\p{Lu}/u.test(e)?t[0].toUpperCase()+t.slice(1):t});function gh(n,e){if(n===e)return!0;let t=Math.floor(Math.min(n.length,e.length)/6);if(n.length<9||e.length<9||Math.abs(n.length-e.length)>t)return!1;let i=Array.from({length:e.length+1},(r,s)=>s);for(let r=1;r<=n.length;r++){let s=[r];for(let a=1;a<=e.length;a++)s[a]=Math.min(i[a]+1,s[a-1]+1,i[a-1]+(n[r-1]!==e[a-1]));i=s}return i[e.length]<=t}var xh=/^(?:[*†‡§■^•'’]|\(?\d{1,2}\)?[ .)]) ?\S/u,vm=/[.!?:;”’)\]*—]\W*$/u,ym=n=>{if(n.length>70||/^(?:chapter|chap|book|part|section|lecture|vol|letter|canto|act)\b/i.test(n))return!1;let e=n.replace(/^[\divxlc]{1,6}\s+|\s+[\dioljsS]{1,4}$/g,"");return e!==n&&/\d|^[ivxlc]+ | [iol\d]{2,4}$/.test(n)&&ca(e)};function _m(n){let e=n.b.filter(i=>!ym(i[1])),t=[];for(let i of e){let r=i[1];if(/^\p{Ll}\p{L}*[ ,;.’-]/u.test(r)||/^\p{Ll}+$/u.test(r)){let s=t.length-1,a=Math.max(0,s-4);for(;s>=a&&(vm.test(t[s][1])||t[s][1].length<45);){let[o,l]=t[s];if(o!=="f"&&o!=="c"&&!xh.test(l)&&l.length>110){s=-1;break}s--}if(s>=a&&s>=0){let o=t[s][1];t[s][1]=/\p{L}[-*]$/u.test(o)?o.slice(0,-1)+r:o+" "+r;for(let l=s+1;l<t.length;l++)t[l][0]==="p"&&(t[l][0]=xh.test(t[l][1])?"f":t[l][1].length<=110?"c":"p");continue}}t.push(i)}n.b=t}function bh(n,e,t={}){let i=String(e).replace(/\r\n?/g,`
`).replace(/\u00ad/g,""),r=/\*\*\* ?START OF (?:THE|THIS) PROJECT GUTENBERG[^\n]*\n/i.exec(i),s=/\*\*\* ?END OF (?:THE|THIS) PROJECT GUTENBERG/i.exec(i);s&&(i=i.slice(0,s.index)),r&&(i=i.slice(r.index+r[0].length));let a=t.title,o=t.author;a||(a=/^Title: *(.+)$/m.exec(e)?.[1]?.trim()),o||(o=/^Author: *(.+)$/m.exec(e)?.[1]?.trim());let l=[],c={t:"Opening pages",b:[]},d=0,u=()=>{c.b.length&&l.push(c)};t.ocr||l.push(...mm(i));let h=t.ocr?pm(i):[],p=[],x=t.ocr&&(i.slice(0,2e5).match(/\bthe\b/gi)||[]).length>Math.min(i.length,2e5)/400,v=/^(?:chapter|chap|book|part|section|lecture|volume|vol|letter|canto|act)\b\.? *[\dIVXLC]{1,7}\b/i,f="",m=!1,y=M=>{if(t.ocr&&/(?:^|\s)CHAP\.?$/.test(M))return!1;let S=v.exec(M)?.[0].toLowerCase().replace(/\W+/g,"")||"",g=Di(S?M.slice(v.exec(M)[0].length):M.replace(/[\s.]+[\divxlcj]{1,6}\W*$/i,""));return(S?S===f&&(!g||p.some(_=>gh(_,g))):p.some(_=>gh(_,g)))?!1:(S&&(f=S),g&&p.push(g),!0)},k=M=>M.replace(/[\s.]+(?:\d{1,4}|[ivxlcj]{1,6})\W*$/,"").replace(/[.,;:]$/,"").trim()||M;for(let M of h){if(M.head){if(!y(M.head)){m=!0;continue}u(),c={t:k(M.head),b:[]},d=0;continue}let S=(M.text??M).split(`
`).map(B=>B.trim()).filter(Boolean);if(!S.length)continue;let g=S.join(" ").replace(/(\p{L})- (?=\p{Ll})/gu,t.ocr?"$1":"$1- ").replace(/\s+/g," ").replace(/_([^_]{1,200})_/g,"$1").trim();if(!g||t.ocr&&!/\p{L}{2}/u.test(g))continue;if(S.length<=2&&g.length<=90&&Sh.test(g)&&!(t.ocr&&/^(?:book|part|act|scene|letter|section|volume|notes?|canto|lecture|chapter)\b/i.test(g)&&!v.test(g)&&!ca(g)&&g.length>8)&&!(t.ocr&&/ (?:of|the|and|an?|in|to|for|by|reads?|provides?)$/.test(g))&&!(t.ocr&&(g.match(/\p{Lu}/gu)||[]).length<3)&&!(t.ocr&&!Vl(g)&&!/^\w+ [\dIVXLC]+\.?$/i.test(g))){if(!y(g)){m=!0;continue}u(),c={t:k(g),b:[]},d=0;continue}t.ocr&&(g=gm(x?bm(g):g));let _=c.b.at(-1);if(m&&_&&_[1].length>60&&!/[.!?:;”’)\]*—]$/.test(_[1])&&/^[\p{Ll}(,;]/u.test(g)){_[1]=/\p{L}-$/u.test(_[1])?_[1].slice(0,-1)+g:_[1]+" "+g,m=!1;continue}m=!1;let L=g.split(" ").length,C=c.t.startsWith("Opening pages")?3200:12e3;if(d>C&&c.b.length&&(d>C*1.3||/[.!?]\W*$/.test(c.b.at(-1)[1])&&!/^\p{Ll}/u.test(g))){let B=c.t.replace(/ \(\d+\)$/,""),W=Number(/ \((\d+)\)$/.exec(c.t)?.[1]||1)+1;u(),c={t:`${B} (${W})`,b:[]},d=0}c.b.push(["p",g]),d+=L}if(u(),t.ocr)for(let M=1;M<l.length;M++)l[M].b.reduce((S,g)=>S+g[1].split(" ").length,0)<90&&(l[M-1].b.push(["p",l[M].t],...l[M].b),l.splice(M--,1));if(t.ocr){for(let M of l){_m(M);let S=M.b[0];/^(?:chapter|book|part|section|lecture|letter) *[\dIVXLC]+$/i.test(M.t)&&M.b.length>1&&S[1].length<100&&ca(S[1])&&!/\d$/.test(S[1])&&(M.t+=": "+S[1].replace(/\.$/,""),M.b.shift());for(let g of M.b)g[0]==="p"&&g[1].length<400&&/^(?:[*†‡■•^'’‘]|\d{1,2}) ?\p{Lu}/u.test(g[1])&&/\bp{1,2}\. ?\d|\bibid\b|\bop\. cit|\bvol\. [ivx\d]/i.test(g[1])&&(g[0]="f")}for(let M=l.length-1;M>=0;M--)l[M].b.length||l.splice(M,1)}if(l.every(M=>M.t.startsWith("Opening pages"))&&l.forEach((M,S)=>{M.t="Part "+(S+1)}),!l.length)throw new Error("unavailable");let A=[...n].reduce((M,S)=>M*31+S.charCodeAt(0)>>>0,7)%360;return{slug:n,outside:!0,title:a||"Untitled book",author:o||"",credit:t.credit||"",year:"",kind:"",area:t.credit||"",areaId:"",hue:A,lede:"",about:"",scan:t.scan||"",source:t.source||"",ocr:!!t.ocr,chapters:l,notes:[]}}function pn(n,e){for(let t=Math.min(e,n.b.length-1);t>=0;t--)if(n.b[t][0]==="p"&&n.b[t][2])return n.b[t][2];return""}function Th(n,e=null){let t=[];return n.chapters.forEach((i,r)=>i.b.forEach((s,a)=>{s[0]==="p"&&s[1].length>80&&!(e&&e.c===r&&e.b===a)&&t.push({c:r,b:a})})),t[Math.floor(Math.random()*t.length)]||{c:0,b:0}}var wm=n=>Math.max(1,Math.round(n/230));function da(n){let e=wm(n);return e<60?e+" min":(e/60>=10?Math.round(e/60):Math.round(e/6)/10)+" h"}var vh=n=>String(n||"").normalize("NFKD").replace(/\p{M}/gu,"").replace(/[‘’]/g,"'").replace(/[“”]/g,'"').toLowerCase();function Ah(n,e,t,i=150){let r=Math.max(0,e-i*.4),s=Math.min(n.length,e+t+i*.6);return r>0&&(r=n.indexOf(" ",r)+1||r),s<n.length&&(s=n.lastIndexOf(" ",s)>e+t?n.lastIndexOf(" ",s):s),{before:(r>0?"\u2026":"")+n.slice(r,e),hit:n.slice(e,e+t),after:n.slice(e+t,s)+(s<n.length?"\u2026":"")}}function ha(n,e,t=200){let i=/^"(.+)"$/.exec(e.trim())?.[1],r=(i?[i]:e.split(/\s+/)).map(vh).filter(a=>a.length>1),s=[];return r.length&&n.chapters.forEach((a,o)=>a.b.forEach((l,c)=>{if(l[0]!=="p"||s.length>=t)return;let d=vh(l[1]),u=d.indexOf(r[0]);u<0||!r.every(h=>d.includes(h))||s.push({c:o,b:c,at:d.length===l[1].length?u:0,length:d.length===l[1].length?r[0].length:0})})),s}function Yr(n,e){let t=n?.b[e];if(!t||t[0]==="p")return[e,0];if(t[0]==="x"&&t[1]!=null)return[t[1],t[2]||0];let i=n.b.findIndex((r,s)=>s>e&&r[0]==="p");return[i<0?e:i,0]}function kh(n,e){let[t,i]=Yr(n,e.b),r=n?.b[t]?.[1];if(typeof r!="string")return e;let s=e.s+i,a=e.e+i,o=c=>String(c||"").replace(/[^\p{L}\p{N}]+/gu,""),l=o(e.q);if(l&&!o(r.slice(s,a)).startsWith(l)){let c=[],d="";for(let h=0;h<r.length;h++)/[\p{L}\p{N}]/u.test(r[h])&&(d+=r[h],c.push(h));let u=[];for(let h=d.indexOf(l);h>=0;h=d.indexOf(l,h+1))u.push(h);if(u.length){let h=u.sort((x,v)=>Math.abs(c[x]-s)-Math.abs(c[v]-s))[0],p=e.e-e.s;s=c[h],a=e.q.length<300?c[h+l.length-1]+1:s+p,/[.,;:!?”’)]/.test(r[a]||"")&&/[.,;:!?"”'’)]$/.test(e.q)&&a++}}return t===e.b&&s===e.s&&a===e.e?e:{...e,b:t,s,e:Math.min(a,r.length)}}ui();var ua=13,mi=(n,e,t)=>Math.max(e,Math.min(t,n)),Sm=n=>n<.5?4*n*n*n:1-(-2*n+2)**3/2;function Eh(n,e,t){let i=re=>P("div",{className:"bk-paper bk-"+re,ariaHidden:"true"}),r=i("l"),s=i("r"),a=[P("p",{className:"bk-head bk-l"}),P("p",{className:"bk-head bk-r"})],o=[P("p",{className:"bk-foot bk-l"}),P("p",{className:"bk-foot bk-r"})],l=(re,ye,Q)=>P("button",{type:"button",className:"bk-corner bk-"+(re<0?"l":"r"),title:ye,ariaLabel:ye,onclick:()=>fe(re)},un(Q,20)),c=l(-1,"Previous page (\u2190)","back"),d=l(1,"Next page (\u2192)","next"),u=re=>P("div",{className:"bk-edge bk-"+(re<0?"l":"r"),onclick:()=>fe(re)}),h=P("div",{className:"bk-view"},n),p=P("i",{className:"bk-stack bk-l"}),x=P("i",{className:"bk-stack bk-r"}),v=P("i",{className:"bk-ribbon",hidden:!0}),f=P("div",{className:"bk"},P("i",{className:"bk-board"}),p,x,r,s,u(-1),u(1),h,...a,...o,P("i",{className:"bk-gutter"}),v,c,d),m=!1,y=0,k=2,A=0,M=0,S=0,g=0,_=0,L=1,C=[],B=null,W=null,F=()=>n.getBoundingClientRect().left,Y=re=>Math.floor((re-F())/A+.02),K=re=>{let ye=re.getClientRects();return ye.length?[Math.max(0,Y(ye[0].left)),Math.max(0,Y(ye[ye.length-1].left))]:[0,0]},O="",I=()=>e.clientWidth-parseFloat(getComputedStyle(e).paddingRight)+"x"+e.clientHeight;function $(){let re=getComputedStyle(e),ye=e.clientWidth-parseFloat(re.paddingLeft)-parseFloat(re.paddingRight),Q=e.clientHeight;if(m=Q>=400&&ye>=260,O=I(),!m)return!1;k=ye>=860&&ye/Q>1.02?2:1;let ve=ye<620;M=Math.round(Math.min(Q-(ve?14:44),1080)),A=Math.floor(k===2?Math.min((ye-76)/2,M*.82):Math.min(ye-(ve?14:90),M*.8+(ve?200:0))),S=Math.round(mi(A*.115,ve?24:46,74)),g=ve?44:Math.round(mi(M*.085,48,76)),_=M-g-(ve?58:Math.round(mi(M*.095,60,84)));let Ee=(R,He)=>f.style.setProperty(R,He+"px");return Ee("--pw",A),Ee("--ph",M),Ee("--m",S),Ee("--mt",g),Ee("--th",_),Ee("--cw",A-2*S),f.dataset.pages=k,V(),!0}function V(){let re=n.querySelector(".bk-last");L=re?K(re)[1]+1:1,C=[...n.children].filter(ye=>ye.getClientRects().length).map(ye=>[ye,...K(ye)])}let Z=re=>mi(re-re%k,0,Math.max(0,L-1-(L-1)%k));function de(re,ye){y=Z(re),n.style.transform=`translateX(${-y*A}px)`,ee(),ye||t.moved()}function be(re){return k===2?re%2?"r":"l":"r"}let Ce=(re,ye)=>(ye?" is-end":"")+(Math.floor(re/2)%2?" is-flip":"");function ee(){for(let[ye,Q]of(k===2?[r,s]:[null,s]).entries()){if(!Q){a[0].textContent=o[0].textContent="";continue}let ve=k===2?y+ye:y,Ee=ve<L||k===2?t.label(ve,L):{};Q.className=`bk-paper bk-${ye?"r":"l"}`+Ce(ve,Ee.end),a[ye].textContent=Ee.head||"",o[ye].textContent=ve<L&&Ee.foot||""}let re=t.part(y,L);p.style.width=3+re*13+"px",x.style.width=3+(1-re)*13+"px",c.disabled=y===0&&!t.can(-1),d.disabled=y+k>=L&&!t.can(1)}function q(re){let ye=be(re),Q=t.label(re,L),ve=P("div",{className:"bk-face bk-is-"+ye},P("div",{className:`bk-paper bk-${ye}`+Ce(re,Q.end)}));if(re>=L)return ve;let Ee=C.filter(([,He,qe])=>He<=re&&qe>=re),R=n.cloneNode(!1);if(R.removeAttribute("tabindex"),Ee.length){let[He,qe]=Ee[0],We=He.getClientRects()[0].top-n.getBoundingClientRect().top;We>.5&&R.append(P("div",{style:`height:${We}px;margin:0`})),Ee.forEach(([Se],at)=>{let Pe=Se.cloneNode(!0);at||(Pe.style.marginTop="0"),R.append(Pe)}),R.style.transform=`translateX(${-(re-qe)*A}px)`;for(let Se of R.querySelectorAll("[id]"))Se.removeAttribute("id")}return ve.append(P("div",{className:"bk-view"},R),P("p",{className:`bk-head bk-${ye}`,textContent:Q.head||""}),P("p",{className:`bk-foot bk-${ye}`,textContent:Q.foot||""})),ve}let te=()=>P("div",{className:"bk-face bk-is-l"},P("div",{className:"bk-paper bk-l"}));function xe(re,ye,Q,ve){let Ee=[],R=A/ua,He=P("div",{className:"bk-leaf",ariaHidden:"true",inert:!0}),qe=P("i",{className:"bk-shade"}),We=He;for(let Pe=0;Pe<ua;Pe++){let Ge=(N,ne)=>{let w=N.cloneNode(!0);return w.style.left=-ne+"px",w},E=[P("div",{className:"bk-front"},Ge(re,Pe*R)),P("div",{className:"bk-back"},Ge(ye,A-(Pe+1)*R))],b=P("div",{className:"bk-strip",style:`left:${Pe?R:0}px;width:${R+(Pe<ua-1?.7:0)}px`},...E);We.append(b),We=b,Ee.push([b,E])}Q&&Q.classList.add("bk-under",ve>0?"is-l":"is-r");let Se=[Q,qe,He].filter(Boolean);return f.append(...Se),t.cloned(),{set:Pe=>{let Ge=0;Ee.forEach(([E,b],N)=>{let ne=180*Sm(mi(Pe*1.3-.3*(1-N/(ua-1)),0,1));E.style.transform=`rotateY(${Ge-ne}deg)`,Ge=ne;let w=Math.sin(ne*Math.PI/180);b[0].style.filter=`brightness(${(1-w*.34).toFixed(3)})`,b[1].style.filter=`brightness(${(1-w*.22).toFixed(3)})`,k===1&&(b[1].style.opacity=mi((1-Pe)*4,0,1))}),qe.style.opacity=(Math.sin(Pe*Math.PI)*.55).toFixed(3)},dir:ve,done:!1,drop(){if(!this.done){this.done=!0,this.after?.();for(let Pe of Se)Pe.remove();f.classList.remove("is-turning"),B===this&&(B=null),t.cloned()}}}}function oe(re,ye,Q,ve){return new Promise(Ee=>{let R=performance.now(),He=qe=>{if(re.done)return Ee();let We=mi((qe-R)/ve,0,1);re.p=ye+(Q-ye)*We,re.set(re.p),We<1?requestAnimationFrame(He):(re.drop(),Ee())};re.set(ye),requestAnimationFrame(He)})}function ge(re,ye){B?.drop(),W?.();let Q=k===2?[q(y),q(y+1)]:[q(y)];if(ye(),f.classList.add("is-turning"),k===1){let ve=q(y);return B=re>0?xe(Q[0],te(),null,0):xe(ve,te(),Q[0],-1)}return B=re>0?xe(Q[1],q(y),Q[0],1):xe(q(y+1),Q[0],Q[1],-1)}function he(re,ye){if(!m||hi()||!f.isConnected||document.hidden){ye();return}let Q=ge(re,ye);oe(Q,re>0?0:1,re>0?1:0,k===2?780:560)}let se=re=>re>0?y+k<L:y>0;function fe(re){m&&(se(re)?he(re,()=>de(y+re*k)):t.can(re)&&t.over(re))}function pe(re,ye){let Q=Z(re);Q!==y&&(ye?de(Q):he(Q>y?1:-1,()=>de(Q)))}let le=null;f.addEventListener("pointerdown",re=>{re.pointerType!=="mouse"&&re.isPrimary&&(le={id:re.pointerId,x:re.clientX,y:re.clientY,t:performance.now()})}),addEventListener("pointermove",re=>{if(!le||re.pointerId!==le.id||!m)return;let ye=re.clientX-le.x,Q=re.clientY-le.y;if(!le.dir){if(!getSelection().isCollapsed){le=null;return}if(Math.abs(Q)>24&&Math.abs(Q)>Math.abs(ye)){le=null;return}if(Math.abs(ye)<12)return;le.dir=ye<0?1:-1,le.from=y,se(le.dir)&&!hi()&&(le.sheet=ge(le.dir,()=>de(y+le.dir*k,!0)))}if(le.sheet){let ve=mi(-ye*le.dir/(A*(k===2?1.6:.95)),0,1);le.p=le.dir>0?ve:1-ve,le.sheet.set(le.p)}},{passive:!0});let Ie=re=>{if(!le||re.pointerId!==le.id)return;let{dir:ye,sheet:Q,x:ve,t:Ee,from:R,p:He=0}=le,qe=Math.abs(re.clientX-ve),We=re.type==="pointerup"&&(qe>A*.3||qe>28&&performance.now()-Ee<320)&&(re.clientX-ve)*ye<0;if(le=null,!ye)return;if(!Q){We&&fe(ye);return}if(Q.done){t.moved();return}let Se=We===ye>0?1:0;oe(Q,He,Se,120+380*Math.abs(Se-He)),We?t.moved():Q.after=()=>de(R)};addEventListener("pointerup",Ie),addEventListener("pointercancel",Ie);let _e=0,ke=0;e.addEventListener("wheel",re=>{if(!m||re.ctrlKey||re.target.closest(".rdr-drawer"))return;re.preventDefault();let ye=performance.now();if(ye<ke){_e=0;return}if(_e+=Math.abs(re.deltaX)>Math.abs(re.deltaY)?re.deltaX:re.deltaY,Math.abs(_e)>50){ke=ye+620;let Q=Math.sign(_e);_e=0,fe(Q)}},{passive:!1}),n.addEventListener("focusin",re=>{if(!m||re.target===n)return;let[ye]=K(re.target.closest(".bk-tag,.rdr-gut")?.parentNode||re.target);(ye<y||ye>=y+k)&&de(ye)});function Te(re,ye){if(f.style.setProperty("--cloth",ye),!m||hi()||document.hidden)return;W?.();let Q=P("div",{className:"bk-lid",ariaHidden:"true"},P("div",{className:"bk-lid-front"},re),P("div",{className:"bk-lid-back"}));f.append(Q),f.classList.add("is-opening");let ve={duration:1250,delay:260,easing:"cubic-bezier(.55,.06,.25,1)",fill:"both"},Ee=[Q.animate([{transform:"rotateY(0)"},{transform:"rotateY(-180deg)"}],ve)];k===2&&Ee.push(f.animate([{transform:`translateX(${-A/2}px)`},{transform:"none"}],ve));let R=W=()=>{if(W===R){W=null;for(let He of Ee)He.cancel();f.classList.remove("is-opening"),Q.style.transform="rotateY(-180deg)",Q.lastChild.animate([{opacity:1},{opacity:0}],{duration:260,fill:"both"}).onfinish=()=>Q.remove()}};Ee[0].onfinish=R}return{el:f,layout:$,show:de,turn:fe,animate:he,goTo:pe,openUp:Te,pagesOf:K,columnAt:Y,ribbon:v,fits:()=>m&&O===I(),stop(re){B?.drop(),re||W?.(),le=null},off(){m=!1,n.style.transform=""},get on(){return m},get k(){return y},get n(){return k},get count(){return L},get turning(){return!!B}}}ui();var Wl="btr-reading-v1",Ch=()=>({v:1,card:null,name:"",books:{},marks:[],hl:[],days:[],tally:{},stars:[],scans:{},gone:{}}),Gl=null;function Rh(){try{let n=JSON.parse(localStorage.getItem(Wl)||"null");if(n&&n.v===1&&typeof n.books=="object")return{...Ch(),...n}}catch{}return Ch()}function Pn(){return Gl||(Gl=Rh())}function mn(n){let e=Pn();n(e);try{localStorage.setItem(Wl,JSON.stringify(e))}catch{}return document.dispatchEvent(new CustomEvent("btr:reading-change")),e}addEventListener("storage",n=>{(n.key===Wl||n.key===null)&&(Gl=Rh(),document.dispatchEvent(new CustomEvent("btr:reading-change")))});var Mm=(n=new Date)=>`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}-${String(n.getDate()).padStart(2,"0")}`,Tm=()=>Math.random().toString(36).slice(2,10);function pa(){return Pn().card||mn(e=>{e.card={id:"BTR-"+String(Math.floor(1e3+Math.random()*9e3))+"-"+String(Math.floor(1e3+Math.random()*9e3)),since:new Date().toISOString()}}),Pn().card}function Ih(){let n=Pn();if(n.name)return n.name;try{return(sessionStorage.getItem("btr-forum-name")||localStorage.getItem("btr-name")||"").slice(0,40)}catch{return""}}function Lh(n){let e=String(n||"").replace(/[\u0000-\u001f\u007f]+/g," ").replace(/\s+/g," ").trim().slice(0,40).trim();mn(t=>{t.name=e});try{e?sessionStorage.setItem("btr-forum-name",e):sessionStorage.removeItem("btr-forum-name")}catch{}return e}function Ph(){let n=Mm();Pn().days.at(-1)!==n&&(pa(),mn(e=>{e.days.push(n),e.days.length>730&&e.days.splice(0,e.days.length-730)}))}function Nh(n){mn(e=>{e.tally[n]=(e.tally[n]||0)+1})}function gn(n){return Pn().books[n]||null}function ql(n,e,t,i){pa(),mn(r=>{let s=r.books[n]||(r.books[n]={done:[]});s.c=e,s.b=t,s.at=Date.now(),i&&(s.n=i)})}function Dh(n,e,t){return gn(n)?.done.includes(e)?!1:(mn(r=>{let s=r.books[n]||(r.books[n]={c:e,b:0,done:[],at:Date.now()});s.done.push(e),s.n=t,s.done.length>=t&&!s.fin&&(s.fin=Date.now())}),!0)}var Xl=(n,e)=>{n.gone||(n.gone={}),n.gone[e]=Date.now();let t=Object.keys(n.gone);if(t.length>600)for(let i of t.sort((r,s)=>n.gone[r]-n.gone[s]).slice(0,t.length-600))delete n.gone[i]};function Uh(n,e){let t=gn(n);!t||t.t===e.title||mn(i=>{Object.assign(i.books[n],{t:fn(e.title,240),a:fn(e.author,160)})})}function $l(n){return Pn().marks.filter(e=>e.slug===n)}function Yl(n,e,t,i){let r=Pn().marks.findIndex(s=>s.slug===n&&s.c===e&&s.b===t);return mn(s=>{r>=0?(s.marks.splice(r,1),Xl(s,`m:${n}/${e}/${t}`)):s.marks.push({slug:n,c:e,b:t,q:i.slice(0,120),at:Date.now()})}),r<0}function fa(n,e=null){return Pn().hl.filter(t=>t.slug===n&&(e===null||t.c===e))}function Fh(n){let e={id:Tm(),at:Date.now(),note:"",...n};return pa(),mn(t=>{t.hl.push(e)}),e}function Zl(n,e){mn(t=>{let i=t.hl.find(r=>r.id===n);i&&Object.assign(i,e,{ed:Date.now()})})}function ma(n){mn(e=>{e.hl=e.hl.filter(t=>t.id!==n),Xl(e,"h:"+n)})}var fn=(n,e)=>String(n||"").replace(/[\u0000-\u001f\u007f]+/g," ").trim().slice(0,e);function Oh(n){return fn(n?.key||(n?.slug?"btr:"+n.slug:n?.url||n?.title+"|"+(n?.author||"")),300)}function Am(){let n=Pn().stars;return Array.isArray(n)?n:[]}function Zr(n){let e=Oh(n);return Am().some(t=>t.key===e)}function ga(n){let e=Oh(n);if(!e||!n?.title)return!1;let t=!1;return pa(),mn(i=>{Array.isArray(i.stars)||(i.stars=[]);let r=i.stars.findIndex(s=>s.key===e);if(r>=0){i.stars.splice(r,1),Xl(i,"s:"+e);return}t=!0,i.stars.unshift({key:e,title:fn(n.title,240),author:fn(n.author,160),cover:fn(n.cover,400),url:fn(n.url,600),slug:fn(n.slug,120),meta:fn(n.meta,160),source:fn(n.source,120),links:(n.links||[]).slice(0,6).map(s=>({label:fn(s.label,60),url:fn(s.url,600)})).filter(s=>s.url),at:Date.now()}),i.stars.length>400&&(i.stars.length=400)}),t}var zh=["#4a1f1c","#1f3328","#1e2b45","#4b3417","#38203c","#23373b","#5a3a22","#2d2a26"],km=n=>{let e=7;for(let t of String(n))e=Math.imul(e,31)+t.charCodeAt(0)|0;return zh[(e>>>0)%zh.length]};function Em({title:n,author:e,cover:t},i){let r=t&&P("img",{alt:"",decoding:"async",src:t,onerror:s=>{s.target.closest(".pb-front")?.classList.remove("is-whole"),s.target.remove()}});return P("div",{className:"pb-front"+(i&&t?" is-whole":"")},r,P("strong",{textContent:String(n||"").split(/[:;(]/)[0].trim().slice(0,90)}),P("i"),e&&P("span",{textContent:e}))}var Vh=(n,e)=>P("div",{className:"pb-closed"},P("div",{className:"pb-closed-book",ariaHidden:"true",style:`--cloth:${km(n.title)}`},Em(n,!1),P("span",{className:"btr-apple over",ariaHidden:"true"},P("i"))),P("p",{className:"rdr-loading",role:"status",textContent:e}));ui();ec();var jr=n=>String(n||"").normalize("NFKD").replace(/[^\p{L}\d]+/gu,"").toLowerCase(),Im=/^\W*(?:f[il1][gqcoea][.,;:]?|fm|fre|f1g|fio|fia)[.,:;]? *([\dOoIl]{1,3})(?=\D|$)/i,Qh=n=>n.replace(/[Oo]/g,"0").replace(/[Ili]/g,"1"),Lm=/^(?:a|an|the|of|in|on|at|to|by|with|from|and|or|for|as|near|after|before|between|de|du|la|le)$/i,Pm=/^(?:[ivxlc]+|[a-z](?:\.[a-z])+)\.?$/i,Nm=n=>n.split(" ").map((e,t)=>{let i=e.replace(/^\P{L}+|\P{L}+$/gu,"");return t&&Lm.test(i)?e.toLowerCase():i.length>1&&Pm.test(i)?e:e.toLowerCase().replace(/\p{L}/u,r=>r.toUpperCase()).replace(/-(\p{L})/gu,(r,s)=>"-"+s.toUpperCase())}).join(" ");function tc(n){let e=String(n||"").replace(/\{/g,"(").replace(/\}/g,")").replace(/\s+/g," ").replace(/\s+([,.;:!?])/g,"$1").trim(),t=Im.exec(e);return t&&/\d/.test(Qh(t[1]))&&(e=`Fig. ${Number(Qh(t[1]))}`+(i=>i?". "+i:"")(e.slice(t[0].length).replace(/^[\s.,:;*"'’^—–-]+(?=.)|^\W+$/,""))),jr(e).length<3||jr(e).length<e.replace(/\s/g,"").length*.6||/^\W*(?:photo\b|copyright|chapter\b)/i.test(e)||!t&&/^\d+ \P{Ll}+$|^\P{Ll}+ \d{1,3}$/u.test(e)||/^[^\p{L}\d"“'‘(\[]|[\\^~£♦<>|=•«»€]/u.test(e)?"":(e===e.toUpperCase()&&e.length>5&&!t&&(e=Nm(e)),e.replace(/[\s,;:*^~_|]+$/,"").slice(0,300))}var Dm=n=>/^[\p{L}\p{M}'’-]{3,}$/u.test(n)&&/[aeiouyà-ü]/i.test(n)&&!/(.)\1\1|[^aeiouyà-ü'’-]{6}/i.test(n)&&!/\p{Ll}\p{Lu}/u.test(n);function Um(n){let e=String(n).split(/\s+/).filter(Boolean),t=e.join("");return/^(?:(?:No|Nos|Figs?|Plate|Pl)\.?)?[\d.,;:()–—-]*$/i.test(t)||(t.match(/[^\P{L}\p{Script=Latin}]/gu)||[]).length>3?!1:/^\[Photo/.test(n)&&n.length<60?!0:e.map(r=>r.replace(/^[^\p{L}]+|[^\p{L}]+$/gu,"")).filter(Dm).join("").length<t.length*.4&&(t.length<9||/[\\^*{}|<>£§•~™«»■►_$@#%]|(\D)\1\1|\p{Ll}\p{Lu}\p{Ll}/u.test(n))}function eu(n,e,t=!0){let i=[],r=[],s="",a=new Map;n.forEach((v,f)=>v.b.forEach((m,y)=>{let k=m[0]==="s"||m[0]==="n"||m[0]==="x"?"":jr(m[1]);k&&((m[0]==="c"||k.length<200&&m[0]==="p")&&a.set(f+":"+y,k),!(m[0]==="c"||m[0]==="f")&&(i.push(s.length),r.push([f,y]),s+=k))}));let o=v=>{let f=0,m=i.length-1;for(;f<m;){let y=f+m+1>>1;i[y]<=v?f=y:m=y-1}return f},l=0,c=(v,f)=>{for(let m of[48,30,18]){let y=f?v.slice(-m):v.slice(0,m);if(y.length<Math.min(m,14)||m<48&&v.length<=m)continue;let k=s.indexOf(y,Math.max(0,l-6e3));if(m===18&&k>l+4e4&&(k=-1),k>=0||m===48&&(k=s.indexOf(y))>=0)return f?k+y.length-1:k}return-1},d=e.map(v=>{let f=c(v.before,!0),m=f>=0?-1:c(v.after,!1),y=f>=0?f:m;return y<0?{pic:v,i:null}:(l=y,{pic:v,i:f>=0?o(f):o(m)-1,near:o(y)})});d.forEach((v,f)=>{if(v.i===null)return;let m=d.slice(0,f).findLast(k=>k.i!==null),y=d.slice(f+1).find(k=>k.i!==null);m&&y&&y.i>=m.i&&(v.i<m.i-3||v.i>y.i+3)&&(v.i=null)});let u=[],h=new Set,p=d.findIndex(v=>v.i!==null),x=d.findLastIndex(v=>v.i!==null);return d.forEach(({pic:v,i:f},m)=>{if(f===null)if(!(m<p)||v.s<.5||v.w*v.h<9e4){let g=d.slice(0,m).findLast(L=>L.i!==null),_=d.slice(m+1).find(L=>L.i!==null);if(m<p||m>x||!g||!_||_.i-g.i>14)return;f=g.i}else f=-1;let[y,k]=f<0?[0,-1]:r[f],A=jr(v.cap),M=A&&new Set([A,jr(tc(v.cap))]),S=v.say??tc(v.cap);for(let g=-4;g<=9;g++){let _=y+":"+(k+g),L=a.get(_),C=n[y].b[k+g];if(!(!L||h.has(_))&&(M&&(M.has(L)||C[0]==="c"&&L.length>5&&(A.includes(L)||L.includes(A)&&A.length>3))||!A&&C[0]==="c"&&g>0&&g<3)){h.add(_),C[0]==="c"&&v.say==null&&(S=tc(C[1])||S);break}}if(t)for(let g=-4;g<=9;g++){let _=n[y].b[k+g];(_?.[0]==="p"&&_[3]!=="v"||_?.[0]==="h"&&!/^\W*(?:❦|[IVXLC\d]+)\W*$/.test(_[1]))&&Um(_[1])&&h.add(y+":"+(k+g))}u.push({c:y,b:k,src:v.src,big:v.big||v.src,w:v.w,h:v.h,s:v.s,cap:S,...v.page!=null?{page:v.page}:{}})}),{pics:u,hide:[...h]}}async function tu(n){return n.pics||!n.outside?n.pics||null:n.picsAsked||(n.picsAsked=(async()=>{for(let e of[0,6e3]){e&&await new Promise(t=>setTimeout(t,e));try{let t=await fetch("/api/book-pictures?"+(n.slug.startsWith("pg-")?"pg=":"ia=")+encodeURIComponent(n.slug.slice(3)));if(!t.ok){if(t.status===400)break;continue}let{pics:i=[]}=await t.json(),r=eu(n.chapters,i.filter(s=>/^(?:https:\/\/iiif\.archive\.org\/|\/api\/book-pictures\?)/.test(s.src)));return n.picsHide=r.hide,n.pics=r.pics}catch{}}return null})())}function Fm(n,e,t){let i=n.naturalWidth,r=n.naturalHeight,s=P("canvas",{width:i,height:r}),a=s.getContext("2d",{willReadFrequently:!0});a.drawImage(n,0,0);let o;try{o=a.getImageData(0,0,i,r)}catch{return null}let l=o.data,c=new Uint32Array(256),d=Math.max(1,Math.round(i*r/4e4))*4,u=0,h=0,p=0,x=0;for(let _=0;_<l.length;_+=d){if(l[_+3]<128)return null;c[l[_]*77+l[_+1]*150+l[_+2]*29>>8]++,u++}let v=_=>{let L=0;for(let C=0;C<256;C++)if((L+=c[C])>=u*_)return C;return 255},f=v(.9),m=Math.min(v(.01),f-60);if(t?.outside&&!e.cap&&(v(.985)<70||v(.004)>f-45))return"none";if(f<110)return null;for(let _=0,L=0;_<l.length&&!(l[_]*77+l[_+1]*150+l[_+2]*29>>8>=f&&(h+=l[_],p+=l[_+1],x+=l[_+2],L++,L>4e3));_+=d);let y=0,k=Math.max(h,p,x,1),A=(h-p)/k,M=(p-x)/k;for(let _=0;_<l.length;_+=d){let L=Math.max(l[_],l[_+1],l[_+2]);Math.abs(l[_]-l[_+1]-A*L)+Math.abs(l[_+1]-l[_+2]-M*L)>42&&y++}if(y>u*.12)return null;let S=new Uint8Array(256),g=f-10;for(let _=0;_<256;_++)S[_]=_>=g?0:Math.round(Math.min(1,(g-_)/Math.max(40,g-m))*236);for(let _=0;_<l.length;_+=4){let L=l[_]*77+l[_+1]*150+l[_+2]*29>>8;l[_]=34,l[_+1]=25,l[_+2]=16,l[_+3]=S[L]}return a.putImageData(o,0,0),s}var rr=new Map;function Om(n,e){if(rr.set(n,e),rr.size>60){let[t,i]=rr.entries().next().value;rr.delete(t),setTimeout(()=>URL.revokeObjectURL(i),6e4)}}function nu(n,e){let t=P("img",{alt:n.cap||"Picture from the printed book",width:n.w,height:n.h,decoding:"async",loading:"lazy"}),i=P("figure",{className:"rdr-fig",style:`--s:${Math.max(.16,Math.min(1,n.s||1))};--r:${(n.w/n.h||1).toFixed(4)}`}),r=P("button",{type:"button",title:"Look closer",ariaLabel:n.cap?"Look closer: "+n.cap:"Look closer at this picture",onclick:o=>{o.stopPropagation(),Bm(n,e,r)}},t);i.append(r),n.cap&&i.append(P("figcaption",{textContent:n.cap}));let s=0,a=()=>i.classList.add("is-in");return t.addEventListener("load",()=>{if((!n.w||!n.h)&&(n.w=t.naturalWidth,n.h=t.naturalHeight,i.style.setProperty("--r",(n.w/n.h).toFixed(4)),i.dispatchEvent(new CustomEvent("btr:figure-size",{bubbles:!0}))),t.src.startsWith("blob:")){i.classList.add("is-ink"),a();return}let o=null;try{o=Fm(t,n,e)}catch{}if(o==="none"){i.hidden=!0,i.dispatchEvent(new CustomEvent("btr:figure-size",{bubbles:!0}));return}if(!o){i.classList.add("is-plate"),a();return}o.toBlob(l=>{if(!l){a();return}let c=URL.createObjectURL(l);Om(n.src,c),t.src=c})}),t.addEventListener("error",()=>{if(t.src.startsWith("blob:")){rr.delete(n.src),t.src=n.src;return}if(s++<2){setTimeout(()=>{t.src=n.src+(n.src.startsWith("/")?(n.src.includes("?")?"&":"?")+"again="+s:"")},1500*s);return}r.remove(),i.classList.add("is-gone"),n.cap||(i.hidden=!0)}),n.src.startsWith("https:")&&(t.crossOrigin="anonymous"),t.src=rr.get(n.src)||n.src,i}function Bm(n,e,t){let i=P("img",{src:n.big||n.src,alt:n.cap||"Picture from the printed book",width:n.w,height:n.h}),r=0;i.addEventListener("error",()=>{i.getAttribute("src")!==n.src&&(i.src=n.src)});let s=P("div",{className:"rdr-large-stage"},i),a=n.page||/_(\d{4,5})\.\w+\//.exec(n.big||"")?.[1],o=P("dialog",{className:"rdr-large",ariaLabel:n.cap||"Picture"},s,P("div",{className:"rdr-large-foot"},P("p",{},n.cap&&P("strong",{textContent:n.cap}),P("span",{textContent:[e.title,e.author].filter(Boolean).join(", ")})),P("div",{},Je("Turn",{className:"rdr-ghost",title:"Turn the picture on its side",onclick:()=>{r=(r+1)%4,s.dataset.turn=r}}),Je("Wear it",{icon:"shirt",className:"rdr-ghost",title:"Take this picture to the Garment Lab as a print",onclick:()=>Ql(n.src,[n.cap,e.title].filter(Boolean).join(", ").slice(0,120))}),Je("Close",{icon:"close",className:"rdr-cta",onclick:()=>o.close()}))));o.addEventListener("click",l=>{(l.target===o||l.target===s)&&o.close()}),o.addEventListener("close",()=>{o.remove(),t.isConnected&&t.focus({preventScroll:!0})}),document.getElementById("btr-reader").append(o),o.showModal()}ui();var va=["","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"],zm=["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"],Vm={one:"first",two:"second",three:"third",five:"fifth",eight:"eighth",nine:"ninth",twelve:"twelfth"},ya=n=>n<20?va[n]:zm[n/10|0]+(n%10?"-"+va[n%10]:"");function Fi(n){if(n===0)return"zero";if(n>=1e9)return String(n);let e=[];return n>=1e6&&(e.push(Fi(n/1e6|0),"million"),n%=1e6),n>=1e3&&(e.push(Fi(n/1e3|0),"thousand"),n%=1e3),n>=100&&(e.push(va[n/100|0],"hundred"),n%=100,n&&e.push("and")),n&&e.push(ya(n)),e.join(" ")}function iu(n){return Fi(n).replace(/[a-z]+$/,e=>Vm[e]||(e.endsWith("y")?e.slice(0,-1)+"ieth":e+"th"))}function nc(n){let e=n/100|0,t=n%100;return n%1e3<10&&n>=1e3?Fi(n):ya(e)+" "+(t===0?"hundred":t<10?"oh "+va[t]:ya(t))}var xa={I:1,V:5,X:10,L:50,C:100,D:500,M:1e3},Hm=/^M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/;function ba(n){let e=n.toUpperCase();return!e||!Hm.test(e)?0:[...e].reduce((t,i,r)=>t+(xa[i]<(xa[e[r+1]]||0)?-xa[i]:xa[i]),0)}var Gm=[[/&c\b\.?/g,"et cetera"],[/\betc\.(?=[,;:)]|\s[a-z])/g,"et cetera"],[/\betc\./g,"et cetera."],[/&/g,"and"],[/\bviz\.?,?/g,"namely,"],[/\bi\.\s?e\.,?/g,"that is,"],[/\be\.\s?g\.,?/g,"for example,"],[/\bMr\.?(?=\s)/g,"Mister"],[/\bMrs\.?(?=\s)/g,"Missis"],[/\bDr\.?(?=\s)/g,"Doctor"],[/\bRev\.(?=\s)/g,"Reverend"],[/\bProf\.(?=\s)/g,"Professor"],[/\bCapt\.(?=\s)/g,"Captain"],[/\bCol\.(?=\s[A-Z])/g,"Colonel"],[/\bGen\.(?=\s[A-Z])/g,"General"],[/\bLieut\.(?=\s)/g,"Lieutenant"],[/\bMessrs\.?(?=\s)/g,"Messrs"],[/\bEsq\b\.?/g,"Esquire"],[/\bSt\.?(?=\s[A-Z])/g,"Saint"],[/\bHon\.(?=\s[A-Z])/g,"Honourable"],[/\bA\.\s?D\.?/g,"A D"],[/\bB\.\s?C\.(?=\s[a-z(]|[,;:)])/g,"B C"],[/\bB\.\s?C\./g,"B C."],[/\bFigs?\.\s?(?=\d)/g,"figure "],[/\bpp\.\s?(?=[\divxlc])/g,"pages "],[/\bp\.\s?(?=[\divxlc])/g,"page "],[/\bvols?\.\s?(?=[\divxlc])/gi,"volume "],[/\b(?:ch|chap)\.\s?(?=[\divxlc])/gi,"chapter "],[/\bNo\.\s?(?=\d)/g,"number "],[/\bcf\.\s/g,"compare "],[/\bibid\b\.?/gi,"the same work"],[/\bft\.(?=\s[a-z]|[,;])/g,"feet"],[/\bin\.(?=\s(?:by|long|wide|high|deep|thick)\b|[,;])/g,"inches"],[/\blbs?\./g,"pounds"],[/\bd'ye\b/g,"do you"]],Wm=/\b(Henry|Edward|Charles|James|George|William|Louis|Richard|John|Philip|Frederick|Alexander|Ptolemy|Napoleon|Gregory|Innocent|Benedict|Pius|Leo|Paul|Clement|Boniface|Urban|Otto|Rudolf|Rudolph|Francis|Thothmes|Thutmose|Rameses|Ramses|Amenhotep|Amenophis|Seti|Darius|Artaxerxes|Xerxes|Theodosius|Constantine|Catherine|Elizabeth|Mary|King|Queen|Pope|Usertsen|Usertesen|Pepi|Shalmaneser|Sargon|Tiglath-Pileser|Gustavus|Robert|David|Ferdinand|Peter|Ivan|Christian)\s([IVX]{1,5})\b\.?(?=(['’]s\b)?)([,;:)]|\s[a-z]|\s*$)?/g;function _a(n){let e=" "+n+" ";e=e.replace(/([a-z][.,;:!?]?[”"’')]*)\d{1,2}(?=[\s,.;:)])/g,"$1").replace(/(?<=\s|^)[*^†‡§•»♦]+\d?(?=\s)|[*^†‡]+/g,""),e=e.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,""),e=e.replace(/(\d\.)\d{1,2}(?=\s+[“"‘(]?[A-Z])/g,"$1").replace(/^(\s*)([IVXL]{1,6})\.\s(?=[“"A-Z])/,(t,i,r)=>ba(r)?i+Fi(ba(r))+". ":t),e=e.replace(/\{[^}]*\}|\[(?:sic|\d+)\]/gi,"").replace(/[[\]{}]/g," ");for(let[t,i]of Gm)e=e.replace(t,i);return e=e.replace(Wm,(t,i,r,s,a="")=>{let o=r==="I"&&!/I\./.test(t)?0:ba(r);return o?`${i} the ${iu(o)}${a}`:t}),e=e.replace(/\b(chapter|book|part|volume|page|pages|plate|section|canto|act|scene|psalm|letter|table|appendix|figure|dynasty)\s([ivxlc]{1,7})\b\.?/gi,(t,i,r)=>{let s=ba(r);return s?i+" "+Fi(s):t}),e=e.replace(/\b(\d{1,2})(?:st|nd|rd|th)\b/g,(t,i)=>iu(+i)).replace(/£\s?(\d[\d,]*)/g,"$1 pounds").replace(/\$\s?(\d[\d,]*)/g,"$1 dollars").replace(/(\d)\s?%/g,"$1 per cent").replace(/(\d)\s?°/g,"$1 degrees").replace(/\b1\/2\b|½/g," and a half").replace(/¼/g," and a quarter").replace(/¾/g," and three quarters"),e=e.replace(/\b(1[0-9]\d\d)\s?[-–]\s?(\d{2}|1\d{3})\b/g,(t,i,r)=>nc(+i)+" to "+(r.length===2?ya(+r)||"hundred":nc(+r))).replace(/(\d)\s?[-–]\s?(?=\d)/g,"$1 to "),e=e.replace(/\b1[1-9]\d\d\b(?!,\d)(?!\s(?:feet|miles|yards|men|pounds|dollars|years|people))/g,t=>nc(+t)).replace(/\b\d{1,3}(?:,\d{3})+\b|\b\d{1,7}\b(?![.,]\d)/g,t=>Fi(+t.replace(/,/g,""))),e=e.replace(/\b([A-Z])\.\s?(?=[A-Z]\.)/g,"$1 ").replace(/\b([A-Z])\.(?=\s[A-Z][a-z])/g,"$1"),e=e.replace(/\b[A-Z]{2,}(?:['’]S)?(?:[\s-]+[A-Z]{2,}(?:['’]S)?)+\b/g,t=>t.replace(/[A-Z'’]+/g,i=>i[0]+i.slice(1).toLowerCase())),e=e.replace(/\b[A-Z]{4,}(?:['’]S)?\b/g,t=>t[0]+t.slice(1).toLowerCase()),e.replace(/[“”"«»]/g,'"').replace(/[‘’]/g,"'").replace(/\s*(?:—|–|--)\s*/g,", ").replace(/_/g," ").replace(/[#|/\\<>=+~]/g," ").replace(/,\s*(?=[,.;:!?])/g,"").replace(/^[\s,;:.)-]+/,"").replace(/\s+([,.;:!?])/g,"$1").replace(/\s+/g," ").trim()}var qm=/(?:\b(?:Mr|Mrs|Ms|Dr|St|Rev|Prof|Capt|Col|Gen|Lieut|Sir|Hon|Messrs|Esq|vol|vols|ch|chap|p|pp|no|nos|fig|figs|cf|viz|etc|ed|edit|lib|cap|i\.e|e\.g|ibid|op|cit|loc|sec|sect|Jan|Feb|Aug|Sept|Oct|Nov|Dec|ft|lb|lbs)|(?:^|[\s.(“"‘])[A-Z])\.$/i;function Xm(n){let e=[],t=0;for(let i of n.matchAll(/[.!?…]+["”’')\]]*[\d⁰¹²³⁴⁵⁶⁷⁸⁹]{0,2}\s+(?=["“‘'(\[—]*\s?[A-Z\d])/g)){let r=i.index+i[0].length,s=n.slice(t,i.index+i[0].trimEnd().length);i[0][0]==="."&&qm.test(s.replace(/["”’')\]⁰¹²³⁴⁵⁶⁷⁸⁹]+$/,""))||(e.push([t,r]),t=r)}return t<n.length&&n.slice(t).trim()&&e.push([t,n.length]),e}function ic(n,e,t,i){if(t-e<=i)return[[e,t]];for(let r of[/;["”’]?\s/g,/:\s|—\s?/g,/,["”’]?\s(?=(?:and|but|or|which|who|where|when|while|that|for|so|yet|nor|as|if|though|with|in|on)\b)/g,/,\s/g,/\s/g]){if(r.source==="\\s"&&t-e<300)break;let s=(t-e)/2,a=0;for(let o of n.slice(e,t).matchAll(r)){let l=o.index+o[0].length;l>45&&t-e-l>45&&(!a||Math.abs(l-s)<Math.abs(a-s))&&(a=l)}if(a)return[...ic(n,e,e+a,i),...ic(n,e+a,t,i)]}return[[e,t]]}function rc(n,e=230){let t=[],i=null,r=()=>{i&&(i.text=i.raw.map(s=>_a(s)).join(i.raw.length>1?" ":""),delete i.raw,i.text&&t.push(i),i=null)};for(let[s,a,o]of n){if(o){i||={parts:[],raw:[],rest:.3},i.parts.push([s,0,a.length]),i.raw.push(/[.,;:!?—”"]$/.test(a)?a:a+","),(i.raw.join("").length>120||/[.!?]["”’]?$/.test(a))&&(i.rest=/[.!?]["”’]?$/.test(a)?.5:.15,r());continue}i&&(i.rest=.6),r();let l=[];for(let[c,d]of Xm(a)){let u=l.at(-1);u&&(d-c<28||u[1]-u[0]<28)&&d-u[0]<e?u[1]=d:l.push([c,d])}l.forEach(([c,d],u)=>ic(a,c,d,e).forEach(([h,p],x,v)=>{let f=_a(a.slice(h,p));/[a-z]/i.test(f)&&t.push({parts:[[s,h,p]],text:f,rest:x<v.length-1?.12:u<l.length-1?.34:.72})}))}return r(),t}function sc(n){let e=t=>(/natural|neural/i.test(t.name)?60:0)+(/premium/i.test(t.name)?55:/enhanced/i.test(t.name)?45:0)+(/siri/i.test(t.name)?40:0)+(/^google/i.test(t.name)?30:0)+(/online/i.test(t.name)?6:0)+(/\b(?:ava|zoe|evan|allison|samantha|daniel|serena|karen|moira|tom|nathan|joelle|noelle)\b/i.test(t.name)?14:0)+(/en[-_]GB/i.test(t.lang)?3:/en[-_]US/i.test(t.lang)?2:0)+(t.default?1:0)-(/espeak|compact|eloquence|\b(?:albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|ralph|junior|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i.test(t.name)?80:0);return n.filter(t=>/^en/i.test(t.lang)).map(t=>[e(t),t]).sort((t,i)=>i[0]-t[0]).map(([,t])=>t)}var ar=[.8,.9,1,1.15,1.3,1.5],or=[[2,"Clara","Warm and expressive, unhurried"],[4,"Edith","Low and even"],[1,"Maud","Bright and lively"],[5,"Walter","Lively, a storyteller\u2019s pace"],[8,"Hugh","Deep and measured"],[9,"Silas","The deepest, and the slowest"]],ru="btr-voice-st3",Oi=44100,$m=4,wa="about 100 MB",Nn="speechSynthesis"in window?window.speechSynthesis:null,sr=()=>typeof WebAssembly=="object"&&typeof Worker=="function"&&"caches"in window&&!(navigator.deviceMemory&&navigator.deviceMemory<3),Ym=()=>!!navigator.connection?.saveData,xt=(()=>{let n=null,e="off",t=0,i=null,r=null,s=0,a=new Map,o=new Set,l=()=>{for(let u of o)u()},c=u=>{e="off";let h=r;r=null,n?.terminate(),n=null;for(let p of a.values())p.no(new Error(u));a.clear(),h?.no(new Error(u)),l()};function d(){if(e==="ready")return Promise.resolve();if(r)return r.promise;let u={};u.promise=new Promise((h,p)=>{u.yes=h,u.no=p}),r=u,e="fetching",t=0;try{n=new Worker("/site/voice/worker.mjs?v=rraf2492a40c",{type:"module"})}catch{return queueMicrotask(()=>c("no worker")),u.promise}return n.onerror=h=>{h.preventDefault?.(),c(h.message||"worker")},n.onmessage=({data:h})=>{h.is==="progress"?(t=h.got/h.total,l()):h.is==="waking"?(e="waking",l()):h.is==="ready"?(e="ready",i=h,r=null,u.yes(),l()):h.is==="wave"?(a.get(h.id)?.yes(h.pcm),a.delete(h.id)):h.is==="failed"&&(h.id?(a.get(h.id)?.no(new Error(h.why)),a.delete(h.id)):c(h.why))},navigator.storage?.persist?.().catch(()=>{}),n.postMessage({do:"load"}),l(),u.promise}return{load:d,watch:u=>(o.add(u),()=>o.delete(u)),get state(){return e},get got(){return t},get info(){return i},say(u,h,p,x=!1){let v=++s;return new Promise((f,m)=>{a.set(v,{yes:f,no:m}),n.postMessage({do:"say",id:v,text:u,voice:h,speed:p,hurry:x})})},forget(){n?.postMessage({do:"drop",before:s+1});for(let u of a.values())u.no(new Error("dropped"));a.clear()},sleep(){e==="ready"&&(n.terminate(),n=null,e="off",l())},async kept(){try{return(await(await caches.open(ru)).keys()).length>=6}catch{return!1}},async remove(){c("removed");try{await caches.delete(ru)}catch{}}}})();function su(n,e){let t=0,i=n.length;for(;t<i&&Math.abs(n[t])<.006;)t++;for(;i>t&&Math.abs(n[i-1])<.006;)i--;t=Math.max(0,t-Oi*.025|0),i=Math.min(n.length,i+Oi*.07|0);let r=0,s=0,a=0;for(let h=t;h<i;h++){let p=Math.abs(n[h]);p>.02&&(r+=p*p,s++),p>a&&(a=p)}let o=s?Math.min(.95/a,Math.max(.6,Math.min(1.9,.12/Math.sqrt(r/s)))):1,l=i-t+Math.round(e*Oi),c=new DataView(new ArrayBuffer(44+l*2)),d=Oi*.012,u=(h,p)=>{for(let x=0;x<4;x++)c.setUint8(h+x,p.charCodeAt(x))};u(0,"RIFF"),c.setUint32(4,36+l*2,!0),u(8,"WAVE"),u(12,"fmt "),c.setUint32(16,16,!0),c.setUint16(20,1,!0),c.setUint16(22,1,!0),c.setUint32(24,Oi,!0),c.setUint32(28,Oi*2,!0),c.setUint16(32,2,!0),c.setUint16(34,16,!0),u(36,"data"),c.setUint32(40,l*2,!0);for(let h=t;h<i;h++){let p=Math.min(1,(h-t)/d,(i-h)/d);c.setInt16(44+(h-t)*2,Math.max(-1,Math.min(1,n[h]*o*p))*32767,!0)}return{url:URL.createObjectURL(new Blob([c.buffer],{type:"audio/wav"})),said:(i-t)/Oi}}function au(n){let{el:e,prefs:t,save:i}=n,r=new Audio;r.preload="auto";let s=!1,a=!1,o=[],l=0,c=0,d=0,u="",h=!1,p=0,x=0,v=0,f=!1,m=!1,y=new Map,k="",A=he=>{u=he},M=()=>{let he=sc(Nn?.getVoices()||[]);return he.find(se=>se.voiceURI===t.browserVoice)||he[0]||null},S=()=>t.voice==="natural"&&sr(),g=he=>he+"|"+t.speaker+"|"+t.rate;function _(he,se=!1){if(he>=o.length)return null;let fe=g(he);if(y.has(fe))return y.get(fe);let pe=o[he],le=xt.say(pe.text,t.speaker,t.rate,se).then(Ie=>su(Ie,pe.rest/Math.sqrt(t.rate)));return le.then(()=>{le.done=!0},()=>{y.get(fe)===le&&y.delete(fe)}),y.set(fe,le),le}function L(he){xt.forget();for(let[se,fe]of y)(he||!fe.done)&&(fe.then(pe=>URL.revokeObjectURL(pe.url)).catch(()=>{}),y.delete(se))}function C(){r.dataset.open||(k||=su(new Float32Array(400),.05).url,r.src=k,r.play().then(()=>{r.dataset.open="1"}).catch(()=>{}))}async function B(he){let se=l,fe,pe=setTimeout(()=>{he===c&&e.classList.add("is-making")},250);try{fe=await _(se,!0)}catch(le){return clearTimeout(pe),he!==c?void 0:(le.message==="dropped"||(xt.sleep(),u="browser",wt("The natural voice stopped. Going on with this browser\u2019s voice."),te()),K())}if(clearTimeout(pe),he===c){e.classList.remove("is-making");for(let le=1;le<=$m;le++)_(se+le);for(let[le,Ie]of y)Number(le.split("|")[0])<se-2&&(Ie.then(_e=>URL.revokeObjectURL(_e.url)).catch(()=>{}),y.delete(le));r.onended=()=>{he===c&&Y()},r.ontimeupdate=()=>{he===c&&fe.said&&n.passing(Math.min(1,r.currentTime/fe.said))},r.src=fe.url,a||r.play().catch(()=>{he===c&&(a=!0,te())})}}function W(he){if(!Nn){Z(),wt("This browser has no voice to read with.");return}let se=new SpeechSynthesisUtterance(o[l].text),fe=M(),pe=o[l].text.length,le=performance.now();fe&&(se.voice=fe),se.lang=fe?.lang||"en",se.rate=t.rate,se.onboundary=Ie=>{he===c&&n.passing(Ie.charIndex/Math.max(1,pe))},se.onerror=Ie=>{if(he===c&&s&&!["interrupted","canceled"].includes(Ie.error)){Z();let _e=sr()&&!m;wt(m?"The natural voice could not be fetched, and this browser has no voice of its own. Try again in a moment.":_e?"This browser\u2019s voice did not answer. Try a natural voice.":"This browser could not read aloud just now."),_e&&n.panel(!0)}},se.onend=()=>{if(!(he!==c||!s||a)){if(d=performance.now()-le<60?d+1:0,d>=4){Z(),wt("This browser has no voice to read with.");return}p=setTimeout(()=>{he===c&&Y()},o[l].rest*700/t.rate)}},Nn.speak(se)}function F(){c++,clearTimeout(p),Nn?.cancel(),r.onended=r.ontimeupdate=null,r.pause(),e.classList.remove("is-making")}function Y(){if(v&&Date.now()>=v){v=0,V(),wt("Paused: the time you set is up."),l++,te();return}l++,K()}function K(){if(!s)return;if(l>=o.length){if(f){f=!1,Z(),wt("The end of the chapter. Good night.");return}F();let se=c;L(!0),n.nextChapter()?se===c&&O(0,!0):Z();return}h&&xt.state==="ready"&&o[l].fresh&&(h=!1,u="natural",te()),n.show(o[l].parts);let he=++c;u==="natural"?B(he):W(he)}function O(he,se,fe){let pe=n.blocks(he),le=rc(pe),Ie=pe[0]?.[0];o=pe[0]?.[2]?le:[...rc(pe.slice(0,1),120),...le.filter(ke=>ke.parts[0]?.[0]!==Ie)];let _e=null;for(let ke of o)ke.fresh=ke.parts[0]?.[0]!==_e,_e=ke.parts.at(-1)?.[0];se&&o.unshift({parts:[],text:_a(n.title()).replace(/[.\s]*$/,"."),rest:.9}),l=fe?Math.max(0,o.findIndex(ke=>ke.parts.some(([Te,re,ye])=>Te===fe[0]&&fe[1]>=re&&fe[1]<ye))):0,d=0,F(),L(!0),K(),xe(),te()}function I(he=null,se=null){if(sr()&&!t.voice&&!Ym()){Ce(()=>$(he,se));return}$(he,se)}async function $(he,se){s=!0,a=!1,h=!1;let fe=he??n.top();if(A("browser"),m=!1,S()&&(C(),u="natural",xt.state!=="ready")){F();let pe=c;te();try{await xt.load()}catch{if(!s)return;if(u="browser",m=!0,pe!==c){h=!1,te();return}wt("The natural voice could not start here. Reading with this browser\u2019s voice.")}if(!s||pe!==c){te();return}}te(),O(fe,se?!1:n.isTop(fe),se)}function V(){s&&(a=!a,u==="natural"?a?r.pause():r.src&&r.src!==k&&!r.ended&&o.length?r.play().catch(()=>{}):K():a?F():K(),te())}function Z(){!s&&!e.classList.contains("is-ask")||(F(),L(!0),s=a=h=!1,v=0,f=!1,o=[],n.clear(),te(),"mediaSession"in navigator&&(navigator.mediaSession.playbackState="none"))}function de(he){o.length&&(F(),l=he<0&&u==="natural"&&r.currentTime>2.5?l:Math.max(0,Math.min(o.length-1,l+he)),a=!1,u==="natural"&&!y.get(g(l))?.done&&L(!1),te(),K())}function be(){!s||!o.length||(F(),L(!0),te(),a||K())}function Ce(he){e.hidden=!1,e.className="rdr-player is-ask";let se=fe=>()=>{t.voice=fe,i(),e.classList.remove("is-ask"),he()};e.replaceChildren(P("div",{className:"rdr-ask"},P("strong",{textContent:"How should it sound?"}),P("p",{textContent:`The natural voice is a computer voice that reads much like a person. It is made on your own device: ${wa}, fetched once, then kept.`}),P("div",{className:"rdr-ask-row"},Je("Natural voice",{icon:"voice",className:"rdr-cta",onclick:se("natural")}),Nn&&Je("This browser\u2019s voice",{className:"rdr-ghost",onclick:se("browser")}),q(t.speaker,"Hear it first"))),Je("Not now",{icon:"close",className:"rdr-player-btn",hideLabel:!0,onclick:()=>{F(),e.classList.remove("is-ask"),te()}})),e.querySelector(".rdr-cta").focus({preventScroll:!0})}let ee=new Audio;function q(he,se){return Je(se,{icon:"play",className:"rdr-ghost rdr-hear",title:"Hear "+(or.find(pe=>pe[0]===he)?.[1]||"this voice"),onclick:()=>{let pe=ee.dataset.id===String(he)&&!ee.paused;ee.pause(),!pe&&(s&&!a&&V(),ee.dataset.id=he,ee.src=`/site/voice/samples/${he}.mp3`,ee.play().catch(()=>wt("The sample could not be played.")))}})}function te(){if(n.changed(s),e.classList.contains("is-ask")&&!s||(e.className="rdr-player"+(a?" is-paused":""),e.hidden=!s,!s))return;let he=u==="natural"&&xt.state!=="ready",se=n.about();if(he){let pe=Math.round(xt.got*100),le=xt.state==="waking";e.replaceChildren(P("span",{className:"rdr-player-what"},P("strong",{textContent:le||pe>=100?"Waking the voice\u2026":"Fetching the natural voice"}),P("i",{className:"rdr-fetch",role:"progressbar",ariaLabel:"Fetching the voice",ariaValuenow:String(pe),ariaValuemin:"0",ariaValuemax:"100"},P("b",{style:`width:${le?100:pe}%`})),P("span",{textContent:le?"A few seconds":`${pe}% of ${wa.replace("about ","")}, only this once`})),Nn&&!le&&Je("Start now",{className:"rdr-player-rate",title:"Read with this browser\u2019s voice until the natural one is here",onclick:()=>{c++,h=!0,u="browser",te(),O(n.top(),n.isTop(n.top()))}}),Je("Stop",{icon:"close",className:"rdr-player-btn",hideLabel:!0,onclick:Z}));return}let fe=u==="natural"?or.find(pe=>pe[0]===t.speaker)?.[1]:h?`Natural voice ${Math.round(xt.got*100)}%`:"Browser voice";e.replaceChildren(Je(a?"Go on":"Pause",{icon:a?"play":"pause",className:"rdr-player-btn rdr-player-main",hideLabel:!0,title:a?"Go on (P)":"Pause (P)",onclick:V}),P("button",{type:"button",className:"rdr-player-what",title:"Go to the sentence being read",onclick:()=>n.back()},P("strong",{textContent:n.away()?"Go to voice":a?"Paused":se.chapter}),P("span",{textContent:[fe,f?"to the chapter\u2019s end":v?`${Math.max(1,Math.ceil((v-Date.now())/6e4))} min left`:""].filter(Boolean).join(" \xB7 ")})),Je("Back a sentence",{icon:"back",className:"rdr-player-btn",hideLabel:!0,onclick:()=>de(-1)}),Je("On a sentence",{icon:"next",className:"rdr-player-btn",hideLabel:!0,onclick:()=>de(1)}),P("button",{type:"button",className:"rdr-player-rate",title:"Reading speed",ariaLabel:`Reading speed ${t.rate} times`,onclick:()=>{t.rate=ar[(ar.indexOf(t.rate)+1)%ar.length],i(),be(),te()}},t.rate+"\xD7"),Je("Voice",{icon:"voice",className:"rdr-player-btn",hideLabel:!0,title:"Choose the voice",onclick:()=>n.panel()}),Je("Stop",{icon:"close",className:"rdr-player-btn",hideLabel:!0,onclick:Z})),"mediaSession"in navigator&&(navigator.mediaSession.playbackState=a?"paused":"playing")}xt.watch(()=>{if(s&&(u==="natural"&&xt.state!=="ready"||h)){let he=e.querySelector(".rdr-fetch b"),se=e.querySelector(".rdr-player-what>span");if(he&&xt.state==="fetching"&&xt.got<1){let fe=Math.round(xt.got*100);he.style.width=fe+"%",he.parentElement.setAttribute("aria-valuenow",fe),se.textContent=`${fe}% of ${wa.replace("about ","")}, only this once`}else h&&se?se.textContent=xt.state==="fetching"?`Natural voice ${Math.round(xt.got*100)}%`:"Natural voice waking":te()}oe&&xt.state!=="fetching"&&oe()});function xe(){if(!("mediaSession"in navigator))return;let he=n.about(),se=navigator.mediaSession;try{se.metadata=new MediaMetadata({title:he.chapter,artist:he.author,album:he.book,artwork:he.cover?[{src:new URL(he.cover,location.href).href}]:[]})}catch{}for(let[fe,pe]of[["play",()=>a&&V()],["pause",()=>!a&&V()],["previoustrack",()=>de(-1)],["nexttrack",()=>de(1)],["stop",Z]])try{se.setActionHandler(fe,pe)}catch{}}let oe=null;function ge(he){let se=sc(Nn?.getVoices()||[]).slice(0,14),fe=M();oe=()=>{he.isConnected&&he.querySelector(".rdr-voices")&&ge(he)};let pe=(Te,re={})=>()=>{let ye=t.voice;if(Object.assign(t,{voice:Te},re),i(),ge(he),s)if(Te==="natural"&&xt.state!=="ready"){let Q=o[l]?.parts[0];F(),$(Q?.[0],Q&&[Q[0],Q[1]])}else h=!1,u=Te==="natural"?"natural":"browser",Te==="natural"&&C(),be();else ye!==Te&&Te==="natural"&&xt.kept().then(Q=>{Q||wt("Chosen. It is fetched the first time you press Listen.")})},le=or.map(([Te,re,ye])=>{let Q=t.voice==="natural"&&t.speaker===Te;return P("div",{className:"rdr-voice"+(Q?" is-on":"")},P("button",{type:"button",role:"radio",ariaChecked:String(Q),className:"rdr-voice-pick",onclick:pe("natural",{speaker:Te})},P("strong",{textContent:re}),P("span",{textContent:ye})),q(Te,"Hear"))}),Ie=P("div",{className:"rdr-rates",role:"radiogroup",ariaLabel:"Speed"},...ar.map(Te=>P("button",{type:"button",role:"radio",ariaChecked:String(t.rate===Te),textContent:Te+"\xD7",onclick:()=>{t.rate=Te,i(),s&&be(),ge(he)}}))),_e=[["Off",0],["15 min",15],["30 min",30],["45 min",45],["Chapter\u2019s end",-1]],ke=f?-1:v?x:0;he.replaceChildren(...sr()?[P("h3",{textContent:"Natural voices"}),P("div",{className:"rdr-voices",role:"radiogroup",ariaLabel:"Natural voices"},...le),P("p",{className:"rdr-fine rdr-voice-note",textContent:xt.state==="ready"?xt.info?.slow?"This device makes the voice slowly, so there may be pauses between sentences.":"Ready, and kept on this device.":xt.state==="off"?`Computer voices, made on your own device: ${wa}, fetched once.`:"On its way\u2026"})]:[P("p",{className:"rdr-fine rdr-voices",textContent:"The natural voices need a newer browser or a device with more memory."})],...se.length?[P("h3",{textContent:"This browser\u2019s voices"}),P("label",{className:"rdr-voice-list"},P("span",{className:"rr-sr",textContent:"Browser voice"}),Object.assign(P("select",{onchange:Te=>pe("browser",{browserVoice:Te.target.value})()},...t.voice==="browser"?[]:[P("option",{value:"",textContent:"Use one of these instead\u2026"})],...se.map((Te,re)=>P("option",{value:Te.voiceURI,textContent:Te.name.replace(/^(?:Microsoft|Google)\s/,ye=>ye)+(re?"":" (best here)")}))),{value:t.voice==="browser"&&fe?.voiceURI||""}))]:[],P("h3",{textContent:"Speed"}),Ie,P("h3",{textContent:"Stop by itself"}),P("div",{className:"rdr-rates",role:"radiogroup",ariaLabel:"Stop by itself"},..._e.map(([Te,re])=>P("button",{type:"button",role:"radio",disabled:!s,ariaChecked:String(ke===re),textContent:Te,onclick:()=>{f=re<0,x=re,v=re>0?Date.now()+re*6e4:0,te(),ge(he)}}))),...s?[]:[P("p",{className:"rdr-fine",textContent:"Set this once it is reading."})],P("p",{className:"rdr-fine",textContent:"While it reads, press any sentence to hear it from there."}),P("p",{className:"rdr-fine"},"Voices by ",P("a",{href:"/site/voice/README.txt",target:"_blank",rel:"noopener",textContent:"Supertonic 3"}),", a free open model.")),sr()&&xt.kept().then(Te=>{let re=he.querySelector(".rdr-voice-note");Te&&re?.isConnected&&!re.querySelector("button")&&(xt.state==="off"&&(re.textContent="Kept on this device."),re.append(" ",P("button",{type:"button",className:"rdr-link",textContent:"Remove it",onclick:async()=>{s&&u==="natural"&&Z(),await xt.remove(),t.voice==="natural"&&(t.voice="",i()),ge(he),wt("Removed from this device.")}})))})}return Nn?.addEventListener?.("voiceschanged",()=>oe?.()),addEventListener("pagehide",()=>{Nn?.cancel()}),document.addEventListener("visibilitychange",()=>{!document.hidden&&s&&te()}),{toggle(){e.classList.contains("is-ask")?(e.classList.remove("is-ask"),te()):s?Z():I()},start:I,stop:Z,pause:V,skip:de,panel:ge,draw:te,from(he,se){if(!s){I(he,[he,se]);return}a=!1,F(),O(he,!1,[he,se])},warm(){S()&&xt.state==="off"&&xt.kept().then(he=>{he&&xt.load().catch(()=>{})})},rest(){s||xt.sleep()},get on(){return s},state:()=>({on:s,paused:a,index:l,queued:o.length,how:u,natural:xt.state,got:xt.got,info:xt.info,can:!!Nn||sr(),line:o[l]?.text,playing:!r.paused,ready:y.size})}}var ig=/https:\/\/breakthyrule\.com\/archive#read\/([a-z0-9-]+)\/(\d+)\/b(\d+)/;var cr=null,fu=0,Qr=null,oc=null,rg=(n,e,t)=>`https://breakthyrule.com/archive#read/${n}/${e+1}/b${t}`;function mu(n){let e=ig.exec(n?.body||"");if(!e)return null;let[t,i=""]=n.body.split(e[0]),r=/[“"]([^”"]{3,})[”"]/.exec(t)?.[1]||"";return{slug:e[1],c:Number(e[2])-1,b:Number(e[3]),quote:r,text:i.trim(),name:n.name||"A reader",at:Date.parse(n.createdAt)||0,id:n.id,replies:n.comments||0}}function sg({slug:n,c:e,b:t,quote:i,note:r,title:s,chapter:a,page:o}){return`\u201C${(i.length>280?i.slice(0,277).replace(/\s+\S*$/,"")+"\u2026":i).replace(/[“”"]/g,"\u2019")}\u201D
${s}, ${a}${o?", p. "+o:""}
${rg(n,e,t)}

${r}`.trim()}function ag(n=!1){return cr&&!n&&Date.now()-fu<18e4?Promise.resolve(cr):Qr||(Qr=(async()=>{let e=[],t="";for(let i=0;i<3;i++){let r=await fetch("/api/community/feed"+(t?"?cursor="+encodeURIComponent(t):""),{cache:"no-store",credentials:"omit",headers:{Accept:"application/json"}});if(!r.ok)throw new Error("unavailable");let s=await r.json();for(let a of s.posts||[]){let o=mu(a);o&&e.push(o)}if(!s.hasMore||!s.nextCursor)break;t=s.nextCursor}return cr=e,fu=Date.now(),e})().catch(()=>cr||[]).finally(()=>{Qr=null}),Qr)}async function gu(n,e){return(await ag()).filter(t=>t.slug===n&&(e==null||t.c===e))}async function og(){return oc||(oc=(await Promise.resolve().then(()=>(pu(),uu))).createCommunityClient()),oc}async function xu(n,e){let t=await og(),i=await t.ensureSession(),r=sg(n);if(r.length+(e?e.length+3:0)>2e3)throw new Error("That note is too long to share. Shorten it a little.");let s=await t.request("/posts",{method:"POST",csrfToken:i.csrfToken,body:{body:r,category:"reading",requestId:crypto.randomUUID(),...e?{name:e}:{}}}),a=mu(s.post)||{...n,text:n.note,name:e||i.guest.name,at:Date.now(),id:s.post?.id,replies:0};return cr&&cr.unshift(a),a}var vu="btr-reader-prefs",yu=[["paper","Paper"],["night","Night"],["typewriter","Typewriter"],["bitmap","Bitmap"]],es=[15,17,19,21,24,27],bu={typewriter:"https://fonts.googleapis.com/css2?family=Special+Elite&display=swap",bitmap:"https://fonts.googleapis.com/css2?family=VT323&display=swap"},fc=typeof CSS<"u"&&"highlights"in CSS&&typeof Highlight=="function";function lg(){let n={};try{n=JSON.parse(localStorage.getItem(vu)||"{}")||{}}catch{}return{pages:n.pages==="scroll"?"scroll":"book",look:yu.some(e=>e[0]===n.look)?n.look:"",size:Number.isInteger(n.size)&&es[n.size]?n.size:2,rate:ar.includes(n.rate)?n.rate:1,voice:["natural","browser"].includes(n.voice)?n.voice:"",speaker:or.some(e=>e[0]===n.speaker)?n.speaker:or[0][0],browserVoice:typeof n.browserVoice=="string"?n.browserVoice:""}}var Vt=lg(),Ma=()=>{try{localStorage.setItem(vu,JSON.stringify(Vt))}catch{}},ns=()=>Vt.look||(document.documentElement.dataset.archiveTheme==="night"?"night":"paper");var pt=null,z={},G=null,xi=!1,cc=null;var zi=n=>n.w??(n.w=n.b.reduce((e,t)=>e+(t[0]==="p"?t[1].split(/\s+/).length:0),0));var vi=(n,e)=>{let t=n.chapters[e].t;return t.length>46?t.slice(0,44).replace(/\s+\S*$/,"")+"\u2026":t};function cg(){z.title=P("strong",{className:"rdr-title"}),z.chapter=P("button",{type:"button",className:"rdr-chapter",title:"Contents (T)",onclick:()=>Ht("contents")},P("span"),un("down",14)),z.listen=Je("Listen",{icon:"play",className:"rdr-tool",title:"Read aloud from here (L)",onclick:()=>It.toggle()}),z.mark=Je("Bookmark",{icon:"mark",className:"rdr-tool",title:"Bookmark this place (B)",pressed:!1,hideLabel:!0,onclick:Eu}),z.progress=P("i"),z.bar=P("header",{className:"rdr-bar"},Je("Library",{icon:"back",className:"rdr-tool rdr-back",title:"Close the book (Esc)",onclick:Vi}),P("div",{className:"rdr-where"},z.title,z.chapter),P("div",{className:"rdr-tools",role:"toolbar",ariaLabel:"Reading tools"},Je("Search",{icon:"search",className:"rdr-tool",title:"Search this book (/)",hideLabel:!0,onclick:()=>Ht("search")}),z.listen,z.mark,Je("Random page",{icon:"dice",className:"rdr-tool",title:"A random page of this book (R)",hideLabel:!0,onclick:Cu}),Je("Notes",{icon:"note",className:"rdr-tool",title:"Your bookmarks, highlights and notes (N)",hideLabel:!0,onclick:()=>Ht("notes")}),Je("Text",{icon:"type",className:"rdr-tool",title:"Look and text size",hideLabel:!0,onclick:()=>Ht("type")})),P("div",{className:"rdr-progress",role:"progressbar",ariaLabel:"Place in the book",ariaValuemin:"0",ariaValuemax:"100"},z.progress)),z.page=P("article",{className:"rdr-page",tabIndex:-1}),z.scroll=P("div",{className:"rdr-scroll"}),z.book=Eh(z.page,z.scroll,{label:mg,part:fg,moved:Su,cloned:Iu,can:r=>G?r>0?G.c<G.data.chapters.length-1:G.c>=0:!1,over:r=>r>0?wn(G.c+1):wn(G.c-1,"end")}),z.scroll.append(z.book.el),z.slip=P("div",{className:"rdr-pop bk-slip",hidden:!0,role:"dialog",ariaLabel:"Notes on this passage"}),z.drawerBody=P("div",{className:"rdr-drawer-body"}),z.drawerTitle=P("h2"),z.drawer=P("aside",{className:"rdr-drawer",hidden:!0,ariaLabel:"Book panel"},P("header",{},z.drawerTitle,Je("Close panel",{icon:"close",className:"rr-icon-btn",hideLabel:!0,onclick:()=>Ht(null)})),z.drawerBody),z.sel=P("div",{className:"rdr-sel",hidden:!0,role:"toolbar",ariaLabel:"Passage tools"}),z.pop=P("div",{className:"rdr-pop",hidden:!0,role:"dialog",ariaLabel:"Note"}),z.player=P("div",{className:"rdr-player",hidden:!0,role:"group",ariaLabel:"Read aloud"}),pt=P("div",{id:"btr-reader",className:"rdr",role:"dialog",ariaModal:"true",hidden:!0},z.bar,z.scroll,z.drawer,z.sel,z.slip,z.pop,z.player),document.body.append(pt),Ag();let n=0,e="";new ResizeObserver(([r])=>{let{width:s,height:a}=r.contentRect,o=Math.round(s)+"x"+Math.round(a);if(o===e||!s)return;let l=e;e=o,!(!l&&z.book.fits())&&(clearTimeout(n),n=setTimeout(()=>{G&&!pt.hidden&&bi()},70))}).observe(z.scroll),document.fonts?.addEventListener?.("loadingdone",()=>{G&&!pt.hidden&&z.book.on&&bi()}),z.page.addEventListener("btr:figure-size",()=>{G&&z.book.on&&bi()}),z.page.addEventListener("toggle",()=>{G&&z.book.on&&bi()},!0);let t=!1;z.scroll.addEventListener("scroll",()=>{yi(),t||(t=!0,requestAnimationFrame(()=>{t=!1,xc()}))},{passive:!0}),document.addEventListener("keydown",r=>{!pt.hidden&&!document.querySelector("dialog[open]")&&dg(r)}),z.page.addEventListener("pointerup",r=>setTimeout(()=>lc(r),0));let i=0;document.addEventListener("selectionchange",()=>{clearTimeout(i),!pt.hidden&&G?.c>=0&&matchMedia("(hover:none)").matches&&(i=setTimeout(()=>{z.pop.hidden&&lc({target:z.page})},450))}),z.page.addEventListener("keyup",r=>{(r.shiftKey||r.key==="Shift")&&lc(r)}),z.page.addEventListener("click",Sg),document.addEventListener("pointerdown",r=>{pt.hidden||(!z.sel.hidden&&!z.sel.contains(r.target)&&yi(),!z.slip.hidden&&!z.slip.contains(r.target)&&!r.target.closest?.(".bk-tag")&&Dn(),!z.drawer.hidden&&!z.drawer.contains(r.target)&&!z.bar.contains(r.target)&&matchMedia("(max-width:900px)").matches&&Ht(null))}),document.addEventListener("btr:reading-change",()=>{G&&!pt.hidden&&(Ea(),rs())})}function Ta(){let n=ns();pt.dataset.look=n,pt.dataset.want=Vt.pages,pt.style.setProperty("--rdr-size",es[Vt.size]+"px"),bu[n]&&!document.querySelector(`link[data-rdr-font="${n}"]`)&&document.head.append(P("link",{rel:"stylesheet",href:bu[n],data:{rdrFont:n}}))}function dg(n){if(n.key==="Escape"){if(n.preventDefault(),!z.pop.hidden){z.pop.hidden=!0;return}if(!z.slip.hidden){Dn(!0);return}if(!z.sel.hidden){yi(),getSelection().removeAllRanges();return}if(!z.drawer.hidden){Ht(null);return}Vi();return}if(n.target.closest("input,textarea,select")||n.metaKey||n.ctrlKey||n.altKey)return;let e=n.key.toLowerCase();if(z.book.on&&G&&!n.target.closest(".rdr-drawer,.rdr-pop")){let t=n.key===" "&&n.target.closest("button,a,summary"),i=["ArrowRight","PageDown"].includes(n.key)||n.key===" "&&!n.shiftKey?1:["ArrowLeft","PageUp"].includes(n.key)||n.key===" "?-1:0;if(i&&!t&&(!n.shiftKey||n.key===" ")){n.preventDefault(),z.book.turn(i);return}if(n.key==="Home"||n.key==="End"){n.preventDefault(),z.book.goTo(n.key==="Home"?0:z.book.count-1);return}}e==="/"?(n.preventDefault(),Ht("search")):e==="t"?Ht("contents"):e==="n"?Ht("notes"):e==="b"?Eu():e==="r"?Cu():e==="l"?It.toggle():e==="p"&&It.on&&It.pause()}async function ka(n,e=null,t=0,{find:i="",fromPage:r=!1,resumePage:s=!1}={}){pt||cg();let a=pt.hidden;if(pt.hidden){cc=document.activeElement,xi=r,pt.hidden=!1,document.documentElement.classList.add("rdr-open");for(let p of document.body.children)p!==pt&&!p.matches("dialog,#rr-toast,script,style,link")&&(p.dataset.rdrInert=p.inert?"was":"set",p.inert=!0)}Ta(),It.stop(),Dn(),z.book.stop(),z.book.off(),pt.dataset.pages="scroll",pt.classList.add("is-blank"),G=null;let o={};try{o=JSON.parse(sessionStorage.getItem("btr-book-"+n)||"{}")}catch{}let l=setTimeout(()=>z.page.replaceChildren(Vh({title:o.title||"",author:o.author},"Fetching the book\u2026")),o.title?0:160),c,d;try{[c,d]=await Promise.all([_n(n),fi()]),clearTimeout(l)}catch{clearTimeout(l),z.title.textContent="Book unavailable";let p=/^ia-/.test(n);z.page.replaceChildren(P("div",{className:"rdr-empty"},P("h1",{textContent:p?"The text of this scan is not open.":"This book could not be opened."}),P("p",{textContent:p?"Some scans are lending copies with no open text. Its scanned pages still open here.":"Check your connection and try again, or pick another book from the shelves."}),p&&P("p",{},Je("See the scanned pages",{icon:"book",className:"rdr-cta",onclick:()=>{let x="This book";try{x=JSON.parse(sessionStorage.getItem("btr-book-"+n)||"{}").title||x}catch{}Vi(),window.btrBooks?.open({title:x,url:"https://archive.org/details/"+n.slice(3)})}})),P("p",{},Je("Try again",{className:"rdr-cta",onclick:()=>ka(n,e,t)}),Je("Back to the shelves",{className:"rdr-ghost",onclick:Vi}))));return}let u=d.find(p=>p.slug===n)||{slug:n,title:c.title,author:c.author,hue:c.hue,chapters:c.chapters.map(p=>p.t)},h=gn(n);e===null&&(e=-1),e=Math.max(-1,Math.min(c.chapters.length-1,e)),G={slug:n,data:c,entry:u,list:d,c:e,find:i,public:[],total:c.chapters.reduce((p,x)=>p+zi(x),0),saved:h},pt.setAttribute("aria-label","Reading "+c.title),z.title.textContent=c.title,Ph(),pt.classList.remove("is-blank"),is(t),s&&ku(t),z.book.el.style.setProperty("--cloth",u.cloth||`hsl(${u.hue??30} 30% 20%)`),setTimeout(()=>{G&&!pt.hidden&&It.warm()},2500),c.outside&&!c.pics&&ug(c),a&&z.book.openUp(tr(u,"bk-lid-cover"),u.cloth||`hsl(${u.hue??30} 30% 20%)`)}function Vi(){if(!(!pt||pt.hidden)){gc(),It.stop(),Ht(null),yi(),Dn(),z.book.stop(),z.pop.hidden=!0,pt.hidden=!0,document.documentElement.classList.remove("rdr-open");for(let n of document.body.children)n.dataset.rdrInert&&(n.dataset.rdrInert==="set"&&(n.inert=!1),delete n.dataset.rdrInert);G=null,setTimeout(()=>{G||It.rest()},6e4),location.hash.startsWith("#read/")&&(xi&&history.length>1?history.back():history.replaceState(null,"",new URL("#read",location.href).href)),document.dispatchEvent(new CustomEvent("btr:reader-closed")),(cc?.isConnected?cc:document.getElementById("tab-read"))?.focus({preventScroll:!0})}}function hg(n=null){let e="#read/"+G.slug+(G.c>=0?"/"+(G.c+1)+(n?"/b"+n:""):"");location.hash!==e&&history.replaceState(null,"",new URL(e,location.href).href)}function Ca(){let n=/^#read\/([a-z0-9-]+|ia-[A-Za-z0-9][A-Za-z0-9._-]{0,99})(?:\/(\d+))?(?:\/b(\d+))?$/.exec(location.hash);if(!n){if(pt&&!pt.hidden){let i=xi;xi=!1,Vi(),xi=i}return!1}let e=n[2]?Number(n[2])-1:null,t=n[3]?Number(n[3]):0;return G&&!pt.hidden&&G.slug===n[1]&&G.c===(e??-1)?(t&&ss(t,!0),!0):(ka(n[1],e,t,{fromPage:xi}),!0)}function hr(n,e=null,t=0,i={}){let r="#read/"+n+(e!==null&&e>=0?"/"+(e+1)+(t?"/b"+t:""):"");return pt&&!pt.hidden?(location.hash!==r&&history.replaceState(null,"",new URL(r,location.href).href),ka(n,e,t,{...i,fromPage:xi})):(xi=!0,location.hash!==r&&history.pushState(null,"",new URL(r,location.href).href),ka(n,e,t,{...i,fromPage:!0}))}function is(n=0){let{data:e,c:t}=G;yi(),Dn(),z.pop.hidden=!0,z.chapter.firstChild.textContent=t<0?"Cover & contents":vi(e,t),z.page.replaceChildren(...(t<0?xg():_g()).filter(Boolean),P("i",{className:"bk-last"})),z.page.dataset.kind=t<0?"cover":"chapter",G.figures=null,t>=0&&_u(),hg(Number(n)||null),document.title=(t<0?e.title:vi(e,t)+" \xB7 "+e.title)+" \u2014 Break Thy Rule",z.scroll.scrollTop=0,wu(),z.book.on&&z.book.show(n==="end"?z.book.count-1:0,!0),n==="end"?(t>=0&&(Ea(),uc()),n=0):t>=0&&(Ea(),uc(),n?ss(n,!!location.hash.includes("/b")||!!G.find,!0):ql(G.slug,t,0,e.chapters.length)),rs(),z.book.on?Su():xc(),z.page.focus({preventScroll:!0}),!z.drawer.hidden&&z.drawer.dataset.mode==="contents"&&Ht("contents",!0)}async function ug(n){let e=await tu(n);if(!e?.length)return;for(;G?.data===n&&z.book.turning;)await new Promise(r=>setTimeout(r,200));if(G?.data!==n||pt.hidden)return;if(G.c<0){let r=z.page.querySelector(".rdr-facts");r&&!r.querySelector(".rdr-pics-n")&&r.append(P("span",{className:"rdr-pics-n",textContent:` \xB7 ${Xr(e.length,"picture")}`}));return}if(!e.some(r=>r.c===G.c))return;let t=Sn(),i=z.book.on?z.book.k===0:z.scroll.scrollTop<40;_u(),(z.book.on||!i)&&bi(i?0:t),i&&z.book.on&&z.book.show(0)}function _u(){let{data:n,c:e,blocks:t}=G,i=(n.pics||[]).filter(a=>a.c===e);if(!i.length)return;for(let a of n.picsHide||[]){let[o,l]=a.split(":").map(Number);if(o!==e)continue;let c=t.get(l)?.row||G.captions.get(l);c&&!c.querySelector(".rdr-note")&&(c.remove(),t.delete(l))}let r=new Map,s=[...z.page.querySelectorAll("[data-b]")].map(a=>[Number(a.dataset.b),a]);for(let a of i){let o=r.get(a.b)||s.findLast(([c])=>c<=a.b)?.[1]||z.page.querySelector(".rdr-chapter-head"),l=nu(a,n);o&&(o.after(l),r.set(a.b,l))}G.figures=[...z.page.querySelectorAll(".rdr-fig")]}function pg(){if(G?.figures&&z.book.on)for(let n of G.figures){let e=n.querySelector("img");if(e?.loading!=="lazy")continue;let[t]=z.book.pagesOf(n);t>=z.book.k-2&&t<z.book.k+z.book.n+4&&(e.loading="eager")}}function wn(n,e=0,t=!1){let i=It.on&&n>=0&&e!=="end";It.stop();let r=()=>{G.c=n,G.find="",is(e),t&&ku(e),i&&It.start(Number(e)||0)};z.book.on?z.book.animate(n<G.c?-1:1,r):r()}function wu(){if(pt.dataset.pages=Vt.pages,Vt.pages!=="book"||!z.book.layout()){pt.dataset.pages="scroll",z.book.off();return}G.c>=0&&G.blocks&&(G.prints=[...G.blocks.values()].filter(n=>n.page).map(n=>[n.page,{k:z.book.pagesOf(n.row)[0]}]))}function bi(n=Sn()){let e=z.book.k,t=z.book.on;z.book.stop(z.book.fits()),wu(),G.c>=0&&n?ss(n,!1,!0):z.book.on&&z.book.show(t?e:0)}function fg(n,e){let{data:t,c:i,total:r}=G;return i<0?0:(t.chapters.slice(0,i).reduce((s,a)=>s+zi(a),0)+Math.min(1,n/Math.max(1,e))*zi(t.chapters[i]))/Math.max(1,r)}function mg(n,e){let{data:t,c:i}=G;if(i<0)return{end:z.book.n===2&&n===0};let r="";if(G.prints)for(let[s,a]of G.prints)if(a.k<=n)r=s;else break;return{head:n%2||z.book.n===1?vi(t,i):t.title,foot:`${n+1} of ${e}${r?" \xB7 p. "+r+(z.book.n===1?"":" in print"):""}${(n%2||z.book.n===1)&&n<e-2?" \xB7 "+da(zi(t.chapters[i])*(1-n/e))+" left":""}`}}function Su(){if(!G)return;yi(),Dn(),xc(),rs(),kg(),pg();let{book:n}=z;G.c>=0&&G.end&&n.pagesOf(G.end)[0]<n.k+n.n&&mc()}function mc(){let{slug:n,c:e,data:t}=G;Dh(n,e,t.chapters.length)}var ts=null;function gg(n,e){if(ts?.block===n){Dn(!0);return}Dn(),ts={block:n,mark:e};for(let t of n.notes.children)t.open=!0;z.slip.replaceChildren(n.notes,Je("Put it back",{className:"rdr-ghost",onclick:()=>Dn(!0)})),z.slip.hidden=!1,e.setAttribute("aria-expanded","true"),vc(z.slip,e.getBoundingClientRect()),z.slip.querySelector("button:last-child").focus({preventScroll:!0})}function Dn(n=!1){if(!ts)return;let{block:e,mark:t}=ts;ts=null,z.slip.hidden=!0,e.row.insertBefore(e.notes,e.text),t.setAttribute("aria-expanded","false"),n&&t.focus({preventScroll:!0})}function xg(){let{data:n,entry:e,saved:t,total:i}=G,r=t&&t.c>=0&&t.c<n.chapters.length,s=new Set(t?.done||[]);return[P("div",{className:"bk-plate"},P("div",{className:"bk-exlibris"},P("small",{textContent:"Ex libris"}),P("strong",{textContent:"Break Thy Rule"}),tr(e,"rr-cover-s"),P("span",{textContent:[n.author,n.year].filter(Boolean).join(", ")}))),P("header",{className:"rdr-cover-head"},tr(e,"rr-cover-xl"),P("div",{className:"rdr-cover-copy"},P("p",{className:"rdr-eyebrow",textContent:[n.area,n.kind].filter(Boolean).join(" \xB7 ")}),P("h1",{textContent:n.title}),P("p",{className:"rdr-byline",textContent:[n.author,n.year,n.credit].filter(Boolean).join(" \xB7 ")}),P("p",{className:"rdr-facts",textContent:`${Xr(n.chapters.length,n.outside?"part":"chapter")} \xB7 about ${da(i)} of reading \xB7 ${n.outside?"the whole text, from "+n.credit:"public domain, the whole text"}${n.pics?.length?" \xB7 "+Xr(n.pics.length,"picture"):""}`}),P("p",{className:"rdr-actions"},Je(r?`Continue: ${vi(n,t.c)}`:"Start reading",{icon:"book",className:"rdr-cta",onclick:()=>r?wn(t.c,t.b,!0):wn(0)}),r&&Je("Start over",{className:"rdr-ghost",onclick:()=>wn(0)}),bg(n)))),P("nav",{className:"rdr-contents",ariaLabel:"Contents"},P("h2",{textContent:"Contents"}),Mu(s)),P("p",{className:"rdr-source"},n.scan&&P("a",{href:"https://archive.org/details/"+n.scan,target:"_blank",rel:"noopener",textContent:"See the original scan \u2197"}),n.outside?!n.scan&&n.source&&P("a",{href:n.source,target:"_blank",rel:"noopener",textContent:"Its page at "+n.credit+" \u2197"}):null),P("p",{className:"rdr-fine",textContent:n.outside&&!n.ocr?"The text comes from "+n.credit+", read here in our reader.":`Scanned text${n.year?" ("+n.year+")":""}: expect the odd misread word.`})]}function bg(n){let e={slug:n.slug,title:n.title,author:n.author,source:n.outside?n.credit:"Read here in full",url:"/archive#read/"+n.slug},t=Je("",{icon:"star",className:"rdr-ghost rdr-star"}),i=()=>{let r=Zr(e);t.setAttribute("aria-pressed",String(r)),t.querySelector(".rr-btn-label").textContent=r?"In your collection":"Save to your collection"};return t.onclick=()=>{let r=ga(e);i(),wt(r?"Saved. It is in your Collection tab.":"Taken out of your collection.")},i(),t}function Mu(n=new Set(gn(G.slug)?.done||[])){let{data:e,c:t}=G;return P("ol",{className:"rdr-toc"},...e.chapters.map((i,r)=>P("li",{className:(n.has(r)?"is-done ":"")+(r===t?"is-here":"")},P("button",{type:"button",ariaCurrent:r===t?"true":null,onclick:()=>{matchMedia("(max-width:900px)").matches&&Ht(null),wn(r)}},P("span",{className:"rdr-toc-n",textContent:n.has(r)?"\u2713":String(r+1)}),P("span",{className:"rdr-toc-t",textContent:i.t}),P("span",{className:"rdr-toc-m",textContent:da(zi(i))})))))}function Tu(n){let e=n.kind==="reader",t=e?n.quote:n.q,i=P("summary",{},P("span",{className:"rdr-note-kind",textContent:e?n.name:"Your note"})),r=P("div",{className:"rdr-note-body"},t&&P("p",{className:"rdr-note-quote",textContent:"\u201C"+t+"\u201D"}),P("p",{textContent:e?n.text||"(no comment)":n.note}),e?P("p",{className:"rdr-note-src"},P("a",{href:"#forum",textContent:n.replies?Xr(n.replies,"reply","replies")+" in the Forum \xBB":"Reply in the Forum \xBB"})):P("p",{className:"rdr-note-src"},n.pub?"Shared with readers \xB7 ":"Only on this device \xB7 ",P("button",{type:"button",className:"rdr-link",textContent:"Edit",onclick:()=>Nu([{b:n.b,s:n.s,e:n.e}],n)}))),s=P("details",{className:"rdr-note rdr-note-"+(e?"reader":"mine")},i,r);return s.open=vg(),s}var vg=()=>matchMedia("(min-width:1180px)").matches,yg=n=>/^[“‘"]?\p{Lu}[\p{L}’]*[ ,]/u.test(n)&&(n.slice(0,44).match(/\p{Lu}/gu)||[]).length<20;function _g(){let{data:n,c:e,slug:t}=G,i=n.chapters[e],r=[P("header",{className:"rdr-chapter-head"},P("h1",{textContent:i.t}))],s=!0;G.blocks=new Map,G.captions=new Map,G.prints=null,i.b.forEach((o,l)=>{if(o[0]==="s")return;if(o[0]==="h"){r.push(P("h2",{className:"rdr-h",data:{b:l},textContent:o[1]})),s=!0;return}if(o[0]==="x")return;if(o[0]==="c"){let p=P("p",{className:"rdr-cap",data:{b:l},textContent:o[1]});G.captions.set(l,p),r.push(p);return}if(o[0]==="f"){r.push(P("p",{className:"rdr-fn",data:{b:l},textContent:o[1]}));return}if(o[0]==="n"){r.push(P("details",{className:"rdr-foot"},P("summary",{textContent:`Footnotes from the printed pages (${o[1].length})`}),P("ol",{},...o[1].map(p=>P("li",{textContent:p})))));return}let c=P("aside",{className:"rdr-notes",ariaLabel:"Notes on this passage"}),d=P("p",{textContent:o[1]}),u=P("button",{type:"button",className:"bk-tag",title:"Notes on this passage",ariaLabel:"Notes on this passage",ariaExpanded:"false",onclick:p=>{p.stopPropagation(),gg(G.blocks.get(l),u)}},un("note",15)),h=P("div",{className:"rdr-blk"+(s?" is-start":"")+(o[3]==="v"?" is-verse"+(i.b.slice(0,l).findLast(p=>p[0]!=="x")?.[3]==="v"&&!o[4]?"":" is-verse-1"):"")+(G.blocks.size||!yg(o[1])?"":" is-first"),data:{b:l}},u,o[2]&&P("span",{className:"rdr-pg",title:"Page "+o[2]+" of the printed book",textContent:"p. "+o[2]}),P("button",{type:"button",className:"rdr-gut",title:"Quote, note or highlight this paragraph",ariaLabel:"Tools for this paragraph",onclick:p=>{p.stopPropagation();let x=d.firstChild;bc([{b:l,s:0,e:x.length}],h.querySelector(".rdr-gut").getBoundingClientRect())}},un("quote",15)),c,d);s=!1,G.blocks.set(l,{row:h,text:d,notes:c,page:o[2],verse:o[3]==="v"}),r.push(h)});let a=e===n.chapters.length-1;return G.end=P("footer",{className:"rdr-end"},P("p",{className:"rdr-end-mark",ariaHidden:"true",textContent:"\u2766"}),P("div",{className:"rdr-turn"},e>0?Je(vi(n,e-1),{icon:"back",className:"rdr-ghost",title:"Previous chapter",onclick:()=>wn(e-1)}):Je("Cover & contents",{icon:"back",className:"rdr-ghost",onclick:()=>wn(-1)}),a?P("p",{className:"rdr-finished"},un("check",16)," The end of the book."):P("button",{type:"button",className:"rdr-cta rdr-next",onclick:()=>wn(e+1)},P("span",{},P("small",{textContent:"Next chapter"}),vi(n,e+1)),un("next")))),r.push(G.end),"IntersectionObserver"in window&&(G.endWatch?.disconnect(),G.endWatch=new IntersectionObserver(([o])=>{o.isIntersecting&&G&&G.c===e&&G.slug===t&&!z.book.on&&mc()},{root:z.scroll,threshold:.2}),G.endWatch.observe(G.end.querySelector(".rdr-turn"))),r}function Sn(){if(!G?.blocks||G.c<0)return 0;if(z.book.on){let{k:e,n:t}=z.book,i=0;for(let[r,{row:s}]of G.blocks){let[a,o]=z.book.pagesOf(s);if(a>=e)return a<e+t?r:i;o>=e&&(i=r)}return i||[...G.blocks.keys()].at(-1)||0}let n=z.scroll.getBoundingClientRect().top+z.bar.offsetHeight+24;for(let[e,{row:t}]of G.blocks)if(t.getBoundingClientRect().bottom>n)return e;return[...G.blocks.keys()].at(-1)||0}var Au=()=>[innerWidth,innerHeight,Vt.size,ns(),z.book.n,z.book.count].join("/");function gc(){if(!G||G.c<0||pt.hidden)return;clearTimeout(dc);let n=Sn();ql(G.slug,G.c,n,G.data.chapters.length);try{localStorage.setItem("btr-leaf-"+G.slug,JSON.stringify(z.book.on?{layout:Au(),c:G.c,b:n,k:z.book.k}:null))}catch{}G.data.outside&&Uh(G.slug,G.data)}function ku(n){if(z.book.on)try{let e=JSON.parse(localStorage.getItem("btr-leaf-"+G.slug));e?.layout===Au()&&e.c===G.c&&e.b===n&&Number.isInteger(e.k)&&z.book.show(e.k)}catch{}}addEventListener("pagehide",gc);var dc=0;function xc(){if(!G)return;let{data:n,c:e,total:t}=G,i=e<0?0:n.chapters.slice(0,e).reduce((o,l)=>o+zi(l),0),r=z.scroll.scrollHeight-z.scroll.clientHeight,s=z.book.on?z.book.k/Math.max(1,z.book.count-z.book.n):r>0?z.scroll.scrollTop/r:0,a=e<0?0:Math.round((i+Math.min(1,s)*zi(n.chapters[e]))/Math.max(1,t)*100);z.progress.style.width=a+"%",z.progress.parentElement.setAttribute("aria-valuenow",String(a)),z.progress.parentElement.title=e<0?"Not started":`${a}% of the book`,!(e<0)&&(clearTimeout(dc),dc=setTimeout(()=>{G&&G.c===e&&(gc(),rs())},500))}function rs(){if(!G)return;let n=G.c>=0&&Ru().some(e=>e.b===Sn());z.mark.setAttribute("aria-pressed",String(n)),z.book.ribbon.hidden=!n,z.mark.disabled=G.c<0,z.mark.title=n?"Remove this bookmark (B)":"Bookmark this place (B)"}function Eu(){if(!G||G.c<0)return;let n=Sn(),e=G.data.chapters[G.c].b[n]?.[1]||"",t=Yl(G.slug,G.c,Ru().find(i=>i.b===n)?.was??n,e);wt(t?"Bookmarked. Find it under Notes.":"Bookmark removed."),rs()}function Cu(){if(!G)return;let n=Th(G.data,G.c>=0?{c:G.c,b:Sn()}:null),e=pn(G.data.chapters[n.c],n.b);wn(n.c,n.b),wt(e?"Page "+e:vi(G.data,n.c))}function ss(n,e=!1,t=!1){let[i,r]=Yr(G.data.chapters[G.c],n);n=i;let s=G.blocks?.get(n)||[...G.blocks||[]].find(([a])=>a>=n)?.[1];if(s){if(z.book.on){let o=G.find&&hc(Number(s.row.dataset.b))[0]?.getClientRects()[0]||r&&dr(n,r,r+1)?.getClientRects()[0];z.book.goTo(o?z.book.columnAt(o.left):z.book.pagesOf(s.row)[0],t),t&&z.book.show(z.book.k)}else z.scroll.scrollTop=!e&&s===G.blocks.values().next().value?0:Math.max(0,s.row.offsetTop-z.bar.offsetHeight-28);e&&(s.row.classList.remove("is-flash"),s.row.offsetWidth,s.row.classList.add("is-flash")),G.find&&Ea()}}function dr(n,e,t,i=G.blocks.get(n)?.text.firstChild){if(!i)return null;let r=document.createRange();return r.setStart(i,Math.max(0,Math.min(e,i.length))),r.setEnd(i,Math.max(0,Math.min(t,i.length))),r}function Ea(){if(!G?.blocks)return;let n=Ra();for(let{row:e}of G.blocks.values())e.classList.remove("has-hl");for(let{notes:e}of G.blocks.values())e.querySelectorAll(".rdr-note-mine").forEach(t=>t.remove());for(let e of n){let t=G.blocks.get(e.b);t&&(t.row.classList.add("has-hl"),e.note&&t.notes.append(Tu(e)))}Iu()}var Ra=()=>fa(G.slug,G.c).map(n=>kh(G.data.chapters[G.c],n)),Ru=()=>$l(G.slug).filter(n=>n.c===G.c).map(n=>({...n,was:n.b,b:Yr(G.data.chapters[G.c],n.b)[0]}));function hc(n,e){let t=G.find.replace(/^"|"$/g,"").split(/\s+/)[0].toLowerCase(),i=(G.blocks.get(n)?.text.textContent||"").toLowerCase(),r=[];if(t.length<2)return r;for(let s=i.indexOf(t);s>=0&&r.length<400;s=i.indexOf(t,s+t.length)){let a=dr(n,s,s+t.length,e);a&&r.push(a)}return r}function Iu(){if(!fc||!G?.blocks||G.c<0)return;pc();let n=Ra(),e=[],t=n.map(i=>dr(i.b,i.s,i.e)).filter(Boolean);if(G.find)for(let i of G.blocks.keys())e.length<400&&e.push(...hc(i));for(let i of z.book.el.querySelectorAll(".bk-face .rdr-blk")){let r=Number(i.dataset.b),s=i.querySelector(":scope>p")?.firstChild;if(!(!s||s.data!==G.blocks.get(r)?.text.firstChild?.data)){for(let a of n)a.b===r&&t.push(dr(r,a.s,a.e,s));G.find&&e.push(...hc(r,s))}}CSS.highlights.set("rdr-hl",new Highlight(...t)),CSS.highlights.set("rdr-find",new Highlight(...e))}async function uc(){if(document.body.classList.contains("ko-library"))return;let{slug:n,c:e}=G,t=[];try{t=await gu(n,e)}catch{}if(!G||G.slug!==n||G.c!==e||!t.length)return;G.public=t;let i=new Set(fa(n,e).filter(r=>r.pub).map(r=>r.b+`
`+r.note));for(let r of t){let s=G.blocks.get(Yr(G.data.chapters[e],r.b)[0]);if(s&&!i.has(r.b+`
`+r.text)&&!s.notes.querySelector(`[data-id="${r.id}"]`)){let a=Tu({kind:"reader",...r});a.dataset.id=r.id,s.notes.append(a),s.row.classList.add("has-shared")}}}function wg(){let n=getSelection();if(!n.rangeCount||n.isCollapsed)return null;let e=n.getRangeAt(0);if(!z.page.contains(e.commonAncestorContainer))return null;let t=[];for(let[i,{text:r}]of G.blocks||[]){let s=r.firstChild;if(!s||!e.intersectsNode(s))continue;let a=e.startContainer===s?e.startOffset:0,o=e.endContainer===s?e.endOffset:s.length,l=s.data.slice(a,o),c=l.length-l.trimStart().length,d=l.length-l.trimEnd().length;o-d>a+c&&t.push({b:i,s:a+c,e:o-d})}return t.length?{parts:t,rect:e.getBoundingClientRect()}:null}var Lu=n=>n.map(e=>G.blocks.get(e.b).text.firstChild.data.slice(e.s,e.e)).join(" ").replace(/\s+/g," ").trim();function lc(n){if(!G||G.c<0||n.target.closest?.(".rdr-sel,.rdr-pop,.rdr-gut,.bk-tag,.rdr-notes"))return;let e=wg();e&&bc(e.parts,e.rect)}function Sg(n){if(!G||G.c<0||!getSelection().isCollapsed)return;let e=n.target.closest(".rdr-blk");if(!e||n.target.closest(".rdr-notes,.rdr-gut,button,a"))return;let t=Number(e.dataset.b),i=document.caretPositionFromPoint?.(n.clientX,n.clientY)||(s=>s&&{offsetNode:s.startContainer,offset:s.startOffset})(document.caretRangeFromPoint?.(n.clientX,n.clientY)),r=i&&i.offsetNode===G.blocks.get(t)?.text.firstChild&&Ra().find(s=>s.b===t&&i.offset>=s.s&&i.offset<=s.e);if(!r&&It.on&&i?.offsetNode===G.blocks.get(t)?.text.firstChild){It.from(t,i.offset);return}if(r){let s=dr(t,r.s,r.e);bc([{b:t,s:r.s,e:r.e}],s.getBoundingClientRect(),r);return}if(matchMedia("(hover:none)").matches)for(let{row:s}of G.blocks.values())s.classList.toggle("is-picked",s===e&&!e.classList.contains("is-picked"))}function yi(){z.sel&&(z.sel.hidden=!0)}function bc(n,e,t=null){let i=Lu(n),r=()=>{yi(),getSelection().removeAllRanges()},s=()=>{let a=pn(G.data.chapters[G.c],n[0].b);return`${G.data.author}, ${G.data.title}${G.data.year?" ("+G.data.year+")":""}${a?", p. "+a:""}`};z.sel.replaceChildren(t?Je("Remove",{icon:"trash",className:"rdr-sel-btn",onclick:()=>{ma(t.id),r(),wt("Highlight removed.")}}):Je("Highlight",{icon:"pen",className:"rdr-sel-btn",onclick:()=>{Pu(n),r()}}),Je(t?.note?"Edit note":"Note",{icon:"note",className:"rdr-sel-btn",onclick:()=>{yi(),Nu(n,t,e)}}),Je("Listen",{icon:"voice",className:"rdr-sel-btn",title:"Read aloud from here",onclick:()=>{r(),It.from(n[0].b,n[0].s)}}),!G.data.outside&&Je("Project",{icon:"book",className:"rdr-sel-btn",onclick:()=>{let a=n[0].b;wt(aa(sa(G.data,G.c,a,i,pn(G.data.chapters[G.c],a)))),r()}}),Je("Quote card",{icon:"image",className:"rdr-sel-btn",onclick:()=>{r(),Mg(i,n[0].b)}}),Je("Copy",{icon:"copy",className:"rdr-sel-btn",onclick:async()=>{try{await navigator.clipboard.writeText(`\u201C${i}\u201D
\u2014 ${s()}
https://breakthyrule.com/archive#read/${G.slug}/${G.c+1}/b${n[0].b}`),wt("Copied with its source.")}catch{wt("Copying is blocked in this browser.")}r()}})),z.sel.hidden=!1,vc(z.sel,e),!matchMedia("(hover:none)").matches&&document.activeElement?.closest?.(".rdr-gut")&&z.sel.querySelector("button").focus()}function vc(n,e){let t=pt.getBoundingClientRect(),i=n.offsetWidth,r=n.offsetHeight,a=matchMedia("(hover:none)").matches?e.bottom+12:e.top-r-10;a<z.bar.offsetHeight+6&&(a=e.bottom+12),a+r>t.height-8&&(a=Math.max(z.bar.offsetHeight+6,e.top-r-10)),n.style.top=Math.round(a)+"px",n.style.left=Math.round(Math.max(8,Math.min(t.width-i-8,e.left+e.width/2-i/2)))+"px"}function Pu(n,e={}){let t=[];for(let i of n){for(let r of Ra())r.b===i.b&&r.s<i.e&&r.e>i.s&&!r.note&&ma(r.id);t.push(Fh({slug:G.slug,c:G.c,b:i.b,s:i.s,e:i.e,q:G.blocks.get(i.b).text.firstChild.data.slice(i.s,i.e).slice(0,300),...e}))}return t}function Nu(n,e=null,t=null){Dn();let i=Lu(n),r=n[0],s=P("textarea",{rows:4,maxLength:1200,placeholder:"What did you notice here?",value:e?.note||""}),a=P("input",{type:"text",maxLength:40,placeholder:"A name to sign with",value:Ih(),autocomplete:"nickname"}),o=P("input",{type:"checkbox",checked:!1}),l=P("p",{className:"rdr-pop-status",role:"status"}),c=P("label",{className:"rdr-pop-name",hidden:!0},P("span",{textContent:"Signed"}),a);o.onchange=()=>{c.hidden=!o.checked,d.querySelector("span").textContent=o.checked?"Save and share":"Save note",o.checked&&!a.value&&a.focus()};let d=Je("Save note",{className:"rdr-cta",onclick:async()=>{let u=s.value.trim();if(!u){l.textContent="Write a note first.",s.focus();return}d.disabled=!0;let h=e?.pub||!1;if(o.checked){l.textContent="Sharing with readers\u2026";let p=Lh(a.value);try{await xu({slug:G.slug,c:G.c,b:r.b,quote:i,note:u,title:G.data.title,chapter:"ch. "+(G.c+1),page:pn(G.data.chapters[G.c],r.b)},p),h=!0}catch(x){l.textContent=(x.message||"The Forum could not be reached.")+" Your note is saved on this device."}}e?Zl(e.id,{note:u,pub:h}):Pu([r],{note:u,pub:h}),d.disabled=!1,!(o.checked&&!h)&&(z.pop.hidden=!0,getSelection().removeAllRanges(),wt(h&&o.checked?"Note shared in the Forum\u2019s Reading room and kept beside the page.":"Note kept beside the page."),h&&uc())}});z.pop.replaceChildren(P("p",{className:"rdr-pop-quote",textContent:"\u201C"+(i.length>180?i.slice(0,178).replace(/\s+\S*$/,"")+"\u2026":i)+"\u201D"}),P("label",{className:"rr-sr",for:"rdr-note-text",textContent:"Your note"}),Object.assign(s,{id:"rdr-note-text"}),!e?.pub&&P("label",{className:"rdr-pop-share"},o,P("span",{},P("strong",{textContent:"Share with other readers"})," Posts to the Forum\u2019s Reading room and shows beside this page for everyone.")),c,l,P("div",{className:"rdr-pop-actions"},e?.note&&Je("Delete note",{className:"rdr-ghost",onclick:()=>{Zl(e.id,{note:""}),z.pop.hidden=!0,wt("Note deleted. The highlight stays.")}}),Je("Cancel",{className:"rdr-ghost",onclick:()=>{z.pop.hidden=!0}}),d)),z.pop.hidden=!1,vc(z.pop,t||G.blocks.get(r.b).row.getBoundingClientRect()),s.focus()}async function Mg(n,e){let{openQuoteCard:t}=await Promise.resolve().then(()=>(ec(),Kh));Nh("cards");let{data:i,c:r,slug:s}=G;t({quote:n,title:i.title,author:i.author,year:i.year,page:pn(i.chapters[r],e),look:ns(),link:`https://breakthyrule.com/archive#read/${s}/${r+1}/b${e}`})}function Ht(n,e=!1){if(!n||!e&&!z.drawer.hidden&&z.drawer.dataset.mode===n){z.drawer.hidden=!0,pt.classList.remove("has-drawer");return}if(!G)return;z.drawer.dataset.mode=n,z.drawer.hidden=!1,pt.classList.add("has-drawer");let t={contents:"Contents",search:"Search this book",notes:"Your marks",type:"Look & text",voice:"Voice"};z.drawerTitle.textContent=t[n],n==="contents"?z.drawerBody.replaceChildren(Je("Cover & about the book",{className:"rdr-ghost rdr-wide",onclick:()=>{Ht(null),wn(-1)}}),Mu()):n==="search"?Tg():n==="notes"?Du():n==="voice"?It.panel(z.drawerBody):Aa(),e||(z.drawerBody.querySelector("input,[aria-current],button")||z.drawer.querySelector("button")).focus({preventScroll:!0}),n==="contents"&&z.drawerBody.querySelector(".is-here")?.scrollIntoView({block:"center"})}function Tg(){let n=P("input",{type:"search",placeholder:'A word or "an exact phrase"',maxLength:80,value:G.find||"",ariaLabel:"Search this book"}),e=P("p",{className:"rdr-fine",role:"status"}),t=P("ol",{className:"rdr-hits"}),i=()=>{let s=n.value.trim();if(s.length<2){t.replaceChildren(),e.textContent=s?"Type at least two letters.":"";return}let a=ha(G.data,s,120);e.textContent=a.length?`${a.length>=120?"First 120":a.length} ${a.length===1?"passage":"passages"}`:"Nothing in this book. Try another word, or search every book from the Read tab.",t.replaceChildren(...a.map(o=>{let l=G.data.chapters[o.c].b[o.b][1],c=Ah(l,o.at,o.length,120);return P("li",{},P("button",{type:"button",onclick:()=>{matchMedia("(max-width:900px)").matches&&Ht(null),G.find=s,o.c===G.c?ss(o.b,!0):(G.c=o.c,is(o.b))}},P("span",{className:"rdr-hit-where",textContent:`Ch. ${o.c+1}${pn(G.data.chapters[o.c],o.b)?" \xB7 p. "+pn(G.data.chapters[o.c],o.b):""}`}),P("span",{},c.before,P("mark",{textContent:c.hit}),c.after)))}))},r=0;n.oninput=()=>{clearTimeout(r),r=setTimeout(i,180)},z.drawerBody.replaceChildren(n,e,t),n.value&&i()}function Du(){let{slug:n,data:e}=G,t=$l(n).sort((o,l)=>o.c-l.c||o.b-l.b),i=fa(n).sort((o,l)=>o.c-l.c||o.b-l.b),r=o=>()=>{matchMedia("(max-width:900px)").matches&&Ht(null),o.c===G.c?ss(o.b,!0):(G.c=o.c,is(o.b))},s=o=>`Ch. ${o.c+1}${pn(e.chapters[o.c],o.b)?" \xB7 p. "+pn(e.chapters[o.c],o.b):""}`,a=(o,l,c)=>P("li",{},P("button",{type:"button",className:"rdr-mark-go",onclick:r(o)},P("span",{className:"rdr-hit-where",textContent:s(o)}),l),Je("Remove",{icon:"trash",className:"rr-icon-btn",hideLabel:!0,onclick:()=>{c(),Du()}}));z.drawerBody.replaceChildren(P("a",{href:"/knowledge/#projects",className:"rdr-ghost",textContent:"Projects \xB7 "+er().projects[er().current].name,onclick:o=>{document.getElementById("research")&&(o.preventDefault(),Vi(),setTimeout(()=>document.dispatchEvent(new Event("btr:projects")),120))}}),P("h3",{textContent:`Bookmarks (${t.length})`}),t.length?P("ul",{className:"rdr-marks"},...t.map(o=>a(o,P("span",{textContent:o.q+"\u2026"}),()=>Yl(n,o.c,o.b,"")))):P("p",{className:"rdr-fine",textContent:"None yet. The bookmark button keeps the place at the top of the page."}),P("h3",{textContent:`Highlights & notes (${i.length})`}),i.length?P("ul",{className:"rdr-marks"},...i.map(o=>a(o,P("span",{},P("span",{className:"rdr-mark-q",textContent:"\u201C"+o.q+(o.e-o.s>300?"\u2026":"")+"\u201D"}),o.note&&P("span",{className:"rdr-mark-note",textContent:o.note})),()=>ma(o.id)))):P("p",{className:"rdr-fine",textContent:"Select any words in the text to highlight them, add a note or make a quote card."}),P("p",{className:"rdr-fine",textContent:"Kept in this browser. Notes you share also live in the Forum."}))}function Aa(){let n=P("div",{className:"rdr-looks",role:"radiogroup",ariaLabel:"Look"},...yu.map(([i,r])=>P("button",{type:"button",role:"radio",className:"rdr-look",data:{look:i},ariaChecked:String(ns()===i),onclick:()=>{Vt.look=i,Ma();let a=Sn();Ta(),bi(a),Aa(),z.drawerBody.querySelector(`[data-look="${i}"]`).focus()}},P("span",{className:"rdr-look-swatch",textContent:"Aa"}),P("span",{textContent:r})))),e=i=>()=>{Vt.size=Math.max(0,Math.min(es.length-1,Vt.size+i)),Ma();let r=Sn();Ta(),bi(r),Aa()},t=P("div",{className:"rdr-looks",role:"radiogroup",ariaLabel:"Pages"},...[["book","Open book","book"],["scroll","Scroll","list"]].map(([i,r,s])=>P("button",{type:"button",role:"radio",className:"rdr-look",data:{way:i},ariaChecked:String(Vt.pages===i),onclick:()=>{let a=Sn();Vt.pages=i,Ma(),Ta(),bi(a),Aa(),z.drawerBody.querySelector(`[data-way="${i}"]`).focus()}},un(s,22),P("span",{textContent:r}))));z.drawerBody.replaceChildren(P("h3",{textContent:"Pages"}),t,...Vt.pages==="book"&&!z.book.on?[P("p",{className:"rdr-fine",textContent:"This screen is too low for the open book just now, so the text scrolls."})]:[],P("h3",{textContent:"Look"}),n,P("h3",{textContent:"Text size"}),P("div",{className:"rdr-sizes"},Object.assign(Je("Smaller",{className:"rdr-ghost",onclick:e(-1)}),{disabled:Vt.size===0}),P("span",{ariaLive:"polite",textContent:`${Vt.size+1} of ${es.length}`}),Object.assign(Je("Larger",{className:"rdr-ghost",onclick:e(1)}),{disabled:Vt.size===es.length-1})),P("p",{className:"rdr-fine",textContent:"Remembered in this browser for every book."}))}var It={toggle(){},stop(){},draw(){},warm(){},rest(){},on:!1,state:()=>null},bt=null;function Ag(){let n=()=>G?.blocks?.keys().next().value;It=au({el:z.player,prefs:Vt,save:Ma,top:Sn,title:()=>G.data.chapters[G.c].t,isTop:e=>!e||e===n()&&(!z.book.on||z.book.k===0),blocks:e=>[...G.blocks].filter(([t])=>t>=e).map(([t,i])=>[t,i.text.firstChild.data,i.verse]),show(e){let t=e.map(([a,o,l])=>dr(a,o,l)).filter(Boolean),i=new Set(e.map(([a])=>G.blocks.get(a)?.row)),r=bt;bt={ranges:t,turns:[],k:r?.k,own:r?.own},pc();for(let{row:a}of G.blocks.values())a.classList.toggle("is-said",i.has(a));if(!t.length)return;let s=t.flatMap(a=>[...a.getClientRects()]).filter(a=>a.width);if(s.length)if(z.book.on){let{book:a}=z,o=s.map(d=>a.columnAt(d.left)),l=o[0],c=l>=a.k&&l<a.k+a.n;o.forEach((d,u)=>{u&&d>o[u-1]&&bt.turns.push([u/o.length,d])}),c?bt.own=!1:(!bt.own||a.k===bt.k)&&(bt.own=!1,a.goTo(l)),bt.own||(bt.k=a.k),pc(),It.draw()}else{let a=z.scroll.getBoundingClientRect(),o=s[0],l=o.top>a.top-a.height*.6&&o.bottom<a.bottom+a.height*.6;if(bt.own=!!(bt.own&&!l),bt.own){It.draw();return}(o.top<a.top+z.bar.offsetHeight+10||o.bottom>a.bottom-120)&&z.scroll.scrollTo({top:z.scroll.scrollTop+o.top-a.top-a.height*.3,behavior:hi()?"auto":"smooth"})}},passing(e){if(!bt?.turns.length||!z.book.on)return;let[t,i]=bt.turns[0];e<t||(bt.turns.shift(),!bt.own&&i>=z.book.k+z.book.n&&(z.book.goTo(i),bt.k=z.book.k))},clear(){if(bt=null,fc&&CSS.highlights.delete("rdr-say"),G?.blocks)for(let{row:e}of G.blocks.values())e.classList.remove("is-said")},nextChapter(){if(G.c>=G.data.chapters.length-1)return!1;mc(),bt=null;let e=()=>{G.c++,G.find="",is(0)};return z.book.on?z.book.animate(1,e):e(),!0},about:()=>({book:G.data.title,author:G.data.author,chapter:vi(G.data,G.c),cover:G.entry.cover}),away:()=>!!bt?.own,back(){if(!bt?.ranges.length)return;bt.own=!1;let e=bt.ranges[0].getClientRects()[0];e&&(z.book.on?(z.book.goTo(z.book.columnAt(e.left)),bt.k=z.book.k):z.scroll.scrollTo({top:z.scroll.scrollTop+e.top-z.scroll.getBoundingClientRect().top-z.scroll.clientHeight*.3,behavior:hi()?"auto":"smooth"}),It.draw())},changed(e){z.listen.replaceChildren(un(e?"stop":"play"),P("span",{className:"rr-btn-label",textContent:e?"Stop":"Listen"})),z.listen.setAttribute("aria-pressed",String(e)),pt.classList.toggle("is-listening",e)},panel:e=>Ht("voice",e)})}function pc(){if(!fc)return;if(!bt?.ranges.length){CSS.highlights.delete("rdr-say");return}let n=[...bt.ranges];for(let e of z.book.el.querySelectorAll(".bk-face .rdr-blk.is-said")){let t=e.querySelector(":scope>p")?.firstChild,i=Number(e.dataset.b);for(let r of bt.ranges)if(t&&r.startContainer===G.blocks.get(i)?.text.firstChild&&r.endOffset<=t.length){let s=document.createRange();s.setStart(t,r.startOffset),s.setEnd(t,r.endOffset),n.push(s)}}CSS.highlights.set("rdr-say",new Highlight(...n))}function kg(){if(!It.on||!bt?.ranges.length)return;let n=bt.ranges[0].getClientRects()[0];if(!n)return;let e=z.book.columnAt(n.left),t=bt.ranges.at(-1).getClientRects(),i=z.book.columnAt(t[t.length-1].left),r=i>=z.book.k&&e<z.book.k+z.book.n;bt.own!==!r&&(bt.own=!r,It.draw())}addEventListener("hashchange",Ca);window.btrReader={open:hr,close:Vi,route:Ca,state:()=>G?{slug:G.slug,chapter:G.c,block:Sn(),look:ns(),pages:pt.dataset.pages,page:z.book.on?[z.book.k,z.book.count,z.book.n]:null,size:Vt.size,listening:It.state(),shared:G.public.length,drawer:z.drawer.hidden?null:z.drawer.dataset.mode}:null,get voice(){return It}};var Uu={"hidden-orders":[{name:"Secret Societies",refs:[["waite-real-history-of-the-rosicrucians",0,1,["secret societies","Freemasons"]],["waite-real-history-of-the-rosicrucians",16,13,["Secret Societies","Freemasonry"]],["mackay-extraordinary-popular-delusions",4,384,["Freemasonry"]],["hulme-cryptography",1,9,["freemasonry"]],["olcott-sun-lore-of-all-ages",12,54,["Freemason"]],["mackay-extraordinary-popular-delusions",4,393,["freemason"]]]},{name:"Mystery Schools",refs:[["waite-real-history-of-the-rosicrucians",0,1,["Ancient Mysteries"]],["olcott-sun-lore-of-all-ages",12,55,["ancient mysteries"]],["lockyer-dawn-of-astronomy",38,144,["Eleusinian"]],["bulfinch-age-of-fable",7,10,["Eleusinian"]],["hamilton-incubation",2,141,["Eleusinian"]],["waite-real-history-of-the-rosicrucians",11,5,["Eleusinian"]]]},{name:"Initiation & Ritual",refs:[["waite-real-history-of-the-rosicrucians",11,17,["initiation"]],["olcott-sun-lore-of-all-ages",12,55,["initiation","ritual"]],["waite-real-history-of-the-rosicrucians",1,95,["initiation"]],["lethaby-architecture-mysticism-and-myth",8,86,["initiations"]],["lockyer-dawn-of-astronomy",19,51,["ritual"]],["olcott-sun-lore-of-all-ages",7,71,["ritual"]],["lethaby-architecture-mysticism-and-myth",11,27,["ritual"]],["lockyer-dawn-of-astronomy",38,160,["ritual"]],["hulme-symbolism-in-christian-art",7,71,["ritual"]],["hulme-symbolism-in-christian-art",7,45,["ritual"]]]},{name:"Alchemical Brotherhoods",refs:[["waite-real-history-of-the-rosicrucians",17,105,["Rosicrucian"]],["waite-real-history-of-the-rosicrucians",7,1,["ROSICRUCIAN"]],["mackay-extraordinary-popular-delusions",4,240,["Rosicrucian"]],["mackay-extraordinary-popular-delusions",4,263,["Rosicrucians"]]]},{name:"Fraternal Symbols",refs:[["waite-real-history-of-the-rosicrucians",16,8,["Masonic"]],["waite-real-history-of-the-rosicrucians",17,78,["masonic"]],["matthews-mazes-and-labyrinths",6,13,["masonic"]],["olcott-sun-lore-of-all-ages",12,46,["Masonic"]],["earle-home-life-in-colonial-days",10,86,["Masonic"]],["olcott-sun-lore-of-all-ages",12,54,["Masonic"]],["matthews-mazes-and-labyrinths",9,70,["masonic"]],["lethaby-architecture-mysticism-and-myth",3,46,["Masonic"]]]}],"forgotten-places":[{name:"Forgotten Cities",refs:[["layard-discoveries-at-nineveh",2,8,["Nineveh","ancient city"]],["layard-discoveries-at-nineveh",0,1,["Nineveh"]],["stein-sand-buried-ruins-of-khotan",9,15,["ancient city"]],["stein-sand-buried-ruins-of-khotan",28,8,["ancient city"]],["lockyer-dawn-of-astronomy",9,3,["ancient cities"]],["matthews-mazes-and-labyrinths",6,3,["ancient city"]],["hamilton-incubation",22,8,["ancient city"]],["lockyer-dawn-of-astronomy",9,33,["Nineveh"]],["matthews-mazes-and-labyrinths",17,23,["Nineveh"]]]},{name:"Buried Cities",refs:[["bulfinch-age-of-fable",34,64,["buried city","excavations"]],["layard-discoveries-at-nineveh",14,1,["EXCAVATIONS"]],["layard-discoveries-at-nineveh",12,1,["EXCAVATIONS"]],["stein-sand-buried-ruins-of-khotan",24,6,["EXCAVATION"]],["stein-sand-buried-ruins-of-khotan",27,14,["excavation"]],["lockyer-dawn-of-astronomy",9,3,["excavated"]],["matthews-mazes-and-labyrinths",6,25,["excavations"]],["matthews-mazes-and-labyrinths",8,60,["excavators"]],["lockyer-dawn-of-astronomy",22,2,["excavations"]]]},{name:"Underground Worlds",refs:[["bulfinch-age-of-fable",7,21,["underground","subterranean"]],["lethaby-architecture-mysticism-and-myth",8,87,["underground","subterranean"]],["stein-sand-buried-ruins-of-khotan",27,29,["underground"]],["layard-discoveries-at-nineveh",6,107,["underground"]],["lethaby-architecture-mysticism-and-myth",8,34,["underground","subterranean"]],["vitruvius-ten-books-on-architecture",74,7,["subterranean"]],["stein-sand-buried-ruins-of-khotan",28,15,["underground"]],["vitruvius-ten-books-on-architecture",18,9,["underground"]],["layard-discoveries-at-nineveh",13,66,["underground"]],["bulfinch-age-of-fable",40,22,["subterranean"]]]},{name:"Lost Libraries",refs:[["vitruvius-ten-books-on-architecture",53,2,["libraries"]],["stein-sand-buried-ruins-of-khotan",19,19,["library of"]],["matthews-mazes-and-labyrinths",0,7,["libraries"]],["lang-book-of-dreams-and-ghosts",1,64,["Library of"]],["earle-home-life-in-colonial-days",11,6,["library of"]],["earle-home-life-in-colonial-days",11,58,["library of"]],["vitruvius-ten-books-on-architecture",56,4,["libraries"]],["matthews-mazes-and-labyrinths",17,45,["library of"]]]},{name:"Abandoned Capitals",refs:[["stein-sand-buried-ruins-of-khotan",12,9,["ancient capital"]],["stein-sand-buried-ruins-of-khotan",16,1,["ancient capital"]],["hulme-cryptography",0,14,["ancient capital"]]]}],"hidden-history":[{name:"Hidden History",refs:[["lang-historical-mysteries",3,1,["historical mystery"]]]},{name:"Ancient Civilizations",refs:[["layard-discoveries-at-nineveh",2,28,["ancient civilisation","civilisation"]],["stein-sand-buried-ruins-of-khotan",0,32,["ancient civilisation","civilisation"]],["matthews-mazes-and-labyrinths",6,5,["ancient civilisation","civilisation"]],["lockyer-dawn-of-astronomy",32,38,["civilisation"]],["lockyer-dawn-of-astronomy",1,4,["civilisations"]],["ribot-psychology-of-attention",2,20,["civilization"]],["ribot-psychology-of-attention",2,18,["civilization"]],["matthews-mazes-and-labyrinths",6,8,["civilisation"]],["stein-sand-buried-ruins-of-khotan",0,23,["civilisation"]],["layard-discoveries-at-nineveh",1,7,["civilisation"]]]},{name:"Tartaria & Lost-Empire Theories",refs:[["bulfinch-age-of-fable",37,65,["Tartary"]],["mackay-extraordinary-popular-delusions",4,398,["Tartary"]],["stein-sand-buried-ruins-of-khotan",14,32,["Tartary"]],["mackay-extraordinary-popular-delusions",4,162,["Tartary"]]]},{name:"Atlantis & Legendary Lands",refs:[["lethaby-architecture-mysticism-and-myth",7,121,["Atlantis"]],["lethaby-architecture-mysticism-and-myth",7,116,["Atlantis"]],["bulfinch-age-of-fable",32,13,["Atlantis"]]]},{name:"Historical Mysteries",refs:[["lang-historical-mysteries",3,1,["historical mystery"]],["lang-historical-mysteries",8,2,["unsolved"]],["olcott-sun-lore-of-all-ages",1,2,["unsolved"]],["arnold-forster-studies-in-dreams",7,2,["unsolved"]],["matthews-mazes-and-labyrinths",1,19,["unsolved"]]]}],"old-world":[{name:"Old World & Architecture",refs:[["ditchfield-vanishing-england",4,13,["architecture"]],["ditchfield-vanishing-england",0,15,["architecture"]],["lethaby-architecture-mysticism-and-myth",1,9,["architecture"]],["lethaby-architecture-mysticism-and-myth",1,1,["architecture"]],["vitruvius-ten-books-on-architecture",3,2,["ARCHITECTURE"]],["matthews-mazes-and-labyrinths",14,10,["Architecture"]],["vitruvius-ten-books-on-architecture",49,10,["architecture"]],["lockyer-dawn-of-astronomy",38,15,["architecture"]],["lockyer-dawn-of-astronomy",9,82,["Architecture"]]]},{name:"World's Fairs",refs:[]},{name:"Lost Architecture",refs:[["ditchfield-vanishing-england",19,14,["ancient ruins"]],["layard-discoveries-at-nineveh",13,10,["ancient ruins"]],["stein-sand-buried-ruins-of-khotan",23,16,["ruined building"]],["stein-sand-buried-ruins-of-khotan",1,20,["ruined temples"]]]},{name:"Historic Buildings",refs:[["ditchfield-vanishing-england",19,4,["historic buildings"]],["ditchfield-vanishing-england",3,93,["old house"]],["lang-historical-mysteries",10,8,["old house"]],["lang-book-of-dreams-and-ghosts",14,85,["old house"]],["earle-home-life-in-colonial-days",15,18,["Old house"]],["earle-home-life-in-colonial-days",15,4,["historic building"]],["matthews-mazes-and-labyrinths",9,63,["old buildings"]],["lang-book-of-dreams-and-ghosts",9,51,["old house"]],["matthews-mazes-and-labyrinths",22,24,["old House"]],["lang-historical-mysteries",10,7,["old house"]]]},{name:"Historical Maps",refs:[["clodd-myths-and-dreams",6,10,["ancient maps","maps"]],["wilson-agriculture-of-the-hidatsa",15,2,["maps"]],["ditchfield-vanishing-england",11,1,["maps"]],["lockyer-dawn-of-astronomy",13,18,["maps"]],["lockyer-dawn-of-astronomy",31,49,["maps"]],["wilson-agriculture-of-the-hidatsa",12,12,["maps"]],["stein-sand-buried-ruins-of-khotan",9,32,["maps"]],["stein-sand-buried-ruins-of-khotan",9,36,["maps"]],["clodd-myths-and-dreams",24,13,["maps"]]]}],"old-technologies":[{name:"Forgotten Inventions",refs:[["vitruvius-ten-books-on-architecture",99,2,["inventions"]],["matthews-mazes-and-labyrinths",4,33,["invention","inventors"]],["vitruvius-ten-books-on-architecture",90,7,["invention"]],["brewster-letters-on-natural-magic",16,125,["inventions"]],["brewster-letters-on-natural-magic",16,99,["invention","inventors"]],["lang-book-of-dreams-and-ghosts",2,30,["inventory"]],["hulme-symbolism-in-christian-art",1,68,["inventories"]],["matthews-mazes-and-labyrinths",23,49,["inventor"]],["hulme-symbolism-in-christian-art",1,114,["inventory"]],["lang-book-of-dreams-and-ghosts",2,35,["inventory"]]]},{name:"Ancient Engineering",refs:[["vitruvius-ten-books-on-architecture",90,4,["machines"]],["vitruvius-ten-books-on-architecture",6,7,["engineering"]],["brewster-letters-on-natural-magic",16,125,["machines"]],["brewster-letters-on-natural-magic",16,12,["machines"]],["stein-sand-buried-ruins-of-khotan",7,7,["engineering"]],["earle-home-life-in-colonial-days",10,54,["machines"]],["earle-home-life-in-colonial-days",9,8,["machines"]],["mace-history-of-a-mouthful-of-bread",2,24,["machines"]],["mace-history-of-a-mouthful-of-bread",26,7,["machines"]],["stein-sand-buried-ruins-of-khotan",10,2,["engineering"]]]},{name:"Early Electricity",refs:[["brewster-letters-on-natural-magic",1,10,["electricity"]],["brewster-letters-on-natural-magic",4,10,["Electricity"]],["olcott-sun-lore-of-all-ages",13,52,["electricity","electrical"]],["matthews-mazes-and-labyrinths",7,6,["electrical"]],["olcott-sun-lore-of-all-ages",13,26,["electrical"]],["lang-book-of-dreams-and-ghosts",9,63,["electricity"]],["lang-book-of-dreams-and-ghosts",9,62,["electricity"]],["mace-history-of-a-mouthful-of-bread",14,27,["electricity"]]]},{name:"Mechanical Automata",refs:[["brewster-letters-on-natural-magic",16,1,["automata","automaton"]],["brewster-letters-on-natural-magic",13,65,["automata","automaton"]],["ribot-psychology-of-attention",4,19,["automatons"]]]},{name:"Airships & Early Aviation",refs:[["ditchfield-vanishing-england",9,37,["airship","Flying Machines"]],["brewster-letters-on-natural-magic",18,39,["balloons"]],["ditchfield-vanishing-england",0,3,["balloons"]],["ellis-world-of-dreams",6,26,["aviation"]],["mace-history-of-a-mouthful-of-bread",21,29,["balloon"]],["olcott-sun-lore-of-all-ages",8,30,["balloon"]],["mace-history-of-a-mouthful-of-bread",35,10,["flying machines"]]]}],"sun-sky":[{name:"Solar Mythology",refs:[["olcott-sun-lore-of-all-ages",3,21,["Sun-Gods","sun worship"]],["olcott-sun-lore-of-all-ages",4,63,["sun myth","solar myth"]],["lockyer-dawn-of-astronomy",35,10,["sun-god"]],["lockyer-dawn-of-astronomy",35,28,["sun-god"]],["hulme-symbolism-in-christian-art",3,26,["sun god","Sun worship"]],["lethaby-architecture-mysticism-and-myth",6,88,["sun god"]],["clodd-myths-and-dreams",22,22,["solar mythologists"]],["lethaby-architecture-mysticism-and-myth",9,55,["sun-god"]],["clodd-myths-and-dreams",4,3,["solar mythologers"]],["hulme-symbolism-in-christian-art",3,1,["Sun-god"]]]},{name:"Sun Temples",refs:[["olcott-sun-lore-of-all-ages",7,95,["Sun temples","temples addressed their invocations and prayers to the Sun","Sun temples"]],["lockyer-dawn-of-astronomy",15,7,["solar temples","temples when the sun","sunlight could fall along the axes of the solar temples"]],["lockyer-dawn-of-astronomy",31,6,["sun templeworship","templeworship might have been an accidental result of the sunlight","sun templeworship"]],["olcott-sun-lore-of-all-ages",9,47,["temple of the Sun","Sun temples","temple of the Sun","Sun temples"]],["lethaby-architecture-mysticism-and-myth",9,22,["Temple of the Sun","sun temple","temple at Baalbek, ' city of the sun","sun temple"]],["lethaby-architecture-mysticism-and-myth",3,28,["temple of the sun","temple of the sun","sun image stood, they say, in the midst of the temple"]],["bulfinch-age-of-fable",36,5,["temple of the Sun","temple of the Sun"]],["bulfinch-age-of-fable",36,13,["sun\u2019s Bright temple"]],["vitruvius-ten-books-on-architecture",31,2,["sunrise in facing the statue in the temple"]]]},{name:"Sungazing Traditions & Beliefs",refs:[["olcott-sun-lore-of-all-ages",3,21,["sun worship"]],["olcott-sun-lore-of-all-ages",11,50,["Sun worship"]],["hulme-symbolism-in-christian-art",9,33,["gaze upon the sun"]],["bulfinch-age-of-fable",13,47,["gazed on the sun"]],["brewster-letters-on-natural-magic",7,38,["look at the sun"]],["ellis-world-of-dreams",2,11,["looked at the sun"]],["brewster-letters-on-natural-magic",8,30,["looking at the sun"]],["hulme-symbolism-in-christian-art",3,26,["Sun worship"]]]},{name:"Ancient Astronomy",refs:[["lockyer-dawn-of-astronomy",20,43,["astronomers","heliacal"]],["lockyer-dawn-of-astronomy",33,288,["astronomical","heliacal"]],["olcott-sun-lore-of-all-ages",6,38,["astronomy"]],["olcott-sun-lore-of-all-ages",12,64,["astronomic"]],["lethaby-architecture-mysticism-and-myth",7,104,["Astronomy"]],["mackay-extraordinary-popular-delusions",6,44,["astronomer"]],["waite-real-history-of-the-rosicrucians",14,136,["astronomy"]],["lethaby-architecture-mysticism-and-myth",3,20,["astronomical"]],["waite-real-history-of-the-rosicrucians",14,50,["Astronomers"]],["mackay-extraordinary-popular-delusions",6,45,["astronomy"]]]},{name:"Solstices & Equinoxes",refs:[["lockyer-dawn-of-astronomy",26,19,["solstice","equinox"]],["lockyer-dawn-of-astronomy",37,38,["solstice","equinox"]],["olcott-sun-lore-of-all-ages",5,6,["solstice","equinox"]],["olcott-sun-lore-of-all-ages",12,57,["solstice","equinox"]],["vitruvius-ten-books-on-architecture",81,2,["solstice","equinox"]],["vitruvius-ten-books-on-architecture",87,9,["solstices","equinoxes"]],["lethaby-architecture-mysticism-and-myth",9,39,["solstices","equinoxes"]],["lethaby-architecture-mysticism-and-myth",9,87,["equinoxes"]],["hamilton-incubation",3,14,["equinox"]]]}],"sacred-spaces":[{name:"Sacred Geometry",refs:[["lethaby-architecture-mysticism-and-myth",7,104,["Geometry"]],["matthews-mazes-and-labyrinths",21,38,["geometrical"]],["matthews-mazes-and-labyrinths",21,8,["geometrical"]],["waite-real-history-of-the-rosicrucians",14,136,["geometry"]],["vitruvius-ten-books-on-architecture",2,5,["Geometry"]],["hulme-symbolism-in-christian-art",3,56,["geometrical"]],["lethaby-architecture-mysticism-and-myth",2,30,["geometrical"]],["vitruvius-ten-books-on-architecture",7,11,["geometrical"]],["hulme-symbolism-in-christian-art",10,1,["Geometrical"]],["waite-real-history-of-the-rosicrucians",14,13,["geometrical"]]]},{name:"Sacred Architecture",refs:[["lethaby-architecture-mysticism-and-myth",3,16,["Temple","sanctuary"]],["lethaby-architecture-mysticism-and-myth",5,28,["temple","sanctuary"]],["lockyer-dawn-of-astronomy",10,42,["temple","Sanctuary"]],["olcott-sun-lore-of-all-ages",11,30,["Temple","Sanctuary"]],["lockyer-dawn-of-astronomy",15,51,["temples","sanctuary"]],["vitruvius-ten-books-on-architecture",37,12,["Temple","Sanctuary"]],["hamilton-incubation",6,3,["temple","sanctuary"]],["hamilton-incubation",2,76,["Temple","sanctuary"]],["olcott-sun-lore-of-all-ages",11,24,["temples","sanctuary"]],["vitruvius-ten-books-on-architecture",22,20,["TEMPLE"]]]},{name:"Cathedral Symbolism",refs:[["matthews-mazes-and-labyrinths",9,46,["Cathedral"]],["matthews-mazes-and-labyrinths",9,39,["Cathedral"]],["lethaby-architecture-mysticism-and-myth",8,2,["cathedral"]],["lethaby-architecture-mysticism-and-myth",11,13,["Cathedrals"]],["lang-book-of-dreams-and-ghosts",8,50,["Cathedral"]],["hulme-symbolism-in-christian-art",4,37,["cathedral"]],["ellis-world-of-dreams",7,70,["cathedral"]],["hulme-symbolism-in-christian-art",4,30,["cathedrals"]],["ellis-world-of-dreams",1,20,["cathedral"]]]},{name:"Labyrinths",refs:[["matthews-mazes-and-labyrinths",1,5,["labyrinth","maze"]],["matthews-mazes-and-labyrinths",22,24,["labyrinth","maze"]],["lethaby-architecture-mysticism-and-myth",8,78,["labyrinth","mazes"]],["lethaby-architecture-mysticism-and-myth",8,85,["labyrinthine","maze"]],["earle-home-life-in-colonial-days",13,46,["mazer"]],["ditchfield-vanishing-england",3,85,["mazer"]],["hulme-cryptography",2,12,["Labyrinth"]],["earle-home-life-in-colonial-days",13,45,["mazer"]]]},{name:"Megaliths & Stone Circles",refs:[["ditchfield-vanishing-england",7,7,["stone circles","Stonehenge"]],["ditchfield-vanishing-england",7,4,["megalithic","stone circles"]],["lockyer-dawn-of-astronomy",9,55,["Stonehenge"]],["olcott-sun-lore-of-all-ages",7,140,["Stonehenge"]],["lockyer-dawn-of-astronomy",9,52,["Stonehenge"]],["olcott-sun-lore-of-all-ages",11,42,["Stonehenge"]],["mackay-extraordinary-popular-delusions",5,123,["Stonehenge"]],["bulfinch-age-of-fable",41,6,["Stonehenge"]]]}],dreams:[{name:"Dream Interpretation",refs:[["ellis-world-of-dreams",7,26,["interpretation of dreams","interpretation of dreams"]],["ellis-world-of-dreams",7,24,["interpretation of dreams","interpretation of dreams"]],["hamilton-incubation",3,50,["interpretation of the dream"]],["hamilton-incubation",3,44,["Interpretation of the Dreams"]],["mackay-extraordinary-popular-delusions",6,129,["interpretation of dreams","interpretation of dreams"]],["arnold-forster-studies-in-dreams",2,7,["interpretation of dream","interpretation of dream"]],["clodd-myths-and-dreams",27,6,["interpretation of his dreams","dream-lore shows, a canon of interpretation"]],["clodd-myths-and-dreams",27,13,["dream interpretation"]],["arnold-forster-studies-in-dreams",3,36,["interpretation of our dreams"]],["mackay-extraordinary-popular-delusions",6,101,["interpretations of dreams"]]]},{name:"Lucid Dreaming",refs:[["arnold-forster-studies-in-dreams",4,12,["consciously control dreaming","control dreaming"]],["lang-book-of-dreams-and-ghosts",1,17,["know the dreaming"]],["arnold-forster-studies-in-dreams",3,16,["control over our dreams"]],["ellis-world-of-dreams",4,4,["consciousness is not a dreaming"]],["ellis-world-of-dreams",7,56,["consciousness the conditions of dreaming"]]]},{name:"Dream Journals",refs:[["lang-book-of-dreams-and-ghosts",1,29,["recording the dream","dream was recorded"]],["arnold-forster-studies-in-dreams",5,7,["record the dream","dream-recorder"]],["arnold-forster-studies-in-dreams",5,12,["record of a long dream","dream record"]],["ellis-world-of-dreams",1,17,["dream as I have recorded"]],["ellis-world-of-dreams",8,2,["Records of this Type of Dream"]],["hamilton-incubation",3,6,["recorded the dreams"]],["lang-book-of-dreams-and-ghosts",2,1,["Dreams of unrecorded"]]]},{name:"Dream Temples",refs:[["hamilton-incubation",1,22,["Incubation","sleep in an Asklepieion. The temples","temple-sleep"]],["hamilton-incubation",1,5,["Incubation","temple, or the appointed sleeping"]],["bulfinch-age-of-fable",34,85,["sleeping in the temple"]],["olcott-sun-lore-of-all-ages",6,15,["sleep in his temples"]],["ribot-psychology-of-attention",3,70,["incubation"]]]},{name:"Folklore of Sleep",refs:[["hamilton-incubation",1,3,["sleep the soul"]],["ellis-world-of-dreams",8,45,["sleep the soul"]],["clodd-myths-and-dreams",21,4,["sleep only in the length of time that the spirit"]],["clodd-myths-and-dreams",19,7,["sleeper lest the soul"]],["mace-history-of-a-mouthful-of-bread",13,22,["sleeps a soul"]]]}],"growing-crafts":[{name:"Gardening",refs:[["earle-home-life-in-colonial-days",17,52,["gardening","gardening"]],["earle-home-life-in-colonial-days",17,34,["gardening","gardening"]],["matthews-mazes-and-labyrinths",13,13,["Gardening","Gardening"]],["matthews-mazes-and-labyrinths",13,19,["Gardening","Gardening"]],["lethaby-architecture-mysticism-and-myth",8,8,["gardening","gardening"]],["wilson-agriculture-of-the-hidatsa",5,91,["garden"]],["wilson-agriculture-of-the-hidatsa",14,9,["garden"]],["bulfinch-age-of-fable",10,4,["gardening","gardening"]],["lethaby-architecture-mysticism-and-myth",5,5,["garden"]],["bulfinch-age-of-fable",26,46,["Garden"]]]},{name:"Heritage Gardening",refs:[["wilson-agriculture-of-the-hidatsa",14,9,["vegetable garden"]],["wilson-agriculture-of-the-hidatsa",6,17,["planting"]],["earle-home-life-in-colonial-days",6,12,["planting"]],["earle-home-life-in-colonial-days",6,28,["plantings"]],["matthews-mazes-and-labyrinths",13,7,["planting"]],["stein-sand-buried-ruins-of-khotan",15,9,["cultivation"]],["lockyer-dawn-of-astronomy",1,2,["cultivation"]],["stein-sand-buried-ruins-of-khotan",11,27,["cultivation"]],["lockyer-dawn-of-astronomy",35,18,["cultivation"]]]},{name:"Seed Saving",refs:[["wilson-agriculture-of-the-hidatsa",5,340,["Seed corn"]],["wilson-agriculture-of-the-hidatsa",5,570,["seed corn"]]]},{name:"Permaculture",refs:[["wilson-agriculture-of-the-hidatsa",12,53,["manure"]],["wilson-agriculture-of-the-hidatsa",12,52,["manure"]],["earle-home-life-in-colonial-days",6,26,["maize"]],["earle-home-life-in-colonial-days",6,47,["maize"]],["layard-discoveries-at-nineveh",13,6,["manure"]],["matthews-mazes-and-labyrinths",15,87,["Maize"]],["stein-sand-buried-ruins-of-khotan",32,14,["soil","maize"]],["stein-sand-buried-ruins-of-khotan",30,7,["manure"]],["layard-discoveries-at-nineveh",14,12,["soil"]]]},{name:"Herbs",refs:[["earle-home-life-in-colonial-days",17,39,["Herbs"]],["earle-home-life-in-colonial-days",17,43,["herbs"]],["lang-book-of-dreams-and-ghosts",1,39,["Herbert"]],["hamilton-incubation",3,39,["herbs"]],["hulme-symbolism-in-christian-art",4,133,["Herbert"]],["mackay-extraordinary-popular-delusions",6,105,["herb"]],["mackay-extraordinary-popular-delusions",6,124,["herb"]],["hamilton-incubation",2,79,["herb"]],["hulme-symbolism-in-christian-art",1,81,["herbs"]]]}],"body-food":[{name:"Fasting Traditions & Research",refs:[["hamilton-incubation",6,16,["Fasting","abstinence"]],["hamilton-incubation",7,10,["fasting"]],["clodd-myths-and-dreams",27,4,["fasting"]],["clodd-myths-and-dreams",27,3,["fasting","abstinence"]],["bulfinch-age-of-fable",37,43,["abstinence"]],["mace-history-of-a-mouthful-of-bread",35,23,["fasting"]],["lang-historical-mysteries",12,30,["abstinence"]]]},{name:"Nutrition",refs:[["mace-history-of-a-mouthful-of-bread",27,41,["nutrition","nourishment"]],["mace-history-of-a-mouthful-of-bread",13,19,["NUTRITION"]],["bulfinch-age-of-fable",38,6,["nourishment"]],["ribot-psychology-of-attention",4,7,["nutrition"]],["earle-home-life-in-colonial-days",6,38,["nourishment"]],["lethaby-architecture-mysticism-and-myth",12,13,["nourishment"]],["ribot-psychology-of-attention",3,38,["nutrition"]],["lethaby-architecture-mysticism-and-myth",13,15,["nourishment"]]]},{name:"Fermentation",refs:[["brewster-letters-on-natural-magic",18,3,["fermentation"]],["waite-real-history-of-the-rosicrucians",17,23,["Fermented"]],["vitruvius-ten-books-on-architecture",55,7,["fermentation"]],["earle-home-life-in-colonial-days",7,32,["fermentation"]],["layard-discoveries-at-nineveh",3,57,["ferment"]],["waite-real-history-of-the-rosicrucians",2,13,["ferment"]]]},{name:"Traditional Food Preservation",refs:[["wilson-agriculture-of-the-hidatsa",5,280,["dried meat"]],["wilson-agriculture-of-the-hidatsa",5,255,["drying corn"]],["earle-home-life-in-colonial-days",5,40,["salting"]]]},{name:"Sleep & Rest",refs:[["mace-history-of-a-mouthful-of-bread",20,41,["sleep"]],["wilson-agriculture-of-the-hidatsa",5,94,["resting"]],["layard-discoveries-at-nineveh",8,14,["sleep","resting"]],["layard-discoveries-at-nineveh",8,49,["resting"]],["wilson-agriculture-of-the-hidatsa",5,96,["resting"]],["earle-home-life-in-colonial-days",3,14,["resting"]],["hulme-symbolism-in-christian-art",11,1,["resting"]],["mace-history-of-a-mouthful-of-bread",11,10,["sleep"]],["earle-home-life-in-colonial-days",1,17,["resting"]],["hulme-symbolism-in-christian-art",4,4,["resting"]]]}],"personal-growth":[{name:"Habits",refs:[["ribot-psychology-of-attention",2,14,["habit"]],["brewster-letters-on-natural-magic",18,82,["habitually"]],["waite-real-history-of-the-rosicrucians",4,30,["habit"]],["waite-real-history-of-the-rosicrucians",10,40,["habitare"]],["lang-book-of-dreams-and-ghosts",5,30,["habit"]],["hamilton-incubation",3,94,["habitual"]],["lang-book-of-dreams-and-ghosts",14,42,["habits"]],["ribot-psychology-of-attention",2,26,["habit"]],["brewster-letters-on-natural-magic",8,2,["habitually"]],["hamilton-incubation",15,26,["habitually"]]]},{name:"Self-Knowledge",refs:[["mace-history-of-a-mouthful-of-bread",6,9,["self-knowledge"]],["arnold-forster-studies-in-dreams",0,7,["self-conscious"]],["brewster-letters-on-natural-magic",5,14,["self-knowledge"]],["arnold-forster-studies-in-dreams",0,4,["self-consciousness"]]]},{name:"Psychology",refs:[["ribot-psychology-of-attention",1,5,["psychologists"]],["ellis-world-of-dreams",9,101,["psychologist"]],["ribot-psychology-of-attention",1,15,["Psychology"]],["ellis-world-of-dreams",7,92,["Psychologie"]],["arnold-forster-studies-in-dreams",0,16,["psychology"]],["lang-book-of-dreams-and-ghosts",5,20,["psychologist"]],["arnold-forster-studies-in-dreams",7,10,["psychology"]],["lang-book-of-dreams-and-ghosts",1,74,["psychology"]],["clodd-myths-and-dreams",26,7,["psychologist"]],["clodd-myths-and-dreams",26,4,["psychology"]]]},{name:"Philosophy",refs:[["waite-real-history-of-the-rosicrucians",2,13,["Philosophers"]],["waite-real-history-of-the-rosicrucians",12,69,["philosophy"]],["vitruvius-ten-books-on-architecture",2,11,["philosophy"]],["lang-book-of-dreams-and-ghosts",14,22,["philosophised"]],["bulfinch-age-of-fable",17,32,["Philosophy"]],["mackay-extraordinary-popular-delusions",4,33,["philosophy"]],["mackay-extraordinary-popular-delusions",7,50,["philosopher"]],["lang-book-of-dreams-and-ghosts",5,30,["philosophy"]],["bulfinch-age-of-fable",0,12,["philosopher"]],["vitruvius-ten-books-on-architecture",49,3,["philosopher"]]]},{name:"Journaling",refs:[["lang-historical-mysteries",12,9,["diary","journal"]],["ditchfield-vanishing-england",3,83,["Diary"]],["bulfinch-age-of-fable",30,30,["Diary"]],["lang-historical-mysteries",9,29,["journal"]],["ditchfield-vanishing-england",9,46,["Journal"]],["ribot-psychology-of-attention",1,15,["Journal"]],["earle-home-life-in-colonial-days",11,6,["diary"]],["earle-home-life-in-colonial-days",11,65,["diary"]]]}],"symbols-myth":[{name:"Symbols & Signs",refs:[["hulme-symbolism-in-christian-art",7,8,["symbol","emblem"]],["hulme-symbolism-in-christian-art",9,44,["symbol","emblem"]],["olcott-sun-lore-of-all-ages",12,26,["symbol","emblematic"]],["olcott-sun-lore-of-all-ages",12,47,["symbolism","emblems"]],["bulfinch-age-of-fable",13,57,["emblem"]],["waite-real-history-of-the-rosicrucians",1,18,["symbolism","emblem"]],["matthews-mazes-and-labyrinths",22,28,["symbolism","emblems"]],["waite-real-history-of-the-rosicrucians",9,53,["symbol","emblem"]],["bulfinch-age-of-fable",34,72,["symbol"]],["matthews-mazes-and-labyrinths",6,28,["emblem"]]]},{name:"Scripture & Apocrypha",refs:[["hulme-symbolism-in-christian-art",6,27,["apocryphal","Scripture"]],["hulme-symbolism-in-christian-art",7,59,["Scripture"]],["bulfinch-age-of-fable",37,33,["scripture"]],["bulfinch-age-of-fable",2,2,["Scripture"]],["clodd-myths-and-dreams",8,10,["Apocryphal"]],["mackay-extraordinary-popular-delusions",6,57,["Scriptures"]],["waite-real-history-of-the-rosicrucians",6,229,["Scripture"]],["waite-real-history-of-the-rosicrucians",1,24,["Scriptures"]],["clodd-myths-and-dreams",8,12,["Scripture"]],["mackay-extraordinary-popular-delusions",6,13,["Scriptures"]]]},{name:"Mythology",refs:[["bulfinch-age-of-fable",35,92,["mythological"]],["bulfinch-age-of-fable",0,9,["mythological"]],["hulme-symbolism-in-christian-art",8,59,["mythology"]],["lockyer-dawn-of-astronomy",36,4,["mythology"]],["olcott-sun-lore-of-all-ages",3,20,["mythology"]],["lethaby-architecture-mysticism-and-myth",1,9,["mythology"]],["lockyer-dawn-of-astronomy",0,10,["mythology"]],["lethaby-architecture-mysticism-and-myth",3,5,["mythology"]],["olcott-sun-lore-of-all-ages",9,38,["Mythology"]],["hulme-symbolism-in-christian-art",5,1,["Mythology"]]]},{name:"Grimoires & Esoterica",refs:[["bulfinch-age-of-fable",26,28,["Occultation"]],["waite-real-history-of-the-rosicrucians",10,27,["esoteric"]],["waite-real-history-of-the-rosicrucians",17,90,["occultism"]],["lockyer-dawn-of-astronomy",21,63,["esoterically"]],["lethaby-architecture-mysticism-and-myth",0,1,["esoteric"]],["lockyer-dawn-of-astronomy",38,4,["esoteric"]],["lang-historical-mysteries",10,55,["occult"]],["lethaby-architecture-mysticism-and-myth",1,8,["Esoteric"]]]},{name:"Alchemy",refs:[["waite-real-history-of-the-rosicrucians",9,18,["Alchemy","Alchemists"]],["waite-real-history-of-the-rosicrucians",7,1,["ALCHEMY"]],["matthews-mazes-and-labyrinths",12,16,["alchemists"]],["brewster-letters-on-natural-magic",17,1,["alchemy"]],["hulme-symbolism-in-christian-art",1,21,["alchemists"]],["brewster-letters-on-natural-magic",17,5,["alchemist"]],["matthews-mazes-and-labyrinths",22,18,["alchemist"]],["lang-historical-mysteries",12,37,["alchemy"]]]}],"power-society":[{name:"Money Systems",refs:[["mackay-extraordinary-popular-delusions",1,38,["currency","paper money"]],["lang-book-of-dreams-and-ghosts",4,44,["bank notes"]],["mackay-extraordinary-popular-delusions",1,44,["paper money"]],["hulme-symbolism-in-christian-art",8,47,["coinage"]],["hulme-symbolism-in-christian-art",10,83,["coinage"]],["lethaby-architecture-mysticism-and-myth",3,59,["coinage"]],["bulfinch-age-of-fable",36,3,["currency"]]]},{name:"Propaganda",refs:[["lang-book-of-dreams-and-ghosts",11,43,["public opinion"]],["waite-real-history-of-the-rosicrucians",15,8,["Public opinion"]],["mackay-extraordinary-popular-delusions",6,46,["public opinion"]],["lang-historical-mysteries",5,45,["public opinion"]],["mackay-extraordinary-popular-delusions",7,30,["public opinion"]],["ditchfield-vanishing-england",18,7,["public opinion"]],["lang-historical-mysteries",5,8,["public opinion"]],["ditchfield-vanishing-england",5,32,["public opinion"]],["waite-real-history-of-the-rosicrucians",10,31,["propaganda"]]]},{name:"Mind & Control",refs:[["lang-book-of-dreams-and-ghosts",2,9,["hypnotism","mesmerism"]],["mackay-extraordinary-popular-delusions",7,62,["Mesmer"]],["mackay-extraordinary-popular-delusions",7,88,["Mesmer"]],["brewster-letters-on-natural-magic",4,7,["Mesmerism"]],["brewster-letters-on-natural-magic",5,4,["Mesmerists"]],["lang-book-of-dreams-and-ghosts",1,6,["hypnotiser"]],["bulfinch-age-of-fable",34,89,["Mesmerism"]],["lang-historical-mysteries",6,20,["hypnotic","Mesmer"]],["lang-historical-mysteries",12,17,["hypnotism","Mesmer"]],["bulfinch-age-of-fable",34,85,["Mesmerism"]]]},{name:"Media",refs:[["mackay-extraordinary-popular-delusions",2,168,["newspapers"]],["mackay-extraordinary-popular-delusions",8,34,["newspapers"]],["bulfinch-age-of-fable",34,63,["newspapers"]],["lang-book-of-dreams-and-ghosts",2,60,["newspapers"]],["mace-history-of-a-mouthful-of-bread",20,56,["newspapers"]],["hulme-cryptography",2,20,["newspapers"]],["hulme-cryptography",0,19,["newspaper"]],["lang-book-of-dreams-and-ghosts",11,44,["newspapers"]],["mace-history-of-a-mouthful-of-bread",28,22,["newspapers"]]]},{name:"Political Thought",refs:[["mackay-extraordinary-popular-delusions",2,165,["government"]],["mackay-extraordinary-popular-delusions",8,32,["political"]],["hulme-symbolism-in-christian-art",1,100,["politically"]],["stein-sand-buried-ruins-of-khotan",27,21,["political","Government"]],["stein-sand-buried-ruins-of-khotan",10,17,["Political","Government"]],["waite-real-history-of-the-rosicrucians",17,17,["government"]],["lang-historical-mysteries",2,16,["political"]],["lang-historical-mysteries",11,9,["political","government"]],["hulme-symbolism-in-christian-art",1,101,["political"]],["waite-real-history-of-the-rosicrucians",0,1,["political"]]]}]};var Fu=`/* The reading room's own parts on archive.html: the Read tab, the stars and the Collection tab, the in-site book viewer (site/book-view.mjs), the reader's card, quote cards, and the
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
`;ui();var je=(n,e,t)=>Object.assign(document.createElement(n),{textContent:e??"",className:t||""}),Ct=(n,e)=>Object.assign(je("button",n),{type:"button",onclick:e}),yc=()=>new Promise(n=>setTimeout(n,0)),_c=n=>n.toLowerCase().match(/[\p{L}]{5,}/gu)||[],as=(n,e,t)=>sa(n,e,t,n.chapters[e].b[t][1],pn(n.chapters[e],t)),Ou=n=>[n.slug,n.c,n.b].join("/"),zu=n=>"https://archive.org/details/"+encodeURIComponent(n.scan),wc=n=>"\u201C"+n.text+`\u201D
`+dh(n)+`
`+ch(n)+(n.scan?`
`+zu(n):"");function Ia(n,e,t,i){let r=je("select");r.setAttribute("aria-label",i);for(let[s,a]of n)r.add(new Option(a,s));return r.value=e,r.onchange=()=>t(r.value),r}function Bu(n,e=[]){let t=je("blockquote"),i=e.filter(Boolean).map(a=>a.toLowerCase()),r=n.text.toLowerCase(),s=0;for(;s<r.length;){let a=-1,o=0;for(let l of i){let c=r.indexOf(l,s);c>=0&&(a<0||c<a)&&(a=c,o=l.length)}if(a<0)break;t.append(n.text.slice(s,a),je("mark",n.text.slice(a,a+o))),s=a+o}return t.append(n.text.slice(s)),t}function Vu(n,e){let t=je("section");t.id="research",n.before(t);let i,r="Search",s=je("div",null,"rs-trail");t.append(s);let a=je("div",null,"rs-row"),o=je("div",null,"rs-tabs"),l=je("div"),c=je("div",null,"rs-message");c.setAttribute("role","status"),a.append(je("h2","Research"),o),t.append(a,l,c);let d,u=!1,h="Search",p=0,x=[],v=[],f="",m="",y=[],k="",A=null,M=0,S=je("input");S.type="search",S.placeholder="Search inside 24 books \xB7 \u201Cexact phrase\u201D",S.setAttribute("aria-label","Full text search");let g=je("form",null,"rs-row"),_=je("button","Search");g.append(S,_);let L=je("div"),C=q=>{c.textContent=q,clearTimeout(d),d=setTimeout(()=>c.textContent="",3500)},B=()=>t.scrollIntoView({block:"start"}),W=["Search","Discover","Compare","Projects"];function F(){a.querySelector("h2").textContent=h==="Topic"?i.name:h==="Projects"?"My library":A&&h==="Search"?"Connections":h;for(let[q,te]of[...o.children].entries())te.hidden=q!==2||!x.length||h==="Compare",te.textContent=W[q]+(q===2&&x.length?" \xB7 "+x.length:""),te.setAttribute("aria-pressed",String(h===W[q]))}for(let q of W)o.append(Ct(q,()=>Y(q)));function Y(q){c.textContent="",q==="Compare"&&h!=="Compare"&&(r=h),h=q;let te=++p;if(F(),l.replaceChildren(),s.replaceChildren(),q==="Topic"?(s.append(Ct("\u2190 "+i.subject,i.back),Ct("On the shelf \u2197",i.shelf)),Ce(te)):q==="Compare"?s.append(Ct("\u2190 "+(r==="Topic"?i.name:r),()=>{Y(r),B()}),Ct("Clear comparison",()=>{x=[],Y(r),B()})):q==="Discover"&&s.append(Ct("\u2190 Tree",e.home)),h==="Search"){if(l.append(g,L),u){g.requestSubmit();return}if(A){Z(A);return}f&&!A&&I(),!f&&!A&&L.replaceChildren(je("small","567 chapters \xB7 Quotation marks match a phrase. PDFs are excluded."))}h==="Discover"&&de(te),h==="Compare"&&be(te),h==="Projects"&&ee()}function K(q,te=[],xe=!1){let oe=je("div",null,"rs-tools");if(oe.append(Ct("Read",()=>hr(q.slug,q.c,q.b,{find:te[0]||""}))),xe||oe.append(Ct("Connections",()=>Z(q))),h!=="Compare"&&oe.append(Ct("Compare",()=>{if(x.some(ge=>ge&&Ou(q)===Ou(ge))){Y("Compare"),B();return}x.length===2&&x.pop(),x.push(q),F(),x.length===2?(Y("Compare"),B()):C("First passage selected. Choose another passage or open Compare.")})),h!=="Projects"&&oe.append(Ct("Save",()=>C(aa(q)))),oe.append(Ct("Copy citation",async()=>{try{await navigator.clipboard.writeText(wc(q)),C("Quotation and citation copied")}catch{let ge=je("textarea");ge.value=wc(q),ge.setAttribute("aria-label","Quotation and citation"),oe.after(ge),ge.select()}})),q.scan){let ge=je("a","Scan \u2197");ge.href=zu(q),ge.target="_blank",ge.rel="noopener",oe.append(ge)}return oe}function O(q,te=[],xe=!1){let oe=je("article",null,"rs-card");oe.append(je("small",[q.author,q.year].filter(Boolean).join(" \xB7 ")),je("h3",q.title),je("small","Ch. "+(q.c+1)+" \xB7 Block "+(q.b+1)+(q.page?" \xB7 p. "+q.page:"")+" \xB7 "+q.heading));let ge=Bu(q,te);if(oe.append(ge),!xe&&q.text.length>620){let he=Math.max(0,q.text.toLowerCase().indexOf((te[0]||"").toLowerCase())),se=Math.max(0,he-180),fe=se+540,pe=Bu({text:(se?"\u2026":"")+q.text.slice(se,fe)+(fe<q.text.length?"\u2026":"")},te);ge.replaceWith(pe);let le=Ct("Full paragraph",()=>{pe.replaceWith(ge),le.remove()});oe.append(le)}return oe.append(K(q,te,xe)),oe}g.onsubmit=async q=>{q.preventDefault();let te=S.value.trim().replace(/[“”]/g,'"');if(te.replaceAll('"',"").length<2){C("Enter at least two letters");return}let xe=++p;u=!0,f=te,m="",v=[],A=null,M=0,F();let oe=je("p","Searching\u2026");L.replaceChildren(oe);try{let ge=await fi();for(let[he,se]of ge.entries()){if(xe!==p)return;try{let fe=await _n(se.slug),pe=ha(fe,te,1/0);if(xe!==p)return;pe.length&&v.push({d:fe,found:pe})}catch{M++}oe.textContent=he+1+" / "+ge.length+" books",await yc()}xe===p&&(u=!1,I())}catch{u=!1,oe.textContent="Index unavailable. Retry search."}};function I(){let q=f.startsWith('"')?[f.replaceAll('"',"")]:f.split(/\s+/).filter(le=>le.length>1),te=je("div",null,"rs-row"),xe=je("div",null,"rs-grid"),oe=v.filter(le=>!m||le.d.slug===m),ge=oe.reduce((le,Ie)=>le+Ie.found.length,0);te.append(je("small",ge+" matching paragraphs \xB7 "+oe.length+" books"+(M?" \xB7 "+M+" unavailable":"")+" \xB7 "+f)),v.length&&te.append(Ia([["","All books"],...v.map(({d:le,found:Ie})=>[le.slug,le.title+" ("+Ie.length+")"])],m,le=>{m=le,I()},"Filter by book")),L.replaceChildren(te,xe);let he=0,se=0,fe=0,pe=Ct("More passages",()=>{for(let le=Math.min(ge,fe+8);fe<le;){let{d:Ie,found:_e}=oe[se],ke=_e[he];ke&&(xe.append(O(as(Ie,ke.c,ke.b),q)),fe++),++se===oe.length&&(he++,se=0)}pe.hidden=fe===ge});L.append(pe),pe.click()}let $=null,V=0;async function Z(q){let te=h;s.replaceChildren(),u=!1,h="Search",F();let xe=++p,oe=je("div",null,"rs-grid"),ge=je("p","Comparing passages\u2026"),he=Ct("\u2190 Back",()=>{A=null,L.replaceChildren(),f&&I(),Y(te)});A=q,F(),l.replaceChildren(g,L),L.replaceChildren(he,ge,oe),B();try{let se=[];for(let _e of await fi()){if(xe!==p)return;se.push(await _n(_e.slug))}if(!$){let _e=new Map,ke=0;for(let Te of se){for(let re of Te.chapters)for(let[ye,Q]of re.b)if(ye==="p"){ke++;for(let ve of new Set(_c(Q)))_e.set(ve,(_e.get(ve)||0)+1)}if(await yc(),xe!==p)return}V=ke,$=_e}let fe=new Map;for(let _e of _c(q.text))$.get(_e)>1&&$.get(_e)<V*.05&&fe.set(_e,(fe.get(_e)||0)+1);let pe=[...fe].map(([_e,ke])=>[_e,Math.log(V/$.get(_e))*(1+Math.log(ke))]).sort((_e,ke)=>ke[1]-_e[1]).slice(0,32),le=new Map(pe),Ie=[];for(let _e of se){if(xe!==p)return;if(_e.slug===q.slug)continue;let ke=0,Te;_e.chapters.forEach((re,ye)=>re.b.forEach(([Q,ve],Ee)=>{if(Q!=="p"||ve.length<70)return;let R=[...new Set(_c(ve).filter(qe=>le.has(qe)))];if(!R.length||R.length===1&&$.get(R[0])>V*.002)return;let He=R.reduce((qe,We)=>qe+le.get(We),0)/Math.pow(160+ve.length,.28);He>ke&&(ke=He,Te={score:He,x:as(_e,ye,Ee),shared:R})})),Te&&Ie.push(Te),await yc()}if(xe!==p)return;ge.textContent="Shared terms \xB7 "+Ie.length+" other books",oe.append(O(q,pe.map(_e=>_e[0])));for(let _e of Ie.sort((ke,Te)=>Te.score-ke.score)){let ke=O(_e.x,_e.shared);ke.prepend(je("strong",_e.shared.join(" \xB7 "))),oe.append(ke)}}catch{ge.textContent="Comparison unavailable. Retry from a passage."}}async function de(q){let te=je("div",null,"rs-row"),xe=je("div",null,"rs-grid");te.append(je("small","Original passages \xB7 Different subjects and publication years"),Ct("Another selection",()=>{y=[],Y("Discover")})),l.append(te,xe);try{if(!y.length){let oe=(await fi()).filter(fe=>fe.slug!==k),ge=[],he=new Set,se=new Set;for(;oe.length&&ge.length<3;){let fe=ge.length===1?oe.filter(Te=>!he.has(Te.area)&&Number(Te.year)<=1900!=Number(ge[0].year)<=1900):[],pe=fe.length?fe:oe,le=pe[Math.floor(Math.random()*pe.length)];if(oe.splice(oe.indexOf(le),1),he.has(le.area)||se.has(le.year))continue;let Ie=await _n(le.slug);if(q!==p)return;let _e,ke=0;Ie.chapters.forEach((Te,re)=>Te.b.forEach(([ye,Q],ve)=>{ye==="p"&&Q.length>170&&Q.length<560&&/^[“‘A-Z]/.test(Q)&&/[.!?”]$/.test(Q)&&Math.random()<1/++ke&&(_e=as(Ie,re,ve))})),_e&&(he.add(le.area),se.add(le.year),ge.push({..._e,area:le.area}))}y=ge.sort((fe,pe)=>fe.year-pe.year),k=y[0]?.slug}for(let oe of y){let ge=O(oe);ge.prepend(je("strong",oe.area)),xe.append(ge)}}catch{xe.textContent="Books unavailable. Retry selection."}}async function be(q){let te=je("div",null,"rs-columns");l.append(te);try{let xe=await fi();for(let oe=0;oe<2;oe++){if(q!==p)return;let ge=je("section",null,"rs-col");te.append(ge);let he=async(ke,Te=0,re=0)=>{let ye=await _n(ke);if(q===p){for(;re<ye.chapters[Te].b.length&&ye.chapters[Te].b[re][0]!=="p";)re++;if(re>=ye.chapters[Te].b.length){C("No text in this chapter");return}x[Math.min(oe,x.length)]=as(ye,Te,re),Y("Compare")}},se=x[oe];if(ge.append(Ia([["","Choose a book"],...xe.map(ke=>[ke.slug,ke.title+" \xB7 "+ke.year])],se?.slug||"",ke=>{ke?he(ke):(x.splice(oe,1),Y("Compare"))},"Book "+(oe+1))),!se)continue;let fe=await _n(se.slug);if(q!==p)return;let pe=fe.chapters[se.c],le=pe.b.flatMap(([ke],Te)=>ke==="p"?[Te]:[]),Ie=le.indexOf(se.b);ge.append(Ia(fe.chapters.map((ke,Te)=>[Te,Te+1+". "+ke.t]),se.c,ke=>he(se.slug,+ke),"Chapter "+(oe+1)));let _e=je("div",null,"rs-row");for(let ke of[-1,1]){let Te=Ct(ke<0?"\u2190 Previous":"Next \u2192",()=>he(se.slug,se.c,le[Ie+ke]));Te.disabled=le[Ie+ke]==null,_e.append(Te)}ge.append(_e,O(se,[],!0))}}catch{C("Book unavailable")}}async function Ce(q){let te=je("div",null,"rs-shelf"),xe=je("div",null,"rs-grid");if(l.append(te),i.pdf){let ge=je("a",i.pdf.title+" \xB7 PDF \u2197","rs-pdf");ge.href=i.pdf.url,ge.target="_blank",ge.rel="noopener",te.append(ge)}if(!i.refs.length)return;let oe=je("small","Loading passages\u2026");l.append(oe,xe);try{let ge=await fi(),he=[...new Set(i.refs.map(pe=>pe[0]))],se=await Promise.all(he.map(pe=>_n(pe)));if(q!==p)return;for(let pe of se){let le=ge.find(Te=>Te.slug===pe.slug),Ie=je("div"),_e=Ct("",()=>hr(pe.slug));_e.append(tr({...le,cover:null}),je("b",pe.title),je("small",pe.author+" \xB7 "+pe.year));let ke=Ct(e.favorite(le)?"Saved \u2713":"Save book",()=>{ke.textContent=e.star(le)?"Saved \u2713":"Save book"});Ie.append(_e,ke),te.append(Ie)}oe.textContent="Related passages \xB7 Matched terms highlighted";let fe=!1;for(let[pe,le,Ie,_e]of i.refs){let ke=se.find(re=>re.slug===pe);if(ke.chapters[le]?.b[Ie]?.[0]!=="p")continue;let Te=O(as(ke,le,Ie),_e);if(!fe){let re=ke.pics?.find(ye=>ye.c===le&&ye.cap&&ye.src);if(re){let ye=je("figure"),Q=je("img"),ve=je("a");ve.href=re.big||re.src,ve.target="_blank",ve.rel="noopener",Q.alt=re.cap,Q.loading="lazy",Q.src=window.koPlates?.[re.src]||re.src,Q.onerror=()=>ye.remove(),ve.append(Q),ye.append(ve,je("figcaption",re.cap+" \xB7 Ch. "+(le+1))),Te.querySelector("blockquote").before(ye),fe=!0}}xe.append(Te)}}catch{oe.textContent="Passages unavailable.",oe.after(Ct("Retry",()=>Y("Topic")))}}function ee(){let q=er(),te=q.projects[q.current],xe=je("div",null,"rs-row"),oe=je("div",null,"rs-grid"),ge=()=>{Ol(q)||C("Storage unavailable. Changes could not be saved.")},he=je("input");he.placeholder="Project name",he.maxLength=80,he.setAttribute("aria-label","Project name"),xe.append(Ia(q.projects.map((fe,pe)=>[pe,fe.name]),q.current,fe=>{q.current=+fe,ge()},"Current project"),he,Ct("New project",()=>{if(!he.value.trim()){he.focus();return}q.current=q.projects.push({name:he.value.trim(),items:[]})-1,ge()}),Ct("Export text",()=>{let fe=je("a");fe.download=te.name+".txt",fe.href=URL.createObjectURL(new Blob([[te.name,...te.items.map(pe=>wc(pe)+`
`+pe.note)].join(`

`)],{type:"text/plain"})),fe.click(),setTimeout(()=>URL.revokeObjectURL(fe.href),2e3)})),l.replaceChildren(xe,je("small",te.items.length+" saved \xB7 This browser only \xB7 Save a passage or select text in a book and choose Project."),oe);let se=je("div",null,"rs-personal");for(let fe of e.personal()){let pe=je("div");pe.append(Ct((fe.chapter>=0?"Resume \xB7 Ch. "+(fe.chapter+1)+"  \u2014  ":"")+fe.name,fe.open),Ct(fe.saved?"Saved \u2713":"Save book",()=>{fe.star(),ee()})),se.append(pe)}se.children.length||se.append(je("small","Saved books and reading history appear here.")),l.prepend(se,je("h3","Projects")),te.items.forEach((fe,pe)=>{let le=O(fe),Ie=je("textarea");Ie.value=fe.note,Ie.placeholder="Private note",Ie.setAttribute("aria-label","Note on "+fe.title),Ie.oninput=()=>{fe.note=Ie.value;try{localStorage.setItem("btr-research-v1",JSON.stringify(q))}catch{C("Note could not be stored")}};let _e=Ct("Remove",()=>{if(_e.textContent==="Remove"){_e.textContent="Confirm removal";return}te.items.splice(pe,1),ge()});le.append(Ie,_e),oe.append(le)})}return addEventListener("storage",q=>{q.key==="btr-research-v1"&&h==="Projects"&&ee()}),document.addEventListener("btr:research",()=>{h==="Projects"&&ee()}),document.addEventListener("btr:projects",e.projects),{root:t,show:Y,topic(q){i=q,A=null,Y("Topic")},search(){A=null,Y("Search"),S.focus({preventScroll:!0})}}}var Hu={"books/hulme-cryptography/":"https://archive.org/details/cryptographyorhi00hulmuoft","books/waite-real-history-of-the-rosicrucians/":"https://archive.org/details/realhistoryofros00waituoft","books/layard-discoveries-at-nineveh/":"https://archive.org/details/apopularaccount02layagoog","books/stein-sand-buried-ruins-of-khotan/":"https://archive.org/details/sandburiedruinso00steiuoft","books/lang-historical-mysteries/":"https://archive.org/details/historicalmyster00languoft","books/ditchfield-vanishing-england/":"https://archive.org/details/vanishingengland00ditcrich","books/brewster-letters-on-natural-magic/":"https://archive.org/details/lettersonnatural00brewuoft","books/vitruvius-ten-books-on-architecture/":"https://archive.org/details/vitruviustenbook00vitruoft","books/lockyer-dawn-of-astronomy/":"https://archive.org/details/dawnofastronomys00lockuoft","books/olcott-sun-lore-of-all-ages/":"https://archive.org/details/sunloreofallages00olco","books/lethaby-architecture-mysticism-and-myth/":"https://archive.org/details/cu31924008729349","books/matthews-mazes-and-labyrinths/":"https://archive.org/details/mazeslabyrinthsg1922matt","books/arnold-forster-studies-in-dreams/":"https://archive.org/details/studiesindreams00arno","books/clodd-myths-and-dreams/":"https://archive.org/details/mythsdreams00cloduoft","books/ellis-world-of-dreams/":"https://archive.org/details/worldofdreams1911elli","books/hamilton-incubation/":"https://archive.org/details/incubationorcure00hami","books/lang-book-of-dreams-and-ghosts/":"https://archive.org/details/bookofdreamsghos00languoft","books/ribot-psychology-of-attention/":"https://archive.org/details/psychologyofatte00ribo","books/earle-home-life-in-colonial-days/":"https://archive.org/details/homelifecolonial00earlrich","books/wilson-agriculture-of-the-hidatsa/":"https://archive.org/details/agricultureofhid00wils","books/mace-history-of-a-mouthful-of-bread/":"https://archive.org/details/historyofmouthfu00macrich","books/bulfinch-age-of-fable/":"https://archive.org/details/ageoffableorstor00bulf_0","books/hulme-symbolism-in-christian-art/":"https://archive.org/details/historyprinciple00hulmuoft","books/mackay-extraordinary-popular-delusions/":"https://archive.org/details/memoirsofextraor01mack"};var Mp=0,id=1,Tp=2;var Vs=1,Ap=2,Or=3,Ci=0,en=1,nn=2,Zi=0,Br=1,Hs=2,rd=3,sd=4,kp=5;var ji=100,Ep=101,Cp=102,Rp=103,Ip=104,Lp=200,Pp=201,Np=202,Dp=203,ad=204,od=205,Up=206,Fp=207,Op=208,Bp=209,zp=210,Vp=211,Hp=212,Gp=213,Wp=214,lo=0,co=1,ho=2,kr=3,uo=4,po=5,fo=6,mo=7,ld=0,qp=1,Xp=2,qn=0,cd=1,dd=2,hd=3,ud=4,pd=5,fd=6,md=7;var gd=300,oi=301,Ri=302,Gs=303,Ws=304,go=1e3,On=1001,xo=1002,Lt=1003,Vo=1004;var xd=1005;var Jt=1006,$p=1007;var Ji=1008;var rn=1009,bd=1010,vd=1011,zr=1012,Ho=1013,Cn=1014,hn=1015,Rn=1016,Go=1017,Wo=1018,Ki=1020,yd=35902,_d=35899,wd=1021,Sd=1022,In=1023,Vn=1026,Xn=1027,qo=1028,Xo=1029,Ii=1030,$o=1031;var Yo=1033,qs=33776,Xs=33777,$s=33778,Ys=33779,Zo=35840,jo=35841,Jo=35842,Ko=35843,Qo=36196,el=37492,tl=37496,nl=37488,il=37489,Zs=37490,rl=37491,sl=37808,al=37809,ol=37810,ll=37811,cl=37812,dl=37813,hl=37814,ul=37815,pl=37816,fl=37817,ml=37818,gl=37819,xl=37820,bl=37821,vl=36492,yl=36494,_l=36495,wl=36283,Sl=36284,js=36285,Ml=36286;var ms=2300,bo=2301,ao=2302,Yc=2303,Zc=2400,jc=2401,Jc=2402;var Yp=3200;var Tl=0,Zp=1,li="",jt="srgb",gs="srgb-linear",xs="linear",_t="srgb";var oo=7680;var jp=519,Jp=512,Kp=513,Qp=514,Md=515,ef=516,tf=517,Td=518,Ad=519,nf=35044;var kd="300 es",bn=2e3,Er=2001;function Ig(n){for(let e=n.length-1;e>=0;--e)if(n[e]>=65535)return!0;return!1}var Lg={Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float32Array,Float64Array};typeof Float16Array<"u"&&(Lg.Float16Array=Float16Array);function Pg(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function bs(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}function rf(){let n=bs("canvas");return n.style.display="block",n}var Gu={},Cr=null;function Ed(...n){let e="THREE."+n.shift();Cr?Cr("log",e,...n):console.log(e,...n)}function sf(n){let e=n[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=n[1];t&&t.isStackTrace?n[0]+=" "+t.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function et(...n){n=sf(n);let e="THREE."+n.shift();if(Cr)Cr("warn",e,...n);else{let t=n[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...n)}}function Qe(...n){n=sf(n);let e="THREE."+n.shift();if(Cr)Cr("error",e,...n);else{let t=n[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...n)}}function Bn(...n){let e=n.join(" ");e in Gu||(Gu[e]=!0,et(...n))}function af(n,e,t){return new Promise(function(i,r){function s(){switch(n.clientWaitSync(e,n.SYNC_FLUSH_COMMANDS_BIT,0)){case n.WAIT_FAILED:r();break;case n.TIMEOUT_EXPIRED:setTimeout(s,t);break;default:i()}}setTimeout(s,t)})}var of={[lo]:lo,[ho]:fo,[uo]:uo,[kr]:po,[co]:co,[fo]:ho,[mo]:mo,[po]:kr},Hn=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){let i=this._listeners;return i===void 0?!1:i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){let i=this._listeners;if(i===void 0)return;let r=i[e];if(r!==void 0){let s=r.indexOf(t);s!==-1&&r.splice(s,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let i=t[e.type];if(i!==void 0){e.target=this;let r=i.slice(0);for(let s=0,a=r.length;s<a;s++)r[s].call(this,e);e.target=null}}},Xt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],Wu=1234567,ps=Math.PI/180,Rr=180/Math.PI;function Vr(){let n=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Xt[n&255]+Xt[n>>8&255]+Xt[n>>16&255]+Xt[n>>24&255]+"-"+Xt[e&255]+Xt[e>>8&255]+"-"+Xt[e>>16&15|64]+Xt[e>>24&255]+"-"+Xt[t&63|128]+Xt[t>>8&255]+"-"+Xt[t>>16&255]+Xt[t>>24&255]+Xt[i&255]+Xt[i>>8&255]+Xt[i>>16&255]+Xt[i>>24&255]).toLowerCase()}function ct(n,e,t){return Math.max(e,Math.min(t,n))}function Cd(n,e){return(n%e+e)%e}function Ng(n,e,t,i,r){return i+(n-e)*(r-i)/(t-e)}function Dg(n,e,t){return n!==e?(t-n)/(e-n):0}function fs(n,e,t){return(1-t)*n+t*e}function Ug(n,e,t,i){return fs(n,e,1-Math.exp(-t*i))}function Fg(n,e=1){return e-Math.abs(Cd(n,e*2)-e)}function Og(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*(3-2*n))}function Bg(n,e,t){return n<=e?0:n>=t?1:(n=(n-e)/(t-e),n*n*n*(n*(n*6-15)+10))}function zg(n,e){return n+Math.floor(Math.random()*(e-n+1))}function Vg(n,e){return n+Math.random()*(e-n)}function Hg(n){return n*(.5-Math.random())}function Gg(n){n!==void 0&&(Wu=n);let e=Wu+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function Wg(n){return n*ps}function qg(n){return n*Rr}function Xg(n){return n>0&&Number.isInteger(n)&&2**Math.round(Math.log2(n))===n}function $g(n){return Math.pow(2,Math.ceil(Math.log2(n)))}function Js(n){return Math.pow(2,Math.floor(Math.log2(n)))}function Yg(n,e,t,i,r){let s=Math.cos,a=Math.sin,o=s(t/2),l=a(t/2),c=s((e+i)/2),d=a((e+i)/2),u=s((e-i)/2),h=a((e-i)/2),p=s((i-e)/2),x=a((i-e)/2);switch(r){case"XYX":n.set(o*d,l*u,l*h,o*c);break;case"YZY":n.set(l*h,o*d,l*u,o*c);break;case"ZXZ":n.set(l*u,l*h,o*d,o*c);break;case"XZX":n.set(o*d,l*x,l*p,o*c);break;case"YXY":n.set(l*p,o*d,l*x,o*c);break;case"ZYZ":n.set(l*x,l*p,o*d,o*c);break;default:et("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+r)}}function Rd(n){switch(n.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function lf(n,e){if(e.constructor===Float32Array||typeof Float16Array<"u"&&e.constructor===Float16Array)return n;let t=Rd(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(n/t,-1)}function cf(n,e){if(e.constructor===Float32Array||typeof Float16Array<"u"&&e.constructor===Float16Array)return n;let t=Rd(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(n*t)}var Al={DEG2RAD:ps,RAD2DEG:Rr,generateUUID:Vr,clamp:ct,euclideanModulo:Cd,mapLinear:Ng,inverseLerp:Dg,lerp:fs,damp:Ug,pingpong:Fg,smoothstep:Og,smootherstep:Bg,randInt:zg,randFloat:Vg,randFloatSpread:Hg,seededRandom:Gg,degToRad:Wg,radToDeg:qg,isPowerOfTwo:Xg,ceilPowerOfTwo:$g,floorPowerOfTwo:Js,setQuaternionFromProperEuler:Yg,normalize:cf,denormalize:lf},it=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,i=this.y,r=e.elements;return this.x=r[0]*t+r[3]*i+r[6],this.y=r[1]*t+r[4]*i+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ct(this.x,e.x,t.x),this.y=ct(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ct(this.x,e,t),this.y=ct(this.y,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ct(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(ct(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let i=Math.cos(t),r=Math.sin(t),s=this.x-e.x,a=this.y-e.y;return this.x=s*i-a*r+e.x,this.y=s*r+a*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Gn=class{constructor(e=0,t=0,i=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=r}static slerpFlat(e,t,i,r,s,a,o){let l=i[r+0],c=i[r+1],d=i[r+2],u=i[r+3],h=s[a+0],p=s[a+1],x=s[a+2],v=s[a+3];if(u!==v||l!==h||c!==p||d!==x){let f=l*h+c*p+d*x+u*v;f<0&&(h=-h,p=-p,x=-x,v=-v,f=-f);let m=1-o;if(f<.9995){let y=Math.acos(f),k=Math.sin(y);m=Math.sin(m*y)/k,o=Math.sin(o*y)/k,l=l*m+h*o,c=c*m+p*o,d=d*m+x*o,u=u*m+v*o}else{l=l*m+h*o,c=c*m+p*o,d=d*m+x*o,u=u*m+v*o;let y=1/Math.sqrt(l*l+c*c+d*d+u*u);l*=y,c*=y,d*=y,u*=y}}e[t]=l,e[t+1]=c,e[t+2]=d,e[t+3]=u}static multiplyQuaternionsFlat(e,t,i,r,s,a){let o=i[r],l=i[r+1],c=i[r+2],d=i[r+3],u=s[a],h=s[a+1],p=s[a+2],x=s[a+3];return e[t]=o*x+d*u+l*p-c*h,e[t+1]=l*x+d*h+c*u-o*p,e[t+2]=c*x+d*p+o*h-l*u,e[t+3]=d*x-o*u-l*h-c*p,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,r){return this._x=e,this._y=t,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let i=e._x,r=e._y,s=e._z,a=e._order,o=Math.cos,l=Math.sin,c=o(i/2),d=o(r/2),u=o(s/2),h=l(i/2),p=l(r/2),x=l(s/2);switch(a){case"XYZ":this._x=h*d*u+c*p*x,this._y=c*p*u-h*d*x,this._z=c*d*x+h*p*u,this._w=c*d*u-h*p*x;break;case"YXZ":this._x=h*d*u+c*p*x,this._y=c*p*u-h*d*x,this._z=c*d*x-h*p*u,this._w=c*d*u+h*p*x;break;case"ZXY":this._x=h*d*u-c*p*x,this._y=c*p*u+h*d*x,this._z=c*d*x+h*p*u,this._w=c*d*u-h*p*x;break;case"ZYX":this._x=h*d*u-c*p*x,this._y=c*p*u+h*d*x,this._z=c*d*x-h*p*u,this._w=c*d*u+h*p*x;break;case"YZX":this._x=h*d*u+c*p*x,this._y=c*p*u+h*d*x,this._z=c*d*x-h*p*u,this._w=c*d*u-h*p*x;break;case"XZY":this._x=h*d*u-c*p*x,this._y=c*p*u-h*d*x,this._z=c*d*x+h*p*u,this._w=c*d*u+h*p*x;break;default:et("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let i=t/2,r=Math.sin(i);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,i=t[0],r=t[4],s=t[8],a=t[1],o=t[5],l=t[9],c=t[2],d=t[6],u=t[10],h=i+o+u;if(h>0){let p=.5/Math.sqrt(h+1);this._w=.25/p,this._x=(d-l)*p,this._y=(s-c)*p,this._z=(a-r)*p}else if(i>o&&i>u){let p=2*Math.sqrt(1+i-o-u);this._w=(d-l)/p,this._x=.25*p,this._y=(r+a)/p,this._z=(s+c)/p}else if(o>u){let p=2*Math.sqrt(1+o-i-u);this._w=(s-c)/p,this._x=(r+a)/p,this._y=.25*p,this._z=(l+d)/p}else{let p=2*Math.sqrt(1+u-i-o);this._w=(a-r)/p,this._x=(s+c)/p,this._y=(l+d)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<1e-8?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ct(this.dot(e),-1,1)))}rotateTowards(e,t){let i=this.angleTo(e);if(i===0)return this;let r=Math.min(1,t/i);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let i=e._x,r=e._y,s=e._z,a=e._w,o=t._x,l=t._y,c=t._z,d=t._w;return this._x=i*d+a*o+r*c-s*l,this._y=r*d+a*l+s*o-i*c,this._z=s*d+a*c+i*l-r*o,this._w=a*d-i*o-r*l-s*c,this._onChangeCallback(),this}slerp(e,t){let i=e._x,r=e._y,s=e._z,a=e._w,o=this.dot(e);o<0&&(i=-i,r=-r,s=-s,a=-a,o=-o);let l=1-t;if(o<.9995){let c=Math.acos(o),d=Math.sin(c);l=Math.sin(l*c)/d,t=Math.sin(t*c)/d,this._x=this._x*l+i*t,this._y=this._y*l+r*t,this._z=this._z*l+s*t,this._w=this._w*l+a*t,this._onChangeCallback()}else this._x=this._x*l+i*t,this._y=this._y*l+r*t,this._z=this._z*l+s*t,this._w=this._w*l+a*t,this.normalize();return this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),s=Math.sqrt(i);return this.set(r*Math.sin(e),r*Math.cos(e),s*Math.sin(t),s*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},ie=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,i=0){this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(qu.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(qu.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,i=this.y,r=this.z,s=e.elements;return this.x=s[0]*t+s[3]*i+s[6]*r,this.y=s[1]*t+s[4]*i+s[7]*r,this.z=s[2]*t+s[5]*i+s[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,s=e.elements,a=1/(s[3]*t+s[7]*i+s[11]*r+s[15]);return this.x=(s[0]*t+s[4]*i+s[8]*r+s[12])*a,this.y=(s[1]*t+s[5]*i+s[9]*r+s[13])*a,this.z=(s[2]*t+s[6]*i+s[10]*r+s[14])*a,this}applyQuaternion(e){let t=this.x,i=this.y,r=this.z,s=e.x,a=e.y,o=e.z,l=e.w,c=2*(a*r-o*i),d=2*(o*t-s*r),u=2*(s*i-a*t);return this.x=t+l*c+a*u-o*d,this.y=i+l*d+o*c-s*u,this.z=r+l*u+s*d-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,i=this.y,r=this.z,s=e.elements;return this.x=s[0]*t+s[4]*i+s[8]*r,this.y=s[1]*t+s[5]*i+s[9]*r,this.z=s[2]*t+s[6]*i+s[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ct(this.x,e.x,t.x),this.y=ct(this.y,e.y,t.y),this.z=ct(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ct(this.x,e,t),this.y=ct(this.y,e,t),this.z=ct(this.z,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ct(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let i=e.x,r=e.y,s=e.z,a=t.x,o=t.y,l=t.z;return this.x=r*l-s*o,this.y=s*a-i*l,this.z=i*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return Sc.copy(this).projectOnVector(e),this.sub(Sc)}reflect(e){return this.sub(Sc.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(ct(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y,r=this.z-e.z;return t*t+i*i+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){let r=Math.sin(t)*e;return this.x=r*Math.sin(i),this.y=Math.cos(t)*e,this.z=r*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,i=Math.sqrt(1-t*t);return this.x=i*Math.cos(e),this.y=t,this.z=i*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Sc=new ie,qu=new Gn,rt=class{static{this.prototype.isMatrix3=!0}constructor(e,t,i,r,s,a,o,l,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,r,s,a,o,l,c)}set(e,t,i,r,s,a,o,l,c){let d=this.elements;return d[0]=e,d[1]=r,d[2]=o,d[3]=t,d[4]=s,d[5]=l,d[6]=i,d[7]=a,d[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,s=this.elements,a=i[0],o=i[3],l=i[6],c=i[1],d=i[4],u=i[7],h=i[2],p=i[5],x=i[8],v=r[0],f=r[3],m=r[6],y=r[1],k=r[4],A=r[7],M=r[2],S=r[5],g=r[8];return s[0]=a*v+o*y+l*M,s[3]=a*f+o*k+l*S,s[6]=a*m+o*A+l*g,s[1]=c*v+d*y+u*M,s[4]=c*f+d*k+u*S,s[7]=c*m+d*A+u*g,s[2]=h*v+p*y+x*M,s[5]=h*f+p*k+x*S,s[8]=h*m+p*A+x*g,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[1],r=e[2],s=e[3],a=e[4],o=e[5],l=e[6],c=e[7],d=e[8];return t*a*d-t*o*c-i*s*d+i*o*l+r*s*c-r*a*l}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],s=e[3],a=e[4],o=e[5],l=e[6],c=e[7],d=e[8],u=d*a-o*c,h=o*l-d*s,p=c*s-a*l,x=t*u+i*h+r*p;if(x===0)return this.set(0,0,0,0,0,0,0,0,0);let v=1/x;return e[0]=u*v,e[1]=(r*c-d*i)*v,e[2]=(o*i-r*a)*v,e[3]=h*v,e[4]=(d*t-r*l)*v,e[5]=(r*s-o*t)*v,e[6]=p*v,e[7]=(i*l-c*t)*v,e[8]=(a*t-i*s)*v,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,r,s,a,o){let l=Math.cos(s),c=Math.sin(s);return this.set(i*l,i*c,-i*(l*a+c*o)+a+e,-r*c,r*l,-r*(-c*a+l*o)+o+t,0,0,1),this}scale(e,t){return Bn("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Mc.makeScale(e,t)),this}rotate(e){return Bn("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Mc.makeRotation(-e)),this}translate(e,t){return Bn("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Mc.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<9;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}},Mc=new rt,Xu=new rt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),$u=new rt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Zg(){let n={enabled:!0,workingColorSpace:gs,spaces:{},convert:function(r,s,a){return this.enabled===!1||s===a||!s||!a||(this.spaces[s].transfer===_t&&(r.r=ti(r.r),r.g=ti(r.g),r.b=ti(r.b)),this.spaces[s].primaries!==this.spaces[a].primaries&&(r.applyMatrix3(this.spaces[s].toXYZ),r.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===_t&&(r.r=Ar(r.r),r.g=Ar(r.g),r.b=Ar(r.b))),r},workingToColorSpace:function(r,s){return this.convert(r,this.workingColorSpace,s)},colorSpaceToWorking:function(r,s){return this.convert(r,s,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===li?xs:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,s=this.workingColorSpace){return r.fromArray(this.spaces[s].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,s,a){return r.copy(this.spaces[a].fromXYZ).multiply(this.spaces[s].toXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[gs]:{primaries:e,whitePoint:i,transfer:xs,toXYZ:Xu,fromXYZ:$u,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:jt},outputColorSpaceConfig:{drawingBufferColorSpace:jt}},[jt]:{primaries:e,whitePoint:i,transfer:_t,toXYZ:Xu,fromXYZ:$u,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:jt}}}),n}var mt=Zg();function ti(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function Ar(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var ur,vo=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let i;if(e instanceof HTMLCanvasElement)i=e;else{ur===void 0&&(ur=bs("canvas")),ur.width=e.width,ur.height=e.height;let r=ur.getContext("2d");e instanceof ImageData?r.putImageData(e,0,0):r.drawImage(e,0,0,e.width,e.height),i=ur}return i.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=bs("canvas");t.width=e.width,t.height=e.height;let i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);let r=i.getImageData(0,0,e.width,e.height),s=r.data;for(let a=0;a<s.length;a++)s[a]=ti(s[a]/255)*255;return i.putImageData(r,0,0),t}else if(e.data){let t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(ti(t[i]/255)*255):t[i]=ti(t[i]);return{data:t,width:e.width,height:e.height}}else return et("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},jg=0,Ir=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:jg++}),this.uuid=Vr(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let s;if(Array.isArray(r)){s=[];for(let a=0,o=r.length;a<o;a++)r[a].isDataTexture?s.push(Tc(r[a].image)):s.push(Tc(r[a]))}else s=Tc(r);i.url=s}return t||(e.images[this.uuid]=i),i}};function Tc(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?vo.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(et("Texture: Unable to serialize Texture."),{})}var Jg=0,Ac=new ie,Kt=class n extends Hn{constructor(e=n.DEFAULT_IMAGE,t=n.DEFAULT_MAPPING,i=On,r=On,s=Jt,a=Ji,o=In,l=rn,c=n.DEFAULT_ANISOTROPY,d=li){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Jg++}),this.uuid=Vr(),this.name="",this.source=new Ir(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=s,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new it(0,0),this.repeat=new it(1,1),this.center=new it(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new rt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=d,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Ac).x}get height(){return this.source.getSize(Ac).y}get depth(){return this.source.getSize(Ac).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let i=e[t];if(i===void 0){et(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];if(r===void 0){et(`Texture.setValues(): property '${t}' does not exist.`);continue}r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[t]=i}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==gd)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case go:e.x=e.x-Math.floor(e.x);break;case On:e.x=e.x<0?0:1;break;case xo:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case go:e.y=e.y-Math.floor(e.y);break;case On:e.y=e.y<0?0:1;break;case xo:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};Kt.DEFAULT_IMAGE=null;Kt.DEFAULT_MAPPING=gd;Kt.DEFAULT_ANISOTROPY=1;var At=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,i=0,r=1){this.x=e,this.y=t,this.z=i,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,r){return this.x=e,this.y=t,this.z=i,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,i=this.y,r=this.z,s=this.w,a=e.elements;return this.x=a[0]*t+a[4]*i+a[8]*r+a[12]*s,this.y=a[1]*t+a[5]*i+a[9]*r+a[13]*s,this.z=a[2]*t+a[6]*i+a[10]*r+a[14]*s,this.w=a[3]*t+a[7]*i+a[11]*r+a[15]*s,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=ct(e.w,-1,1);this.w=2*Math.acos(t);let i=Math.sqrt(1-t*t);return i<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/i,this.y=e.y/i,this.z=e.z/i),this}setAxisAngleFromRotationMatrix(e){let t,i,r,s,l=e.elements,c=l[0],d=l[4],u=l[8],h=l[1],p=l[5],x=l[9],v=l[2],f=l[6],m=l[10];if(Math.abs(d-h)<.01&&Math.abs(u-v)<.01&&Math.abs(x-f)<.01){if(Math.abs(d+h)<.1&&Math.abs(u+v)<.1&&Math.abs(x+f)<.1&&Math.abs(c+p+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let k=(c+1)/2,A=(p+1)/2,M=(m+1)/2,S=(d+h)/4,g=(u+v)/4,_=(x+f)/4;return k>A&&k>M?k<.01?(i=0,r=.707106781,s=.707106781):(i=Math.sqrt(k),r=S/i,s=g/i):A>M?A<.01?(i=.707106781,r=0,s=.707106781):(r=Math.sqrt(A),i=S/r,s=_/r):M<.01?(i=.707106781,r=.707106781,s=0):(s=Math.sqrt(M),i=g/s,r=_/s),this.set(i,r,s,t),this}let y=Math.sqrt((f-x)*(f-x)+(u-v)*(u-v)+(h-d)*(h-d));return Math.abs(y)<.001&&(y=1),this.x=(f-x)/y,this.y=(u-v)/y,this.z=(h-d)/y,this.w=Math.acos((c+p+m-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ct(this.x,e.x,t.x),this.y=ct(this.y,e.y,t.y),this.z=ct(this.z,e.z,t.z),this.w=ct(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ct(this.x,e,t),this.y=ct(this.y,e,t),this.z=ct(this.z,e,t),this.w=ct(this.w,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ct(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},yo=class extends Hn{constructor(e=1,t=1,i={}){super(),i=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Jt,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},i),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=i.depth,this.scissor=new At(0,0,e,t),this.scissorTest=!1,this.viewport=new At(0,0,e,t),this.textures=[];let r=i.count;for(let s=0;s<r;s++)this.textures[s]=new Kt({width:e,height:t,depth:i.depth}),this.textures[s].isRenderTargetTexture=!0,this.textures[s].renderTarget=this;this._setTextureOptions(i),this.depthBuffer=i.depthBuffer,this.stencilBuffer=i.stencilBuffer,this.resolveColorBuffer=i.resolveColorBuffer,this.resolveDepthBuffer=i.resolveDepthBuffer,this.resolveStencilBuffer=i.resolveStencilBuffer,this.storeMultisampledColorBuffer=i.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=i.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=i.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=i.depthTexture,this.samples=i.samples,this.multiview=i.multiview,this.useArrayDepthTexture=i.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:Jt,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let i=0;i<this.textures.length;i++)this.textures[i].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,i=1){if(this.width!==e||this.height!==t||this.depth!==i){this.width=e,this.height=t,this.depth=i;for(let s=0,a=this.textures.length;s<a;s++){let o=this.textures[s],l=o.images?o.images[0]:o.image;l.width=e,l.height=t,l.depth=i,o.isData3DTexture!==!0&&(o.isArrayTexture=l.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=i),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,i=e.textures.length;t<i;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let r=Object.assign({},e.textures[t].image);this.textures[t].source=new Ir(r)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null)if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture;else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:"dispose"})}},ln=class extends yo{constructor(e=1,t=1,i={}){super(e,t,i),this.isWebGLRenderTarget=!0}},vs=class extends Kt{constructor(e=null,t=1,i=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=Lt,this.minFilter=Lt,this.wrapR=On,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}};var _o=class extends Kt{constructor(e=null,t=1,i=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:i,depth:r},this.magFilter=Lt,this.minFilter=Lt,this.wrapR=On,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}};var vt=class n{static{this.prototype.isMatrix4=!0}constructor(e,t,i,r,s,a,o,l,c,d,u,h,p,x,v,f){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,r,s,a,o,l,c,d,u,h,p,x,v,f)}set(e,t,i,r,s,a,o,l,c,d,u,h,p,x,v,f){let m=this.elements;return m[0]=e,m[4]=t,m[8]=i,m[12]=r,m[1]=s,m[5]=a,m[9]=o,m[13]=l,m[2]=c,m[6]=d,m[10]=u,m[14]=h,m[3]=p,m[7]=x,m[11]=v,m[15]=f,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){let t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),i.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,i=e.elements,r=1/pr.setFromMatrixColumn(e,0).length(),s=1/pr.setFromMatrixColumn(e,1).length(),a=1/pr.setFromMatrixColumn(e,2).length();return t[0]=i[0]*r,t[1]=i[1]*r,t[2]=i[2]*r,t[3]=0,t[4]=i[4]*s,t[5]=i[5]*s,t[6]=i[6]*s,t[7]=0,t[8]=i[8]*a,t[9]=i[9]*a,t[10]=i[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,i=e.x,r=e.y,s=e.z,a=Math.cos(i),o=Math.sin(i),l=Math.cos(r),c=Math.sin(r),d=Math.cos(s),u=Math.sin(s);if(e.order==="XYZ"){let h=a*d,p=a*u,x=o*d,v=o*u;t[0]=l*d,t[4]=-l*u,t[8]=c,t[1]=p+x*c,t[5]=h-v*c,t[9]=-o*l,t[2]=v-h*c,t[6]=x+p*c,t[10]=a*l}else if(e.order==="YXZ"){let h=l*d,p=l*u,x=c*d,v=c*u;t[0]=h+v*o,t[4]=x*o-p,t[8]=a*c,t[1]=a*u,t[5]=a*d,t[9]=-o,t[2]=p*o-x,t[6]=v+h*o,t[10]=a*l}else if(e.order==="ZXY"){let h=l*d,p=l*u,x=c*d,v=c*u;t[0]=h-v*o,t[4]=-a*u,t[8]=x+p*o,t[1]=p+x*o,t[5]=a*d,t[9]=v-h*o,t[2]=-a*c,t[6]=o,t[10]=a*l}else if(e.order==="ZYX"){let h=a*d,p=a*u,x=o*d,v=o*u;t[0]=l*d,t[4]=x*c-p,t[8]=h*c+v,t[1]=l*u,t[5]=v*c+h,t[9]=p*c-x,t[2]=-c,t[6]=o*l,t[10]=a*l}else if(e.order==="YZX"){let h=a*l,p=a*c,x=o*l,v=o*c;t[0]=l*d,t[4]=v-h*u,t[8]=x*u+p,t[1]=u,t[5]=a*d,t[9]=-o*d,t[2]=-c*d,t[6]=p*u+x,t[10]=h-v*u}else if(e.order==="XZY"){let h=a*l,p=a*c,x=o*l,v=o*c;t[0]=l*d,t[4]=-u,t[8]=c*d,t[1]=h*u+v,t[5]=a*d,t[9]=p*u-x,t[2]=x*u-p,t[6]=o*d,t[10]=v*u+h}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Kg,e,Qg)}lookAt(e,t,i){let r=this.elements;return sn.subVectors(e,t),sn.lengthSq()===0&&(sn.z=1),sn.normalize(),_i.crossVectors(i,sn),_i.lengthSq()===0&&(Math.abs(i.z)===1?sn.x+=1e-4:sn.z+=1e-4,sn.normalize(),_i.crossVectors(i,sn)),_i.normalize(),La.crossVectors(sn,_i),r[0]=_i.x,r[4]=La.x,r[8]=sn.x,r[1]=_i.y,r[5]=La.y,r[9]=sn.y,r[2]=_i.z,r[6]=La.z,r[10]=sn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,r=t.elements,s=this.elements,a=i[0],o=i[4],l=i[8],c=i[12],d=i[1],u=i[5],h=i[9],p=i[13],x=i[2],v=i[6],f=i[10],m=i[14],y=i[3],k=i[7],A=i[11],M=i[15],S=r[0],g=r[4],_=r[8],L=r[12],C=r[1],B=r[5],W=r[9],F=r[13],Y=r[2],K=r[6],O=r[10],I=r[14],$=r[3],V=r[7],Z=r[11],de=r[15];return s[0]=a*S+o*C+l*Y+c*$,s[4]=a*g+o*B+l*K+c*V,s[8]=a*_+o*W+l*O+c*Z,s[12]=a*L+o*F+l*I+c*de,s[1]=d*S+u*C+h*Y+p*$,s[5]=d*g+u*B+h*K+p*V,s[9]=d*_+u*W+h*O+p*Z,s[13]=d*L+u*F+h*I+p*de,s[2]=x*S+v*C+f*Y+m*$,s[6]=x*g+v*B+f*K+m*V,s[10]=x*_+v*W+f*O+m*Z,s[14]=x*L+v*F+f*I+m*de,s[3]=y*S+k*C+A*Y+M*$,s[7]=y*g+k*B+A*K+M*V,s[11]=y*_+k*W+A*O+M*Z,s[15]=y*L+k*F+A*I+M*de,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[4],r=e[8],s=e[12],a=e[1],o=e[5],l=e[9],c=e[13],d=e[2],u=e[6],h=e[10],p=e[14],x=e[3],v=e[7],f=e[11],m=e[15],y=l*p-c*h,k=o*p-c*u,A=o*h-l*u,M=a*p-c*d,S=a*h-l*d,g=a*u-o*d;return t*(v*y-f*k+m*A)-i*(x*y-f*M+m*S)+r*(x*k-v*M+m*g)-s*(x*A-v*S+f*g)}determinantAffine(){let e=this.elements,t=e[0],i=e[4],r=e[8],s=e[1],a=e[5],o=e[9],l=e[2],c=e[6],d=e[10];return t*(a*d-o*c)-i*(s*d-o*l)+r*(s*c-a*l)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=i),this}invert(){let e=this.elements,t=e[0],i=e[1],r=e[2],s=e[3],a=e[4],o=e[5],l=e[6],c=e[7],d=e[8],u=e[9],h=e[10],p=e[11],x=e[12],v=e[13],f=e[14],m=e[15],y=t*o-i*a,k=t*l-r*a,A=t*c-s*a,M=i*l-r*o,S=i*c-s*o,g=r*c-s*l,_=d*v-u*x,L=d*f-h*x,C=d*m-p*x,B=u*f-h*v,W=u*m-p*v,F=h*m-p*f,Y=y*F-k*W+A*B+M*C-S*L+g*_;if(Y===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let K=1/Y;return e[0]=(o*F-l*W+c*B)*K,e[1]=(r*W-i*F-s*B)*K,e[2]=(v*g-f*S+m*M)*K,e[3]=(h*S-u*g-p*M)*K,e[4]=(l*C-a*F-c*L)*K,e[5]=(t*F-r*C+s*L)*K,e[6]=(f*A-x*g-m*k)*K,e[7]=(d*g-h*A+p*k)*K,e[8]=(a*W-o*C+c*_)*K,e[9]=(i*C-t*W-s*_)*K,e[10]=(x*S-v*A+m*y)*K,e[11]=(u*A-d*S-p*y)*K,e[12]=(o*L-a*B-l*_)*K,e[13]=(t*B-i*L+r*_)*K,e[14]=(v*k-x*M-f*y)*K,e[15]=(d*M-u*k+h*y)*K,this}scale(e){let t=this.elements,i=e.x,r=e.y,s=e.z;return t[0]*=i,t[4]*=r,t[8]*=s,t[1]*=i,t[5]*=r,t[9]*=s,t[2]*=i,t[6]*=r,t[10]*=s,t[3]*=i,t[7]*=r,t[11]*=s,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,r))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let i=Math.cos(t),r=Math.sin(t),s=1-i,a=e.x,o=e.y,l=e.z,c=s*a,d=s*o;return this.set(c*a+i,c*o-r*l,c*l+r*o,0,c*o+r*l,d*o+i,d*l-r*a,0,c*l-r*o,d*l+r*a,s*l*l+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,r,s,a){return this.set(1,i,s,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,i){let r=this.elements,s=t._x,a=t._y,o=t._z,l=t._w,c=s+s,d=a+a,u=o+o,h=s*c,p=s*d,x=s*u,v=a*d,f=a*u,m=o*u,y=l*c,k=l*d,A=l*u,M=i.x,S=i.y,g=i.z;return r[0]=(1-(v+m))*M,r[1]=(p+A)*M,r[2]=(x-k)*M,r[3]=0,r[4]=(p-A)*S,r[5]=(1-(h+m))*S,r[6]=(f+y)*S,r[7]=0,r[8]=(x+k)*g,r[9]=(f-y)*g,r[10]=(1-(h+v))*g,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,i){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let s=this.determinantAffine();if(s===0)return i.set(1,1,1),t.identity(),this;let a=pr.set(r[0],r[1],r[2]).length(),o=pr.set(r[4],r[5],r[6]).length(),l=pr.set(r[8],r[9],r[10]).length();s<0&&(a=-a),Mn.copy(this);let c=1/a,d=1/o,u=1/l;return Mn.elements[0]*=c,Mn.elements[1]*=c,Mn.elements[2]*=c,Mn.elements[4]*=d,Mn.elements[5]*=d,Mn.elements[6]*=d,Mn.elements[8]*=u,Mn.elements[9]*=u,Mn.elements[10]*=u,t.setFromRotationMatrix(Mn),i.x=a,i.y=o,i.z=l,this}makePerspective(e,t,i,r,s,a,o=bn,l=!1){let c=this.elements,d=2*s/(t-e),u=2*s/(i-r),h=(t+e)/(t-e),p=(i+r)/(i-r),x,v;if(l)x=s/(a-s),v=a*s/(a-s);else if(o===bn)x=-(a+s)/(a-s),v=-2*a*s/(a-s);else if(o===Er)x=-a/(a-s),v=-a*s/(a-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return c[0]=d,c[4]=0,c[8]=h,c[12]=0,c[1]=0,c[5]=u,c[9]=p,c[13]=0,c[2]=0,c[6]=0,c[10]=x,c[14]=v,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,i,r,s,a,o=bn,l=!1){let c=this.elements,d=2/(t-e),u=2/(i-r),h=-(t+e)/(t-e),p=-(i+r)/(i-r),x,v;if(l)x=1/(a-s),v=a/(a-s);else if(o===bn)x=-2/(a-s),v=-(a+s)/(a-s);else if(o===Er)x=-1/(a-s),v=-s/(a-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return c[0]=d,c[4]=0,c[8]=0,c[12]=h,c[1]=0,c[5]=u,c[9]=0,c[13]=p,c[2]=0,c[6]=0,c[10]=x,c[14]=v,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,i=e.elements;for(let r=0;r<16;r++)if(t[r]!==i[r])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}},pr=new ie,Mn=new vt,Kg=new ie(0,0,0),Qg=new ie(1,1,1),_i=new ie,La=new ie,sn=new ie,Yu=new vt,Zu=new Gn,ni=class n{constructor(e=0,t=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=r}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,r=this._order){return this._x=e,this._y=t,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){let r=e.elements,s=r[0],a=r[4],o=r[8],l=r[1],c=r[5],d=r[9],u=r[2],h=r[6],p=r[10];switch(t){case"XYZ":this._y=Math.asin(ct(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-d,p),this._z=Math.atan2(-a,s)):(this._x=Math.atan2(h,c),this._z=0);break;case"YXZ":this._x=Math.asin(-ct(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(o,p),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-u,s),this._z=0);break;case"ZXY":this._x=Math.asin(ct(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(-u,p),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,s));break;case"ZYX":this._y=Math.asin(-ct(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(h,p),this._z=Math.atan2(l,s)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(ct(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-d,c),this._y=Math.atan2(-u,s)):(this._x=0,this._y=Math.atan2(o,p));break;case"XZY":this._z=Math.asin(-ct(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(h,c),this._y=Math.atan2(o,s)):(this._x=Math.atan2(-d,p),this._y=0);break;default:et("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return Yu.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Yu,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Zu.setFromEuler(this),this.setFromQuaternion(Zu,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ni.DEFAULT_ORDER="XYZ";var Lr=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},e0=0,ju=new ie,fr=new Gn,jn=new vt,Pa=new ie,os=new ie,t0=new ie,n0=new Gn,Ju=new ie(1,0,0),Ku=new ie(0,1,0),Qu=new ie(0,0,1),ep={type:"added"},i0={type:"removed"},mr={type:"childadded",child:null},kc={type:"childremoved",child:null},Ec=!0,Cc=!0,Qt=class n extends Hn{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:e0++}),this.uuid=Vr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let e=new ie,t=new ni,i=new Gn,r=new ie(1,1,1);function s(){i.setFromEuler(t,!1)}function a(){t.setFromQuaternion(i,void 0,!1)}t._onChange(s),i._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new vt},normalMatrix:{value:new rt}}),this.matrix=new vt,this.matrixWorld=new vt,this.matrixAutoUpdate=Ec,this.matrixWorldAutoUpdate=Cc,this.matrixWorldNeedsUpdate=!1,this.layers=new Lr,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return fr.setFromAxisAngle(e,t),this.quaternion.multiply(fr),this}rotateOnWorldAxis(e,t){return fr.setFromAxisAngle(e,t),this.quaternion.premultiply(fr),this}rotateX(e){return this.rotateOnAxis(Ju,e)}rotateY(e){return this.rotateOnAxis(Ku,e)}rotateZ(e){return this.rotateOnAxis(Qu,e)}translateOnAxis(e,t){return ju.copy(e).applyQuaternion(this.quaternion),this.position.add(ju.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Ju,e)}translateY(e){return this.translateOnAxis(Ku,e)}translateZ(e){return this.translateOnAxis(Qu,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(jn.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?Pa.copy(e):Pa.set(e,t,i);let r=this.parent;this.updateWorldMatrix(!0,!1),os.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?jn.lookAt(os,Pa,this.up):jn.lookAt(Pa,os,this.up),this.quaternion.setFromRotationMatrix(jn),r&&(jn.extractRotation(r.matrixWorld),fr.setFromRotationMatrix(jn),this.quaternion.premultiply(fr.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Qe("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(ep),mr.child=e,this.dispatchEvent(mr),mr.child=null):Qe("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(i0),kc.child=e,this.dispatchEvent(kc),kc.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),jn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),jn.multiply(e.parent.matrixWorld)),e.applyMatrix4(jn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(ep),mr.child=e,this.dispatchEvent(mr),mr.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,r=this.children.length;i<r;i++){let a=this.children[i].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);let r=this.children;for(let s=0,a=r.length;s<a;s++)r[s].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(os,e,t0),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(os,n0,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,i=e.y,r=e.z,s=this.matrix.elements;s[12]+=t-s[0]*t-s[4]*i-s[8]*r,s[13]+=i-s[1]*t-s[5]*i-s[9]*r,s[14]+=r-s[2]*t-s[6]*i-s[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let i=0,r=t.length;i<r;i++)t[i].updateMatrixWorld(e)}updateWorldMatrix(e,t,i=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(i=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),t===!0){let s=this.children;for(let a=0,o=s.length;a<o;a++)s[a].updateWorldMatrix(!1,!0,i)}return i}toJSON(e){let t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type="InstancedMesh",r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(o=>({...o})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function s(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=s(e.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,d=l.length;c<d;c++){let u=l[c];s(e.shapes,u)}else s(e.shapes,l)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(s(e.materials,this.material[l]));r.material=o}else r.material=s(e.materials,this.material);if(this.children.length>0){r.children=[];for(let o=0;o<this.children.length;o++)r.children.push(this.children[o].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];r.animations.push(s(e.animations,l))}}if(t){let o=a(e.geometries),l=a(e.materials),c=a(e.textures),d=a(e.images),u=a(e.shapes),h=a(e.skeletons),p=a(e.animations),x=a(e.nodes);o.length>0&&(i.geometries=o),l.length>0&&(i.materials=l),c.length>0&&(i.textures=c),d.length>0&&(i.images=d),u.length>0&&(i.shapes=u),h.length>0&&(i.skeletons=h),p.length>0&&(i.animations=p),x.length>0&&(i.nodes=x)}return i.object=r,i;function a(o){let l=[];for(let c in o){let d=o[c];delete d.metadata,l.push(d)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){let r=e.children[i];this.add(r.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return Bn('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),Ec}static set DEFAULT_MATRIX_AUTO_UPDATE(e){Bn('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'),Ec=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return Bn('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Cc}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){Bn('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'),Cc=e}};Qt.DEFAULT_UP=new ie(0,1,0);var zn=class extends Qt{constructor(){super(),this.isGroup=!0,this.type="Group"}},r0={type:"move"},Pr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new zn,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new zn,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new ie,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new ie),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new zn,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new ie,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new ie,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let i of e.hand.values())this._getHandJoint(t,i)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,i){let r=null,s=null,a=null,o=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){a=!0;for(let v of e.hand.values()){let f=t.getJointPose(v,i),m=this._getHandJoint(c,v);f!==null&&(m.matrix.fromArray(f.transform.matrix),m.matrix.decompose(m.position,m.quaternion,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=f.radius),m.visible=f!==null}let d=c.joints["index-finger-tip"],u=c.joints["thumb-tip"],h=d.position.distanceTo(u.position),p=.02,x=.005;c.inputState.pinching&&h>p+x?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&h<=p-x&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(s=t.getPose(e.gripSpace,i),s!==null&&(l.matrix.fromArray(s.transform.matrix),l.matrix.decompose(l.position,l.quaternion,l.scale),l.matrixWorldNeedsUpdate=!0,s.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(s.linearVelocity)):l.hasLinearVelocity=!1,s.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(s.angularVelocity)):l.hasAngularVelocity=!1,l.eventsEnabled&&l.dispatchEvent({type:"gripUpdated",data:e,target:this})));o!==null&&(r=t.getPose(e.targetRaySpace,i),r===null&&s!==null&&(r=s),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(r0)))}return o!==null&&(o.visible=r!==null),l!==null&&(l.visible=s!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let i=new zn;i.matrixAutoUpdate=!1,i.visible=!1,e.joints[t.jointName]=i,e.add(i)}return e.joints[t.jointName]}},df={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Tn={h:0,s:0,l:0},Hi={h:0,s:0,l:0};function Rc(n,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?n+(e-n)*6*t:t<1/2?e:t<2/3?n+(e-n)*6*(2/3-t):n}var st=class{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){let r=e;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=jt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,mt.colorSpaceToWorking(this,t),this}setRGB(e,t,i,r=mt.workingColorSpace){return this.r=e,this.g=t,this.b=i,mt.colorSpaceToWorking(this,r),this}setHSL(e,t,i,r=mt.workingColorSpace){if(e=Cd(e,1),t=ct(t,0,1),i=ct(i,0,1),t===0)this.r=this.g=this.b=i;else{let s=i<=.5?i*(1+t):i+t-i*t,a=2*i-s;this.r=Rc(a,s,e+1/3),this.g=Rc(a,s,e),this.b=Rc(a,s,e-1/3)}return mt.colorSpaceToWorking(this,r),this}setStyle(e,t=jt){function i(s){s!==void 0&&parseFloat(s)<1&&et("Color: Alpha component of "+e+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let s,a=r[1],o=r[2];switch(a){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,t);if(s=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(s[4]),this.setRGB(Math.min(100,parseFloat(s[1]))/100,Math.min(100,parseFloat(s[2]))/100,Math.min(100,parseFloat(s[3]))/100,t);break;case"hsl":case"hsla":if(s=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,t);break;default:et("Color: Unknown color model "+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let s=r[1],a=s.length;if(a===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(s,16),t);et("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=jt){let i=df[e.toLowerCase()];return i!==void 0?this.setHex(i,t):et("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ti(e.r),this.g=ti(e.g),this.b=ti(e.b),this}copyLinearToSRGB(e){return this.r=Ar(e.r),this.g=Ar(e.g),this.b=Ar(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=jt){return mt.workingToColorSpace($t.copy(this),e),Math.round(ct($t.r*255,0,255))*65536+Math.round(ct($t.g*255,0,255))*256+Math.round(ct($t.b*255,0,255))}getHexString(e=jt){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=mt.workingColorSpace){mt.workingToColorSpace($t.copy(this),t);let i=$t.r,r=$t.g,s=$t.b,a=Math.max(i,r,s),o=Math.min(i,r,s),l,c,d=(o+a)/2;if(o===a)l=0,c=0;else{let u=a-o;switch(c=d<=.5?u/(a+o):u/(2-a-o),a){case i:l=(r-s)/u+(r<s?6:0);break;case r:l=(s-i)/u+2;break;case s:l=(i-r)/u+4;break}l/=6}return e.h=l,e.s=c,e.l=d,e}getRGB(e,t=mt.workingColorSpace){return mt.workingToColorSpace($t.copy(this),t),e.r=$t.r,e.g=$t.g,e.b=$t.b,e}getStyle(e=jt){mt.workingToColorSpace($t.copy(this),e);let t=$t.r,i=$t.g,r=$t.b;return e!==jt?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(i*255)},${Math.round(r*255)})`}offsetHSL(e,t,i){return this.getHSL(Tn),this.setHSL(Tn.h+e,Tn.s+t,Tn.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(Tn),e.getHSL(Hi),Tn.s===0&&(Tn.h=Hi.h),Hi.s===0&&(Hi.h=Tn.h);let i=fs(Tn.h,Hi.h,t),r=fs(Tn.s,Hi.s,t),s=fs(Tn.l,Hi.l,t);return this.setHSL(i,r,s),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,i=this.g,r=this.b,s=e.elements;return this.r=s[0]*t+s[3]*i+s[6]*r,this.g=s[1]*t+s[4]*i+s[7]*r,this.b=s[2]*t+s[5]*i+s[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},$t=new st;st.NAMES=df;var ys=class extends Qt{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new ni,this.environmentIntensity=1,this.environmentRotation=new ni,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background!==null?e.background.clone():null,this.environment=e.environment!==null?e.environment.clone():null,this.fog=e.fog!==null?e.fog.clone():null,this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial!==null?e.overrideMaterial.clone():null,this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},An=new ie,Jn=new ie,Ic=new ie,Kn=new ie,gr=new ie,xr=new ie,tp=new ie,Lc=new ie,Pc=new ie,Nc=new ie,Dc=new At,Uc=new At,Fc=new At,_s=class n{constructor(e=new ie,t=new ie,i=new ie){this.a=e,this.b=t,this.c=i}static getNormal(e,t,i,r){r.subVectors(i,t),An.subVectors(e,t),r.cross(An);let s=r.lengthSq();return s>0?r.multiplyScalar(1/Math.sqrt(s)):r.set(0,0,0)}static getBarycoord(e,t,i,r,s){An.subVectors(r,t),Jn.subVectors(i,t),Ic.subVectors(e,t);let a=An.dot(An),o=An.dot(Jn),l=An.dot(Ic),c=Jn.dot(Jn),d=Jn.dot(Ic),u=a*c-o*o;if(u===0)return s.set(0,0,0),null;let h=1/u,p=(c*l-o*d)*h,x=(a*d-o*l)*h;return s.set(1-p-x,x,p)}static containsPoint(e,t,i,r){return this.getBarycoord(e,t,i,r,Kn)===null?!1:Kn.x>=0&&Kn.y>=0&&Kn.x+Kn.y<=1}static getInterpolation(e,t,i,r,s,a,o,l){return this.getBarycoord(e,t,i,r,Kn)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(s,Kn.x),l.addScaledVector(a,Kn.y),l.addScaledVector(o,Kn.z),l)}static getInterpolatedAttribute(e,t,i,r,s,a){return Dc.setScalar(0),Uc.setScalar(0),Fc.setScalar(0),Dc.fromBufferAttribute(e,t),Uc.fromBufferAttribute(e,i),Fc.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(Dc,s.x),a.addScaledVector(Uc,s.y),a.addScaledVector(Fc,s.z),a}static isFrontFacing(e,t,i,r){return An.subVectors(i,t),Jn.subVectors(e,t),An.cross(Jn).dot(r)<0}set(e,t,i){return this.a.copy(e),this.b.copy(t),this.c.copy(i),this}setFromPointsAndIndices(e,t,i,r){return this.a.copy(e[t]),this.b.copy(e[i]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,i,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,i),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return An.subVectors(this.c,this.b),Jn.subVectors(this.a,this.b),An.cross(Jn).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return n.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return n.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,i,r,s){return n.getInterpolation(e,this.a,this.b,this.c,t,i,r,s)}containsPoint(e){return n.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return n.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let i=this.a,r=this.b,s=this.c,a,o;gr.subVectors(r,i),xr.subVectors(s,i),Lc.subVectors(e,i);let l=gr.dot(Lc),c=xr.dot(Lc);if(l<=0&&c<=0)return t.copy(i);Pc.subVectors(e,r);let d=gr.dot(Pc),u=xr.dot(Pc);if(d>=0&&u<=d)return t.copy(r);let h=l*u-d*c;if(h<=0&&l>=0&&d<=0&&l-d>0)return a=l/(l-d),t.copy(i).addScaledVector(gr,a);Nc.subVectors(e,s);let p=gr.dot(Nc),x=xr.dot(Nc);if(x>=0&&p<=x)return t.copy(s);let v=p*c-l*x;if(v<=0&&c>=0&&x<=0)return o=c/(c-x),t.copy(i).addScaledVector(xr,o);let f=d*x-p*u;if(f<=0&&u-d>=0&&p-x>=0)return tp.subVectors(s,r),o=(u-d)/(u-d+(p-x)),t.copy(r).addScaledVector(tp,o);let m=1/(f+v+h);return a=v*m,o=h*m,t.copy(i).addScaledVector(gr,a).addScaledVector(xr,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},Wn=class{constructor(e=new ie(1/0,1/0,1/0),t=new ie(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(kn.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(kn.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let i=kn.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let i=e.geometry;if(i!==void 0){let s=i.getAttribute("position");if(t===!0&&s!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let a=0,o=s.count;a<o;a++)e.isMesh===!0?e.getVertexPosition(a,kn):kn.fromBufferAttribute(s,a),kn.applyMatrix4(e.matrixWorld),this.expandByPoint(kn);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Na.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Na.copy(i.boundingBox)),Na.applyMatrix4(e.matrixWorld),this.union(Na)}let r=e.children;for(let s=0,a=r.length;s<a;s++)this.expandByObject(r[s],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return e.isEmpty()?!1:(this.clampPoint(e.center,kn),kn.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(ls),Da.subVectors(this.max,ls),br.subVectors(e.a,ls),vr.subVectors(e.b,ls),yr.subVectors(e.c,ls),!Oc(s0,br,vr,yr,Da)))return!1;wi.subVectors(vr,br),Si.subVectors(yr,vr),Gi.subVectors(br,yr);let t=[0,-wi.z,wi.y,0,-Si.z,Si.y,0,-Gi.z,Gi.y,wi.z,0,-wi.x,Si.z,0,-Si.x,Gi.z,0,-Gi.x,-wi.y,wi.x,0,-Si.y,Si.x,0,-Gi.y,Gi.x,0];return Oc(t,br,vr,yr,Da)?(Ua.crossVectors(wi,Si),t=[Ua.x,Ua.y,Ua.z],Oc(t,br,vr,yr,Da)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,kn).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(kn).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Qn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Qn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Qn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Qn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Qn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Qn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Qn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Qn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Qn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Qn=[new ie,new ie,new ie,new ie,new ie,new ie,new ie,new ie],kn=new ie,Na=new Wn,br=new ie,vr=new ie,yr=new ie,wi=new ie,Si=new ie,Gi=new ie,ls=new ie,Da=new ie,Ua=new ie,Wi=new ie,s0=[1,0,0,0,1,0,0,0,1];function Oc(n,e,t,i,r){for(let s=0,a=n.length-3;s<=a;s+=3){Wi.fromArray(n,s);let o=r.x*Math.abs(Wi.x)+r.y*Math.abs(Wi.y)+r.z*Math.abs(Wi.z),l=e.dot(Wi),c=t.dot(Wi),d=i.dot(Wi);if(Math.max(-Math.max(l,c,d),Math.min(l,c,d))>o)return!1}return!0}var Ut=new ie,Fa=new it,a0=0,tn=class extends Hn{constructor(e,t,i=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:a0++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=nf,this.updateRanges=[],this.gpuType=hn,this.version=0,this._normalizationScale=e!==void 0?Rd(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let r=0,s=this.itemSize;r<s;r++)this.array[e+r]=t.array[i+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)Fa.fromBufferAttribute(this,t),Fa.applyMatrix3(e),this.setXY(t,Fa.x,Fa.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)Ut.fromBufferAttribute(this,t),Ut.applyMatrix3(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)Ut.fromBufferAttribute(this,t),Ut.applyMatrix4(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)Ut.fromBufferAttribute(this,t),Ut.applyNormalMatrix(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)Ut.fromBufferAttribute(this,t),Ut.transformDirection(e),this.setXYZ(t,Ut.x,Ut.y,Ut.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=this._denormalize(i)),i}setComponent(e,t,i){return this.normalized&&(i=this._normalize(i)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),i=this._normalize(i),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this}setXYZW(e,t,i,r,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),i=this._normalize(i),r=this._normalize(r),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=r,this.array[e+3]=s,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):lf(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):cf(e,this.array)}};var ws=class extends tn{constructor(e,t,i){super(new Uint16Array(e),t,i)}};var Ss=class extends tn{constructor(e,t,i){super(new Uint32Array(e),t,i)}};var St=class extends tn{constructor(e,t,i){super(new Float32Array(e),t,i)}},o0=new Wn,cs=new ie,Bc=new ie,ii=class{constructor(e=new ie,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let i=this.center;t!==void 0?i.copy(t):o0.setFromPoints(e).getCenter(i);let r=0;for(let s=0,a=e.length;s<a;s++)r=Math.max(r,i.distanceToSquared(e[s]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;cs.subVectors(e,this.center);let t=cs.lengthSq();if(t>this.radius*this.radius){let i=Math.sqrt(t),r=(i-this.radius)*.5;this.center.addScaledVector(cs,r/i),this.radius+=r}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Bc.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(cs.copy(e.center).add(Bc)),this.expandByPoint(cs.copy(e.center).sub(Bc))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},l0=0,xn=new vt,zc=new Qt,_r=new ie,an=new Wn,ds=new Wn,Un=new ie,Oa=new ie,Ba=new ie,Gt=class n extends Hn{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:l0++}),this.uuid=Vr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Ig(e)?Ss:ws)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let s=new rt().getNormalMatrix(e);i.applyNormalMatrix(s),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return xn.makeRotationFromQuaternion(e),this.applyMatrix4(xn),this}rotateX(e){return xn.makeRotationX(e),this.applyMatrix4(xn),this}rotateY(e){return xn.makeRotationY(e),this.applyMatrix4(xn),this}rotateZ(e){return xn.makeRotationZ(e),this.applyMatrix4(xn),this}translate(e,t,i){return xn.makeTranslation(e,t,i),this.applyMatrix4(xn),this}scale(e,t,i){return xn.makeScale(e,t,i),this.applyMatrix4(xn),this}lookAt(e){return zc.lookAt(e),zc.updateMatrix(),this.applyMatrix4(zc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(_r).negate(),this.translate(_r.x,_r.y,_r.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let i=[];for(let r=0,s=e.length;r<s;r++){let a=e[r];i.push(a.x,a.y,a.z||0)}this.setAttribute("position",new St(i,3))}else{let i=Math.min(e.length,t.count);for(let r=0;r<i;r++){let s=e[r];t.setXYZ(r,s.x,s.y,s.z||0)}e.length>t.count&&et("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Wn);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Qe("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new ie(-1/0,-1/0,-1/0),new ie(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,r=t.length;i<r;i++){let s=t[i];an.setFromBufferAttribute(s),this.morphTargetsRelative?(Oa.addVectors(this.boundingBox.min,an.min),Ba.addVectors(this.boundingBox.max,an.max),this.boundingBox.expandByPoint(Oa),this.boundingBox.expandByPoint(Ba)):(this.boundingBox.expandByPoint(an.min),this.boundingBox.expandByPoint(an.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Qe('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ii);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Qe("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new ie,1/0);return}if(e){let i=this.boundingSphere.center;if(an.setFromBufferAttribute(e),t)for(let s=0,a=t.length;s<a;s++){let o=t[s];ds.setFromBufferAttribute(o),this.morphTargetsRelative?(Oa.addVectors(an.min,ds.min),Ba.addVectors(an.max,ds.max),an.expandByPoint(Oa),an.expandByPoint(Ba)):(an.expandByPoint(ds.min),an.expandByPoint(ds.max))}an.getCenter(i);let r=0;for(let s=0,a=e.count;s<a;s++)Un.fromBufferAttribute(e,s),r=Math.max(r,i.distanceToSquared(Un));if(t)for(let s=0,a=t.length;s<a;s++){let o=t[s],l=this.morphTargetsRelative;for(let c=0,d=o.count;c<d;c++)Un.fromBufferAttribute(o,c),l&&(_r.fromBufferAttribute(e,c),Un.add(_r)),r=Math.max(r,i.distanceToSquared(Un))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&Qe('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){Qe("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=t.position,r=t.normal,s=t.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==i.count)&&(a=new tn(new Float32Array(4*i.count),4),this.setAttribute("tangent",a));let o=[],l=[],c=new Uint8Array(i.count);for(let L=0;L<i.count;L++)o[L]=new ie,l[L]=new ie;let d=new ie,u=new ie,h=new ie,p=new it,x=new it,v=new it,f=new ie,m=new ie;function y(L,C,B){c[L]=c[C]=c[B]=1,d.fromBufferAttribute(i,L),u.fromBufferAttribute(i,C),h.fromBufferAttribute(i,B),p.fromBufferAttribute(s,L),x.fromBufferAttribute(s,C),v.fromBufferAttribute(s,B),u.sub(d),h.sub(d),x.sub(p),v.sub(p);let W=1/(x.x*v.y-v.x*x.y);isFinite(W)&&(f.copy(u).multiplyScalar(v.y).addScaledVector(h,-x.y).multiplyScalar(W),m.copy(h).multiplyScalar(x.x).addScaledVector(u,-v.x).multiplyScalar(W),o[L].add(f),o[C].add(f),o[B].add(f),l[L].add(m),l[C].add(m),l[B].add(m))}let k=this.groups;k.length===0&&(k=[{start:0,count:e.count}]);for(let L=0,C=k.length;L<C;++L){let B=k[L],W=B.start,F=B.count;for(let Y=W,K=Math.min(e.count,W+F);Y<K;Y+=3)y(e.getX(Y+0),e.getX(Y+1),e.getX(Y+2))}let A=new ie,M=new ie,S=new ie,g=new ie;function _(L){S.fromBufferAttribute(r,L),g.copy(S);let C=o[L];A.copy(C),A.sub(S.multiplyScalar(S.dot(C))).normalize(),A.lengthSq()===0&&(Math.abs(g.x)<.9?A.set(1,0,0):A.set(0,1,0),A.crossVectors(g,A).normalize()),M.crossVectors(g,C);let W=M.dot(l[L])<0?-1:1;a.setXYZW(L,A.x,A.y,A.z,W)}for(let L=0,C=i.count;L<C;++L)c[L]&&_(L);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==t.count)i=new tn(new Float32Array(t.count*3),3),this.setAttribute("normal",i);else for(let h=0,p=i.count;h<p;h++)i.setXYZ(h,0,0,0);let r=new ie,s=new ie,a=new ie,o=new ie,l=new ie,c=new ie,d=new ie,u=new ie;if(e)for(let h=0,p=e.count;h<p;h+=3){let x=e.getX(h+0),v=e.getX(h+1),f=e.getX(h+2);r.fromBufferAttribute(t,x),s.fromBufferAttribute(t,v),a.fromBufferAttribute(t,f),d.subVectors(a,s),u.subVectors(r,s),d.cross(u),o.fromBufferAttribute(i,x),l.fromBufferAttribute(i,v),c.fromBufferAttribute(i,f),o.add(d),l.add(d),c.add(d),i.setXYZ(x,o.x,o.y,o.z),i.setXYZ(v,l.x,l.y,l.z),i.setXYZ(f,c.x,c.y,c.z)}else for(let h=0,p=t.count;h<p;h+=3)r.fromBufferAttribute(t,h+0),s.fromBufferAttribute(t,h+1),a.fromBufferAttribute(t,h+2),d.subVectors(a,s),u.subVectors(r,s),d.cross(u),i.setXYZ(h+0,d.x,d.y,d.z),i.setXYZ(h+1,d.x,d.y,d.z),i.setXYZ(h+2,d.x,d.y,d.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)Un.fromBufferAttribute(e,t),Un.normalize(),e.setXYZ(t,Un.x,Un.y,Un.z)}toNonIndexed(){function e(o,l){let c=o.array,d=o.itemSize,u=o.normalized,h=new c.constructor(l.length*d),p=0,x=0;for(let v=0,f=l.length;v<f;v++){o.isInterleavedBufferAttribute?p=l[v]*o.data.stride+o.offset:p=l[v]*d;for(let m=0;m<d;m++)h[x++]=c[p++]}return new tn(h,d,u)}if(this.index===null)return et("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new n,i=this.index.array,r=this.attributes;for(let o in r){let l=r[o],c=e(l,i);t.setAttribute(o,c)}let s=this.morphAttributes;for(let o in s){let l=[],c=s[o];for(let d=0,u=c.length;d<u;d++){let h=c[d],p=e(h,i);l.push(p)}t.morphAttributes[o]=l}t.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let c=a[o];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let i=this.attributes;for(let l in i){let c=i[l];e.data.attributes[l]=c.toJSON(e.data)}let r={},s=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],d=[];for(let u=0,h=c.length;u<h;u++){let p=c[u];d.push(p.toJSON(e.data))}d.length>0&&(r[l]=d,s=!0)}s&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let i=e.index;i!==null&&this.setIndex(i.clone());let r=e.attributes;for(let c in r){let d=r[c];this.setAttribute(c,d.clone(t))}let s=e.morphAttributes;for(let c in s){let d=[],u=s[c];for(let h=0,p=u.length;h<p;h++)d.push(u[h].clone(t));this.morphAttributes[c]=d}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let c=0,d=a.length;c<d;c++){let u=a[c];this.addGroup(u.start,u.count,u.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Vc=new ie,c0=new ie,d0=new rt,En=class{constructor(e=new ie(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,i,r){return this.normal.set(e,t,i),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,i){let r=Vc.subVectors(i,t).cross(c0.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,i=!0){let r=e.delta(Vc),s=this.normal.dot(r);if(s===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/s;return i===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),i=this.distanceToPoint(e.end);return t<0&&i>0||i<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let i=t||d0.getNormalMatrix(e),r=this.coplanarPoint(Vc).applyMatrix4(e),s=this.normal.applyMatrix3(i).normalize();return this.constant=-r.dot(s),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},h0=0,ri=class extends Hn{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:h0++}),this.uuid=Vr(),this.name="",this.type="Material",this.blending=Br,this.side=Ci,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=ad,this.blendDst=od,this.blendEquation=ji,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new st(0,0,0),this.blendAlpha=0,this.depthFunc=kr,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=jp,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=oo,this.stencilZFail=oo,this.stencilZPass=oo,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let i=e[t];if(i===void 0){et(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];if(r===void 0){et(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}r&&r.isColor?r.set(i):r&&r.isVector2&&i&&i.isVector2||r&&r.isEuler&&i&&i.isEuler||r&&r.isVector3&&i&&i.isVector3?r.copy(i):this[t]=i}}toJSON(e){let t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});let i={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};i.uuid=this.uuid,i.type=this.type,i.blending=this.blending,i.side=this.side,i.shadowSide=this.shadowSide,i.vertexColors=this.vertexColors,i.opacity=this.opacity,i.transparent=this.transparent,i.blendSrc=this.blendSrc,i.blendDst=this.blendDst,i.blendEquation=this.blendEquation,i.blendSrcAlpha=this.blendSrcAlpha,i.blendDstAlpha=this.blendDstAlpha,i.blendEquationAlpha=this.blendEquationAlpha,i.blendColor=this.blendColor.getHex(),i.blendAlpha=this.blendAlpha,i.depthFunc=this.depthFunc,i.depthTest=this.depthTest,i.depthWrite=this.depthWrite,i.colorWrite=this.colorWrite,i.clipIntersection=this.clipIntersection,i.clipShadows=this.clipShadows,i.stencilWriteMask=this.stencilWriteMask,i.stencilFunc=this.stencilFunc,i.stencilRef=this.stencilRef,i.stencilFuncMask=this.stencilFuncMask,i.stencilFail=this.stencilFail,i.stencilZFail=this.stencilZFail,i.stencilZPass=this.stencilZPass,i.stencilWrite=this.stencilWrite,i.polygonOffset=this.polygonOffset,i.polygonOffsetFactor=this.polygonOffsetFactor,i.polygonOffsetUnits=this.polygonOffsetUnits,i.dithering=this.dithering,i.alphaTest=this.alphaTest,i.alphaHash=this.alphaHash,i.alphaToCoverage=this.alphaToCoverage,i.premultipliedAlpha=this.premultipliedAlpha,i.forceSinglePass=this.forceSinglePass,i.allowOverride=this.allowOverride,i.visible=this.visible,i.toneMapped=this.toneMapped,i.name=this.name,this.color&&this.color.isColor&&(i.color=this.color.getHex()),this.roughness!==void 0&&(i.roughness=this.roughness),this.metalness!==void 0&&(i.metalness=this.metalness),this.sheen!==void 0&&(i.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(i.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(i.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(i.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(i.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(i.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(i.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(i.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(i.shininess=this.shininess),this.clearcoat!==void 0&&(i.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(i.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(i.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(i.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(i.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(i.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(i.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,i.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(i.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(i.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(i.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(i.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(i.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(i.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(i.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(i.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(i.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(i.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(i.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(i.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(i.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(i.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(i.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(i.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(i.lightMap=this.lightMap.toJSON(e).uuid,i.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(i.aoMap=this.aoMap.toJSON(e).uuid,i.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(i.bumpMap=this.bumpMap.toJSON(e).uuid,i.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(i.normalMap=this.normalMap.toJSON(e).uuid,i.normalMapType=this.normalMapType,i.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(i.displacementMap=this.displacementMap.toJSON(e).uuid,i.displacementScale=this.displacementScale,i.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(i.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(i.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(i.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(i.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(i.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(i.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(i.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(i.combine=this.combine)),this.envMapRotation!==void 0&&(i.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(i.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(i.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(i.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(i.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(i.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(i.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(i.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(i.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(i.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(i.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(i.size=this.size),this.sizeAttenuation!==void 0&&(i.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(i.clippingPlanes=this.clippingPlanes.map(s=>s.toJSON())),this.rotation!==void 0&&(i.rotation=this.rotation),this.depthPacking!==void 0&&(i.depthPacking=this.depthPacking),this.linewidth!==void 0&&(i.linewidth=this.linewidth),this.linecap!==void 0&&(i.linecap=this.linecap),this.linejoin!==void 0&&(i.linejoin=this.linejoin),this.dashSize!==void 0&&(i.dashSize=this.dashSize),this.gapSize!==void 0&&(i.gapSize=this.gapSize),this.scale!==void 0&&(i.scale=this.scale),this.wireframe!==void 0&&(i.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(i.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(i.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(i.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(i.flatShading=this.flatShading),this.fog!==void 0&&(i.fog=this.fog),Object.keys(this.userData).length>0&&(i.userData=this.userData);function r(s){let a=[];for(let o in s){let l=s[o];delete l.metadata,a.push(l)}return a}if(t){let s=r(e.textures),a=r(e.images);s.length>0&&(i.textures=s),a.length>0&&(i.images=a)}return i}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new st().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(i=>new En().fromJSON(i))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(typeof e.vertexColors=="number"?this.vertexColors=e.vertexColors>0:this.vertexColors=e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let i=e.normalScale;Array.isArray(i)===!1&&(i=[i,i]),this.normalScale=new it().fromArray(i)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new it().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,i=null;if(t!==null){let r=t.length;i=new Array(r);for(let s=0;s!==r;++s)i[s]=t[s].clone()}return this.clippingPlanes=i,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}};var ei=new ie,Hc=new ie,za=new ie,Va=new ie,Nr=class{constructor(e=new ie,t=new ie(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,ei)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let i=t.dot(this.direction);return i<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,i)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=ei.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(ei.copy(this.origin).addScaledVector(this.direction,t),ei.distanceToSquared(e))}distanceSqToSegment(e,t,i,r){Hc.copy(e).add(t).multiplyScalar(.5),za.copy(t).sub(e).normalize(),Va.copy(this.origin).sub(Hc);let s=e.distanceTo(t)*.5,a=-this.direction.dot(za),o=Va.dot(this.direction),l=-Va.dot(za),c=Va.lengthSq(),d=Math.abs(1-a*a),u,h,p,x;if(d>0)if(u=a*l-o,h=a*o-l,x=s*d,u>=0)if(h>=-x)if(h<=x){let v=1/d;u*=v,h*=v,p=u*(u+a*h+2*o)+h*(a*u+h+2*l)+c}else h=s,u=Math.max(0,-(a*h+o)),p=-u*u+h*(h+2*l)+c;else h=-s,u=Math.max(0,-(a*h+o)),p=-u*u+h*(h+2*l)+c;else h<=-x?(u=Math.max(0,-(-a*s+o)),h=u>0?-s:Math.min(Math.max(-s,-l),s),p=-u*u+h*(h+2*l)+c):h<=x?(u=0,h=Math.min(Math.max(-s,-l),s),p=h*(h+2*l)+c):(u=Math.max(0,-(a*s+o)),h=u>0?s:Math.min(Math.max(-s,-l),s),p=-u*u+h*(h+2*l)+c);else h=a>0?-s:s,u=Math.max(0,-(a*h+o)),p=-u*u+h*(h+2*l)+c;return i&&i.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(Hc).addScaledVector(za,h),p}intersectSphere(e,t){if(e.radius<0)return null;ei.subVectors(e.center,this.origin);let i=ei.dot(this.direction),r=ei.dot(ei)-i*i,s=e.radius*e.radius;if(r>s)return null;let a=Math.sqrt(s-r),o=i-a,l=i+a;return l<0?null:o<0?this.at(l,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let i=-(this.origin.dot(e.normal)+e.constant)/t;return i>=0?i:null}intersectPlane(e,t){let i=this.distanceToPlane(e);return i===null?null:this.at(i,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let i,r,s,a,o,l,c=1/this.direction.x,d=1/this.direction.y,u=1/this.direction.z,h=this.origin;return c>=0?(i=(e.min.x-h.x)*c,r=(e.max.x-h.x)*c):(i=(e.max.x-h.x)*c,r=(e.min.x-h.x)*c),d>=0?(s=(e.min.y-h.y)*d,a=(e.max.y-h.y)*d):(s=(e.max.y-h.y)*d,a=(e.min.y-h.y)*d),i>a||s>r||((s>i||isNaN(i))&&(i=s),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-h.z)*u,l=(e.max.z-h.z)*u):(o=(e.max.z-h.z)*u,l=(e.min.z-h.z)*u),i>l||o>r)||((o>i||i!==i)&&(i=o),(l<r||r!==r)&&(r=l),r<0)?null:this.at(i>=0?i:r,t)}intersectsBox(e){return this.intersectBox(e,ei)!==null}intersectTriangle(e,t,i,r,s){let a=this.origin,o=this.direction,l=o.x,c=o.y,d=o.z,u=e.x-a.x,h=e.y-a.y,p=e.z-a.z,x=t.x-a.x,v=t.y-a.y,f=t.z-a.z,m=i.x-a.x,y=i.y-a.y,k=i.z-a.z,A=Math.abs(l),M=Math.abs(c),S=Math.abs(d),g,_,L,C,B,W,F,Y,K,O,I,$;if(A>=M&&A>=S?(L=l,W=u,K=x,$=m,l>=0?(g=c,_=d,C=h,B=p,F=v,Y=f,O=y,I=k):(g=d,_=c,C=p,B=h,F=f,Y=v,O=k,I=y)):M>=S?(L=c,W=h,K=v,$=y,c>=0?(g=d,_=l,C=p,B=u,F=f,Y=x,O=k,I=m):(g=l,_=d,C=u,B=p,F=x,Y=f,O=m,I=k)):(L=d,W=p,K=f,$=k,d>=0?(g=l,_=c,C=u,B=h,F=x,Y=v,O=m,I=y):(g=c,_=l,C=h,B=u,F=v,Y=x,O=y,I=m)),L===0)return null;let V=g/L,Z=_/L,de=1/L,be=C-V*W,Ce=B-Z*W,ee=F-V*K,q=Y-Z*K,te=O-V*$,xe=I-Z*$,oe=te*q-xe*ee,ge=be*xe-Ce*te,he=ee*Ce-q*be;if(r){if(oe<0||ge<0||he<0)return null}else if((oe<0||ge<0||he<0)&&(oe>0||ge>0||he>0))return null;let se=oe+ge+he;if(se===0)return null;let fe=de*(oe*W+ge*K+he*$);return(se>0?fe<0:fe>0)?null:this.at(fe/se,s)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},wo=class extends ri{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new st(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ni,this.combine=ld,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},np=new vt,qi=new Nr,Ha=new ii,ip=new ie,Ga=new ie,Wa=new ie,qa=new ie,rp=new ie,sp=new ie,ap=new ie,Xa=new it,$a=new it,Ya=new it,Gc=new At,Za=new At,op=new ie,ja=new ie,Nt=class extends Qt{constructor(e=new Gt,t=new wo){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let r=t[i[0]];if(r!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,a=r.length;s<a;s++){let o=r[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=s}}}}getVertexPosition(e,t){return this.getVertexAttribute("position",e,t)}getVertexAttribute(e,t,i){let r=this.geometry,s=r.attributes[e],a=r.morphAttributes[e],o=r.morphTargetsRelative;i.fromBufferAttribute(s,t);let l=this.morphTargetInfluences;if(a&&l){Za.setScalar(0);for(let c=0,d=a.length;c<d;c++){let u=l[c];u!==0&&(Gc.fromBufferAttribute(a[c],t),o?Za.addScaledVector(Gc,u):Za.addScaledVector(Gc.sub(i),u))}i.add(Za)}return i}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let i=this.geometry,r=this.material,s=this.matrixWorld;r!==void 0&&(i.boundingSphere===null&&i.computeBoundingSphere(),Ha.copy(i.boundingSphere),Ha.applyMatrix4(s),qi.copy(e.ray).recast(e.near),!(Ha.containsPoint(qi.origin)===!1&&(qi.intersectSphere(Ha,ip)===null||qi.origin.distanceToSquared(ip)>(e.far-e.near)**2))&&(np.copy(s).invert(),qi.copy(e.ray).applyMatrix4(np),!(i.boundingBox!==null&&qi.intersectsBox(i.boundingBox)===!1)&&this._computeIntersections(e,t,qi)))}_computeIntersections(e,t,i){let r,s=this.geometry,a=this.material,o=s.index,l=s.attributes.position,c=s.attributes.uv,d=s.attributes.uv1,u=s.attributes.normal,h=s.groups,p=s.drawRange;if(o!==null)if(Array.isArray(a))for(let x=0,v=h.length;x<v;x++){let f=h[x],m=a[f.materialIndex],y=Math.max(f.start,p.start),k=Math.min(o.count,Math.min(f.start+f.count,p.start+p.count));for(let A=y,M=k;A<M;A+=3){let S=o.getX(A),g=o.getX(A+1),_=o.getX(A+2);r=Ja(this,m,e,i,c,d,u,S,g,_),r&&(r.faceIndex=Math.floor(A/3),r.face.materialIndex=f.materialIndex,t.push(r))}}else{let x=Math.max(0,p.start),v=Math.min(o.count,p.start+p.count);for(let f=x,m=v;f<m;f+=3){let y=o.getX(f),k=o.getX(f+1),A=o.getX(f+2);r=Ja(this,a,e,i,c,d,u,y,k,A),r&&(r.faceIndex=Math.floor(f/3),t.push(r))}}else if(l!==void 0)if(Array.isArray(a))for(let x=0,v=h.length;x<v;x++){let f=h[x],m=a[f.materialIndex],y=Math.max(f.start,p.start),k=Math.min(l.count,Math.min(f.start+f.count,p.start+p.count));for(let A=y,M=k;A<M;A+=3){let S=A,g=A+1,_=A+2;r=Ja(this,m,e,i,c,d,u,S,g,_),r&&(r.faceIndex=Math.floor(A/3),r.face.materialIndex=f.materialIndex,t.push(r))}}else{let x=Math.max(0,p.start),v=Math.min(l.count,p.start+p.count);for(let f=x,m=v;f<m;f+=3){let y=f,k=f+1,A=f+2;r=Ja(this,a,e,i,c,d,u,y,k,A),r&&(r.faceIndex=Math.floor(f/3),t.push(r))}}}};function u0(n,e,t,i,r,s,a,o){let l;if(e.side===en?l=i.intersectTriangle(a,s,r,!0,o):l=i.intersectTriangle(r,s,a,e.side===Ci,o),l===null)return null;ja.copy(o),ja.applyMatrix4(n.matrixWorld);let c=t.ray.origin.distanceTo(ja);return c<t.near||c>t.far?null:{distance:c,point:ja.clone(),object:n}}function Ja(n,e,t,i,r,s,a,o,l,c){n.getVertexAttribute("position",o,Ga),n.getVertexAttribute("position",l,Wa),n.getVertexAttribute("position",c,qa);let d=u0(n,e,t,i,Ga,Wa,qa,op);if(d){let u=new ie;_s.getBarycoord(op,Ga,Wa,qa,u),r&&(n.getVertexAttribute("uv",o,Xa),n.getVertexAttribute("uv",l,$a),n.getVertexAttribute("uv",c,Ya),d.uv=new it().addScaledVector(Xa,u.x).addScaledVector($a,u.y).addScaledVector(Ya,u.z)),s&&(n.getVertexAttribute("uv1",o,Xa),n.getVertexAttribute("uv1",l,$a),n.getVertexAttribute("uv1",c,Ya),d.uv1=new it().addScaledVector(Xa,u.x).addScaledVector($a,u.y).addScaledVector(Ya,u.z)),a&&(n.getVertexAttribute("normal",o,rp),n.getVertexAttribute("normal",l,sp),n.getVertexAttribute("normal",c,ap),d.normal=new ie().addScaledVector(rp,u.x).addScaledVector(sp,u.y).addScaledVector(ap,u.z),d.normal.dot(i.direction)>0&&d.normal.multiplyScalar(-1));let h={a:o,b:l,c,normal:new ie,materialIndex:0};_s.getNormal(Ga,Wa,qa,h.normal),d.face=h,d.barycoord=u}return d}var Ms=class extends Kt{constructor(e=null,t=1,i=1,r,s,a,o,l,c=Lt,d=Lt,u,h){super(null,a,o,l,c,d,r,s,u,h),this.isDataTexture=!0,this.image={data:e,width:t,height:i},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Ts=class extends tn{constructor(e,t,i,r=1){super(e,t,i),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},wr=new vt,lp=new vt,Ka=[],cp=new Wn,p0=new vt,hs=new Nt,us=new ii,As=class extends Nt{constructor(e,t,i){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Ts(new Float32Array(i*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=i,this.boundingBox=null,this.boundingSphere=null;for(let r=0;r<i;r++)this.setMatrixAt(r,p0)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Wn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,wr),cp.copy(e.boundingBox).applyMatrix4(wr),this.boundingBox.union(cp)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new ii),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let i=0;i<t;i++)this.getMatrixAt(i,wr),us.copy(e.boundingSphere).applyMatrix4(wr),this.boundingSphere.union(us)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture!==null?e.morphTexture.clone():null,this.instanceColor=e.instanceColor!==null?e.instanceColor.clone():null,this.count=e.count,this.boundingBox=e.boundingBox!==null?e.boundingBox.clone():null,this.boundingSphere=e.boundingSphere!==null?e.boundingSphere.clone():null,this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let i=t.morphTargetInfluences,r=this.morphTexture.source.data.data,s=i.length+1,a=e*s+1;for(let o=0;o<i.length;o++)i[o]=r[a+o]}raycast(e,t){let i=this.matrixWorld,r=this.count;if(hs.geometry=this.geometry,hs.material=this.material,hs.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),us.copy(this.boundingSphere),us.applyMatrix4(i),e.ray.intersectsSphere(us)!==!1))for(let s=0;s<r;s++){this.getMatrixAt(s,wr),lp.multiplyMatrices(i,wr),hs.matrixWorld=lp,hs.raycast(e,Ka);for(let a=0,o=Ka.length;a<o;a++){let l=Ka[a];l.instanceId=s,l.object=this,t.push(l)}Ka.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new Ts(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let i=t.morphTargetInfluences,r=i.length+1;this.morphTexture===null&&(this.morphTexture=new Ms(new Float32Array(r*this.count),r,this.count,qo,hn));let s=this.morphTexture.source.data.data,a=0;for(let c=0;c<i.length;c++)a+=i[c];let o=this.geometry.morphTargetsRelative?1:1-a,l=r*e;return s[l]=o,s.set(i,l+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},Xi=new ii,f0=new it(.5,.5),Qa=new ie,Ti=class{constructor(e=new En,t=new En,i=new En,r=new En,s=new En,a=new En){this.planes=[e,t,i,r,s,a]}set(e,t,i,r,s,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(i),o[3].copy(r),o[4].copy(s),o[5].copy(a),this}copy(e){let t=this.planes;for(let i=0;i<6;i++)t[i].copy(e.planes[i]);return this}setFromProjectionMatrix(e,t=bn,i=!1){let r=this.planes,s=e.elements,a=s[0],o=s[1],l=s[2],c=s[3],d=s[4],u=s[5],h=s[6],p=s[7],x=s[8],v=s[9],f=s[10],m=s[11],y=s[12],k=s[13],A=s[14],M=s[15];if(r[0].setComponents(c-a,p-d,m-x,M-y).normalize(),r[1].setComponents(c+a,p+d,m+x,M+y).normalize(),r[2].setComponents(c+o,p+u,m+v,M+k).normalize(),r[3].setComponents(c-o,p-u,m-v,M-k).normalize(),i)r[4].setComponents(l,h,f,A).normalize(),r[5].setComponents(c-l,p-h,m-f,M-A).normalize();else if(r[4].setComponents(c-l,p-h,m-f,M-A).normalize(),t===bn)r[5].setComponents(c+l,p+h,m+f,M+A).normalize();else if(t===Er)r[5].setComponents(l,h,f,A).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),Xi.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),Xi.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(Xi)}intersectsSprite(e){Xi.center.set(0,0,0);let t=f0.distanceTo(e.center);return Xi.radius=.7071067811865476+t,Xi.applyMatrix4(e.matrixWorld),this.intersectsSphere(Xi)}intersectsSphere(e){let t=this.planes,i=e.center,r=-e.radius;for(let s=0;s<6;s++)if(t[s].distanceToPoint(i)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let i=0;i<6;i++){let r=t[i];if(Qa.x=r.normal.x>0?e.max.x:e.min.x,Qa.y=r.normal.y>0?e.max.y:e.min.y,Qa.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(Qa)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let i=0;i<6;i++)if(t[i].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},dp=new vt,So=class n{constructor(){this.coordinateSystem=bn,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,i=this._frustums;for(let r=0;r<t.length;r++){let s=t[r];dp.multiplyMatrices(s.projectionMatrix,s.matrixWorldInverse),i[r]===void 0&&(i[r]=new Ti),i[r].setFromProjectionMatrix(dp,s.coordinateSystem,s.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let i=0;i<this._count;i++)if(t[i].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,i=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new Ti),t[r].copy(i[r]);return this._count=e._count,this}clone(){return new n().copy(this)}};var Mo=class extends ri{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new st(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},hp=new vt,Kc=new Nr,eo=new ii,to=new ie,ks=class extends Qt{constructor(e=new Gt,t=new Mo){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0?this.morphTargetInfluences=e.morphTargetInfluences.slice():this.morphTargetInfluences=void 0,e.morphTargetDictionary!==void 0?this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary):this.morphTargetDictionary=void 0,this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let i=this.geometry,r=this.matrixWorld,s=e.params.Points.threshold,a=i.drawRange;if(i.boundingSphere===null&&i.computeBoundingSphere(),eo.copy(i.boundingSphere),eo.applyMatrix4(r),eo.radius+=s,e.ray.intersectsSphere(eo)===!1)return;hp.copy(r).invert(),Kc.copy(e.ray).applyMatrix4(hp);let o=s/r.getMaxScaleOnAxis(),l=o*o,c=i.index,u=i.attributes.position;if(c!==null){let h=Math.max(0,a.start),p=Math.min(c.count,a.start+a.count);for(let x=h,v=p;x<v;x++){let f=c.getX(x);to.fromBufferAttribute(u,f),up(to,f,l,r,e,t,this)}}else{let h=Math.max(0,a.start),p=Math.min(u.count,a.start+a.count);for(let x=h,v=p;x<v;x++)to.fromBufferAttribute(u,x),up(to,x,l,r,e,t,this)}}updateMorphTargets(){let t=this.geometry.morphAttributes,i=Object.keys(t);if(i.length>0){let r=t[i[0]];if(r!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,a=r.length;s<a;s++){let o=r[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=s}}}}};function up(n,e,t,i,r,s,a){let o=Kc.distanceSqToPoint(n);if(o<t){let l=new ie;Kc.closestPointToPoint(n,l),l.applyMatrix4(i);let c=r.ray.origin.distanceTo(l);if(c<r.near||c>r.far)return;s.push({distance:c,distanceToRay:Math.sqrt(o),point:l,index:e,face:null,faceIndex:null,barycoord:null,object:a})}}var Es=class extends Kt{constructor(e=[],t=oi,i,r,s,a,o,l,c,d){super(e,t,i,r,s,a,o,l,c,d),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Cs=class extends Kt{constructor(e,t,i,r,s,a,o,l,c){super(e,t,i,r,s,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}};var si=class extends Kt{constructor(e,t,i=Cn,r,s,a,o=Lt,l=Lt,c,d=Vn,u=1){if(d!==Vn&&d!==Xn)throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");let h={width:e,height:t,depth:u};super(h,r,s,a,o,l,d,i,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Ir(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},Rs=class extends si{constructor(e,t=Cn,i=oi,r,s,a=Lt,o=Lt,l,c=Vn){let d={width:e,height:e,depth:1},u=[d,d,d,d,d,d];super(e,e,t,i,r,s,a,o,l,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Is=class extends Kt{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},Dr=class n extends Gt{constructor(e=1,t=1,i=1,r=1,s=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:i,widthSegments:r,heightSegments:s,depthSegments:a};let o=this;r=Math.floor(r),s=Math.floor(s),a=Math.floor(a);let l=[],c=[],d=[],u=[],h=0,p=0;x("z","y","x",-1,-1,i,t,e,a,s,0),x("z","y","x",1,-1,i,t,-e,a,s,1),x("x","z","y",1,1,e,i,t,r,a,2),x("x","z","y",1,-1,e,i,-t,r,a,3),x("x","y","z",1,-1,e,t,i,r,s,4),x("x","y","z",-1,-1,e,t,-i,r,s,5),this.setIndex(l),this.setAttribute("position",new St(c,3)),this.setAttribute("normal",new St(d,3)),this.setAttribute("uv",new St(u,2));function x(v,f,m,y,k,A,M,S,g,_,L){let C=A/g,B=M/_,W=A/2,F=M/2,Y=S/2,K=g+1,O=_+1,I=0,$=0,V=new ie;for(let Z=0;Z<O;Z++){let de=Z*B-F;for(let be=0;be<K;be++){let Ce=be*C-W;V[v]=Ce*y,V[f]=de*k,V[m]=Y,c.push(V.x,V.y,V.z),V[v]=0,V[f]=0,V[m]=S>0?1:-1,d.push(V.x,V.y,V.z),u.push(be/g),u.push(1-Z/_),I+=1}}for(let Z=0;Z<_;Z++)for(let de=0;de<g;de++){let be=h+de+K*Z,Ce=h+de+K*(Z+1),ee=h+(de+1)+K*(Z+1),q=h+(de+1)+K*Z;l.push(be,Ce,q),l.push(Ce,ee,q),$+=6}o.addGroup(p,$,L),p+=$,h+=I}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}};var Ls=class n extends Gt{constructor(e=1,t=1,i=1,r=32,s=1,a=!1,o=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:i,radialSegments:r,heightSegments:s,openEnded:a,thetaStart:o,thetaLength:l};let c=this;r=Math.floor(r),s=Math.floor(s);let d=[],u=[],h=[],p=[],x=0,v=[],f=i/2,m=0;y(),a===!1&&(e>0&&k(!0),t>0&&k(!1)),this.setIndex(d),this.setAttribute("position",new St(u,3)),this.setAttribute("normal",new St(h,3)),this.setAttribute("uv",new St(p,2));function y(){let A=new ie,M=new ie,S=0,g=(t-e)/i;for(let _=0;_<=s;_++){let L=[],C=_/s,B=C*(t-e)+e;for(let W=0;W<=r;W++){let F=W/r,Y=F*l+o,K=Math.sin(Y),O=Math.cos(Y);M.x=B*K,M.y=-C*i+f,M.z=B*O,u.push(M.x,M.y,M.z),A.set(K,g,O).normalize(),h.push(A.x,A.y,A.z),p.push(F,1-C),L.push(x++)}v.push(L)}for(let _=0;_<r;_++)for(let L=0;L<s;L++){let C=v[L][_],B=v[L+1][_],W=v[L+1][_+1],F=v[L][_+1];(e>0||L!==0)&&(d.push(C,B,F),S+=3),(t>0||L!==s-1)&&(d.push(B,W,F),S+=3)}c.addGroup(m,S,0),m+=S}function k(A){let M=x,S=new it,g=new ie,_=0,L=A===!0?e:t,C=A===!0?1:-1;for(let W=1;W<=r;W++)u.push(0,f*C,0),h.push(0,C,0),p.push(.5,.5),x++;let B=x;for(let W=0;W<=r;W++){let Y=W/r*l+o,K=Math.cos(Y),O=Math.sin(Y);g.x=L*O,g.y=f*C,g.z=L*K,u.push(g.x,g.y,g.z),h.push(0,C,0),S.x=K*.5+.5,S.y=O*.5*C+.5,p.push(S.x,S.y),x++}for(let W=0;W<r;W++){let F=M+W,Y=B+W;A===!0?d.push(Y,Y+1,F):d.push(Y+1,Y,F),_+=3}c.addGroup(m,_,A===!0?1:2),m+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}};var To=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){et("Curve: .getPoint() not implemented.")}getPointAt(e,t){let i=this.getUtoTmapping(e);return this.getPoint(i,t)}getPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPoint(i/e));return t}getSpacedPoints(e=5){let t=[];for(let i=0;i<=e;i++)t.push(this.getPointAt(i/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],i,r=this.getPoint(0),s=0;t.push(0);for(let a=1;a<=e;a++)i=this.getPoint(a/e),s+=i.distanceTo(r),t.push(s),r=i;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let i=this.getLengths(),r=0,s=i.length,a;t?a=t:a=e*i[s-1];let o=0,l=s-1,c;for(;o<=l;)if(r=Math.floor(o+(l-o)/2),c=i[r]-a,c<0)o=r+1;else if(c>0)l=r-1;else{l=r;break}if(r=l,i[r]===a)return r/(s-1);let d=i[r],h=i[r+1]-d,p=(a-d)/h;return(r+p)/(s-1)}getTangent(e,t){let r=e-1e-4,s=e+1e-4;r<0&&(r=0),s>1&&(s=1);let a=this.getPoint(r),o=this.getPoint(s),l=t||(a.isVector2?new it:new ie);return l.copy(o).sub(a).normalize(),l}getTangentAt(e,t){let i=this.getUtoTmapping(e);return this.getTangent(i,t)}computeFrenetFrames(e,t=!1){let i=new ie,r=[],s=[],a=[],o=new ie,l=new vt;for(let p=0;p<=e;p++){let x=p/e;r[p]=this.getTangentAt(x,new ie)}s[0]=new ie,a[0]=new ie;let c=Number.MAX_VALUE,d=Math.abs(r[0].x),u=Math.abs(r[0].y),h=Math.abs(r[0].z);d<=c&&(c=d,i.set(1,0,0)),u<=c&&(c=u,i.set(0,1,0)),h<=c&&i.set(0,0,1),o.crossVectors(r[0],i).normalize(),s[0].crossVectors(r[0],o),a[0].crossVectors(r[0],s[0]);for(let p=1;p<=e;p++){if(s[p]=s[p-1].clone(),a[p]=a[p-1].clone(),o.crossVectors(r[p-1],r[p]),o.length()>Number.EPSILON){o.normalize();let x=Math.acos(ct(r[p-1].dot(r[p]),-1,1));s[p].applyMatrix4(l.makeRotationAxis(o,x))}a[p].crossVectors(r[p],s[p])}if(t===!0){let p=Math.acos(ct(s[0].dot(s[e]),-1,1));p/=e,r[0].dot(o.crossVectors(s[0],s[e]))>0&&(p=-p);for(let x=1;x<=e;x++)s[x].applyMatrix4(l.makeRotationAxis(r[x],p*x)),a[x].crossVectors(r[x],s[x])}return{tangents:r,normals:s,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}};function Id(){let n=0,e=0,t=0,i=0;function r(s,a,o,l){n=s,e=o,t=-3*s+3*a-2*o-l,i=2*s-2*a+o+l}return{initCatmullRom:function(s,a,o,l,c){r(a,o,c*(o-s),c*(l-a))},initNonuniformCatmullRom:function(s,a,o,l,c,d,u){let h=(a-s)/c-(o-s)/(c+d)+(o-a)/d,p=(o-a)/d-(l-a)/(d+u)+(l-o)/u;h*=d,p*=d,r(a,o,h,p)},calc:function(s){let a=s*s,o=a*s;return n+e*s+t*a+i*o}}}var pp=new ie,fp=new ie,Wc=new Id,qc=new Id,Xc=new Id,Ps=class extends To{constructor(e=[],t=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=i,this.tension=r}getPoint(e,t=new ie){let i=t,r=this.points,s=r.length,a=(s-(this.closed?0:1))*e,o=Math.floor(a),l=a-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/s)+1)*s:l===0&&o===s-1&&(o=s-2,l=1);let c,d;this.closed||o>0?c=r[(o-1)%s]:(fp.subVectors(r[0],r[1]).add(r[0]),c=fp);let u=r[o%s],h=r[(o+1)%s];if(this.closed||o+2<s?d=r[(o+2)%s]:(pp.subVectors(r[s-1],r[s-2]).add(r[s-1]),d=pp),this.curveType==="centripetal"||this.curveType==="chordal"){let p=this.curveType==="chordal"?.5:.25,x=Math.pow(c.distanceToSquared(u),p),v=Math.pow(u.distanceToSquared(h),p),f=Math.pow(h.distanceToSquared(d),p);v<1e-4&&(v=1),x<1e-4&&(x=v),f<1e-4&&(f=v),Wc.initNonuniformCatmullRom(c.x,u.x,h.x,d.x,x,v,f),qc.initNonuniformCatmullRom(c.y,u.y,h.y,d.y,x,v,f),Xc.initNonuniformCatmullRom(c.z,u.z,h.z,d.z,x,v,f)}else this.curveType==="catmullrom"&&(Wc.initCatmullRom(c.x,u.x,h.x,d.x,this.tension),qc.initCatmullRom(c.y,u.y,h.y,d.y,this.tension),Xc.initCatmullRom(c.z,u.z,h.z,d.z,this.tension));return i.set(Wc.calc(l),qc.calc(l),Xc.calc(l)),i}copy(e){super.copy(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(r.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,i=this.points.length;t<i;t++){let r=this.points[t];e.points.push(r.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,i=e.points.length;t<i;t++){let r=e.points[t];this.points.push(new ie().fromArray(r))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};var Ns=class n extends Gt{constructor(e=[new it(0,-.5),new it(.5,0),new it(0,.5)],t=12,i=0,r=Math.PI*2){super(),this.type="LatheGeometry",this.parameters={points:e,segments:t,phiStart:i,phiLength:r},t=Math.floor(t),r=ct(r,0,Math.PI*2);let s=[],a=[],o=[],l=[],c=[],d=1/t,u=new ie,h=new it,p=new ie,x=new ie,v=new ie,f=0,m=0;for(let y=0;y<=e.length-1;y++)switch(y){case 0:f=e[y+1].x-e[y].x,m=e[y+1].y-e[y].y,p.x=m*1,p.y=-f,p.z=m*0,v.copy(p),p.normalize(),l.push(p.x,p.y,p.z);break;case e.length-1:v.normalize(),l.push(v.x,v.y,v.z);break;default:f=e[y+1].x-e[y].x,m=e[y+1].y-e[y].y,p.x=m*1,p.y=-f,p.z=m*0,x.copy(p),p.x+=v.x,p.y+=v.y,p.z+=v.z,p.normalize(),l.push(p.x,p.y,p.z),v.copy(x)}for(let y=0;y<=t;y++){let k=i+y*d*r,A=Math.sin(k),M=Math.cos(k);for(let S=0;S<=e.length-1;S++){u.x=e[S].x*A,u.y=e[S].y,u.z=e[S].x*M,a.push(u.x,u.y,u.z),h.x=y/t,h.y=S/(e.length-1),o.push(h.x,h.y);let g=l[3*S+0]*A,_=l[3*S+1],L=l[3*S+0]*M;c.push(g,_,L)}}for(let y=0;y<t;y++)for(let k=0;k<e.length-1;k++){let A=k+y*e.length,M=A,S=A+e.length,g=A+e.length+1,_=A+1;s.push(M,S,_),s.push(g,_,S)}this.setIndex(s),this.setAttribute("position",new St(a,3)),this.setAttribute("uv",new St(o,2)),this.setAttribute("normal",new St(c,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.points,e.segments,e.phiStart,e.phiLength)}};var $i=class n extends Gt{constructor(e=1,t=1,i=1,r=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:i,heightSegments:r};let s=e/2,a=t/2,o=Math.floor(i),l=Math.floor(r),c=o+1,d=l+1,u=e/o,h=t/l,p=[],x=[],v=[],f=[];for(let m=0;m<d;m++){let y=m*h-a;for(let k=0;k<c;k++){let A=k*u-s;x.push(A,-y,0),v.push(0,0,1),f.push(k/o),f.push(1-m/l)}}for(let m=0;m<l;m++)for(let y=0;y<o;y++){let k=y+c*m,A=y+c*(m+1),M=y+1+c*(m+1),S=y+1+c*m;p.push(k,A,S),p.push(A,M,S)}this.setIndex(p),this.setAttribute("position",new St(x,3)),this.setAttribute("normal",new St(v,3)),this.setAttribute("uv",new St(f,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.width,e.height,e.widthSegments,e.heightSegments)}};var Ur=class n extends Gt{constructor(e=1,t=32,i=16,r=0,s=Math.PI*2,a=0,o=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:i,phiStart:r,phiLength:s,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),i=Math.max(2,Math.floor(i));let l=Math.min(a+o,Math.PI),c=0,d=[],u=new ie,h=new ie,p=[],x=[],v=[],f=[];for(let m=0;m<=i;m++){let y=[],k=m/i,A=a+k*o,M=e*Math.cos(A),S=Math.sqrt(e*e-M*M),g=0;m===0&&a===0?g=.5/t:m===i&&l===Math.PI&&(g=-.5/t);for(let _=0;_<=t;_++){let L=_/t,C=r+L*s;u.x=-S*Math.cos(C),u.y=M,u.z=S*Math.sin(C),x.push(u.x,u.y,u.z),h.copy(u).normalize(),v.push(h.x,h.y,h.z),f.push(L+g,1-k),y.push(c++)}d.push(y)}for(let m=0;m<i;m++)for(let y=0;y<t;y++){let k=d[m][y+1],A=d[m][y],M=d[m+1][y],S=d[m+1][y+1];(m!==0||a>0)&&p.push(k,A,S),(m!==i-1||l<Math.PI)&&p.push(A,M,S)}this.setIndex(p),this.setAttribute("position",new St(x,3)),this.setAttribute("normal",new St(v,3)),this.setAttribute("uv",new St(f,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new n(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}};function Qi(n){let e={};for(let t in n){e[t]={};for(let i in n[t]){let r=n[t][i];if(mp(r))r.isRenderTargetTexture?(et("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=r.clone();else if(Array.isArray(r))if(mp(r[0])){let s=[];for(let a=0,o=r.length;a<o;a++)s[a]=r[a].clone();e[t][i]=s}else e[t][i]=r.slice();else e[t][i]=r}}return e}function Yt(n){let e={};for(let t=0;t<n.length;t++){let i=Qi(n[t]);for(let r in i)e[r]=i[r]}return e}function mp(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function m0(n){let e=[];for(let t=0;t<n.length;t++)e.push(n[t].clone());return e}function Ld(n){let e=n.getRenderTarget();return e===null?n.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:mt.workingColorSpace}var hf={clone:Qi,merge:Yt},g0=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,x0=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,cn=class extends ri{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=g0,this.fragmentShader=x0,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Qi(e.uniforms),this.uniformsGroups=m0(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let r in this.uniforms){let a=this.uniforms[r].value;a&&a.isTexture?t.uniforms[r]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[r]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[r]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[r]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[r]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[r]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[r]={type:"m4",value:a.toArray()}:t.uniforms[r]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let i={};for(let r in this.extensions)this.extensions[r]===!0&&(i[r]=!0);return Object.keys(i).length>0&&(t.extensions=i),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let i in e.uniforms){let r=e.uniforms[i];switch(this.uniforms[i]={},r.type){case"t":this.uniforms[i].value=t[r.value]||null;break;case"c":this.uniforms[i].value=new st().setHex(r.value);break;case"v2":this.uniforms[i].value=new it().fromArray(r.value);break;case"v3":this.uniforms[i].value=new ie().fromArray(r.value);break;case"v4":this.uniforms[i].value=new At().fromArray(r.value);break;case"m3":this.uniforms[i].value=new rt().fromArray(r.value);break;case"m4":this.uniforms[i].value=new vt().fromArray(r.value);break;default:this.uniforms[i].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let i in e.extensions)this.extensions[i]=e.extensions[i];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},Ao=class extends cn{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}},ai=class extends ri{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new st(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new st(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Tl,this.normalScale=new it(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new ni,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}};var ko=class extends ri{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Yp,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Eo=class extends ri{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function Sr(n,e){return!n||n.constructor===e?n:typeof e.BYTES_PER_ELEMENT=="number"?new e(n):Array.prototype.slice.call(n)}function no(n){return n!==void 0&&n.inTangents!==void 0&&n.outTangents!==void 0}var Ai=class{constructor(e,t,i,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new t.constructor(i),this.sampleValues=t,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,i=this._cachedIndex,r=t[i],s=t[i-1];n:{e:{let a;t:{i:if(!(e<r)){for(let o=i+2;;){if(r===void 0){if(e<s)break i;return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===o)break;if(s=r,r=t[++i],e<r)break e}a=t.length;break t}if(!(e>=s)){let o=t[1];e<o&&(i=2,s=o);for(let l=i-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(r=s,s=t[--i-1],e>=s)break e}a=i,i=0;break t}break n}for(;i<a;){let o=i+a>>>1;e<t[o]?a=o:i=o+1}if(r=t[i],s=t[i-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,s,r)}return this.interpolate_(i,s,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,r=this.valueSize,s=e*r;for(let a=0;a!==r;++a)t[a]=i[s+a];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Co=class extends Ai{constructor(e,t,i,r){super(e,t,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Zc,endingEnd:Zc}}intervalChanged_(e,t,i){let r=this.parameterPositions,s=e-2,a=e+1,o=r[s],l=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case jc:s=e,o=2*t-i;break;case Jc:s=r.length-2,o=t+r[s]-r[s+1];break;default:s=e,o=i}if(l===void 0)switch(this.getSettings_().endingEnd){case jc:a=e,l=2*i-t;break;case Jc:a=1,l=i+r[1]-r[0];break;default:a=e-1,l=t}let c=(i-t)*.5,d=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(l-i),this._offsetPrev=s*d,this._offsetNext=a*d}interpolate_(e,t,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,d=this._offsetPrev,u=this._offsetNext,h=this._weightPrev,p=this._weightNext,x=(i-t)/(r-t),v=x*x,f=v*x,m=-h*f+2*h*v-h*x,y=(1+h)*f+(-1.5-2*h)*v+(-.5+h)*x+1,k=(-1-p)*f+(1.5+p)*v+.5*x,A=p*f-p*v;for(let M=0;M!==o;++M)s[M]=m*a[d+M]+y*a[c+M]+k*a[l+M]+A*a[u+M];return s}},Ro=class extends Ai{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,d=(i-t)/(r-t),u=1-d;for(let h=0;h!==o;++h)s[h]=a[c+h]*u+a[l+h]*d;return s}},Io=class extends Ai{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e){return this.copySampleValue_(e-1)}},Lo=class extends Ai{interpolate_(e,t,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=e*o,c=l-o,d=this.inTangents,u=this.outTangents;if(!d||!u){let x=(i-t)/(r-t),v=1-x;for(let f=0;f!==o;++f)s[f]=a[c+f]*v+a[l+f]*x;return s}let h=o*2,p=e-1;for(let x=0;x!==o;++x){let v=a[c+x],f=a[l+x],m=p*h+x*2,y=u[m],k=u[m+1],A=e*h+x*2,M=d[A],S=d[A+1],g=v0(i,t,y,M,r);s[x]=uf(g,v,k,S,f)}return s}};function uf(n,e,t,i,r){let s=1-n;return s*s*s*e+3*s*s*n*t+3*s*n*n*i+n*n*n*r}function b0(n,e,t,i,r){let s=1-n;return 3*s*s*(t-e)+6*s*n*(i-t)+3*n*n*(r-i)}function v0(n,e,t,i,r){let s=(n-e)/(r-e);for(let a=0;a<8;a++){let o=uf(s,e,t,i,r)-n;if(Math.abs(o)<1e-10)break;let l=b0(s,e,t,i,r);if(Math.abs(l)<1e-10)break;s=Math.max(0,Math.min(1,s-o/l))}return s}var dn=class{constructor(e,t,i,r){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=Sr(t,this.TimeBufferType),this.values=Sr(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,i;if(t.toJSON!==this.toJSON)i=t.toJSON(e);else{i={name:e.name,times:Sr(e.times,Array),values:Sr(e.values,Array)};let r=e.getInterpolation();r!==e.DefaultInterpolation&&(i.interpolation=r),no(e.settings)&&(i.settings={inTangents:Sr(e.settings.inTangents,Array),outTangents:Sr(e.settings.outTangents,Array)})}return i.type=e.ValueTypeName,i}InterpolantFactoryMethodDiscrete(e){return new Io(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Ro(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Co(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Lo(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case ms:t=this.InterpolantFactoryMethodDiscrete;break;case bo:t=this.InterpolantFactoryMethodLinear;break;case ao:t=this.InterpolantFactoryMethodSmooth;break;case Yc:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return et("KeyframeTrack:",i),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ms;case this.InterpolantFactoryMethodLinear:return bo;case this.InterpolantFactoryMethodSmooth:return ao;case this.InterpolantFactoryMethodBezier:return Yc}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]+=e;no(this.settings)&&(gp(this.settings.inTangents,e),gp(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let i=0,r=t.length;i!==r;++i)t[i]*=e;no(this.settings)&&(xp(this.settings.inTangents,e),xp(this.settings.outTangents,e))}return this}trim(e,t){let i=this.times,r=i.length,s=0,a=r-1;for(;s!==r&&i[s]<e;)++s;for(;a!==-1&&i[a]>t;)--a;if(++a,s!==0||a!==r){s>=a&&(a=Math.max(a,1),s=a-1);let o=this.getValueSize();this.times=i.slice(s,a),this.values=this.values.slice(s*o,a*o)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(Qe("KeyframeTrack: Invalid value size in track.",this),e=!1);let i=this.times,r=this.values,s=i.length;s===0&&(Qe("KeyframeTrack: Track is empty.",this),e=!1);let a=null;for(let o=0;o!==s;o++){let l=i[o];if(typeof l=="number"&&isNaN(l)){Qe("KeyframeTrack: Time is not a valid number.",this,o,l),e=!1;break}if(a!==null&&a>l){Qe("KeyframeTrack: Out of order keys.",this,o,l,a),e=!1;break}a=l}if(r!==void 0&&Pg(r))for(let o=0,l=r.length;o!==l;++o){let c=r[o];if(isNaN(c)){Qe("KeyframeTrack: Value is not a valid number.",this,o,c),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===ao,s=e.length-1,a=1;for(let o=1;o<s;++o){let l=!1,c=e[o],d=e[o+1];if(c!==d&&(o!==1||c!==e[0]))if(r)l=!0;else{let u=o*i,h=u-i,p=u+i;for(let x=0;x!==i;++x){let v=t[u+x];if(v!==t[h+x]||v!==t[p+x]){l=!0;break}}}if(l){if(o!==a){e[a]=e[o];let u=o*i,h=a*i;for(let p=0;p!==i;++p)t[h+p]=t[u+p]}++a}}if(s>0){e[a]=e[s];for(let o=s*i,l=a*i,c=0;c!==i;++c)t[l+c]=t[o+c];++a}return a!==e.length?(this.times=e.slice(0,a),this.values=t.slice(0,a*i)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),i=this.constructor,r=new i(this.name,e,t);return r.createInterpolant=this.createInterpolant,no(this.settings)&&(r.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),r}};function gp(n,e){for(let t=0,i=n.length;t!==i;t+=2)n[t]+=e}function xp(n,e){for(let t=0,i=n.length;t!==i;t+=2)n[t]*=e}dn.prototype.ValueTypeName="";dn.prototype.TimeBufferType=Float32Array;dn.prototype.ValueBufferType=Float32Array;dn.prototype.DefaultInterpolation=bo;var ki=class extends dn{constructor(e,t,i){super(e,t,i)}};ki.prototype.ValueTypeName="bool";ki.prototype.ValueBufferType=Array;ki.prototype.DefaultInterpolation=ms;ki.prototype.InterpolantFactoryMethodLinear=void 0;ki.prototype.InterpolantFactoryMethodSmooth=void 0;var Po=class extends dn{constructor(e,t,i,r){super(e,t,i,r)}};Po.prototype.ValueTypeName="color";var No=class extends dn{constructor(e,t,i,r){super(e,t,i,r)}};No.prototype.ValueTypeName="number";var Do=class extends Ai{constructor(e,t,i,r){super(e,t,i,r)}interpolate_(e,t,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(i-t)/(r-t),c=e*o;for(let d=c+o;c!==d;c+=4)Gn.slerpFlat(s,0,a,c-o,a,c,l);return s}},Ds=class extends dn{constructor(e,t,i,r){super(e,t,i,r)}InterpolantFactoryMethodLinear(e){return new Do(this.times,this.values,this.getValueSize(),e)}};Ds.prototype.ValueTypeName="quaternion";Ds.prototype.InterpolantFactoryMethodSmooth=void 0;var Ei=class extends dn{constructor(e,t,i){super(e,t,i)}};Ei.prototype.ValueTypeName="string";Ei.prototype.ValueBufferType=Array;Ei.prototype.DefaultInterpolation=ms;Ei.prototype.InterpolantFactoryMethodLinear=void 0;Ei.prototype.InterpolantFactoryMethodSmooth=void 0;var Uo=class extends dn{constructor(e,t,i,r){super(e,t,i,r)}};Uo.prototype.ValueTypeName="vector";var Fo=class{constructor(e,t,i){let r=this,s=!1,a=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this._abortController=null,this.itemStart=function(d){o++,s===!1&&r.onStart!==void 0&&r.onStart(d,a,o),s=!0},this.itemEnd=function(d){a++,r.onProgress!==void 0&&r.onProgress(d,a,o),a===o&&(s=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(d){r.onError!==void 0&&r.onError(d)},this.resolveURL=function(d){return d=d.normalize("NFC"),l?l(d):d},this.setURLModifier=function(d){return l=d,this},this.addHandler=function(d,u){return c.push(d,u),this},this.removeHandler=function(d){let u=c.indexOf(d);return u!==-1&&c.splice(u,2),this},this.getHandler=function(d){for(let u=0,h=c.length;u<h;u+=2){let p=c[u],x=c[u+1];if(p.global&&(p.lastIndex=0),p.test(d))return x}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},pf=new Fo,Oo=class{constructor(e){this.manager=e!==void 0?e:pf,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let i=this;return new Promise(function(r,s){i.load(e,r,t,s)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};Oo.DEFAULT_MATERIAL_NAME="__DEFAULT";var Us=class extends Qt{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new st(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Fs=class extends Us{constructor(e,t,i){super(e,i),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Qt.DEFAULT_UP),this.updateMatrix(),this.groundColor=new st(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},$c=new vt,bp=new ie,vp=new ie,Bo=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new it(512,512),this.mapType=rn,this.map=null,this.mapPass=null,this.matrix=new vt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Ti,this._frameExtents=new it(1,1),this._viewportCount=1,this._viewports=[new At(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;bp.setFromMatrixPosition(e.matrixWorld),t.position.copy(bp),vp.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(vp),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,i,r){$c.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),i.setFromProjectionMatrix($c,e.coordinateSystem,e.reversedDepth);let s=this._frameExtents,a=r?r.z/s.x:1,o=r?r.w/s.y:1,l=r?r.x/s.x:0,c=r?r.y/s.y:0;e.coordinateSystem===Er||e.reversedDepth?t.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+l,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply($c)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},io=new ie,ro=new Gn,Fn=new ie,Os=class extends Qt{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new vt,this.projectionMatrix=new vt,this.projectionMatrixInverse=new vt,this.coordinateSystem=bn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(io,ro,Fn),Fn.x===1&&Fn.y===1&&Fn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(io,ro,Fn.set(1,1,1)).invert()}updateWorldMatrix(e,t,i=!1){let r=super.updateWorldMatrix(e,t,i);return this.matrixWorld.decompose(io,ro,Fn),Fn.x===1&&Fn.y===1&&Fn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(io,ro,Fn.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},Mi=new ie,yp=new it,_p=new it,on=class extends Os{constructor(e=50,t=1,i=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=i,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=Rr*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(ps*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Rr*2*Math.atan(Math.tan(ps*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,i){Mi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Mi.x,Mi.y).multiplyScalar(-e/Mi.z),Mi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),i.set(Mi.x,Mi.y).multiplyScalar(-e/Mi.z)}getViewSize(e,t){return this.getViewBounds(e,yp,_p),t.subVectors(_p,yp)}setViewOffset(e,t,i,r,s,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=s,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(ps*.5*this.fov)/this.zoom,i=2*t,r=this.aspect*i,s=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let l=a.fullWidth,c=a.fullHeight;s+=a.offsetX*r/l,t-=a.offsetY*i/c,r*=a.width/l,i*=a.height/c}let o=this.filmOffset;o!==0&&(s+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(s,s+r,t,t-i,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}};var Yi=class extends Os{constructor(e=-1,t=1,i=1,r=-1,s=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=i,this.bottom=r,this.near=s,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,i,r,s,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=i,this.view.offsetY=r,this.view.width=s,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),i=(this.right+this.left)/2,r=(this.top+this.bottom)/2,s=i-e,a=i+e,o=r+t,l=r-t;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,d=(this.top-this.bottom)/this.view.fullHeight/this.zoom;s+=c*this.view.offsetX,a=s+c*this.view.width,o-=d*this.view.offsetY,l=o-d*this.view.height}this.projectionMatrix.makeOrthographic(s,a,o,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Qc=class extends Bo{constructor(){super(new Yi(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Bs=class extends Us{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Qt.DEFAULT_UP),this.updateMatrix(),this.target=new Qt,this.shadow=new Qc}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}};var Mr=-90,Tr=1,Fr=class extends Qt{constructor(e,t,i){super(),this.type="CubeCamera",this.renderTarget=i,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new on(Mr,Tr,e,t);r.layers=this.layers,this.add(r);let s=new on(Mr,Tr,e,t);s.layers=this.layers,this.add(s);let a=new on(Mr,Tr,e,t);a.layers=this.layers,this.add(a);let o=new on(Mr,Tr,e,t);o.layers=this.layers,this.add(o);let l=new on(Mr,Tr,e,t);l.layers=this.layers,this.add(l);let c=new on(Mr,Tr,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[i,r,s,a,o,l]=t;for(let c of t)this.remove(c);if(e===bn)i.up.set(0,1,0),i.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),s.up.set(0,0,-1),s.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===Er)i.up.set(0,-1,0),i.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),s.up.set(0,0,1),s.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(let c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:i,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[s,a,o,l,c,d]=this.children,u=e.getRenderTarget(),h=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),x=e.xr.enabled;e.xr.enabled=!1;let v=i.texture.mipmapsAutoUpdate;i.texture.mipmapsAutoUpdate=!1;let f=!1;e.isWebGLRenderer===!0?f=e.state.buffers.depth.getReversed():f=e.reversedDepthBuffer,e.setRenderTarget(i,0,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(i,1,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(i,2,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(i,3,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(i,4,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),i.texture.mipmapsAutoUpdate=v,e.setRenderTarget(i,5,r),f&&e.autoClear===!1&&e.clearDepth(),e.render(t,d),e.setRenderTarget(u,h,p),e.xr.enabled=x,i.texture.needsPMREMUpdate=!0}},zo=class extends on{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}};var Pd="\\[\\]\\.:\\/",y0=new RegExp("["+Pd+"]","g"),Nd="[^"+Pd+"]",_0="[^"+Pd.replace("\\.","")+"]",w0=/((?:WC+[\/:])*)/.source.replace("WC",Nd),S0=/(WCOD+)?/.source.replace("WCOD",_0),M0=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Nd),T0=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Nd),A0=new RegExp("^"+w0+S0+M0+T0+"$"),k0=["material","materials","bones","map"],so=["__proto__","constructor","prototype"],ed=class{constructor(e,t,i){let r=i||Et.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let i=this._targetGroup.nCachedObjects_,r=this._bindings[i];r!==void 0&&r.getValue(e,t)}setValue(e,t){let i=this._bindings;for(let r=this._targetGroup.nCachedObjects_,s=i.length;r!==s;++r)i[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].unbind()}},Et=class n{constructor(e,t,i){this.path=t,this.parsedPath=i||n.parseTrackName(t),this.node=n.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,i){return e&&e.isAnimationObjectGroup?new n.Composite(e,t,i):new n(e,t,i)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(y0,"")}static parseTrackName(e){let t=A0.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let i={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let s=i.nodeName.substring(r+1);k0.indexOf(s)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=s)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return i}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let i=e.skeleton.getBoneByName(t);if(i!==void 0)return i}if(e.children){let i=function(s){for(let a=0;a<s.length;a++){let o=s[a];if(o.name===t||o.uuid===t)return o;let l=i(o.children);if(l)return l}return null},r=i(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)e[t++]=i[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,i=t.objectName,r=t.propertyName,s=t.propertyIndex;if(e||(e=n.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){et("PropertyBinding: No target node found for track: "+this.path+".");return}if(so.includes(i)||so.includes(t.objectIndex)||so.includes(r)||so.includes(s)){Qe("PropertyBinding: Can not bind to unsafe property for track: "+this.path+".");return}if(i){let c=t.objectIndex;switch(i){case"materials":if(!e.material){Qe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Qe("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Qe("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let d=0;d<e.length;d++)if(e[d].name===c){c=d;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Qe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Qe("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[i]===void 0){Qe("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[i]}if(c!==void 0){if(e[c]===void 0){Qe("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}let a=e[r];if(a===void 0){let c=t.nodeName;Qe("PropertyBinding: Trying to update property for track: "+c+"."+r+" but it wasn't found.",e);return}let o=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?o=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(s!==void 0){if(r==="morphTargetInfluences"){if(!e.geometry){Qe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Qe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[s]!==void 0&&(s=e.morphTargetDictionary[s])}if(a[s]===void 0){Qe("PropertyBinding: Trying to update property index for track: "+this.path+" but it wasn't found.",e);return}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=s}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=r;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Et.Composite=ed;Et.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Et.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Et.prototype.GetterByBindingType=[Et.prototype._getValue_direct,Et.prototype._getValue_array,Et.prototype._getValue_arrayElement,Et.prototype._getValue_toArray];Et.prototype.SetterByBindingTypeAndVersioning=[[Et.prototype._setValue_direct,Et.prototype._setValue_direct_setNeedsUpdate,Et.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Et.prototype._setValue_array,Et.prototype._setValue_array_setNeedsUpdate,Et.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Et.prototype._setValue_arrayElement,Et.prototype._setValue_arrayElement_setNeedsUpdate,Et.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Et.prototype._setValue_fromArray,Et.prototype._setValue_fromArray_setNeedsUpdate,Et.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var h_=new Float32Array(1);var wp=new vt,zs=class{constructor(e,t,i=0,r=1/0){this.ray=new Nr(e,t),this.near=i,this.far=r,this.camera=null,this.layers=new Lr,this.params={Mesh:{},Line:{threshold:1},LOD:{},Points:{threshold:1},Sprite:{}}}set(e,t){this.ray.set(e,t)}setFromCamera(e,t){t.isPerspectiveCamera?(this.ray.origin.setFromMatrixPosition(t.matrixWorld),this.ray.direction.set(e.x,e.y,.5).unproject(t).sub(this.ray.origin).normalize(),this.camera=t):t.isOrthographicCamera?(this.ray.origin.set(e.x,e.y,t.projectionMatrix.elements[14]).unproject(t),this.ray.direction.set(0,0,-1).transformDirection(t.matrixWorld),this.camera=t):Qe("Raycaster: Unsupported camera type: "+t.type)}setFromXRController(e){return wp.identity().extractRotation(e.matrixWorld),this.ray.origin.setFromMatrixPosition(e.matrixWorld),this.ray.direction.set(0,0,-1).applyMatrix4(wp),this}intersectObject(e,t=!0,i=[]){return td(e,this,i,t),i.sort(Sp),i}intersectObjects(e,t=!0,i=[]){for(let r=0,s=e.length;r<s;r++)td(e[r],this,i,t);return i.sort(Sp),i}};function Sp(n,e){return n.distance-e.distance}function td(n,e,t,i){let r=!0;if(n.layers.test(e.layers)&&n.raycast(e,t)===!1&&(r=!1),r===!0&&i===!0){let s=n.children;for(let a=0,o=s.length;a<o;a++)td(s[a],e,t,!0)}}var nd=class{static{this.prototype.isMatrix2=!0}constructor(e,t,i,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let i=0;i<4;i++)this.elements[i]=e[i+t];return this}set(e,t,i,r){let s=this.elements;return s[0]=e,s[2]=t,s[1]=i,s[3]=r,this}};function Dd(n,e,t,i){let r=E0(i);switch(t){case wd:return n*e;case qo:return n*e/r.components*r.byteLength;case Xo:return n*e/r.components*r.byteLength;case Ii:return n*e*2/r.components*r.byteLength;case $o:return n*e*2/r.components*r.byteLength;case Sd:return n*e*3/r.components*r.byteLength;case In:return n*e*4/r.components*r.byteLength;case Yo:return n*e*4/r.components*r.byteLength;case qs:case Xs:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case $s:case Ys:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case jo:case Ko:return Math.max(n,16)*Math.max(e,8)/4;case Zo:case Jo:return Math.max(n,8)*Math.max(e,8)/2;case Qo:case el:case nl:case il:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*8;case tl:case Zs:case rl:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case sl:return Math.floor((n+3)/4)*Math.floor((e+3)/4)*16;case al:return Math.floor((n+4)/5)*Math.floor((e+3)/4)*16;case ol:return Math.floor((n+4)/5)*Math.floor((e+4)/5)*16;case ll:return Math.floor((n+5)/6)*Math.floor((e+4)/5)*16;case cl:return Math.floor((n+5)/6)*Math.floor((e+5)/6)*16;case dl:return Math.floor((n+7)/8)*Math.floor((e+4)/5)*16;case hl:return Math.floor((n+7)/8)*Math.floor((e+5)/6)*16;case ul:return Math.floor((n+7)/8)*Math.floor((e+7)/8)*16;case pl:return Math.floor((n+9)/10)*Math.floor((e+4)/5)*16;case fl:return Math.floor((n+9)/10)*Math.floor((e+5)/6)*16;case ml:return Math.floor((n+9)/10)*Math.floor((e+7)/8)*16;case gl:return Math.floor((n+9)/10)*Math.floor((e+9)/10)*16;case xl:return Math.floor((n+11)/12)*Math.floor((e+9)/10)*16;case bl:return Math.floor((n+11)/12)*Math.floor((e+11)/12)*16;case vl:case yl:case _l:return Math.ceil(n/4)*Math.ceil(e/4)*16;case wl:case Sl:return Math.ceil(n/4)*Math.ceil(e/4)*8;case js:case Ml:return Math.ceil(n/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function E0(n){switch(n){case rn:case bd:return{byteLength:1,components:1};case zr:case vd:case Rn:return{byteLength:2,components:1};case Go:case Wo:return{byteLength:2,components:4};case Cn:case Ho:case hn:return{byteLength:4,components:1};case yd:case _d:return{byteLength:4,components:3}}throw new Error(`THREE.TextureUtils: Unknown texture type ${n}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"188"}}));typeof window<"u"&&(window.__THREE__?et("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="188");function Df(){let n=null,e=!1,t=null,i=null;function r(s,a){i=n.requestAnimationFrame(r),t(s,a)}return{start:function(){e!==!0&&t!==null&&n!==null&&(i=n.requestAnimationFrame(r),e=!0)},stop:function(){n!==null&&n.cancelAnimationFrame(i),e=!1},setAnimationLoop:function(s){t=s},setContext:function(s){n=s}}}function R0(n){let e=new WeakMap;function t(l,c){let d=l.array,u=l.usage,h=d.byteLength,p=n.createBuffer();n.bindBuffer(c,p),n.bufferData(c,d,u),l.onUploadCallback();let x;if(d instanceof Float32Array)x=n.FLOAT;else if(typeof Float16Array<"u"&&d instanceof Float16Array)x=n.HALF_FLOAT;else if(d instanceof Uint16Array)x=n.UNSIGNED_SHORT;else if(d instanceof Int16Array)x=n.SHORT;else if(d instanceof Uint32Array)x=n.UNSIGNED_INT;else if(d instanceof Int32Array)x=n.INT;else if(d instanceof Int8Array)x=n.BYTE;else if(d instanceof Uint8Array)x=n.UNSIGNED_BYTE;else if(d instanceof Uint8ClampedArray)x=n.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+d);return{buffer:p,type:x,bytesPerElement:d.BYTES_PER_ELEMENT,version:l.version,size:h}}function i(l,c,d){let u=c.array,h=c.updateRanges;if(n.bindBuffer(d,l),h.length===0)n.bufferSubData(d,0,u);else{h.sort(r);let p=0;for(let x=1;x<h.length;x++){let v=h[p],f=h[x];f.start<=v.start+v.count+1?v.count=Math.max(v.count,f.start+f.count-v.start):(++p,h[p]=f)}h.length=p+1;for(let x=0,v=h.length;x<v;x++){let f=h[x];n.bufferSubData(d,f.start*u.BYTES_PER_ELEMENT,u,f.start,f.count)}c.clearUpdateRanges()}c.onUploadCallback()}function r(l,c){return l.start-c.start}function s(l){return l.isInterleavedBufferAttribute&&(l=l.data),e.get(l)}function a(l){l.isInterleavedBufferAttribute&&(l=l.data);let c=e.get(l);c&&(n.deleteBuffer(c.buffer),e.delete(l))}function o(l,c){if(l.isInterleavedBufferAttribute&&(l=l.data),l.isGLBufferAttribute){let u=e.get(l);(!u||u.version<l.version)&&e.set(l,{buffer:l.buffer,type:l.type,bytesPerElement:l.elementSize,version:l.version});return}let d=e.get(l);if(d===void 0)e.set(l,t(l,c));else if(d.version<l.version){if(d.size!==l.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");i(d.buffer,l,c),d.version=l.version}}return{get:s,remove:a,update:o}}var I0=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,L0=`#ifdef USE_ALPHAHASH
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
#endif`,P0=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,N0=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,D0=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,U0=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,F0=`#ifdef USE_AOMAP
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
#endif`,O0=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,B0=`#ifdef USE_BATCHING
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
#endif`,z0=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,V0=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,H0=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,G0=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,W0=`#ifdef USE_IRIDESCENCE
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
#endif`,q0=`#ifdef USE_BUMPMAP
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
#endif`,X0=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,$0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Y0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Z0=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,j0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,J0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,K0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Q0=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,ex=`#define PI 3.141592653589793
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
} // validated`,tx=`vec3 transformedNormal = objectNormal;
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
#endif`,nx=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,ix=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,rx=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,sx=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,ax="gl_FragColor = linearToOutputTexel( gl_FragColor );",ox=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,lx=`#ifdef USE_ENVMAP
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
#endif`,cx=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,dx=`#ifdef USE_ENVMAP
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
#endif`,hx=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,ux=`#ifdef USE_ENVMAP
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
#endif`,px=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fx=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,mx=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,gx=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,xx=`#ifdef USE_GRADIENTMAP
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
}`,bx=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,vx=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,yx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,_x=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,wx=`#ifdef USE_ANISOTROPY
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
#endif`,Sx=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Mx=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Tx=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Ax=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,kx=`PhysicalMaterial material;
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
#endif`,Ex=`uniform sampler2D dfgLUT;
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
}`,Cx=`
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
#endif`,Rx=`#if defined( RE_IndirectDiffuse )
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
#endif`,Ix=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Lx=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Px=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Nx=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Dx=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ux=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Fx=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Ox=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Bx=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,zx=`#if defined( USE_POINTS_UV )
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
#endif`,Vx=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Hx=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Gx=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Wx=`#if defined( USE_MORPHCOLORS )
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
#endif`,qx=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Xx=`#ifdef USE_MORPHTARGETS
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
#endif`,$x=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Yx=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Zx=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,jx=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Jx=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Kx=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,Qx=`#ifdef USE_NORMALMAP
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
#endif`,eb=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,tb=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,nb=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,ib=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,rb=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,sb=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,ab=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,ob=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,lb=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,cb=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,db=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,hb=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,ub=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,pb=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,fb=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,mb=`float getShadowMask() {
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
}`,gb=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,xb=`#ifdef USE_SKINNING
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
#endif`,bb=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,vb=`#ifdef USE_SKINNING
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
#endif`,yb=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,_b=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,wb=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Sb=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Mb=`#ifdef USE_TRANSMISSION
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
#endif`,Tb=`#ifdef USE_TRANSMISSION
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
#endif`,Ab=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,kb=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Eb=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Cb=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Rb=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Ib=`uniform sampler2D t2D;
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
}`,Lb=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Pb=`uniform float backgroundBlurriness;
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
}`,Nb=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Db=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ub=`#include <common>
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
}`,Fb=`#if DEPTH_PACKING == 3200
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
}`,Ob=`#define DISTANCE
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
}`,Bb=`#define DISTANCE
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
}`,zb=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Vb=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Hb=`uniform float scale;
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
}`,Gb=`uniform vec3 diffuse;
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
}`,Wb=`#include <common>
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
}`,qb=`uniform vec3 diffuse;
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
}`,Xb=`#define LAMBERT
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
}`,$b=`#define LAMBERT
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
}`,Yb=`#define MATCAP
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
}`,Zb=`#define MATCAP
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
}`,jb=`#define NORMAL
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
}`,Jb=`#define NORMAL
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
}`,Kb=`#define PHONG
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
}`,Qb=`#define PHONG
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
}`,ev=`#define STANDARD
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
}`,tv=`#define STANDARD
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
}`,nv=`#define TOON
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
}`,iv=`#define TOON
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
}`,rv=`uniform float size;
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
}`,sv=`uniform vec3 diffuse;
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
}`,av=`#include <common>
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
}`,ov=`uniform vec3 color;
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
}`,lv=`uniform float rotation;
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
}`,cv=`uniform vec3 diffuse;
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
}`,dt={alphahash_fragment:I0,alphahash_pars_fragment:L0,alphamap_fragment:P0,alphamap_pars_fragment:N0,alphatest_fragment:D0,alphatest_pars_fragment:U0,aomap_fragment:F0,aomap_pars_fragment:O0,batching_pars_vertex:B0,batching_vertex:z0,begin_vertex:V0,beginnormal_vertex:H0,bsdfs:G0,iridescence_fragment:W0,bumpmap_pars_fragment:q0,clipping_planes_fragment:X0,clipping_planes_pars_fragment:$0,clipping_planes_pars_vertex:Y0,clipping_planes_vertex:Z0,color_fragment:j0,color_pars_fragment:J0,color_pars_vertex:K0,color_vertex:Q0,common:ex,defaultnormal_vertex:tx,displacementmap_pars_vertex:nx,displacementmap_vertex:ix,emissivemap_fragment:rx,emissivemap_pars_fragment:sx,colorspace_fragment:ax,colorspace_pars_fragment:ox,envmap_fragment:lx,envmap_common_pars_fragment:cx,envmap_pars_fragment:dx,envmap_pars_vertex:hx,envmap_physical_pars_fragment:wx,envmap_vertex:ux,fog_vertex:px,fog_pars_vertex:fx,fog_fragment:mx,fog_pars_fragment:gx,gradientmap_pars_fragment:xx,lightmap_pars_fragment:bx,lights_lambert_fragment:vx,lights_lambert_pars_fragment:yx,lights_pars_begin:_x,lights_toon_fragment:Sx,lights_toon_pars_fragment:Mx,lights_phong_fragment:Tx,lights_phong_pars_fragment:Ax,lights_physical_fragment:kx,lights_physical_pars_fragment:Ex,lights_fragment_begin:Cx,lights_fragment_maps:Rx,lights_fragment_end:Ix,lightprobes_pars_fragment:Lx,logdepthbuf_fragment:Px,logdepthbuf_pars_fragment:Nx,logdepthbuf_pars_vertex:Dx,logdepthbuf_vertex:Ux,map_fragment:Fx,map_pars_fragment:Ox,map_particle_fragment:Bx,map_particle_pars_fragment:zx,metalnessmap_fragment:Vx,metalnessmap_pars_fragment:Hx,morphinstance_vertex:Gx,morphcolor_vertex:Wx,morphnormal_vertex:qx,morphtarget_pars_vertex:Xx,morphtarget_vertex:$x,normal_fragment_begin:Yx,normal_fragment_maps:Zx,normal_pars_fragment:jx,normal_pars_vertex:Jx,normal_vertex:Kx,normalmap_pars_fragment:Qx,clearcoat_normal_fragment_begin:eb,clearcoat_normal_fragment_maps:tb,clearcoat_pars_fragment:nb,iridescence_pars_fragment:ib,opaque_fragment:rb,packing:sb,premultiplied_alpha_fragment:ab,project_vertex:ob,dithering_fragment:lb,dithering_pars_fragment:cb,roughnessmap_fragment:db,roughnessmap_pars_fragment:hb,shadowmap_pars_fragment:ub,shadowmap_pars_vertex:pb,shadowmap_vertex:fb,shadowmask_pars_fragment:mb,skinbase_vertex:gb,skinning_pars_vertex:xb,skinning_vertex:bb,skinnormal_vertex:vb,specularmap_fragment:yb,specularmap_pars_fragment:_b,tonemapping_fragment:wb,tonemapping_pars_fragment:Sb,transmission_fragment:Mb,transmission_pars_fragment:Tb,uv_pars_fragment:Ab,uv_pars_vertex:kb,uv_vertex:Eb,worldpos_vertex:Cb,background_vert:Rb,background_frag:Ib,backgroundCube_vert:Lb,backgroundCube_frag:Pb,cube_vert:Nb,cube_frag:Db,depth_vert:Ub,depth_frag:Fb,distance_vert:Ob,distance_frag:Bb,equirect_vert:zb,equirect_frag:Vb,linedashed_vert:Hb,linedashed_frag:Gb,meshbasic_vert:Wb,meshbasic_frag:qb,meshlambert_vert:Xb,meshlambert_frag:$b,meshmatcap_vert:Yb,meshmatcap_frag:Zb,meshnormal_vert:jb,meshnormal_frag:Jb,meshphong_vert:Kb,meshphong_frag:Qb,meshphysical_vert:ev,meshphysical_frag:tv,meshtoon_vert:nv,meshtoon_frag:iv,points_vert:rv,points_frag:sv,shadow_vert:av,shadow_frag:ov,sprite_vert:lv,sprite_frag:cv},ea=class extends ln{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let i={width:e,height:e,depth:1},r=[i,i,i,i,i,i];this.texture=new Es(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let i={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new Dr(5,5,5),s=new cn({name:"CubemapFromEquirect",uniforms:Qi(i.uniforms),vertexShader:i.vertexShader,fragmentShader:i.fragmentShader,side:en,blending:Zi});s.uniforms.tEquirect.value=t;let a=new Nt(r,s),o=t.minFilter;return t.minFilter===Ji&&(t.minFilter=Jt),new Fr(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,i=!0,r=!0){let s=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,i,r);e.setRenderTarget(s)}},Cl=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new Fr(1,10,null),this._boxMesh=new Nt(new Dr(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let i;return e.mapping===oi||e.mapping===Ri?(this._cubemapMaterial===null&&(this._cubemapMaterial=mf(this._name)),i=this._cubemapMaterial,i.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=ff(this._name)),i=this._equirectMaterial),i.uniforms.envMap.value=e,this.render(t,0,i),t}render(e,t,i){let r=this._boxMesh,s=this._cubeCamera;r.material=i,s.renderTarget=e,s.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),s.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=mf(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=ff(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function Rl(n,e,t){return new ea(n,{minFilter:Ji,generateMipmaps:e,type:Rn,colorSpace:gs,depthBuffer:t})}function Gr(n,e,t){return new cn({name:n,uniforms:e,vertexShader:dt.cube_vert,fragmentShader:t,side:en,blending:Zi,depthTest:!1,depthWrite:!1})}function ff(n){return Gr(n+"EquirectangularToCubemap",{envMap:{value:null}},`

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
	`)}function mf(n){return Gr(n+"CubemapToCubemap",{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var dv=256,gf=256,hv=512,Od=class{constructor(e){this._cubeMapGenerator=new Cl(e,"BackgroundBlur"),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,i=null){let r=t*9-1,s=(r<0?Math.max(r+1,0):Math.pow(2,r))/64,a=Math.min(Math.max(Js(6/s),16),dv),o=Math.min(2*a,gf),l=2/o,c=2/a,d=Math.max(Math.sqrt(Math.max(s*s-c*c/3-l*l/6,0)),.25*c);i!==null&&i.width!==a&&(i.dispose(),i=null),i===null&&(i=Rl(a,!1,!1),i.texture.minFilter=Jt);let u=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=uv());let h=this._blurMaterial.uniforms;return h.envMap.value=u.texture,h.falloff.value=-.5/(d*d),h.level.value=Math.log2(u.width/o),h.sourceSize.value=o,h.radius.value=a>16?Math.ceil(4*d/l):0,this._cubeMapGenerator.render(i,0,this._blurMaterial),i}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,r=e.mapping===oi||e.mapping===Ri?t[0].width||t[0].image.width:t.width/8,s=Math.min(Math.max(Js(r),gf),hv);return this._sourceTarget!==null&&this._sourceTarget.width!==s&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=Rl(s,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}};function uv(){return Gr("BackgroundBlur",{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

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
	`)}var ze={common:{diffuse:{value:new st(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new rt},alphaMap:{value:null},alphaMapTransform:{value:new rt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new rt}},envmap:{envMap:{value:null},envMapRotation:{value:new rt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new rt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new rt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new rt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new rt},normalScale:{value:new it(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new rt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new rt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new rt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new rt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new st(16777215)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new st(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new rt},alphaTest:{value:0},uvTransform:{value:new rt}},sprite:{diffuse:{value:new st(16777215)},opacity:{value:1},center:{value:new it(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new rt},alphaMap:{value:null},alphaMapTransform:{value:new rt},alphaTest:{value:0}}},Yn={basic:{uniforms:Yt([ze.common,ze.specularmap,ze.envmap,ze.aomap,ze.lightmap,ze.fog]),vertexShader:dt.meshbasic_vert,fragmentShader:dt.meshbasic_frag},lambert:{uniforms:Yt([ze.common,ze.specularmap,ze.envmap,ze.aomap,ze.lightmap,ze.emissivemap,ze.bumpmap,ze.normalmap,ze.displacementmap,ze.fog,ze.lights,{emissive:{value:new st(0)},envMapIntensity:{value:1}}]),vertexShader:dt.meshlambert_vert,fragmentShader:dt.meshlambert_frag},phong:{uniforms:Yt([ze.common,ze.specularmap,ze.envmap,ze.aomap,ze.lightmap,ze.emissivemap,ze.bumpmap,ze.normalmap,ze.displacementmap,ze.fog,ze.lights,{emissive:{value:new st(0)},specular:{value:new st(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:dt.meshphong_vert,fragmentShader:dt.meshphong_frag},standard:{uniforms:Yt([ze.common,ze.envmap,ze.aomap,ze.lightmap,ze.emissivemap,ze.bumpmap,ze.normalmap,ze.displacementmap,ze.roughnessmap,ze.metalnessmap,ze.fog,ze.lights,{emissive:{value:new st(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:dt.meshphysical_vert,fragmentShader:dt.meshphysical_frag},toon:{uniforms:Yt([ze.common,ze.aomap,ze.lightmap,ze.emissivemap,ze.bumpmap,ze.normalmap,ze.displacementmap,ze.gradientmap,ze.fog,ze.lights,{emissive:{value:new st(0)}}]),vertexShader:dt.meshtoon_vert,fragmentShader:dt.meshtoon_frag},matcap:{uniforms:Yt([ze.common,ze.bumpmap,ze.normalmap,ze.displacementmap,ze.fog,{matcap:{value:null}}]),vertexShader:dt.meshmatcap_vert,fragmentShader:dt.meshmatcap_frag},points:{uniforms:Yt([ze.points,ze.fog]),vertexShader:dt.points_vert,fragmentShader:dt.points_frag},dashed:{uniforms:Yt([ze.common,ze.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:dt.linedashed_vert,fragmentShader:dt.linedashed_frag},depth:{uniforms:Yt([ze.common,ze.displacementmap]),vertexShader:dt.depth_vert,fragmentShader:dt.depth_frag},normal:{uniforms:Yt([ze.common,ze.bumpmap,ze.normalmap,ze.displacementmap,{opacity:{value:1}}]),vertexShader:dt.meshnormal_vert,fragmentShader:dt.meshnormal_frag},sprite:{uniforms:Yt([ze.sprite,ze.fog]),vertexShader:dt.sprite_vert,fragmentShader:dt.sprite_frag},background:{uniforms:{uvTransform:{value:new rt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:dt.background_vert,fragmentShader:dt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new rt}},vertexShader:dt.backgroundCube_vert,fragmentShader:dt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:dt.cube_vert,fragmentShader:dt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:dt.equirect_vert,fragmentShader:dt.equirect_frag},distance:{uniforms:Yt([ze.common,ze.displacementmap,{referencePosition:{value:new ie},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:dt.distance_vert,fragmentShader:dt.distance_frag},shadow:{uniforms:Yt([ze.lights,ze.fog,{color:{value:new st(0)},opacity:{value:1}}]),vertexShader:dt.shadow_vert,fragmentShader:dt.shadow_frag}};Yn.physical={uniforms:Yt([Yn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new rt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new rt},clearcoatNormalScale:{value:new it(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new rt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new rt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new rt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new rt},sheen:{value:0},sheenColor:{value:new st(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new rt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new rt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new rt},transmissionSamplerSize:{value:new it},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new rt},attenuationDistance:{value:0},attenuationColor:{value:new st(0)},specularColor:{value:new st(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new rt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new rt},anisotropyVector:{value:new it},anisotropyMap:{value:null},anisotropyMapTransform:{value:new rt}}]),vertexShader:dt.meshphysical_vert,fragmentShader:dt.meshphysical_frag};var kl={r:0,b:0,g:0},pv=new vt,Uf=new rt;Uf.set(-1,0,0,0,1,0,0,0,1);function fv(n,e,t,i,r,s){let a=new st(0),o=r===!0?0:1,l,c,d=null,u=0,h=null,p=new WeakMap,x=null;function v(M){let S=M.isScene===!0?M.background:null;if(S&&S.isTexture){let g=S.mapping;(g===oi||g===Ri||g===Gs||g===Ws)&&M.backgroundBlurriness>0&&S.isPMREMTexture===!1?S=f(M):S=e.get(S)}return S}function f(M){let S=M.background,g=p.get(M);g===void 0&&(g={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){g.texture.removeEventListener("dispose",g.onTextureDispose),g.texture=null,g.renderTarget.dispose(),g.renderTarget=null}},p.set(M,g));let _=M.backgroundBlurriness;if(g.texture!==S||g.version!==S.pmremVersion||g.blurriness!==_){let L=S.image;if(!(L&&(S.isCubeTexture===!0?L.length===6&&L.includes(void 0)===!1:L.height>0)))return null;x===null&&(x=new Od(n)),g.renderTarget=x.fromTexture(S,_,g.renderTarget),g.texture!==S&&(g.texture!==null&&g.texture.removeEventListener("dispose",g.onTextureDispose),S.addEventListener("dispose",g.onTextureDispose),g.texture=S),g.version=S.pmremVersion,g.blurriness=_}return g.renderTarget.texture}function m(M){let S=!1,g=v(M);g===null?k(a,o):g&&g.isColor&&(k(g,1),S=!0);let _=n.xr.getEnvironmentBlendMode();_==="additive"?t.buffers.color.setClear(0,0,0,1,s):_==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,s),(n.autoClear||S)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),n.clear(n.autoClearColor,n.autoClearDepth,n.autoClearStencil))}function y(M,S){let g=v(S);g&&g.isCubeTexture?(c===void 0&&(c=new Nt(new Dr(1,1,1),new cn({name:"BackgroundCubeMaterial",uniforms:Qi(Yn.backgroundCube.uniforms),vertexShader:Yn.backgroundCube.vertexShader,fragmentShader:Yn.backgroundCube.fragmentShader,side:en,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),c.geometry.deleteAttribute("uv"),c.onBeforeRender=function(_,L,C){this.matrixWorld.copyPosition(C.matrixWorld)},Object.defineProperty(c.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(c)),c.material.uniforms.envMap.value=g,c.material.uniforms.backgroundBlurriness.value=S.backgroundBlurriness,c.material.uniforms.backgroundIntensity.value=S.backgroundIntensity,c.material.uniforms.backgroundRotation.value.setFromMatrix4(pv.makeRotationFromEuler(S.backgroundRotation)).transpose(),g.isRenderTargetTexture===!1&&c.material.uniforms.backgroundRotation.value.premultiply(Uf),c.material.toneMapped=mt.getTransfer(g.colorSpace)!==_t,(d!==g||u!==g.version||h!==n.toneMapping)&&(c.material.needsUpdate=!0,d=g,u=g.version,h=n.toneMapping),c.layers.enableAll(),M.unshift(c,c.geometry,c.material,0,0,null)):g&&g.isTexture&&(l===void 0&&(l=new Nt(new $i(2,2),new cn({name:"BackgroundMaterial",uniforms:Qi(Yn.background.uniforms),vertexShader:Yn.background.vertexShader,fragmentShader:Yn.background.fragmentShader,side:Ci,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(l)),l.material.uniforms.t2D.value=g,l.material.uniforms.backgroundIntensity.value=S.backgroundIntensity,l.material.toneMapped=mt.getTransfer(g.colorSpace)!==_t,g.matrixAutoUpdate===!0&&g.updateMatrix(),l.material.uniforms.uvTransform.value.copy(g.matrix),(d!==g||u!==g.version||h!==n.toneMapping)&&(l.material.needsUpdate=!0,d=g,u=g.version,h=n.toneMapping),l.layers.enableAll(),M.unshift(l,l.geometry,l.material,0,0,null))}function k(M,S){M.getRGB(kl,Ld(n)),t.buffers.color.setClear(kl.r,kl.g,kl.b,S,s)}function A(){c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),p=new WeakMap,x!==null&&(x.dispose(),x=null)}return{getClearColor:function(){return a},setClearColor:function(M,S=1){a.set(M),o=S,k(a,o)},getClearAlpha:function(){return o},setClearAlpha:function(M){o=M,k(a,o)},render:m,addToRenderList:y,dispose:A}}function mv(n,e){let t=n.getParameter(n.MAX_VERTEX_ATTRIBS),i={},r=h(null),s=r,a=!1;function o(B,W,F,Y,K){let O=!1,I=u(B,Y,F,W);s!==I&&(s=I,c(s.object)),O=p(B,Y,F,K),O&&x(B,Y,F,K),K!==null&&e.update(K,n.ELEMENT_ARRAY_BUFFER),(O||a)&&(a=!1,A(B,W,F,Y),K!==null&&n.bindBuffer(n.ELEMENT_ARRAY_BUFFER,e.get(K).buffer))}function l(){return n.createVertexArray()}function c(B){return n.bindVertexArray(B)}function d(B){return n.deleteVertexArray(B)}function u(B,W,F,Y){let K=Y.wireframe===!0,O=i[W.id];O===void 0&&(O={},i[W.id]=O);let I=B.isInstancedMesh===!0?B.id:0,$=O[I];$===void 0&&($={},O[I]=$);let V=$[F.id];V===void 0&&(V={},$[F.id]=V);let Z=V[K];return Z===void 0&&(Z=h(l()),V[K]=Z),Z}function h(B){let W=[],F=[],Y=[];for(let K=0;K<t;K++)W[K]=0,F[K]=0,Y[K]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:W,enabledAttributes:F,attributeDivisors:Y,object:B,attributes:{},index:null}}function p(B,W,F,Y){let K=s.attributes,O=W.attributes,I=0,$=F.getAttributes();for(let V in $)if($[V].location>=0){let de=K[V],be=O[V];if(be===void 0&&(V==="instanceMatrix"&&B.instanceMatrix&&(be=B.instanceMatrix),V==="instanceColor"&&B.instanceColor&&(be=B.instanceColor)),de===void 0||de.attribute!==be||be&&de.data!==be.data)return!0;I++}return s.attributesNum!==I||s.index!==Y}function x(B,W,F,Y){let K={},O=W.attributes,I=0,$=F.getAttributes();for(let V in $)if($[V].location>=0){let de=O[V];de===void 0&&(V==="instanceMatrix"&&B.instanceMatrix&&(de=B.instanceMatrix),V==="instanceColor"&&B.instanceColor&&(de=B.instanceColor));let be={};be.attribute=de,de&&de.data&&(be.data=de.data),K[V]=be,I++}s.attributes=K,s.attributesNum=I,s.index=Y}function v(){let B=s.newAttributes;for(let W=0,F=B.length;W<F;W++)B[W]=0}function f(B){m(B,0)}function m(B,W){let F=s.newAttributes,Y=s.enabledAttributes,K=s.attributeDivisors;F[B]=1,Y[B]===0&&(n.enableVertexAttribArray(B),Y[B]=1),K[B]!==W&&(n.vertexAttribDivisor(B,W),K[B]=W)}function y(){let B=s.newAttributes,W=s.enabledAttributes;for(let F=0,Y=W.length;F<Y;F++)W[F]!==B[F]&&(n.disableVertexAttribArray(F),W[F]=0)}function k(B,W,F,Y,K,O,I){I===!0?n.vertexAttribIPointer(B,W,F,K,O):n.vertexAttribPointer(B,W,F,Y,K,O)}function A(B,W,F,Y){v();let K=Y.attributes,O=F.getAttributes(),I=W.defaultAttributeValues;for(let $ in O){let V=O[$];if(V.location>=0){let Z=K[$];if(Z===void 0&&($==="instanceMatrix"&&B.instanceMatrix&&(Z=B.instanceMatrix),$==="instanceColor"&&B.instanceColor&&(Z=B.instanceColor)),Z!==void 0){let de=Z.normalized,be=Z.itemSize,Ce=e.get(Z);if(Ce===void 0)continue;let ee=Ce.buffer,q=Ce.type,te=Ce.bytesPerElement,xe=q===n.INT||q===n.UNSIGNED_INT||Z.gpuType===Ho;if(Z.isInterleavedBufferAttribute){let oe=Z.data,ge=oe.isInterleavedBuffer===!0?oe.stride:oe.itemSize,he=Z.offset;if(oe.isInstancedInterleavedBuffer||oe.isInstancedBufferAttribute){for(let se=0;se<V.locationSize;se++)m(V.location+se,oe.meshPerAttribute);B.isInstancedMesh!==!0&&Y._maxInstanceCount===void 0&&(Y._maxInstanceCount=oe.meshPerAttribute*oe.count)}else for(let se=0;se<V.locationSize;se++)f(V.location+se);n.bindBuffer(n.ARRAY_BUFFER,ee);for(let se=0;se<V.locationSize;se++)k(V.location+se,be/V.locationSize,q,de,ge*te,(he+be/V.locationSize*se)*te,xe)}else{if(Z.isInstancedBufferAttribute){for(let oe=0;oe<V.locationSize;oe++)m(V.location+oe,Z.meshPerAttribute);B.isInstancedMesh!==!0&&Y._maxInstanceCount===void 0&&(Y._maxInstanceCount=Z.meshPerAttribute*Z.count)}else for(let oe=0;oe<V.locationSize;oe++)f(V.location+oe);n.bindBuffer(n.ARRAY_BUFFER,ee);for(let oe=0;oe<V.locationSize;oe++)k(V.location+oe,be/V.locationSize,q,de,be*te,be/V.locationSize*oe*te,xe)}}else if(I!==void 0){let de=I[$];if(de!==void 0)switch(de.length){case 2:n.vertexAttrib2fv(V.location,de);break;case 3:n.vertexAttrib3fv(V.location,de);break;case 4:n.vertexAttrib4fv(V.location,de);break;default:n.vertexAttrib1fv(V.location,de)}}}}y()}function M(){L();for(let B in i){let W=i[B];for(let F in W){let Y=W[F];for(let K in Y){let O=Y[K];for(let I in O)d(O[I].object),delete O[I];delete Y[K]}}delete i[B]}}function S(B){if(i[B.id]===void 0)return;let W=i[B.id];for(let F in W){let Y=W[F];for(let K in Y){let O=Y[K];for(let I in O)d(O[I].object),delete O[I];delete Y[K]}}delete i[B.id]}function g(B){for(let W in i){let F=i[W];for(let Y in F){let K=F[Y];if(K[B.id]===void 0)continue;let O=K[B.id];for(let I in O)d(O[I].object),delete O[I];delete K[B.id]}}}function _(B){for(let W in i){let F=i[W],Y=B.isInstancedMesh===!0?B.id:0,K=F[Y];if(K!==void 0){for(let O in K){let I=K[O];for(let $ in I)d(I[$].object),delete I[$];delete K[O]}delete F[Y],Object.keys(F).length===0&&delete i[W]}}}function L(){C(),a=!0,s!==r&&(s=r,c(s.object))}function C(){r.geometry=null,r.program=null,r.wireframe=!1}return{setup:o,reset:L,resetDefaultState:C,dispose:M,releaseStatesOfGeometry:S,releaseStatesOfObject:_,releaseStatesOfProgram:g,initAttributes:v,enableAttribute:f,disableUnusedAttributes:y}}function gv(n,e,t){let i;function r(l){i=l}function s(l,c){n.drawArrays(i,l,c),t.update(c,i,1)}function a(l,c,d){d!==0&&(n.drawArraysInstanced(i,l,c,d),t.update(c,i,d))}function o(l,c,d){if(d===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(i,l,0,c,0,d);let h=0;for(let p=0;p<d;p++)h+=c[p];t.update(h,i,1)}this.setMode=r,this.render=s,this.renderInstances=a,this.renderMultiDraw=o}function xv(n,e,t,i){let r;function s(){if(r!==void 0)return r;if(e.has("EXT_texture_filter_anisotropic")===!0){let g=e.get("EXT_texture_filter_anisotropic");r=n.getParameter(g.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else r=0;return r}function a(g){return!(g!==In&&i.convert(g)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(g){let _=g===Rn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(g!==rn&&g!==hn&&!_&&i.convert(g)!==n.getParameter(n.IMPLEMENTATION_COLOR_READ_TYPE))}function l(g){if(g==="highp"){if(n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.HIGH_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.HIGH_FLOAT).precision>0)return"highp";g="mediump"}return g==="mediump"&&n.getShaderPrecisionFormat(n.VERTEX_SHADER,n.MEDIUM_FLOAT).precision>0&&n.getShaderPrecisionFormat(n.FRAGMENT_SHADER,n.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp",d=l(c);d!==c&&(et("WebGLRenderer:",c,"not supported, using",d,"instead."),c=d);let u=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),h=t.logarithmicDepthBuffer===!0&&u===!1;t.reversedDepthBuffer===!0&&u===!1&&et("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."),t.logarithmicDepthBuffer===!0&&u===!0&&et("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");let p=n.getParameter(n.MAX_TEXTURE_IMAGE_UNITS),x=n.getParameter(n.MAX_VERTEX_TEXTURE_IMAGE_UNITS),v=n.getParameter(n.MAX_TEXTURE_SIZE),f=n.getParameter(n.MAX_CUBE_MAP_TEXTURE_SIZE),m=n.getParameter(n.MAX_VERTEX_ATTRIBS),y=n.getParameter(n.MAX_VERTEX_UNIFORM_VECTORS),k=n.getParameter(n.MAX_VARYING_VECTORS),A=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS),M=n.getParameter(n.MAX_SAMPLES),S=n.getParameter(n.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:s,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:h,reversedDepthBuffer:u,maxTextures:p,maxVertexTextures:x,maxTextureSize:v,maxCubemapSize:f,maxAttributes:m,maxVertexUniforms:y,maxVaryings:k,maxFragmentUniforms:A,maxSamples:M,samples:S}}function bv(n){let e=this,t=null,i=0,r=!1,s=!1,a=new En,o=new rt,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(u,h){let p=u.length!==0||h||i!==0||r;return r=h,i=u.length,p},this.beginShadows=function(){s=!0,d(null)},this.endShadows=function(){s=!1},this.setGlobalState=function(u,h){t=d(u,h,0)},this.setState=function(u,h,p){let x=u.clippingPlanes,v=u.clipIntersection,f=u.clipShadows,m=n.get(u);if(!r||x===null||x.length===0||s&&!f)s?d(null):c();else{let y=s?0:i,k=y*4,A=m.clippingState||null;l.value=A,A=d(x,h,k,p);for(let M=0;M!==k;++M)A[M]=t[M];m.clippingState=A,this.numIntersection=v?this.numPlanes:0,this.numPlanes+=y}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=i>0),e.numPlanes=i,e.numIntersection=0}function d(u,h,p,x){let v=u!==null?u.length:0,f=null;if(v!==0){if(f=l.value,x!==!0||f===null){let m=p+v*4,y=h.matrixWorldInverse;o.getNormalMatrix(y),(f===null||f.length<m)&&(f=new Float32Array(m));for(let k=0,A=p;k!==v;++k,A+=4)a.copy(u[k]).applyMatrix4(y,o),a.normal.toArray(f,A),f[A+3]=a.constant}l.value=f,l.needsUpdate=!0}return e.numPlanes=v,e.numIntersection=0,f}}var xf=256,vv=3,yv=20,Ff=256,Of=16,_v=3,wv=new ie,Sv=new st,Il=class n{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new Cl(e,"PMREM"),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,i=.1,r=100,s={}){let{size:a=256,position:o=wv}=s,l=this._renderer;this._setSize(a);let c=this._allocateTarget(),d=this._getSourceTarget(!0);t>0&&(d.texture.mipmapsAutoUpdate=!1);let u=l.autoClear,h=l.autoClearColor,p=l.autoClearDepth,x=l.autoClearStencil,v=e.background;l.autoClear=!0,l.autoClearColor=!0,l.autoClearDepth=!0,l.autoClearStencil=!0,v===null&&(e.background=l.getClearColor(Sv));let f=new Fr(i,r,d);return f.position.copy(o),f.update(l,e),l.autoClear=u,l.autoClearColor=h,l.autoClearDepth=p,l.autoClearStencil=x,e.background=v,t>0&&(d.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(xf,Js(e))}_fromTexture(e,t){e.mapping===oi||e.mapping===Ri?this._setSize(e.image.length===0?xf:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let i=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(i),i}_allocateTarget(){let e=this._cubeSize,t=Rl(e,!1,!1),i=Math.log2(e)-vv;for(let r=0;r<=i;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name="PMREM",t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,i=this._sourceTarget;return(i===null||i.width!==t||e&&i.depthBuffer===!1)&&(i!==null&&i.dispose(),this._sourceTarget=Rl(t,!0,e)),this._sourceTarget}_applyPMREM(e){this._ggxMaterial===null&&(this._ggxMaterial=Mv(),this._integrationMaterial=Tv());let t=this._cubeSize,i=e.texture.mipmaps.length-1,r=this._ggxMaterial.uniforms;r.envMap.value=this._sourceTarget.texture;let s=this._integrationMaterial.uniforms;s.envMap.value=this._sourceTarget.texture,s.sourceLod.value=Math.log2(t/Of);for(let a=0;a<=i;a++){let o=n.lodToRoughness(a,i);if(a>i-_v)s.roughness.value=o,this._cubeMapGenerator.render(e,a,this._integrationMaterial);else{let l=o>0?Math.log2(t)+.5*Math.log2(6/(Ff*Math.pow(o,4)))+.5:0;r.roughness.value=o,r.lodBias.value=l,this._cubeMapGenerator.render(e,a,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Av());let i=this._blurMaterial,r=i.uniforms,s=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=s.texture,this._cubeMapGenerator.render(e,0,i),r.envMap.value=e.texture,this._cubeMapGenerator.render(s,0,i)}};function Mv(){return Gr("PMREMGGXConvolution",{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${Ff}u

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
	`)}function Tv(){return Gr("PMREMGGXIntegration",{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:Of}},`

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
	`)}function Av(){return Gr("PMREMSphericalGaussianBlur",{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${yv}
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
	`)}function kv(n){let e=new WeakMap,t=new WeakMap,i=null;function r(h,p=!1){return h==null?null:p?a(h):s(h)}function s(h){if(h&&h.isTexture){let p=h.mapping;if(p===Gs||p===Ws)if(e.has(h)){let x=e.get(h).texture;return o(x,h.mapping)}else{let x=h.image;if(x&&x.height>0){let v=new ea(x.height);return v.fromEquirectangularTexture(n,h),e.set(h,v),h.addEventListener("dispose",c),o(v.texture,h.mapping)}else return null}}return h}function a(h){if(h&&h.isTexture&&h.isPMREMTexture!==!0){let p=h.mapping,x=p===Gs||p===Ws,v=p===oi||p===Ri;if(x||v){let f=t.get(h),m=f!==void 0?f.texture.pmremVersion:0;if(h.isRenderTargetTexture&&h.pmremVersion!==m)return i===null&&(i=new Il(n)),f=x?i.fromEquirectangular(h,f):i.fromCubemap(h,f),f.texture.pmremVersion=h.pmremVersion,t.set(h,f),f.texture;if(f!==void 0)return f.texture;{let y=h.image;return x&&y&&y.height>0||v&&y&&l(y)?(i===null&&(i=new Il(n)),f=x?i.fromEquirectangular(h):i.fromCubemap(h),f.texture.pmremVersion=h.pmremVersion,t.set(h,f),h.addEventListener("dispose",d),f.texture):null}}}return h}function o(h,p){return p===Gs?h.mapping=oi:p===Ws&&(h.mapping=Ri),h}function l(h){let p=0,x=6;for(let v=0;v<x;v++)h[v]!==void 0&&p++;return p===x}function c(h){let p=h.target;p.removeEventListener("dispose",c);let x=e.get(p);x!==void 0&&(e.delete(p),x.dispose())}function d(h){let p=h.target;p.removeEventListener("dispose",d);let x=t.get(p);x!==void 0&&(t.delete(p),x.dispose())}function u(){e=new WeakMap,t=new WeakMap,i!==null&&(i.dispose(),i=null)}return{get:r,dispose:u}}function Ev(n){let e={};function t(i){if(e[i]!==void 0)return e[i];let r=n.getExtension(i);return e[i]=r,r}return{has:function(i){return t(i)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(i){let r=t(i);return r===null&&Bn("WebGLRenderer: "+i+" extension not supported."),r}}}function Cv(n,e,t,i){let r={},s=new WeakMap,a=new FinalizationRegistry(x=>delete r[x]);function o(x){l(x.target)}function l(x){x.index!==null&&e.remove(x.index);for(let f in x.attributes)e.remove(x.attributes[f]);x.removeEventListener("dispose",o),delete r[x.id],a.unregister(x);let v=s.get(x);v&&(e.remove(v),s.delete(x)),i.releaseStatesOfGeometry(x),x.isInstancedBufferGeometry===!0&&delete x._maxInstanceCount,t.memory.geometries--}function c(x,v){return r[v.id]!==void 0||(v.addEventListener("dispose",o),r[v.id]=new WeakRef(v),a.register(v,v.id,v),t.memory.geometries++),v}function d(x){let v=x.attributes;for(let f in v)e.update(v[f],n.ARRAY_BUFFER)}function u(x){let v=x.index,f=x.attributes.position,m=0;if(f===void 0)return;let y=v!==null?v.count:f.count-1,k=f.count>=65535?Ss:ws,A=new k(Math.ceil(y/3)*6,1),M=A.array;if(v!==null){let g=v.array;m=v.version;for(let _=0,L=0;_<y;_+=3){let C=g[_+0],B=g[_+1],W=g[_+2];M[L++]=C,M[L++]=B,M[L++]=B,M[L++]=W,M[L++]=W,M[L++]=C}}else{m=f.version;for(let g=0,_=0;g<y;g+=3){let L=g+0,C=g+1,B=g+2;M[_++]=L,M[_++]=C,M[_++]=C,M[_++]=B,M[_++]=B,M[_++]=L}}A.version=m;let S=s.get(x);S&&e.remove(S),s.set(x,A)}function h(x){let v=s.get(x);if(v){let f=x.index;f!==null&&v.version<f.version&&u(x)}else u(x);return s.get(x)}function p(){for(let x in r){let v=r[x].deref();v!==void 0&&l(v)}}return{get:c,update:d,getWireframeAttribute:h,dispose:p}}function Rv(n,e,t){let i;function r(u){i=u}let s,a;function o(u){s=u.type,a=u.bytesPerElement}function l(u,h){n.drawElements(i,h,s,u*a),t.update(h,i,1)}function c(u,h,p){p!==0&&(n.drawElementsInstanced(i,h,s,u*a,p),t.update(h,i,p))}function d(u,h,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(i,h,0,s,u,0,p);let v=0;for(let f=0;f<p;f++)v+=h[f];t.update(v,i,1)}this.setMode=r,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=d}function Iv(n){let e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function i(s,a,o){switch(t.calls++,a){case n.TRIANGLES:t.triangles+=o*(s/3);break;case n.LINES:t.lines+=o*(s/2);break;case n.LINE_STRIP:t.lines+=o*(s-1);break;case n.LINE_LOOP:t.lines+=o*s;break;case n.POINTS:t.points+=o*s;break;default:Qe("WebGLInfo: Unknown draw mode:",a);break}}function r(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:r,update:i}}function Lv(n,e,t){let i=new WeakMap,r=new At;function s(a,o,l){let c=a.morphTargetInfluences,d=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=d!==void 0?d.length:0,h=i.get(o);if(h===void 0||h.count!==u){let L=function(){g.dispose(),i.delete(o),o.removeEventListener("dispose",L)};h!==void 0&&h.texture.dispose();let p=o.morphAttributes.position!==void 0,x=o.morphAttributes.normal!==void 0,v=o.morphAttributes.color!==void 0,f=o.morphAttributes.position||[],m=o.morphAttributes.normal||[],y=o.morphAttributes.color||[],k=0;p===!0&&(k=1),x===!0&&(k=2),v===!0&&(k=3);let A=o.attributes.position.count*k,M=1;A>e.maxTextureSize&&(M=Math.ceil(A/e.maxTextureSize),A=e.maxTextureSize);let S=new Float32Array(A*M*4*u),g=new vs(S,A,M,u);g.type=hn,g.needsUpdate=!0;let _=k*4;for(let C=0;C<u;C++){let B=f[C],W=m[C],F=y[C],Y=A*M*4*C;for(let K=0;K<B.count;K++){let O=K*_;p===!0&&(r.fromBufferAttribute(B,K),S[Y+O+0]=r.x,S[Y+O+1]=r.y,S[Y+O+2]=r.z,S[Y+O+3]=0),x===!0&&(r.fromBufferAttribute(W,K),S[Y+O+4]=r.x,S[Y+O+5]=r.y,S[Y+O+6]=r.z,S[Y+O+7]=0),v===!0&&(r.fromBufferAttribute(F,K),S[Y+O+8]=r.x,S[Y+O+9]=r.y,S[Y+O+10]=r.z,S[Y+O+11]=F.itemSize===4?r.w:1)}}h={count:u,texture:g,size:new it(A,M)},i.set(o,h),o.addEventListener("dispose",L)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(n,"morphTexture",a.morphTexture,t);else{let p=0;for(let v=0;v<c.length;v++)p+=c[v];let x=o.morphTargetsRelative?1:1-p;l.getUniforms().setValue(n,"morphTargetBaseInfluence",x),l.getUniforms().setValue(n,"morphTargetInfluences",c)}l.getUniforms().setValue(n,"morphTargetsTexture",h.texture,t),l.getUniforms().setValue(n,"morphTargetsTextureSize",h.size)}return{update:s}}function Pv(n,e,t,i,r){let s=new WeakMap;function a(c){let d=r.render.frame,u=c.geometry,h=e.get(c,u);if(s.get(h)!==d&&(e.update(h),s.set(h,d)),c.isInstancedMesh&&(c.hasEventListener("dispose",l)===!1&&c.addEventListener("dispose",l),s.get(c)!==d&&(t.update(c.instanceMatrix,n.ARRAY_BUFFER),c.instanceColor!==null&&t.update(c.instanceColor,n.ARRAY_BUFFER),s.set(c,d))),c.isSkinnedMesh){let p=c.skeleton;s.get(p)!==d&&(p.update(),s.set(p,d))}return h}function o(){s=new WeakMap}function l(c){let d=c.target;d.removeEventListener("dispose",l),i.releaseStatesOfObject(d),t.remove(d.instanceMatrix),d.instanceColor!==null&&t.remove(d.instanceColor)}return{update:a,dispose:o}}var Nv={[cd]:"LINEAR_TONE_MAPPING",[dd]:"REINHARD_TONE_MAPPING",[hd]:"CINEON_TONE_MAPPING",[ud]:"ACES_FILMIC_TONE_MAPPING",[fd]:"AGX_TONE_MAPPING",[md]:"NEUTRAL_TONE_MAPPING",[pd]:"CUSTOM_TONE_MAPPING"};function Dv(n,e,t,i,r,s){let a=new ln(e,t,{type:n,depthBuffer:r,stencilBuffer:s,samples:i?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),o=null,l=null,c=null,d=new Gt;d.setAttribute("position",new St([-1,3,0,-1,-1,0,3,-1,0],3)),d.setAttribute("uv",new St([0,2,0,0,2,0],2));let u=new Ao({uniforms:{tDiffuse:{value:null}},vertexShader:`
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
			}`,depthTest:!1,depthWrite:!1}),h=new Nt(d,u),p=new Yi(-1,1,1,-1,0,1),x=null,v=null,f=!1,m,y=null,k=[],A=!1,M=performance.now();this.setSize=function(S,g){a.setSize(S,g),o!==null&&o.setSize(S,g),l!==null&&l.setSize(S,g);for(let _=0;_<k.length;_++){let L=k[_];L.setSize&&L.setSize(S,g)}},this.setEffects=function(S){k=S,A=k.length>0&&k[0].isRenderPass===!0;let g=a.width,_=a.height;k.length>0&&o===null&&(o=new ln(g,_,{type:Rn,depthBuffer:!1,stencilBuffer:!1}),l=new ln(g,_,{type:Rn,depthBuffer:!1,stencilBuffer:!1}));let L=r===!0&&k.some(C=>C.needsDepthTexture===!0);L!==(a.depthTexture!==null)&&(L===!0&&c===null&&(c=new si(g,_),s===!0&&(c.format=Xn,c.type=Ki)),a.dispose(),a.depthTexture=L?c:null,a.resolveDepthBuffer=L,a.storeMultisampledDepthBuffer=L);for(let C=0;C<k.length;C++){let B=k[C];B.setSize&&B.setSize(g,_),L&&B.needsDepthTexture===!0&&B.setDepthTexture&&B.setDepthTexture(c)}},this.begin=function(S,g){if(f||S.toneMapping===qn&&k.length===0)return!1;if(y=g,g!==null){let _=g.width,L=g.height;(a.width!==_||a.height!==L)&&this.setSize(_,L)}return A===!1&&S.setRenderTarget(a),m=S.toneMapping,S.toneMapping=qn,!0},this.hasRenderPass=function(){return A},this.end=function(S){S.toneMapping=m,f=!0;let g=performance.now(),_=(g-M)/1e3;M=g;let L=a,C=o;for(let B=0;B<k.length;B++){let W=k[B];W.enabled!==!1&&(W.render(S,C,L,_),W.needsSwap!==!1&&(L=C,C=C===o?l:o))}if(x!==S.outputColorSpace||v!==S.toneMapping){x=S.outputColorSpace,v=S.toneMapping,u.defines={},mt.getTransfer(x)===_t&&(u.defines.SRGB_TRANSFER="");let B=Nv[v];B&&(u.defines[B]=""),u.needsUpdate=!0}u.uniforms.tDiffuse.value=L.texture,S.setRenderTarget(y),S.render(h,p),y=null,f=!1},this.isCompositing=function(){return f},this.dispose=function(){a.dispose(),o!==null&&o.dispose(),l!==null&&l.dispose(),c!==null&&c.dispose(),d.dispose(),u.dispose()}}var Bf=new Kt,zf=new si(1,1),Vf=new Rs(1),Hf=new vs,Gf=new _o,Wf=new Es,bf=[],vf=[],yf=new Float32Array(16),_f=new Float32Array(9),wf=new Float32Array(4);function Wr(n,e,t){let i=n[0];if(i<=0||i>0)return n;let r=e*t,s=bf[r];if(s===void 0&&(s=new Float32Array(r),bf[r]=s),e!==0){i.toArray(s,0);for(let a=1,o=0;a!==e;++a)o+=t,n[a].toArray(s,o)}return s}function Ot(n,e){if(n.length!==e.length)return!1;for(let t=0,i=n.length;t<i;t++)if(n[t]!==e[t])return!1;return!0}function Bt(n,e){for(let t=0,i=e.length;t<i;t++)n[t]=e[t]}function Pl(n,e){let t=vf[e];t===void 0&&(t=new Int32Array(e),vf[e]=t);for(let i=0;i!==e;++i)t[i]=n.allocateTextureUnit();return t}function Uv(n,e){let t=this.cache;t[0]!==e&&(n.uniform1f(this.addr,e),t[0]=e)}function Fv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ot(t,e))return;n.uniform2fv(this.addr,e),Bt(t,e)}}function Ov(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(n.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Ot(t,e))return;n.uniform3fv(this.addr,e),Bt(t,e)}}function Bv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ot(t,e))return;n.uniform4fv(this.addr,e),Bt(t,e)}}function zv(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Ot(t,e))return;n.uniformMatrix2fv(this.addr,!1,e),Bt(t,e)}else{if(Ot(t,i))return;wf.set(i),n.uniformMatrix2fv(this.addr,!1,wf),Bt(t,i)}}function Vv(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Ot(t,e))return;n.uniformMatrix3fv(this.addr,!1,e),Bt(t,e)}else{if(Ot(t,i))return;_f.set(i),n.uniformMatrix3fv(this.addr,!1,_f),Bt(t,i)}}function Hv(n,e){let t=this.cache,i=e.elements;if(i===void 0){if(Ot(t,e))return;n.uniformMatrix4fv(this.addr,!1,e),Bt(t,e)}else{if(Ot(t,i))return;yf.set(i),n.uniformMatrix4fv(this.addr,!1,yf),Bt(t,i)}}function Gv(n,e){let t=this.cache;e=Number(e),t[0]!==e&&(n.uniform1i(this.addr,e),t[0]=e)}function Wv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ot(t,e))return;n.uniform2iv(this.addr,e),Bt(t,e)}}function qv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Ot(t,e))return;n.uniform3iv(this.addr,e),Bt(t,e)}}function Xv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ot(t,e))return;n.uniform4iv(this.addr,e),Bt(t,e)}}function $v(n,e){let t=this.cache;t[0]!==e&&(n.uniform1ui(this.addr,e),t[0]=e)}function Yv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(n.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ot(t,e))return;n.uniform2uiv(this.addr,e),Bt(t,e)}}function Zv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(n.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Ot(t,e))return;n.uniform3uiv(this.addr,e),Bt(t,e)}}function jv(n,e){let t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(n.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ot(t,e))return;n.uniform4uiv(this.addr,e),Bt(t,e)}}function Nl(n){return n.version===0&&(n.compareFunction=Ad,n.needsUpdate=!0),n}function Jv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r);let s;this.type===n.SAMPLER_2D_SHADOW?s=Nl(zf):s=Bf,t.setTexture2D(e||s,r)}function Kv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture3D(e||Gf,r)}function Qv(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r);let s;this.type===n.SAMPLER_CUBE_SHADOW?s=Nl(Vf):s=Wf,t.setTextureCube(e||s,r)}function ey(n,e,t){let i=this.cache,r=t.allocateTextureUnit();i[0]!==r&&(n.uniform1i(this.addr,r),i[0]=r),t.setTexture2DArray(e||Hf,r)}function ty(n){switch(n){case 5126:return Uv;case 35664:return Fv;case 35665:return Ov;case 35666:return Bv;case 35674:return zv;case 35675:return Vv;case 35676:return Hv;case 5124:case 35670:return Gv;case 35667:case 35671:return Wv;case 35668:case 35672:return qv;case 35669:case 35673:return Xv;case 5125:return $v;case 36294:return Yv;case 36295:return Zv;case 36296:return jv;case 35678:case 36198:case 36298:case 36306:case 35682:return Jv;case 35679:case 36299:case 36307:return Kv;case 35680:case 36300:case 36308:case 36293:return Qv;case 36289:case 36303:case 36311:case 36292:return ey}}function ny(n,e){n.uniform1fv(this.addr,e)}function iy(n,e){let t=Wr(e,this.size,2);n.uniform2fv(this.addr,t)}function ry(n,e){let t=Wr(e,this.size,3);n.uniform3fv(this.addr,t)}function sy(n,e){let t=Wr(e,this.size,4);n.uniform4fv(this.addr,t)}function ay(n,e){let t=Wr(e,this.size,4);n.uniformMatrix2fv(this.addr,!1,t)}function oy(n,e){let t=Wr(e,this.size,9);n.uniformMatrix3fv(this.addr,!1,t)}function ly(n,e){let t=Wr(e,this.size,16);n.uniformMatrix4fv(this.addr,!1,t)}function cy(n,e){n.uniform1iv(this.addr,e)}function dy(n,e){n.uniform2iv(this.addr,e)}function hy(n,e){n.uniform3iv(this.addr,e)}function uy(n,e){n.uniform4iv(this.addr,e)}function py(n,e){n.uniform1uiv(this.addr,e)}function fy(n,e){n.uniform2uiv(this.addr,e)}function my(n,e){n.uniform3uiv(this.addr,e)}function gy(n,e){n.uniform4uiv(this.addr,e)}function xy(n,e,t){let i=this.cache,r=e.length,s=Pl(t,r);Ot(i,s)||(n.uniform1iv(this.addr,s),Bt(i,s));let a;this.type===n.SAMPLER_2D_SHADOW?a=Nl(zf):a=Bf;for(let o=0;o!==r;++o)t.setTexture2D(e[o]||a,s[o])}function by(n,e,t){let i=this.cache,r=e.length,s=Pl(t,r);Ot(i,s)||(n.uniform1iv(this.addr,s),Bt(i,s));for(let a=0;a!==r;++a)t.setTexture3D(e[a]||Gf,s[a])}function vy(n,e,t){let i=this.cache,r=e.length,s=Pl(t,r);Ot(i,s)||(n.uniform1iv(this.addr,s),Bt(i,s));let a;this.type===n.SAMPLER_CUBE_SHADOW?a=Nl(Vf):a=Wf;for(let o=0;o!==r;++o)t.setTextureCube(e[o]||a,s[o])}function yy(n,e,t){let i=this.cache,r=e.length,s=Pl(t,r);Ot(i,s)||(n.uniform1iv(this.addr,s),Bt(i,s));for(let a=0;a!==r;++a)t.setTexture2DArray(e[a]||Hf,s[a])}function _y(n){switch(n){case 5126:return ny;case 35664:return iy;case 35665:return ry;case 35666:return sy;case 35674:return ay;case 35675:return oy;case 35676:return ly;case 5124:case 35670:return cy;case 35667:case 35671:return dy;case 35668:case 35672:return hy;case 35669:case 35673:return uy;case 5125:return py;case 36294:return fy;case 36295:return my;case 36296:return gy;case 35678:case 36198:case 36298:case 36306:case 35682:return xy;case 35679:case 36299:case 36307:return by;case 35680:case 36300:case 36308:case 36293:return vy;case 36289:case 36303:case 36311:case 36292:return yy}}var Bd=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.setValue=ty(t.type)}},zd=class{constructor(e,t,i){this.id=e,this.addr=i,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=_y(t.type)}},Vd=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,i){let r=this.seq;for(let s=0,a=r.length;s!==a;++s){let o=r[s];o.setValue(e,t[o.id],i)}}},Ud=/(\w+)(\])?(\[|\.)?/g;function Sf(n,e){n.seq.push(e),n.map[e.id]=e}function wy(n,e,t){let i=n.name,r=i.length;for(Ud.lastIndex=0;;){let s=Ud.exec(i),a=Ud.lastIndex,o=s[1],l=s[2]==="]",c=s[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===r){Sf(t,c===void 0?new Bd(o,n,e):new zd(o,n,e));break}else{let u=t.map[o];u===void 0&&(u=new Vd(o),Sf(t,u)),t=u}}}var Hr=class{constructor(e,t){this.seq=[],this.map={};let i=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<i;++a){let o=e.getActiveUniform(t,a),l=e.getUniformLocation(t,o.name);wy(o,l,this)}let r=[],s=[];for(let a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(a):s.push(a);r.length>0&&(this.seq=r.concat(s))}setValue(e,t,i,r){let s=this.map[t];s!==void 0&&s.setValue(e,i,r)}setOptional(e,t,i){let r=t[i];r!==void 0&&this.setValue(e,i,r)}static upload(e,t,i,r){for(let s=0,a=t.length;s!==a;++s){let o=t[s],l=i[o.id];l.needsUpdate!==!1&&o.setValue(e,l.value,r)}}static seqWithValue(e,t){let i=[];for(let r=0,s=e.length;r!==s;++r){let a=e[r];a.id in t&&i.push(a)}return i}};function Mf(n,e,t){let i=n.createShader(e);return n.shaderSource(i,t),n.compileShader(i),i}var Sy=37297,My=0;function Ty(n,e){let t=n.split(`
`),i=[],r=Math.max(e-6,0),s=Math.min(e+6,t.length);for(let a=r;a<s;a++){let o=a+1;i.push(`${o===e?">":" "} ${o}: ${t[a]}`)}return i.join(`
`)}var Tf=new rt;function Ay(n){mt._getMatrix(Tf,mt.workingColorSpace,n);let e=`mat3( ${Tf.elements.map(t=>t.toFixed(4))} )`;switch(mt.getTransfer(n)){case xs:return[e,"LinearTransferOETF"];case _t:return[e,"sRGBTransferOETF"];default:return et("WebGLProgram: Unsupported color space: ",n),[e,"LinearTransferOETF"]}}function Af(n,e,t){let i=n.getShaderParameter(e,n.COMPILE_STATUS),s=(n.getShaderInfoLog(e)||"").trim();if(i&&s==="")return"";let a=/ERROR: 0:(\d+)/.exec(s);if(a){let o=parseInt(a[1]);return t.toUpperCase()+`

`+s+`

`+Ty(n.getShaderSource(e),o)}else return s}function ky(n,e){let t=Ay(e);return[`vec4 ${n}( vec4 value ) {`,`	return ${t[1]}( vec4( ${t[0]} * value.rgb, value.a ) );`,"}"].join(`
`)}var Ey={[cd]:"Linear",[dd]:"Reinhard",[hd]:"Cineon",[ud]:"ACESFilmic",[fd]:"AgX",[md]:"Neutral",[pd]:"Custom"};function Cy(n,e){let t=Ey[e];return t===void 0?(et("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+n+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+n+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}var El=new ie;function Ry(){mt.getLuminanceCoefficients(El);let n=El.x.toFixed(4),e=El.y.toFixed(4),t=El.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${n}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Iy(n){return[n.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",n.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Qs).join(`
`)}function Ly(n){let e=[];for(let t in n){let i=n[t];i!==!1&&e.push("#define "+t+" "+i)}return e.join(`
`)}function Py(n,e){let t={},i=n.getProgramParameter(e,n.ACTIVE_ATTRIBUTES);for(let r=0;r<i;r++){let s=n.getActiveAttrib(e,r),a=s.name,o=1;s.type===n.FLOAT_MAT2&&(o=2),s.type===n.FLOAT_MAT3&&(o=3),s.type===n.FLOAT_MAT4&&(o=4),t[a]={type:s.type,location:n.getAttribLocation(e,a),locationSize:o}}return t}function Qs(n){return n!==""}function kf(n,e){let t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return n.replace(/NUM_SUN_LIGHTS/g,e.numSunLights).replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,e.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,e.numLightProbeGrids)}function Ef(n,e){return n.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}var Ny=/^[ \t]*#include +<([\w\d./]+)>/gm;function Hd(n){return n.replace(Ny,Dy)}function Dy(n,e){let t=dt[e];if(t===void 0)throw new Error("THREE.WebGLProgram: Can not resolve #include <"+e+">");return Hd(t)}var Uy=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Cf(n){return n.replace(Uy,Fy)}function Fy(n,e,t,i){let r="";for(let s=parseInt(e);s<parseInt(t);s++)r+=i.replace(/\[\s*i\s*\]/g,"[ "+s+" ]").replace(/UNROLLED_LOOP_INDEX/g,s);return r}function Rf(n){let e=`precision ${n.precision} float;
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
#define LOW_PRECISION`),e}var Oy={[Vs]:"SHADOWMAP_TYPE_PCF",[Or]:"SHADOWMAP_TYPE_VSM"};function By(n){return Oy[n.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}var zy={[Ri]:"ENVMAP_MODE_REFRACTION"};function Vy(n){return n.envMap===!1?"ENVMAP_MODE_REFLECTION":zy[n.envMapMode]||"ENVMAP_MODE_REFLECTION"}var Hy={[ld]:"ENVMAP_BLENDING_MULTIPLY",[qp]:"ENVMAP_BLENDING_MIX",[Xp]:"ENVMAP_BLENDING_ADD"};function Gy(n){return n.envMap===!1?"ENVMAP_BLENDING_NONE":Hy[n.combine]||"ENVMAP_BLENDING_NONE"}function Wy(n,e,t,i){let r=n.getContext(),s=t.defines,a=t.vertexShader,o=t.fragmentShader,l=By(t),c=t.envMapPMREM===!0?"ENVMAP_TYPE_PMREM":"ENVMAP_TYPE_CUBE",d=Vy(t),u=Gy(t),h=Iy(t),p=Ly(s),x=r.createProgram(),v,f,m=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(v=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(Qs).join(`
`),v.length>0&&(v+=`
`),f=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(Qs).join(`
`),f.length>0&&(f+=`
`)):(v=[Rf(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+d:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.diffuseRoughnessMapUv?"#define DIFFUSE_ROUGHNESSMAP_UV "+t.diffuseRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexNormals?"#define HAS_NORMAL":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Qs).join(`
`),f=[Rf(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+d:"",t.envMap?"#define "+u:"",t.envMapPMREM?"#define ENVMAP_MAX_LOD "+t.envMapMaxLod+".0":"",t.envMapPMREM?"#define ENVMAP_SIZE "+t.envMapSize+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.packedNormalMap?"#define USE_PACKED_NORMALMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.diffuseRoughness?"#define USE_DIFFUSE_ROUGHNESS":"",t.diffuseRoughnessMap?"#define USE_DIFFUSE_ROUGHNESSMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.retroreflection?"#define USE_RETROREFLECTION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==qn?"#define TONE_MAPPING":"",t.toneMapping!==qn?dt.tonemapping_pars_fragment:"",t.toneMapping!==qn?Cy("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",dt.colorspace_pars_fragment,ky("linearToOutputTexel",t.outputColorSpace),Ry(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Qs).join(`
`)),a=Hd(a),a=kf(a,t),a=Ef(a,t),o=Hd(o),o=kf(o,t),o=Ef(o,t),a=Cf(a),o=Cf(o),t.isRawShaderMaterial!==!0&&(m=`#version 300 es
`,v=[h,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+v,f=["#define varying in",t.glslVersion===kd?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===kd?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+f);let y=m+v+a,k=m+f+o,A=Mf(r,r.VERTEX_SHADER,y),M=Mf(r,r.FRAGMENT_SHADER,k);r.attachShader(x,A),r.attachShader(x,M),t.index0AttributeName!==void 0?r.bindAttribLocation(x,0,t.index0AttributeName):t.hasPositionAttribute===!0&&r.bindAttribLocation(x,0,"position"),r.linkProgram(x);function S(C){if(n.debug.checkShaderErrors){let B=r.getProgramInfoLog(x)||"",W=r.getShaderInfoLog(A)||"",F=r.getShaderInfoLog(M)||"",Y=B.trim(),K=W.trim(),O=F.trim(),I=!0,$=!0;if(r.getProgramParameter(x,r.LINK_STATUS)===!1)if(I=!1,typeof n.debug.onShaderError=="function")n.debug.onShaderError(r,x,A,M);else{let V=Af(r,A,"vertex"),Z=Af(r,M,"fragment");Qe("WebGLProgram: Shader Error "+r.getError()+" - VALIDATE_STATUS "+r.getProgramParameter(x,r.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+Y+`
`+V+`
`+Z)}else Y!==""?et("WebGLProgram: Program Info Log:",Y):(K===""||O==="")&&($=!1);$&&(C.diagnostics={runnable:I,programLog:Y,vertexShader:{log:K,prefix:v},fragmentShader:{log:O,prefix:f}})}r.deleteShader(A),r.deleteShader(M),g=new Hr(r,x),_=Py(r,x)}let g;this.getUniforms=function(){return g===void 0&&S(this),g};let _;this.getAttributes=function(){return _===void 0&&S(this),_};let L=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return L===!1&&(L=r.getProgramParameter(x,Sy)),L},this.destroy=function(){i.releaseStatesOfProgram(this),r.deleteProgram(x),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=My++,this.cacheKey=e,this.usedTimes=1,this.program=x,this.vertexShader=A,this.fragmentShader=M,this}var qy=0,Gd=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,i){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(i)===!1&&(r.add(i),i.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let i of t)i.usedTimes--,i.usedTimes===0&&this.shaderCache.delete(i.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,i=t.get(e);return i===void 0&&(i=new Set,t.set(e,i)),i}_getShaderStage(e){let t=this.shaderCache,i=t.get(e);return i===void 0&&(i=new Wd(e),t.set(e,i)),i}},Wd=class{constructor(e){this.id=qy++,this.code=e,this.usedTimes=0}};function Xy(n){return n===Ii||n===Zs||n===js}function $y(n,e,t,i,r,s){let a=new Lr,o=new Gd,l=new Set,c=[],d=new Map,u=i.logarithmicDepthBuffer,h={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function p(g){return l.add(g),g===0?"uv":`uv${g}`}function x(g,_,L,C,B,W){let F=C.fog,Y=B.geometry,K=g.isMeshStandardMaterial||g.isMeshLambertMaterial||g.isMeshPhongMaterial?C.environment:null,O=g.isMeshStandardMaterial||g.isMeshLambertMaterial&&!g.envMap||g.isMeshPhongMaterial&&!g.envMap,I=e.get(g.envMap||K,O),$=h[g.type],V=i.precision;g.precision!==null&&(V=i.getMaxPrecision(g.precision),V!==g.precision&&et("WebGLProgram.getParameters:",g.precision,"not supported, using",V,"instead."));let Z=Y.morphAttributes.position||Y.morphAttributes.normal||Y.morphAttributes.color,de=Z!==void 0?Z.length:0,be=0;Y.morphAttributes.position!==void 0&&(be=1),Y.morphAttributes.normal!==void 0&&(be=2),Y.morphAttributes.color!==void 0&&(be=3);let Ce,ee,q,te;if($){let Be=Yn[$];Ce=Be.vertexShader,ee=Be.fragmentShader}else{Ce=g.vertexShader,ee=g.fragmentShader;let Be=o.getVertexShaderStage(g),lt=o.getFragmentShaderStage(g);o.update(g,Be,lt),q=Be.id,te=lt.id}let xe=n.getRenderTarget(),oe=n.state.buffers.depth.getReversed(),ge=B.isInstancedMesh===!0,he=B.isBatchedMesh===!0,se=!!g.map,fe=!!g.matcap,pe=!!I,le=pe&&I.isPMREMTexture===!0,Ie=!!g.aoMap,_e=!!g.lightMap,ke=!!g.bumpMap&&g.wireframe===!1,Te=!!g.normalMap,re=!!g.displacementMap,ye=!!g.emissiveMap,Q=!!g.metalnessMap,ve=!!g.roughnessMap,Ee=g.anisotropy>0,R=g.clearcoat>0,He=g.diffuseRoughness>0,qe=g.dispersion>0,We=g.retroreflectivity>0,Se=g.iridescence>0,at=g.sheen>0,Pe=g.transmission>0,Ge=Ee&&!!g.anisotropyMap,E=R&&!!g.clearcoatMap,b=R&&!!g.clearcoatNormalMap,N=R&&!!g.clearcoatRoughnessMap,ne=He&&!!g.diffuseRoughnessMap,w=Se&&!!g.iridescenceMap,U=Se&&!!g.iridescenceThicknessMap,j=at&&!!g.sheenColorMap,H=at&&!!g.sheenRoughnessMap,J=!!g.specularMap,we=!!g.specularColorMap,De=!!g.specularIntensityMap,D=Pe&&!!g.transmissionMap,me=Pe&&!!g.thicknessMap,Me=!!g.gradientMap,Re=!!g.alphaMap,Ne=g.alphaTest>0,Oe=!!g.alphaHash,tt=!!g.extensions,Ae=qn;g.toneMapped&&(xe===null||xe.isXRRenderTarget===!0)&&(Ae=n.toneMapping);let ot=le?I.isCompressedCubeTexture?I.image[0].mipmaps:I.mipmaps:null,Ze={shaderID:$,shaderType:g.type,shaderName:g.name,vertexShader:Ce,fragmentShader:ee,defines:g.defines,customVertexShaderID:q,customFragmentShaderID:te,isRawShaderMaterial:g.isRawShaderMaterial===!0,glslVersion:g.glslVersion,precision:V,batching:he,batchingColor:he&&B._colorsTexture!==null,instancing:ge,instancingColor:ge&&B.instanceColor!==null,instancingMorph:ge&&B.morphTexture!==null,outputColorSpace:xe===null?n.outputColorSpace:xe.isXRRenderTarget===!0?xe.texture.colorSpace:mt.workingColorSpace,alphaToCoverage:!!g.alphaToCoverage,map:se,matcap:fe,envMap:pe,envMapMode:pe&&I.mapping,envMapPMREM:le,envMapMaxLod:le?ot.length-1:null,envMapSize:le?ot[0].width:null,aoMap:Ie,lightMap:_e,bumpMap:ke,normalMap:Te,displacementMap:re,emissiveMap:ye,normalMapObjectSpace:Te&&g.normalMapType===Zp,normalMapTangentSpace:Te&&g.normalMapType===Tl,packedNormalMap:Te&&g.normalMapType===Tl&&Xy(g.normalMap.format),metalnessMap:Q,roughnessMap:ve,anisotropy:Ee,anisotropyMap:Ge,clearcoat:R,clearcoatMap:E,clearcoatNormalMap:b,clearcoatRoughnessMap:N,diffuseRoughness:He,diffuseRoughnessMap:ne,dispersion:qe,retroreflection:We,iridescence:Se,iridescenceMap:w,iridescenceThicknessMap:U,sheen:at,sheenColorMap:j,sheenRoughnessMap:H,specularMap:J,specularColorMap:we,specularIntensityMap:De,transmission:Pe,transmissionMap:D,thicknessMap:me,gradientMap:Me,opaque:g.transparent===!1&&g.blending===Br&&g.alphaToCoverage===!1,alphaMap:Re,alphaTest:Ne,alphaHash:Oe,combine:g.combine,mapUv:se&&p(g.map.channel),aoMapUv:Ie&&p(g.aoMap.channel),lightMapUv:_e&&p(g.lightMap.channel),bumpMapUv:ke&&p(g.bumpMap.channel),normalMapUv:Te&&p(g.normalMap.channel),displacementMapUv:re&&p(g.displacementMap.channel),emissiveMapUv:ye&&p(g.emissiveMap.channel),metalnessMapUv:Q&&p(g.metalnessMap.channel),roughnessMapUv:ve&&p(g.roughnessMap.channel),anisotropyMapUv:Ge&&p(g.anisotropyMap.channel),clearcoatMapUv:E&&p(g.clearcoatMap.channel),clearcoatNormalMapUv:b&&p(g.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:N&&p(g.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:ne&&p(g.diffuseRoughnessMap.channel),iridescenceMapUv:w&&p(g.iridescenceMap.channel),iridescenceThicknessMapUv:U&&p(g.iridescenceThicknessMap.channel),sheenColorMapUv:j&&p(g.sheenColorMap.channel),sheenRoughnessMapUv:H&&p(g.sheenRoughnessMap.channel),specularMapUv:J&&p(g.specularMap.channel),specularColorMapUv:we&&p(g.specularColorMap.channel),specularIntensityMapUv:De&&p(g.specularIntensityMap.channel),transmissionMapUv:D&&p(g.transmissionMap.channel),thicknessMapUv:me&&p(g.thicknessMap.channel),alphaMapUv:Re&&p(g.alphaMap.channel),vertexTangents:!!Y.attributes.tangent&&(Te||Ee),vertexNormals:!!Y.attributes.normal,vertexColors:g.vertexColors,vertexAlphas:g.vertexColors===!0&&!!Y.attributes.color&&Y.attributes.color.itemSize===4,pointsUvs:B.isPoints===!0&&!!Y.attributes.uv&&(se||Re),fog:!!F,useFog:g.fog===!0,fogExp2:!!F&&F.isFogExp2,flatShading:g.wireframe===!1&&(g.flatShading===!0||Y.attributes.normal===void 0&&Te===!1&&(g.isMeshLambertMaterial||g.isMeshPhongMaterial||g.isMeshStandardMaterial||g.isMeshPhysicalMaterial)),sizeAttenuation:g.sizeAttenuation===!0,logarithmicDepthBuffer:u,reversedDepthBuffer:oe,skinning:B.isSkinnedMesh===!0,hasPositionAttribute:Y.attributes.position!==void 0,morphTargets:Y.morphAttributes.position!==void 0,morphNormals:Y.morphAttributes.normal!==void 0,morphColors:Y.morphAttributes.color!==void 0,morphTargetsCount:de,morphTextureStride:be,numSunLights:_.sun.length,numDirLights:_.directional.length,numPointLights:_.point.length,numSpotLights:_.spot.length,numSpotLightMaps:_.spotLightMap.length,numRectAreaLights:_.rectArea.length,numHemiLights:_.hemi.length,numSunLightShadows:_.sunShadowMap.length,numDirLightShadows:_.directionalShadowMap.length,numPointLightShadows:_.pointShadowMap.length,numSpotLightShadows:_.spotShadowMap.length,numSpotLightShadowsWithMaps:_.numSpotLightShadowsWithMaps,numLightProbeGrids:W.filter(Be=>Be.texture!==null).length,numClippingPlanes:s.numPlanes,numClipIntersection:s.numIntersection,dithering:g.dithering,shadowMapEnabled:n.shadowMap.enabled&&L.length>0,shadowMapType:n.shadowMap.type,toneMapping:Ae,decodeVideoTexture:se&&g.map.isVideoTexture===!0&&mt.getTransfer(g.map.colorSpace)===_t,decodeVideoTextureEmissive:ye&&g.emissiveMap.isVideoTexture===!0&&mt.getTransfer(g.emissiveMap.colorSpace)===_t,premultipliedAlpha:g.premultipliedAlpha,doubleSided:g.side===nn,flipSided:g.side===en,useDepthPacking:g.depthPacking>=0,depthPacking:g.depthPacking||0,index0AttributeName:g.index0AttributeName,extensionClipCullDistance:tt&&g.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(tt&&g.extensions.multiDraw===!0||he)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:g.customProgramCacheKey()};return Ze.vertexUv1s=l.has(1),Ze.vertexUv2s=l.has(2),Ze.vertexUv3s=l.has(3),l.clear(),Ze}function v(g){let _=[];if(g.shaderID?_.push(g.shaderID):(_.push(g.customVertexShaderID),_.push(g.customFragmentShaderID)),g.defines!==void 0)for(let L in g.defines)_.push(L),_.push(g.defines[L]);return g.isRawShaderMaterial===!1&&(f(_,g),m(_,g)),_.push(g.customProgramCacheKey),_.join()}function f(g,_){g.push(_.precision),g.push(_.outputColorSpace),g.push(_.envMapMode),g.push(_.envMapPMREM),g.push(_.envMapMaxLod),g.push(_.envMapSize),g.push(_.mapUv),g.push(_.alphaMapUv),g.push(_.lightMapUv),g.push(_.aoMapUv),g.push(_.bumpMapUv),g.push(_.normalMapUv),g.push(_.displacementMapUv),g.push(_.emissiveMapUv),g.push(_.metalnessMapUv),g.push(_.roughnessMapUv),g.push(_.anisotropyMapUv),g.push(_.clearcoatMapUv),g.push(_.clearcoatNormalMapUv),g.push(_.clearcoatRoughnessMapUv),g.push(_.diffuseRoughnessMapUv),g.push(_.iridescenceMapUv),g.push(_.iridescenceThicknessMapUv),g.push(_.sheenColorMapUv),g.push(_.sheenRoughnessMapUv),g.push(_.specularMapUv),g.push(_.specularColorMapUv),g.push(_.specularIntensityMapUv),g.push(_.transmissionMapUv),g.push(_.thicknessMapUv),g.push(_.combine),g.push(_.fogExp2),g.push(_.sizeAttenuation),g.push(_.morphTargetsCount),g.push(_.numSunLights),g.push(_.numDirLights),g.push(_.numPointLights),g.push(_.numSpotLights),g.push(_.numSpotLightMaps),g.push(_.numHemiLights),g.push(_.numRectAreaLights),g.push(_.numSunLightShadows),g.push(_.numDirLightShadows),g.push(_.numPointLightShadows),g.push(_.numSpotLightShadows),g.push(_.numSpotLightShadowsWithMaps),g.push(_.numLightProbeGrids),g.push(_.shadowMapType),g.push(_.toneMapping),g.push(_.numClippingPlanes),g.push(_.numClipIntersection),g.push(_.depthPacking)}function m(g,_){a.disableAll(),_.instancing&&a.enable(0),_.instancingColor&&a.enable(1),_.instancingMorph&&a.enable(2),_.matcap&&a.enable(3),_.envMap&&a.enable(4),_.normalMapObjectSpace&&a.enable(5),_.normalMapTangentSpace&&a.enable(6),_.clearcoat&&a.enable(7),_.iridescence&&a.enable(8),_.alphaTest&&a.enable(9),_.vertexColors&&a.enable(10),_.vertexAlphas&&a.enable(11),_.vertexUv1s&&a.enable(12),_.vertexUv2s&&a.enable(13),_.vertexUv3s&&a.enable(14),_.vertexTangents&&a.enable(15),_.anisotropy&&a.enable(16),_.alphaHash&&a.enable(17),_.batching&&a.enable(18),_.dispersion&&a.enable(19),_.retroreflection&&a.enable(24),_.diffuseRoughness&&a.enable(25),_.batchingColor&&a.enable(20),_.gradientMap&&a.enable(21),_.packedNormalMap&&a.enable(22),_.vertexNormals&&a.enable(23),g.push(a.mask),a.disableAll(),_.fog&&a.enable(0),_.useFog&&a.enable(1),_.flatShading&&a.enable(2),_.logarithmicDepthBuffer&&a.enable(3),_.reversedDepthBuffer&&a.enable(4),_.skinning&&a.enable(5),_.morphTargets&&a.enable(6),_.morphNormals&&a.enable(7),_.morphColors&&a.enable(8),_.premultipliedAlpha&&a.enable(9),_.shadowMapEnabled&&a.enable(10),_.doubleSided&&a.enable(11),_.flipSided&&a.enable(12),_.useDepthPacking&&a.enable(13),_.dithering&&a.enable(14),_.transmission&&a.enable(15),_.sheen&&a.enable(16),_.opaque&&a.enable(17),_.pointsUvs&&a.enable(18),_.decodeVideoTexture&&a.enable(19),_.decodeVideoTextureEmissive&&a.enable(20),_.alphaToCoverage&&a.enable(21),_.numLightProbeGrids>0&&a.enable(22),_.hasPositionAttribute&&a.enable(23),g.push(a.mask)}function y(g){let _=h[g.type],L;if(_){let C=Yn[_];L=hf.clone(C.uniforms)}else L=g.uniforms;return L}function k(g,_){let L=d.get(_);return L!==void 0?++L.usedTimes:(L=new Wy(n,_,g,r),c.push(L),d.set(_,L)),L}function A(g){if(--g.usedTimes===0){let _=c.indexOf(g);c[_]=c[c.length-1],c.pop(),d.delete(g.cacheKey),g.destroy()}}function M(g){o.remove(g)}function S(){o.dispose()}return{getParameters:x,getProgramCacheKey:v,getUniforms:y,acquireProgram:k,releaseProgram:A,releaseShaderCache:M,programs:c,dispose:S}}function Yy(){let n=new WeakMap;function e(a){return n.has(a)}function t(a){let o=n.get(a);return o===void 0&&(o={},n.set(a,o)),o}function i(a){n.delete(a)}function r(a,o,l){n.get(a)[o]=l}function s(){n=new WeakMap}return{has:e,get:t,remove:i,update:r,dispose:s}}function Zy(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.material.id!==e.material.id?n.material.id-e.material.id:n.materialVariant!==e.materialVariant?n.materialVariant-e.materialVariant:n.z!==e.z?n.z-e.z:n.id-e.id}function If(n,e){return n.groupOrder!==e.groupOrder?n.groupOrder-e.groupOrder:n.renderOrder!==e.renderOrder?n.renderOrder-e.renderOrder:n.z!==e.z?e.z-n.z:n.id-e.id}function Lf(){let n=[],e=0,t=[],i=[],r=[];function s(){e=0,t.length=0,i.length=0,r.length=0}function a(h){let p=0;return h.isInstancedMesh&&(p+=2),h.isSkinnedMesh&&(p+=1),p}function o(h,p,x,v,f,m){let y=n[e];return y===void 0?(y={id:h.id,object:h,geometry:p,material:x,materialVariant:a(h),groupOrder:v,renderOrder:h.renderOrder,z:f,group:m},n[e]=y):(y.id=h.id,y.object=h,y.geometry=p,y.material=x,y.materialVariant=a(h),y.groupOrder=v,y.renderOrder=h.renderOrder,y.z=f,y.group=m),e++,y}function l(h,p,x,v,f,m,y){y.reversedDepth===!0&&(f=-f);let k=o(h,p,x,v,f,m);x.transmission>0?i.push(k):x.transparent===!0?r.push(k):t.push(k)}function c(h,p,x,v,f,m){let y=o(h,p,x,v,f,m);x.transmission>0?i.unshift(y):x.transparent===!0?r.unshift(y):t.unshift(y)}function d(h,p){t.length>1&&t.sort(h||Zy),i.length>1&&i.sort(p||If),r.length>1&&r.sort(p||If)}function u(){for(let h=e,p=n.length;h<p;h++){let x=n[h];if(x.id===null)break;x.id=null,x.object=null,x.geometry=null,x.material=null,x.group=null}}return{opaque:t,transmissive:i,transparent:r,init:s,push:l,unshift:c,finish:u,sort:d}}function jy(){let n=new WeakMap;function e(i,r){let s=n.get(i),a;return s===void 0?(a=new Lf,n.set(i,[a])):r>=s.length?(a=new Lf,s.push(a)):a=s[r],a}function t(){n=new WeakMap}return{get:e,dispose:t}}function Jy(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={direction:new ie,color:new st};break;case"SpotLight":t={position:new ie,direction:new ie,color:new st,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new ie,color:new st,distance:0,decay:0};break;case"HemisphereLight":t={direction:new ie,skyColor:new st,groundColor:new st};break;case"RectAreaLight":t={color:new st,position:new ie,halfWidth:new ie,halfHeight:new ie};break}return n[e.id]=t,t}}}function Ky(){let n={};return{get:function(e){if(n[e.id]!==void 0)return n[e.id];let t;switch(e.type){case"SunLight":case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new it};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new it};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new it,shadowCameraNear:1,shadowCameraFar:1e3};break}return n[e.id]=t,t}}}var Qy=0;function e1(n,e){return(e.castShadow?2:0)-(n.castShadow?2:0)+(e.map?1:0)-(n.map?1:0)}function t1(n){let e=new Jy,t=Ky(),i={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},r=new ie,s=new vt,a=new vt;function o(c){let d=0,u=0,h=0,p=0,x=0,v=0,f=0,m=0,y=0,k=0,A=0,M=0,S=0,g=0,_=0,L=0;c.sort(e1);for(let B=0,W=c.length;B<W;B++){let F=c[B],Y=F.color,K=F.intensity,O=F.distance,I=null;if(F.shadow&&F.shadow.map&&(F.shadow.map.texture.format===Ii?I=F.shadow.map.texture:I=F.shadow.map.depthTexture||F.shadow.map.texture),F.isAmbientLight)d+=Y.r*K,u+=Y.g*K,h+=Y.b*K;else if(F.isSunLight){let $=e.get(F);if($.color.copy(F.color).multiplyScalar(F.intensity),F.castShadow){let V=F.shadow,Z=t.get(F);Z.shadowIntensity=V.intensity,Z.shadowBias=V.bias,Z.shadowNormalBias=V.normalBias,Z.shadowRadius=V.radius,Z.shadowMapSize.copy(V.mapSize).multiply(V.getFrameExtents()),i.sunShadow[x]=Z,i.sunShadowMap[x]=I;let de=V.getViewportCount();for(let be=0;be<de;be++)i.sunShadowMatrix[v+be]=V.getMatrix(be),i.sunShadowCascade[v+be]=V._cascadeData[be];v+=de,x++}i.sun[p]=$,p++}else if(F.isDirectionalLight){let $=e.get(F);if($.color.copy(F.color).multiplyScalar(F.intensity),F.castShadow){let V=F.shadow,Z=t.get(F);Z.shadowIntensity=V.intensity,Z.shadowBias=V.bias,Z.shadowNormalBias=V.normalBias,Z.shadowRadius=V.radius,Z.shadowMapSize=V.mapSize,i.directionalShadow[f]=Z,i.directionalShadowMap[f]=I,i.directionalShadowMatrix[f]=F.shadow.matrix,M++}i.directional[f]=$,f++}else if(F.isSpotLight){let $=e.get(F);$.position.setFromMatrixPosition(F.matrixWorld),$.color.copy(Y).multiplyScalar(K),$.distance=O,$.coneCos=Math.cos(F.angle),$.penumbraCos=Math.cos(F.angle*(1-F.penumbra)),$.decay=F.decay,i.spot[y]=$;let V=F.shadow;if(F.map&&(i.spotLightMap[_]=F.map,_++,V.updateMatrices(F),F.castShadow&&L++),i.spotLightMatrix[y]=V.matrix,F.castShadow){let Z=t.get(F);Z.shadowIntensity=V.intensity,Z.shadowBias=V.bias,Z.shadowNormalBias=V.normalBias,Z.shadowRadius=V.radius,Z.shadowMapSize=V.mapSize,i.spotShadow[y]=Z,i.spotShadowMap[y]=I,g++}y++}else if(F.isRectAreaLight){let $=e.get(F);$.color.copy(Y).multiplyScalar(K),$.halfWidth.set(F.width*.5,0,0),$.halfHeight.set(0,F.height*.5,0),i.rectArea[k]=$,k++}else if(F.isPointLight){let $=e.get(F);if($.color.copy(F.color).multiplyScalar(F.intensity),$.distance=F.distance,$.decay=F.decay,F.castShadow){let V=F.shadow,Z=t.get(F);Z.shadowIntensity=V.intensity,Z.shadowBias=V.bias,Z.shadowNormalBias=V.normalBias,Z.shadowRadius=V.radius,Z.shadowMapSize=V.mapSize,Z.shadowCameraNear=V.camera.near,Z.shadowCameraFar=V.camera.far,i.pointShadow[m]=Z,i.pointShadowMap[m]=I,i.pointShadowMatrix[m]=F.shadow.matrix,S++}i.point[m]=$,m++}else if(F.isHemisphereLight){let $=e.get(F);$.skyColor.copy(F.color).multiplyScalar(K),$.groundColor.copy(F.groundColor).multiplyScalar(K),i.hemi[A]=$,A++}}k>0&&(n.has("OES_texture_float_linear")===!0?(i.rectAreaLTC1=ze.LTC_FLOAT_1,i.rectAreaLTC2=ze.LTC_FLOAT_2):(i.rectAreaLTC1=ze.LTC_HALF_1,i.rectAreaLTC2=ze.LTC_HALF_2)),i.ambient[0]=d,i.ambient[1]=u,i.ambient[2]=h;let C=i.hash;(C.sunLength!==p||C.directionalLength!==f||C.pointLength!==m||C.spotLength!==y||C.rectAreaLength!==k||C.hemiLength!==A||C.numSunShadows!==x||C.numDirectionalShadows!==M||C.numPointShadows!==S||C.numSpotShadows!==g||C.numSpotMaps!==_)&&(i.sun.length=p,i.directional.length=f,i.spot.length=y,i.rectArea.length=k,i.point.length=m,i.hemi.length=A,i.sunShadow.length=x,i.sunShadowMap.length=x,i.sunShadowMatrix.length=v,i.sunShadowCascade.length=v,i.directionalShadow.length=M,i.directionalShadowMap.length=M,i.directionalShadowMatrix.length=M,i.pointShadow.length=S,i.pointShadowMap.length=S,i.pointShadowMatrix.length=S,i.spotShadow.length=g,i.spotShadowMap.length=g,i.spotLightMatrix.length=g+_-L,i.spotLightMap.length=_,i.numSpotLightShadowsWithMaps=L,C.sunLength=p,C.directionalLength=f,C.pointLength=m,C.spotLength=y,C.rectAreaLength=k,C.hemiLength=A,C.numSunShadows=x,C.numDirectionalShadows=M,C.numPointShadows=S,C.numSpotShadows=g,C.numSpotMaps=_,i.version=Qy++)}function l(c,d){let u=0,h=0,p=0,x=0,v=0,f=0,m=d.matrixWorldInverse;for(let y=0,k=c.length;y<k;y++){let A=c[y];if(A.isSunLight){let M=i.sun[u];M.direction.setFromMatrixPosition(A.matrixWorld),M.direction.transformDirection(m),u++}else if(A.isDirectionalLight){let M=i.directional[h];M.direction.setFromMatrixPosition(A.matrixWorld),r.setFromMatrixPosition(A.target.matrixWorld),M.direction.sub(r),M.direction.transformDirection(m),h++}else if(A.isSpotLight){let M=i.spot[x];M.position.setFromMatrixPosition(A.matrixWorld),M.position.applyMatrix4(m),M.direction.setFromMatrixPosition(A.matrixWorld),r.setFromMatrixPosition(A.target.matrixWorld),M.direction.sub(r),M.direction.transformDirection(m),x++}else if(A.isRectAreaLight){let M=i.rectArea[v];M.position.setFromMatrixPosition(A.matrixWorld),M.position.applyMatrix4(m),a.identity(),s.copy(A.matrixWorld),s.premultiply(m),a.extractRotation(s),M.halfWidth.set(A.width*.5,0,0),M.halfHeight.set(0,A.height*.5,0),M.halfWidth.applyMatrix4(a),M.halfHeight.applyMatrix4(a),v++}else if(A.isPointLight){let M=i.point[p];M.position.setFromMatrixPosition(A.matrixWorld),M.position.applyMatrix4(m),p++}else if(A.isHemisphereLight){let M=i.hemi[f];M.direction.setFromMatrixPosition(A.matrixWorld),M.direction.transformDirection(m),f++}}}return{setup:o,setupView:l,state:i}}function Pf(n){let e=new t1(n),t=[],i=[],r=[];function s(u){d.camera=u,t.length=0,i.length=0,r.length=0}function a(u){u.isLightProbeGrid?r.push(u):t.push(u)}function o(u){i.push(u)}function l(){e.setup(t),r.sort((u,h)=>u.priority-h.priority||u.id-h.id)}function c(u){e.setupView(t,u)}let d={lightsArray:t,shadowsArray:i,lightProbeGridArray:r,camera:null,lights:e,transmissionRenderTarget:{},textureUnits:0};return{init:s,state:d,setupLights:l,setupLightsView:c,pushLight:a,pushShadow:o}}function n1(n){let e=new WeakMap;function t(r,s=0){let a=e.get(r),o;return a===void 0?(o=new Pf(n),e.set(r,[o])):s>=a.length?(o=new Pf(n),a.push(o)):o=a[s],o}function i(){e=new WeakMap}return{get:t,dispose:i}}var i1=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,r1=`uniform sampler2D shadow_pass;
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
}`,s1=[new ie(1,0,0),new ie(-1,0,0),new ie(0,1,0),new ie(0,-1,0),new ie(0,0,1),new ie(0,0,-1)],a1=[new ie(0,-1,0),new ie(0,-1,0),new ie(0,0,1),new ie(0,0,-1),new ie(0,-1,0),new ie(0,-1,0)],Nf=new vt,Ks=new ie,Fd=new ie;function o1(n,e,t){let i=new Ti,r=new it,s=new it,a=new At,o=new ko,l=new Eo,c={},d=t.maxTextureSize,u={[Ci]:en,[en]:Ci,[nn]:nn},h=new cn({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new it},radius:{value:4}},vertexShader:i1,fragmentShader:r1}),p=h.clone();p.defines.HORIZONTAL_PASS=1;let x=new Gt;x.setAttribute("position",new tn(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let v=new Nt(x,h),f=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Vs;let m=this.type;this.render=function(S,g,_){if(f.enabled===!1||f.autoUpdate===!1&&f.needsUpdate===!1||S.length===0)return;this.type===Ap&&(et("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."),this.type=Vs);let L=n.getRenderTarget(),C=n.getActiveCubeFace(),B=n.getActiveMipmapLevel(),W=n.state;W.setBlending(Zi),W.buffers.depth.getReversed()===!0?W.buffers.color.setClear(0,0,0,0):W.buffers.color.setClear(1,1,1,1),W.buffers.depth.setTest(!0),W.setScissorTest(!1);let F=m!==this.type;F&&g.traverse(function(Y){Y.material&&(Array.isArray(Y.material)?Y.material.forEach(K=>K.needsUpdate=!0):Y.material.needsUpdate=!0)});for(let Y=0,K=S.length;Y<K;Y++){let O=S[Y],I=O.shadow;if(I===void 0){et("WebGLShadowMap:",O,"has no shadow.");continue}if(I.autoUpdate===!1&&I.needsUpdate===!1)continue;r.copy(I.mapSize);let $=I.getFrameExtents();r.multiply($),s.copy(I.mapSize),(r.x>d||r.y>d)&&(r.x>d&&(s.x=Math.floor(d/$.x),r.x=s.x*$.x,I.mapSize.x=s.x),r.y>d&&(s.y=Math.floor(d/$.y),r.y=s.y*$.y,I.mapSize.y=s.y));let V=n.state.buffers.depth.getReversed();if(I.camera._reversedDepth=V,I.map===null||F===!0){if(I.map!==null&&(I.map.depthTexture!==null&&(I.map.depthTexture.dispose(),I.map.depthTexture=null),I.map.dispose()),this.type===Or){if(O.isPointLight){et("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}I.map=new ln(r.x,r.y,{format:Ii,type:Rn,minFilter:Jt,magFilter:Jt,generateMipmaps:!1}),I.map.texture.name=O.name+".shadowMap",I.map.depthTexture=new si(r.x,r.y,hn),I.map.depthTexture.name=O.name+".shadowMapDepth",I.map.depthTexture.format=Vn,I.map.depthTexture.compareFunction=null,I.map.depthTexture.minFilter=Lt,I.map.depthTexture.magFilter=Lt}else O.isPointLight?(I.map=new ea(r.x),I.map.depthTexture=new Rs(r.x,Cn)):(I.map=new ln(r.x,r.y),I.map.depthTexture=new si(r.x,r.y,Cn)),I.map.depthTexture.name=O.name+".shadowMap",I.map.depthTexture.format=Vn,this.type===Vs?(I.map.depthTexture.compareFunction=V?Td:Md,I.map.depthTexture.minFilter=Jt,I.map.depthTexture.magFilter=Jt):(I.map.depthTexture.compareFunction=null,I.map.depthTexture.minFilter=Lt,I.map.depthTexture.magFilter=Lt);I.camera.updateProjectionMatrix()}I.map.isWebGLCubeRenderTarget!==!0&&(I.map.width!==r.x||I.map.height!==r.y)&&I.map.setSize(r.x,r.y);let Z=I.map.isWebGLCubeRenderTarget?6:I.getViewportCount();O.isPointLight!==!0&&I.updateMatrices(O,_);let de=(I.camera.layers.mask&4294967294)!==0?I.camera.layers:_.layers;for(let be=0;be<Z;be++){let Ce=I.getCamera(be);if(O.isPointLight){let ee=I.camera,q=I.matrix,te=O.distance||ee.far;te!==ee.far&&(ee.far=te,ee.updateProjectionMatrix()),Ks.setFromMatrixPosition(O.matrixWorld),ee.position.copy(Ks),Fd.copy(ee.position),Fd.add(s1[be]),ee.up.copy(a1[be]),ee.lookAt(Fd),ee.updateMatrixWorld(),q.makeTranslation(-Ks.x,-Ks.y,-Ks.z),Nf.multiplyMatrices(ee.projectionMatrix,ee.matrixWorldInverse),I._frustum.setFromProjectionMatrix(Nf,ee.coordinateSystem,ee.reversedDepth)}if(I.map.isWebGLCubeRenderTarget)n.setRenderTarget(I.map,be),n.clear();else{be===0&&(n.setRenderTarget(I.map),n.clear());let ee=I.getViewport(be);a.set(s.x*ee.x,s.y*ee.y,s.x*ee.z,s.y*ee.w),W.viewport(a)}i=I.getFrustum(be),A(g,_,Ce,O,de,this.type)}I.isPointLightShadow!==!0&&this.type===Or&&y(I,_),I.needsUpdate=!1}m=this.type,f.needsUpdate=!1,n.setRenderTarget(L,C,B)};function y(S,g){let _=e.update(v);h.defines.VSM_SAMPLES!==S.blurSamples&&(h.defines.VSM_SAMPLES=S.blurSamples,p.defines.VSM_SAMPLES=S.blurSamples,h.needsUpdate=!0,p.needsUpdate=!0),S.mapPass===null?S.mapPass=new ln(r.x,r.y,{format:Ii,type:Rn}):(S.mapPass.width!==S.map.width||S.mapPass.height!==S.map.height)&&S.mapPass.setSize(S.map.width,S.map.height),h.uniforms.shadow_pass.value=S.map.depthTexture,h.uniforms.resolution.value.set(S.map.width,S.map.height),h.uniforms.radius.value=S.radius,n.setRenderTarget(S.mapPass),n.clear(),n.renderBufferDirect(g,null,_,h,v,null),p.uniforms.shadow_pass.value=S.mapPass.texture,p.uniforms.resolution.value.set(S.map.width,S.map.height),p.uniforms.radius.value=S.radius,n.setRenderTarget(S.map),n.clear(),n.renderBufferDirect(g,null,_,p,v,null)}function k(S,g,_,L){let C=null,B=_.isPointLight===!0?S.customDistanceMaterial:S.customDepthMaterial;if(B!==void 0)C=B;else if(C=_.isPointLight===!0?l:o,n.localClippingEnabled&&g.clipShadows===!0&&Array.isArray(g.clippingPlanes)&&g.clippingPlanes.length!==0||g.displacementMap&&g.displacementScale!==0||g.alphaMap&&g.alphaTest>0||g.map&&g.alphaTest>0||g.alphaToCoverage===!0){let W=C.uuid,F=g.uuid,Y=c[W];Y===void 0&&(Y={},c[W]=Y);let K=Y[F];K===void 0&&(K=C.clone(),Y[F]=K,g.addEventListener("dispose",M)),C=K}if(C.visible=g.visible,C.wireframe=g.wireframe,L===Or?C.side=g.shadowSide!==null?g.shadowSide:g.side:C.side=g.shadowSide!==null?g.shadowSide:u[g.side],C.alphaMap=g.alphaMap,C.alphaTest=g.alphaToCoverage===!0?.5:g.alphaTest,C.map=g.map,C.clipShadows=g.clipShadows,C.clippingPlanes=g.clippingPlanes,C.clipIntersection=g.clipIntersection,C.displacementMap=g.displacementMap,C.displacementScale=g.displacementScale,C.displacementBias=g.displacementBias,C.wireframeLinewidth=g.wireframeLinewidth,C.linewidth=g.linewidth,_.isPointLight===!0&&C.isMeshDistanceMaterial===!0){let W=n.properties.get(C);W.light=_}return C}function A(S,g,_,L,C,B){if(S.visible===!1)return;if(S.layers.test(C)&&(S.isMesh||S.isLine||S.isPoints)&&(S.castShadow||S.receiveShadow&&B===Or)&&(!S.frustumCulled||S.intersectsFrustum(i))){S.modelViewMatrix.multiplyMatrices(_.matrixWorldInverse,S.matrixWorld);let Y=e.update(S),K=S.material;if(Array.isArray(K)){let O=Y.groups;for(let I=0,$=O.length;I<$;I++){let V=O[I],Z=K[V.materialIndex];if(Z&&Z.visible){let de=k(S,Z,L,B);S.onBeforeShadow(n,S,g,_,Y,de,V),n.renderBufferDirect(_,null,Y,de,S,V),S.onAfterShadow(n,S,g,_,Y,de,V)}}}else if(K.visible){let O=k(S,K,L,B);S.onBeforeShadow(n,S,g,_,Y,O,null),n.renderBufferDirect(_,null,Y,O,S,null),S.onAfterShadow(n,S,g,_,Y,O,null)}}let F=S.children;for(let Y=0,K=F.length;Y<K;Y++)A(F[Y],g,_,L,C,B)}function M(S){S.target.removeEventListener("dispose",M);for(let _ in c){let L=c[_],C=S.target.uuid;C in L&&(L[C].dispose(),delete L[C])}}}function l1(n,e){function t(){let D=!1,me=new At,Me=null,Re=new At(0,0,0,0);return{setMask:function(Ne){Me!==Ne&&!D&&(n.colorMask(Ne,Ne,Ne,Ne),Me=Ne)},setLocked:function(Ne){D=Ne},setClear:function(Ne,Oe,tt,Ae,ot){ot===!0&&(Ne*=Ae,Oe*=Ae,tt*=Ae),me.set(Ne,Oe,tt,Ae),Re.equals(me)===!1&&(n.clearColor(Ne,Oe,tt,Ae),Re.copy(me))},reset:function(){D=!1,Me=null,Re.set(-1,0,0,0)}}}function i(){let D=!1,me=!1,Me=null,Re=null,Ne=null;return{setReversed:function(Oe){if(me!==Oe){let tt=e.get("EXT_clip_control");Oe?tt.clipControlEXT(tt.LOWER_LEFT_EXT,tt.ZERO_TO_ONE_EXT):tt.clipControlEXT(tt.LOWER_LEFT_EXT,tt.NEGATIVE_ONE_TO_ONE_EXT),me=Oe;let Ae=Ne;Ne=null,this.setClear(Ae)}},getReversed:function(){return me},setTest:function(Oe){Oe?oe(n.DEPTH_TEST):ge(n.DEPTH_TEST)},setMask:function(Oe){Me!==Oe&&!D&&(n.depthMask(Oe),Me=Oe)},setFunc:function(Oe){if(me&&(Oe=of[Oe]),Re!==Oe){switch(Oe){case lo:n.depthFunc(n.NEVER);break;case co:n.depthFunc(n.ALWAYS);break;case ho:n.depthFunc(n.LESS);break;case kr:n.depthFunc(n.LEQUAL);break;case uo:n.depthFunc(n.EQUAL);break;case po:n.depthFunc(n.GEQUAL);break;case fo:n.depthFunc(n.GREATER);break;case mo:n.depthFunc(n.NOTEQUAL);break;default:n.depthFunc(n.LEQUAL)}Re=Oe}},setLocked:function(Oe){D=Oe},setClear:function(Oe){Ne!==Oe&&(Ne=Oe,me&&(Oe=1-Oe),n.clearDepth(Oe))},reset:function(){D=!1,Me=null,Re=null,Ne=null,me=!1}}}function r(){let D=!1,me=null,Me=null,Re=null,Ne=null,Oe=null,tt=null,Ae=null,ot=null;return{setTest:function(Ze){D||(Ze?oe(n.STENCIL_TEST):ge(n.STENCIL_TEST))},setMask:function(Ze){me!==Ze&&!D&&(n.stencilMask(Ze),me=Ze)},setFunc:function(Ze,Be,lt){(Me!==Ze||Re!==Be||Ne!==lt)&&(n.stencilFunc(Ze,Be,lt),Me=Ze,Re=Be,Ne=lt)},setOp:function(Ze,Be,lt){(Oe!==Ze||tt!==Be||Ae!==lt)&&(n.stencilOp(Ze,Be,lt),Oe=Ze,tt=Be,Ae=lt)},setLocked:function(Ze){D=Ze},setClear:function(Ze){ot!==Ze&&(n.clearStencil(Ze),ot=Ze)},reset:function(){D=!1,me=null,Me=null,Re=null,Ne=null,Oe=null,tt=null,Ae=null,ot=null}}}let s=new t,a=new i,o=new r,l={},c=new WeakMap,d={},u={},h={},p=new WeakMap,x=[],v=null,f=!1,m=null,y=null,k=null,A=null,M=null,S=null,g=null,_=new st(0,0,0),L=0,C=!1,B=null,W=null,F=null,Y=null,K=null,O=n.getParameter(n.MAX_COMBINED_TEXTURE_IMAGE_UNITS),I=!1,$=0,V=n.getParameter(n.VERSION);V.indexOf("WebGL")!==-1?($=parseFloat(/^WebGL (\d)/.exec(V)[1]),I=$>=1):V.indexOf("OpenGL ES")!==-1&&($=parseFloat(/^OpenGL ES (\d)/.exec(V)[1]),I=$>=2);let Z=null,de={},be=n.getParameter(n.SCISSOR_BOX),Ce=n.getParameter(n.VIEWPORT),ee=new At().fromArray(be),q=new At().fromArray(Ce);function te(D,me,Me,Re){let Ne=new Uint8Array(4),Oe=n.createTexture();n.bindTexture(D,Oe),n.texParameteri(D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(D,n.TEXTURE_MAG_FILTER,n.NEAREST);for(let tt=0;tt<Me;tt++)D===n.TEXTURE_3D||D===n.TEXTURE_2D_ARRAY?n.texImage3D(me,0,n.RGBA,1,1,Re,0,n.RGBA,n.UNSIGNED_BYTE,Ne):n.texImage2D(me+tt,0,n.RGBA,1,1,0,n.RGBA,n.UNSIGNED_BYTE,Ne);return Oe}let xe={};xe[n.TEXTURE_2D]=te(n.TEXTURE_2D,n.TEXTURE_2D,1),xe[n.TEXTURE_CUBE_MAP]=te(n.TEXTURE_CUBE_MAP,n.TEXTURE_CUBE_MAP_POSITIVE_X,6),xe[n.TEXTURE_2D_ARRAY]=te(n.TEXTURE_2D_ARRAY,n.TEXTURE_2D_ARRAY,1,1),xe[n.TEXTURE_3D]=te(n.TEXTURE_3D,n.TEXTURE_3D,1,1),s.setClear(0,0,0,1),a.setClear(1),o.setClear(0),oe(n.DEPTH_TEST),a.setFunc(kr),Te(!1),re(id),oe(n.CULL_FACE),_e(Zi);function oe(D){d[D]!==!0&&(n.enable(D),d[D]=!0)}function ge(D){d[D]!==!1&&(n.disable(D),d[D]=!1)}function he(D,me){return D===n.FRAMEBUFFER?h[n.DRAW_FRAMEBUFFER]===me&&h[n.READ_FRAMEBUFFER]===me?!1:(n.bindFramebuffer(n.FRAMEBUFFER,me),h[n.DRAW_FRAMEBUFFER]=me,h[n.READ_FRAMEBUFFER]=me,!0):h[D]===me?!1:(n.bindFramebuffer(D,me),h[D]=me,!0)}function se(D){return D===n.FRAMEBUFFER&&(D=n.DRAW_FRAMEBUFFER),h[D]||null}function fe(D,me){let Me=x,Re=!1;if(D){Me=p.get(me),Me===void 0&&(Me=[],p.set(me,Me));let Ne=D.textures;if(Me.length!==Ne.length||Me[0]!==n.COLOR_ATTACHMENT0){for(let Oe=0,tt=Ne.length;Oe<tt;Oe++)Me[Oe]=n.COLOR_ATTACHMENT0+Oe;Me.length=Ne.length,Re=!0}}else Me[0]!==n.BACK&&(Me[0]=n.BACK,Re=!0);Re&&n.drawBuffers(Me)}function pe(D){return v!==D?(n.useProgram(D),v=D,!0):!1}let le={[ji]:n.FUNC_ADD,[Ep]:n.FUNC_SUBTRACT,[Cp]:n.FUNC_REVERSE_SUBTRACT};le[Rp]=n.MIN,le[Ip]=n.MAX;let Ie={[Lp]:n.ZERO,[Pp]:n.ONE,[Np]:n.SRC_COLOR,[ad]:n.SRC_ALPHA,[zp]:n.SRC_ALPHA_SATURATE,[Op]:n.DST_COLOR,[Up]:n.DST_ALPHA,[Dp]:n.ONE_MINUS_SRC_COLOR,[od]:n.ONE_MINUS_SRC_ALPHA,[Bp]:n.ONE_MINUS_DST_COLOR,[Fp]:n.ONE_MINUS_DST_ALPHA,[Vp]:n.CONSTANT_COLOR,[Hp]:n.ONE_MINUS_CONSTANT_COLOR,[Gp]:n.CONSTANT_ALPHA,[Wp]:n.ONE_MINUS_CONSTANT_ALPHA};function _e(D,me,Me,Re,Ne,Oe,tt,Ae,ot,Ze){if(D===Zi){f===!0&&(ge(n.BLEND),f=!1);return}if(f===!1&&(oe(n.BLEND),f=!0),D!==kp){if(D!==m||Ze!==C){if((y!==ji||M!==ji)&&(n.blendEquation(n.FUNC_ADD),y=ji,M=ji),Ze)switch(D){case Br:n.blendFuncSeparate(n.ONE,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Hs:n.blendFunc(n.ONE,n.ONE);break;case rd:n.blendFuncSeparate(n.ZERO,n.ONE_MINUS_SRC_COLOR,n.ZERO,n.ONE);break;case sd:n.blendFuncSeparate(n.DST_COLOR,n.ONE_MINUS_SRC_ALPHA,n.ZERO,n.ONE);break;default:Qe("WebGLState: Invalid blending: ",D);break}else switch(D){case Br:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE_MINUS_SRC_ALPHA,n.ONE,n.ONE_MINUS_SRC_ALPHA);break;case Hs:n.blendFuncSeparate(n.SRC_ALPHA,n.ONE,n.ONE,n.ONE);break;case rd:Qe("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case sd:Qe("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Qe("WebGLState: Invalid blending: ",D);break}k=null,A=null,S=null,g=null,_.set(0,0,0),L=0,m=D,C=Ze}return}Ne=Ne||me,Oe=Oe||Me,tt=tt||Re,(me!==y||Ne!==M)&&(n.blendEquationSeparate(le[me],le[Ne]),y=me,M=Ne),(Me!==k||Re!==A||Oe!==S||tt!==g)&&(n.blendFuncSeparate(Ie[Me],Ie[Re],Ie[Oe],Ie[tt]),k=Me,A=Re,S=Oe,g=tt),(Ae.equals(_)===!1||ot!==L)&&(n.blendColor(Ae.r,Ae.g,Ae.b,ot),_.copy(Ae),L=ot),m=D,C=!1}function ke(D,me){D.side===nn?ge(n.CULL_FACE):oe(n.CULL_FACE);let Me=D.side===en;me&&(Me=!Me),Te(Me),D.blending===Br&&D.transparent===!1?_e(Zi):_e(D.blending,D.blendEquation,D.blendSrc,D.blendDst,D.blendEquationAlpha,D.blendSrcAlpha,D.blendDstAlpha,D.blendColor,D.blendAlpha,D.premultipliedAlpha),a.setFunc(D.depthFunc),a.setTest(D.depthTest),a.setMask(D.depthWrite),s.setMask(D.colorWrite);let Re=D.stencilWrite;o.setTest(Re),Re&&(o.setMask(D.stencilWriteMask),o.setFunc(D.stencilFunc,D.stencilRef,D.stencilFuncMask),o.setOp(D.stencilFail,D.stencilZFail,D.stencilZPass)),Q(D.polygonOffset,D.polygonOffsetFactor,D.polygonOffsetUnits),D.alphaToCoverage===!0?oe(n.SAMPLE_ALPHA_TO_COVERAGE):ge(n.SAMPLE_ALPHA_TO_COVERAGE)}function Te(D){B!==D&&(D?n.frontFace(n.CW):n.frontFace(n.CCW),B=D)}function re(D){D!==Mp?(oe(n.CULL_FACE),D!==W&&(D===id?n.cullFace(n.BACK):D===Tp?n.cullFace(n.FRONT):n.cullFace(n.FRONT_AND_BACK))):ge(n.CULL_FACE),W=D}function ye(D){D!==F&&(I&&n.lineWidth(D),F=D)}function Q(D,me,Me){D?(oe(n.POLYGON_OFFSET_FILL),(Y!==me||K!==Me)&&(Y=me,K=Me,a.getReversed()&&(me=-me,Me=-Me),n.polygonOffset(me,Me))):ge(n.POLYGON_OFFSET_FILL)}function ve(D){D?oe(n.SCISSOR_TEST):ge(n.SCISSOR_TEST)}function Ee(D){D===void 0&&(D=n.TEXTURE0+O-1),Z!==D&&(n.activeTexture(D),Z=D)}function R(D,me,Me){Me===void 0&&(Z===null?Me=n.TEXTURE0+O-1:Me=Z);let Re=de[Me];Re===void 0&&(Re={type:void 0,texture:void 0},de[Me]=Re),(Re.type!==D||Re.texture!==me)&&(Z!==Me&&(n.activeTexture(Me),Z=Me),n.bindTexture(D,me||xe[D]),Re.type=D,Re.texture=me)}function He(){let D=de[Z];D!==void 0&&D.type!==void 0&&(n.bindTexture(D.type,null),D.type=void 0,D.texture=void 0)}function qe(){try{n.compressedTexImage2D(...arguments)}catch(D){Qe("WebGLState:",D)}}function We(){try{n.compressedTexImage3D(...arguments)}catch(D){Qe("WebGLState:",D)}}function Se(){try{n.texSubImage2D(...arguments)}catch(D){Qe("WebGLState:",D)}}function at(){try{n.texSubImage3D(...arguments)}catch(D){Qe("WebGLState:",D)}}function Pe(){try{n.compressedTexSubImage2D(...arguments)}catch(D){Qe("WebGLState:",D)}}function Ge(){try{n.compressedTexSubImage3D(...arguments)}catch(D){Qe("WebGLState:",D)}}function E(){try{n.texStorage2D(...arguments)}catch(D){Qe("WebGLState:",D)}}function b(){try{n.texStorage3D(...arguments)}catch(D){Qe("WebGLState:",D)}}function N(){try{n.texImage2D(...arguments)}catch(D){Qe("WebGLState:",D)}}function ne(){try{n.texImage3D(...arguments)}catch(D){Qe("WebGLState:",D)}}function w(D){return u[D]!==void 0?u[D]:n.getParameter(D)}function U(D,me){u[D]!==me&&(n.pixelStorei(D,me),u[D]=me)}function j(D){ee.equals(D)===!1&&(n.scissor(D.x,D.y,D.z,D.w),ee.copy(D))}function H(D){q.equals(D)===!1&&(n.viewport(D.x,D.y,D.z,D.w),q.copy(D))}function J(D,me){let Me=c.get(me);Me===void 0&&(Me=new WeakMap,c.set(me,Me));let Re=Me.get(D);Re===void 0&&(Re=n.getUniformBlockIndex(me,D.name),n.uniformBlockBinding(me,Re,Re),Me.set(D,Re))}function we(D,me,Me){let Ne=c.get(me).get(D);l[Ne]!==Me&&(n.bindBufferBase(n.UNIFORM_BUFFER,Ne,Me),l[Ne]=Me)}function De(){n.disable(n.BLEND),n.disable(n.CULL_FACE),n.disable(n.DEPTH_TEST),n.disable(n.POLYGON_OFFSET_FILL),n.disable(n.SCISSOR_TEST),n.disable(n.STENCIL_TEST),n.disable(n.SAMPLE_ALPHA_TO_COVERAGE),n.blendEquation(n.FUNC_ADD),n.blendFunc(n.ONE,n.ZERO),n.blendFuncSeparate(n.ONE,n.ZERO,n.ONE,n.ZERO),n.blendColor(0,0,0,0),n.colorMask(!0,!0,!0,!0),n.clearColor(0,0,0,0),n.depthMask(!0),n.depthFunc(n.LESS),a.setReversed(!1),n.clearDepth(1),n.stencilMask(4294967295),n.stencilFunc(n.ALWAYS,0,4294967295),n.stencilOp(n.KEEP,n.KEEP,n.KEEP),n.clearStencil(0),n.cullFace(n.BACK),n.frontFace(n.CCW),n.polygonOffset(0,0),n.activeTexture(n.TEXTURE0),n.bindFramebuffer(n.FRAMEBUFFER,null),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),n.bindFramebuffer(n.READ_FRAMEBUFFER,null),n.useProgram(null),n.lineWidth(1),n.scissor(0,0,n.canvas.width,n.canvas.height),n.viewport(0,0,n.canvas.width,n.canvas.height),n.pixelStorei(n.PACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_ALIGNMENT,4),n.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,!1),n.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),n.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,n.BROWSER_DEFAULT_WEBGL),n.pixelStorei(n.PACK_ROW_LENGTH,0),n.pixelStorei(n.PACK_SKIP_PIXELS,0),n.pixelStorei(n.PACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_ROW_LENGTH,0),n.pixelStorei(n.UNPACK_IMAGE_HEIGHT,0),n.pixelStorei(n.UNPACK_SKIP_PIXELS,0),n.pixelStorei(n.UNPACK_SKIP_ROWS,0),n.pixelStorei(n.UNPACK_SKIP_IMAGES,0),d={},u={},Z=null,de={},h={},l={},p=new WeakMap,x=[],v=null,f=!1,m=null,y=null,k=null,A=null,M=null,S=null,g=null,_=new st(0,0,0),L=0,C=!1,B=null,W=null,F=null,Y=null,K=null,ee.set(0,0,n.canvas.width,n.canvas.height),q.set(0,0,n.canvas.width,n.canvas.height),s.reset(),a.reset(),o.reset()}return{buffers:{color:s,depth:a,stencil:o},enable:oe,disable:ge,bindFramebuffer:he,getBoundFramebuffer:se,drawBuffers:fe,useProgram:pe,setBlending:_e,setMaterial:ke,setFlipSided:Te,setCullFace:re,setLineWidth:ye,setPolygonOffset:Q,setScissorTest:ve,activeTexture:Ee,bindTexture:R,unbindTexture:He,compressedTexImage2D:qe,compressedTexImage3D:We,texImage2D:N,texImage3D:ne,pixelStorei:U,getParameter:w,updateUBOMapping:J,uniformBlockBinding:we,texStorage2D:E,texStorage3D:b,texSubImage2D:Se,texSubImage3D:at,compressedTexSubImage2D:Pe,compressedTexSubImage3D:Ge,scissor:j,viewport:H,reset:De}}function c1(n,e,t,i,r,s,a){let o=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new it,d=new WeakMap,u=new Set,h,p=new WeakMap,x=new Set,v=new FinalizationRegistry(E=>x.delete(E)),f=!1;try{f=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(E,b){return f?new OffscreenCanvas(E,b):bs("canvas")}function y(E,b,N){let ne=1,w=Ge(E);if((w.width>N||w.height>N)&&(ne=N/Math.max(w.width,w.height)),ne<1)if(typeof HTMLImageElement<"u"&&E instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&E instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&E instanceof ImageBitmap||typeof VideoFrame<"u"&&E instanceof VideoFrame){let U=Math.floor(ne*w.width),j=Math.floor(ne*w.height);h===void 0&&(h=m(U,j));let H=b?m(U,j):h;return H.width=U,H.height=j,H.getContext("2d").drawImage(E,0,0,U,j),et("WebGLRenderer: Texture has been resized from ("+w.width+"x"+w.height+") to ("+U+"x"+j+")."),H}else return"data"in E&&et("WebGLRenderer: Image in DataTexture is too big ("+w.width+"x"+w.height+")."),E;return E}function k(E){return E.type===hn&&(e.has("OES_texture_float_linear")===!1||e.has("EXT_color_buffer_float")===!1)?!1:E.generateMipmaps}function A(E){n.generateMipmap(E)}function M(E){return E.isWebGLCubeRenderTarget?n.TEXTURE_CUBE_MAP:E.isWebGL3DRenderTarget?n.TEXTURE_3D:E.isWebGLArrayRenderTarget||E.isCompressedArrayTexture?n.TEXTURE_2D_ARRAY:n.TEXTURE_2D}function S(E,b,N,ne,w,U=!1){if(E!==null){if(n[E]!==void 0)return n[E];et("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+E+"'")}let j;ne&&(j=e.get("EXT_texture_norm16"),j||et("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));let H=b;if(b===n.RED&&(N===n.FLOAT&&(H=n.R32F),N===n.HALF_FLOAT&&(H=n.R16F),N===n.UNSIGNED_BYTE&&(H=n.R8),N===n.UNSIGNED_SHORT&&j&&(H=j.R16_EXT),N===n.SHORT&&j&&(H=j.R16_SNORM_EXT)),b===n.RED_INTEGER&&(N===n.UNSIGNED_BYTE&&(H=n.R8UI),N===n.UNSIGNED_SHORT&&(H=n.R16UI),N===n.UNSIGNED_INT&&(H=n.R32UI),N===n.BYTE&&(H=n.R8I),N===n.SHORT&&(H=n.R16I),N===n.INT&&(H=n.R32I)),b===n.RG&&(N===n.FLOAT&&(H=n.RG32F),N===n.HALF_FLOAT&&(H=n.RG16F),N===n.UNSIGNED_BYTE&&(H=n.RG8),N===n.UNSIGNED_SHORT&&j&&(H=j.RG16_EXT),N===n.SHORT&&j&&(H=j.RG16_SNORM_EXT)),b===n.RG_INTEGER&&(N===n.UNSIGNED_BYTE&&(H=n.RG8UI),N===n.UNSIGNED_SHORT&&(H=n.RG16UI),N===n.UNSIGNED_INT&&(H=n.RG32UI),N===n.BYTE&&(H=n.RG8I),N===n.SHORT&&(H=n.RG16I),N===n.INT&&(H=n.RG32I)),b===n.RGB_INTEGER&&(N===n.UNSIGNED_BYTE&&(H=n.RGB8UI),N===n.UNSIGNED_SHORT&&(H=n.RGB16UI),N===n.UNSIGNED_INT&&(H=n.RGB32UI),N===n.BYTE&&(H=n.RGB8I),N===n.SHORT&&(H=n.RGB16I),N===n.INT&&(H=n.RGB32I)),b===n.RGBA_INTEGER&&(N===n.UNSIGNED_BYTE&&(H=n.RGBA8UI),N===n.UNSIGNED_SHORT&&(H=n.RGBA16UI),N===n.UNSIGNED_INT&&(H=n.RGBA32UI),N===n.BYTE&&(H=n.RGBA8I),N===n.SHORT&&(H=n.RGBA16I),N===n.INT&&(H=n.RGBA32I)),b===n.RGB&&(N===n.UNSIGNED_SHORT&&j&&(H=j.RGB16_EXT),N===n.SHORT&&j&&(H=j.RGB16_SNORM_EXT),N===n.UNSIGNED_INT_5_9_9_9_REV&&(H=n.RGB9_E5),N===n.UNSIGNED_INT_10F_11F_11F_REV&&(H=n.R11F_G11F_B10F)),b===n.RGBA){let J=U?xs:mt.getTransfer(w);N===n.FLOAT&&(H=n.RGBA32F),N===n.HALF_FLOAT&&(H=n.RGBA16F),N===n.UNSIGNED_BYTE&&(H=J===_t?n.SRGB8_ALPHA8:n.RGBA8),N===n.UNSIGNED_SHORT&&j&&(H=j.RGBA16_EXT),N===n.SHORT&&j&&(H=j.RGBA16_SNORM_EXT),N===n.UNSIGNED_SHORT_4_4_4_4&&(H=n.RGBA4),N===n.UNSIGNED_SHORT_5_5_5_1&&(H=n.RGB5_A1)}return(H===n.R16F||H===n.R32F||H===n.RG16F||H===n.RG32F||H===n.RGBA16F||H===n.RGBA32F)&&e.get("EXT_color_buffer_float"),H}function g(E,b){let N;return E?b===null||b===Cn||b===Ki?N=n.DEPTH24_STENCIL8:b===hn?N=n.DEPTH32F_STENCIL8:b===zr&&(N=n.DEPTH24_STENCIL8,et("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):b===null||b===Cn||b===Ki?N=n.DEPTH_COMPONENT24:b===hn?N=n.DEPTH_COMPONENT32F:b===zr&&(N=n.DEPTH_COMPONENT16),N}function _(E,b){return k(E)===!0||E.isFramebufferTexture&&E.minFilter!==Lt&&E.minFilter!==Jt?Math.log2(Math.max(b.width,b.height))+1:E.mipmaps.length>0?E.mipmaps.length:E.isCompressedTexture&&Array.isArray(E.image)?b.mipmaps.length:1}function L(E){let b=new WeakRef(E);i.get(E).__ref=b,x.add(b),v.register(E,b,b)}function C(E){let b=i.get(E).__ref;b!==void 0&&(x.delete(b),v.unregister(b))}function B(E){F(E.target)}function W(E){Y(E.target)}function F(E){E.removeEventListener("dispose",B),C(E),O(E),E.isVideoTexture&&d.delete(E),E.isHTMLTexture&&u.delete(E)}function Y(E){E.removeEventListener("dispose",W),C(E),$(E)}function K(){for(let E of x){let b=E.deref();b!==void 0&&(b.isRenderTarget===!0?Y(b):F(b))}x.clear(),u.clear()}function O(E){let b=i.get(E);if(b.__webglInit===void 0)return;let N=E.source,ne=p.get(N);if(ne){let w=ne[b.__cacheKey];w.usedTimes--,w.usedTimes===0&&I(E),Object.keys(ne).length===0&&p.delete(N)}i.remove(E)}function I(E){let b=i.get(E);n.deleteTexture(b.__webglTexture);let N=E.source,ne=p.get(N);delete ne[b.__cacheKey],a.memory.textures--}function $(E){let b=i.get(E);b.__depthDisposeCallback&&b.__depthDisposeCallback();let N=E.depthTexture;if(N&&N.renderTarget===E&&F(N),E.isWebGLCubeRenderTarget)for(let w=0;w<6;w++){if(Array.isArray(b.__webglFramebuffer[w]))for(let U=0;U<b.__webglFramebuffer[w].length;U++)n.deleteFramebuffer(b.__webglFramebuffer[w][U]);else n.deleteFramebuffer(b.__webglFramebuffer[w]);b.__webglDepthbuffer&&n.deleteRenderbuffer(b.__webglDepthbuffer[w])}else{if(Array.isArray(b.__webglFramebuffer))for(let w=0;w<b.__webglFramebuffer.length;w++)n.deleteFramebuffer(b.__webglFramebuffer[w]);else n.deleteFramebuffer(b.__webglFramebuffer);if(b.__webglDepthbuffer&&n.deleteRenderbuffer(b.__webglDepthbuffer),b.__webglMultisampledFramebuffer&&n.deleteFramebuffer(b.__webglMultisampledFramebuffer),b.__webglColorRenderbuffer)for(let w=0;w<b.__webglColorRenderbuffer.length;w++)b.__webglColorRenderbuffer[w]&&n.deleteRenderbuffer(b.__webglColorRenderbuffer[w]);b.__webglDepthRenderbuffer&&n.deleteRenderbuffer(b.__webglDepthRenderbuffer)}let ne=E.textures;for(let w=0,U=ne.length;w<U;w++){let j=i.get(ne[w]);j.__webglTexture&&(n.deleteTexture(j.__webglTexture),a.memory.textures--),i.remove(ne[w])}i.remove(E)}let V=0;function Z(){V=0}function de(){return V}function be(E){V=E}function Ce(){let E=V;return E>=r.maxTextures&&et("WebGLTextures: Trying to use "+(E+1)+" texture units while this GPU supports only "+r.maxTextures),V+=1,E}function ee(E){let b=[];return b.push(E.wrapS),b.push(E.wrapT),b.push(E.wrapR||0),b.push(E.magFilter),b.push(E.minFilter),b.push(E.anisotropy),b.push(E.internalFormat),b.push(E.format),b.push(E.type),b.push(E.generateMipmaps),b.push(E.mipmapsAutoUpdate),b.push(E.premultiplyAlpha),b.push(E.flipY),b.push(E.unpackAlignment),b.push(E.colorSpace),b.join()}function q(E,b){let N=i.get(E);if(E.isVideoTexture&&at(E),E.isRenderTargetTexture===!1&&E.isExternalTexture!==!0&&E.version>0&&N.__version!==E.version){let ne=E.image;if(ne===null)et("WebGLRenderer: Texture marked for update but no image data found.");else if(ne.complete===!1)et("WebGLRenderer: Texture marked for update but image is incomplete");else{_e(N,E,b);return}}else E.isExternalTexture&&(N.__webglTexture=E.sourceTexture?E.sourceTexture:null);t.bindTexture(n.TEXTURE_2D,N.__webglTexture,n.TEXTURE0+b)}function te(E,b){let N=i.get(E);if(E.isRenderTargetTexture===!1&&E.version>0&&N.__version!==E.version){_e(N,E,b);return}else E.isExternalTexture&&(N.__webglTexture=E.sourceTexture?E.sourceTexture:null);t.bindTexture(n.TEXTURE_2D_ARRAY,N.__webglTexture,n.TEXTURE0+b)}function xe(E,b){let N=i.get(E);if(E.isRenderTargetTexture===!1&&E.version>0&&N.__version!==E.version){_e(N,E,b);return}t.bindTexture(n.TEXTURE_3D,N.__webglTexture,n.TEXTURE0+b)}function oe(E,b){let N=i.get(E);if(E.version>0&&N.__version!==E.version){ke(N,E,b);return}t.bindTexture(n.TEXTURE_CUBE_MAP,N.__webglTexture,n.TEXTURE0+b)}let ge={[go]:n.REPEAT,[On]:n.CLAMP_TO_EDGE,[xo]:n.MIRRORED_REPEAT},he={[Lt]:n.NEAREST,[Vo]:n.NEAREST_MIPMAP_NEAREST,[xd]:n.NEAREST_MIPMAP_LINEAR,[Jt]:n.LINEAR,[$p]:n.LINEAR_MIPMAP_NEAREST,[Ji]:n.LINEAR_MIPMAP_LINEAR},se={[Jp]:n.NEVER,[Ad]:n.ALWAYS,[Kp]:n.LESS,[Md]:n.LEQUAL,[Qp]:n.EQUAL,[Td]:n.GEQUAL,[ef]:n.GREATER,[tf]:n.NOTEQUAL};function fe(E,b){let N=b.magFilter,ne=b.minFilter;if(b.type===hn&&b.format!==Vn&&b.format!==Xn&&e.has("OES_texture_float_linear")===!1&&((N!==Lt||ne!==Lt&&ne!==Vo)&&Bn("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering."),N=Lt,ne=ne!==Lt&&ne!==Jt&&b.mipmaps.length>0?Vo:Lt),n.texParameteri(E,n.TEXTURE_WRAP_S,ge[b.wrapS]),n.texParameteri(E,n.TEXTURE_WRAP_T,ge[b.wrapT]),(E===n.TEXTURE_3D||E===n.TEXTURE_2D_ARRAY)&&n.texParameteri(E,n.TEXTURE_WRAP_R,ge[b.wrapR]),n.texParameteri(E,n.TEXTURE_MAG_FILTER,he[N]),n.texParameteri(E,n.TEXTURE_MIN_FILTER,he[ne]),b.compareFunction&&(n.texParameteri(E,n.TEXTURE_COMPARE_MODE,n.COMPARE_REF_TO_TEXTURE),n.texParameteri(E,n.TEXTURE_COMPARE_FUNC,se[b.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(b.magFilter===Lt||b.minFilter!==xd&&b.minFilter!==Ji||b.type===hn&&e.has("OES_texture_float_linear")===!1)return;if(b.anisotropy>1||i.get(b).__currentAnisotropy){let w=e.get("EXT_texture_filter_anisotropic");n.texParameterf(E,w.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(b.anisotropy,r.getMaxAnisotropy())),i.get(b).__currentAnisotropy=b.anisotropy}}}function pe(E,b){let N=!1;E.__webglInit===void 0&&(E.__webglInit=!0,b.addEventListener("dispose",B),L(b));let ne=b.source,w=p.get(ne);w===void 0&&(w={},p.set(ne,w));let U=ee(b);if(U!==E.__cacheKey){w[U]===void 0&&(w[U]={texture:n.createTexture(),usedTimes:0},a.memory.textures++,N=!0),w[U].usedTimes++;let j=w[E.__cacheKey];j!==void 0&&(w[E.__cacheKey].usedTimes--,j.usedTimes===0&&I(b)),E.__cacheKey=U,E.__webglTexture=w[U].texture}return N}function le(E,b,N){return Math.floor(Math.floor(E/N)/b)}function Ie(E,b,N,ne){let U=E.updateRanges;if(U.length===0)t.texSubImage2D(n.TEXTURE_2D,0,0,0,b.width,b.height,N,ne,b.data);else{U.sort((De,D)=>De.start-D.start);let j=0;for(let De=1;De<U.length;De++){let D=U[j],me=U[De],Me=D.start+D.count,Re=le(me.start,b.width,4),Ne=le(D.start,b.width,4);me.start<=Me+1&&Re===Ne&&le(me.start+me.count-1,b.width,4)===Re?D.count=Math.max(D.count,me.start+me.count-D.start):(++j,U[j]=me)}U.length=j+1;let H=t.getParameter(n.UNPACK_ROW_LENGTH),J=t.getParameter(n.UNPACK_SKIP_PIXELS),we=t.getParameter(n.UNPACK_SKIP_ROWS);t.pixelStorei(n.UNPACK_ROW_LENGTH,b.width);for(let De=0,D=U.length;De<D;De++){let me=U[De],Me=Math.floor(me.start/4),Re=Math.ceil(me.count/4),Ne=Me%b.width,Oe=Math.floor(Me/b.width),tt=Re,Ae=1;t.pixelStorei(n.UNPACK_SKIP_PIXELS,Ne),t.pixelStorei(n.UNPACK_SKIP_ROWS,Oe),t.texSubImage2D(n.TEXTURE_2D,0,Ne,Oe,tt,Ae,N,ne,b.data)}E.clearUpdateRanges(),t.pixelStorei(n.UNPACK_ROW_LENGTH,H),t.pixelStorei(n.UNPACK_SKIP_PIXELS,J),t.pixelStorei(n.UNPACK_SKIP_ROWS,we)}}function _e(E,b,N){let ne=n.TEXTURE_2D;(b.isDataArrayTexture||b.isCompressedArrayTexture)&&(ne=n.TEXTURE_2D_ARRAY),b.isData3DTexture&&(ne=n.TEXTURE_3D);let w=pe(E,b),U=b.source;t.bindTexture(ne,E.__webglTexture,n.TEXTURE0+N);let j=i.get(U);if(U.version!==j.__version||w===!0){if(t.activeTexture(n.TEXTURE0+N),(typeof ImageBitmap<"u"&&b.image instanceof ImageBitmap)===!1){let Ae=mt.getPrimaries(mt.workingColorSpace),ot=b.colorSpace===li?null:mt.getPrimaries(b.colorSpace),Ze=b.colorSpace===li||Ae===ot?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,b.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ze)}t.pixelStorei(n.UNPACK_ALIGNMENT,b.unpackAlignment);let J=y(b.image,!1,r.maxTextureSize);J=Pe(b,J);let we=s.convert(b.format,b.colorSpace),De=s.convert(b.type),D=S(b.internalFormat,we,De,b.normalized,b.colorSpace,b.isVideoTexture);fe(ne,b);let me,Me=b.mipmaps,Re=b.isVideoTexture!==!0,Ne=j.__version===void 0||w===!0,Oe=U.dataReady,tt=_(b,J);if(b.isDepthTexture)D=g(b.format===Xn,b.type),Ne&&(Re?t.texStorage2D(n.TEXTURE_2D,1,D,J.width,J.height):t.texImage2D(n.TEXTURE_2D,0,D,J.width,J.height,0,we,De,null));else if(b.isDataTexture)if(Me.length>0){Re&&Ne&&t.texStorage2D(n.TEXTURE_2D,tt,D,Me[0].width,Me[0].height);for(let Ae=0,ot=Me.length;Ae<ot;Ae++)me=Me[Ae],Re?Oe&&t.texSubImage2D(n.TEXTURE_2D,Ae,0,0,me.width,me.height,we,De,me.data):t.texImage2D(n.TEXTURE_2D,Ae,D,me.width,me.height,0,we,De,me.data);b.generateMipmaps=!1}else Re?(Ne&&t.texStorage2D(n.TEXTURE_2D,tt,D,J.width,J.height),Oe&&Ie(b,J,we,De)):t.texImage2D(n.TEXTURE_2D,0,D,J.width,J.height,0,we,De,J.data);else if(b.isCompressedTexture)if(b.isCompressedArrayTexture){Re&&Ne&&t.texStorage3D(n.TEXTURE_2D_ARRAY,tt,D,Me[0].width,Me[0].height,J.depth);for(let Ae=0,ot=Me.length;Ae<ot;Ae++)if(me=Me[Ae],b.format!==In)if(we!==null)if(Re){if(Oe)if(b.layerUpdates.size>0){let Ze=Dd(me.width,me.height,b.format,b.type);for(let Be of b.layerUpdates){let lt=me.data.subarray(Be*Ze/me.data.BYTES_PER_ELEMENT,(Be+1)*Ze/me.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,Ae,0,0,Be,me.width,me.height,1,we,lt)}}else t.compressedTexSubImage3D(n.TEXTURE_2D_ARRAY,Ae,0,0,0,me.width,me.height,J.depth,we,me.data)}else t.compressedTexImage3D(n.TEXTURE_2D_ARRAY,Ae,D,me.width,me.height,J.depth,0,me.data,0,0);else et("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Re?Oe&&t.texSubImage3D(n.TEXTURE_2D_ARRAY,Ae,0,0,0,me.width,me.height,J.depth,we,De,me.data):t.texImage3D(n.TEXTURE_2D_ARRAY,Ae,D,me.width,me.height,J.depth,0,we,De,me.data);b.layerUpdates.size>0&&b.clearLayerUpdates()}else{Re&&Ne&&t.texStorage2D(n.TEXTURE_2D,tt,D,Me[0].width,Me[0].height);for(let Ae=0,ot=Me.length;Ae<ot;Ae++)me=Me[Ae],b.format!==In?we!==null?Re?Oe&&t.compressedTexSubImage2D(n.TEXTURE_2D,Ae,0,0,me.width,me.height,we,me.data):t.compressedTexImage2D(n.TEXTURE_2D,Ae,D,me.width,me.height,0,me.data):et("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Re?Oe&&t.texSubImage2D(n.TEXTURE_2D,Ae,0,0,me.width,me.height,we,De,me.data):t.texImage2D(n.TEXTURE_2D,Ae,D,me.width,me.height,0,we,De,me.data)}else if(b.isDataArrayTexture)if(Re){if(Ne&&t.texStorage3D(n.TEXTURE_2D_ARRAY,tt,D,J.width,J.height,J.depth),Oe)if(b.layerUpdates.size>0){let Ae=Dd(J.width,J.height,b.format,b.type);for(let ot of b.layerUpdates){let Ze=J.data.subarray(ot*Ae/J.data.BYTES_PER_ELEMENT,(ot+1)*Ae/J.data.BYTES_PER_ELEMENT);t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,ot,J.width,J.height,1,we,De,Ze)}b.clearLayerUpdates()}else t.texSubImage3D(n.TEXTURE_2D_ARRAY,0,0,0,0,J.width,J.height,J.depth,we,De,J.data)}else t.texImage3D(n.TEXTURE_2D_ARRAY,0,D,J.width,J.height,J.depth,0,we,De,J.data);else if(b.isData3DTexture)Re?(Ne&&t.texStorage3D(n.TEXTURE_3D,tt,D,J.width,J.height,J.depth),Oe&&t.texSubImage3D(n.TEXTURE_3D,0,0,0,0,J.width,J.height,J.depth,we,De,J.data)):t.texImage3D(n.TEXTURE_3D,0,D,J.width,J.height,J.depth,0,we,De,J.data);else if(b.isFramebufferTexture){if(Ne)if(Re)t.texStorage2D(n.TEXTURE_2D,tt,D,J.width,J.height);else{let Ae=J.width,ot=J.height;for(let Ze=0;Ze<tt;Ze++)t.texImage2D(n.TEXTURE_2D,Ze,D,Ae,ot,0,we,De,null),Ae>>=1,ot>>=1}}else if(b.isHTMLTexture){if(typeof n.texElementSubImage2D=="function"){let Ae=n.canvas;if(Ae.getAttribute("content")!=="drawable"&&Ae.setAttribute("content","drawable"),J.hasAttribute("drawable")||J.setAttribute("drawable",""),J.parentNode!==Ae){Ae.appendChild(J),u.add(b),Ae.onpaint=lt=>{let Dt=lt.changedElements;for(let vn of u)Dt.includes(vn.image)&&(vn.needsUpdate=!0)},Ae.requestPaint();return}let ot;try{ot=Ae.getElementImageDefaultSize(J)}catch(lt){if(lt.name!=="InvalidStateError")throw lt;Ae.requestPaint();return}let Ze=Math.ceil(ot.width),Be=Math.ceil(ot.height);if(Ze===0||Be===0)return;(Ne||E.__width!==Ze||E.__height!==Be)&&(t.texImage2D(n.TEXTURE_2D,0,n.RGBA8,Ze,Be,0,n.RGBA,n.UNSIGNED_BYTE,null),E.__width=Ze,E.__height=Be),n.texElementSubImage2D(n.TEXTURE_2D,0,0,0,J,{width:Ze,height:Be}),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE)}}else if(Me.length>0){if(Re&&Ne){let Ae=Ge(Me[0]);t.texStorage2D(n.TEXTURE_2D,tt,D,Ae.width,Ae.height)}for(let Ae=0,ot=Me.length;Ae<ot;Ae++)me=Me[Ae],Re?Oe&&t.texSubImage2D(n.TEXTURE_2D,Ae,0,0,we,De,me):t.texImage2D(n.TEXTURE_2D,Ae,D,we,De,me);b.generateMipmaps=!1}else if(Re){if(Ne){let Ae=Ge(J);t.texStorage2D(n.TEXTURE_2D,tt,D,Ae.width,Ae.height)}Oe&&t.texSubImage2D(n.TEXTURE_2D,0,0,0,we,De,J)}else t.texImage2D(n.TEXTURE_2D,0,D,we,De,J);k(b)&&b.mipmapsAutoUpdate===!0&&A(ne),j.__version=U.version,b.onUpdate&&b.onUpdate(b)}E.__version=b.version}function ke(E,b,N){if(b.image.length!==6)return;let ne=pe(E,b),w=b.source;t.bindTexture(n.TEXTURE_CUBE_MAP,E.__webglTexture,n.TEXTURE0+N);let U=i.get(w);if(w.version!==U.__version||ne===!0){t.activeTexture(n.TEXTURE0+N);let j=mt.getPrimaries(mt.workingColorSpace),H=b.colorSpace===li?null:mt.getPrimaries(b.colorSpace),J=b.colorSpace===li||j===H?n.NONE:n.BROWSER_DEFAULT_WEBGL;t.pixelStorei(n.UNPACK_FLIP_Y_WEBGL,b.flipY),t.pixelStorei(n.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),t.pixelStorei(n.UNPACK_ALIGNMENT,b.unpackAlignment),t.pixelStorei(n.UNPACK_COLORSPACE_CONVERSION_WEBGL,J);let we=b.isCompressedTexture||b.image[0].isCompressedTexture,De=b.image[0]&&b.image[0].isDataTexture,D=[];for(let Be=0;Be<6;Be++)!we&&!De?D[Be]=y(b.image[Be],!0,r.maxCubemapSize):D[Be]=De?b.image[Be].image:b.image[Be],D[Be]=Pe(b,D[Be]);let me=D[0],Me=s.convert(b.format,b.colorSpace),Re=s.convert(b.type),Ne=S(b.internalFormat,Me,Re,b.normalized,b.colorSpace),Oe=b.isVideoTexture!==!0,tt=U.__version===void 0||ne===!0,Ae=w.dataReady,ot=_(b,me);fe(n.TEXTURE_CUBE_MAP,b);let Ze;if(b.isDepthTexture){if(Ne=g(b.format===Xn,b.type),tt)if(Oe)t.texStorage2D(n.TEXTURE_CUBE_MAP,1,Ne,me.width,me.height);else for(let Be=0;Be<6;Be++)t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,0,Ne,me.width,me.height,0,Me,Re,null)}else if(we){Oe&&tt&&t.texStorage2D(n.TEXTURE_CUBE_MAP,ot,Ne,me.width,me.height);for(let Be=0;Be<6;Be++){Ze=D[Be].mipmaps;for(let lt=0;lt<Ze.length;lt++){let Dt=Ze[lt];b.format!==In?Me!==null?Oe?Ae&&t.compressedTexSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,lt,0,0,Dt.width,Dt.height,Me,Dt.data):t.compressedTexImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,lt,Ne,Dt.width,Dt.height,0,Dt.data):et("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Oe?Ae&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,lt,0,0,Dt.width,Dt.height,Me,Re,Dt.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,lt,Ne,Dt.width,Dt.height,0,Me,Re,Dt.data)}}}else{if(Ze=b.mipmaps,Oe&&tt){Ze.length>0&&ot++;let Be=Ge(D[0]);t.texStorage2D(n.TEXTURE_CUBE_MAP,ot,Ne,Be.width,Be.height)}for(let Be=0;Be<6;Be++)if(De){Oe?Ae&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,0,0,0,D[Be].width,D[Be].height,Me,Re,D[Be].data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,0,Ne,D[Be].width,D[Be].height,0,Me,Re,D[Be].data);for(let lt=0;lt<Ze.length;lt++){let vn=Ze[lt].image[Be].image;Oe?Ae&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,lt+1,0,0,vn.width,vn.height,Me,Re,vn.data):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,lt+1,Ne,vn.width,vn.height,0,Me,Re,vn.data)}}else{Oe?Ae&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,0,0,0,Me,Re,D[Be]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,0,Ne,Me,Re,D[Be]);for(let lt=0;lt<Ze.length;lt++){let Dt=Ze[lt];Oe?Ae&&t.texSubImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,lt+1,0,0,Me,Re,Dt.image[Be]):t.texImage2D(n.TEXTURE_CUBE_MAP_POSITIVE_X+Be,lt+1,Ne,Me,Re,Dt.image[Be])}}}k(b)&&b.mipmapsAutoUpdate===!0&&A(n.TEXTURE_CUBE_MAP),U.__version=w.version,b.onUpdate&&b.onUpdate(b)}E.__version=b.version}function Te(E,b,N,ne,w,U){let j=s.convert(N.format,N.colorSpace),H=s.convert(N.type),J=S(N.internalFormat,j,H,N.normalized,N.colorSpace),we=i.get(b),De=i.get(N);if(De.__renderTarget=b,!we.__hasExternalTextures){let D=Math.max(1,b.width>>U),me=Math.max(1,b.height>>U);w===n.TEXTURE_3D||w===n.TEXTURE_2D_ARRAY?t.texImage3D(w,U,J,D,me,b.depth,0,j,H,null):t.texImage2D(w,U,J,D,me,0,j,H,null)}t.bindFramebuffer(n.FRAMEBUFFER,E),Se(b)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,ne,w,De.__webglTexture,0,We(b)):(w===n.TEXTURE_2D||w>=n.TEXTURE_CUBE_MAP_POSITIVE_X&&w<=n.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&n.framebufferTexture2D(n.FRAMEBUFFER,ne,w,De.__webglTexture,U),t.bindFramebuffer(n.FRAMEBUFFER,null)}function re(E,b,N){if(n.bindRenderbuffer(n.RENDERBUFFER,E),b.depthBuffer){let ne=b.depthTexture,w=ne&&ne.isDepthTexture?ne.type:null,U=g(b.stencilBuffer,w),j=b.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;Se(b)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,We(b),U,b.width,b.height):N?n.renderbufferStorageMultisample(n.RENDERBUFFER,We(b),U,b.width,b.height):n.renderbufferStorage(n.RENDERBUFFER,U,b.width,b.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,j,n.RENDERBUFFER,E)}else{let ne=b.textures;for(let w=0;w<ne.length;w++){let U=ne[w],j=s.convert(U.format,U.colorSpace),H=s.convert(U.type),J=S(U.internalFormat,j,H,U.normalized,U.colorSpace);Se(b)?o.renderbufferStorageMultisampleEXT(n.RENDERBUFFER,We(b),J,b.width,b.height):N?n.renderbufferStorageMultisample(n.RENDERBUFFER,We(b),J,b.width,b.height):n.renderbufferStorage(n.RENDERBUFFER,J,b.width,b.height)}}n.bindRenderbuffer(n.RENDERBUFFER,null)}function ye(E,b,N){let ne=b.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(n.FRAMEBUFFER,E),!(b.depthTexture&&b.depthTexture.isDepthTexture))throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");let w=i.get(b.depthTexture);w.__renderTarget=b;let U=ne?b.depthTexture.image[0]:b.depthTexture.image;(!w.__webglTexture||U.width!==b.width||U.height!==b.height)&&(U.width=b.width,U.height=b.height,b.depthTexture.needsUpdate=!0),ne?oe(b.depthTexture,0):q(b.depthTexture,0);let j=w.__webglTexture,H=We(b),J=ne?n.TEXTURE_CUBE_MAP_POSITIVE_X+N:n.TEXTURE_2D,we=b.depthTexture.format===Xn?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;if(b.depthTexture.format===Vn)Se(b)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,we,J,j,0,H):n.framebufferTexture2D(n.FRAMEBUFFER,we,J,j,0);else if(b.depthTexture.format===Xn)Se(b)?o.framebufferTexture2DMultisampleEXT(n.FRAMEBUFFER,we,J,j,0,H):n.framebufferTexture2D(n.FRAMEBUFFER,we,J,j,0);else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.")}function Q(E){let b=i.get(E),N=E.isWebGLCubeRenderTarget===!0;if(b.__boundDepthTexture!==E.depthTexture){let ne=E.depthTexture;if(b.__depthDisposeCallback&&b.__depthDisposeCallback(),ne){let w=()=>{delete b.__boundDepthTexture,delete b.__depthDisposeCallback,ne.removeEventListener("dispose",w)};ne.addEventListener("dispose",w),b.__depthDisposeCallback=w}b.__boundDepthTexture=ne}if(E.depthTexture&&!b.__autoAllocateDepthBuffer)if(N)for(let ne=0;ne<6;ne++)ye(b.__webglFramebuffer[ne],E,ne);else E.texture.mipmaps.length>0?ye(b.__webglFramebuffer[0],E,0):ye(b.__webglFramebuffer,E,0);else if(N){b.__webglDepthbuffer=[];for(let ne=0;ne<6;ne++)if(t.bindFramebuffer(n.FRAMEBUFFER,b.__webglFramebuffer[ne]),b.__webglDepthbuffer[ne]===void 0)b.__webglDepthbuffer[ne]=n.createRenderbuffer(),re(b.__webglDepthbuffer[ne],E,!1);else{let w=E.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,U=b.__webglDepthbuffer[ne];n.bindRenderbuffer(n.RENDERBUFFER,U),n.framebufferRenderbuffer(n.FRAMEBUFFER,w,n.RENDERBUFFER,U)}}else if(E.texture.mipmaps.length>0?t.bindFramebuffer(n.FRAMEBUFFER,b.__webglFramebuffer[0]):t.bindFramebuffer(n.FRAMEBUFFER,b.__webglFramebuffer),b.__webglDepthbuffer===void 0)b.__webglDepthbuffer=n.createRenderbuffer(),re(b.__webglDepthbuffer,E,!1);else{let w=E.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,U=b.__webglDepthbuffer;n.bindRenderbuffer(n.RENDERBUFFER,U),n.framebufferRenderbuffer(n.FRAMEBUFFER,w,n.RENDERBUFFER,U)}t.bindFramebuffer(n.FRAMEBUFFER,null)}function ve(E,b,N){let ne=i.get(E);b!==void 0&&Te(ne.__webglFramebuffer,E,E.texture,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,0),N!==void 0&&Q(E)}function Ee(E){let b=E.texture,N=i.get(E),ne=i.get(b);E.addEventListener("dispose",W),L(E);let w=E.textures,U=E.isWebGLCubeRenderTarget===!0,j=w.length>1;if(j||(ne.__webglTexture===void 0&&(ne.__webglTexture=n.createTexture()),ne.__version=b.version,a.memory.textures++),U){N.__webglFramebuffer=[];for(let H=0;H<6;H++)if(b.mipmaps.length>0){N.__webglFramebuffer[H]=[];for(let J=0;J<b.mipmaps.length;J++)N.__webglFramebuffer[H][J]=n.createFramebuffer()}else N.__webglFramebuffer[H]=n.createFramebuffer()}else{if(b.mipmaps.length>0){N.__webglFramebuffer=[];for(let H=0;H<b.mipmaps.length;H++)N.__webglFramebuffer[H]=n.createFramebuffer()}else N.__webglFramebuffer=n.createFramebuffer();if(j)for(let H=0,J=w.length;H<J;H++){let we=i.get(w[H]);we.__webglTexture===void 0&&(we.__webglTexture=n.createTexture(),a.memory.textures++)}if(E.samples>0&&Se(E)===!1){N.__webglMultisampledFramebuffer=n.createFramebuffer(),N.__webglColorRenderbuffer=[],t.bindFramebuffer(n.FRAMEBUFFER,N.__webglMultisampledFramebuffer);for(let H=0;H<w.length;H++){let J=w[H];N.__webglColorRenderbuffer[H]=n.createRenderbuffer(),n.bindRenderbuffer(n.RENDERBUFFER,N.__webglColorRenderbuffer[H]);let we=s.convert(J.format,J.colorSpace),De=s.convert(J.type),D=S(J.internalFormat,we,De,J.normalized,J.colorSpace,E.isXRRenderTarget===!0),me=We(E);n.renderbufferStorageMultisample(n.RENDERBUFFER,me,D,E.width,E.height),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+H,n.RENDERBUFFER,N.__webglColorRenderbuffer[H])}n.bindRenderbuffer(n.RENDERBUFFER,null),E.depthBuffer&&(N.__webglDepthRenderbuffer=n.createRenderbuffer(),re(N.__webglDepthRenderbuffer,E,!0)),t.bindFramebuffer(n.FRAMEBUFFER,null)}}if(U){t.bindTexture(n.TEXTURE_CUBE_MAP,ne.__webglTexture),fe(n.TEXTURE_CUBE_MAP,b);for(let H=0;H<6;H++)if(b.mipmaps.length>0)for(let J=0;J<b.mipmaps.length;J++)Te(N.__webglFramebuffer[H][J],E,b,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+H,J);else Te(N.__webglFramebuffer[H],E,b,n.COLOR_ATTACHMENT0,n.TEXTURE_CUBE_MAP_POSITIVE_X+H,0);k(b)?A(n.TEXTURE_CUBE_MAP):b.mipmaps.length>0&&n.texParameteri(n.TEXTURE_CUBE_MAP,n.TEXTURE_MAX_LEVEL,b.mipmaps.length-1),t.unbindTexture()}else if(j){for(let H=0,J=w.length;H<J;H++){let we=w[H],De=i.get(we),D=n.TEXTURE_2D;(E.isWebGL3DRenderTarget||E.isWebGLArrayRenderTarget)&&(D=E.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(D,De.__webglTexture),fe(D,we),Te(N.__webglFramebuffer,E,we,n.COLOR_ATTACHMENT0+H,D,0),k(we)&&A(D)}t.unbindTexture()}else{let H=n.TEXTURE_2D;if((E.isWebGL3DRenderTarget||E.isWebGLArrayRenderTarget)&&(H=E.isWebGL3DRenderTarget?n.TEXTURE_3D:n.TEXTURE_2D_ARRAY),t.bindTexture(H,ne.__webglTexture),fe(H,b),b.mipmaps.length>0)for(let J=0;J<b.mipmaps.length;J++)Te(N.__webglFramebuffer[J],E,b,n.COLOR_ATTACHMENT0,H,J);else Te(N.__webglFramebuffer,E,b,n.COLOR_ATTACHMENT0,H,0);k(b)?A(H):b.mipmaps.length>0&&n.texParameteri(H,n.TEXTURE_MAX_LEVEL,b.mipmaps.length-1),t.unbindTexture()}E.depthBuffer&&Q(E)}function R(E){let b=E.textures;for(let N=0,ne=b.length;N<ne;N++){let w=b[N];if(k(w)&&w.mipmapsAutoUpdate===!0){let U=M(E),j=i.get(w).__webglTexture;t.bindTexture(U,j),A(U),t.unbindTexture()}}}let He=[];function qe(E){if(E.samples>0){if(Se(E)===!1){let b=E.textures,N=E.width,ne=E.height,w=n.COLOR_BUFFER_BIT,U=E.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT,j=i.get(E),H=b.length>1;if(H)for(let we=0;we<b.length;we++)t.bindFramebuffer(n.FRAMEBUFFER,j.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+we,n.RENDERBUFFER,null),t.bindFramebuffer(n.FRAMEBUFFER,j.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+we,n.TEXTURE_2D,null,0);t.bindFramebuffer(n.READ_FRAMEBUFFER,j.__webglMultisampledFramebuffer),E.texture.mipmaps.length>0?t.bindFramebuffer(n.DRAW_FRAMEBUFFER,j.__webglFramebuffer[0]):t.bindFramebuffer(n.DRAW_FRAMEBUFFER,j.__webglFramebuffer);for(let we=0;we<b.length;we++){if(E.resolveDepthBuffer&&(E.depthBuffer&&(w|=n.DEPTH_BUFFER_BIT),E.stencilBuffer&&E.resolveStencilBuffer&&(w|=n.STENCIL_BUFFER_BIT)),H){n.framebufferRenderbuffer(n.READ_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.RENDERBUFFER,j.__webglColorRenderbuffer[we]);let De=i.get(b[we]).__webglTexture;n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,De,0)}n.blitFramebuffer(0,0,N,ne,0,0,N,ne,w,n.NEAREST),l===!0&&(He.length=0,He.push(n.COLOR_ATTACHMENT0+we),E.depthBuffer&&E.storeMultisampledDepthBuffer===!1&&He.push(U),n.invalidateFramebuffer(n.READ_FRAMEBUFFER,He))}if(t.bindFramebuffer(n.READ_FRAMEBUFFER,null),t.bindFramebuffer(n.DRAW_FRAMEBUFFER,null),H)for(let we=0;we<b.length;we++){t.bindFramebuffer(n.FRAMEBUFFER,j.__webglMultisampledFramebuffer),n.framebufferRenderbuffer(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+we,n.RENDERBUFFER,j.__webglColorRenderbuffer[we]);let De=i.get(b[we]).__webglTexture;t.bindFramebuffer(n.FRAMEBUFFER,j.__webglFramebuffer),n.framebufferTexture2D(n.DRAW_FRAMEBUFFER,n.COLOR_ATTACHMENT0+we,n.TEXTURE_2D,De,0)}t.bindFramebuffer(n.DRAW_FRAMEBUFFER,j.__webglMultisampledFramebuffer)}else if(E.depthBuffer&&E.storeMultisampledDepthBuffer===!1&&l){let b=E.stencilBuffer?n.DEPTH_STENCIL_ATTACHMENT:n.DEPTH_ATTACHMENT;n.invalidateFramebuffer(n.DRAW_FRAMEBUFFER,[b])}}}function We(E){return Math.min(r.maxSamples,E.samples)}function Se(E){let b=i.get(E);return E.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&b.__useRenderToTexture!==!1}function at(E){let b=a.render.frame;d.get(E)!==b&&(d.set(E,b),E.update())}function Pe(E,b){let N=E.colorSpace,ne=E.format,w=E.type;return E.isCompressedTexture===!0||E.isVideoTexture===!0||N!==gs&&N!==li&&(mt.getTransfer(N)===_t?(ne!==In||w!==rn)&&et("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Qe("WebGLTextures: Unsupported texture color space:",N)),b}function Ge(E){return typeof HTMLImageElement<"u"&&E instanceof HTMLImageElement?(c.width=E.naturalWidth||E.width,c.height=E.naturalHeight||E.height):typeof VideoFrame<"u"&&E instanceof VideoFrame?(c.width=E.displayWidth,c.height=E.displayHeight):(c.width=E.width,c.height=E.height),c}this.allocateTextureUnit=Ce,this.resetTextureUnits=Z,this.getTextureUnits=de,this.setTextureUnits=be,this.setTexture2D=q,this.setTexture2DArray=te,this.setTexture3D=xe,this.setTextureCube=oe,this.rebindTextures=ve,this.setupRenderTarget=Ee,this.updateRenderTargetMipmap=R,this.updateMultisampleRenderTarget=qe,this.setupDepthRenderbuffer=Q,this.setupFrameBufferTexture=Te,this.useMultisampledRTT=Se,this.dispose=K}function d1(n,e){function t(i,r=li){let s,a=mt.getTransfer(r);if(i===rn)return n.UNSIGNED_BYTE;if(i===Go)return n.UNSIGNED_SHORT_4_4_4_4;if(i===Wo)return n.UNSIGNED_SHORT_5_5_5_1;if(i===yd)return n.UNSIGNED_INT_5_9_9_9_REV;if(i===_d)return n.UNSIGNED_INT_10F_11F_11F_REV;if(i===bd)return n.BYTE;if(i===vd)return n.SHORT;if(i===zr)return n.UNSIGNED_SHORT;if(i===Ho)return n.INT;if(i===Cn)return n.UNSIGNED_INT;if(i===hn)return n.FLOAT;if(i===Rn)return n.HALF_FLOAT;if(i===wd)return n.ALPHA;if(i===Sd)return n.RGB;if(i===In)return n.RGBA;if(i===Vn)return n.DEPTH_COMPONENT;if(i===Xn)return n.DEPTH_STENCIL;if(i===qo)return n.RED;if(i===Xo)return n.RED_INTEGER;if(i===Ii)return n.RG;if(i===$o)return n.RG_INTEGER;if(i===Yo)return n.RGBA_INTEGER;if(i===qs||i===Xs||i===$s||i===Ys)if(a===_t)if(s=e.get("WEBGL_compressed_texture_s3tc_srgb"),s!==null){if(i===qs)return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(i===Xs)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(i===$s)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(i===Ys)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(s=e.get("WEBGL_compressed_texture_s3tc"),s!==null){if(i===qs)return s.COMPRESSED_RGB_S3TC_DXT1_EXT;if(i===Xs)return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(i===$s)return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(i===Ys)return s.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(i===Zo||i===jo||i===Jo||i===Ko)if(s=e.get("WEBGL_compressed_texture_pvrtc"),s!==null){if(i===Zo)return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(i===jo)return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(i===Jo)return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(i===Ko)return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(i===Qo||i===el||i===tl||i===nl||i===il||i===Zs||i===rl)if(s=e.get("WEBGL_compressed_texture_etc"),s!==null){if(i===Qo||i===el)return a===_t?s.COMPRESSED_SRGB8_ETC2:s.COMPRESSED_RGB8_ETC2;if(i===tl)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:s.COMPRESSED_RGBA8_ETC2_EAC;if(i===nl)return s.COMPRESSED_R11_EAC;if(i===il)return s.COMPRESSED_SIGNED_R11_EAC;if(i===Zs)return s.COMPRESSED_RG11_EAC;if(i===rl)return s.COMPRESSED_SIGNED_RG11_EAC}else return null;if(i===sl||i===al||i===ol||i===ll||i===cl||i===dl||i===hl||i===ul||i===pl||i===fl||i===ml||i===gl||i===xl||i===bl)if(s=e.get("WEBGL_compressed_texture_astc"),s!==null){if(i===sl)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:s.COMPRESSED_RGBA_ASTC_4x4_KHR;if(i===al)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:s.COMPRESSED_RGBA_ASTC_5x4_KHR;if(i===ol)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:s.COMPRESSED_RGBA_ASTC_5x5_KHR;if(i===ll)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:s.COMPRESSED_RGBA_ASTC_6x5_KHR;if(i===cl)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:s.COMPRESSED_RGBA_ASTC_6x6_KHR;if(i===dl)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:s.COMPRESSED_RGBA_ASTC_8x5_KHR;if(i===hl)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:s.COMPRESSED_RGBA_ASTC_8x6_KHR;if(i===ul)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:s.COMPRESSED_RGBA_ASTC_8x8_KHR;if(i===pl)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:s.COMPRESSED_RGBA_ASTC_10x5_KHR;if(i===fl)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:s.COMPRESSED_RGBA_ASTC_10x6_KHR;if(i===ml)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:s.COMPRESSED_RGBA_ASTC_10x8_KHR;if(i===gl)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:s.COMPRESSED_RGBA_ASTC_10x10_KHR;if(i===xl)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:s.COMPRESSED_RGBA_ASTC_12x10_KHR;if(i===bl)return a===_t?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:s.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(i===vl||i===yl||i===_l)if(s=e.get("EXT_texture_compression_bptc"),s!==null){if(i===vl)return a===_t?s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:s.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(i===yl)return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(i===_l)return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(i===wl||i===Sl||i===js||i===Ml)if(s=e.get("EXT_texture_compression_rgtc"),s!==null){if(i===wl)return s.COMPRESSED_RED_RGTC1_EXT;if(i===Sl)return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(i===js)return s.COMPRESSED_RED_GREEN_RGTC2_EXT;if(i===Ml)return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return i===Ki?n.UNSIGNED_INT_24_8:n[i]!==void 0?n[i]:null}return{convert:t}}var h1=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,u1=`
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

}`,qd=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let i=new Is(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=i}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,i=new cn({vertexShader:h1,fragmentShader:u1,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Nt(new $i(20,20),i)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Xd=class extends Hn{constructor(e,t){super();let i=this,r=null,s=1,a=null,o="local-floor",l=1,c=null,d=null,u=null,h=null,p=null,x=null,v=typeof XRWebGLBinding<"u",f=new qd,m={},y=t.getContextAttributes(),k=null,A=null,M=[],S=[],g=new it,_=null,L=null,C=new on;C.viewport=new At;let B=new on;B.viewport=new At;let W=[C,B],F=new zo,Y=null,K=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(ee){let q=M[ee];return q===void 0&&(q=new Pr,M[ee]=q),q.getTargetRaySpace()},this.getControllerGrip=function(ee){let q=M[ee];return q===void 0&&(q=new Pr,M[ee]=q),q.getGripSpace()},this.getHand=function(ee){let q=M[ee];return q===void 0&&(q=new Pr,M[ee]=q),q.getHandSpace()};function O(ee){let q=S.indexOf(ee.inputSource);if(q===-1)return;let te=M[q];te!==void 0&&(te.update(ee.inputSource,ee.frame,c||a),te.dispatchEvent({type:ee.type,data:ee.inputSource}))}function I(){r.removeEventListener("select",O),r.removeEventListener("selectstart",O),r.removeEventListener("selectend",O),r.removeEventListener("squeeze",O),r.removeEventListener("squeezestart",O),r.removeEventListener("squeezeend",O),r.removeEventListener("end",I),r.removeEventListener("inputsourceschange",$);for(let ee=0;ee<M.length;ee++){let q=S[ee];q!==null&&(S[ee]=null,M[ee].disconnect(q))}Y=null,K=null,f.reset();for(let ee in m)delete m[ee];if(e.setRenderTarget(k),p=null,h=null,u=null,r=null,A=null,Ce.stop(),i.isPresenting=!1,e.setPixelRatio(_),e.setSize(g.width,g.height,!1),L!==null){let ee=L.camera;ee.fov=L.fov,ee.zoom=L.zoom,ee.updateProjectionMatrix(),L=null}i.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(ee){s=ee,i.isPresenting===!0&&et("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(ee){o=ee,i.isPresenting===!0&&et("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(ee){c=ee},this.getBaseLayer=function(){return h!==null?h:p},this.getBinding=function(){return u===null&&v&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return x},this.getSession=function(){return r},this.setSession=async function(ee){if(r=ee,r!==null){if(k=e.getRenderTarget(),r.addEventListener("select",O),r.addEventListener("selectstart",O),r.addEventListener("selectend",O),r.addEventListener("squeeze",O),r.addEventListener("squeezestart",O),r.addEventListener("squeezeend",O),r.addEventListener("end",I),r.addEventListener("inputsourceschange",$),y.xrCompatible!==!0&&await t.makeXRCompatible(),_=e.getPixelRatio(),e.getSize(g),v&&"createProjectionLayer"in XRWebGLBinding.prototype){let te=null,xe=null,oe=null;y.depth&&(oe=y.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,te=y.stencil?Xn:Vn,xe=y.stencil?Ki:Cn);let ge={colorFormat:t.RGBA8,depthFormat:oe,scaleFactor:s};u=this.getBinding(),h=u.createProjectionLayer(ge),r.updateRenderState({layers:[h]}),e.setPixelRatio(1),e.setSize(h.textureWidth,h.textureHeight,!1),A=new ln(h.textureWidth,h.textureHeight,{format:In,type:rn,depthTexture:new si(h.textureWidth,h.textureHeight,xe,void 0,void 0,void 0,void 0,void 0,void 0,te),stencilBuffer:y.stencil,colorSpace:e.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:h.ignoreDepthValues===!1,resolveStencilBuffer:h.ignoreDepthValues===!1,storeMultisampledDepthBuffer:h.ignoreDepthValues===!1,storeMultisampledStencilBuffer:h.ignoreDepthValues===!1})}else{let te={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:s};p=new XRWebGLLayer(r,t,te),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),A=new ln(p.framebufferWidth,p.framebufferHeight,{format:In,type:rn,colorSpace:e.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}A.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await r.requestReferenceSpace(o),Ce.setContext(r),Ce.start(),i.isPresenting=!0,i.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return f.getDepthTexture()};function $(ee){for(let q=0;q<ee.removed.length;q++){let te=ee.removed[q],xe=S.indexOf(te);xe>=0&&(S[xe]=null,M[xe].disconnect(te))}for(let q=0;q<ee.added.length;q++){let te=ee.added[q],xe=S.indexOf(te);if(xe===-1){for(let ge=0;ge<M.length;ge++)if(ge>=S.length){S.push(te),xe=ge;break}else if(S[ge]===null){S[ge]=te,xe=ge;break}if(xe===-1)break}let oe=M[xe];oe&&oe.connect(te)}}function V(ee,q){q===null?ee.matrixWorld.copy(ee.matrix):ee.matrixWorld.multiplyMatrices(q.matrixWorld,ee.matrix),ee.matrixWorldInverse.copy(ee.matrixWorld).invert()}this.updateCamera=function(ee){if(r===null)return;let q=ee.near,te=ee.far;f.texture!==null&&(f.depthNear>0&&(q=f.depthNear),f.depthFar>0&&(te=f.depthFar)),F.near=B.near=C.near=q,F.far=B.far=C.far=te,(Y!==F.near||K!==F.far)&&(r.updateRenderState({depthNear:F.near,depthFar:F.far}),Y=F.near,K=F.far),F.layers.mask=ee.layers.mask|6,C.layers.mask=F.layers.mask&-5,B.layers.mask=F.layers.mask&-3;let xe=ee.parent,oe=F.cameras;V(F,xe);for(let ge=0;ge<oe.length;ge++)V(oe[ge],xe);F.projectionMatrix.copy(C.projectionMatrix),F.projectionMatrixInverse.copy(C.projectionMatrixInverse),L===null&&ee.isPerspectiveCamera&&(L={camera:ee,fov:ee.fov,zoom:ee.zoom}),Z(ee,F,xe)};function Z(ee,q,te){te===null?ee.matrix.copy(q.matrixWorld):(ee.matrix.copy(te.matrixWorld),ee.matrix.invert(),ee.matrix.multiply(q.matrixWorld)),ee.matrix.decompose(ee.position,ee.quaternion,ee.scale),ee.updateMatrixWorld(!0),ee.projectionMatrix.copy(q.projectionMatrix),ee.projectionMatrixInverse.copy(q.projectionMatrixInverse),ee.isPerspectiveCamera&&(ee.fov=Rr*2*Math.atan(1/ee.projectionMatrix.elements[5]),ee.zoom=1)}this.getCamera=function(){return F},this.getFoveation=function(){if(!(h===null&&p===null))return l},this.setFoveation=function(ee){l=ee,h!==null&&(h.fixedFoveation=ee),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=ee)},this.hasDepthSensing=function(){return f.texture!==null},this.getDepthSensingMesh=function(){return f.getMesh(F)},this.getCameraTexture=function(ee){return m[ee]};let de=null;function be(ee,q){if(d=q.getViewerPose(c||a),x=q,d!==null){let te=d.views;p!==null&&(e.setRenderTargetFramebuffer(A,p.framebuffer),e.setRenderTarget(A));let xe=!1;te.length!==F.cameras.length&&(F.cameras.length=0,xe=!0);for(let se=0;se<te.length;se++){let fe=te[se],pe=null;if(p!==null)pe=p.getViewport(fe);else{let Ie=u.getViewSubImage(h,fe);pe=Ie.viewport,se===0&&(e.setRenderTargetTextures(A,Ie.colorTexture,Ie.depthStencilTexture),e.setRenderTarget(A))}let le=W[se];le===void 0&&(le=new on,le.layers.enable(se),le.viewport=new At,W[se]=le),le.matrix.fromArray(fe.transform.matrix),le.matrix.decompose(le.position,le.quaternion,le.scale),le.projectionMatrix.fromArray(fe.projectionMatrix),le.projectionMatrixInverse.copy(le.projectionMatrix).invert(),le.viewport.set(pe.x,pe.y,pe.width,pe.height),se===0&&(F.matrix.copy(le.matrix),F.matrix.decompose(F.position,F.quaternion,F.scale)),xe===!0&&F.cameras.push(le)}let oe=r.enabledFeatures;if(oe&&oe.includes("depth-sensing")&&r.depthUsage=="gpu-optimized"&&v){u=i.getBinding();let se=u.getDepthInformation(te[0]);se&&se.isValid&&se.texture&&f.init(se,r.renderState)}if(oe&&oe.includes("camera-access")&&v){e.state.unbindTexture(),u=i.getBinding();for(let se=0;se<te.length;se++){let fe=te[se].camera;if(fe){let pe=m[fe];pe||(pe=new Is,m[fe]=pe);let le=u.getCameraImage(fe);pe.sourceTexture=le}}}}for(let te=0;te<M.length;te++){let xe=S[te],oe=M[te];xe!==null&&oe!==void 0&&oe.update(xe,q,c||a)}de&&de(ee,q),q.detectedPlanes&&i.dispatchEvent({type:"planesdetected",data:q}),x=null}let Ce=new Df;Ce.setAnimationLoop(be),this.setAnimationLoop=function(ee){de=ee},this.dispose=function(){}}},p1=new vt,qf=new rt;qf.set(-1,0,0,0,1,0,0,0,1);function f1(n,e){function t(f,m){f.matrixAutoUpdate===!0&&f.updateMatrix(),m.value.copy(f.matrix)}function i(f,m){m.color.getRGB(f.fogColor.value,Ld(n)),m.isFog?(f.fogNear.value=m.near,f.fogFar.value=m.far):m.isFogExp2&&(f.fogDensity.value=m.density)}function r(f,m,y,k,A){m.isNodeMaterial?m.uniformsNeedUpdate=!1:m.isMeshBasicMaterial?s(f,m):m.isMeshLambertMaterial?(s(f,m),m.envMap&&(f.envMapIntensity.value=m.envMapIntensity)):m.isMeshToonMaterial?(s(f,m),u(f,m)):m.isMeshPhongMaterial?(s(f,m),d(f,m),m.envMap&&(f.envMapIntensity.value=m.envMapIntensity)):m.isMeshStandardMaterial?(s(f,m),h(f,m),m.isMeshPhysicalMaterial&&p(f,m,A)):m.isMeshMatcapMaterial?(s(f,m),x(f,m)):m.isMeshDepthMaterial?s(f,m):m.isMeshDistanceMaterial?(s(f,m),v(f,m)):m.isMeshNormalMaterial?s(f,m):m.isLineBasicMaterial?(a(f,m),m.isLineDashedMaterial&&o(f,m)):m.isPointsMaterial?l(f,m,y,k):m.isSpriteMaterial?c(f,m):m.isShadowMaterial?(f.color.value.copy(m.color),f.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function s(f,m){f.opacity.value=m.opacity,m.color&&f.diffuse.value.copy(m.color),m.emissive&&f.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(f.map.value=m.map,t(m.map,f.mapTransform)),m.alphaMap&&(f.alphaMap.value=m.alphaMap,t(m.alphaMap,f.alphaMapTransform)),m.bumpMap&&(f.bumpMap.value=m.bumpMap,t(m.bumpMap,f.bumpMapTransform),f.bumpScale.value=m.bumpScale,m.side===en&&(f.bumpScale.value*=-1)),m.normalMap&&(f.normalMap.value=m.normalMap,t(m.normalMap,f.normalMapTransform),f.normalScale.value.copy(m.normalScale),m.side===en&&f.normalScale.value.negate()),m.displacementMap&&(f.displacementMap.value=m.displacementMap,t(m.displacementMap,f.displacementMapTransform),f.displacementScale.value=m.displacementScale,f.displacementBias.value=m.displacementBias),m.emissiveMap&&(f.emissiveMap.value=m.emissiveMap,t(m.emissiveMap,f.emissiveMapTransform)),m.specularMap&&(f.specularMap.value=m.specularMap,t(m.specularMap,f.specularMapTransform)),m.alphaTest>0&&(f.alphaTest.value=m.alphaTest);let y=e.get(m),k=y.envMap,A=y.envMapRotation;k&&(f.envMap.value=k,f.envMapRotation.value.setFromMatrix4(p1.makeRotationFromEuler(A)).transpose(),k.isCubeTexture&&k.isRenderTargetTexture===!1&&f.envMapRotation.value.premultiply(qf),f.reflectivity.value=m.reflectivity,f.ior.value=m.ior,f.refractionRatio.value=m.refractionRatio),m.lightMap&&(f.lightMap.value=m.lightMap,f.lightMapIntensity.value=m.lightMapIntensity,t(m.lightMap,f.lightMapTransform)),m.aoMap&&(f.aoMap.value=m.aoMap,f.aoMapIntensity.value=m.aoMapIntensity,t(m.aoMap,f.aoMapTransform))}function a(f,m){f.diffuse.value.copy(m.color),f.opacity.value=m.opacity,m.map&&(f.map.value=m.map,t(m.map,f.mapTransform))}function o(f,m){f.dashSize.value=m.dashSize,f.totalSize.value=m.dashSize+m.gapSize,f.scale.value=m.scale}function l(f,m,y,k){f.diffuse.value.copy(m.color),f.opacity.value=m.opacity,f.size.value=m.size*y,f.scale.value=k*.5,m.map&&(f.map.value=m.map,t(m.map,f.uvTransform)),m.alphaMap&&(f.alphaMap.value=m.alphaMap,t(m.alphaMap,f.alphaMapTransform)),m.alphaTest>0&&(f.alphaTest.value=m.alphaTest)}function c(f,m){f.diffuse.value.copy(m.color),f.opacity.value=m.opacity,f.rotation.value=m.rotation,m.map&&(f.map.value=m.map,t(m.map,f.mapTransform)),m.alphaMap&&(f.alphaMap.value=m.alphaMap,t(m.alphaMap,f.alphaMapTransform)),m.alphaTest>0&&(f.alphaTest.value=m.alphaTest)}function d(f,m){f.specular.value.copy(m.specular),f.shininess.value=Math.max(m.shininess,1e-4)}function u(f,m){m.gradientMap&&(f.gradientMap.value=m.gradientMap)}function h(f,m){f.metalness.value=m.metalness,m.metalnessMap&&(f.metalnessMap.value=m.metalnessMap,t(m.metalnessMap,f.metalnessMapTransform)),f.roughness.value=m.roughness,m.roughnessMap&&(f.roughnessMap.value=m.roughnessMap,t(m.roughnessMap,f.roughnessMapTransform)),m.envMap&&(f.envMapIntensity.value=m.envMapIntensity)}function p(f,m,y){f.ior.value=m.ior,m.diffuseRoughness>0&&(f.diffuseRoughness.value=m.diffuseRoughness,m.diffuseRoughnessMap&&(f.diffuseRoughnessMap.value=m.diffuseRoughnessMap,t(m.diffuseRoughnessMap,f.diffuseRoughnessMapTransform))),m.sheen>0&&(f.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),f.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(f.sheenColorMap.value=m.sheenColorMap,t(m.sheenColorMap,f.sheenColorMapTransform)),m.sheenRoughnessMap&&(f.sheenRoughnessMap.value=m.sheenRoughnessMap,t(m.sheenRoughnessMap,f.sheenRoughnessMapTransform))),m.clearcoat>0&&(f.clearcoat.value=m.clearcoat,f.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(f.clearcoatMap.value=m.clearcoatMap,t(m.clearcoatMap,f.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(f.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,t(m.clearcoatRoughnessMap,f.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(f.clearcoatNormalMap.value=m.clearcoatNormalMap,t(m.clearcoatNormalMap,f.clearcoatNormalMapTransform),f.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===en&&f.clearcoatNormalScale.value.negate())),m.dispersion>0&&(f.dispersion.value=m.dispersion),m.retroreflectivity>0&&(f.retroreflectivity.value=m.retroreflectivity),m.iridescence>0&&(f.iridescence.value=m.iridescence,f.iridescenceIOR.value=m.iridescenceIOR,f.iridescenceThicknessMinimum.value=m.iridescenceThicknessMinimum,f.iridescenceThicknessMaximum.value=m.iridescenceThicknessMaximum,m.iridescenceMap&&(f.iridescenceMap.value=m.iridescenceMap,t(m.iridescenceMap,f.iridescenceMapTransform)),m.iridescenceThicknessMap&&(f.iridescenceThicknessMap.value=m.iridescenceThicknessMap,t(m.iridescenceThicknessMap,f.iridescenceThicknessMapTransform))),m.transmission>0&&(f.transmission.value=m.transmission,f.transmissionSamplerMap.value=y.texture,f.transmissionSamplerSize.value.set(y.width,y.height),m.transmissionMap&&(f.transmissionMap.value=m.transmissionMap,t(m.transmissionMap,f.transmissionMapTransform)),f.thickness.value=m.thickness,m.thicknessMap&&(f.thicknessMap.value=m.thicknessMap,t(m.thicknessMap,f.thicknessMapTransform)),f.attenuationDistance.value=m.attenuationDistance,f.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(f.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(f.anisotropyMap.value=m.anisotropyMap,t(m.anisotropyMap,f.anisotropyMapTransform))),f.specularIntensity.value=m.specularIntensity,f.specularColor.value.copy(m.specularColor),m.specularColorMap&&(f.specularColorMap.value=m.specularColorMap,t(m.specularColorMap,f.specularColorMapTransform)),m.specularIntensityMap&&(f.specularIntensityMap.value=m.specularIntensityMap,t(m.specularIntensityMap,f.specularIntensityMapTransform))}function x(f,m){m.matcap&&(f.matcap.value=m.matcap)}function v(f,m){let y=e.get(m).light;f.referencePosition.value.setFromMatrixPosition(y.matrixWorld),f.nearDistance.value=y.shadow.camera.near,f.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:i,refreshMaterialUniforms:r}}function m1(n,e,t,i){let r={},s={};function a(y,k){let A=k.program;i.uniformBlockBinding(y,A,r[y.id])}function o(y,k){let A=r[y.id];A===void 0&&(x(y),A=l(y),r[y.id]=A,y.addEventListener("dispose",f));let M=k.program;i.updateUBOMapping(y,M);let S=e.render.frame;s[y.id]!==S&&(c(y),s[y.id]=S)}function l(y){let k=n.createBuffer(),A=y.__size,M=y.usage;return n.bindBuffer(n.UNIFORM_BUFFER,k),n.bufferData(n.UNIFORM_BUFFER,A,M),n.bindBuffer(n.UNIFORM_BUFFER,null),k}function c(y){let k=r[y.id],A=y.uniforms,M=y.__cache;n.bindBuffer(n.UNIFORM_BUFFER,k);for(let S=0,g=A.length;S<g;S++){let _=A[S];if(Array.isArray(_))for(let L=0,C=_.length;L<C;L++)d(_[L],S,L,M);else d(_,S,0,M)}n.bindBuffer(n.UNIFORM_BUFFER,null)}function d(y,k,A,M){if(h(y,k,A,M)===!0){let S=y.__offset,g=y.value;if(Array.isArray(g)){let _=0;for(let L=0;L<g.length;L++){let C=g[L],B=v(C,!0);u(C,y.__data,_),_+=B.storage/Float32Array.BYTES_PER_ELEMENT}}else u(g,y.__data,0);n.bufferSubData(n.UNIFORM_BUFFER,S,y.__data)}}function u(y,k,A){typeof y=="number"||typeof y=="boolean"?k[A]=y:y.isMatrix3?(k[A]=y.elements[0],k[A+1]=y.elements[1],k[A+2]=y.elements[2],k[A+3]=0,k[A+4]=y.elements[3],k[A+5]=y.elements[4],k[A+6]=y.elements[5],k[A+7]=0,k[A+8]=y.elements[6],k[A+9]=y.elements[7],k[A+10]=y.elements[8],k[A+11]=0):ArrayBuffer.isView(y)?k.set(y.subarray(0,k.length-A),A):y.toArray(k,A)}function h(y,k,A,M){let S=y.value,g=k+"_"+A;if(Array.isArray(S)){M[g]===void 0&&(M[g]=[]);let _=M[g],L=!1;for(let C=0;C<S.length;C++)p(S[C],_,C)===!0&&(L=!0);return L}return p(S,M,g)}function p(y,k,A){if(k[A]===void 0)return typeof y=="number"||typeof y=="boolean"?k[A]=y:ArrayBuffer.isView(y)?k[A]=y.slice():k[A]=y.clone(),!0;{let M=k[A];if(typeof y=="number"||typeof y=="boolean"){if(M!==y)return k[A]=y,!0}else{if(ArrayBuffer.isView(y))return!0;if(M.equals(y)===!1)return M.copy(y),!0}}return!1}function x(y){let k=y.uniforms,A=0,M=16;for(let g=0,_=k.length;g<_;g++){let L=Array.isArray(k[g])?k[g]:[k[g]];for(let C=0,B=L.length;C<B;C++){let W=L[C],F=Array.isArray(W.value)?W.value:[W.value],Y=Array.isArray(k[g])||Array.isArray(W.value),K=A;for(let I=0,$=F.length;I<$;I++){let V=F[I],Z=v(V,Y),de=A%M,be=de%Z.boundary,Ce=de+be;A+=be,Ce!==0&&M-Ce<Z.storage&&(A+=M-Ce),I===0&&(K=A),A+=Z.storage}let O=W.type==="int"?Int32Array:W.type==="uint"?Uint32Array:Float32Array;W.__data=new O((A-K)/Float32Array.BYTES_PER_ELEMENT),W.__offset=K}}let S=A%M;return S>0&&(A+=M-S),y.__size=A,y.__cache={},this}function v(y,k){let A={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(A.boundary=4,A.storage=4):y.isVector2?(A.boundary=8,A.storage=8):y.isVector3||y.isColor?(A.boundary=16,A.storage=12):y.isVector4?(A.boundary=16,A.storage=16):y.isMatrix3?(A.boundary=16,A.storage=48):y.isMatrix4?(A.boundary=16,A.storage=64):y.isTexture?et("WebGLRenderer: Texture samplers can not be part of an uniforms group."):ArrayBuffer.isView(y)?(A.boundary=16,A.storage=y.byteLength):et("WebGLRenderer: Unsupported uniform value type.",y),k===!0&&(A.boundary=16,A.storage=Math.ceil(A.storage/16)*16),A}function f(y){let k=y.target;k.removeEventListener("dispose",f),n.deleteBuffer(r[k.id]),delete r[k.id],delete s[k.id]}function m(){for(let y in r)n.deleteBuffer(r[y]);r={},s={}}return{bind:a,update:o,dispose:m}}var g1=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),$n=null;function x1(){return $n===null&&($n=new Ms(g1,16,16,Ii,Rn),$n.name="DFG_LUT",$n.minFilter=Jt,$n.magFilter=Jt,$n.wrapS=On,$n.wrapT=On,$n.generateMipmaps=!1,$n.needsUpdate=!0),$n}var Ll=class{constructor(e={}){let{canvas:t=rf(),context:i=null,depth:r=!0,stencil:s=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:d="default",failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:h=!1,outputBufferType:p=rn}=e;this.isWebGLRenderer=!0;let x;if(i!==null){if(typeof WebGLRenderingContext<"u"&&i instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");x=i.getContextAttributes().alpha}else x=a;let v=p,f=new Set([Yo,$o,Xo]),m=new Set([rn,Cn,zr,Ki,Go,Wo]),y=new Uint32Array(4),k=new Int32Array(4),A={textures:[],min:[],max:[],resolution:[],intensity:[]},M=null,S=null,g=[],_=[],L=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=qn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let C=this,B=!1,W=null,F=null,Y=null,K=null;this._outputColorSpace=jt;let O=0,I=0,$=null,V=-1,Z=null,de=new At,be=new At,Ce=null,ee=new st(0),q=0,te=t.width,xe=t.height,oe=1,ge=null,he=null,se=new At(0,0,te,xe),fe=new At(0,0,te,xe),pe=!1,le=new Ti,Ie=new So,_e=!1,ke=!1,Te=new vt,re=new ie,ye=new At,Q={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ve=!1;function Ee(){return $===null?oe:1}let R=i;function He(T,X){return t.getContext(T,X)}let qe,We,Se,at,Pe,Ge,E,b,N,ne,w,U,j,H,J,we,De,D,me,Me,Re,Ne,Oe;try{let T={alpha:!0,depth:r,stencil:s,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:d,failIfMajorPerformanceCaveat:u};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${"188"}`),t.addEventListener("webglcontextlost",ot,!1),t.addEventListener("webglcontextrestored",Ze,!1),t.addEventListener("webglcontextcreationerror",Be,!1),R===null){let X="webgl2";if(R=He(X,T),R===null)throw He(X)?new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes."):new Error("THREE.WebGLRenderer: Error creating WebGL context.")}tt()}catch(T){throw t.removeEventListener("webglcontextlost",ot,!1),t.removeEventListener("webglcontextrestored",Ze,!1),t.removeEventListener("webglcontextcreationerror",Be,!1),Qe("WebGLRenderer: "+T.message),T}function tt(){qe=new Ev(R),qe.init(),Re=new d1(R,qe),We=new xv(R,qe,e,Re),Se=new l1(R,qe),We.reversedDepthBuffer&&h&&Se.buffers.depth.setReversed(!0),F=R.createFramebuffer(),Y=R.createFramebuffer(),K=R.createFramebuffer(),at=new Iv(R),Pe=new Yy,Ge=new c1(R,qe,Se,Pe,We,Re,at),E=new kv(C),b=new R0(R),Ne=new mv(R,b),N=new Cv(R,b,at,Ne),ne=new Pv(R,N,b,Ne,at),D=new Lv(R,We,Ge),J=new bv(Pe),w=new $y(C,E,qe,We,Ne,J),U=new f1(C,Pe),j=new jy,H=new n1(qe),De=new fv(C,E,Se,ne,x,l),we=new o1(C,ne,We),Oe=new m1(R,at,We,Se),me=new gv(R,qe,at),Me=new Rv(R,qe,at),at.programs=w.programs,C.capabilities=We,C.extensions=qe,C.properties=Pe,C.renderLists=j,C.shadowMap=we,C.state=Se,C.info=at}v!==rn&&(L=new Dv(v,t.width,t.height,o,r,s));let Ae=new Xd(C,R);this.xr=Ae,this.getContext=function(){return R},this.getContextAttributes=function(){return R.getContextAttributes()},this.forceContextLoss=function(){let T=qe.get("WEBGL_lose_context");T&&T.loseContext()},this.forceContextRestore=function(){let T=qe.get("WEBGL_lose_context");T&&T.restoreContext()},this.getPixelRatio=function(){return oe},this.setPixelRatio=function(T){T===void 0||T===oe||(oe=T,this.setSize(te,xe,!1))},this.getSize=function(T){return T.set(te,xe)},this.setSize=function(T,X,ue=!0){if(Ae.isPresenting){et("WebGLRenderer: Can't change size while VR device is presenting.");return}te=T,xe=X,t.width=Math.floor(T*oe),t.height=Math.floor(X*oe),ue===!0&&(t.style.width=T+"px",t.style.height=X+"px"),L!==null&&L.setSize(t.width,t.height),this.setViewport(0,0,T,X)},this.getDrawingBufferSize=function(T){return T.set(te*oe,xe*oe).floor()},this.setDrawingBufferSize=function(T,X,ue){te=T,xe=X,oe=ue,t.width=Math.floor(T*ue),t.height=Math.floor(X*ue),L!==null&&L.setSize(t.width,t.height),this.setViewport(0,0,T,X)},this.setEffects=function(T){if(v===rn){Qe("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(T){for(let X=0;X<T.length;X++)if(T[X].isOutputPass===!0){et("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}L.setEffects(T||[])},this.getCurrentViewport=function(T){return T.copy(de)},this.getViewport=function(T){return T.copy(se)},this.setViewport=function(T,X,ue,ae){T.isVector4?se.set(T.x,T.y,T.z,T.w):se.set(T,X,ue,ae),Se.viewport(de.copy(se).multiplyScalar(Ee()).round())},this.getScissor=function(T){return T.copy(fe)},this.setScissor=function(T,X,ue,ae){T.isVector4?fe.set(T.x,T.y,T.z,T.w):fe.set(T,X,ue,ae),Se.scissor(be.copy(fe).multiplyScalar(Ee()).round())},this.getScissorTest=function(){return pe},this.setScissorTest=function(T){Se.setScissorTest(pe=T)},this.setOpaqueSort=function(T){ge=T},this.setTransparentSort=function(T){he=T},this.getClearColor=function(T){return T.copy(De.getClearColor())},this.setClearColor=function(){De.setClearColor(...arguments)},this.getClearAlpha=function(){return De.getClearAlpha()},this.setClearAlpha=function(){De.setClearAlpha(...arguments)},this.clear=function(T=!0,X=!0,ue=!0){let ae=0;if(T){let ce=!1;if($!==null){let Ue=$.texture.format;ce=f.has(Ue)}if(ce){let Ue=$.texture.type,Xe=m.has(Ue),Fe=De.getClearColor(),Ve=De.getClearAlpha(),Ke=Fe.r,nt=Fe.g,ft=Fe.b;Xe?(y[0]=Ke,y[1]=nt,y[2]=ft,y[3]=Ve,R.clearBufferuiv(R.COLOR,0,y)):(k[0]=Ke,k[1]=nt,k[2]=ft,k[3]=Ve,R.clearBufferiv(R.COLOR,0,k))}else ae|=R.COLOR_BUFFER_BIT}X&&(ae|=R.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),ue&&(ae|=R.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),ae!==0&&R.clear(ae)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(T){T.setRenderer(this),W=T},this.dispose=function(){t.removeEventListener("webglcontextlost",ot,!1),t.removeEventListener("webglcontextrestored",Ze,!1),t.removeEventListener("webglcontextcreationerror",Be,!1),L!==null&&L.dispose(),De.dispose(),j.dispose(),H.dispose(),Ge.dispose(),Pe.dispose(),E.dispose(),ne.dispose(),N.dispose(),Ne.dispose(),Oe.dispose(),w.dispose(),Ae.dispose(),Ae.removeEventListener("sessionstart",Yd),Ae.removeEventListener("sessionend",Zd),Li.stop()};function ot(T){T.preventDefault(),Ed("WebGLRenderer: Context Lost."),B=!0}function Ze(){Ed("WebGLRenderer: Context Restored."),B=!1;let T=at.autoReset,X=we.enabled,ue=we.autoUpdate,ae=we.needsUpdate,ce=we.type;tt(),at.autoReset=T,we.enabled=X,we.autoUpdate=ue,we.needsUpdate=ae,we.type=ce}function Be(T){Qe("WebGLRenderer: A WebGL context could not be created. Reason: ",T.statusMessage)}function lt(T){let X=T.target;X.removeEventListener("dispose",lt),Dt(X)}function Dt(T){vn(T),Pe.remove(T)}function vn(T){let X=Pe.get(T).programs;X!==void 0&&(X.forEach(function(ue){w.releaseProgram(ue)}),(T.isShaderMaterial||T.isNodeMaterial)&&w.releaseShaderCache(T))}this.renderBufferDirect=function(T,X,ue,ae,ce,Ue){X===null&&(X=Q);let Xe=ce.isMesh&&ce.matrixWorld.determinantAffine()<0,Fe=Qf(T,X,ue,ae,ce);Se.setMaterial(ae,Xe);let Ve=ue.index,Ke=1;if(ae.wireframe===!0){if(Ve=N.getWireframeAttribute(ue),Ve===void 0)return;Ke=2}let nt=ue.drawRange,ft=ue.attributes.position,Ye=nt.start*Ke,ut=(nt.start+nt.count)*Ke;Ue!==null&&(Ye=Math.max(Ye,Ue.start*Ke),ut=Math.min(ut,(Ue.start+Ue.count)*Ke)),Ve!==null?(Ye=Math.max(Ye,0),ut=Math.min(ut,Ve.count)):ft!=null&&(Ye=Math.max(Ye,0),ut=Math.min(ut,ft.count));let Pt=ut-Ye;if(Pt<0||Pt===1/0)return;Ne.setup(ce,ae,Fe,ue,Ve);let Tt,Mt=me;if(Ve!==null&&(Tt=b.get(Ve),Mt=Me,Mt.setIndex(Tt)),ce.isMesh)ae.wireframe===!0?(Se.setLineWidth(ae.wireframeLinewidth*Ee()),Mt.setMode(R.LINES)):Mt.setMode(R.TRIANGLES);else if(ce.isLine){let Wt=ae.linewidth;Wt===void 0&&(Wt=1),Se.setLineWidth(Wt*Ee()),ce.isLineSegments?Mt.setMode(R.LINES):ce.isLineLoop?Mt.setMode(R.LINE_LOOP):Mt.setMode(R.LINE_STRIP)}else ce.isPoints?Mt.setMode(R.POINTS):ce.isSprite&&Mt.setMode(R.TRIANGLES);if(ce.isBatchedMesh)if(qe.get("WEBGL_multi_draw"))Mt.renderMultiDraw(ce._multiDrawStarts,ce._multiDrawCounts,ce._multiDrawCount);else{let Wt=ce._multiDrawStarts,$e=ce._multiDrawCounts,Zt=ce._multiDrawCount,yt=Ve?b.get(Ve).bytesPerElement:1,Pi=Pe.get(ae).currentProgram.getUniforms();for(let qt=0;qt<Zt;qt++)Pi.setValue(R,"_gl_DrawID",qt),Mt.render(Wt[qt]/yt,$e[qt])}else if(ce.isInstancedMesh)Mt.renderInstances(Ye,Pt,ce.count);else if(ue.isInstancedBufferGeometry){let Wt=ue._maxInstanceCount!==void 0?ue._maxInstanceCount:1/0,$e=Math.min(ue.instanceCount,Wt);Mt.renderInstances(Ye,Pt,$e)}else Mt.render(Ye,Pt)};function $d(T,X,ue,ae){W!==null&&T.isNodeMaterial&&W.setObject(ae,T),_e===!0&&J.setState(T,ue,!1),T.transparent===!0&&T.side===nn&&T.forceSinglePass===!1?(T.side=en,T.needsUpdate=!0,qr(T,X,ae),T.side=Ci,T.needsUpdate=!0,qr(T,X,ae),T.side=nn):qr(T,X,ae)}this.compile=function(T,X,ue=null){ue===null&&(ue=T),W!==null&&W.renderStart(T,X,ue),S=H.get(ue),S.init(X),_.push(S),ue.traverseVisible(function(ce){ce.isLight&&ce.layers.test(X.layers)&&(S.pushLight(ce),ce.castShadow&&S.pushShadow(ce))}),T!==ue&&T.traverseVisible(function(ce){ce.isLight&&ce.layers.test(X.layers)&&(S.pushLight(ce),ce.castShadow&&S.pushShadow(ce))}),S.setupLights(),W!==null&&W.updateLights(S.state.lightsArray),ke=this.localClippingEnabled,_e=J.init(this.clippingPlanes,ke),_e===!0&&J.setGlobalState(this.clippingPlanes,X),W!==null&&we.render(S.state.shadowsArray,ue,X);let ae=new Set;return T.traverse(function(ce){if(!(ce.isMesh||ce.isPoints||ce.isLine||ce.isSprite))return;let Ue=ce.material;if(Ue)if(Array.isArray(Ue))for(let Xe=0;Xe<Ue.length;Xe++){let Fe=Ue[Xe];$d(Fe,ue,X,ce),ae.add(Fe)}else $d(Ue,ue,X,ce),ae.add(Ue)}),S=_.pop(),W!==null&&W.renderEnd(),ae},this.compileAsync=function(T,X,ue=null){let ae=this.compile(T,X,ue);return new Promise(ce=>{function Ue(){if(ae.forEach(function(Xe){let Ve=Pe.get(Xe).currentProgram;(Ve===void 0||Ve.isReady())&&ae.delete(Xe)}),ae.size===0){ce(T);return}setTimeout(Ue,10)}qe.get("KHR_parallel_shader_compile")!==null?Ue():setTimeout(Ue,10)})};let Dl=null;function Jf(T){Dl&&Dl(T)}function Yd(){Li.stop()}function Zd(){Li.start()}let Li=new Df;Li.setAnimationLoop(Jf),typeof self<"u"&&Li.setContext(self),this.setAnimationLoop=function(T){Dl=T,Ae.setAnimationLoop(T),T===null?Li.stop():Li.start()},Ae.addEventListener("sessionstart",Yd),Ae.addEventListener("sessionend",Zd),this.render=function(T,X){if(X!==void 0&&X.isCamera!==!0){Qe("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(B===!0)return;W!==null&&W.renderStart(T,X);let ue=Ae.enabled===!0&&Ae.isPresenting===!0,ae=L!==null&&($===null||ue)&&L.begin(C,$);if(T.matrixWorldAutoUpdate===!0&&T.updateMatrixWorld(),X.parent===null&&X.matrixWorldAutoUpdate===!0&&X.updateMatrixWorld(),Ae.enabled===!0&&Ae.isPresenting===!0&&(L===null||L.isCompositing()===!1)&&(Ae.cameraAutoUpdate===!0&&Ae.updateCamera(X),X=Ae.getCamera()),T.isScene===!0&&T.onBeforeRender(C,T,X,$),S=H.get(T,_.length),S.init(X),S.state.textureUnits=Ge.getTextureUnits(),_.push(S),Te.multiplyMatrices(X.projectionMatrix,X.matrixWorldInverse),X.isArrayCamera?Ie.setFromArrayCamera(X):le.setFromProjectionMatrix(Te,bn,X.reversedDepth),ke=this.localClippingEnabled,_e=J.init(this.clippingPlanes,ke),M=j.get(T,g.length),M.init(),g.push(M),this.info.render.frame++,Ae.enabled===!0&&Ae.isPresenting===!0){let Xe=C.xr.getDepthSensingMesh();Xe!==null&&Ul(Xe,X,-1/0,C.sortObjects)}Ul(T,X,0,C.sortObjects),M.finish(),W!==null&&W.updateLights(S.state.lightsArray),C.sortObjects===!0&&M.sort(ge,he),ve=Ae.enabled===!1||Ae.isPresenting===!1||Ae.hasDepthSensing()===!1,ve&&De.addToRenderList(M,T),this.info.autoReset===!0&&this.info.reset(),_e===!0&&J.beginShadows();let ce=S.state.shadowsArray;if(we.render(ce,T,X),_e===!0&&J.endShadows(),(ae&&L.hasRenderPass())===!1){let Xe=M.opaque,Fe=M.transmissive;if(S.setupLights(),X.isArrayCamera){let Ve=X.cameras;if(Fe.length>0)for(let Ke=0,nt=Ve.length;Ke<nt;Ke++){let ft=Ve[Ke];Jd(Xe,Fe,T,ft)}ve&&De.render(T);for(let Ke=0,nt=Ve.length;Ke<nt;Ke++){let ft=Ve[Ke];jd(M,T,ft,ft.viewport)}}else Fe.length>0&&Jd(Xe,Fe,T,X),ve&&De.render(T),jd(M,T,X)}$!==null&&I===0&&(Ge.updateMultisampleRenderTarget($),Ge.updateRenderTargetMipmap($)),ae&&L.end(C),T.isScene===!0&&T.onAfterRender(C,T,X),Ne.resetDefaultState(),V=-1,Z=null,_.pop(),_.length>0?(S=_[_.length-1],Ge.setTextureUnits(S.state.textureUnits),_e===!0&&J.setGlobalState(C.clippingPlanes,S.state.camera)):S=null,g.pop(),g.length>0?M=g[g.length-1]:M=null,W!==null&&W.renderEnd()};function Ul(T,X,ue,ae){if(T.visible===!1)return;if(T.layers.test(X.layers)){if(T.isGroup)ue=T.renderOrder;else if(T.isLOD)T.autoUpdate===!0&&T.update(X);else if(T.isLight)S.pushLight(T),T.castShadow&&S.pushShadow(T);else if(T.isSprite){let Xe=X.isArrayCamera?Ie:le;if(!T.frustumCulled||T.intersectsFrustum(Xe)){ae&&ye.setFromMatrixPosition(T.matrixWorld).applyMatrix4(Te);let Fe=ne.update(T),Ve=T.material;Ve.visible&&M.push(T,Fe,Ve,ue,ye.z,null,X)}}else if(T.isMesh||T.isLine||T.isPoints){let Xe=X.isArrayCamera?Ie:le;if(!T.frustumCulled||T.intersectsFrustum(Xe)){let Fe=ne.update(T),Ve=T.material;if(ae&&(T.boundingSphere!==void 0?(T.boundingSphere===null&&T.computeBoundingSphere(),ye.copy(T.boundingSphere.center)):(Fe.boundingSphere===null&&Fe.computeBoundingSphere(),ye.copy(Fe.boundingSphere.center)),ye.applyMatrix4(T.matrixWorld).applyMatrix4(Te)),Array.isArray(Ve)){let Ke=Fe.groups;for(let nt=0,ft=Ke.length;nt<ft;nt++){let Ye=Ke[nt],ut=Ve[Ye.materialIndex];ut&&ut.visible&&M.push(T,Fe,ut,ue,ye.z,Ye,X)}}else Ve.visible&&M.push(T,Fe,Ve,ue,ye.z,null,X)}}}let Ue=T.children;for(let Xe=0,Fe=Ue.length;Xe<Fe;Xe++)Ul(Ue[Xe],X,ue,ae)}function jd(T,X,ue,ae){let{opaque:ce,transmissive:Ue,transparent:Xe}=T;S.setupLightsView(ue),_e===!0&&J.setGlobalState(C.clippingPlanes,ue),ae&&Se.viewport(de.copy(ae)),ce.length>0&&ia(ce,X,ue),Ue.length>0&&ia(Ue,X,ue),Xe.length>0&&ia(Xe,X,ue),Se.buffers.depth.setTest(!0),Se.buffers.depth.setMask(!0),Se.buffers.color.setMask(!0),Se.setPolygonOffset(!1)}function Jd(T,X,ue,ae){if((ue.isScene===!0?ue.overrideMaterial:null)!==null)return;if(S.state.transmissionRenderTarget[ae.id]===void 0){let Ye=qe.has("EXT_color_buffer_half_float")||qe.has("EXT_color_buffer_float");S.state.transmissionRenderTarget[ae.id]=new ln(1,1,{generateMipmaps:!0,type:Ye?Rn:rn,minFilter:Ji,samples:Math.max(4,We.samples),stencilBuffer:s,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:mt.workingColorSpace})}let Ue=S.state.transmissionRenderTarget[ae.id],Xe=ae.viewport||de;Ue.setSize(Xe.z*C.transmissionResolutionScale,Xe.w*C.transmissionResolutionScale);let Fe=C.getRenderTarget(),Ve=C.getActiveCubeFace(),Ke=C.getActiveMipmapLevel();C.setRenderTarget(Ue),C.getClearColor(ee),q=C.getClearAlpha(),q<1&&C.setClearColor(16777215,.5),C.clear(),ve&&De.render(ue);let nt=C.toneMapping;C.toneMapping=qn;let ft=ae.viewport;if(ae.viewport!==void 0&&(ae.viewport=void 0),S.setupLightsView(ae),_e===!0&&J.setGlobalState(C.clippingPlanes,ae),ia(T,ue,ae),Ge.updateMultisampleRenderTarget(Ue),Ge.updateRenderTargetMipmap(Ue),qe.has("WEBGL_multisampled_render_to_texture")===!1){let Ye=!1;for(let ut=0,Pt=X.length;ut<Pt;ut++){let Tt=X[ut],{object:Mt,geometry:Wt,material:$e,group:Zt}=Tt;if($e.side===nn&&Mt.layers.test(ae.layers)){let yt=$e.side;$e.side=en,$e.needsUpdate=!0,Kd(Mt,ue,ae,Wt,$e,Zt),$e.side=yt,$e.needsUpdate=!0,Ye=!0}}Ye===!0&&(Ge.updateMultisampleRenderTarget(Ue),Ge.updateRenderTargetMipmap(Ue))}C.setRenderTarget(Fe,Ve,Ke),C.setClearColor(ee,q),ft!==void 0&&(ae.viewport=ft),C.toneMapping=nt}function ia(T,X,ue){let ae=X.isScene===!0?X.overrideMaterial:null;for(let ce=0,Ue=T.length;ce<Ue;ce++){let Xe=T[ce],{object:Fe,geometry:Ve,group:Ke}=Xe,nt=Xe.material;nt.allowOverride===!0&&ae!==null&&(nt=ae),Fe.layers.test(ue.layers)&&Kd(Fe,X,ue,Ve,nt,Ke)}}function Kd(T,X,ue,ae,ce,Ue){W!==null&&ce.isNodeMaterial&&W.setObject(T,ce),T.onBeforeRender(C,X,ue,ae,ce,Ue),T.modelViewMatrix.multiplyMatrices(ue.matrixWorldInverse,T.matrixWorld),T.normalMatrix.getNormalMatrix(T.modelViewMatrix),ce.onBeforeRender(C,X,ue,ae,T,Ue),ce.transparent===!0&&ce.side===nn&&ce.forceSinglePass===!1?(ce.side=en,ce.needsUpdate=!0,C.renderBufferDirect(ue,X,ae,ce,T,Ue),ce.side=Ci,ce.needsUpdate=!0,C.renderBufferDirect(ue,X,ae,ce,T,Ue),ce.side=nn):C.renderBufferDirect(ue,X,ae,ce,T,Ue),T.onAfterRender(C,X,ue,ae,ce,Ue)}function Qd(T){let X=0;for(let ue of T)ue.texture!==null&&X++;return X}function qr(T,X,ue){X.isScene!==!0&&(X=Q);let ae=Pe.get(T),ce=S.state.lights,Ue=S.state.shadowsArray,Xe=ce.state.version,Fe=w.getParameters(T,ce.state,Ue,X,ue,S.state.lightProbeGridArray),Ve=w.getProgramCacheKey(Fe),Ke=ae.programs;ae.environment=T.isMeshStandardMaterial||T.isMeshLambertMaterial||T.isMeshPhongMaterial?X.environment:null,ae.fog=X.fog;let nt=T.isMeshStandardMaterial||T.isMeshLambertMaterial&&!T.envMap||T.isMeshPhongMaterial&&!T.envMap;ae.envMap=E.get(T.envMap||ae.environment,nt),ae.envMapRotation=ae.environment!==null&&T.envMap===null?X.environmentRotation:T.envMapRotation,Ke===void 0&&(T.addEventListener("dispose",lt),Ke=new Map,ae.programs=Ke,ae.programVariants=new Map);let ft=Ke.get(Ve);if(ft!==void 0){if(ae.currentProgram===ft&&ae.lightsStateVersion===Xe)return th(T,Fe),ft}else Fe.uniforms=w.getUniforms(T),W!==null&&T.isNodeMaterial&&W.build(T,ue,Fe),T.onBeforeCompile(Fe,C),ft=w.acquireProgram(Fe,Ve),Ke.set(Ve,ft),ae.uniforms=Fe.uniforms;let Ye=ae.uniforms;return(!T.isShaderMaterial&&!T.isRawShaderMaterial||T.clipping===!0)&&(Ye.clippingPlanes=J.uniform),th(T,Fe),ae.needsLights=tm(T),ae.lightsStateVersion=Xe,ae.needsLights&&(Ye.ambientLightColor.value=ce.state.ambient,Ye.sunLights.value=ce.state.sun,Ye.sunLightShadows.value=ce.state.sunShadow,Ye.directionalLights.value=ce.state.directional,Ye.directionalLightShadows.value=ce.state.directionalShadow,Ye.spotLights.value=ce.state.spot,Ye.spotLightShadows.value=ce.state.spotShadow,Ye.rectAreaLights.value=ce.state.rectArea,Ye.ltc_1.value=ce.state.rectAreaLTC1,Ye.ltc_2.value=ce.state.rectAreaLTC2,Ye.pointLights.value=ce.state.point,Ye.pointLightShadows.value=ce.state.pointShadow,Ye.hemisphereLights.value=ce.state.hemi,Ye.sunShadowMatrix.value=ce.state.sunShadowMatrix,Ye.sunShadowCascade.value=ce.state.sunShadowCascade,Ye.directionalShadowMatrix.value=ce.state.directionalShadowMatrix,Ye.spotLightMatrix.value=ce.state.spotLightMatrix,Ye.spotLightMap.value=ce.state.spotLightMap,Ye.pointShadowMatrix.value=ce.state.pointShadowMatrix),ae.numLightProbeGrids=Qd(S.state.lightProbeGridArray),ae.currentProgram=ft,ae.uniformsList=null,ft}function Kf(T,X,ue,ae,ce){let Ue=Pe.get(T),Xe=Ue.currentProgram.id+","+ae+","+ce,Fe=Ue.programVariants.get(Xe);return Fe===void 0?(Fe=qr(T,X,ue),Ue.programVariants.set(Xe,Fe)):(Ue.currentProgram=Fe,Ue.uniformsList=null,Ue.outputColorSpace=ae,Ue.toneMapping=ce),Fe}function eh(T){if(T.uniformsList===null){let X=T.currentProgram.getUniforms();T.uniformsList=Hr.seqWithValue(X.seq,T.uniforms)}return T.uniformsList}function th(T,X){let ue=Pe.get(T);ue.outputColorSpace=X.outputColorSpace,ue.batching=X.batching,ue.batchingColor=X.batchingColor,ue.instancing=X.instancing,ue.instancingColor=X.instancingColor,ue.instancingMorph=X.instancingMorph,ue.skinning=X.skinning,ue.morphTargets=X.morphTargets,ue.morphNormals=X.morphNormals,ue.morphColors=X.morphColors,ue.morphTargetsCount=X.morphTargetsCount,ue.numClippingPlanes=X.numClippingPlanes,ue.numIntersection=X.numClipIntersection,ue.vertexAlphas=X.vertexAlphas,ue.vertexTangents=X.vertexTangents,ue.toneMapping=X.toneMapping}function Qf(T,X,ue,ae,ce){X.isScene!==!0&&(X=Q),Ge.resetTextureUnits();let Ue=X.fog,Xe=ae.isMeshStandardMaterial||ae.isMeshLambertMaterial||ae.isMeshPhongMaterial?X.environment:null,Fe=$===null?C.outputColorSpace:$.isXRRenderTarget===!0?$.texture.colorSpace:mt.workingColorSpace,Ve=ae.isMeshStandardMaterial||ae.isMeshLambertMaterial&&!ae.envMap||ae.isMeshPhongMaterial&&!ae.envMap,Ke=E.get(ae.envMap||Xe,Ve),nt=ae.vertexColors===!0&&!!ue.attributes.color&&ue.attributes.color.itemSize===4,ft=!!ue.attributes.tangent&&(!!ae.normalMap||ae.anisotropy>0),Ye=!!ue.morphAttributes.position,ut=!!ue.morphAttributes.normal,Pt=!!ue.morphAttributes.color,Tt=qn;ae.toneMapped&&($===null||$.isXRRenderTarget===!0)&&(Tt=C.toneMapping);let Mt=ue.morphAttributes.position||ue.morphAttributes.normal||ue.morphAttributes.color,Wt=Mt!==void 0?Mt.length:0,$e=Pe.get(ae),Zt=S.state.lights;if(_e===!0&&(ke===!0||T!==Z)){let kt=T===Z&&ae.id===V;J.setState(ae,T,kt)}let yt=!1,Pi=!1;ae.version===$e.__version?$e.needsLights&&$e.lightsStateVersion!==Zt.state.version||ce.isBatchedMesh&&$e.batching===!1||!ce.isBatchedMesh&&$e.batching===!0||ce.isBatchedMesh&&$e.batchingColor===!0&&ce._colorsTexture===null||ce.isBatchedMesh&&$e.batchingColor===!1&&ce._colorsTexture!==null||ce.isInstancedMesh&&$e.instancing===!1||!ce.isInstancedMesh&&$e.instancing===!0||ce.isSkinnedMesh&&$e.skinning===!1||!ce.isSkinnedMesh&&$e.skinning===!0||ce.isInstancedMesh&&$e.instancingColor===!0&&ce.instanceColor===null||ce.isInstancedMesh&&$e.instancingColor===!1&&ce.instanceColor!==null||ce.isInstancedMesh&&$e.instancingMorph===!0&&ce.morphTexture===null||ce.isInstancedMesh&&$e.instancingMorph===!1&&ce.morphTexture!==null||$e.envMap!==Ke||ae.fog===!0&&$e.fog!==Ue||$e.numClippingPlanes!==void 0&&($e.numClippingPlanes!==J.numPlanes||$e.numIntersection!==J.numIntersection)||$e.vertexAlphas!==nt||$e.vertexTangents!==ft||$e.morphTargets!==Ye||$e.morphNormals!==ut||$e.morphColors!==Pt||$e.morphTargetsCount!==Wt||$e.numLightProbeGrids!==Qd(S.state.lightProbeGridArray)?yt=!0:($e.outputColorSpace!==Fe||$e.toneMapping!==Tt)&&(Pi=!0):(yt=!0,$e.__version=ae.version);let qt=$e.currentProgram;(yt===!0||Pi===!0)&&(qt=Pi===!0?Kf(ae,X,ce,Fe,Tt):qr(ae,X,ce),W&&ae.isNodeMaterial&&W.onUpdateProgram(ae,qt,$e));let ra=!1,di=!1,Ni=!1,gt=qt.getUniforms(),zt=$e.uniforms;if(Se.useProgram(qt.program)&&(ra=!0,di=!0,Ni=!0),ae.id!==V&&(V=ae.id,di=!0),ra||Z!==T){Se.buffers.depth.getReversed()&&T.reversedDepth!==!0&&(T._reversedDepth=!0,T.updateProjectionMatrix()),gt.setValue(R,"projectionMatrix",T.projectionMatrix),gt.setValue(R,"viewMatrix",T.matrixWorldInverse);let Ft=gt.map.cameraPosition;Ft!==void 0&&Ft.setValue(R,re.setFromMatrixPosition(T.matrixWorld)),We.logarithmicDepthBuffer&&gt.setValue(R,"logDepthBufFC",2/(Math.log(T.far+1)/Math.LN2)),(ae.isMeshPhongMaterial||ae.isMeshToonMaterial||ae.isMeshLambertMaterial||ae.isMeshBasicMaterial||ae.isMeshStandardMaterial||ae.isShaderMaterial)&&gt.setValue(R,"isOrthographic",T.isOrthographicCamera===!0),Z!==T&&(Z=T,di=!0,Ni=!0)}if($e.needsLights&&(Zt.state.sunShadowMap.length>0&&gt.setValue(R,"sunShadowMap",Zt.state.sunShadowMap,Ge),Zt.state.directionalShadowMap.length>0&&gt.setValue(R,"directionalShadowMap",Zt.state.directionalShadowMap,Ge),Zt.state.spotShadowMap.length>0&&gt.setValue(R,"spotShadowMap",Zt.state.spotShadowMap,Ge),Zt.state.pointShadowMap.length>0&&gt.setValue(R,"pointShadowMap",Zt.state.pointShadowMap,Ge)),ce.isSkinnedMesh){gt.setOptional(R,ce,"bindMatrix"),gt.setOptional(R,ce,"bindMatrixInverse");let kt=ce.skeleton;kt&&(kt.boneTexture===null&&kt.computeBoneTexture(),gt.setValue(R,"boneTexture",kt.boneTexture,Ge))}ce.isBatchedMesh&&(gt.setOptional(R,ce,"batchingTexture"),gt.setValue(R,"batchingTexture",ce._matricesTexture,Ge),gt.setOptional(R,ce,"batchingIdTexture"),gt.setValue(R,"batchingIdTexture",ce._indirectTexture,Ge),gt.setOptional(R,ce,"batchingColorTexture"),ce._colorsTexture!==null&&gt.setValue(R,"batchingColorTexture",ce._colorsTexture,Ge));let yn=ue.morphAttributes;if((yn.position!==void 0||yn.normal!==void 0||yn.color!==void 0)&&D.update(ce,ue,qt),(di||$e.receiveShadow!==ce.receiveShadow)&&($e.receiveShadow=ce.receiveShadow,gt.setValue(R,"receiveShadow",ce.receiveShadow)),(ae.isMeshStandardMaterial||ae.isMeshLambertMaterial||ae.isMeshPhongMaterial)&&ae.envMap===null&&X.environment!==null&&(zt.envMapIntensity.value=X.environmentIntensity),zt.dfgLUT!==void 0&&(zt.dfgLUT.value=x1()),di){if(gt.setValue(R,"toneMappingExposure",C.toneMappingExposure),$e.needsLights&&em(zt,Ni),Ue&&ae.fog===!0&&U.refreshFogUniforms(zt,Ue),U.refreshMaterialUniforms(zt,ae,oe,xe,S.state.transmissionRenderTarget[T.id]),$e.needsLights&&$e.numLightProbeGrids>0){let kt=A,Ft=0;for(let Ln of S.state.lightProbeGridArray)Ln.texture!==null&&(kt.textures[Ft]=Ln.texture,kt.min[Ft]=Ln.boundingBox.min,kt.max[Ft]=Ln.boundingBox.max,kt.resolution[Ft]=Ln.resolution,kt.intensity[Ft]=Ln.intensity,Ft++);for(let Ln in kt)kt[Ln].length=Ft;zt.probesSH.value=kt.textures,zt.probesMin.value=kt.min,zt.probesMax.value=kt.max,zt.probesResolution.value=kt.resolution,zt.probesIntensity.value=kt.intensity}Hr.upload(R,eh($e),zt,Ge)}if(ae.isShaderMaterial&&ae.uniformsNeedUpdate===!0&&(Hr.upload(R,eh($e),zt,Ge),ae.uniformsNeedUpdate=!1),ae.isSpriteMaterial&&gt.setValue(R,"center",ce.center),gt.setValue(R,"modelViewMatrix",ce.modelViewMatrix),gt.setValue(R,"normalMatrix",ce.normalMatrix),gt.setValue(R,"modelMatrix",ce.matrixWorld),ae.uniformsGroups!==void 0){let kt=ae.uniformsGroups;for(let Ft=0,Ln=kt.length;Ft<Ln;Ft++){let ih=kt[Ft];Oe.update(ih,qt),Oe.bind(ih,qt)}}return qt}function em(T,X){T.ambientLightColor.needsUpdate=X,T.sunLights.needsUpdate=X,T.sunLightShadows.needsUpdate=X,T.directionalLights.needsUpdate=X,T.directionalLightShadows.needsUpdate=X,T.pointLights.needsUpdate=X,T.pointLightShadows.needsUpdate=X,T.spotLights.needsUpdate=X,T.spotLightShadows.needsUpdate=X,T.rectAreaLights.needsUpdate=X,T.hemisphereLights.needsUpdate=X}function tm(T){return T.isMeshLambertMaterial||T.isMeshToonMaterial||T.isMeshPhongMaterial||T.isMeshStandardMaterial||T.isShadowMaterial||T.isShaderMaterial&&T.lights===!0}this.getActiveCubeFace=function(){return O},this.getActiveMipmapLevel=function(){return I},this.getRenderTarget=function(){return $},this.setRenderTargetTextures=function(T,X,ue){let ae=Pe.get(T);ae.__autoAllocateDepthBuffer=T.resolveDepthBuffer===!1,ae.__autoAllocateDepthBuffer===!1&&(ae.__useRenderToTexture=!1),Pe.get(T.texture).__webglTexture=X,Pe.get(T.depthTexture).__webglTexture=ae.__autoAllocateDepthBuffer?void 0:ue,ae.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(T,X){let ue=Pe.get(T);ue.__webglFramebuffer=X,ue.__useDefaultFramebuffer=X===void 0},this.setRenderTarget=function(T,X=0,ue=0){$=T,O=X,I=ue;let ae=null,ce=!1,Ue=!1;if(T){let Fe=Pe.get(T);if(Fe.__useDefaultFramebuffer!==void 0){Se.bindFramebuffer(R.FRAMEBUFFER,Fe.__webglFramebuffer),de.copy(T.viewport),be.copy(T.scissor),Ce=T.scissorTest,Se.viewport(de),Se.scissor(be),Se.setScissorTest(Ce),V=-1;return}else if(Fe.__webglFramebuffer===void 0)Ge.setupRenderTarget(T);else if(Fe.__hasExternalTextures)Ge.rebindTextures(T,Pe.get(T.texture).__webglTexture,Pe.get(T.depthTexture).__webglTexture);else if(T.depthBuffer){let nt=T.depthTexture;if(Fe.__boundDepthTexture!==nt){if(nt!==null&&Pe.has(nt)&&(T.width!==nt.image.width||T.height!==nt.image.height))throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");Ge.setupDepthRenderbuffer(T)}}let Ve=T.texture;(Ve.isData3DTexture||Ve.isDataArrayTexture||Ve.isCompressedArrayTexture)&&(Ue=!0);let Ke=Pe.get(T).__webglFramebuffer;T.isWebGLCubeRenderTarget?(Array.isArray(Ke[X])?ae=Ke[X][ue]:ae=Ke[X],ce=!0):T.samples>0&&Ge.useMultisampledRTT(T)===!1?ae=Pe.get(T).__webglMultisampledFramebuffer:Array.isArray(Ke)?ae=Ke[ue]:ae=Ke,de.copy(T.viewport),be.copy(T.scissor),Ce=T.scissorTest}else de.copy(se).multiplyScalar(oe).round(),be.copy(fe).multiplyScalar(oe).round(),Ce=pe;if(ue!==0&&(ae=F),Se.bindFramebuffer(R.FRAMEBUFFER,ae)&&Se.drawBuffers(T,ae),Se.viewport(de),Se.scissor(be),Se.setScissorTest(Ce),ce){let Fe=Pe.get(T.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_CUBE_MAP_POSITIVE_X+X,Fe.__webglTexture,ue)}else if(Ue){let Fe=X;for(let Ve=0;Ve<T.textures.length;Ve++){let Ke=Pe.get(T.textures[Ve]);R.framebufferTextureLayer(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0+Ve,Ke.__webglTexture,ue,Fe)}}else if(T!==null&&ue!==0){let Fe=Pe.get(T.texture);R.framebufferTexture2D(R.FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,Fe.__webglTexture,ue)}V=-1};function nh(T){let X=Pe.get(T);return(X.__readFormat!==T.format||X.__readType!==T.type)&&(X.__readFormat=T.format,X.__readType=T.type,X.__formatReadable=We.textureFormatReadable(T.format),X.__typeReadable=We.textureTypeReadable(T.type)),X}this.readRenderTargetPixels=function(T,X,ue,ae,ce,Ue,Xe,Fe=0){if(!(T&&T.isWebGLRenderTarget)){Qe("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ve=Pe.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&Xe!==void 0&&(Ve=Ve[Xe]),Array.isArray(Ve)&&(Ve=Ve[0]),Ve){let Ke=Se.getBoundFramebuffer(R.READ_FRAMEBUFFER);Se.bindFramebuffer(R.READ_FRAMEBUFFER,Ve);try{let nt=T.textures[Fe],ft=nt.format,Ye=nt.type;T.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+Fe);let ut=nh(nt);if(ut.__formatReadable===!1){Qe("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(ut.__typeReadable===!1){Qe("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}X>=0&&X<=T.width-ae&&ue>=0&&ue<=T.height-ce&&R.readPixels(X,ue,ae,ce,Re.convert(ft),Re.convert(Ye),Ue)}finally{Se.bindFramebuffer(R.READ_FRAMEBUFFER,Ke)}}},this.readRenderTargetPixelsAsync=async function(T,X,ue,ae,ce,Ue,Xe,Fe=0){if(!(T&&T.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ve=Pe.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&Xe!==void 0&&(Ve=Ve[Xe]),Array.isArray(Ve)&&(Ve=Ve[0]),Ve)if(X>=0&&X<=T.width-ae&&ue>=0&&ue<=T.height-ce){let Ke=Se.getBoundFramebuffer(R.READ_FRAMEBUFFER);Se.bindFramebuffer(R.READ_FRAMEBUFFER,Ve);let nt=T.textures[Fe],ft=nt.format,Ye=nt.type;T.textures.length>1&&R.readBuffer(R.COLOR_ATTACHMENT0+Fe);let ut=nh(nt);if(ut.__formatReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(ut.__typeReadable===!1)throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");let Pt=R.createBuffer();R.bindBuffer(R.PIXEL_PACK_BUFFER,Pt),R.bufferData(R.PIXEL_PACK_BUFFER,Ue.byteLength,R.STREAM_READ),R.readPixels(X,ue,ae,ce,Re.convert(ft),Re.convert(Ye),0),R.bindBuffer(R.PIXEL_PACK_BUFFER,null),Se.bindFramebuffer(R.READ_FRAMEBUFFER,Ke);let Tt=R.fenceSync(R.SYNC_GPU_COMMANDS_COMPLETE,0);return R.flush(),await af(R,Tt,4),R.bindBuffer(R.PIXEL_PACK_BUFFER,Pt),R.getBufferSubData(R.PIXEL_PACK_BUFFER,0,Ue),R.bindBuffer(R.PIXEL_PACK_BUFFER,null),R.deleteBuffer(Pt),R.deleteSync(Tt),Ue}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(T,X=null,ue=0){let ae=Math.pow(2,-ue),ce=Math.floor(T.image.width*ae),Ue=Math.floor(T.image.height*ae),Xe=X!==null?X.x:0,Fe=X!==null?X.y:0;Ge.setTexture2D(T,0),Se.activeTexture(R.TEXTURE0),R.copyTexSubImage2D(R.TEXTURE_2D,ue,0,0,Xe,Fe,ce,Ue),Se.unbindTexture()},this.copyTextureToTexture=function(T,X,ue=null,ae=null,ce=0,Ue=0){let Xe,Fe,Ve,Ke,nt,ft,Ye,ut,Pt,Tt=T.isCompressedTexture?T.mipmaps[Ue]:T.image;if(ue!==null)Xe=ue.max.x-ue.min.x,Fe=ue.max.y-ue.min.y,Ve=ue.isBox3?ue.max.z-ue.min.z:1,Ke=ue.min.x,nt=ue.min.y,ft=ue.isBox3?ue.min.z:0;else{let gt=Math.pow(2,-ce);Xe=Math.floor(T.width*gt),Fe=Math.floor(T.height*gt),T.isDataArrayTexture?Ve=Tt.depth:T.isData3DTexture?Ve=Math.floor(Tt.depth*gt):Ve=1,Ke=0,nt=0,ft=0}ae!==null?(Ye=ae.x,ut=ae.y,Pt=ae.z):(Ye=0,ut=0,Pt=0);let Mt=Re.convert(X.format),Wt=Re.convert(X.type),$e;X.isData3DTexture?(Ge.setTexture3D(X,0),$e=R.TEXTURE_3D):X.isDataArrayTexture||X.isCompressedArrayTexture?(Ge.setTexture2DArray(X,0),$e=R.TEXTURE_2D_ARRAY):(Ge.setTexture2D(X,0),$e=R.TEXTURE_2D),Se.activeTexture(R.TEXTURE0),Se.pixelStorei(R.UNPACK_FLIP_Y_WEBGL,X.flipY),Se.pixelStorei(R.UNPACK_PREMULTIPLY_ALPHA_WEBGL,X.premultiplyAlpha),Se.pixelStorei(R.UNPACK_ALIGNMENT,X.unpackAlignment);let Zt=Se.getParameter(R.UNPACK_ROW_LENGTH),yt=Se.getParameter(R.UNPACK_IMAGE_HEIGHT),Pi=Se.getParameter(R.UNPACK_SKIP_PIXELS),qt=Se.getParameter(R.UNPACK_SKIP_ROWS),ra=Se.getParameter(R.UNPACK_SKIP_IMAGES);Se.pixelStorei(R.UNPACK_ROW_LENGTH,Tt.width),Se.pixelStorei(R.UNPACK_IMAGE_HEIGHT,Tt.height),Se.pixelStorei(R.UNPACK_SKIP_PIXELS,Ke),Se.pixelStorei(R.UNPACK_SKIP_ROWS,nt),Se.pixelStorei(R.UNPACK_SKIP_IMAGES,ft);let di=T.isDataArrayTexture||T.isData3DTexture,Ni=X.isDataArrayTexture||X.isData3DTexture;if(T.isDepthTexture){let gt=Pe.get(T),zt=Pe.get(X),yn=Pe.get(gt.__renderTarget),kt=Pe.get(zt.__renderTarget);Se.bindFramebuffer(R.READ_FRAMEBUFFER,yn.__webglFramebuffer),Se.bindFramebuffer(R.DRAW_FRAMEBUFFER,kt.__webglFramebuffer);for(let Ft=0;Ft<Ve;Ft++)di&&(R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,Pe.get(T).__webglTexture,ce,ft+Ft),R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,Pe.get(X).__webglTexture,Ue,Pt+Ft)),R.blitFramebuffer(Ke,nt,Ke+Xe,nt+Fe,Ye,ut,Ye+Xe,ut+Fe,R.DEPTH_BUFFER_BIT,R.NEAREST);Se.bindFramebuffer(R.READ_FRAMEBUFFER,null),Se.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else if(ce!==0||T.isRenderTargetTexture||Pe.has(T)){let gt=Pe.get(T),zt=Pe.get(X);Se.bindFramebuffer(R.READ_FRAMEBUFFER,Y),Se.bindFramebuffer(R.DRAW_FRAMEBUFFER,K);for(let yn=0;yn<Ve;yn++)di?R.framebufferTextureLayer(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,gt.__webglTexture,ce,ft+yn):R.framebufferTexture2D(R.READ_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,gt.__webglTexture,ce),Ni?R.framebufferTextureLayer(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,zt.__webglTexture,Ue,Pt+yn):R.framebufferTexture2D(R.DRAW_FRAMEBUFFER,R.COLOR_ATTACHMENT0,R.TEXTURE_2D,zt.__webglTexture,Ue),ce!==0?R.blitFramebuffer(Ke,nt,Ke+Xe,nt+Fe,Ye,ut,Ye+Xe,ut+Fe,R.COLOR_BUFFER_BIT,R.NEAREST):Ni?R.copyTexSubImage3D($e,Ue,Ye,ut,Pt+yn,Ke,nt,Xe,Fe):R.copyTexSubImage2D($e,Ue,Ye,ut,Ke,nt,Xe,Fe);Se.bindFramebuffer(R.READ_FRAMEBUFFER,null),Se.bindFramebuffer(R.DRAW_FRAMEBUFFER,null)}else Ni?T.isDataTexture||T.isData3DTexture?R.texSubImage3D($e,Ue,Ye,ut,Pt,Xe,Fe,Ve,Mt,Wt,Tt.data):X.isCompressedArrayTexture?R.compressedTexSubImage3D($e,Ue,Ye,ut,Pt,Tt.width,Tt.height,Ve,Mt,Tt.data):R.texSubImage3D($e,Ue,Ye,ut,Pt,Xe,Fe,Ve,Mt,Wt,Tt):T.isDataTexture?R.texSubImage2D(R.TEXTURE_2D,Ue,Ye,ut,Xe,Fe,Mt,Wt,Tt.data):T.isCompressedTexture?R.compressedTexSubImage2D(R.TEXTURE_2D,Ue,Ye,ut,Tt.width,Tt.height,Mt,Tt.data):R.texSubImage2D(R.TEXTURE_2D,Ue,Ye,ut,Xe,Fe,Mt,Wt,Tt);Se.pixelStorei(R.UNPACK_ROW_LENGTH,Zt),Se.pixelStorei(R.UNPACK_IMAGE_HEIGHT,yt),Se.pixelStorei(R.UNPACK_SKIP_PIXELS,Pi),Se.pixelStorei(R.UNPACK_SKIP_ROWS,qt),Se.pixelStorei(R.UNPACK_SKIP_IMAGES,ra),Ue===0&&X.generateMipmaps===!0&&X.mipmapsAutoUpdate===!0&&R.generateMipmap($e),Se.unbindTexture()},this.initRenderTarget=function(T){Pe.get(T).__webglFramebuffer===void 0&&Ge.setupRenderTarget(T)},this.initTexture=function(T){T.isCubeTexture?Ge.setTextureCube(T,0):T.isData3DTexture?Ge.setTexture3D(T,0):T.isDataArrayTexture||T.isCompressedArrayTexture?Ge.setTexture2DArray(T,0):Ge.setTexture2D(T,0),Se.unbindTexture()},this.resetState=function(){O=0,I=0,$=null,Se.reset(),Ne.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return bn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=mt._getDrawingBufferColorSpace(e),t.unpackColorSpace=mt._getUnpackColorSpace()}};var ht=(...n)=>new ie(...n),$f=Math.PI;function Yf(n,e=!1){let t=9871,i=()=>(t=Math.imul(t,1664525)+1013904223>>>0)/4294967296,r=()=>i()-.5,s=new zn,a=[],o=[],l=new ai({vertexColors:!0,roughness:.86,side:nn});s.name="The Knowledge Tree";let c=[],d=[],u=[],h=[],p=[];function x(O,I,$=0,V=0,Z=0){p.push(V,Z),h.push($),c.push(O.x,O.y,O.z),d.push(I.r,I.g,I.b)}function v(O){let I=new Gt;I.setAttribute("uv",new St(p,2)),I.setAttribute("flex",new St(h,1)),I.setAttribute("position",new St(c,3)),I.setAttribute("color",new St(d,3)),I.setIndex(u),I.computeVertexNormals();let $=new Nt(I,l);$.name=O,s.add($),c=[],d=[],u=[],h=[],p=[]}function f(O,I,$,V=8,Z=10){let de=Z,be=V;e&&I<.1&&(V=4,Z=3);let Ce=new Ps(O),ee=Ce.computeFrenetFrames(Z,!1),q=c.length/3,te=Array.from({length:V},()=>new st().setHSL(.065+i()*.014,.33+i()*.13,.16+i()*.15));for(let xe=0;xe<=Z;xe++){let oe=xe/Z,ge=Ce.getPointAt(oe),he=$+(I-$)*Math.pow(1-oe,1.21);for(let se=0;se<V;se++){let fe=se*2*$f/V+oe*.65,pe=q+xe*V+se,le=q+xe*V+(se+1)%V,Ie=he*(1+.105*Math.sin(se*7+oe*8)+r()*.092);x(ge.clone().addScaledVector(ee.normals[xe],Math.cos(fe)*Ie).addScaledVector(ee.binormals[xe],Math.sin(fe)*Ie),te[se].clone().multiplyScalar(.82+.28*i())),xe&&u.push(pe-V,le-V,pe,le-V,le,pe)}}for(let xe=(4+Z)*V;xe<(4+de)*be;xe++)i()}function m(O,I=1,$=52){let V=O.x*5+O.z*3+O.y,Z=[];for(let de=0;de<5;de++){let be=V+2.39996*de,Ce=ht(Math.cos(be),.52+.35*Math.sin(be*2),Math.sin(be)).normalize();if(Z.push(Ce),e&&de%2===1)continue;let ee=c.length/3,q=ht(-Ce.z,0,Ce.x).multiplyScalar(.014*I),te=new st(6836275);x(O.clone().add(q),te),x(O.clone().sub(q),te),x(O.clone().addScaledVector(Ce,.52*I),te,.25),u.push(ee,ee+1,ee+2)}for(let de=0;de<$;de++){let be=V+de*2.39996+i()*.44,Ce=Z[de%5],ee=ht(Math.cos(be),r()*1.25+.18,Math.sin(be)).addScaledVector(Ce,.82).normalize(),q=ht(-ee.z,r()*.72,ee.x).normalize(),te=O.clone().addScaledVector(Ce,(.045+.46*i())*I),xe=(.23+i()*.26)*I,oe=c.length/3,ge=i(),he=i(),se=i(),fe=i();if(e&&(de%5===1||de%5===3))continue;let pe=new st().setHSL(.204+.104*ge,.39+.31*he,.145+.164*se);pe.multiplyScalar(Math.max(.37,.67+.4*fe+.23*ee.y+.11*O.z)),x(te,pe.clone().multiplyScalar(.52),.06,.5,0);let le=e?1:3;for(let _e=1;_e<=le;_e++){let ke=_e/(le+1),Te=.21*ke*ke,re=te.clone().addScaledVector(ee,xe*ke).add(ht(0,-xe*Te,0)),ye=xe*.265*Math.pow(Math.sin(ke*$f),.78)*(1.13-ke*.24),Q=q.clone().multiplyScalar(ye);Q.y+=xe*.035*Math.sin(be+4*ke),x(re.clone().add(Q),pe,ke,1,ke),x(re.clone().add(ht(0,xe*.078,0)),pe.clone().multiplyScalar(1.22),ke,.5,ke),x(re.clone().sub(Q),pe.clone().multiplyScalar(.8),ke,0,ke);let ve=oe+1+(_e-1)*3;_e===1?u.push(oe,ve,ve+1,oe,ve+1,ve+2):u.push(ve-3,ve,ve+1,ve-3,ve+1,ve-2,ve-2,ve+1,ve+2,ve-2,ve+2,ve-1)}let Ie=c.length/3;x(te.clone().addScaledVector(ee,xe).add(ht(0,-xe*.21,0)),pe.clone().multiplyScalar(1.1),1,.5,1),u.push(Ie-3,Ie,Ie-2,Ie-2,Ie,Ie-1)}}let y=[ht(0,0,0),ht(-.2,.66,.1),ht(.06,1.48,0),ht(-.16,2.3,-.15),ht(.2,3.4,-.28),ht(-.23,4.6,-.42),ht(.18,5.68,-.5),ht(0,6.84,-.4)];f(y,.61,.06,36,62);for(let O=0;O<15;O++){let I=O*2.4,$=ht(Math.cos(I),0,Math.sin(I)),V=$.clone().multiplyScalar(1.1+i()*1.1);f([y[1].clone().addScaledVector($,.19),$.clone().multiplyScalar(.65).setY(.21),V.clone().multiplyScalar(.65).setY(.12),V],.245,.014,9)}v("Twisted trunk and roots");let k=[[-3.68,2.68,.5],[-2.6,3.95,1.65],[-3.64,5.05,-.65],[-2.45,6.28,.23],[-1.27,5.1,1.61],[0,7.13,.1],[1.44,6.07,1.21],[3.08,5.55,-.38],[3.83,3.92,.5],[2.7,2.56,1.14],[1.34,3.75,1.84],[-1.1,3.14,2.25],[.08,4.44,2.32]],A=new Ns([[0,-.75],[.28,-.9],[.57,-.87],[.83,-.6],[.98,-.19],[1,.31],[.88,.69],[.62,.87],[.39,.89],[.21,.79],[0,.59]].map(([O,I])=>new it(O,I)),e?18:32),M=A.attributes.position;for(let O=0;O<M.count;O++){let I=M.getX(O),$=M.getY(O),V=M.getZ(O),Z=Math.cos(Math.atan2(V,I)*5);M.setXYZ(O,I*(1+.029*Z),$*(1+.048*Z*Math.hypot(I,V)),V*(1+.029*Z))}A.computeVertexNormals();let S=A.attributes.normal;for(let O=0;O<M.count;O++)Math.hypot(M.getX(O),M.getZ(O))<1e-4&&S.setXYZ(O,0,Math.sign(M.getY(O)),0);let g=new Ls(.039,.062,.58,7),_=new Ur(1,e?6:10,e?4:6),L=_.attributes.position;for(let O=0;O<L.count;O++){let I=L.getX(O),$=L.getY(O),V=L.getZ(O);L.setXYZ(O,I,$*(1.06-I*I)*.28+.18*Math.sin(I*3),V*(1.06-I*I))}_.computeVertexNormals();let C=new ai({color:6434833}),B=new ai({color:10080056});function W(O,I,$){let V=new zn,Z=new ai({color:new st().setHSL((.984+i()*.028)%1,.9,.4+i()*.085),roughness:.32,metalness:.018}),de=new Nt(A,Z),be=new Nt(g,C),Ce=new Nt(_,B);be.position.set(.06,.9,0),be.rotation.z=-.25,Ce.position.set(.63,1.22,0),Ce.scale.set(.68,.32,.28),Ce.rotation.z=.48,Ce.rotation.x=.8,V.add(de,be,Ce),V.position.copy(O),V.rotation.set(.15,r()*1.9,r()*.3),V.scale.setScalar(I===7?.216:.26),V.name="Branch "+(I+1)+" \u2022 Book "+($+1),s.add(V),a.push({group:V,body:de,i:I,j:$})}k.forEach(([O,I,$],V)=>{let Z=ht(O,I,$),de=ht(O,I+.4,$-.34),be=y[Math.max(1,Math.floor(I-1.65))],Ce=be.clone().lerp(de,.54).add(ht(r()*.65,-.27,r()*.36));o.push(Z);let ee=be.clone().lerp(Ce,.44).add(ht(V%2?-.2:.17,.18,.14*Math.sin(V)));f([be,ee,Ce,de.clone().lerp(Ce,.26).add(ht(.18,.08,-.23)),de],.225,.043,11,16);for(let te=0;te<12;te++){let xe=te*2.4,oe=.45+i()*.61,ge=de.clone().add(ht(Math.cos(xe)*oe,r()*.86+.13,Math.sin(xe)*.63-.48)),he=te%3?de:Ce;f([he,he.clone().lerp(ge,.6).add(ht(.14*r(),.25,.12)),ge],.048,.009,5,5),m(ge,.75+i()*.5,39)}for(let te=0;te<n[V];te++){let xe=Z.clone().add(ht(n[V]>2?(te%3-1)*.61:(te-(n[V]-1)/2)*.71,n[V]>2?.23-Math.floor(te/3)*.64+Math.sin(te*3.7)*.11:r()*.27,.96+i()*.12));f([de,xe.clone().add(ht(.05,.49,-.24)),xe.clone().add(ht(.035,.3,0))],.041,.013,5,5),W(xe,V,te)}let q=t;for(let te of a.filter(xe=>xe.i===V)){let oe=te.group.position.clone().add(ht(.035,.32,-.03));for(let ge of[-1,1]){let he=oe.clone().add(ht(ge*.24,.13+i()*.13,-.08));f([oe,oe.clone().lerp(he,.5).add(ht(0,.036,0)),he],.013,.004,4,3),m(he,.36,e?4:6)}}t=q,v("Bough "+(V+1))});for(let O=0;O<14;O++){let I=O*2.4,$=2.65+i()*3.56,V=ht(Math.cos(I)*3,$,-1.9+Math.sin(I)),Z=y[Math.floor($-1)];f([Z,Z.clone().lerp(V,.55).add(ht(0,-.25,0)),V],.15,.023),m(V,1.4,120)}for(let O=0;O<80;O++){let I=i()*6.28,$=i()*2;m(ht(Math.sin(I)*$,.01,Math.cos(I)*$),.24,8)}for(let O=0;O<600;O++){let I=O*2.39996,$=Math.sqrt(i())*2.28,V=Math.cos(I)*$,Z=Math.sin(I)*$,de=.27*Math.sqrt(1-($/2.33)**2)-.215,be=new st().setHSL(.215+r()*.105,.45,.12+i()*.18);for(let Ce=0;Ce<4;Ce++){let ee=c.length/3,q=r()*.15,te=r()*.15;x(ht(V-.018,de,Z),be),x(ht(V+.018,de,Z+.015),be),x(ht(V+q,de+.055+i()*.135,Z+te),be.clone().multiplyScalar(1.8),.45),u.push(ee,ee+1,ee+2)}}v("Back canopy and ground cover");for(let O=0;O<31;O++){let I=(O%2?-1:1)*(.58+i()*2.45),$=2.72+i()*3.4,V=i()*1.65-.25,Z=ht(I*.51,$-.52,V*.65),de=ht(I,$,V);f([y[2+Math.floor(($-2.7)*.68)],Z,de.clone().add(ht(-.27,.05,-.2)),de],.086,.014,6,8);for(let be=0;be<3;be++)m(de.clone().add(ht(r()*.68,r()*.38,r()*.78)),.72,25)}v("Young shoots");let F=new Nt(new Ur(1,48,16),new ai({color:2373919,roughness:1}));F.scale.set(2.33,.27,2.33),F.position.y=-.21,F.name="Moss",s.add(F);for(let O of s.children){let I=O.geometry?.attributes.position,$=O.geometry?.attributes.flex;if(!$)continue;let V=O.geometry.index.array,Z=[];for(let de=0;de<V.length;de+=3){let be=V[de],Ce=V[de+1],ee=V[de+2];if($.getX(be)>0){let q=(I.getX(be)+I.getX(Ce)+I.getX(ee))/3,te=(I.getY(be)+I.getY(Ce)+I.getY(ee))/3,xe=(I.getZ(be)+I.getZ(Ce)+I.getZ(ee))/3;if(a.some(oe=>{let ge=oe.group.position;return xe>ge.z-.05&&Math.abs(q-ge.x)<.34&&(q-ge.x)**2+(te-ge.y-(xe-ge.z)*.115)**2<.108}))continue}Z.push(be,Ce,ee)}O.geometry.setIndex(Z)}let Y=new Float32Array(20736);function K(O,I,$){let V=Math.floor((O+I*.51+6)*8),Z=Math.floor(($-I*.6+10)*8);return V+144*Z}return s.children.filter(O=>O.geometry?.attributes.flex).forEach(O=>{let{position:I,color:$,flex:V}=O.geometry.attributes;for(let Z=0;Z<I.count;Z++){let de=I.getX(Z),be=I.getY(Z),Ce=I.getZ(Z),ee=K(de,be,Ce);V.getX(Z)>.45&&(Y[ee]=Math.max(Y[ee],be))}}),s.children.filter(O=>O.geometry?.attributes.flex).forEach(O=>{let{position:I,color:$,flex:V}=O.geometry.attributes;for(let Z=0;Z<I.count;Z++){let de=I.getX(Z),be=I.getY(Z),Ce=I.getZ(Z),ee=K(de,be,Ce),q=1;for(let te of[0,1,-1,144,-144])q-=Math.min(.114,Math.max(0,(Y[ee+te]-be-.12)*.088));V.getX(Z)||(q*=.76+.1*Math.sin(de*76+Math.sin(be*3)+Ce*54)),$.setXYZ(Z,$.getX(Z)*q,$.getY(Z)*q,$.getZ(Z)*q)}}),{root:s,fruit:a,anchors:o}}function Zf(n,e,t,i){let r=new Ll({alpha:!0,antialias:!0,powerPreference:"low-power"}),s=r.domElement;s.setAttribute("aria-label","3D apple tree. Drag sideways to turn it. Choose a book using an apple or the branch list."),n.prepend(s);let a=matchMedia("(max-width:820px)"),o=new ys,l=new Yi(-6,6,5,-5,.1,100);l.position.set(0,6.5,22),l.lookAt(0,3.95,0);let{root:c,fruit:d,anchors:u}=Yf(e.map(b=>b.books.length),a.matches);c.getObjectByName("Moss").visible=!1,o.add(c,new Fs(16774876,8807241,1.02));function h(b,N,ne,w,U){let j=new Bs(w,U);j.position.set(b,N,ne),o.add(j)}h(-5,10,6,16772555,2.12),h(4,6,-5,16768905,2.35),h(3,2,3,13757183,.52);let p={value:0},x=new ie(0,1,0),v=document.createElement("canvas");v.width=512,v.height=256;let f=v.getContext("2d"),m=462,y=()=>(m=1664525*m+1013904223>>>0)/4294967296;f.fillStyle="#fff4dd",f.fillRect(0,0,512,256);for(let b=0;b<540;b++){let N=y()*512,ne=y()*256;f.fillStyle=y()<.5?"#87362632":"#ffd76c31",f.beginPath(),f.ellipse(N,ne,y()*4,y()*70,.055,0,2*Math.PI),f.fill()}for(let b=0;b<2300;b++)f.fillStyle=y()<.7?"#fffbd699":"#76372b73",f.fillRect(y()*512,y()*256,1.5,1.2);let k=new Cs(v);k.colorSpace=jt;for(let b of d)b.body.material.map=k,b.body.material.roughness=.26,b.body.material.onBeforeCompile=N=>{N.fragmentShader=N.fragmentShader.replace("#include <map_fragment>",`
    #include <map_fragment>
    float fleck=smoothstep(.89,1.,texture2D(map,vMapUv).g);
    diffuseColor.rgb+=vec3(.045,.031,.011)*fleck;
   `)};let A=new Nt(new $i(6.45,5.6),new cn({transparent:!0,depthWrite:!1,side:nn,vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"varying vec2 v;void main(){gl_FragColor=vec4(.012,.022,.008,.89*(1.-smoothstep(.07,.5,length(v-.5))));}"}));A.rotation.x=-Math.PI*.5,A.position.y=-.024,c.add(A);let M=new Gt,S=[];for(let b=0;b<82;b++)S.push(5.9*Math.sin(b*8.1),.35+8*(b*.618%1),-2.4+4*Math.cos(b*12.7));M.setAttribute("position",new St(S,3));let g=new ks(M,new cn({uniforms:{time:p},transparent:!0,depthWrite:!1,blending:Hs,vertexShader:`uniform float time;varying float fade;
  void main(){vec3 p=position;float phase=time*.52+position.x*5.;
   p.xy+=vec2(sin(phase),cos(phase*.65))*.26;
   fade=.18+.17*sin(phase+position.y);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=2.8+2.*sin(phase);}`,fragmentShader:"varying float fade;void main(){gl_FragColor=vec4(1.,.85,.5,fade*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}"}));o.add(g);let _=new zs,L=new it,C=e.map((b,N)=>{let ne=document.createElement("button");return ne.hidden=!0,ne.className="ko-dot",ne.textContent=N+1,ne.title=b.t,ne.setAttribute("aria-label",b.t),ne.style.setProperty("--h",b.h),ne.onclick=()=>t(N),n.append(ne),ne}),B=NaN,W=1,F,Y,K=-1,O=0,I=1,$,V=0,Z=0,de=0,be=matchMedia("(prefers-reduced-motion:reduce)");function Ce(b){let N=b.clone().applyMatrix4(c.matrixWorld).project(l);return[(N.x+1)*F/2,(1-N.y)*Y/2]}c.children[0].material.onBeforeCompile=b=>{b.uniforms.koTime=p,b.fragmentShader=`varying vec2 blade; varying vec3 koLocal;
`+b.fragmentShader.replace("#include <color_fragment>",`
   #include <color_fragment>
   if(blade.y>.001){
    float edge=abs(blade.x-.5)*2.;
    float vein=1.-smoothstep(.01,.045,edge);
    float fine=abs(fract(8.*blade.y-1.65*edge)-.5);
    float contrast=1.-smoothstep(.05,.35,fwidth(blade.y)*6.);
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
    float wave=sin(koTime*1.4+position.x*1.5+position.z*.5);
    float flutter=sin(koTime*3.5+position.y*3.1+position.z*2.);
    transformed.x+=smoothstep(.5,5.,position.y)*(.028*wave+.046*flex*flutter);
    transformed.y+=flex*.037*(wave+flutter*.65);
  `)};let ee=c.children.filter(b=>b.geometry?.attributes.flex),q=new Gt;for(let b of Object.keys(ee[0].geometry.attributes)){let N=ee.map(U=>U.geometry.attributes[b]),ne=new Float32Array(N.reduce((U,j)=>U+j.array.length,0)),w=0;for(let U of N)ne.set(U.array,w),w+=U.array.length;q.setAttribute(b,new tn(ne,N[0].itemSize))}let te=new Uint32Array(ee.reduce((b,N)=>b+N.geometry.index.count,0)),xe=0,oe=0;for(let b of ee){for(let N of b.geometry.index.array)te[xe++]=N+oe;oe+=b.geometry.attributes.position.count,c.remove(b),b.geometry.dispose()}q.setIndex(new tn(te,1)),c.add(new Nt(q,ee[0].material));let ge=[0,1,2].map(b=>{let N=d[0].group.children[b],ne=N.material;if(!b){let U=ne.clone();U.color.setHex(16777215),U.onBeforeCompile=ne.onBeforeCompile,N.userData.batchMaterial=U}let w=new As(N.geometry,N.userData.batchMaterial||N.material,d.length);w.frustumCulled=!1,c.add(w);for(let U of d)U.group.visible=!1,U.group.children[b].updateMatrix();return w}),he=new vt,se=new st;function fe(){for(let b=0;b<d.length;b++){let{body:N,group:ne}=d[b];ne.updateMatrix();for(let w=0;w<3;w++)ge[w].setMatrixAt(b,he.multiplyMatrices(ne.matrix,ne.children[w].matrix));se.copy(N.material.color),se.add(N.material.emissive),K>=0&&d[b].i!==K?se.multiplyScalar(.35):b%4===1?se.g+=.068:b%4===2&&se.multiplyScalar(.8),ge[0].setColorAt(b,se)}ge[0].instanceColor.needsUpdate=!0;for(let b of ge)b.instanceMatrix.needsUpdate=!0}let pe,le,Ie=!0,_e,ke=!1,Te=0,re=0,ye=n.parentElement.querySelector("[data-op=motion]");function Q(){return!ke&&!be.matches}function ve(){ye.hidden=be.matches,ye.textContent=ke?"\u25B6":"\u2161",ye.title=ke?"Resume breeze":"Pause breeze",ye.setAttribute("aria-label",ye.title)}ve();function Ee(){let b=le?.group.position||u[K];if(!b)return[0,0,I];let N=b.clone().applyAxisAngle(x,O);return[N.x,N.y-3.95-N.z*.115,(le?2.25:1.62)*I]}function R(b=850){O=c.rotation.y+Math.atan2(Math.sin(O-c.rotation.y),Math.cos(O-c.rotation.y));let[N,ne,w]=Ee();pe={from:[Z,de,W,c.rotation.y],to:[N,ne,w,O],duration:b,start:performance.now(),arc:Math.min(.38,Math.hypot(N-Z,ne-de)*.061)},We()}function He(b){if(V=0,!F||!Y||!Ie||document.hidden||document.querySelector("#btr-reader:not([hidden])"))return;let N=re?Math.min(120,b-re):0;if(re=b,pe){let U=Q()?Math.min(1,(b-pe.start)/pe.duration):1,j=U*U*U*(10+U*(-15+6*U)),H=4*j*(1-j),[J,we,De,D]=pe.from.map((me,Me)=>Al.lerp(me,pe.to[Me],j));Z=J,de=we+.28*pe.arc*H,W=De*(1-pe.arc*H),c.rotation.y=D,U>=1&&(pe=null)}Q()&&(Te+=N*.001),p.value=Te;for(let U of d)U.baseRot??=U.group.rotation.z,U.group.rotation.z=U.baseRot+.046*Math.sin(1.42*Te+U.group.position.x*1.5+U.j*.26);l.position.x=Z,l.position.y=6.5+de,l.zoom=W,l.updateProjectionMatrix(),fe(),r.render(o,l);let ne=[c.rotation.y,l.zoom,Z,de,K].join("/");if(!pe&&B===ne&&C[0].style.transform){qe(b);return}B=ne;let w=[];u.forEach((U,j)=>{let[H,J]=Ce(U.clone().add(new ie(0,j===7?-1.08:-.73,.95))),we=K!==-1&&j!==K||H<13||H>F-13||J<13||J>Y-13||w.some(([De,D])=>Math.hypot(H-De,J-D)<29);C[j].hidden=we,we||(w.push([H,J]),C[j].style.transform="translate(-50%,-50%) translate("+H+"px,"+J+"px)")}),pe?We():qe(b)}function qe(b){if(!Q())return;let N=a.matches?66:43,ne=performance.now()-b;_e=setTimeout(We,Math.max(8,N-ne-12,Math.min(210,ne*.8)))}function We(){clearTimeout(_e),V||(V=requestAnimationFrame(He))}new IntersectionObserver(([b])=>{Ie=b.isIntersecting,Ie&&We()},{rootMargin:"12px"}).observe(n),document.addEventListener("visibilitychange",We),document.addEventListener("ko-wake",We),be.onchange=()=>{ve(),We()};function Se(){if(B=NaN,F=n.clientWidth,Y=n.clientHeight,!F||!Y)return;let b=Math.min(a.matches?1.35:1.65,devicePixelRatio,Math.sqrt((a.matches?34e4:12e5)/(F*Y)));r.setDrawingBufferSize(F,Y,b);let N=Math.max(10.15,10.95*Y/F);l.top=N/2,l.bottom=-l.top,l.right=N*F/Y/2,l.left=-l.right,We()}new ResizeObserver(Se).observe(n),Se();function at(b){let N=s.getBoundingClientRect(),ne=b.clientX-N.left,w=b.clientY-N.top;L.set(ne/F*2-1,1-w/Y*2),_.setFromCamera(L,l);let U=_.intersectObject(ge[0],!1)[0];if(U)return d[U.instanceId];let j,H=b.pointerType==="touch"?19:10;for(let J of d){let[we,De]=Ce(J.group.position),D=Math.hypot(ne-we,w-De);D<H&&(j=J,H=D)}return j}let Pe,Ge;function E(b){Ge=b;for(let N of d){let ne=b===N;N.body.material.emissive.setHex(ne?16737047:N.i===K?7672832:2686976),N.group.scale.setScalar((N.i===7?.216:.26)*(ne?1.2:1))}We()}return s.oncontextmenu=b=>b.preventDefault(),s.onpointerdown=b=>{if(!b.isPrimary)return;$={x:b.clientX,y:b.clientY,angle:c.rotation.y},s.setPointerCapture(b.pointerId);let N=at(b);N&&b.pointerType!=="mouse"&&(E(N),i(N.i,N.j),Pe=setTimeout(()=>{$&&($.inspect=!0)},360))},s.onpointermove=b=>{if($){Math.hypot(b.clientX-$.x,b.clientY-$.y)>7&&(clearTimeout(Pe),i(),$.moved=!0),Math.abs(b.clientX-$.x)>7&&(O=$.angle+(b.clientX-$.x)*4/F,pe=null,c.rotation.y=O,[Z,de,W]=Ee(),We());return}let N=at(b);s.style.cursor=N?"pointer":"grab",b.pointerType==="mouse"&&i(N?.i,N?.j),(N||le)!==Ge&&E(N||le)},s.onpointercancel=()=>{clearTimeout(Pe),$=null,i(),E(le)},s.onpointerleave=()=>{$||(i(),E(le))},s.onpointerup=b=>{if(!$||!b.isPrimary)return;clearTimeout(Pe),i();let{inspect:N,moved:ne}=$;if($=null,!ne){let w=at(b);w&&t(w.i,w.j,{x:b.clientX,y:b.clientY,inspect:N})}},{snapshot(){return{active:K,angle:O,zoom:I,selected:le}},restore(b){K=b.active,O=b.angle,I=b.zoom,le=b.selected,E(le),R(540)},highlight(b){C.forEach((N,ne)=>N.classList.toggle("ko-highlight",b===ne));for(let N of d)N.body.material.emissive.setHex(N.i===b?15025162:N.i===K?7672832:2293760);We()},focus(b,N){i(),C.forEach(ne=>ne.classList.remove("ko-highlight")),le=d.find(ne=>ne.i===b&&ne.j===N),B=NaN,K=b,O=b<0?0:-u[b].x*.038,I=1,E(le),R()},control(b){if(b==="motion"){ke=!ke,ve(),We();return}b==="home"?(O=0,I=1,K=-1,le=null,E()):b==="left"||b==="right"?O+=b==="left"?-.38:.38:I=Al.clamp(I*(b==="in"?1.25:.8),.72,2.75),R(b==="home"?850:390)}}}var jf=`#tree[hidden],#orchard [hidden],#orchard[hidden],#ko-view[hidden]{display:none!important}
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
`;var v1="/site/orchard/forest.webp",Zn=n=>document.querySelector(n),ci=(n,e={})=>Object.assign(document.createElement(n),e),Rt=n=>String(n).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;"),ta=(n,e)=>{try{return JSON.parse(localStorage.getItem("ko-"+n))??e}catch{return e}};function na(n,e){try{return localStorage.setItem("ko-"+n,JSON.stringify(e)),!0}catch{return!1}}var y1=new URL("./",document.baseURI),_1=n=>new URL(n,y1).href;async function w1(){let n=Zn("#tree"),e=window.koIndex||await fetch(_1("search.json")).then(w=>w.json()),t=[...n.querySelectorAll(".tree-key button")],i=e.filter(w=>w.k==="Book"),r=e.filter(w=>w.k==="Chapter"),s=t.map((w,U)=>{let j=e.find(H=>H.k==="Branch"&&H.u==="areas/"+w.dataset.branch+"/");return{...j,h:w.style.getPropertyValue("--h"),name:j.t,topics:Uu[w.dataset.branch],books:i.filter(H=>H.a===j.t)}});i.forEach(w=>{w.ch=r.filter(U=>U.u.startsWith(w.u)).sort((U,j)=>parseInt(U.u.split("/").pop())-parseInt(j.u.split("/").pop())),[w.name,w.by]=w.t.split(" \u2014 ")});let a=ta("marks",{}),o=ta("saved",[]),l=ta("last",""),c=w=>w.u.split("/")[1],d=w=>({slug:c(w),title:w.name,author:w.by,url:"/archive#read/"+c(w)}),u=w=>Zr(d(w))||o.includes(w.u);function h(w){let U=o.includes(w.u);return U&&(o=o.filter(j=>j!==w.u),na("saved",o)),(!U||Zr(d(w)))&&ga(d(w)),u(w)}let p=ci("div",{id:"ko-view"}),x=ci("section",{id:"orchard"});document.head.append(ci("style",{textContent:jf})),p.innerHTML='<button data-mode="3d">3D tree</button><button data-mode="2d">2D tree</button><button data-explore>Discover</button><button data-resume hidden>Resume</button><small>Drag to turn \xB7 Pick an apple to open a book</small>',x.innerHTML='<div id="ko-side" aria-label="Explore branches" role="region"></div><div class="ko-world"><div id="ko-stage"></div><div class="ko-tools">'+[["left","\u21B6","Rotate left"],["out","\u2212","Zoom out"],["home","Reset","Reset tree"],["in","+","Zoom in"],["right","\u21B7","Rotate right"],["motion","\u2161","Pause breeze"]].map(([w,U,j])=>'<button data-op="'+w+'" aria-label="'+j+'">'+U+"</button>").join("")+"</div></div>";let v=ci("div",{id:"ko-haven"}),f=Zn("#main .hero");n.before(v),v.append(f,p,x),document.head.append(ci("style",{textContent:Fu.replaceAll("#archive-market","body.ko-library")})),document.body.classList.add("ko-library"),document.body.style.setProperty("--ko-forest","url("+v1+")");let m=Zn(".kt-bar .nav");m.innerHTML=["Tree","Library","Search","My library"].map((w,U)=>'<a href="#'+["tree","library","search","projects"][U]+'" data-page="'+U+'">'+w+"</a>").join("");let y=[...m.children],k=m.cloneNode(!0);k.className="ko-dock",k.setAttribute("aria-label","Library navigation"),document.body.append(k);let A=0,M,S=!0,g="",_=["tree","library","search","projects"];function L(w){if(S||!M)return;let U="#"+w;U!==location.hash&&(history.pushState({browse:!0},"",new URL(U,location.href).href),g=U)}function C(){if(location.hash.startsWith("#read/")||g===location.hash&&M)return;S=!0;let[w,U,j]=location.hash.slice(1).split("/"),H=s.findIndex(J=>J.u==="areas/"+U+"/");H>=0?(B(0),We(H),s[H].topics[Number(j)]&&Se(Number(j)),w==="library"&&W(1)):w==="discover"?(B(2,0),M.show("Discover")):(w==="library"&&(_e=-1,pe=null),W(Math.max(0,_.indexOf(w)))),g=location.hash,S=!1}function B(w,U=w){A=w,v.hidden=w!==0,n.hidden=w!==0||ke!=="2d",I.hidden=w!==1,M.root.hidden=w<2;for(let j of[...y,...k.children])+j.dataset.page===U?j.setAttribute("aria-current","page"):j.removeAttribute("aria-current");w||document.dispatchEvent(new Event("ko-wake"))}function W(w){B(w),w!==1&&L(_[w]),w===0&&(He(),ve(ke)),w===1&&(pe?pe.shelf():_e>=0&&!s[_e].books.length?te(_e,[...new Set(s[_e].topics.flatMap(U=>U.refs.map(j=>j[0])))]):te(_e)),w===2&&M.search(),w===3&&M.show("Projects"),window.scrollTo({top:0,behavior:"instant"})}for(let w of[m,k])w.onclick=U=>{let j=U.target.closest("[data-page]");j&&(U.preventDefault(),W(+j.dataset.page))};let F=ci("button",{className:"ko-cont",hidden:!0});x.after(F),F.onclick=()=>p.querySelector("[data-resume]").click();let Y=p.querySelector("small"),K=Zn(".foot"),O=Zn(".kt-bar .brand");O&&(O.lastChild.textContent="Break Thy Rule",O.href="https://breakthyrule.com/"),document.querySelectorAll('template[id^="kt-br-"]').forEach(w=>{for(let U of w.content.querySelectorAll(".eyebrow,.muted"))U.children.length||(U.textContent=U.textContent.replace(/(\d+) read/g,"$1 available").replace("Waiting next \xB7 water one to vote","Reading queue"))}),document.querySelectorAll("#hook, #tvn, .spark-of-day, #areas, .adult-toggle, #adultNote, #whatsnew, .hero .lede, .figures li:nth-child(3)").forEach(w=>w.remove());let I=Zn("#ko-catalog")||ci("section",{id:"ko-catalog"});I.isConnected||Zn("#main>section:last-of-type").replaceWith(I);let $=window.showroomBooks||[],V={desk:"desk-1b7186f9eb",tablet:"tablet-5e8a0f8591",large:"large-a76104af52",phone:"phone-330a29dcda"};I.innerHTML=`<div class="ko-catalog-head"><h2>Library</h2><div class="ko-actions"><button data-layout="case" aria-pressed="true">Bookcase</button><button data-layout="list" aria-pressed="false">List</button></div></div>
 <div class="ko-context"></div>
 <button class="ko-current" hidden></button>
 <input type="search" aria-label="Search titles, authors, subjects and chapter headings" placeholder="Title, author, subject or chapter heading">
 <div class="ko-summary"><span role="status"></span><a href="/archive.html#read">Archive \u2197</a></div>
 <div class="ko-case"><img alt="" loading="lazy"><div class="ko-bindings"></div></div><div class="grid" hidden></div>`;let Z=I.querySelector("input"),de=I.querySelector(".ko-case"),be=I.querySelector(".grid"),Ce=[...$.map((w,U)=>({key:"pdf-"+U,title:w.title,by:w.author,area:w.tag,pdf:w.url})),...i.map((w,U)=>({key:w.u.split("/")[1],title:w.name,by:w.by,area:w.a,i:U}))];function ee(w,U,j=""){let H=Rt(w.title+" \u2014 "+w.by+(w.pdf?" \xB7 PDF \u2197":"")),J=w.pdf?"a":"button";return"<"+J+(w.pdf?' target="_blank" rel="noopener" href="'+Rt(w.pdf)+'"':' type="button" data-ref="'+w.i+'"')+' aria-label="'+H+'" title="'+H+'" '+j+">"+U+"</"+J+">"}let q=null;function te(w,U,j){L(w<0?"library":"library/"+s[w].u.split("/")[1]+(pe?"/"+pe.k:"")),q=U||(w>=0?s[w].books.map(c):null),q?.length||(q=null);let H=I.querySelector(".ko-context");H.innerHTML=q?"<button data-return>\u2190 "+Rt(j||s[w].name)+"</button><button data-clear>All titles</button>":"",I.classList.toggle("filtered",!!q),Z.value="",he(!1)}let xe;function oe(){let w=ah().name;xe!==w&&(xe=w,de.querySelector("img").src=window.koShelf?.[xe]||"/images/bookcase/"+V[xe]+".webp",de.querySelector(".ko-bindings").innerHTML=Ce.map(U=>{let j=oh[xe][U.key];if(!j)return"";let[H,J,we,De]=j;return ee(U,"",'data-key="'+U.key+'" style="left:'+H+"%;top:"+J+"%;width:"+we+"%;height:"+De+'%"')}).join(""))}oe(),addEventListener("resize",oe);function ge(){let w=Z.value.toLowerCase().trim().split(/\s+/).filter(Boolean),U=H=>w.every(J=>H.toLowerCase().includes(J)),j=[];for(let H of Ce.slice().sort((J,we)=>J.title.localeCompare(we.title))){if(q&&!q.includes(H.key))continue;let J=[H.title,H.by,H.area,H.pdf?"PDF":""].join(" ");U(J)?j.push(ee(H,"<b>"+Rt(H.title)+"</b><small>"+Rt(H.by)+" \xB7 "+Rt(H.area)+(H.pdf?" \xB7 PDF \u2197":"")+"</small>",'class="ko-result"')):H.pdf||i[H.i].ch.forEach((we,De)=>{let D=we.t.split(" \u2014 ")[0];U(J+" "+D)&&j.push('<button class="ko-result" data-ref="'+H.i+'" data-chapter="'+De+'"><b>'+Rt(D)+"</b><small>"+Rt(H.title)+" \xB7 "+Rt(H.by)+"</small></button>")})}be.innerHTML=j.join("");for(let H of de.querySelectorAll("[data-key]")){let J=q&&!q.includes(H.dataset.key);H.classList.toggle("ko-dim",!!J),H.inert=!!J}q&&de.hidden===!1&&(be.hidden=!1),I.querySelector("[role=status]").textContent=w.length?j.length?j.length+" result"+(j.length===1?"":"s"):"No matches in titles, authors, subjects or chapter headings.":q?q.length+" matching titles":i.length+" books \xB7 "+$.length+" PDFs"}function he(w){de.hidden=w,be.hidden=!w;for(let U of I.querySelectorAll("[data-layout]"))U.setAttribute("aria-pressed",String(w===(U.dataset.layout==="list")));ge()}Z.oninput=()=>he(!!Z.value.trim()),I.onclick=w=>{if(w.target.closest("[data-clear]")){te(-1);return}if(w.target.closest("[data-return]")){pe?Se(pe.k):(B(0),We(_e));return}let U=w.target.closest("[data-layout]");if(U){U.dataset.layout==="case"&&(Z.value=""),he(U.dataset.layout==="list");return}let j=w.target.closest("[data-ref]");j&&Ge(i[+j.dataset.ref],j.dataset.chapter==null?null:+j.dataset.chapter)},he(!1),n.addEventListener("click",w=>{let U=w.target.closest(".fruit,.limb-link,.tree-key button");if(!U||w.ctrlKey||w.metaKey)return;let j=i.find(J=>c(J)===U.dataset.id),H=t.findIndex(J=>J.dataset.branch===U.dataset.branch);!j&&H<0||(w.preventDefault(),w.stopPropagation(),j?Ge(j):We(H))},!0),K&&(K.innerHTML='<a href="/archive.html#read">Archive</a> \xB7 <a href="timeline.html">Timeline</a> \xB7 <span>Transcribed editions may contain OCR errors.</span>'),document.querySelectorAll(".tree .blabel,.tree .bcount,.tree-key button").forEach(w=>{for(let U of w.childNodes)U.nodeType===3&&(U.textContent=U.textContent.replace(/(\d+) read/g,"$1 available"))}),x.querySelector(".ko-world").prepend(Y);let se=ci("div",{id:"ko-preview",hidden:!0});x.querySelector(".ko-world").append(se);function fe(w,U){if(se.hidden=w===void 0,se.hidden)return;let j=s[w].books[U];se.innerHTML="<small>"+Rt(s[w].name)+"</small><strong>"+Rt(j.name)+"</strong><span>"+Rt(j.by)+"</span>"}let pe=null,le=null,Ie,_e=-1,ke="3d",Te=null,re=Zn("#ko-side"),ye=()=>matchMedia("(max-width:820px)").matches;function Q(){let w=i.find(j=>j.u===l);p.querySelector("[data-resume]").hidden=F.hidden=!w;let U=I.querySelector(".ko-current");U.hidden=!w,w&&(U.innerHTML="<span>Continue reading</span><b>"+Rt(w.name)+"</b><span>Chapter "+((a[w.u]?.n||0)+1)+" \u2192</span>",U.onclick=F.onclick),w&&(F.innerHTML="<span>Last opened</span><b>"+Rt(w.name)+"</b><small>Chapter "+((a[w.u]?.n||0)+1)+" \u2192</small>")}function ve(w){ke=w,x.hidden=!1,n.hidden=w==="3d",x.classList.toggle("flat",w==="2d"),w==="2d"?x.before(n):v.after(n),p.querySelectorAll("[data-mode]").forEach(U=>U.setAttribute("aria-pressed",U.dataset.mode===w)),v.classList.toggle("flat",w==="2d"),Y.textContent=matchMedia("(pointer:coarse)").matches?"Tap for book \xB7 Hold for details \xB7 Drag to rotate":"Apples open books \xB7 Numbers select branches",na("mode",w)}function Ee(){re.scrollTop=0;let w=matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth";ye()||ke==="2d"?window.scrollTo({top:0,behavior:"instant"}):(p.getBoundingClientRect().top<0||re.getBoundingClientRect().bottom>innerHeight)&&p.scrollIntoView({block:"start",behavior:w})}let R=w=>"<button data-back>\u2190 "+w+"</button>";function He(){L("tree"),n.hidden=ke!=="2d",pe=null,_e=-1,Te=null,Ie?.focus(-1),x.removeAttribute("data-detail"),re.innerHTML='<div class="ko-head">Subjects <span>65 topics</span></div><div class="ko-grid">'+s.map((w,U)=>'<button class="ko-row" data-i="'+U+'"><span class="ko-number" style="--h:'+w.h+'">'+(U+1)+"</span>"+Rt(w.name)+'<small aria-hidden="true">\u203A</small></button>').join("")+"</div>",re.scrollTop=0;for(let w of re.querySelectorAll("[data-i]"))w.onpointerenter=()=>Ie?.highlight(+w.dataset.i),w.onpointerleave=()=>Ie?.highlight(-1),w.onfocus=w.onpointerenter,w.onblur=w.onpointerleave}let qe=w=>'<button class="ko-book" data-book="'+i.indexOf(w)+'"><span aria-hidden="true" class="ko-jacket" style="--cover:'+(i.indexOf(w)*53+138)%360+'">\u2766</span>'+Rt(w.name)+"<small>"+Rt(w.by)+"</small><small>"+(a[w.u]?"Resume \xB7 Chapter "+(a[w.u].n+1):w.ch.length+" chapters")+(u(w)?" \xB7 Saved":"")+"</small></button>";function We(w,U,j){let H=s[w];if(U!==void 0){if(j?.inspect){N(H.books[U]);return}let J=Ie.snapshot(),we=Te,De=_e,D=scrollY;return Te=H.books[U],Ie.focus(w,U),le=()=>{Te=we,_e=De,Ie.restore(J),window.scrollTo({top:D,behavior:"instant"})},E(j)}L("subject/"+H.u.split("/")[1]),pe=null,_e=w,Te=null,Ie?.focus(w),n.hidden=!0,x.dataset.detail="",re.innerHTML=R("All subjects")+"<h2>"+Rt(H.t)+'</h2><div class="ko-topics">'+H.topics.map((J,we)=>'<button data-topic="'+we+'">'+Rt(J.name)+"<span>\u203A</span></button>").join("")+"</div>"+(H.books.length?'<button class="ko-shelf-link" data-related>On the shelf \xB7 '+H.books.length+" \u2197</button>"+H.books.map(qe).join(""):'<button class="ko-shelf-link" data-related>Related books \u2197</button>'),Ee()}function Se(w){let U=s[_e],j=U.topics[w],H=[...new Set(j.refs.map(we=>we[0]))],J=j.name==="World's Fairs"?$.find(we=>we.file.includes("worlds-fairs")):null;J&&H.unshift("pdf-"+$.indexOf(J)),L("subject/"+U.u.split("/")[1]+"/"+w),pe={...j,k:w,pdf:J,subject:U.name,back:()=>{B(0),We(_e)},shelf:()=>{B(1),te(_e,H,j.name),window.scrollTo(0,0)}},B(2,0),M.topic(pe),window.scrollTo(0,0)}let at=ta("pins",{});function Pe(){let w=0;for(let U of i){let j=gn(U.u.split("/")[1]);j?.c>=0&&(a[U.u]={n:j.c,b:j.b},j.at>w&&(w=j.at,l=U.u))}l&&(na("last",l),na("marks",a)),Q()}function Ge(w,U=null,j=0){let H=w.u.split("/")[1],J=gn(H);return hr(H,U??J?.c??a[w.u]?.n??0,U==null?J?.b||0:j,{resumePage:U==null})}function E(w){if(Ge(Te),w&&!matchMedia("(prefers-reduced-motion: reduce)").matches){let U=Zn("#btr-reader");U&&U.animate([{opacity:0,transform:"scale(.55)",transformOrigin:w.x+"px "+w.y+"px"},{opacity:1,transform:"scale(1)"}],{duration:380,easing:"cubic-bezier(.2,.7,.2,1)"})}}async function b(w,U=!1,j=null){let H=Te;if(!j)return Ge(H,U?null:w);let J=(await _n(H.u.split("/")[1])).chapters[w];Ge(H,w,Math.max(0,J.b.findIndex(we=>we[0]==="p"&&we[1].includes(j.text.slice(0,38)))))}document.addEventListener("btr:reader-closed",()=>{Pe(),A===3&&M.show("Projects"),le?.(),le=null,document.dispatchEvent(new Event("ko-wake"))});function N(w){Te=w,x.dataset.detail="",_e=s.findIndex(H=>H.books.includes(w)),Ie?.focus(_e,s[_e].books.indexOf(w));let U=a[w.u],j=u(w);if(re.innerHTML='<div class="ko-actions">'+R(s[_e].name)+'<button data-save aria-pressed="'+j+'">'+(j?"Saved \u2713":"Save")+"</button></div><h2>"+Rt(w.name)+"</h2><p>"+Rt(w.by)+'</p><button class="ko-primary" data-start>'+(U?"Resume chapter "+(U.n+1):"Start reading")+" \u2192</button><p>"+Rt(w.a)+'</p><a rel="noopener" target="_blank" href="'+Hu[w.u]+'">Original scan \u2197</a><div class="ko-head">'+w.ch.length+" chapters</div>"+w.ch.map((H,J)=>'<button class="ko-ch" data-ch="'+J+'">'+(U?.n===J?"\u25C6 ":"")+Rt(H.t.split(" \u2014 ")[0])+"</button>").join(""),at[w.u]?.length){let H=ci("div",{innerHTML:'<div class="ko-head">Marked passages</div>'+at[w.u].map(({n:J,text:we},De)=>'<button class="ko-ch" data-pin="'+De+'"><small>Chapter '+(J+1)+"</small><br>"+Rt(we)+"\u2026</button>").join("")});re.querySelector("[data-start]").after(H)}Ee()}p.onclick=w=>{let U=w.target.closest("button");U&&(U.dataset.mode&&(He(),ve(U.dataset.mode)),U.hasAttribute("data-explore")&&(L("discover"),B(2,0),M.show("Discover"),window.scrollTo(0,0)),U.hasAttribute("data-resume")&&Ge(i.find(j=>j.u===l)))},x.onclick=w=>{let U=w.target.closest("button");if(!U)return;let j=U.dataset;if(j.op)j.op==="home"?He():Ie?.control(j.op);else if(j.i!=null)We(+j.i);else if(j.book!=null)N(i[+j.book]);else if(j.topic!=null)Se(+j.topic);else if("related"in j){let H=s[_e];B(1),te(_e,H.books.length?null:[...new Set(H.topics.flatMap(J=>J.refs.map(we=>we[0])))]),window.scrollTo(0,0)}else if("back"in j)Te?We(_e):(He(),Ee());else if("save"in j){let H=h(Te),J=na("saved",o);U.setAttribute("aria-pressed",H),U.textContent=H?J?"Saved \u2713":"Saved this session":"Save"}else if(j.pin!=null){let H=at[Te.u][+j.pin];b(H.n,!1,H)}else j.ch!=null?b(+j.ch):"start"in j&&b(a[Te.u]?.n||0,!0)};try{Ie=Zf(Zn("#ko-stage"),s,We,fe)}catch(w){console.warn("3D unavailable",w),x.querySelector(".ko-world").hidden=!0,x.style.display="block",p.querySelector('[data-mode="3d"]').textContent="List"}He(),Pe(),ve(Ie?ta("mode","3d"):"2d"),M=Vu(I,{home:()=>W(0),projects:()=>W(3),favorite:w=>u(i.find(U=>c(U)===w.slug)),star:w=>h(i.find(U=>c(U)===w.slug)),personal:()=>i.filter(w=>u(w)||gn(c(w))).sort((w,U)=>(gn(c(U))?.at||0)-(gn(c(w))?.at||0)).map(w=>({name:w.name,by:w.by,chapter:gn(c(w))?.c,saved:u(w),open:()=>Ge(w),star:()=>h(w)}))}),g=null,location.hash.startsWith("#read/")?(W(0),S=!1):C(),addEventListener("popstate",C),Ca();let ne=new URLSearchParams(location.search).get("read");if(ne){let w=i.find(U=>U.u.split("/")[1]===ne.split("/")[0]);if(w){ve("3d"),N(w);let U=w.ch.findIndex(j=>j.u==="books/"+ne);b(U<0?a[w.u]?.n||0:U,U<0)}}}w1().catch(console.error);})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
