"""Rebuild locally with uv run --with scikit-learn python semantic.py in this directory."""
import json, re, collections, subprocess
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.decomposition import TruncatedSVD
from sklearn.preprocessing import normalize
from sklearn.feature_extraction.text import ENGLISH_STOP_WORDS
from pathlib import Path

rows=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {edition} from './edition.mjs'
import {proof} from './proof.mjs'
import fs from 'node:fs'
const read=f=>JSON.parse(fs.readFileSync('../data/reading/'+f+'.json'))
let a=[]
for(const {slug} of read('index').books){
 const d=proof(edition(read(slug)))
 d.chapters.forEach((ch,c)=>ch.b.forEach(([tag,t],b)=>{if(tag==='p')a.push([slug,c,b,t])}))
}
console.log(JSON.stringify(a))
"""]))
stop=set(ENGLISH_STOP_WORDS)|set('said like say time men man great long shall little come think things let thought old new just good fact chapter given having second quite different form place seen book know certain true far possible present day thing does generally according common probably following example illustrations figure called believe note number taken account particularly appears reason view better known away words hand world case point usually read self author speaking history page letter years find instance result cases manner large parts end word people nearly right left early period illustration sense certainly considerable ordinary general character purpose work modern ancient year says kind course natural human story similar times merely evidence means position power state character condition'.split())
stop.update('thee thou hast shalt thine hath doth unto thus thee thyself whence wherefore therein amongst thereupon whose would could ought fifth fourth third first sixth seventh eighth ninth tenth hundred thousand philadelphia london edition copyright printed chapter volume vols pages following likewise though must might something away above hence'.split())
texts=[x[3] for x in rows]
ids=list(dict.fromkeys(x[0] for x in rows))
which=np.array([ids.index(x[0]) for x in rows])
V=TfidfVectorizer(stop_words=sorted(stop),token_pattern=r"(?u)\b[^\W\d_]{4,}\b",min_df=2,max_df=.055,sublinear_tf=True,dtype=np.float32)
X=V.fit_transform(texts)
names=V.get_feature_names_out()
df=np.asarray((X>0).sum(axis=0)).ravel()
model=TruncatedSVD(n_components=176,random_state=28,n_iter=5)
Z=normalize(model.fit_transform(X))
print(X.shape,flush=True)
# Retain only cross-volume neighbours with inspectable vocabulary in both passages.
generic=set('ought action actions explains explained explaining method methods process interval recalled recall remembered forget manner attention effect effecting cause condition extent whatever actually doubt supposed exactly handmaid happier promoters speech says better used readily possessed difficult work stage happened necessary instance actual possible remarkable year interesting even question course mention connection existence reference view different objects study connection illustrations comparison force activity consequence want applied appears produce number said books described parts small large generally gives line ideas usually nature returned knowledge persons received ordinary probably appeared subject portion brought single example entire circumstances cases supposed mention familiar fact following mere times given causes suggests human consider consideration assume spirit object observation strange immediately present directly mentioned left greatest effect example usually story form memories seen possible myself appear reality account present hand nearly appeared immediately appearances state measured compare greater regards direction distant times general respect distinct power thinking explain seen happened called believe passed forms half curious simple suppose commonly natural taken important merely influence great value general special likely opinions particular expression'.split())
def lemma(w):
 return re.sub(r'ies$', 'y', w) if w.endswith('ies') else re.sub(r'(?<!s)(?<!u)(?<!i)s$', '', w)
# Word neighbours from the same local latent space, used for query expansion.
pool=np.array([i for i,w in enumerate(names) if 6<=df[i]<480 and w not in generic and len(w)>4])
vectors=normalize(model.components_[:,pool].T)
concepts={}
for start in range(0,len(pool),192):
 sims=vectors[start:start+192]@vectors.T
 for k,line in enumerate(sims):
  w=names[pool[start+k]]
  options=[names[pool[j]] for j in np.argsort(-line)[:12] if line[j]>.66 and lemma(names[pool[j]])!=lemma(w)]
  if options:concepts[w]=options[:4]
# Conservative OCR/diacritic candidate pairs. Preserve the printed text.
import unicodedata
def fold(word):
 w=unicodedata.normalize('NFKD',word.lower().replace('æ','ae').replace('œ','oe'))
 return ''.join(c for c in w if c.isalpha()).replace('rn','m').replace('cl','d').replace('vv','w').replace('ſ','s')
counts=collections.Counter(re.findall(r'(?u)\b[^\W\d_]{5,}\b',' '.join(texts).lower()))
groups=collections.defaultdict(list)
for w in counts:groups[fold(w)].append(w)
variants=[v for v in groups.values() if len(v)>1 and max(counts[w] for w in v)>=4 and all(len(w)>=6 or not w.isascii() for w in v)]
Path('concepts.mjs').write_text('export const variants='+json.dumps(variants)+'\nexport const concepts='+json.dumps(concepts,separators=(',',':'))+'\n')
print(len(concepts),len(variants),flush=True)
post=X.T.tocsr()
edges={};proper=collections.defaultdict(set);freq=collections.Counter()
for i,s in enumerate(texts):
 for name in set(re.findall(r"\b[A-Z][a-z]{3,}(?: [A-Z][a-z]{3,})?\b",s)):
  if any(x.lower() in stop for x in name.split()):continue
  proper[name].add(int(which[i]));freq[name]+=1
 if len(s)<74:continue
 cand={}
 a=X[i]
 # Inverted postings for the most distinctive terms. Score with full-text latent vectors.

 for w in a.indices[np.argsort(-a.data)[:24]]:
  if df[w]>280:continue
  for j in post.indices[post.indptr[w]:post.indptr[w+1]]:
   if which[i]!=which[j] and len(texts[j])>=80:cand.setdefault(int(j),[]).append(int(w))
 if not cand:continue
 js=list(cand)
 dot=(X[js]@a.T).toarray().ravel()
 cos=np.einsum('ij,j->i',Z[js],Z[i])
 ranks=cos*.49+dot*.51
 chosen=[];used=set()
 for k in np.argsort(-ranks)[:40]:
  if ranks[k]<.325:break
  j=js[k]; shared=sorted(cand[j],key=lambda w:df[w])
  shared=[w for w in shared if names[w] not in generic]
  roots=set()
  shared=[w for w in shared if lemma(names[w]) not in roots and not roots.add(lemma(names[w]))]
  if not shared:continue
  if which[j] in used or cos[k]<.42 or dot[k]<.085:continue
  if len(shared)<2 and (df[shared[0]]>45 or dot[k]<.16 or cos[k]<.62):continue
  if dot[k]>.985:continue
  used.add(which[j]);chosen.append([j,*shared[:3]])
  if len(chosen)==3:break
 if chosen:edges[i]=chosen
vocab=sorted({w for v in edges.values() for r in v for w in r[1:]})
terms={w:i for i,w in enumerate(vocab)}
# Store book/chapter runs as block numbers and numeric neighbour IDs.
runs={}
for i,(s,c,b,t) in enumerate(rows):runs.setdefault(s,{}).setdefault(c,[]).append(b)
entities=sorted([[k,len(v)] for k,v in proper.items() if len(v)>=2 and freq[k]>=4 and (' ' in k or (k.lower() in V.vocabulary_ and freq[k]>=df[V.vocabulary_[k.lower()]]*.93 and len(k)>5))],key=lambda x:(-x[1],x[0]))
data={'runs':runs,'words':[str(names[i]) for i in vocab],'matches':{i:[[r[0],*[terms[w] for w in r[1:]]] for r in v] for i,v in edges.items()},'names':entities}
Path('neighbors.mjs').write_text('export default '+json.dumps(data,separators=(',',':'))+'\n')
print(len(rows),len(edges),sum(map(len,edges.values())),len(entities),entities[:12])
