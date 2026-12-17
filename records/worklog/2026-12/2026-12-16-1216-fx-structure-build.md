# Build FX Structure

- **Date:** 2026-12-16
- **Started:** 12:16
- **Application:** FX Structure
- **System:** DS4_100_NIIF (DS4 / client 100)
- **Modules:** <module ids>
- **Requested by:** Royston Dsouza ("# FX Structure – Application Purpose ## Purpose FX Structure is a centralized Foreign Exchange (FX) and Treasury Management application designed to streamline the end-to-end FX deal lifecycle across Front Office, Mid Office and Back Office operations, along with a common Reporting section. The application will provide a unified workspace for managing Business Unit hedge requests, deal approvals, 360T integration, deal confirmations, settlements, terminations, MTM valuations and payment monitoring. ## Modules and Screens ### 1. Front Office Responsible for initiating, approving and confirming business unit hedge requests. - BU Request Screen - Deal Approver - BU Request Confirmation ### 2. Mid Office Responsible for trade execution coordination, deal verification, confirmations and settlement processing. - Send Request to 360T - Forward Deal Confirmation - Termination Confirmation - MO Monitor - Forward Settlement - Forward Settlement Confirmation ### 3. Back Office Responsible for deal creation, bank settlements, transaction corrections, valuations and payment processing. - Bank Settlement - Deal Creation - Forward Error Correction - Termination - MTM - Payment Monitor ### 4. Reporting Provides centralized visibility into FX transactions, outstanding exposures, hedge positions and settlements. - Open Forwards - Open Hedge Requests - Forward Dashboard - Bankwise Settlement - NOP (Net Open Position) - Front Office Dashboard ## User Access The application will support three role-based users: | User ID | Password | Access | |---|---|---| | Front Office User | demo | Front Office & Reporting | | Mid Office User | demo | Mid Office & Reporting | | Back Office User | demo | Back Office & Reporting | Each user will have a dedicated dashboard and left navigation panel displaying their authorized applications. ## Data Requirements The application will eventually manage the following data: - Business unit and company details - Hedge requests and underlying exposures - FX deal and transaction details - Currency pairs, exchange rates and notional amounts - Counterparty and bank details - Deal dates, maturity dates and settlement dates - 360T trade execution details - Approval and confirmation statuses - Termination and settlement details - MTM valuations and payment information - Outstanding positions and net open exposures - Transaction lifecycle and audit history ## Technical and UI Reference Reference application: `C:\Users\FSL072 ROYSTON DSOUZ\Desktop\sod-mon` The application must follow the existing reference project's technology stack, frameworks, libraries, architecture, folder structure, UI components, styling, themes and navigation patterns. ## Initial Development Scope The current objective is to establish the main application framework, including authentication, role-based authorization, dashboards, sidebar navigation and independently routed placeholders for all 21 screens. Each screen must be structured as an independent, reusable and maintainable sub-application that can be developed incrementally without impacting the main application. Detailed business functionality, data models, transaction processing, SAP integration and 360T integration will be implemented in subsequent development phases. The main application should serve as a scalable foundation for the complete FX Treasury Management ecosystem.")

## Scope

Phase 1: the application framework of FX Structure (Front end only, no SAP call): login with three role users, role-based navigation and route protection, role Home pages with tiles, a central registry of the 21 screens, one independent placeholder per screen, How it works, README and a guide to adding a screen. Out of scope: any business function, data, SAP, 360T, bank or database work.

## Open questions

| # | Question | Answer | Answered on |
|---|---|---|---|
| 1 | Layers | Front end only | 2026-12-16 |
| 2 | Home plan | Build as planned | 2026-12-16 |
| 3 | How it works page | Build as planned | 2026-12-16 |
| 4 | Captcha on login | Keep | 2026-12-16 |
| 5 | Template Settings pages in navigation | Remove for now | 2026-12-16 |

The screen check had reported a console error from the generated SAP stand-in ("services.json needs an import attribute"). `FrontEnd/src/config/services.ts` now imports the file with `with { type: 'json' }`; the next screen check confirms it.

## Todo

- [x] 1. Plan and records; brand and login texts (`app.config.ts`); central registry (`fx/registry.ts`); isolated authentication provider and session (`fx/auth/`); unit tests and a login text e2e
- [x] 2. Login page with user dropdown, password Show/Hide, captcha, validation messages (`LoginView.tsx`, `useLoginForm.ts` use `fx/auth`); login unit tests and e2e `support.ts` signIn (user dropdown) updated; `workspace.spec.ts` no longer clicks "All applications" (a link of the template's built Overview, replaced by Home in item 4)
- [x] 3. Main layout: header (user, office role, theme switch, profile menu, sign-out), collapsible sidebar with expandable sections and active state, breadcrumbs; catalogue generated from the registry; Settings pages removed from the navigation (`fx/layout/`, `config/catalog.ts`)
- [x] 4. Role Home (Overview): welcome, office role, Operational and Reporting tiles, search (`fx/pages/Home.tsx`)
- [x] 5. The 21 independent placeholder screens (`fx/screens/<office>/<slug>/`), role route guard (`fx/layout/FxContent.tsx`), unauthorised and unknown-route pages
- [x] 6. How it works page (`fx/pages/HowItWorks.tsx`)
- [x] 7. Template tests that named the samples updated (`overview-pending`, `normal-overview`, `normal-shell`, e2e `workspace.spec.ts`); new `fx-screens.test.ts`, `fx-home.test.tsx`, e2e `fx-layout.spec.ts`; README and `docs/fx-adding-a-screen.md` written
- [x] 8. v001 shown (light and dark); the person answered "Approved as shown (Recommended)". The Approvals row in `APPLICATION.md` is FS Sprint's to fill, after verify and the UI check pass on the current files
- [x] 9. `config/services.ts` imports `services.json` with `with { type: 'json' }`, which clears the "needs an import attribute" console error (2026-12-16 15:54+)

### Phase 2: functional screens (one per turn, in this order)

- [x] 10a. FO001 BU Request Screen (ZFS_ST_M001) built on the labelled mock (2026-12-16): list (KPIs, status tabs, filters), request page (create, display, correct and resubmit status 03), rules `fx/hedge/bu-request-rules.ts`, service interface `fx/hedge/service.ts`, mock `fx/mock/bu-request-mock.ts`, styles in `fx/layout/fx.css`; unit test `tests/unit/bu-request-rules.test.ts`, e2e `tests/e2e/fx-bu-request.spec.ts`; `fx-layout.spec.ts` placeholder test now uses Deal Approver (FO002). `npm run verify` passed; the UI check could not start (EPERM creating `.fs-sprint/ui-check/data`), FS Sprint retries it. — FS Sprint test 17-12-2026 11:54: PASS
- [ ] 10b. FO001 live read: six CDS interface views active; service definition `ZFS_SD_FXBUREQUEST` and binding `ZFS_SB_FXBUREQUEST_O4_API` still NOT created (need VS Code ADT; the hook refuses RAP objects through the built-in connector while it is not connected); then publish, test_api, generate_contract, SAP adapter in `fx/hedge/service.ts`. SAP writes only after UI approval and the person's SAP write approval
- [x] 11. FO002 Deal Approver (ZFS_ST_M027) built on the labelled mock (2026-12-16), as the person asked ("leave FO001 on the mock and build FO002 Deal Approver next."): list with KPIs, status tabs, filters, checkboxes on pending rows, bulk Approve / Send for correction, display and decision pop-ups; rules `fx/hedge/deal-approver-rules.ts`, service `fx/hedge/deal-approver-service.ts`, mock `fx/mock/deal-approver-mock.ts` (shares the BU Request mock); unit test `tests/unit/deal-approver-rules.test.ts`, e2e `tests/e2e/fx-deal-approver.spec.ts`; `fx-layout.spec.ts` placeholder checks now use FO003 — FS Sprint test 17-12-2026 11:54: PASS
- [ ] 12. FO003 BU Request Confirmation (ZFS_ST_M002)
- [ ] 13. BO002 Deal Creation (ZFS_ST_M004)
- [ ] 14. BO001 Bank Settlement (ZFS_ST_M018)
- [ ] 15. BO003 Forward Error Correction (ZFS_ST_M011)
- [ ] 16. BO004 Termination (ZFS_ST_M015)
- [ ] 17. BO005 MTM (ZFS_ST_M010)

Item 10b, 2026-12-16 (request "add real data in the BU Request Screen"): createObject for SRVD `ZFS_SD_FXBUREQUEST` was refused again (VS Code ADT adt-mcp not connected, RAP is never built through the built-in connector); its ADT tools are not offered. Nothing created. The person chose to connect VS Code ADT (SAP ADT extension, `adt.mcpServer.enabled`, log on to DS4_100_NIIF) and re-send the request in a new task. Next: service definition exposing the six interface views, binding `ZFS_SB_FXBUREQUEST_O4_API` (V4, UI), publish, test_api, generate_contract for `fx-bu-request`, SAP adapter in `fx/hedge/service.ts`.

Item 10b, 2026-12-16 18:25 (request "add real data by creating OData", repeated): adt-mcp tools still not offered; createObject for SRVD `ZFS_SD_FXBUREQUEST` refused by the hook again; nothing created, no app change. `ZFIN_HEDGE_API_V4` (FinancialHedge, 1 row of a treasury hedge deal) does not fit BU requests. The person chose again "Connect ADT, then re-send".

Item 10b, 2026-12-16 (person asked "my local ADT is saved but still why no real data is been fetched?"): the screens still read the mock because `ZFS_SD_FXBUREQUEST` and `ZFS_SB_FXBUREQUEST_O4_API` do not exist on SAP (searchObject finds nothing) and no SAP adapter is wired. The built-in connector answers (healthcheck healthy) but the VS Code ADT tools (adt-mcp) are still not offered to this task, so the service was not created. The person chose the built-in connector; createObject for SRVD `ZFS_SD_FXBUREQUEST` was refused by the hook ("VS Code ADT (adt-mcp) is not connected, and RAP objects are never built through the built-in connector"). Nothing created; no workaround tried. Needs the SAP ADT extension's MCP server connected to this task (a new task after Stop and Continue).

Notes for item 10: the V2 service `ZFS_ST_BU_REQ_SRV` returns HTTP 500 for a 200-row read (`last_dump`: unknown); `ZFS_ST_HEDGE_SRV` returns 501; `find_services` fails on the Gateway catalogue (HTTP 500). Activation warnings on `ZFS_I_FxCompanyCode`: search help of Currency is not inherited (accepted, one fix attempt not needed for a read view). No ledger entry yet: no new SAP lesson beyond the hook rule.

<!-- fs-sprint:sap-objects -->
## SAP objects

Kept by FS Sprint from the tool results (activate, create, publish). Read this instead of listing packages or reading sources. Do not edit it.

| Name | Type | Package | Status | Published | Changed |
|---|---|---|---|---|---|
| ZFS_I_FXSTATUS | CDS view | ZFS_ST | active | - | 16-12-2026 17:10 |
| ZFS_I_FXBUREQUEST | CDS view | ZFS_ST | active | - | 16-12-2026 17:11 |
| ZFS_I_FXBUDOCUMENT | CDS view | ZFS_ST | active | - | 16-12-2026 17:11 |
| ZFS_I_FXCOMPANYCODE | CDS view | ZFS_ST | active | - | 16-12-2026 17:11 |
| ZFS_I_FXBUSINESSUNIT | CDS view | ZFS_ST | active | - | 16-12-2026 17:11 |
| ZFS_I_FXCURRENCY | CDS view | ZFS_ST | active | - | 16-12-2026 17:11 |
<!-- /fs-sprint:sap-objects -->

## Object list

| Object | Type | Package | Transport | Status |
|---|---|---|---|---|
| `FrontEnd/src/modules/<id>/` | MODULE/<kind> | app | — | sample data / `sap` / `app` |
| `ZFS_I_FxStatus` | DDLS (view entity over ZFS_ST_T002) | ZFS_ST | DS4K907708 | active |
| `ZFS_I_FxBuRequest` | DDLS (view entity over ZFS_ST_T001) | ZFS_ST | DS4K907708 | active |
| `ZFS_I_FxBuDocument` | DDLS (view entity over ZFS_ST_T003) | ZFS_ST | DS4K907708 | active |
| `ZFS_I_FxCompanyCode` | DDLS (ZFS_DEMO_T123 with T001) | ZFS_ST | DS4K907708 | active, warning: Currency search help not inherited |
| `ZFS_I_FxBusinessUnit` | DDLS (TVARVC ZFS_ST_BU_MASTER) | ZFS_ST | DS4K907708 | active |
| `ZFS_I_FxCurrency` | DDLS (TCURC, TCURT, TCURX) | ZFS_ST | DS4K907708 | active |
| `ZFS_SD_FXBUREQUEST` | SRVD | ZFS_ST | DS4K907708 | NOT created (needs VS Code ADT) |
| `ZFS_SB_FXBUREQUEST_O4_API` | SRVB | ZFS_ST | DS4K907708 | NOT created, not published |

Every RAP object built for this application is listed here, one row each (names: `docs/naming-conventions.md`). The columns match SAP Development's worklogs.

## OData API test

<!-- fs-sprint:odata-test -->
FS Sprint calls every published service before the work counts as done.
<!-- /fs-sprint:odata-test -->

<!-- fs-sprint:odata-test ZFIN_HEDGE_API_V4 -->
**ZFIN_HEDGE_API_V4: PASS**. Tested by FS Sprint on 16-12-2026 18:23: `/sap/opu/odata4/sap/zfin_hedge_api_v4/srvd/sap/zfin_hedge_srv/0001/`

- $metadata: HTTP 200, entity sets FinancialHedge
- FinancialHedge?$top=1: HTTP 200, 1 row read
<!-- /fs-sprint:odata-test ZFIN_HEDGE_API_V4 -->

<!-- fs-sprint:odata-test ZFS_ST_BU_REQ_SRV -->
**ZFS_ST_BU_REQ_SRV: PASS**. Tested by FS Sprint on 17-12-2026 11:54: `/sap/opu/odata/sap/ZFS_ST_BU_REQ_SRV/`

- $metadata: HTTP 200, entity sets HEDGESet
- HEDGESet?$top=1: HTTP 200, 1 row read
<!-- /fs-sprint:odata-test ZFS_ST_BU_REQ_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_HEDGE_SRV -->
**ZFS_ST_HEDGE_SRV: FAIL**. Tested by FS Sprint on 16-12-2026 16:59: `/sap/opu/odata/sap/ZFS_ST_HEDGE_SRV/`

- $metadata: HTTP 200, entity sets HedgeDecisionSet
- HedgeDecisionSet?$top=1: HTTP 501: Method 'HEDGEDECISIONSET_GET_ENTITYSET' not implemented in data provider class
<!-- /fs-sprint:odata-test ZFS_ST_HEDGE_SRV -->

## Delivery checks

- [ ] UI approved on the live SAP data (OData first; modules on the application's own data on sample data), before any SAP write (`APPLICATION.md` Approvals, verbatim)
- [x] Look from ALM: `FrontEnd/src/styles/*.css` unchanged, ALM class names only
- [ ] Login kept (`/login`, `demo` / `demo` and the captcha); SAP account in Settings → SAP Connection
- [ ] Structure and stack as `docs/stack-and-structure.md` (the conformance test in `verify` passes); SAP only from the browser, through the relay; the FrontEnd static
- [ ] Every `check()` runs in the browser before every write, and again in the BackEnd for `app` modules
- [ ] `sap-client=100`, `srvd_a2x` URLs, `$batch` with one changeset, ETag from `@odata.etag` — FS Sprint check 17-12-2026 11:38: the latest FS Sprint OData run FAILED
- [x] `npm run verify` green
- [ ] `npm run e2e` green
- [ ] `npm run test:live` read-only PASS on DS4 / client 100 (or "n/a: no SAP module", with the reason)
- [ ] No write to SAP without explicit approval (or "n/a: read-only")
- [x] `.env.local`, `DB/app.db`, `.mcp.json` not committed

<!-- fs-sprint:delivery-checks -->
Checked by FS Sprint through ADT on 17-12-2026 11:38. No agent was used.

| Object | Type | Syntax | Inactive | ATC P1 / P2 / P3 | ABAP Unit | Transport | Published |
|---|---|---|---|---|---|---|---|
| ZFS_I_FXSTATUS | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZFS_I_FXBUREQUEST | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZFS_I_FXBUDOCUMENT | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZFS_I_FXCOMPANYCODE | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZFS_I_FXBUSINESSUNIT | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZFS_I_FXCURRENCY | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
<!-- /fs-sprint:delivery-checks -->

## Evidence

Screenshots on sample data go in `records/worklog/<YYYY-MM>/evidence/<this file's stem>/` and are committed.
Screenshots with live SAP data go in `records/evidence/` (git-ignored).

## Lessons raised

Entries added to `records/lessons/lessons-ledger.md` during this activity: L-…

- FS Sprint switched the application to front end only (BackEnd and DB removed)
