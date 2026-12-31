import pictures from '../../site/data/old-pictures.json' with {type:'json'};
import shelf from '../../site/data/reading/index.json' with {type:'json'};
import scans from '../../site/data/reading/plates.json' with {type:'json'};

const themes = new Map(pictures.themes);
export const illustrations = new Map();
function add(id, book, caption, theme, src, original) {
  const {title, author, year} = book;
  illustrations.set(id, {id, title, author, year, caption, subject:themes.get(theme), src, original,
    poster:'/images/archive-posters/'+id+'.jpg', url:'/archive?picture='+id});
}
for(const [key,book] of Object.entries(pictures.books)) {
  for(const [leaf,cap,,,theme] of book.items) {
    const id = key+'-'+String(leaf).padStart(4,'0');
    add(id,book,cap,theme||book.theme,'/images/old-pictures/'+id+'.webp',
      'https://archive.org/details/'+book.scan+'/page/n'+leaf+'/mode/1up');
  }
}
for(const p of scans.plates) {
  const book = shelf.books.find(b=>b.slug===p.s);
  if(book) add(p.full.split('/').pop().replace('.webp',''),book,p.cap,pictures.plates[p.s]||'life',p.full,p.src);
}
