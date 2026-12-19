'use strict';
/*
 * Speed lines: thin streaks at the edge of the screen that come in at a flat-out sprint, a slide, a dive or a long
 * fall, and stay out of the middle where you aim. One canvas, redrawn only while the lines are showing; app.js feeds
 * it 0..1 (speed and momentum) and switches it off with reduced motion, camera effects or speed FOV turned off.
 * pulse(k) adds a short burst on top (jump assist bending a jump, from app.js); it fades in about a third of a second.
 * createSpeedLines({host}) -> {update(level, dt), pulse(k), inspect()}
 */
(function(root){
 root.createSpeedLines=function({host=document.body}={}){
  const canvas=document.createElement('canvas');canvas.className='speed-lines';canvas.setAttribute('aria-hidden','true');
  Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'4',opacity:'0',mixBlendMode:'screen'});
  host.appendChild(canvas);
  const g=canvas.getContext('2d');let level=0,shown=0,seed=1,w=0,h=0,burst=0;
  const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const lines=Array.from({length:46},()=>({a:0,len:0,life:0,age:1,width:1}));
  function respawn(l){l.a=rnd()*Math.PI*2;l.len=.12+rnd()*.22;l.life=.12+rnd()*.18;l.age=0;l.width=.6+rnd()*1.4;l.start=.62+rnd()*.16;}
  function resize(){const r=Math.min(2,root.devicePixelRatio||1),cw=Math.round(innerWidth*r*.5),ch=Math.round(innerHeight*r*.5);if(cw!==w||ch!==h){w=canvas.width=cw;h=canvas.height=ch;}}
  return {
   update(want,dt=.016){
    burst=Math.max(0,burst-dt*3);want=Math.max(0,Math.min(1,(want||0)+burst));level+=(want-level)*(1-Math.exp(-(want>level?5:3)*dt));
    const on=level>.02;if(!on){if(shown){shown=0;canvas.style.opacity='0';g.clearRect(0,0,w,h);}return;}
    resize();g.clearRect(0,0,w,h);const cx=w/2,cy=h/2,R=Math.hypot(cx,cy);
    g.lineCap='round';
    const live=Math.round(lines.length*Math.min(1,.3+level));
    for(let i=0;i<live;i++){const l=lines[i];l.age+=dt;if(l.age>=l.life)respawn(l);
     const k=l.age/l.life,fade=Math.sin(Math.PI*k),r0=R*(l.start+k*.1),r1=r0+R*l.len*(.6+level*.6),c=Math.cos(l.a),s=Math.sin(l.a);
     g.strokeStyle=`rgba(255,255,255,${(.22*fade*level).toFixed(3)})`;g.lineWidth=l.width*(w/900+.5);
     g.beginPath();g.moveTo(cx+c*r0,cy+s*r0);g.lineTo(cx+c*r1,cy+s*r1);g.stroke();}
    shown=1;canvas.style.opacity=String(Math.min(1,level*1.4).toFixed(3));
   },
   pulse(k=.5){burst=Math.max(burst,Math.min(1,k));level=Math.max(level,burst*.8);},
   inspect:()=>({level:+level.toFixed(3),shown:!!shown,burst:+burst.toFixed(3)})
  };
 };
})(window);
