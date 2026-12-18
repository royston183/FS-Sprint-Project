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

- [x] 10a. FO001 BU Request Screen (ZFS_ST_M001) built on the labelled mock (2026-12-16): list (KPIs, status tabs, filters), request page (create, display, correct and resubmit status 03), rules `fx/hedge/bu-request-rules.ts`, service interface `fx/hedge/service.ts`, mock `fx/mock/bu-request-mock.ts`, styles in `fx/layout/fx.css`; unit test `tests/unit/bu-request-rules.test.ts`, e2e `tests/e2e/fx-bu-request.spec.ts`; `fx-layout.spec.ts` placeholder test now uses Deal Approver (FO002). `npm run verify` passed; the UI check could not start (EPERM creating `.fs-sprint/ui-check/data`), FS Sprint retries it. — FS Sprint test 18-12-2026 11:41: PASS
- [x] 10b. FO001 live read: DONE through the existing V2 service `ZFS_ST_BU_REQ_SRV` (entity set HEDGESet, 31 rows; key `fx-bu-request` in `services.json`; adapter `fx/sap/bu-request-sap.ts`; details in `2026-12-17-live-read-note.md`). The list, request display and the status and company code reads show live SAP data. Still open and NOT part of this item: the V4 RAP write side (service definition `ZFS_SD_FXBUREQUEST` and binding `ZFS_SB_FXBUREQUEST_O4_API` are NOT created; they need VS Code ADT, and SAP writes come only after UI approval and the person's SAP write approval). The six CDS interface views stay active and unused for now
- [x] 11. FO002 Deal Approver (ZFS_ST_M027) built on the labelled mock (2026-12-16), as the person asked ("leave FO001 on the mock and build FO002 Deal Approver next."): list with KPIs, status tabs, filters, checkboxes on pending rows, bulk Approve / Send for correction, display and decision pop-ups; rules `fx/hedge/deal-approver-rules.ts`, service `fx/hedge/deal-approver-service.ts`, mock `fx/mock/deal-approver-mock.ts` (shares the BU Request mock); unit test `tests/unit/deal-approver-rules.test.ts`, e2e `tests/e2e/fx-deal-approver.spec.ts`; `fx-layout.spec.ts` placeholder checks now use FO003 — FS Sprint test 18-12-2026 11:41: PASS
- [x] 12. FO003 BU Request Confirmation (ZFS_ST_M002) built on the live V2 data, read only (2026-12-17), as the person asked ("can you create the further screens as well now, and do not use dummy data ..."): the Deal Approver list and pop-ups are reused with their own screen settings (`ApproverList` takes an `ApproverScreen`), listing the requests with Zflag false (M002's `zflag = abap_false`; live profile 18 false, 13 true); `BuRequest.flag` added and read in `fx/sap/bu-request-sap.ts`; Approve and Send for correction refused until the SAP write is approved. Tests: unit `bu-request-sap.test.ts` (flag), e2e `fx-bu-request-confirmation.spec.ts`; the stub marks 0000000002 as flagged; `fx-layout.spec.ts` placeholder checks now use Open Forwards (RP001), the only placeholder a Front Office user can open. FO002 and FO003 are near copies in SAP and their names may be swapped (open question 17); FO002 still shows all requests.
- [x] RP001. Open Forwards built on live V2 data, read only (2026-12-17), as the person asked ("... do the same for the REPORTING APPLICATIONS ..."; the Reporting screens now go before items 13 to 17): `ZFS_ST_SRV` (set ZFS_ST_360TSet, key `fx-forwards`, test_api PASS: 212 rows) for the requests and deals and `ZFS_ST_NEW_SRV` (ZFS_BANKSet, key `fx-banks`) for bank names, both added to `services.json`. Not usable (tried): `ZFS_ST_FWD_PCR_SRV` HTTP 501, `ZFS_ST_SETTLE_SRV` HTTP 500 SYNTAX_ERROR, `ZFS_SB_FXDEAL_O4_API` 0 rows; no published service exposes the forward deal (VTBFHA), a RAP read service over it needs VS Code ADT. Open = deal number filled and status not 14 or 15 (assumption, open question 18 and the Pending note). Files: adapter `fx/sap/forwards-sap.ts`, hook `fx/screens/reporting/use-forward-requests.ts`, screen `fx/screens/reporting/open-forwards/index.tsx`, `.fx-totals` in `fx.css`; tests: unit `forwards-sap.test.ts`, e2e `fx-open-forwards.spec.ts`, stand-ins in `fx-sap-stub.ts` (registered in `support.ts`); `fx-layout.spec.ts` placeholder checks now use Open Hedge Requests (RP002). Typecheck passed; FS Sprint runs the rest. — FS Sprint test 18-12-2026 11:41: PASS
- [x] RP002. Open Hedge Requests: built on live ZFS_ST_SRV (read only); open = no deal number and status 01, 02, 05 or 06 (assumption); screen, unit and e2e tests written, typecheck passed 2026-12-17
- [x] RP003. Forward Dashboard built on the same live reads as RP001 (`ZFS_ST_SRV`, `ZFS_ST_NEW_SRV`; no new service), read only (2026-12-17): selection (Business Unit, Company Code, Bank), six KPIs, four bar panels (maturity ladder, status, bank, currency; amounts per currency, never added), next five forwards to fall due, button to Open Forwards. Helpers `maturityKey`, `maturityLadder`, `groupRows` in `forwards-sap.ts`; styles `.fx-dash-*`, `.fx-bar-*` in `fx.css`; tests: unit `forwards-sap.test.ts` (3 new), e2e `fx-forward-dashboard.spec.ts`; `fx-layout.spec.ts` placeholder checks now use Front Office Dashboard (RP006). Open forward and "to correct" (11, 12) are assumptions for UI approval. SAP program behind the report not confirmed. — FS Sprint test 18-12-2026 11:41: PASS
- [x] RP004. Bankwise Settlement built on the same live reads as RP001 (no new service), read only (2026-12-17): the open forwards per bank with the settlement windows (past value date, next 7 days, 8 to 30 days, over 30 days), confirmed and to correct counts and the Trade Value per currency; next settlements list; selection Business Unit and Company Code. The settlement services stay unusable (`ZFS_ST_SETTLE_SRV` HTTP 500, `ZFS_ST_FWD_PCR_SRV` 501, retested 17-12-2026), so there is no paid or unpaid status: a past value date only means the deal is still open. Helpers `bankSettlement`, `settlementWindow`, `normBank` in `forwards-sap.ts`
- [x] RP005. NOP (Net Open Position) built on the same live reads, read only (2026-12-17): bought minus sold per Currency 1 of the open forwards (Long, Short, Flat), selection Business Unit, Company Code and value date horizon. Limits: the Currency 2 leg and a valuation are not available, so it is a position in Currency 1 only. Helper `netOpenPosition`, cents arithmetic `toCents` and `centsText`
- [x] RP006. Front Office Dashboard built on the same live reads, read only (2026-12-17): open hedge requests (request pipeline by status, by business unit), raised and rejected counts, open forwards by value date, latest five requests, buttons to Open Hedge Requests and Forward Dashboard. Shared bar list `fx/screens/reporting/Bars.tsx` (also used by RP003). Tests: unit `forwards-sap.test.ts` (5 new), e2e `fx-bankwise-settlement.spec.ts`, `fx-nop.spec.ts`, `fx-front-office-dashboard.spec.ts`; `fx-layout.spec.ts` placeholder test now uses MO Monitor (MO004, Mid Office user) because every Front Office screen is built. Bank numbers: ZFS_ST_T001 keeps a leading zero (`0400000000`), the bank list does not; `normBank` removes it so the names match. Typecheck passed; FS Sprint runs the rest. All six Reporting screens are now live
- [x] 13. BO002 Deal Creation (ZFS_ST_M004) built on live SAP data (2026-12-18), as the person asked ("start building the Back Office screens with read and write SAP"). Read: hedges of `ZFS_ST_SRV` in status 05 and 06 (key `fx-mid-office`), banks of `ZFS_ST_NEW_SRV` ZFS_BANKSet (key `fx-banks`). Write: Create deal = PUT of ZspotRate, ZswapRate, ZfwdRate, Zbp to `ZFS_ST_360TSet('<id>')`, handled by `ZCL_ZFS_ST_DPC_EXT~ZFS_ST_360TSET_UPDATE_ENTITY` (needs status 05 and no deal; books BAPI_FTR_FXT_CREATE, 40A / 400; sets status 07). Built and switched off (`DEAL_CREATE_WRITE_APPROVED` false), not run in SAP; the stand-ins refuse any non-GET call. Limits: status 06 is listed but SAP creates only from 05; M004's valuation class, dealer, mail and documents are not done. Files: `fx/hedge/back-office-rules.ts`, `fx/hedge/back-office-service.ts`, `fx/sap/back-office-sap.ts`, `fx/screens/back-office/deal-creation/index.tsx` and `CreateDealBar.tsx`; `HedgeWorklist` takes an `office` prop; `MoScreen` has BO002 (`MO_SCOPE`, `MO_TABS`); `.fx-bulkbar .field` style. Tests: unit `back-office.test.ts` (12 passed), e2e `fx-back-office.spec.ts`, stand-in rows `BO_HEDGE_ROWS` in `fx-sap-stub.ts`. Typecheck passed. Finding: the `MarkAsSent` import of MO001 is not in the active DPC_EXT / MPC_EXT source (reported to the person). No SAP object changed this turn. — FS Sprint test 18-12-2026 11:41: PASS
- [x] 14. BO001 Bank Settlement (ZFS_ST_M018) built on the live hedge read of ZFS_ST_SRV, read only (2026-12-18), as the person chose ("Forward settlement worklist"): the open forwards (deal number, not terminated) with their bank by value date; KPIs, status tabs, Bank filter; "Settle forward" listed disabled with its reason (no usable settlement service). `HedgeWorklist` got a Bank column and filter; `MoScreen` has BO001 (`MO_SCOPE`, `MO_TABS`, `MO_ACTIONS`, `bankOf`). Tests: unit `back-office.test.ts` (4 new, 41 passed with `mid-office.test.ts`), e2e `fx-back-office.spec.ts`, stand-in rows 0000000206 and 0000000207 in `BO_HEDGE_ROWS`. Limit: SAP ADT answered HTTP 400 on every call this turn (search, source, tables, test_api), so ZFS_ST_M018 and the new `FwdSettleSet` / `FwdSettleLinkSet` of ZFS_ST_SRV were not read; the scope follows Open Forwards, not M018's own selection. No SAP object changed, nothing written to SAP. — FS Sprint test 18-12-2026 11:41: PASS
- [x] 15. BO003 Forward Error Correction (ZFS_ST_M011) built on the live hedge read of ZFS_ST_SRV, read only (2026-12-18): the deals with a deal number in status 11 or 12 by value date; KPIs, tabs (All, Sent for correction, MT300 incorrect), filters; "Correct deal" listed disabled with its reason. `MoScreen` has BO003 (`MO_SCOPE`, `MO_TABS`, `MO_ACTIONS`). Tests: unit `back-office.test.ts` (3 new, 19 passed), e2e `fx-back-office.spec.ts` (new BO003 test; BO001 test counts now 4 because the stand-in `BO_HEDGE_ROWS` has two new deals 0000000208 and 0000000209). Limit: SAP ADT answered HTTP 400 again (search, source, tables), so ZFS_ST_M011 was not read; the statuses 11 and 12 are an assumption. No SAP object changed, nothing written to SAP.
- [x] 16. BO004 Termination (ZFS_ST_M015): read-only worklist of the deals in status 14 and 15 (HedgeWorklist, office Back Office); "Post termination" disabled with its reason. ADT answered HTTP 400 again for ZFS_ST_M015, so its scope is an assumption. Unit tests (22) pass; e2e added in fx-back-office.spec.ts, not run by me.
- [x] 17. BO005 MTM (ZFS_ST_M010) built as a screen that names the missing SAP source (2026-12-18), no sample rows. ADT worked this turn: ZFS_ST_M010 values forward deals (product type 40A, transaction type 400, default company code 9600) at a month-end MTM date from the deal tables VTBFHA / VTBFHAPO, cash flows of TRLV_TRANS_POS, spot rate (TCURR rate type M) and swap points curve (AT15 rate type MTM); Test and Post book FI documents (type TR, gain and loss accounts, reversal, up to 50 deals) (from the declarations in its TOP include; the posting form was not read). `find_services` (MTM, FWD, VALUATION, FXT) found no fitting service (Gateway catalogue answered HTTP 500), so no read is possible. `MO_MISSING.BO005` and `MissingSource` (now also for BO005, eyebrow Back Office) in the existing pattern of MO005 / MO006; screen `fx/screens/back-office/mtm/index.tsx`. Tests: unit `mid-office.test.ts` (BO005 entry), e2e `fx-back-office.spec.ts` (MTM test, no writes). Not run by me: FS Sprint runs verify. No SAP object changed, nothing written to SAP. Side note: ADT answered normally now, so M018, M011 and M015 can be read in a later turn to confirm the BO001, BO003 and BO004 scopes. — FS Sprint test 18-12-2026 11:41: PASS
- [x] 18. BO006 Payment Monitor (settlement and payment status) built on the live read of `FwdSettleSet` of ZFS_ST_SRV, read only (2026-12-18). test_api of ZFS_ST_SRV passed (FwdSettleSet: 130 rows; FwdSettleLinkSet: 0 rows); data profile `.fs-sprint/data-profile/ZFS_ST_SRV.md`. No SAP program is named Payment Monitor; SAP has no payment documents, so the screen shows the settlement status per forward deal (UiStatus OPEN / PARTIAL / CONSUMED; amount, utilisation, cancellation, rollover, processed, still open) and says on the screen that the payment status needs a read service over the payments. KPIs (deals, open, partly processed, fully processed, value date passed with a balance open), tabs by status, filters (company code, bank, currency pair, value date). No action, no write. Files: `fx/hedge/payment-monitor-rules.ts`, `readSettlements` in `fx/sap/back-office-sap.ts`, `settlements` in `fx/hedge/back-office-service.ts`, `fx/screens/back-office/payment-monitor/index.tsx`. Tests: unit `back-office.test.ts` (27 passed), e2e `fx-back-office.spec.ts` (Payment Monitor test, no writes), stand-in rows `SETTLE_ROWS` in `fx-sap-stub.ts`. Observation: `FwdSettleSet` carries the balances that MO005 and MO006 say are missing (utilisation, cancellation, rollover, available amount per deal, with CanSettle and CanRollover flags); a later turn could build their read on it. No SAP object changed, nothing written to SAP.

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
| ZCL_FS_TRM_BU_MAIL | class | ZFS_ST | active | - | 17-12-2026 15:44 |
| ZCL_ZFS_ST_BU_REQ_DPC_EXT | class | - | active | - | 17-12-2026 15:49 |
| ZCL_ZFS_ST_BU_REQ_MPC_EXT | class | - | active | - | 17-12-2026 18:11 |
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
| `ZCL_ZFS_ST_BU_REQ_MPC_EXT` | CLAS (SEGW model provider extension, V2 service ZFS_ST_BU_REQ_SRV) | ZFS_ST | DS4K907708 | active, 17-12-2026: DEFINE and GET_LAST_MODIFIED redefined, date properties nullable |
| `ZFS_SD_FXBUREQUEST` | SRVD | ZFS_ST | DS4K907708 | NOT created (needs VS Code ADT) |
| `ZFS_SB_FXBUREQUEST_O4_API` | SRVB | ZFS_ST | DS4K907708 | NOT created, not published |

2026-12-18, BO002 Deal Creation: no SAP object was created or changed (existing services only).

Every RAP object built for this application is listed here, one row each (names: `docs/naming-conventions.md`). The columns match SAP Development's worklogs.

## OData API test

<!-- fs-sprint:odata-test -->
FS Sprint calls every published service before the work counts as done.
<!-- /fs-sprint:odata-test -->

<!-- fs-sprint:odata-test ZFIN_HEDGE_API_V4 -->
**ZFIN_HEDGE_API_V4: PASS**. Tested by FS Sprint on 17-12-2026 12:31: `/sap/opu/odata4/sap/zfin_hedge_api_v4/srvd/sap/zfin_hedge_srv/0001/`

- $metadata: HTTP 200, entity sets FinancialHedge
- FinancialHedge?$top=1: HTTP 200, 1 row read
<!-- /fs-sprint:odata-test ZFIN_HEDGE_API_V4 -->

<!-- fs-sprint:odata-test ZFS_ST_BU_REQ_SRV -->
**ZFS_ST_BU_REQ_SRV: PASS**. Tested by FS Sprint on 17-12-2026 18:12: `/sap/opu/odata/sap/ZFS_ST_BU_REQ_SRV/`

- $metadata: HTTP 200, entity sets HEDGESet
- HEDGESet?$top=1: HTTP 200, 1 row read
<!-- /fs-sprint:odata-test ZFS_ST_BU_REQ_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_HEDGE_SRV -->
**ZFS_ST_HEDGE_SRV: FAIL**. Tested by FS Sprint on 16-12-2026 16:59: `/sap/opu/odata/sap/ZFS_ST_HEDGE_SRV/`

- $metadata: HTTP 200, entity sets HedgeDecisionSet
- HedgeDecisionSet?$top=1: HTTP 501: Method 'HEDGEDECISIONSET_GET_ENTITYSET' not implemented in data provider class
<!-- /fs-sprint:odata-test ZFS_ST_HEDGE_SRV -->

<!-- fs-sprint:odata-test ZFS_SB_FXDEAL_O4_API -->
**ZFS_SB_FXDEAL_O4_API: PASS**. Tested by FS Sprint on 17-12-2026 12:31: `/sap/opu/odata4/sap/zfs_sb_fxdeal_o4_api/srvd_a2x/sap/zfs_sd_fxdeal/0001/`

- $metadata: HTTP 200, entity sets FxDeal
- FxDeal?$top=1: HTTP 200, 0 rows read
<!-- /fs-sprint:odata-test ZFS_SB_FXDEAL_O4_API -->

<!-- fs-sprint:odata-test ZFS_ST_FWD_PCR_SRV -->
**ZFS_ST_FWD_PCR_SRV: FAIL**. Tested by FS Sprint on 17-12-2026 13:07: `/sap/opu/odata/sap/ZFS_ST_FWD_PCR_SRV/`

- $metadata: HTTP 200, entity sets ZFS_ST_SETREQSet
- ZFS_ST_SETREQSet?$top=1: HTTP 501: Method 'ZFS_ST_SETREQSET_GET_ENTITYSET' not implemented in data provider class
<!-- /fs-sprint:odata-test ZFS_ST_FWD_PCR_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_NEW_SRV -->
**ZFS_ST_NEW_SRV: PASS**. Tested by FS Sprint on 17-12-2026 12:31: `/sap/opu/odata/sap/ZFS_ST_NEW_SRV/`

- $metadata: HTTP 200, entity sets ZFS_BANKSet
- ZFS_BANKSet?$top=1: HTTP 200, 4 rows read
<!-- /fs-sprint:odata-test ZFS_ST_NEW_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_SETTLE_SRV -->
**ZFS_ST_SETTLE_SRV: FAIL**. Tested by FS Sprint on 17-12-2026 13:07: `/sap/opu/odata/sap/ZFS_ST_SETTLE_SRV/`

- $metadata: HTTP 200, entity sets ZFS_ST_SETTLECollection
- ZFS_ST_SETTLECollection?$top=1: HTTP 500: Runtime Error: 'SYNTAX_ERROR'. The OData request processing has been abnormally terminated. If you use SAP S/4HANA Cloud, please create an incident. Otherwise, if "Runtime Error" is not initial, launch ADT feed "Runtime Errors" or transaction ST22 / SM21 (system log analysis) for details and analysi
<!-- /fs-sprint:odata-test ZFS_ST_SETTLE_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_SRV -->
**ZFS_ST_SRV: PASS**. Tested by FS Sprint on 18-12-2026 11:41: `/sap/opu/odata/sap/ZFS_ST_SRV/`

- $metadata: HTTP 200, entity sets ZFS_ST_360TSet, FwdSettleSet, FwdSettleLinkSet
- ZFS_ST_360TSet?$top=1: HTTP 200, 215 rows read
- FwdSettleSet?$top=1: HTTP 200, 1 row read
- FwdSettleLinkSet?$top=1: HTTP 200, 0 rows read
<!-- /fs-sprint:odata-test ZFS_ST_SRV -->

## Delivery checks

- [ ] UI approved on the live SAP data (OData first; modules on the application's own data on sample data), before any SAP write (`APPLICATION.md` Approvals, verbatim)
- [x] Look from ALM: `FrontEnd/src/styles/*.css` unchanged, ALM class names only
- [ ] Login kept (`/login`, `demo` / `demo` and the captcha); SAP account in Settings → SAP Connection
- [ ] Structure and stack as `docs/stack-and-structure.md` (the conformance test in `verify` passes); SAP only from the browser, through the relay; the FrontEnd static
- [ ] Every `check()` runs in the browser before every write, and again in the BackEnd for `app` modules
- [ ] `sap-client=100`, `srvd_a2x` URLs, `$batch` with one changeset, ETag from `@odata.etag` — FS Sprint check 18-12-2026 11:11: the latest FS Sprint OData run FAILED
- [x] `npm run verify` green
- [ ] `npm run e2e` green
- [ ] `npm run test:live` read-only PASS on DS4 / client 100 (or "n/a: no SAP module", with the reason)
- [ ] No write to SAP without explicit approval (or "n/a: read-only")
- [x] `.env.local`, `DB/app.db`, `.mcp.json` not committed

<!-- fs-sprint:delivery-checks -->
Checked by FS Sprint through ADT on 18-12-2026 11:11. No agent was used.

| Object | Type | Syntax | Inactive | ATC P1 / P2 / P3 | ABAP Unit | Transport | Published |
|---|---|---|---|---|---|---|---|
| ZFS_I_FXSTATUS | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZFS_I_FXBUREQUEST | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZFS_I_FXBUDOCUMENT | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZFS_I_FXCOMPANYCODE | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZFS_I_FXBUSINESSUNIT | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZFS_I_FXCURRENCY | DDLS/DF | clean | no | 0 / 0 / 0 | not applicable | locked in DS4K907708 |  |
| ZCL_FS_TRM_BU_MAIL | CLAS/OC | not applicable | no | not run ({"error":"MCP error -32603: Failed to create ATC run: Request failed with status) | not checked ({"error":"MCP error -32603: Failed to run unit test: Request) | not read ({"error":"Failed to run query: Request failed with status co) |  |
| ZCL_ZFS_ST_BU_REQ_DPC_EXT | CLAS/OC | check failed: {"error":"MCP error -32603: Failed to search objects: Request failed with status code 400","code":-32603} | | | | | |
| ZCL_ZFS_ST_BU_REQ_MPC_EXT | CLAS/OC | check failed: {"error":"MCP error -32603: Failed to search objects: Request failed with status code 400","code":-32603} | | | | | |
<!-- /fs-sprint:delivery-checks -->

## Evidence

Screenshots on sample data go in `records/worklog/<YYYY-MM>/evidence/<this file's stem>/` and are committed.
Screenshots with live SAP data go in `records/evidence/` (git-ignored).

## Lessons raised

Entries added to `records/lessons/lessons-ledger.md` during this activity: L-…

- FS Sprint switched the application to front end only (BackEnd and DB removed)
- 2026-12-18 Back Office SAP read/write turn (status Started, so no SAP write and no write test; all writes stay off):
  - SAP programs read after the ADT HTTP 400 cleared: ZFS_ST_M011 (status 11 only, BAPI_FTR_FXT_CHANGE, 11 to 07, commit, mail), ZFS_ST_M015 (status 07 to 14, CANC, bank compare, terminate), ZFS_ST_M018 (spot posting and netting through RFTBBB00, not forward settlement), ZFS_ST_M004 (creates from status 06; the 360T service creates only from 05), ZFS_ST_M010 (TOP and F01 to line 400; posting form not read).
  - Code: BO003 scope status 11 only, BO004 scope 07 to 14 (no 15), tabs and KPIs matched, action reasons rewritten, BO005 missing-source text, BO002 status 06 message. Unit tests (back-office.test.ts) and e2e (fx-back-office.spec.ts, fx-sap-stub.ts comments) updated to match. Tests were NOT run by me; FS Sprint verify and the e2e run report them.
  - Wrappers (designed, not created in SAP): `records/back-office-wrappers.md` with function imports CreateDealFromRequest, CorrectDeal, SendCancel, CheckBankCancel, TerminateDeal, MtmRun and the draft class ZCL_FS_ST_BO_ACTIONS with integration steps. No ABAP object was created, so the Object list has nothing new.
  - Tests passed: none run by me. Failed: none known. Not executed: all SAP write tests and live checks (status Started, no SAP write approval); Playwright runs (FS Sprint runs them). SAP dependencies unavailable: ZFS_ST_SETTLE_SRV reads (HTTP 500 SYNTAX_ERROR), a read entity over ZFS_ST_FWD_CDS for BO003 values, MTM read service, the wrapper function imports, ZCL_ZFS_ST_MT300_LOGIC and the TPI/360T interfaces (not analysed). Functional discrepancies: BO001 M018 is spot posting; status 08/09/10 texts differ between ZFS_ST_T002, M015 and the SETTLE service; M004 (06) against the 360T create (05). Pending integration: create the wrappers via ADT after UI approval and the person's SAP write approval, then run_test and enable each flag.
- 2026-12-17: Submit Request failed in SAP with "The Data Services Request contains SystemQueryOptions that are not allowed for this Request Type". Cause: the POST/PUT to HEDGESet in `bu-request-write.ts` carried `?$format=json`; Gateway refuses system query options on a create or change. Fix: no query on writes (the Accept header asks for JSON); unit test `bu-request-write-call.test.ts` checks the call has no query. verify and UI check pass; not yet run against SAP (needs the person's SAP write approval and a retry).
- 2026-12-17: Second Submit Request error, "In the context of Data Services an unknown internal server error occurred". The request WAS saved (ZFS_ST_T001 rows 1000000212 and 1000000213, status 01); the failure came after the save, while SAP wrote the reply. Evidence: /IWFND/SU_ERRLOG (service ZFS_ST_BU_REQ_SRV) HTTP 500 "Property 'Zdupdat' has invalid value '00000000'" at 17-12 10:48:45 and 12:39:03 (and on 16-12). Cause: ZDUPDAT (change date) stays initial until the first correction and the Gateway JSON writer refuses an initial date on a non-nullable Edm.DateTime property; the same cause very likely explains the earlier HTTP 500 on a 200-row read of this service. Fix in SAP: ZCL_ZFS_ST_BU_REQ_MPC_EXT redefines DEFINE (Zdupdat, Zdcrdat, ZbookingDate, ZvalueDate nullable) and GET_LAST_MODIFIED (new stamp, so the Gateway rebuilds its cached model); activated on DS4K907708. Checked: $metadata and $top reads answer 200 after the change; the create itself is not re-run (it would save a third request), the person retests with Submit Request.
