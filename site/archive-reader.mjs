// Gallery leaves are zero-based. The site reader takes one-based pages.
export function scanRecord(item) {
  const source = item.source || 'https://archive.org/details/' + item.scan + '/page/n' + item.leaf;
  const match = /^https:\/\/archive\.org\/details\/([\w.-]+)\/page\/n(\d+)(?:\/|$)/.exec(source);
  if (!match) return null;
  return { title: item.title, author: item.author, url: 'https://archive.org/details/' + match[1], page: Number(match[2]) + 1 };
}
