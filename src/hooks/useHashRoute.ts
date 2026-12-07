import { useEffect, useState } from 'react';

export type Route =
  | { name: 'dashboard' }
  | { name: 'templates' }
  | { name: 'library' }
  | { name: 'editor'; id: string }
  | { name: 'notFound' };

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '') || '/';
  if (h === '/' || h === '') return { name: 'dashboard' };
  if (h === '/templates') return { name: 'templates' };
  if (h === '/library') return { name: 'library' };
  const m = h.match(/^\/editor\/([\w-]{1,80})$/);
  if (m) return { name: 'editor', id: m[1] };
  return { name: 'notFound' };
}

export function navigate(path: string) {
  if (window.location.hash !== `#${path}`) window.location.hash = path;
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function useMediaQuery(q: string): boolean {
  const get = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q).matches : false);
  const [m, setM] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    on();
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}
