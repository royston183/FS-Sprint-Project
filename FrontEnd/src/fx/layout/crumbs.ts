// The breadcrumb of a URL path: Home / <office or section> / <screen>. Built from the catalogue, which is built from the registry.
import { APP } from '@/config/app.config';
import { hrefOf, resolveTrail, type CatalogPage } from '@/config/catalog';

export interface Crumb {
  label: string;
  /** Absent on the page itself. */
  href?: string;
}

export function crumbsFor(pathname: string): Crumb[] {
  const path = pathname.split('/').filter(Boolean).map(decodeURIComponent);
  const { trail, invalid } = resolveTrail(path, false);
  if (invalid) return [{ label: APP.crumbRoot, href: '/' }, { label: 'Page not found' }];
  if (trail[0].type === 'overview') return [{ label: APP.crumbRoot }];
  return [
    { label: APP.crumbRoot, href: '/' },
    ...trail.map((node, i) => ({
      label: i === 0 ? (node as CatalogPage).short : node.title,
      href: i === trail.length - 1 ? undefined : hrefOf(trail.slice(0, i + 1).map(n => n.id))
    }))
  ];
}
