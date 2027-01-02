import {cart,labStatus,money} from '/site/cart-store.mjs?v=site-audit-1'
import {archiveItem} from '/labkit/archive-01.mjs'
import {priceItem} from '/labkit/pricing.mjs'
import {garmentSizes} from '/labkit/sizing.mjs'
import {hasAvailability} from '/site/availability.mjs'

export async function buy(piece,chosen){
  const form=document.querySelector('#buy')
  const {size,fit,add,hue,saturation}=form.elements
  const quick=document.getElementById('bar-action')
  size.onchange=()=>{quick.textContent=size.value?'Add to cart':'Choose size'}
  quick.onclick=()=>{
    if(size.value&&!add.disabled){form.requestSubmit();return}
    form.scrollIntoView({block:'center'})
    size.focus({preventScroll:true})
  }
  const notice=form.querySelector('output')
  const item=()=>archiveItem(piece.id,'cut-sew',size.value,fit.value,chosen().color,Number(hue.value),Number(saturation.value))

  const params=new URLSearchParams(location.search)
  if(['slim','regular','oversized'].includes(params.get('fit')))fit.value=params.get('fit')
  if(params.has('hue'))hue.value=params.get('hue')
  if(params.has('saturation'))saturation.value=params.get('saturation')
  let status
  function refresh(){
    const config=item()

    const sizes=garmentSizes(config)
    const previous=size.value
    size.replaceChildren(new Option('Select',''),...sizes.map(v=>new Option(v,v)))
    if(sizes.includes(previous))size.value=previous
    const available=hasAvailability(status?.slots?.[config.construction+':'+config.garment])
    add.disabled=!available||!status?.checkout?.available
    document.getElementById('amount').textContent=money(priceItem(config).unitCents)
    document.getElementById('bar-price').textContent=money(priceItem(config).unitCents)
    size.onchange()
    add.textContent='Add to cart · '+money(priceItem(config).unitCents)
    notice.textContent=status===undefined?'Checking availability…':!status?.checkout?.available?'Checkout unavailable. Reload to retry.':!available?'This construction is sold out.':''
  }

  form.onsubmit=e=>{
    e.preventDefault()
    if(add.disabled)return
    const config=item()
    const result=cart.add(config)
    if(!result.ok){notice.textContent=result.errors.join(' ');return}
    notice.textContent='Added in '+config.productDesign.dye+'.'
    document.querySelector('.cart-button').click()
  }
  refresh()
  const requested=params.get('size')
  if(garmentSizes(item()).includes(requested))size.value=requested
  size.onchange()
  status=await labStatus()
  refresh()
}
