// Fit the existing front artwork into a wearer-left chest print (about 11 cm).
export function zipFrom(p){
  const [left,top,right,bottom]=p.front.box
  const scale=Math.min(.185/(right-left),.175/(bottom-top))
  const dx=(right-left)*scale/2,dy=(bottom-top)*scale/2
  const name=p.name.replace('Pullover Hoodie','Zip-Up Hoodie')
  return {...p,id:p.picture+'-zip',cut:'zip',name,
    front:{...p.front,box:[.70-dx,.295-dy,.70+dx,.295+dy]},
    frontAlt:'Front of '+name+' with a small left chest print and center zipper.',
    backAlt:p.backAlt.replace('pullover hoodie','zip-up hoodie'),
    title:p.title.replace(/pullover hoodie/i,'Zip-Up Hoodie'),
    description:p.description.replace(/pullover hoodie with /i,'zip-up hoodie with a small left chest print and a full back print of ')}
}

// The pattern coordinates travel with the folds, so the tape, teeth and pull
// stay on the front panel while the wearer turns and changes fit.
export function zipper(root){
  root.traverse(o=>{
    const m=o.material
    if(!m?.userData?.u||m.userData.zip)return
    m.userData.zip=true
    const base=m.onBeforeCompile
    m.onBeforeCompile=s=>{
      base(s)
      s.fragmentShader=s.fragmentShader.replace('vec3 sewn =',`
        if(!back && gl_FrontFacing && place.y>.074){
          float x=abs(place.x), y=place.y-.074;
          float aa=max(.0003,fwidth(place.x)*.65);
          float tape=1.-smoothstep(.012-aa,.012+aa,x);
          float teeth=1.-smoothstep(.0036-aa,.0036+aa,x);
          float ridge=.5+.5*cos(1256.637*y+step(0.,place.x)*3.14159);
          vec3 steel=vec3(.24,.226,.20)*(.55+.58*ridge+.36*cos(place.x*840.));
          diffuseColor.rgb*=1.-.43*tape;
          diffuseColor.rgb=mix(diffuseColor.rgb,steel,teeth);
          float pull=max(x-.006,abs(y-.016)-.016);
          float opening=max(x-.0027,abs(y-.023)-.005);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.59,.54,.45)*(.65+.35*cos(place.x*470.)),1.-smoothstep(-aa,aa,max(pull,-opening)));
        }
        vec3 sewn =`)
    }
    m.customProgramCacheKey=()=> 'archive-zip-v1'
    m.needsUpdate=true
  })
}
