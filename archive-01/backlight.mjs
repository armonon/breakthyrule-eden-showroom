// Base the light on the fabric, independently of the print.
export function backlight(frame,cloth){
  frame.parentElement?.style.setProperty('--cloth',cloth)
  const rgb=parseInt(cloth.slice(1),16)
  const light=.2126*(rgb>>16)+.7152*((rgb>>8)&255)+.0722*(rgb&255)
  frame.style.setProperty('--light',Math.max(.09,.64-light/225))
}
