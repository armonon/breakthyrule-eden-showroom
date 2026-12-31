// Exact transcription corrections. Keep paragraph positions and unmodified source data.
const words={sjTubolism:'symbolism',foMage:'foliage',cryjDtograplij:'cryptography',dwelHng:'dwelling',tlic:'the',templeworship:'temple-worship'}
const pattern=new RegExp('\\b('+Object.keys(words).join('|')+')\\b','g')
export function proof(data){
 for(const ch of data.chapters)for(const block of ch.b)if(block[0]==='p')block[1]=block[1].replace(pattern,x=>words[x])
 // Hamilton, Incubation (1906), scan incubationorcure00hami, pp. 6, 8–9.
 if(data.slug==='hamilton-incubation'){
  for(const ch of data.chapters)for(const row of ch.b)if(typeof row[1]==='string'){
   row[1]=row[1].replace('EPIDAUBOS','EPIDAUROS').replace('€(f>Lo-Tao-6ai','ἐφίστασθαι')
    .replace('acf>avrjs yiyvzcrdcu or d.TroTr€Te(rdai','ἀφανὴς γίγνεσθαι or ἀποπέτεσθαι')
    .replace('Erom Thessaly','From Thessaly').replace('Koscher (p. 623)','Roscher (p. 623)')
  }
 }
 return data
}
