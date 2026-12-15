/**
 * Hash routes, so pages work on any static host and in the single-file preview.
 *   (empty) or #/   home page   #/search?q=… is ?q=…#/search   search results
 *   #p-<id>   product page        #/deals   #/alerts   #/account
 *   #/about   #/how-it-works      #/disclosure   #/privacy
 */
export const PAGES = ['search', 'deals', 'alerts', 'account', 'about', 'how-it-works', 'disclosure', 'privacy'];

export function parseHash(hash = (typeof location !== 'undefined' ? location.hash : '')) {
  const h = (hash || '').replace(/^#/, '');
  if (h.startsWith('p-')) return { name: 'product', id: decodeURIComponent(h.slice(2)) };
  const [page, anchor] = h.replace(/^\//, '').split('/');
  if (PAGES.includes(page)) return { name: page, anchor: anchor || null };
  return { name: 'home' };
}

export const href = (page, anchor) => `#/${page}${anchor ? `/${anchor}` : ''}`;
