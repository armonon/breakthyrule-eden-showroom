// Open scans at the Internet Archive: library scans of books printed before 1931, open to everyone. Shared by the
// Library's shelves (build-open-shelves.mjs) and the archive's own reading (tools/mind/).
export const LIBRARIES = '(americana OR toronto OR europeanlibraries OR cdl OR library_of_congress OR getty OR medicalheritagelibrary OR biodiversity OR usdanationalagriculturallibrary OR smithsonian OR university_of_illinois_urbana-champaign OR prelinger_library OR blc OR princeton OR wellcomelibrary OR boston_public_library OR nypl)';
export const fold = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const one = value => String(Array.isArray(value) ? value[0] : value || '').replace(/\s+/g, ' ').trim();
export const titleOf = value => { let title = one(value).replace(/\s+([:;,.])/g, '$1').replace(/\s*\[microform\]/i, '').replace(/[\s/:;,.]+$/, ''); if (title.length > 150) title = title.slice(0, 150).replace(/\s+\S*$/, '') + '…'; return title && title[0].toUpperCase() + title.slice(1); };
export const authorOf = value => { const name = one(value).replace(/\s*\[from old catalog\]/i, '').replace(/,?\s*\(?\b(?:Sir|Mrs|Mr|Dr|Rev|Lady|Lord|ed|comp|tr)\b\.?\)?(?=,|$)/g, '').replace(/\s*\([^)]*\)/g, '').replace(/,\s*(?:[bd]|approximately|active.*|fl)\.?\s*$/, '').replace(/,?\s*(?:ca?\. ?)?\[?\d{4}.*$/, '').replace(/,?\s*(?:b|d)\. \d.*$/, '').replace(/[,.\s]+$/, ''); const parts = name.split(', '); return parts.length === 2 && !/\b(?:society|company|office|department|museum|dept|exhibition|exposition)\b/i.test(name) ? parts[1] + ' ' + parts[0] : name; };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
export async function ask(q, rows) {
  const url = 'https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) + ['identifier', 'title', 'creator', 'year', 'subject', 'volume'].map(f => '&fl[]=' + f).join('') + '&sort[]=downloads+desc&rows=' + rows + '&output=json';
  for (let attempt = 1; ; attempt++) {
    try { const response = await fetch(url, { signal: AbortSignal.timeout(60000) }); const data = await response.json(); if (data.response) return data.response.docs; throw new Error('no answer'); }
    catch (error) { if (attempt === 5) throw error; await wait(attempt * 3000); }
  }
}
export const OPEN = ` AND mediatype:texts AND language:(eng OR English) AND date:[1500-01-01 TO 1930-12-31] AND imagecount:[24 TO 2500] AND collection:${LIBRARIES} AND -collection:(inlibrary OR printdisabled OR microfilm OR serials) AND -access-restricted-item:true`;
// The date a library typed can be wrong, and some papers are not books: the identifier's own year, and the title, say so.
export function isBook(id, title) {
  if (/(?:19[3-9]|20[0-2])\d/.test(id)) return false;
  if (/\b(?:annual|annals of the|honors day|programmes?|programs?|price list|yearbook|year book|directory|minutes of|commencement|examinations?|magazine|circular|memorial of the|session laws|statutes|hearings?|\w+ day exercises)\b|\((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w* \d{4}\)|\bjournal$|\breports?\b(?! of an? )/i.test(title) && !/magic lantern and/i.test(title)) return false;
  if (/\bvol(?:ume)?\.? \d+,? (?:no|iss)|\b(?:billboard|canadian grocer|a c review|talking machine world|flight international|gazette|franklin institute|(?:quarterly|whig|american|monthly) review|phrase code|visitations?|alumni|seedsmen|annals of botany|dictionary|genealog\w+|vital records|scientific press|nurser(?:y|ies) c\w+|seeds & bulbs|& co|\w+ co: farm)\b|\bnurseries$|^qst\b|^\d{4} /i.test(title.replace(/\./g, '')) && !/dream|magic|symbol|myth/i.test(title)) return false;
  if (/\b(?:catalogue of (?:the )?(?:library|books)|report of the|annual report|bulletin|proceedings|transactions|list of|directory of|roster|by laws|constitution and by|souvenir program)\b/i.test(title)) return false;
  return true;
}
