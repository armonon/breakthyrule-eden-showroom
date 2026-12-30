// Exact transcription corrections. Keep paragraph positions and unmodified source data.
const words={sjTubolism:'symbolism',foMage:'foliage',cryjDtograplij:'cryptography',dwelHng:'dwelling',tlic:'the',templeworship:'temple-worship'}
const pattern=new RegExp('\\b('+Object.keys(words).join('|')+')\\b','g')
export function proof(data){
 for(const ch of data.chapters)for(const block of ch.b)if(block[0]==='p')block[1]=block[1].replace(pattern,x=>words[x])
 return data
}
