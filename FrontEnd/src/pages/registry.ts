import { lazy, type ComponentType } from 'react';
import type { CatalogNode } from '@/config/catalog';

export interface CustomPageProps {
  node: CatalogNode;
  trail: CatalogNode[];
}

/** Catalogue `page` id -> React component (including React.lazy components).
 * Register user-requested layouts here; the workspace still provides login, navigation and theme.
 * Page components can compose shared controls, module screens and their own scoped CSS.
 */
export const CUSTOM_PAGES: Record<string, ComponentType<CustomPageProps>> = {
  'mid-office-flow': lazy(() => import('./mid-office-flow/MidOfficeFlowPage'))
};
