# FX Structure

A central Foreign Exchange and Treasury Management workspace for the Front Office, Mid Office and Back Office, with a
common Reporting section. Records: `APPLICATION.md` and `records/`.

Phase 1 is the **framework** only: sign-in with three role users, role-based navigation and route protection, a Home
page per role, a central registry of 21 screens and one independent placeholder per screen. The business functions
(hedge requests, approvals, 360T, confirmations, settlements, MTM, payments, reports) and the SAP connection come in
later phases.

It is a front end only application: a static site (Vite + React, Tile theme) with no BackEnd and no database. Its
look, shell and controls are those of the SAP Standalone Application template @ f36965f.

## Run

FS Sprint installs and starts the application for you (Run locally). Stand-alone:

```powershell
npm run install:all
npm run dev     # http://127.0.0.1:3100, opens the sign-in page
```

## Sign in

Pick a user, enter `demo` and the captcha.

| User | Password | Opens |
|---|---|---|
| Front Office User | demo | Front Office and Reporting |
| Mid Office User | demo | Mid Office and Reporting |
| Back Office User | demo | Back Office and Reporting |

These are demonstration logins checked in the browser. They gate the screens; they are not production security.

## What is in it

- **Header:** user, office role, Day/Night switch, profile menu, sign-out; breadcrumbs `Home / <office> / <screen>`.
- **Sidebar:** Home, How it works, and the user's office and Reporting as expandable sections; the open screen is marked.
  It collapses to a rail, and becomes a menu on a narrow screen.
- **Home:** welcome, office role, Operational and Reporting tiles of that role, and a search over their names and
  descriptions.
- **21 screens**, each an independent placeholder in `FrontEnd/src/fx/screens/<office>/<slug>/`:

  | Office | Screens |
  |---|---|
  | Front Office (FO) | BU Request Screen, Deal Approver, BU Request Confirmation |
  | Mid Office (MO) | Send Request to 360T, Forward Deal Confirmation, Termination Confirmation, MO Monitor, Forward Settlement, Forward Settlement Confirmation |
  | Back Office (BO) | Bank Settlement, Deal Creation, Forward Error Correction, Termination, MTM, Payment Monitor |
  | Reporting (RP) | Open Forwards, Open Hedge Requests, Forward Dashboard, Bankwise Settlement, NOP (Net Open Position), Front Office Dashboard |

- **Route guard:** a role that opens another office's address sees "You do not have access to this page"; an address
  that is not in the registry shows "Page not found". Both lead back to Home.
- **How it works:** the planned flow in four phases, with the screens as steps.
- The template's Settings pages are not part of the navigation.

## Where things are

```
FrontEnd/src/fx/registry.ts     the one list of sections and screens (ID, name, route, roles, sequence, active)
FrontEnd/src/fx/auth/           provider.ts (the users, the only file to replace for SSO) and session.ts
FrontEnd/src/fx/layout/         shell, sidebar, header, route guard, placeholder screen, styles
FrontEnd/src/fx/pages/          Home and How it works
FrontEnd/src/fx/screens/        one folder per screen, discovered by the registry's route
FrontEnd/src/config/catalog.ts  generated from the registry
docs/fx-adding-a-screen.md      how to add or build out a screen
```

## Add a screen

One registry entry and one folder. Steps and the checklist are in `docs/fx-adding-a-screen.md`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | The FrontEnd (Vite, 127.0.0.1:3100) |
| `npm run verify` | Typecheck, lint, unit tests (with the conformance check) and the production build |
| `npm run e2e` | Playwright tests in Microsoft Edge |

## Security

Demo only. The sign-in is checked in the browser and the route guard runs in the browser: a person who can change
the page's code can bypass both. Before real data is shown, replace `FrontEnd/src/fx/auth/provider.ts` with enterprise
sign-in, SAP authentication or SSO, and enforce the roles on the server that supplies the data.
