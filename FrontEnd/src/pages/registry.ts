import { lazy, type ComponentType } from 'react';
import type { CatalogNode } from '@/config/catalog';
import { FX_SCREENS } from '@/fx/screens';

export interface CustomPageProps {
  node: CatalogNode;
  trail: CatalogNode[];
}

/** Catalogue `page` id -> React component (including React.lazy components).
 * Register user-requested layouts here; the workspace still provides login, navigation and theme.
 * Page components can compose shared controls, module screens and their own scoped CSS.
 * The 21 FX screens are not listed by hand: fx/screens/index.ts finds their folders.
 */
export const CUSTOM_PAGES: Record<string, ComponentType<CustomPageProps>> = {
  'fx-home': lazy(() => import('@/fx/pages/Home')),
  'fx-how-it-works': lazy(() => import('@/fx/pages/HowItWorks')),
  ...FX_SCREENS
};
