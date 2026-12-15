/**
 * Route path builders for React Router DOM.
 */
export type AppPage =
  | 'home'
  | 'search'
  | 'deals'
  | 'alerts'
  | 'account'
  | 'login'
  | 'about'
  | 'how-it-works'
  | 'disclosure'
  | 'privacy'
  | 'product';

export const ROUTES = {
  home: '/',
  search: '/search',
  product: '/product/:id',
  deals: '/deals',
  alerts: '/alerts',
  account: '/account',
  login: '/login',
  about: '/about',
  howItWorks: '/how-it-works',
  disclosure: '/disclosure',
  privacy: '/privacy',
} as const;

export const routePath = (page: Exclude<AppPage, 'home' | 'product'>, anchor?: string): string =>
  `/${page}${anchor ? `#${anchor}` : ''}`;

export const productPath = (id: string): string => `/product/${encodeURIComponent(id)}`;

export const searchPath = (query: string, savedOnly = false): string => {
  const params = new URLSearchParams();
  if (savedOnly) {
    params.set('saved', '1');
  } else if (query.trim()) {
    params.set('q', query.trim());
  }
  const qs = params.toString();
  return qs ? `/search?${qs}` : '/search';
};
