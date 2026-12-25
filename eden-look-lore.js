'use strict';
// The look, stage 3 (on unless ?look=off or &lore=off): lore for every other landmark of the night district. Each building is told as a
// palace kept from one of the American expositions recorded in The Daily Apple's Exposition Chronicle (the fairs PDF:
// assets/lost-eden/daily-apple/source/the-daily-apple.pdf), gathered in Eden by the Moon Exposition, the fair that
// never closed (see eden-look-shrine.js). Per landmark:
//   - a lectern at the door (which fair, what survives of it in the real city), a room card and a secret card inside
//   - a souvenir relic hidden in a corner; all thirteen complete the set (localStorage, shared with the temple)
// Cards use the Moon Temple's reader (edenLookShrine.api().register / .relic). Spots are chosen at run time: the first
// candidate clear of district.walls and on the floor, so blocks, towers and porches are never overlapped.
// Rooms to build and models to generate per landmark: docs/look/landmark-rooms.md
// Debug: window.edenLookLore.state()
(function(){
 if(/[?&]look=off\b/.test(location.search)||/[?&]lore=off\b/.test(location.search))return;
 const st={ready:false,placed:{},skipped:[],errors:[]};window.edenLookLore={state:()=>JSON.parse(JSON.stringify(st))};
 const wait=(f,ms=500)=>new Promise(ok=>{(function w(){let v=null;try{v=f();}catch{}if(v)ok(v);else setTimeout(w,ms);})();});

 // fair: the exposition each place keeps; shape: the relic's form
 const PLACES={
  observatory:{fair:'New York, 1853–54',shape:'prism',cards:[
   ['The Observatory','Raised for the Exhibition of the Industry of All Nations, New York, 1853–54. Its sister, the Crystal Palace of iron and glass on Reservoir Square, no longer stands; the square is Bryant Park now.\n\nThe city kept the tower that watched over the palace, and turned it to the sky.'],
   ['The Instrument Room','The armillary turns by itself at night. The keeper\'s log says it is not tracking stars.\n\nIt is tracking the glass palace, which the instrument insists is still up there, a little to the left of the moon.'],
   ['The Keeper\'s Last Entry','The stars return to their places. The palace returns to its place.\n\nThe visitors who were inside it do not. I have stopped looking up at the hour they went in.']],
   relic:['A Prism','A glass prism from the Crystal Palace, its edges dark with old smoke.\n\nHold it up to the moon and you see a building that is not there.']},
  playhouse:{fair:'Chicago, 1893',shape:'ticket',cards:[
   ['The Silent Playhouse','A theatre of the Midway Plaisance at the World\'s Columbian Exposition, Chicago, 1893: the mile of amusements beside the White City. Of the White City, only the old Palace of Fine Arts survives, altered, as a science museum.\n\nWhen the fair closed, the Midway\'s shows were packed into crates. This one was unpacked here, still running.'],
   ['The House','Every seat is folded down, as if just left.\n\nThe ushers\' book lists the same audience every night since 1893: the same names, the same seats, the same applause at the same moment.'],
   ['Under the Stage','The Midway barkers had a rule: never let the house empty completely, or the show stops wanting to be watched.\n\nThe Playhouse has not been empty since.']],
   relic:['A Midway Ticket','ADMIT ONE · MIDWAY PLAISANCE · 1893.\n\nNever torn. The back is stamped, very faintly, with a crescent.']},
  hotel:{fair:'Portland, 1905',shape:'key',cards:[
   ['The Hotel on the Hill','Built to lodge visitors to the Lewis and Clark Centennial Exposition, Portland, 1905, above Guild\'s Lake and its terraces lit at night. The lake was filled in later and the ground built over.\n\nThe hotel still faces the water that is no longer there.'],
   ['The Front Desk','Every key is on its hook but one.\n\nThe register for the opening night of 1905 runs to the bottom of the page and onto the desk itself, in one hand: your name, your room, no date of departure.'],
   ['The Grand Staircase','The exposition opened with crowds on a grand staircase. The hotel copied it inside, step for step.\n\nGuests who climb it at night count one more step at the top than at the bottom.']],
   relic:['A Room Key','Brass, numbered 1905, on a fob of Guild\'s Lake blue.\n\nIt opens a room on a floor the hotel does not have.']},
  gardens:{fair:'Seattle, 1909',shape:'coin',cards:[
   ['The Sunken Gardens','Laid out after the Geyser Basin of the Alaska-Yukon-Pacific Exposition, Seattle, 1909: a pool on a long view toward the mountain. In Seattle the basin became part of a university campus.\n\nHere it stayed a garden, and the water stayed still.'],
   ['The Still Water','The pool does not ripple, even in wind.\n\nLean over it and you see the garden behind you as it was in 1909: paths, urns, crowds in hats. None of the crowd has a reflection.'],
   ['The Geyser','The basin was named for a jet of water that rose at its centre on festival nights.\n\nIt still rises once a year, on the night of the Moon Exposition, and comes down somewhere else.']],
   relic:['A Fountain Coin','Thrown into the basin for luck in 1909. Dry, warm, and face down whichever way you hold it.']},
  girard:{fair:'San Diego, 1915–16',shape:'tile',cards:[
   ['The False Gate','A copy of the Spanish colonial gateways of the Panama-California Exposition, San Diego, 1915, extended into 1916, along El Prado in Balboa Park. Those buildings were meant to be temporary, and many still stand.\n\nThis gate was meant to be permanent, and leads nowhere.'],
   ['The Arcade','Shopfronts with painted goods and painted shopkeepers. Every door is a door in the plaster, not in the wall.\n\nThe builders said a fair needs one gate for the crowd and one for whatever comes the other way.'],
   ['The Other Side','Stand in the arch at midnight and look back the way you came. For a moment it is El Prado in 1915, lit for the evening, with fountains.\n\nThen it is this street again, and something has followed you through.']],
   relic:['A Tile from El Prado','A painted tile, blue and yellow, of the kind laid on the domes of Balboa Park.\n\nOn the back: GATE 2 OF 2.']},
  latheatre:{fair:'San Francisco, 1915',shape:'shard',cards:[
   ['The Palace of Mirrors','A picture palace in the manner of the Panama-Pacific International Exposition, San Francisco, 1915, whose Palace of Fine Arts stood by a lagoon. That palace was later rebuilt, largely as a copy of itself.\n\nThis one is a copy of the copy, and is full of mirrors so that it can check.'],
   ['The Hall of Mirrors','Each mirror shows the room a few seconds late.\n\nIn the oldest the delay is longer: it is still showing 1915, the lagoon, the colonnade, and a crowd that turns, all at once, to look out of the glass.'],
   ['The Lagoon','The mirrors were silvered with water from the lagoon.\n\nThat is why they ripple when no one is watching, and why the reflections sometimes come back wet.']],
   relic:['A Mirror Shard','A sliver of silvered glass. Your reflection in it is facing the other way.']},
  stjames:{fair:'Knoxville, 1910',shape:'flower',cards:[
   ['The Redwood Chapel','Raised in timber for the Appalachian Exposition, Knoxville, 1910, at Chilhowee Park. The exposition came back in 1911 and was counted as a second fair.\n\nThe chapel insists it only happened once, and that it has been 1910 ever since.'],
   ['The Nave','Redwood trusses over a wedding party of empty pews.\n\nThe register records a ceremony begun in 1910 and not yet finished. The vows stop halfway down the page, and the ink is still wet.'],
   ['The Bell','The bell rang the hours for the whole fair. Now it rings once a night, at a time no clock in the district agrees on.\n\nThe Moon Temple\'s Attendant writes the time down.']],
   relic:['A Pressed Mountain Flower','Rhododendron from the Appalachian Exposition, pressed in a hymnal. Still fragrant, and still opening.']},
  vibiana:{fair:'Philadelphia, 1876',shape:'medal',cards:[
   ['The First Cathedral','Its stone was cut in the year of the Centennial International Exhibition, Philadelphia, 1876, the first great world\'s fair in the country. Of that fair, Memorial Hall survives in West Fairmount Park.\n\nOf this cathedral, the district says it was the first building on the street, and the street was laid to reach it.'],
   ['The Choir','The hymn boards list the numbers for the last service. They match no hymnal.\n\nRead as years they are the expositions, 1853 to 1926, in order, with one blank at the end.'],
   ['The Cornerstone','Every fair laid a cornerstone with a box of the day\'s things inside. This one held a newspaper of 1876, a coin, and a ticket to an exposition not yet announced.\n\nThe Moon Exposition. No date.']],
   relic:['A Centennial Medal','Bronze, 1776–1876. The reverse should show Liberty.\n\nIt shows a crescent and an eye.']},
  methodist:{fair:'New Orleans, 1884–85',shape:'bulb',glass:true,cards:[
   ['The Campanile','Its bells were cast for the World\'s Industrial and Cotton Centennial Exposition, New Orleans, 1884–85, whose Main Building had one of the largest roofs ever raised. The fairground is Audubon Park now.\n\nThe bells came here, and so did the conservatory\'s heat.'],
   ['The Porch','Arcaded and warm, even in winter.\n\nPalms in tubs from the exposition\'s conservatory still grow here, untended, and have never needed water.'],
   ['The Tower Stair','The ringers counted the steps aloud, so the tower would know they were still on it.\n\nThe count at the top is always one higher than at the bottom. Compare the Hotel\'s staircase.']],
   relic:['A Cotton Boll in Glass','From the Cotton Centennial, sealed in a glass bulb.\n\nThe cotton inside moves as if someone were breathing on it.']},
  immanuel:{fair:'Buffalo, 1901',shape:'lamp',cards:[
   ['The High Tower','Raised in the year of the Pan-American Exposition, Buffalo, 1901, a fair remembered for its electric light. Its New York State Building survives as the Buffalo History Museum.\n\nThis tower was lit from the same kind of dynamos, and has never been switched off.'],
   ['The Tower Room','A switchboard of brass levers, each labelled with a building of the district. All are thrown to ON but one.\n\nIt reads MOON TEMPLE · CHANDELIER, and someone has tied it down with string.'],
   ['The Lamp at the Top','The keeper\'s orders: the lamp must be visible from every seat of the Moon Temple, so the guests can find their way home.\n\nThe keeper notes that no one has used it to leave.']],
   relic:['A Carbon Filament Bulb','Hand-blown, 1901. It glows when you face the Moon Temple.']},
  baptist:{fair:'Omaha, 1898',shape:'program',cards:[
   ['The Three Arches','Its arches copy a gate of the Trans-Mississippi and International Exposition, Omaha, 1898, whose Grand Court was photographed lit up at night. The same summer, fire broke out on the Midway.\n\nThe arches were the way out.'],
   ['The Grand Court','Lions at the steps and a plaza of pale stone.\n\nAt night the paving shows the outline of a long lagoon that is not there, full of the reflections of lights that are.'],
   ['The Fire','A photograph of 1898 shows the Midway burning. Count the crowd watching.\n\nIn every later print of the photograph there are fewer people watching, and more in the fire.']],
   relic:['A Scorched Programme','Trans-Mississippi Exposition, 1898: Midway attractions. The edges are burnt.\n\nThe burning has not stopped. It just goes very slowly.']},
  christian:{fair:'Nashville, 1897',shape:'shard',red:true,cards:[
   ['The Rose Window','Glazed in the year of the Tennessee Centennial and International Exposition, Nashville, 1897, whose Parthenon was built to stand for one summer. The city loved it enough to rebuild it, permanently, years later.\n\nThe Order took note: a temporary thing, if loved enough, will refuse to leave.'],
   ['The Window','The great rose has twelve petals and a centre of clear glass.\n\nAt moonrise, light through the centre falls on the floor in the shape of the Moon Temple\'s dome, and moves, slowly, toward the door.'],
   ['The Glazier\'s Note','I set the twelve signs in the petals, as the Order asked. For the centre they asked for nothing at all.\n\nSo that something could look in.']],
   relic:['A Shard of Rose Glass','Deep red, from the window\'s thirteenth petal.\n\nThe window has twelve.']},
  firstcong:{fair:'St. Louis, 1904',shape:'knob',cards:[
   ['The Organ Tower','Built for an organ in the manner of Festival Hall at the Louisiana Purchase Exposition, St. Louis, 1904. Festival Hall crowned the Cascades above the Grand Basin and held the largest organ in the world. It came down with the fair; the art museum is what survives.\n\nThe organ was moved and played on elsewhere. This tower\'s organ never moved.'],
   ['The Console','Five keyboards, every stop pulled out, the bench worn smooth.\n\nThe music on the stand is titled PAGEANT OF THE FAIRS · FINALE, and ends on a chord nobody can play with two hands.'],
   ['The Pipes','Count the pipes and you count the guests: one for every visitor who came to the expositions and did not go home.\n\nThe organ is not loud. It is crowded.']],
   relic:['An Organ Stop','Ivory, lettered VOX HUMANA. Pull it and you hear, very far off, a crowd trying to sing in tune.']},
 };
 const FINAL={title:'The Souvenirs of the Exposition',text:'Thirteen souvenirs from thirteen fairs, from New York in 1853 to San Diego in 1916.\n\nEvery one of those palaces was built of plaster and timber to stand for a single season, and most came down when the lights went out.\n\nIn Eden none of them did. The Moon Exposition was never a fair of its own. It is where the fairs went.'};

 (async()=>{try{
  const S=await wait(()=>window.breakThyRuleShowroom);
  const api=await wait(()=>window.edenLookShrine?.api?.());
  const T=window.THREE,district=S.garden().district;
  const layout=district.layout||await fetch('/night-layout.json').then(r=>r.json());
  const G=new T.Group();G.name='Look lore';district.root.add(G);
  const M=o=>new T.MeshStandardMaterial({alphaTest:1e-4,...o});
  const iron=M({color:0x1e1b18,metalness:.6,roughness:.5}),brass=M({color:0xb18a45,metalness:.85,roughness:.35});
  const gold=M({color:0xe2bd6a,metalness:.9,roughness:.25,emissive:0xffb44a,emissiveIntensity:.8}),glass=M({color:0xcfe6f0,metalness:.1,roughness:.05,emissive:0x7fb6d8,emissiveIntensity:.6}),ruby=M({color:0xb21d22,roughness:.2,emissive:0xff3020,emissiveIntensity:.7}),paper=M({color:0xe7dcc3,roughness:.8,emissive:0xffd9a0,emissiveIntensity:.12});
  // the page on a stand: a printed sheet of the fair's paper, dark ink on cream so it reads by lamplight, with the
  // card's own first lines on it
  function plaqueTex(title,fair,text=''){const W=640,H=432,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
   const wash=g.createRadialGradient(W/2,H/2,60,W/2,H/2,390);wash.addColorStop(0,'#e9dcbb');wash.addColorStop(.75,'#dccaa0');wash.addColorStop(1,'#b2966a');g.fillStyle=wash;g.fillRect(0,0,W,H);
   let q=title.length*97+7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647;
   for(let i=0;i<260;i++){g.fillStyle=`rgba(96,62,26,${.03+rnd()*.07})`;g.beginPath();g.arc(rnd()*W,rnd()*H,.6+rnd()*1.8,0,7);g.fill();}
   const ink='#2a1a10';g.strokeStyle=ink;g.lineWidth=5;g.strokeRect(20,20,W-40,H-40);g.lineWidth=1.5;g.strokeRect(29,29,W-58,H-58);
   g.fillStyle=ink;for(const [x,y] of [[29,29],[W-29,29],[29,H-29],[W-29,H-29]]){g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillRect(-8,-8,16,16);g.restore();}
   g.textAlign='center';const fit=(t,size,max,style)=>{do g.font=style+' '+size+'px Georgia';while(g.measureText(t).width>max&&--size>16);return size;};
   fit(title,54,W-110,'bold');g.fillText(title,W/2,94);g.fillStyle='#8a2418';fit(fair,27,W-160,'normal');g.fillText(fair,W/2,132);
   g.fillStyle=ink;g.fillRect(W/2-120,152,100,2);g.fillRect(W/2+20,152,100,2);g.save();g.translate(W/2,153);g.rotate(Math.PI/4);g.fillRect(-6,-6,12,12);g.restore();
   g.textAlign='left';g.font='normal 23px Georgia';const lines=[];let line='';for(const w of text.replace(/\s+/g,' ').split(' ')){if(g.measureText(line+w).width>W-120){lines.push(line.trim());line='';}line+=w+' ';}lines.push(line.trim());
   lines.slice(0,7).forEach((l,i)=>g.fillText(i===6&&lines.length>7?l.replace(/[ ,.]*\S*$/,' …'):l,58,194+i*31));
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
  // free ground: outside every wall box (with margin) and a walkable floor no higher than a step
  const walls=()=>district.walls||[];
  function free(x,z,m=.75){for(const w of walls())if((w[4]??9)>.3&&Math.abs(x-w[0])<w[2]/2+m&&Math.abs(z-w[1])<w[3]/2+m)return false;return true;}
  const floor=(x,z)=>{const f=window.GardenCharacterMotion?.ground?.(x,z,1.2);return Number.isFinite(f)?f:0;};
  function pick(s,list){for(const [lx,lz] of list){const x=s.x+lx,z=s.z+lz;if(free(x,z))return [x,floor(x,z),z];}return null;}
  // lecterns go in their own group, merged at the end: iron and brass become one draw each for all 39 stands
  // each lectern's printed face is its own texture, so its own draw: drawn only within 30 m (checked twice a second)
  const faces=[];setInterval(()=>{const p=S._player?.()?.targetPosition;if(!p)return;for(const f of faces)f.m.visible=Math.abs(p.x-f.x)<30&&Math.abs(p.z-f.z)<30;},500);
  const stands=new T.Group();stands.name='Look lore stands';G.add(stands);
  // A cast-iron column on a stepped foot, a walnut desk with a brass edge and a lip for the page, and a small brass
  // picture lamp over it (it only looks lit: the page carries its own glow, no light is added).
  const walnut=M({color:0x4b2d19,roughness:.5}),bulb=M({color:0xfff0cf,emissive:0xffc070,emissiveIntensity:2.2});
  const column=new T.LatheGeometry([[0,0],[.25,0],[.25,.035],[.2,.05],[.19,.08],[.11,.12],[.06,.2],[.045,.3],[.07,.33],[.07,.35],[.042,.38],[.036,.78],[.06,.82],[.06,.84],[.036,.87],[.05,.95],[.09,.99],[0,1]].map(p=>new T.Vector2(...p)),14);
  const box=(p,m,w,h,d,x,y,z)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o;};
  function lectern(x,y,z,face,title,fair,text){const l=new T.Group();l.position.set(x,y,z);l.rotation.y=face;stands.add(l);l.add(new T.Mesh(column,iron));
   const ring=new T.Mesh(new T.TorusGeometry(.066,.012,6,16),brass);ring.rotation.x=Math.PI/2;ring.position.y=.34;l.add(ring);
   const d=new T.Group();d.position.y=1.04;d.rotation.x=.55;l.add(d);
   box(d,walnut,.68,.035,.48,0,0,0);box(d,walnut,.3,.05,.2,0,-.035,0);
   for(const s of [-1,1])box(d,brass,.014,.022,.48,s*.34,.014,0);box(d,brass,.694,.022,.014,0,.014,-.24);box(d,brass,.694,.05,.018,0,.02,.244);
   box(d,paper,.585,.01,.4,0,.022,-.008);
   const face_=new T.Mesh(new T.PlaneGeometry(.58,.3915),M({map:plaqueTex(title,fair,text),color:0xb9b0a0,roughness:1,emissive:0xffd9a4}));face_.material.emissiveMap=face_.material.map;face_.material.emissiveIntensity=.2;face_.position.set(0,.0285,-.008);face_.rotation.x=-Math.PI/2;d.add(face_);faces.push({m:face_,x,z});
   for(const s of [-1,1]){const arm=new T.Mesh(new T.CylinderGeometry(.007,.007,.13,6),brass);arm.position.set(s*.12,.075,-.24);d.add(arm);}
   const hood=new T.Mesh(new T.CylinderGeometry(.024,.024,.36,10,1,false,0,Math.PI*2),brass);hood.rotation.z=Math.PI/2;hood.position.set(0,.142,-.232);d.add(hood);
   box(d,bulb,.32,.008,.02,0,.119,-.224);
   return l;}
  const SHAPES={
   prism:()=>new T.Mesh(new T.ConeGeometry(.12,.3,3),glass),ticket:()=>new T.Mesh(new T.BoxGeometry(.3,.14,.01),paper),program:()=>new T.Mesh(new T.BoxGeometry(.22,.3,.02),paper),
   key:()=>{const g=new T.Group();const r=new T.Mesh(new T.TorusGeometry(.07,.02,6,16),gold);r.position.y=.12;g.add(r);const b=new T.Mesh(new T.BoxGeometry(.025,.22,.02),gold);g.add(b);const t=new T.Mesh(new T.BoxGeometry(.06,.03,.02),gold);t.position.set(.03,-.09,0);g.add(t);return g;},
   coin:()=>{const m=new T.Mesh(new T.CylinderGeometry(.11,.11,.02,20),gold);m.rotation.x=Math.PI/2;const g=new T.Group();g.add(m);return g;},
   medal:()=>{const g=new T.Group();const m=new T.Mesh(new T.CylinderGeometry(.12,.12,.025,20),gold);m.rotation.x=Math.PI/2;g.add(m);const r=new T.Mesh(new T.BoxGeometry(.08,.16,.005),ruby);r.position.y=.17;g.add(r);return g;},
   tile:()=>new T.Mesh(new T.BoxGeometry(.2,.2,.02),M({color:0x2b5fa0,emissive:0xe8b84a,emissiveIntensity:.35,roughness:.3})),
   shard:o=>new T.Mesh(new T.TetrahedronGeometry(.13),o.red?ruby:glass),
   flower:()=>{const g=new T.Group();for(let i=0;i<5;i++){const p=new T.Mesh(new T.SphereGeometry(.05,8,6),M({color:0xd77aa6,emissive:0xff8fc0,emissiveIntensity:.5}));p.position.set(Math.cos(i*1.26)*.06,0,Math.sin(i*1.26)*.06);g.add(p);}const c=new T.Mesh(new T.SphereGeometry(.035,8,6),gold);g.add(c);return g;},
   bulb:()=>{const g=new T.Group();const b=new T.Mesh(new T.SphereGeometry(.1,14,10),glass);g.add(b);const c=new T.Mesh(new T.SphereGeometry(.05,8,6),paper);g.add(c);return g;},
   lamp:()=>{const g=new T.Group();const b=new T.Mesh(new T.SphereGeometry(.09,14,10),M({color:0xfff0c0,emissive:0xffc060,emissiveIntensity:1.6}));g.add(b);const s=new T.Mesh(new T.CylinderGeometry(.04,.04,.08,10),brass);s.position.y=-.11;g.add(s);return g;},
   knob:()=>{const g=new T.Group();const k=new T.Mesh(new T.CylinderGeometry(.06,.06,.05,16),M({color:0xf2ead6,emissive:0xffe8c0,emissiveIntensity:.4}));k.rotation.x=Math.PI/2;g.add(k);const s=new T.Mesh(new T.CylinderGeometry(.015,.015,.2,6),brass);s.rotation.x=Math.PI/2;s.position.z=-.12;g.add(s);return g;},
  };
  for(const s of layout.landmarks){const P=PLACES[s.id];if(!P)continue;const hw=s.w/2,hd=s.d/2,out={};
   const door=pick(s,[[3.6,hd+2.4],[-3.6,hd+2.4],[5.6,hd+2.8],[-5.6,hd+2.8],[3.6,hd+4.2],[-3.6,hd+4.2],[0,hd+5],[hw+2,hd+1]]);
   const room=pick(s,[...(s.id==='gardens'?[[4.9,1],[-4.9,1],[4.6,6],[-4.6,6]]:[]),[0,0],[2,1],[-2,1],[0,2.5],[2.5,-1],[-2.5,-1],[0,-2],[3.5,2.5],[-3.5,2.5]]);
   const deep=pick(s,[[0,-hd+2.2],[2.5,-hd+2.2],[-2.5,-hd+2.2],[3.2,-hd+3.4],[-3.2,-hd+3.4],[0,-hd+3.6]]);
   const rel=pick(s,[[hw-1.6,-hd+1.6],[-hw+1.6,-hd+1.6],[hw-1.6,hd-2],[-hw+1.6,hd-2],[hw-2.4,0],[-hw+2.4,0],[0,-hd+1.4]]);
   [[door,0,Math.PI*0],[room,1,0],[deep,2,0]].forEach(([at,i])=>{if(!at){st.skipped.push(s.id+':'+i);return;}
    const [title,text]=P.cards[i];lectern(at[0],at[1],at[2],0,title,P.fair,text);
    api.register({id:s.id+'-'+i,title:i===0?title+' · '+P.fair:title,text},[at[0],at[1]+1.2,at[2]]);out[i]=at.map(v=>+v.toFixed(1));});
   if(rel){const mesh=SHAPES[P.shape](P);mesh.position.set(rel[0],rel[1]+.75,rel[2]);G.add(mesh);
    const halo=new T.Mesh(new T.SphereGeometry(.3,12,8),new T.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:.1,depthWrite:false}));halo.raycast=()=>{};mesh.add(halo);
    api.relic({id:s.id,mesh,pos:[rel[0],rel[1]+.75,rel[2]],p:{id:'relic-'+s.id,title:P.relic[0]+' · '+P.fair,text:P.relic[1]},
     onPick:(n,total)=>{api.say('Souvenir '+n+'/'+total+' · '+s.name+' · '+P.fair,4600);if(n===total)setTimeout(()=>api.show(FINAL,[rel[0],rel[1]+1.2,rel[2]]),5200);}});out.relic=rel.map(v=>+v.toFixed(1));}
   else st.skipped.push(s.id+':relic');
   st.placed[s.id]=out;}
  G.traverse(o=>{if(o.isMesh&&o.material?.map)o.raycast=()=>{};});
  window.mergeStatic?.(T,stands);window.edenLookModels?.lamps?.patch(T,G);
  st.ready=true;
 }catch(e){st.errors.push(String(e?.stack||e).slice(0,300));console.warn('look lore',e);}})();
})();
