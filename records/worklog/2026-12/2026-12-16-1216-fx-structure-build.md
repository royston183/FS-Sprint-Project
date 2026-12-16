# Build FX Structure

- **Date:** 2026-12-16
- **Started:** 12:16
- **Application:** FX Structure
- **System:** DS4_100_NIIF (DS4 / client 100)
- **Modules:** <module ids>
- **Requested by:** Royston Dsouza ("# FX Structure – Application Purpose ## Purpose FX Structure is a centralized Foreign Exchange (FX) and Treasury Management application designed to streamline the end-to-end FX deal lifecycle across Front Office, Mid Office and Back Office operations, along with a common Reporting section. The application will provide a unified workspace for managing Business Unit hedge requests, deal approvals, 360T integration, deal confirmations, settlements, terminations, MTM valuations and payment monitoring. ## Modules and Screens ### 1. Front Office Responsible for initiating, approving and confirming business unit hedge requests. - BU Request Screen - Deal Approver - BU Request Confirmation ### 2. Mid Office Responsible for trade execution coordination, deal verification, confirmations and settlement processing. - Send Request to 360T - Forward Deal Confirmation - Termination Confirmation - MO Monitor - Forward Settlement - Forward Settlement Confirmation ### 3. Back Office Responsible for deal creation, bank settlements, transaction corrections, valuations and payment processing. - Bank Settlement - Deal Creation - Forward Error Correction - Termination - MTM - Payment Monitor ### 4. Reporting Provides centralized visibility into FX transactions, outstanding exposures, hedge positions and settlements. - Open Forwards - Open Hedge Requests - Forward Dashboard - Bankwise Settlement - NOP (Net Open Position) - Front Office Dashboard ## User Access The application will support three role-based users: | User ID | Password | Access | |---|---|---| | Front Office User | demo | Front Office & Reporting | | Mid Office User | demo | Mid Office & Reporting | | Back Office User | demo | Back Office & Reporting | Each user will have a dedicated dashboard and left navigation panel displaying their authorized applications. ## Data Requirements The application will eventually manage the following data: - Business unit and company details - Hedge requests and underlying exposures - FX deal and transaction details - Currency pairs, exchange rates and notional amounts - Counterparty and bank details - Deal dates, maturity dates and settlement dates - 360T trade execution details - Approval and confirmation statuses - Termination and settlement details - MTM valuations and payment information - Outstanding positions and net open exposures - Transaction lifecycle and audit history ## Technical and UI Reference Reference application: `C:\Users\FSL072 ROYSTON DSOUZ\Desktop\sod-mon` The application must follow the existing reference project's technology stack, frameworks, libraries, architecture, folder structure, UI components, styling, themes and navigation patterns. ## Initial Development Scope The current objective is to establish the main application framework, including authentication, role-based authorization, dashboards, sidebar navigation and independently routed placeholders for all 21 screens. Each screen must be structured as an independent, reusable and maintainable sub-application that can be developed incrementally without impacting the main application. Detailed business functionality, data models, transaction processing, SAP integration and 360T integration will be implemented in subsequent development phases. The main application should serve as a scalable foundation for the complete FX Treasury Management ecosystem.")

## Scope

<One paragraph: what is built or changed, and what is out of scope.>

## Open questions

| # | Question | Answer | Answered on |
|---|---|---|---|
| 1 | | | |

## Todo

- [ ] 1. OData first: each SAP module's service agreed (an existing service, or a new RAP service whose read side is built and published now); `$metadata` and a read of every entity set tested
- [ ] 2. Contracts and `services.json` entries generated from `$metadata`; source `sap` (modules on the application's own data keep sample data)
- [ ] 3. Screens designed from the real SAP data and listed with Gallery ids and field types (columns, filters, value lists, KPIs and the Overview from what SAP holds), with the navigation plan: every link and click target, pop-up or page and why, and the Back target of each drill page (`APPLICATION.md` Navigation plan); the Overview plan asked in the same question as the screens (the Overview rule) and recorded in `APPLICATION.md` Open questions, so the Overview is built with the screens
- [ ] 4. Screens built on the live SAP data (read only), light and dark
- [ ] 5. Overview built from the live screens: its plan agreed with the person (or "no Overview" recorded in `APPLICATION.md` Open questions), then built as a dashboard module with its own id, named by the overview page's `module` in `config/catalog.ts`, light and dark
- [ ] 6. v001 shown (screenshots light and dark; the person opens it with FS Sprint's Run locally, never a local URL); the answer recorded verbatim in `APPLICATION.md` Approvals
- [ ] 7. SAP writes (the RAP write side, create, change, delete and actions), each write test with the person's SAP write approval (only after 6 is approved)
- [ ] 8. Rules and tests
- [ ] 9. Live read-only check
- [ ] 10. `APPLICATION.md` status and the application log updated (stand-alone; under FS Sprint: `set_milestone`) (proofs: `docs/application-status.md`)
- [ ] 11. Commit (on request)

## Object list

| Object | Type | Package | Transport | Status |
|---|---|---|---|---|
| `FrontEnd/src/modules/<id>/` | MODULE/<kind> | app | — | sample data / `sap` / `app` |
| `ZFS_SB_<Entity>_O4_API` | SRVB | ZFS_<AREA>_<APP> | <transport> | built / published |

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
