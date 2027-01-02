import {soundSwitch} from './breeze.mjs'
import {sign} from './eden.mjs'

export function explorerBar(subjects,desk){
 const bar=document.createElement('nav')
 bar.id='realm-bar';bar.setAttribute('aria-label','Explorer tools')
 bar.innerHTML='<button data-board>All subjects</button><button data-pictures>Pictures</button>'
 const [all,album]=bar.children
 all.innerHTML=sign({area:'old-world'},true)+'All subjects'
 album.innerHTML=sign({area:'hidden-history'},true)+'Pictures'
 all.onclick=subjects;album.onclick=desk
 bar.append(soundSwitch());document.querySelector('.kt-bar').after(bar)
}
