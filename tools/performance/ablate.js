(()=>{const P=window.edenPost,R=S.renderer(),q=window.edenQuality,out={};const b=()=>P.bench(40);
 out.ratio=R.getPixelRatio();out.size=P.inspect().size;out.base=b();
 const tog=(name,on,off)=>{on();b();out[name]=b();off();};
 tog('noPost',()=>P.set({enabled:false}),()=>P.set({enabled:true}));
 tog('noAO',()=>P.set({ao:0}),()=>P.set({ao:.8}));
 tog('noTAA',()=>P.set({taa:false}),()=>P.set({taa:true}));
 const ph=window.edenPhotorealGarden;if(ph){const was=ph.inspect?.();tog('noPhotoreal',()=>ph.set(false),()=>ph.set(was?.on??true));}
 tog('ratio1',()=>R.setPixelRatio(1),()=>R.setPixelRatio(out.ratio));
 tog('ratio075',()=>R.setPixelRatio(.75),()=>R.setPixelRatio(out.ratio));
 const st=P.inspect();out.settings={samples:st.samples,ao:st.ao,bloom:st.bloom,cones:st.cones,air:st.air,wet:st.wet,rays:st.rays,dof:st.dof,exposure:st.exposure,haze:st.haze,clouds:st.clouds,grade:st.grade,motionBlur:st.motionBlur};
 for(const [k,v] of [['samples',0],['bloom',0],['cones',0],['air',0],['wet',0],['rays',0],['dof',0],['exposure',0],['haze',0],['clouds',0],['grade',0],['sharpen',0],['grain',0],['lut',0]]){const was=st[k];tog('no_'+k,()=>P.set({[k]:v}),()=>P.set({[k]:was}));}
 out.base2=b();
 const pr=P.profile();out.calls=pr.calls;out.ktris=pr.ktris;out.rows=pr.rows.slice(0,18).map(r=>r.name+' '+r.calls+'c '+r.ktris+'kt');
 // GPU time per group: hide each big group and bench
 const groups=S.scene().children.flatMap(o=>o.name==='Garden of Eden'?[o,...o.children]:[o]).filter(o=>o.visible&&(o.children.length||o.isMesh));


 out.prog=R.info.programs.length;out.tex=R.info.memory.textures;out.geo=R.info.memory.geometries;
 const L={};S.scene().traverseVisible(o=>{if(o.isLight){const k=o.type+(o.castShadow?'+shadow'+(o.shadow?.mapSize?.x||''):'');L[k]=(L[k]||0)+1;}});out.lights=L;
 const mats=new Map();S.scene().traverseVisible(o=>{if(o.isMesh)for(const m of [].concat(o.material)){mats.set(m.type,(mats.get(m.type)||0)+1);}});out.mats=Object.fromEntries(mats);
 out.shadowMap={type:R.shadowMap.type,auto:R.shadowMap.autoUpdate};
 return JSON.stringify(out,null,1);})()
