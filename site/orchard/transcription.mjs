// Each delta is relative to the previous original token. Fail closed on a newer transcription.
export function repair(raw,operations){
 if(!operations)return raw
 let i=0,out=''
 for(const [gap,expected,replacement] of operations){
  const j=i+gap
  if(!raw.startsWith(expected,j))return raw
  out+=raw.slice(i,j)+replacement
  i=j+expected.length
 }
 return out+raw.slice(i)
}
