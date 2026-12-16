# Build FX Structure

- **Date:** 2026-12-16
- **Started:** 12:16
- **Application:** FX Structure
- **System:** DS4_100_NIIF (DS4 / client 100)
- **Modules:** <module ids>
- **Requested by:** Royston Dsouza ("# FX Structure – Application Purpose ## Purpose FX Structure is a centralized Foreign Exchange (FX) and Treasury Management application designed to streamline the end-to-end FX deal lifecycle across Front Office, Mid Office and Back Office operations, along with a common Reporting section. The application will provide a unified workspace for managing Business Unit hedge requests, deal approvals, 360T integration, deal confirmations, settlements, terminations, MTM valuations and payment monitoring. ## Modules and Screens ### 1. Front Office Responsible for initiating, approving and confirming business unit hedge requests. - BU Request Screen - Deal Approver - BU Request Confirmation ### 2. Mid Office Responsible for trade execution coordination, deal verification, confirmations and settlement processing. - Send Request to 360T - Forward Deal Confirmation - Termination Confirmation - MO Monitor - Forward Settlement - Forward Settlement Confirmation ### 3. Back Office Responsible for deal creation, bank settlements, transaction corrections, valuations and payment processing. - Bank Settlement - Deal Creation - Forward Error Correction - Termination - MTM - Payment Monitor ### 4. Reporting Provides centralized visibility into FX transactions, outstanding exposures, hedge positions and settlements. - Open Forwards - Open Hedge Requests - Forward Dashboard - Bankwise Settlement - NOP (Net Open Position) - Front Office Dashboard ## User Access The application will support three role-based users: | User ID | Password | Access | |---|---|---| | Front Office User | demo | Front Office & Reporting | | Mid Office User | demo | Mid Office & Reporting | | Back Office User | demo | Back Office & Reporting | Each user will have a dedicated dashboard and left navigation panel displaying their authorized applications. ## Data Requirements The application will eventually manage the following data: - Business unit and company details - Hedge requests and underlying exposures - FX deal and transaction details - Currency pairs, exchange rates and notional amounts - Counterparty and bank details - Deal dates, maturity dates and settlement dates - 360T trade execution details - Approval and confirmation statuses - Termination and settlement details - MTM valuations and payment information - Outstanding positions and net open exposures - Transaction lifecycle and audit history ## Technical and UI Reference Reference application: `C:\Users\FSL072 ROYSTON DSOUZ\Desktop\sod-mon` The application must follow the existing reference project's technology stack, frameworks, libraries, architecture, folder structure, UI components, styling, themes and navigation patterns. ## Initial Development Scope The current objective is to establish the main application framework, including authentication, role-based authorization, dashboards, sidebar navigation and independently routed placeholders for all 21 screens. Each screen must be structured as an independent, reusable and maintainable sub-application that can be developed incrementally without impacting the main application. Detailed business functionality, data models, transaction processing, SAP integration and 360T integration will be implemented in subsequent development phases. The main application should serve as a scalable foundation for the complete FX Treasury Management ecosystem.")

## Scope

Mid Office screens MO001–MO006 (`ZFS_ST_M003`, `M005`, `M017`, `M016`, `M031`, `M007`), on branch `print-jg`.
Front Office, Back Office and Reporting are out of scope (hand-offs traced only).

## Session 2026-12-16 (Mid Office request)

- Found: this folder holds only the template (commit 77795fe, Settings page only). It has no base app, roles or Mid
  Office tiles. The agent runs no Git: fetch, merge or branch inspection was not done. The sod-mon reference
  (`C:\Users\FSL072 ROYSTON DSOUZ\Desktop\sod-mon`) is outside this folder and could not be read, so no visual
  comparison was done.
- The Modules and Screens tables were empty because nothing is built. They now list the six planned Mid Office modules.
- SAP (read-only): the six programs exist in package `ZFS_ST` on DS4/100. TOP, F01 and main includes were analysed by
  three read-only helpers. The SMW0 HTML, Dynpro 9000 and GUI status 111 are not readable. The mapping is in
  `records/fx-structure-spec.md`.
- OData: `find_services` found no RAP binding for ZFS_ST, 360T, MT300, FWD or SETTLE. The Gateway catalogue search
  returned HTTP 500.
- Area code TRM is listed in the naming document.
- Open questions 1–8 are recorded in `APPLICATION.md`. Nothing was created on SAP. No app code was changed.

## Session 2026-12-16 (Mid Office build, sample data)

- Built the six Mid Office modules (one per screen) on deterministic SAMPLE data, as the request asked where SAP is
  missing: mo001 (`ZFS_ST_M003`), mo002 (`M005`), mo003 (`M017`), mo004 (`M016`, a line-item report), mo005 (`M031`),
  mo006 (`M007`). Shared code in `FrontEnd/src/modules/mid-office/` (lookups, settlement rules, sample data).
- Catalogue: rail page "Mid Office" (`/mid-office`, icon workflow) between Overview and Settings, six applications with
  their own icons. Registered in `modules/registry.ts` and `modules/server-registry.ts` (no `source`: sample data).
- No services.json entry: no Mid Office OData service exists. The contracts use placeholder names
  (`PENDING_MID_OFFICE_SERVICE`). Exact missing object: a read-only OData V4 RAP binding over `ZFS_ST_T001`,
  `ZFS_ST_FWD_CDS`, `ZFS_ST_T002`, `ZFS_ST_T004`/`T005`, `ZFS_TRMT007`/`008`/`010` and `ZFS_NY_TRMT006`; it blocks every
  SAP read of MO001–MO006, and its RAP actions block every SAP write.
- Role guards: none exist in this folder; none added (base app). Demo login untouched. Open question 9.
- Git: not run (agent rule); remote, branch and base not checked. Open question 10.
- Unit tests: `FrontEnd/tests/unit/mid-office.test.ts` (catalogue routes and order, settlement rules and messages,
  every action on sample data, seed determinism and key consistency). Not run by the agent: FS Sprint runs verify.
- Checks so far are all on sample data; nothing was checked against SAP. Nothing was created or changed on SAP.
- Shared files for Royston to review: `FrontEnd/src/config/catalog.ts`, `FrontEnd/src/modules/registry.ts`,
  `FrontEnd/src/modules/server-registry.ts` (now imports `MODULES` from `registry.ts`), `FrontEnd/src/pages/registry.ts`
  (first entry in `CUSTOM_PAGES`), `APPLICATION.md`.
- Overview and How it works answered (Open question 11): Overview "Leave to base owner (Recommended)", so the overview
  page is unchanged; How it works "Add in Mid Office (Recommended)".
- Built "How Mid Office Works" (`/mid-office/how-it-works`) as a custom page (`FrontEnd/src/pages/mid-office-flow/`):
  the template's FlowChart with the four agreed phases, each step and action linking to its screen; Back Office steps
  shown as hand-offs without links; the deal and settlement status lists from `mid-office/lookups.ts`. The template has
  no declarative How it works page in this folder, so a custom page was used. Icon `documents` (siblings keep theirs).
- Tests: `mid-office.test.ts` now expects seven Mid Office entries (six screens plus the page) with seven icons;
  new `FrontEnd/tests/unit/mid-office-flow.test.tsx` (registered, URL, four phases, links, render). Not run by the
  agent: FS Sprint runs verify.

## Session 2026-12-16 (run locally)

- Person asked to run the app in the browser. The agent's `npm --prefix … run install:all` was refused by FS Sprint (no
  npm from the agent); no packages are installed yet (no `node_modules` in root, FrontEnd or BackEnd); Node v22.23.4 present.
- Person could not find FS Sprint's Run locally button and asked for a button. Added `Run locally.cmd` at the root
  (double-click: installs packages on first run, then `npm run dev`). A convenience launcher, not app code; not run by
  the agent. The person may keep it out of Git.

## Open questions

See `APPLICATION.md` Open questions 1–11 and "Pending (shown at UI approval)".

## Todo

- [ ] 1. OData first: each SAP module's service agreed (an existing service, or a new RAP service whose read side is built and published now); `$metadata` and a read of every entity set tested (blocked: no Mid Office service, Open question 2)
- [ ] 2. Contracts and `services.json` entries generated from `$metadata`; source `sap` (modules on the application's own data keep sample data)
- [x] 3. Screens designed and listed with Gallery ids and field types, with the navigation plan (`APPLICATION.md` Screens and Navigation plan); built from the SAP programs on sample data, not yet from live SAP data
- [ ] 4. Screens built on the live SAP data (read only), light and dark
- [x] 5. Overview: "Leave to base owner (Recommended)" recorded in `APPLICATION.md` Open question 11; How it works built inside Mid Office
- [ ] 6. v001 shown (screenshots light and dark; the person opens it with FS Sprint's Run locally, never a local URL); the answer recorded verbatim in `APPLICATION.md` Approvals
- [ ] 7. SAP writes (the RAP write side, create, change, delete and actions), each write test with the person's SAP write approval (only after 6 is approved)
- [ ] 8. Rules and tests (sample-data unit tests written; live tests pending SAP)
- [ ] 9. Live read-only check
- [ ] 10. `APPLICATION.md` status and the application log updated (stand-alone; under FS Sprint: `set_milestone`) (proofs: `docs/application-status.md`)
- [ ] 11. Commit (on request)

## Object list

| Object | Type | Package | Transport | Status |
|---|---|---|---|---|
| `FrontEnd/src/modules/mo001/` | MODULE/object | app | — | sample data |
| `FrontEnd/src/modules/mo002/` | MODULE/object | app | — | sample data |
| `FrontEnd/src/modules/mo003/` | MODULE/object | app | — | sample data |
| `FrontEnd/src/modules/mo004/` | MODULE/report | app | — | sample data |
| `FrontEnd/src/modules/mo005/` | MODULE/object | app | — | sample data |
| `FrontEnd/src/modules/mo006/` | MODULE/object | app | — | sample data |
| `FrontEnd/src/pages/mid-office-flow/` | PAGE/custom | app | — | static (no data) |

No RAP object was created for this application: nothing was created or changed on SAP.

Every RAP object built for this application is listed here, one row each (names: `docs/naming-conventions.md`). The columns match SAP Development's worklogs.

## Delivery checks

- [ ] UI approved on the live SAP data (OData first; modules on the application's own data on sample data), before any SAP write (`APPLICATION.md` Approvals, verbatim)
- [ ] Look from ALM: `FrontEnd/src/styles/*.css` unchanged, ALM class names only
- [ ] Login kept (`/login`, `demo` / `demo` and the captcha); SAP account in Settings → SAP Connection
- [ ] Structure and stack as `docs/stack-and-structure.md` (the conformance test in `verify` passes); SAP only from the browser, through the relay; the FrontEnd static
- [ ] Every `check()` runs in the browser before every write, and again in the BackEnd for `app` modules
- [ ] `sap-client=100`, `srvd_a2x` URLs, `$batch` with one changeset, ETag from `@odata.etag`
- [ ] `npm run verify` green
- [ ] `npm run e2e` green
- [ ] `npm run test:live` read-only PASS on DS4 / client 100 (or "n/a: no SAP module", with the reason)
- [ ] No write to SAP without explicit approval (or "n/a: read-only")
- [ ] `.env.local`, `DB/app.db`, `.mcp.json` not committed

## Evidence

Screenshots on sample data go in `records/worklog/<YYYY-MM>/evidence/<this file's stem>/` and are committed.
Screenshots with live SAP data go in `records/evidence/` (git-ignored).

## Lessons raised

Entries added to `records/lessons/lessons-ledger.md` during this activity: L-…
