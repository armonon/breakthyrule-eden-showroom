// Shift only the printed ink, in the garment shader's linear RGB space.
// Rotation about the neutral axis preserves greys and leaves print alpha alone.
export function inkControls(viewer,form){
  const {hue,saturation,fit}=form.elements
  const inkHue={value:0},inkSat={value:1}
  const model=viewer.model(),original=model.scale.x
  model.traverse(o=>{
    const m=o.material
    if(!m?.userData?.u)return
    const base=m.onBeforeCompile
    m.onBeforeCompile=shader=>{
      base(shader)
      Object.assign(shader.uniforms,{inkHue,inkSat})
      shader.fragmentShader='uniform float inkHue, inkSat;\n'+shader.fragmentShader.replace('float yarn = texture2D(uWeave',`
        vec3 neutral=vec3(0.577350269);
        vec3 shifted=ink.rgb*cos(inkHue)+cross(neutral,ink.rgb)*sin(inkHue)+neutral*dot(neutral,ink.rgb)*(1.-cos(inkHue));
        ink.rgb=clamp(mix(vec3(dot(shifted,vec3(.2126,.7152,.0722))),shifted,inkSat),0.,1.);
        float yarn = texture2D(uWeave`)
    }
    m.customProgramCacheKey=()=>m.userData.zip?'archive-ink-zip':'archive-ink-v1'
    m.needsUpdate=true
  })
  function apply(){
    inkHue.value=Number(hue.value)*Math.PI/180
    inkSat.value=Number(saturation.value)/100
    saturation.style.setProperty('--tone',hue.value)
    document.getElementById('degrees').textContent=hue.value+'°'
    document.getElementById('intensity').textContent=saturation.value+'%'
    model.scale.x=original*({oversized:1,regular:.95,slim:.89}[fit.value]||1)
    viewer.redraw()
  }
  form.addEventListener('input',apply)
  document.getElementById('original').onclick=()=>{hue.value=0;saturation.value=100;apply()}
  apply()
}
