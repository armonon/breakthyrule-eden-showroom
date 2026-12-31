// A player who knows only what the game shows: the side and loudness of a rustle, paper seen in the torch, the card.
window.PLAY=(limit)=>new Promise(done=>{
 const W=openWorld,A=W.apple,C=A.city,P=W.pos,log=[],T0=performance.now(),wr=a=>a-Math.round(a/6.28318)*6.28318;let yaw=3.14,heard=null,goal=null,path=[],visited=[],last=T0,think=0,state='wander',found=0,at0=T0,dist=0,why='',sweep=0,seenSheet=null,lastLoud=0,noises=0;
 const orig=W.hollow.sound.rustle;W.hollow.sound.rustle=o=>{noises++;if((o.gain||0)>.07&&!A.clue().flying)heard={pan:o.pan||0,gain:o.gain,t:performance.now()};orig(o);};
 const los=(x,z)=>{for(const w of W.garden.district.walls){if((w[4]??9)<1.4)continue;let t0=0,t1=1,hit=true;for(const [p,d,c,s] of [[P.x,x-P.x,w[0],w[2]/2],[P.z,z-P.z,w[1],w[3]/2]]){if(Math.abs(d)<1e-6){if(Math.abs(p-c)>s){hit=false;break;}continue;}let a=(c-s-p)/d,b=(c+s-p)/d;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1){hit=false;break;}}if(hit&&t1>0&&t0<.97)return false;}return true;};
 const sees=(x,z,r,w)=>Math.hypot(x-P.x,z-P.z)<r&&Math.abs(wr(Math.atan2(x-P.x,z-P.z)-yaw))<w&&los(x,z);
 const go=(x,z,w)=>{for(let k=0;k<9;k++){const r=C.route(P.x,P.z,x+(k?Math.sin(k*.785)*2:0),z+(k?Math.cos(k*.785)*2:0));if(r&&r.length>1){path=r.map(q=>({x:q.x,z:q.z}));goal={x,z};why=w;return true;}}return false;};
 const dirGo=(a,d,w)=>{for(const e of [0,.4,-.4,.9,-.9,1.5,-1.5])for(const m of [1,.6])if(go(P.x+Math.sin(a+e)*d*m,P.z+Math.cos(a+e)*d*m,w))return true;return false;};
 const tick=()=>{const n=performance.now(),dt=Math.min(.1,(n-last)/1000);last=n;const held=C.held();
  if(held>found){found=held;log.push([+((n-at0)/1000).toFixed(0),+dist.toFixed(0),why]);at0=n;dist=0;path=[];state='wander';heard=null;}
  if(n-T0>limit*1000||found>=4){W.hollow.sound.rustle=orig;return done({found,each:log,open:+((n-at0)/1000).toFixed(0),noises,why,near:+A.clue().d.toFixed(0),pos:[P.x,P.z].map(v=>+v.toFixed(0))});}
  if(path.length){const q=path[0],dx=q.x-P.x,dz=q.z-P.z,d=Math.hypot(dx,dz);if(d<.5)path.shift();else{const a=Math.atan2(dx,dz),t=wr(a-yaw);yaw+=Math.max(-dt*2.6,Math.min(dt*2.6,t));if(Math.abs(t)<.9){const m=Math.min(d,3.4*dt);P.x+=dx/d*m;P.z+=dz/d*m;dist+=m;}}}else yaw+=dt*1.3;
  if(!window.JAM||Math.hypot(P.x-JAM.x,P.z-JAM.z)>.8)window.JAM={x:P.x,z:P.z,t:n};else if(n-JAM.t>1600&&path.length){JAM.t=n;const a=Math.random()*6.28;path=[];dirGo(a,5,'round it');}
  W.turn(yaw+Math.sin(n/700)*.25,-.08);
  if(n>think){think=n+250;visited.push([P.x,P.z]);if(visited.length>400)visited.shift();
   const pg=C.pageSpots().find(q=>sees(q[0],q[2],11,.45)),cl=A.clue(),card=document.body.innerText;
   if(pg){if(why!=='saw page')go(pg[0],pg[2],'saw page');}
   else if(/very close/i.test(card)){// it is here: look round, then walk to the side it rustled from
    if(heard&&n-heard.t<400){const p=Math.max(-1,Math.min(1,heard.pan)),front=heard.gain>=lastLoud-.02;const s=Math.asin(p);dirGo(yaw-(front?s:Math.PI-s),6,'very close');lastLoud=heard.gain;heard=null;}else if(!path.length&&n>sweep){sweep=n+2600;dirGo(Math.random()*6.28,6,'very close');}}
   else if(cl.flying&&sees(cl.sheet[0],cl.sheet[2],24,.85)){const o=seenSheet;seenSheet=cl.sheet;seenSheet.a=o&&Math.hypot(o[0]-cl.sheet[0],o[2]-cl.sheet[2])>.3?Math.atan2(cl.sheet[0]-o[0],cl.sheet[2]-o[2]):o?.a??Math.atan2(cl.sheet[0]-P.x,cl.sheet[2]-P.z);go(cl.sheet[0],cl.sheet[2],'sheet');}
   else if(heard&&n-heard.t<400){const p=Math.max(-1,Math.min(1,heard.pan)),front=heard.gain>=lastLoud-.02,s=Math.asin(p);dirGo(yaw-(front?s:Math.PI-s),9,'heard');lastLoud=heard.gain;heard=null;}
   else if(!path.length){if(seenSheet){const a=seenSheet.a;seenSheet=null;if(dirGo(a,14,'sheet'))return void requestAnimationFrame(tick);}
    let best=null,bs=-1;for(let i=0;i<14;i++){const a=Math.random()*6.28,x=P.x+Math.sin(a)*22,z=P.z+Math.cos(a)*22;if(x<-100||x>124||z<-172||z>-16)continue;const m=Math.min(40,...visited.map(v=>Math.hypot(v[0]-x,v[1]-z)));if(m>bs){bs=m;best=[x,z];}}if(best)go(best[0],best[1],'wander');}
  }requestAnimationFrame(tick);};tick();});
