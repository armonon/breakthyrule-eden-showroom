'use strict';
// The link between the game's weapons (combat.js) and fort structures.
//
// combat.js calls two optional host hooks: onImpact(hit, dir, power, isTrue, weaponId) for every bullet and melee
// hit on the world, and onExplosion(point, radius, damage, info) for every blast (C4, frag, pipe bomb). Hand it the
// two functions from FortCombat.link() and structures take damage from the real weapons:
//
//   const fort = FortCombat.link({send, eye: () => [camera.x, camera.y, camera.z]});
//   createCombat({..., onImpact: fort.onImpact, onExplosion: fort.onExplosion});
//
// `send` takes a fort-rules.js operation (FortRules.apply alone, or the shared world's intent sender). Fort meshes
// are ordinary meshes in the scene, so combat.js's own ray test already finds them.
//
// ROCKET is everything the fort mode needs to fly and detonate one; the lab's Rocket tool uses it. combat.js also
// carries the same launcher as a weapon (id 'rocket', its own model, flight and people-sized blast); its blasts arrive
// here with info.weapon 'rocket' and make the fort rocket's hole (ROCKET.radius, ROCKET.power), not one sized from C4.
(function(root){
 // Damage to a cell per hit, by combat.js weapon id (its own `dmg` numbers: what a bullet does to a person).
 const BULLET={pistol:30,pump:11,smg:15,rifle:17,sniper:95,axe:55,fists:6};
 const ROCKET={id:'rocket',name:'JERICHO',kind:'ROCKET LAUNCHER',mag:1,interval:.7,speed:46,drop:2.2,radius:1,power:420,dmg:150,ammo:'rocket'};
 function link({send,eye=null}){
  return {
   onImpact(hit,dir,power=1,isTrue=false,weapon='rifle'){
    const p=hit&&hit.point;if(!p||!dir)return;
    let o=[p.x-dir.x*.3,p.y-dir.y*.3,p.z-dir.z*.3],d=[dir.x,dir.y,dir.z],range=.8;
    // From the shooter's eye when the host can say where that is (a shared world checks the shot starts there).
    const from=eye&&eye();
    if(from){const dx=p.x-from[0],dy=p.y-from[1],dz=p.z-from[2],l=Math.hypot(dx,dy,dz);if(l>1e-4){o=from;d=[dx/l,dy/l,dz/l];range=l+.4;}}
    send({t:'hit',o,d,dmg:(BULLET[weapon]||17)*power*(isTrue?1.5:1),range,weapon:BULLET[weapon]?weapon:'rifle'});
   },
   // combat.js blasts are sized for people (C4: 6.5 m); the hole in stone is a little over a quarter of that.
   onExplosion(p,radius=6.5,dmg=150,info=null){
    if(!p)return;
    // A rocket that struck a face goes off a little inside it, as the fort tool's does (fort-layer.js), so it holes the wall.
    if(info?.weapon==='rocket'){const d=Array.isArray(info.dir)&&info.dir.length===3?info.dir:null,k=d?.32:0;
     const op={t:'blast',c:[p.x+(d?d[0]*k:0),p.y+(d?d[1]*k:0),p.z+(d?d[2]*k:0)],r:ROCKET.radius,power:ROCKET.power,weapon:'rocket'};if(d)op.d=d.slice();send(op);return;}
    send({t:'blast',c:[p.x,p.y+.3,p.z],r:Math.max(.6,Math.min(2.4,radius*.28)),power:dmg*6,weapon:radius>=6?'c4':radius>=4?'frag':'pipe'});
   }
  };
 }
 const api={BULLET,ROCKET,link};
 root.FortCombat=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
