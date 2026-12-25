// Models what Nu Apple's residents build off the page's thread (nu-apple-models.js), so a house that is finished in the
// middle of a game never holds up a frame. {id, scripts, mobile, list} in, {id, by, solids} out (the arrays transferred).
self.window=self;let maker=null;
self.onmessage=({data:{id,scripts,mobile,list}})=>{
 try{if(!maker){importScripts(...scripts);maker=self.createNuAppleModels(self.THREE,mobile);}
  const r=maker.make(list),moved=[];for(const b of Object.values(r.by))for(const a of Object.values(b))if(ArrayBuffer.isView(a))moved.push(a.buffer);self.postMessage({id,...r},moved);
 }catch(e){self.postMessage({id,error:String(e?.stack||e)});}
};
