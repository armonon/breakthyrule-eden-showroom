import {cart,labStatus,money} from '/site/cart-store.mjs?v=site-audit-1'
import {archiveItem} from '/labkit/archive-01.mjs'
import {priceItem} from '/labkit/pricing.mjs'
import {garmentSizes} from '/labkit/sizing.mjs'
import {hasAvailability} from '/site/availability.mjs'

export async function buy(piece){
  const form=document.querySelector('#buy')
  const {mode,size,fit,add}=form.elements
  const notice=form.querySelector('output')
  const item=()=>archiveItem(piece.id,mode.value,size.value,fit.value)
  if(piece.cut==='thermal')mode.options[0].remove()
  const params=new URLSearchParams(location.search)
  if(params.get('mode')==='cut-sew')mode.value='cut-sew'
  let status
  function refresh(){
    const config=item()
    fit.parentElement.hidden=mode.value==='blank'
    const sizes=garmentSizes(config)
    const previous=size.value
    size.replaceChildren(new Option('Select',''),...sizes.map(v=>new Option(v,v)))
    if(sizes.includes(previous))size.value=previous
    const available=hasAvailability(status?.slots?.[config.construction+':'+config.garment])
    add.disabled=!available||!status?.checkout?.available
    add.textContent='Add to cart · '+money(priceItem(config).unitCents)
    notice.textContent=status===undefined?'Checking availability…':!status?.checkout?.available?'Checkout unavailable. Reload to retry.':!available?'This construction is sold out.':''
  }
  mode.onchange=refresh
  form.onsubmit=e=>{
    e.preventDefault()
    if(add.disabled)return
    const result=cart.add(item())
    if(!result.ok){notice.textContent=result.errors.join(' ');return}
    notice.textContent='Added to cart.'
    document.querySelector('.cart-button').click()
  }
  refresh()
  const requested=params.get('size')
  if(garmentSizes(item()).includes(requested))size.value=requested
  status=await labStatus()
  refresh()
}
