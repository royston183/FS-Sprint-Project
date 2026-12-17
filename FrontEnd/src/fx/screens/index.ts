// Every screen is its own folder: fx/screens/<section>/<slug>/index.tsx with a default export (docs/fx-adding-a-screen.md).
// The folders are found here and matched to the registry, so a screen never needs a line in a shared list; a registry
// entry without its folder is reported by tests/unit/fx-screens.test.ts.
import { lazy } from 'react';
import { FX_APPS, pageKeyOf, slugOf } from '@/fx/registry';
import type { CustomPageProps } from '@/pages/registry';
import type { ComponentType } from 'react';

const folders = import.meta.glob<{ default: ComponentType }>('./*/*/index.tsx');

/** Custom page key (pageKeyOf) -> the screen's component, loaded when it is first opened. */
export const FX_SCREENS: Record<string, ComponentType<CustomPageProps>> = Object.fromEntries(
  FX_APPS.flatMap(app => {
    const load = folders[`./${app.section}/${slugOf(app)}/index.tsx`];
    return load ? [[pageKeyOf(app), lazy(load)]] : [];
  })
);
