# TC-001 · fx-shell: role Home, sidebar, route guard and placeholders

- **Case id:** TC-001
- **Lane:** e2e (relay stub)
- **Module / screen:** shell · `/`, `/<office>`, `/<office>/<screen>`, `/how-it-works`
- **Spec file:** `FrontEnd/tests/e2e/fx-layout.spec.ts`, `FrontEnd/tests/e2e/workspace.spec.ts`; unit: `FrontEnd/tests/unit/fx-home.test.tsx`, `fx-screens.test.ts`
- **System:** sample data
- **Type:** functional
- **Author:** FS Sprint agent
- **Created:** 2026-12-16
- **Status:** draft
- **Writes to SAP:** no

## Purpose

Each role sees and opens only its office and Reporting; every screen is reachable, guarded and independent.

## Preconditions

| # | Condition | How to check |
|---|---|---|
| 1 | Demo users exist, password `demo` | `FrontEnd/src/fx/auth/provider.ts` |

## Test data

| Field | Technical name | Value | Source |
|---|---|---|---|
| User | user | Front Office User, Mid Office User, Back Office User | provider |
| Password | password | demo | provider |

## Steps

| # | Action | Element / argument |
|---|---|---|
| 1 | Sign in as each user | `signIn(page, 'demo', <user>)` |
| 2 | Read the Home tiles, search "approver", "net open", "zzz" | search input "Search applications" |
| 3 | Expand and collapse the sidebar sections, open Deal Approver | sidebar |
| 4 | Open BU Request Screen from its tile, read the breadcrumb, use "Back to Home" | tile, breadcrumb |
| 5 | Open `/mid-office/mo-monitor`, `/back-office/mtm`, `/nothing` | URL |
| 6 | Open `/how-it-works` | URL |
| 7 | Switch Night/Day, open the profile menu, sign out | header |

## Assertions

| # | Field / source | Expected | Read with |
|---|---|---|---|
| 1 | Home heading | "Welcome, <user>" | heading level 1 |
| 2 | Tiles | Front Office 9, Mid Office 12, Back Office 12; none of another office | `a.tile` count |
| 3 | Search "approver" | 1 tile; "zzz" shows "No matching applications or folders" | tiles, empty text |
| 4 | Open screen in sidebar | `aria-current="page"` on its link only | sidebar |
| 5 | Placeholder | ID FO001, later-phase note, breadcrumb Home / Front Office / BU Request Screen | screen |
| 6 | Other office's address | "You do not have access to this page"; unknown address "Page not found" | heading level 1 |
| 7 | How it works | 4 phases, 21 steps labelled Planned | `.fx-phase`, `.fx-step` |
| 8 | Sign-out | `/login`; `/` then redirects to `/login` | URL |

## Writes

None.

## Cleanup

None.

## Known deviations

None.

## Run history

| Date | Result | Result file | Notes |
|---|---|---|---|
