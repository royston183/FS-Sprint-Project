# Adding a screen to FX Structure

Every screen is one entry in the registry and one folder. Nothing else lists screens: the sidebar, the Home tiles,
the search, the route guard, the breadcrumbs and the catalogue are all generated from the registry.

## 1. Add the registry entry

In `FrontEnd/src/fx/registry.ts`, add a line to `FX_APPS` with `define(...)`:

```ts
define('MO007', 'mid-office', 'rate-fixing', 7, 'Rate Fixing', 'schedule', 'Fix the rate of a forward deal.'),
```

| Argument | Meaning |
|---|---|
| id | Screen ID, unique: office prefix (FO, MO, BO, RP) and a number |
| section | `front-office`, `mid-office`, `back-office` or `reporting` |
| slug | The last part of the route: `/<section>/<slug>`, lower case with hyphens, unique in the section |
| sequence | Position in its section (sidebar and tile order) |
| name, description | Shown on tiles, in the sidebar, in the breadcrumb, in the search and on the screen |
| icon | An icon name of the template (`IconName` in `src/config/catalog.ts`); no two sibling screens share an icon |

A screen of an office is open to that office's role only; a Reporting screen is open to all three roles. To limit or
extend a screen, change `roles` in `define`. To hide a screen without deleting it, set `active: false`: it leaves the
sidebar, the tiles and the search, and its route is refused.

## 2. Add the screen folder

Create `FrontEnd/src/fx/screens/<section>/<slug>/index.tsx` with a default export. Start with the placeholder:

```tsx
import { PlaceholderScreen } from '@/fx/layout/PlaceholderScreen';

export default function Screen() {
  return <PlaceholderScreen screenId="MO007" />;
}
```

The screen is discovered by its folder (`src/fx/screens/index.ts`) and registered under the key `fx-<id lower case>`,
for example `fx-mo007`. You do not edit `catalog.ts`, `pages/registry.ts` or the sidebar.

## 3. Build out the screen

Replace the placeholder inside its own folder only. Keep what the screen needs (components, hooks, types, styles,
tests of its own) next to `index.tsx`, so that one screen can grow without touching another or the shell. Read and
write data through the template's data client (`src/lib/client/data.ts`), as `docs/how-to-add-an-application.md` says.
Use shared template controls for tables, forms, amounts and dialogs.

When the screen opens records, set how in its definition (`opens`: page, pop-up or wizard) and write the choice and
its reason in `records/fx-structure-spec.md`.

## 4. Check it

- `tests/unit/fx-screens.test.ts` fails when a registry entry has no folder, a folder has no entry or a page is not
  registered. Fix the folder or the entry; do not edit the test.
- Add a Playwright spec in `FrontEnd/tests/e2e/` that signs in as a user of the role and opens the screen.
- Update `APPLICATION.md` (Screens, Navigation plan) and `records/fx-structure-spec.md`.

## Roles and sign-in

The users and their roles are in `FrontEnd/src/fx/auth/provider.ts`. To add a role, add it to `FxRole` and `FX_ROLES`
in the registry, give it a section (or an entry in `roles`), and add a user to the provider. To move to enterprise
sign-in, SAP authentication or SSO, write another `FxAuthProvider` (`listUsers`, `authenticate`, `find`) and change
`authProvider` in that file. Nothing else changes. The route guard is in `fx/layout/FxContent.tsx`: it uses the
registry's `canOpen`, so a role change in the registry applies to the sidebar, the tiles and the guard at once.

The guard runs in the browser. When a screen shows real data, the server that supplies it must check the role too.
