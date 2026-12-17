// Navigation catalogue (same shape as ALM config/catalog.mjs): left-rail pages → folders → applications.
// Register standard modules in src/modules/registry.ts, or custom pages in src/pages/registry.ts.
import type { IllustrationName } from '@/components/normal/Illustration';
import { FX_APPS, FX_SECTIONS, pageKeyOf, slugOf } from '@/fx/registry';

/**
 * The curated icons of pages, folders and applications (src/components/ui/icons.ts maps each to its lucide icon).
 * Pick by the business noun (docs/how-to-add-an-application.md §3); siblings never share one.
 */
export type IconName =
  | 'overview' | 'dashboard' | 'reports' | 'analytics' | 'trends'
  | 'database' | 'settings' | 'connection' | 'services' | 'appearance' | 'integrations' | 'workflow' | 'notifications'
  | 'customers' | 'onboarding' | 'kyc' | 'approvals' | 'verified'
  | 'loans' | 'drawdowns' | 'collateral' | 'treasury' | 'deals' | 'cashflow' | 'collections' | 'payments' | 'fees' | 'interest'
  | 'accounting' | 'journal' | 'documents' | 'entries' | 'upload' | 'facilities' | 'counterparties' | 'limits' | 'schedule'
  | 'folder' | 'application' | 'samples';
export interface CatalogNode {
  id: string;
  title: string;
  description: string;
  type: 'overview' | 'folder' | 'application' | 'settings';
  /** Its icon on the rail and on its tile; without one, iconOf falls back to the module's kind, then the node's type. */
  icon?: IconName;
  /** Normal theme: the picture in its page header (components/normal/Illustration.tsx); 'analytics' when unset. */
  illustration?: IllustrationName;
  section?: string;
  /** An application's module; on the overview page, the dashboard it shows (its Overview). */
  module?: string;
  /** A custom React page from src/pages/registry.ts; takes precedence over the default content. */
  page?: string;
  /** A custom page can provide its own heading as part of its layout. */
  heading?: 'default' | 'custom';
  service?: string;
  settings?: 'sap-connection' | 'service-mappings' | 'appearance';
  /** Gallery sample: shown only while the UI Gallery is enabled. */
  devOnly?: boolean;
  children?: CatalogNode[];
}
export interface CatalogPage extends CatalogNode { short: string; icon: IconName; code: string }
export interface AppEntry extends CatalogNode { href: string }

/** The office folders and their screens come from the FX registry (src/fx/registry.ts); nothing lists a screen here by hand. */
const fxSections: CatalogPage[] = FX_SECTIONS.map((s): CatalogPage => ({
  id: s.id, title: s.title, short: s.title, icon: s.icon, type: 'folder', code: 'FX STRUCTURE', description: s.description,
  children: FX_APPS.filter(a => a.section === s.id && a.active).sort((a, b) => a.sequence - b.sequence).map((a): CatalogNode => ({
    id: slugOf(a), title: a.name, description: a.description, type: 'application', icon: a.icon, page: pageKeyOf(a), heading: 'custom'
  }))
}));

export const pages: CatalogPage[] = [
  { id: 'overview', title: 'Home', short: 'Home', icon: 'overview', type: 'overview', code: 'FX STRUCTURE', page: 'fx-home', heading: 'custom', description: 'The applications of your office and the shared reports.' },
  { id: 'how-it-works', title: 'How it works', short: 'How it works', icon: 'workflow', type: 'application', code: 'FX STRUCTURE', page: 'fx-how-it-works', heading: 'custom', description: 'The foreign exchange deal cycle and the screens that belong to each step.' },
  ...fxSections,
  {
    // The template's workspace settings stay out of the navigation for now (agreed): the sidebar, Home and the search
    // never list them; they open only by their address (/settings/...).
    id: 'settings', title: 'Settings', short: 'Settings', icon: 'settings', type: 'folder', code: 'WORKSPACE',
    description: 'Manage your SAP connection, service mappings and appearance.',
    children: [
      { id: 'sap-connection', title: 'SAP Connection', type: 'settings', icon: 'connection', settings: 'sap-connection', description: 'Set the SAP account of this tab and test the OData services.' },
      { id: 'service-mappings', title: 'Service Mappings', type: 'settings', icon: 'services', settings: 'service-mappings', description: 'See which SAP OData service each application uses.' },
      { id: 'appearance', title: 'Appearance', type: 'settings', icon: 'appearance', settings: 'appearance', description: 'Choose the light or dark workspace.' }
    ]
  }
];

export const hrefOf = (ids: string[]): string => `/${ids.join('/')}`;

/** The URL of the application that shows a module (Gallery samples included), or null when none does. */
export function hrefOfModule(moduleId: string, nodes: CatalogNode[] = pages): string | null {
  const find = (list: CatalogNode[], parents: string[]): string | null => {
    for (const n of list) {
      const ids = [...parents, n.id];
      if (n.type === 'application' && n.module === moduleId) return hrefOf(ids);
      // The overview page's dashboard is the workspace's home.
      if (n.type === 'overview' && n.module === moduleId) return '/';
      const hit = find(n.children ?? [], ids);
      if (hit) return hit;
    }
    return null;
  };
  return find(nodes, []);
}

/** The URL of the catalogue node that shows a custom page (`page: <id>`), or null when none does. */
export function hrefOfPage(pageId: string, nodes: CatalogNode[] = pages): string | null {
  const find = (list: CatalogNode[], parents: string[]): string | null => {
    for (const n of list) {
      const ids = [...parents, n.id];
      if (n.page === pageId) return n.type === 'overview' ? '/' : hrefOf(ids);
      const hit = find(n.children ?? [], ids);
      if (hit) return hit;
    }
    return null;
  };
  return find(nodes, []);
}

/** Rail pages: the Samples page only while the UI Gallery is enabled. */
export const visiblePages = (gallery: boolean, nodes: CatalogPage[] = pages): CatalogPage[] => nodes.filter(p => gallery || !p.devOnly);

/** Page, breadcrumb trail and current node of a URL path; `invalid` when a segment does not exist (or is a hidden sample). */
export function resolveTrail(path: string[], gallery = true, nodes: CatalogPage[] = pages): { page: CatalogPage; trail: CatalogNode[]; current: CatalogNode; invalid: boolean } {
  const shown = visiblePages(gallery, nodes);
  const page = shown.find(p => p.id === path[0]) ?? shown[0];
  const trail: CatalogNode[] = [page];
  let current: CatalogNode = page;
  for (const id of path.slice(1)) {
    const next = current.children?.find(n => n.id === id && (gallery || !n.devOnly));
    if (!next) break;
    trail.push(next);
    current = next;
  }
  const invalid = path.length > 0 && (page.id !== path[0] || trail.length !== path.length);
  return { page, trail, current, invalid };
}

function collect(nodes: CatalogNode[], parents: string[]): AppEntry[] {
  return nodes.filter(n => !n.devOnly).flatMap(n => (n.type === 'application' ? [{ ...n, href: hrefOf([...parents, n.id]) }] : collect(n.children ?? [], [...parents, n.id])));
}
/** Every application of a catalogue with its URL (Gallery samples left out). */
export const applicationsOf = (nodes: CatalogNode[]): AppEntry[] => collect(nodes, []);
/** Every application with its URL (Overview tiles, Service Mappings). */
export const applications: AppEntry[] = applicationsOf(pages);
