# FX Structure

- **Project name:** FX Structure
- **Slug:** fx-structure
- **Target folder:** C:\Users\FSL072 ROYSTON DSOUZ\Desktop\FS Sprint Project\fx-structure
- **Reference project:** C:\Users\FSL072 ROYSTON DSOUZ\Desktop\FS Sprint Project
- **Application type:** FE + BE + DB (`docs/stack-and-structure.md`)
- **UI template:** Tile theme
- **System:** DS4_100_NIIF (DS4 / client 100)
- **Template:** SAP Standalone Application @ f36965f
- **Requested by:** Royston Dsouza
- **Started:** 2026-12-16 12:16
<!-- fs-sprint:begin status -->
- **Status:** Started
<!-- fs-sprint:end status -->

Status is one of: Started · UI approved · SAP connected · Live-checked · Handed over · Retired. What each one needs
is in `docs/application-status.md`.

## Purpose

# FX Structure – Application Purpose

## Purpose

FX Structure is a centralized Foreign Exchange (FX) and Treasury Management application designed to streamline the end-to-end FX deal lifecycle across Front Office, Mid Office and Back Office operations, along with a common Reporting section.

The application will provide a unified workspace for managing Business Unit hedge requests, deal approvals, 360T integration, deal confirmations, settlements, terminations, MTM valuations and payment monitoring.

## Modules and Screens

### 1. Front Office
Responsible for initiating, approving and confirming business unit hedge requests.

- BU Request Screen
- Deal Approver
- BU Request Confirmation

### 2. Mid Office
Responsible for trade execution coordination, deal verification, confirmations and settlement processing.

- Send Request to 360T
- Forward Deal Confirmation
- Termination Confirmation
- MO Monitor
- Forward Settlement
- Forward Settlement Confirmation

### 3. Back Office
Responsible for deal creation, bank settlements, transaction corrections, valuations and payment processing.

- Bank Settlement
- Deal Creation
- Forward Error Correction
- Termination
- MTM
- Payment Monitor

### 4. Reporting
Provides centralized visibility into FX transactions, outstanding exposures, hedge positions and settlements.

- Open Forwards
- Open Hedge Requests
- Forward Dashboard
- Bankwise Settlement
- NOP (Net Open Position)
- Front Office Dashboard

## User Access

The application will support three role-based users:

| User ID | Password | Access |
|---|---|---|
| Front Office User | demo | Front Office & Reporting |
| Mid Office User | demo | Mid Office & Reporting |
| Back Office User | demo | Back Office & Reporting |

Each user will have a dedicated dashboard and left navigation panel displaying their authorized applications.

## Data Requirements

The application will eventually manage the following data:

- Business unit and company details
- Hedge requests and underlying exposures
- FX deal and transaction details
- Currency pairs, exchange rates and notional amounts
- Counterparty and bank details
- Deal dates, maturity dates and settlement dates
- 360T trade execution details
- Approval and confirmation statuses
- Termination and settlement details
- MTM valuations and payment information
- Outstanding positions and net open exposures
- Transaction lifecycle and audit history

## Technical and UI Reference

Reference application:

`C:\Users\FSL072 ROYSTON DSOUZ\Desktop\sod-mon`

The application must follow the existing reference project's technology stack, frameworks, libraries, architecture, folder structure, UI components, styling, themes and navigation patterns.

## Initial Development Scope

The current objective is to establish the main application framework, including authentication, role-based authorization, dashboards, sidebar navigation and independently routed placeholders for all 21 screens.

Each screen must be structured as an independent, reusable and maintainable sub-application that can be developed incrementally without impacting the main application.

Detailed business functionality, data models, transaction processing, SAP integration and 360T integration will be implemented in subsequent development phases.

The main application should serve as a scalable foundation for the complete FX Treasury Management ecosystem.

## Modules

The six Mid Office modules are built on SAMPLE data (2026-12-16, branch `print-jg`, owner Jenita). No Mid Office OData
service exists yet (Open question 2), so no module has a `source` and services.json has no Mid Office entry. Each
contract names placeholder entity sets and actions (`PENDING_MID_OFFICE_SERVICE`) to be regenerated from `$metadata`
once the service is published. The SAP-to-web mapping is in `records/fx-structure-spec.md`. Shared Mid Office code:
`FrontEnd/src/modules/mid-office/` (lookups, the ZFS_ST_M031 settlement rules, the deterministic sample data).

| Module id | Kind | Title | Gallery items | Source | Service key | Status |
|---|---|---|---|---|---|---|
| mo001 | object (list + pop-up) | Send Request to 360T | T-large-list, T-object | sample data (no `source`) | mid-office | built, sample data |
| mo002 | object (list + page, 2 item tabs) | Forward Deal Confirmation | T-large-list, T-object | sample data (no `source`) | mid-office | built, sample data |
| mo003 | object (list + pop-up) | Termination Confirmation | T-large-list, T-object | sample data (no `source`) | mid-office | built, sample data |
| mo004 | report (line items) | MO Monitor | T-line-report | sample data (no `source`) | mid-office | built, sample data |
| mo005 | object (list + page, 3 history tabs) | Forward Settlement | T-large-list, T-object | sample data (no `source`) | mid-office | built, sample data |
| mo006 | object (list + page, 1 item tab) | Forward Settlement Confirmation | T-large-list, T-object | sample data (no `source`) | mid-office | built, sample data |

## Screens

All six run on labelled SAMPLE data; their actions change only the sample rows in memory. Screenshots: pending FS
Sprint's UI check.

| # | Screen | Gallery items | Fields (type) | Screenshots (light / dark) |
|---|---|---|---|---|
| 1 | Mid Office › Send Request to 360T (`/mid-office/send-request-360t`, SAP `ZFS_ST_M003`) | T-large-list, T-object (pop-up) | Hedge ID (code), Status (select), Company Code / Business Unit (suggest), Trade Date / Value Date (date), Leading Amount (amount), Currency 1 / 2 (suggest), Buy / Sell (select), Created / Updated By (text). Filters: company code, business unit, trade date, value date, currency, status (default 02). Action "Send to 360T" (02 → 05) | pending |
| 2 | Mid Office › Forward Deal Confirmation (`/mid-office/forward-deal-confirmation`, SAP `ZFS_ST_M005`) | T-large-list, T-object (page) | Deal Number (code, transaction link), Hedge ID, Status, Company Code, Business Unit, Product, Buy / Sell, Trade / Value Date, Rate (decimal 5), Leading / Following Amount (amount), Currencies, Counterparty (suggest), Own / Bank BIC (code), Comparison (select), Remarks (textarea). Tabs: MT300 Messages, SAP vs Bank (8 tags). Actions "Generate MT300", "Check Bank Reply", "Confirm Deal", "Send for Correction", "Send Back to Bank" | pending |
| 3 | Mid Office › Termination Confirmation (`/mid-office/termination-confirmation`, SAP `ZFS_ST_M017`) | T-large-list, T-object (pop-up) | Deal Number (transaction link), Hedge ID, Status, Company Code, Trade / Value Date, Currency Pair (display), Leading / Following Amount, Buy / Sell, Counterparty. Filters: company code, status (default 14), value date, counterparty. Actions "Confirm Termination" (14 → 15), "Reject Termination" (14 → 10, reason) | pending |
| 4 | Mid Office › MO Monitor (`/mid-office/mo-monitor`, SAP `ZFS_ST_M016`) | T-line-report | Selection: company code (suggest), status (select), value date (date range), comparison (select). 20 columns: deal number (transaction link), hedge ID, business unit, status (tone), counterparty, pair, buy / sell, amount, dates, SAP / bank message counts, last version, last sent on / by, comparison, differences, CANC. Layouts, subtotals and export from the template | pending |
| 5 | Mid Office › Forward Settlement (`/mid-office/forward-settlement`, SAP `ZFS_ST_M031`) | T-large-list, T-object (page) | Deal Number (transaction link), Company Code, Settlement Status, Balance (display: OPEN / PARTIAL / CONSUMED), Product, Transaction Type, Buy / Sell, Trade / Maturity Date, Spot / Swap / Forward Rate (decimal 5), Leading Currency, Amount 1 / 2, Settled / Cash Settled / Rolled Over (amount), Available (display). Tabs: Premature Settlements, Cash Settlements, Rollovers. Actions "Premature Settlement", "Premature Cash Settlement", "Rollover" (40A only), each with SAP's checks | pending |
| 6 | Mid Office › Forward Settlement Confirmation (`/mid-office/forward-settlement-confirmation`, SAP `ZFS_ST_M007`) | T-large-list, T-object (page) | Deal Number (transaction link), Company Code, Settlement Status, Approval (display), Buy / Sell, dates, Forward Rate, Amount 1 / 2, stored totals, Consumed / Available (display), Rejection Reason. Tab: Linked Deals (settlement and netting deal links). Filters: company code, settlement status (default 05), currency, maturity, counterparty. Actions "Approve" (05 → 06), "Reject" (05 → 07, reason, history cleared) | pending |
| 7 | Mid Office › How Mid Office Works (`/mid-office/how-it-works`, custom page `mid-office-flow`: `FrontEnd/src/pages/mid-office-flow/`) | dashboard FlowChart (custom page) | Four phases as a flow chart (Request to deal, Confirmation, Termination, Settlement), each action with its status move; Back Office steps shown as hand-offs (no link); lists of the deal statuses and settlement statuses. No data, no actions | pending |

## Navigation plan

| Origin | Click target | Destination | Mode | Reason | Back |
|---|---|---|---|---|---|
| `/` | "Mid Office" (rail and tile) | `/mid-office` | page | the six Mid Office screens and How Mid Office Works | `/` |
| `/mid-office` | "How Mid Office Works" | `/mid-office/how-it-works` | page | the Mid Office process, phase by phase | `/mid-office` |
| `/mid-office/how-it-works` | "Step 1" box and its actions (except the hand-off) | `/mid-office/send-request-360t?from=/mid-office/how-it-works` | page | the screen that does that step | `/mid-office/how-it-works` |
| `/mid-office/how-it-works` | "Step 2" box and its actions; "MO Monitor tracks every deal" | `/mid-office/forward-deal-confirmation?from=/mid-office/how-it-works`; `/mid-office/mo-monitor?from=/mid-office/how-it-works` | page | the screen that does that step | `/mid-office/how-it-works` |
| `/mid-office/how-it-works` | "Step 3" box and its actions (except the hand-off) | `/mid-office/termination-confirmation?from=/mid-office/how-it-works` | page | the screen that does that step | `/mid-office/how-it-works` |
| `/mid-office/how-it-works` | "Step 4" box and its settlement actions; "Approve", "Reject" | `/mid-office/forward-settlement?from=/mid-office/how-it-works`; `/mid-office/forward-settlement-confirmation?from=/mid-office/how-it-works` | page | the screen that does that step | `/mid-office/how-it-works` |
| `/mid-office` | "Send Request to 360T" | `/mid-office/send-request-360t` | page | worklist of confirmed requests | `/mid-office` |
| `/mid-office` | "Forward Deal Confirmation" | `/mid-office/forward-deal-confirmation` | page | worklist of deals to confirm | `/mid-office` |
| `/mid-office` | "Termination Confirmation" | `/mid-office/termination-confirmation` | page | worklist of terminations | `/mid-office` |
| `/mid-office` | "MO Monitor" | `/mid-office/mo-monitor` | page | report over every deal | `/mid-office` |
| `/mid-office` | "Forward Settlement" | `/mid-office/forward-settlement` | page | worklist of 40A forwards | `/mid-office` |
| `/mid-office` | "Forward Settlement Confirmation" | `/mid-office/forward-settlement-confirmation` | page | worklist of consumptions | `/mid-office` |
| `/mid-office/send-request-360t` | "row:Hedge ID" | `/mid-office/send-request-360t?open=<hedgeId>` | popup | quick look at one request (12 fields, no tabs) | `/mid-office/send-request-360t` |
| `/mid-office/send-request-360t?open=<hedgeId>` | "Send to 360T" | same record, status 05 | action | 02 → 05 on sample data; SAP write (after UI approval) | — |
| `/mid-office/forward-deal-confirmation` | "row:Deal Number" | `/mid-office/forward-deal-confirmation?open=<hedgeId>` | page | deal with MT300 and comparison tabs | `/mid-office/forward-deal-confirmation` |
| `/mid-office/forward-deal-confirmation?open=<hedgeId>` | "Generate MT300", "Check Bank Reply", "Confirm Deal", "Send for Correction", "Send Back to Bank" | same record | action | lifecycle 07 → 08 → 09 → 10 / 11 / 12 on sample data; SAP writes (after UI approval) | — |
| `/mid-office/termination-confirmation` | "row:Deal Number" | `/mid-office/termination-confirmation?open=<hedgeId>` | popup | quick look at one terminated deal | `/mid-office/termination-confirmation` |
| `/mid-office/termination-confirmation?open=<hedgeId>` | "Confirm Termination", "Reject Termination" | same record | action | 14 → 15 or 14 → 10 on sample data; SAP writes (after UI approval) | — |
| `/mid-office/mo-monitor` | "row:Deal Number" (line) | `/mid-office/forward-deal-confirmation?open=<hedgeId>` | page | act on the deal where its actions live (Open question 6) | `/mid-office/mo-monitor` (selection kept in the URL) |
| `/mid-office/forward-settlement` | "row:Deal Number" | `/mid-office/forward-settlement?open=<companyCode>~<dealNumber>` | page | forward with three history tabs and the operation forms | `/mid-office/forward-settlement` |
| `/mid-office/forward-settlement?open=<companyCode>~<dealNumber>` | "Premature Settlement", "Premature Cash Settlement", "Rollover" | same record | action | history row added, status 05 on sample data; SAP writes (after UI approval) | — |
| `/mid-office/forward-settlement-confirmation` | "row:Deal Number" | `/mid-office/forward-settlement-confirmation?open=<companyCode>~<dealNumber>` | page | consumption with its linked deals | `/mid-office/forward-settlement-confirmation` |
| `/mid-office/forward-settlement-confirmation?open=<companyCode>~<dealNumber>` | "Approve", "Reject" | same record | action | 05 → 06 or 05 → 07 on sample data; SAP writes (after UI approval) | — |
| every Mid Office list, record and the MO Monitor | "Deal Number", "Settlement Deal", "Netting Deal" (transaction links) | TransactionModal | popup | the template's SAP transaction display (TRM transaction number with company code) | the screen it was opened from |

## Approvals

<!-- fs-sprint:begin approvals -->
| Gate | What was shown | Answer (verbatim) | By | Date |
|---|---|---|---|---|
| UI | v001 screenshots + URL | | | |
| SAP writes (per module) | | | | |
<!-- fs-sprint:end approvals -->

An approval given only in chat is lost: it belongs in this table. A rejected version stays as a row ("Not approved",
then the feedback).

## SAP services

<!-- fs-sprint:begin sap-services -->
| Service key | Binding | Service path | Entity sets | Read / write | RAP objects (worklog) | Verdict |
|---|---|---|---|---|---|---|
| | ZFS_SB_<Entity>_O4_API | `/sap/opu/odata4/sap/<binding>/srvd_a2x/sap/<srvd>/0001/` | | | `records/worklog/<YYYY-MM>/<stem>.md` | TC-nnn: PASS / FAIL |
<!-- fs-sprint:end sap-services -->

RAP objects are listed in this app's worklog Object list. The services themselves are in `FrontEnd/src/config/services.json`
(paths only); the browser calls them through the SAP relay.

## Open questions

| # | Question | Answer | Answered on |
|---|---|---|---|
| 1 | The FX Structure base app (roles, Mid Office tiles and routes) is not in this folder: it holds only template commit 77795fe. Bring the base into `print-jg` first, or build Mid Office here? (The agent runs no Git.) | Built here, on `print-jg`, as the Mid Office request asked (own only Mid Office plus the catalogue, routing and service changes it needs). The base app's other pages still need to be merged by their owners; Royston to review the shared files listed in the worklog. | 2026-12-16 |
| 2 | No OData service exposes the Mid Office data (no RAP binding in `ZFS_ST`; Gateway catalogue returned HTTP 500). New read-only RAP service (area TRM), or sample data first? | Sample data first, as the Mid Office request asked (continue on clearly labelled sample data where SAP is missing). The read-only RAP service is still needed: it blocks every SAP read and write of MO001–MO006. | 2026-12-16 |
| 3 | Z package and transport for the RAP objects (programs live in `ZFS_ST`) | open | |
| 4 | `ZFS_ST_M017` REJECT writes status 10, which `ZFS_ST_T002` calls "Deal Confirmed" and M016 treats as settled. Keep, or add a "Termination Rejected" status? Affects MO003 and MO004 (write side only). | open (sample data follows SAP: 10) | |
| 5 | `ZFS_ST_M007` reads status 17 ("sent to Back Office") on `ZFS_NY_TRMT006`; it has no text and no writer was found. Who sets 17? | open (sample data shows 17 as "Sent to Back Office") | |
| 6 | `ZFS_ST_M005` and `ZFS_ST_M016` both generate MT300 and settle (07→08, 09→10/11/12). Which screen owns these actions on the web: MO002, MO004 or both? | open (built: actions on MO002; MO004 is read-only and opens MO002) | |
| 7 | Only `ZFS_ST_M003` checks authorisation (`F_BKPF_BUK`). Which checks should the web write actions enforce (Mid Office role only, or SAP checks as well, four-eyes on settlement)? | open | |
| 8 | 360T: `ZFS_ST_M003` `send_to_360t` is a stub in test mode. Is a real 360T interface expected in this phase? | open | |
| 9 | Role guards: this folder has no roles, so the Front Office / Mid Office / Back Office users of the Purpose do not exist and every signed-in user sees Mid Office. The demo login is unchanged and separate from SAP authorisation. Who adds the role model (base app owner), and should Mid Office be hidden from other roles once it exists? | open | |
| 10 | Git: the agent runs no Git, so the remote, branch and base of `print-jg` were not checked. Please confirm the branch and base yourself before sharing. | open | |
| 11 | Overview and How it works: the Overview is the whole application's home and belongs to the base app owner. Plan proposed in chat on 2026-12-16. | Overview: "Leave to base owner (Recommended)" (the overview page is unchanged; no Mid Office dashboard is built). How it works: "Add in Mid Office (Recommended)". Agreed How it works plan, built as `/mid-office/how-it-works`:<br>1. Request to deal: MO001 Send to 360T (02 → 05); Back Office creates the forward deal (→ 07, hand-off).<br>2. Confirmation: MO002 Generate MT300 (07 → 08), Check Bank Reply (08 → 09), then Confirm Deal (→ 10), Send for Correction (→ 11) or Send Back to Bank (→ 12); MO Monitor tracks every deal.<br>3. Termination: Back Office terminates (→ 14, hand-off); MO003 Confirm Termination (14 → 15) or Reject Termination (14 → 10).<br>4. Settlement: MO005 Premature Settlement, Premature Cash Settlement or Rollover (40A only) (→ 05); MO006 Approve (05 → 06) or Reject (05 → 07, balance returns to MO005). | 2026-12-16 |

### Pending (shown at UI approval)

- Every Mid Office screen runs on SAMPLE data: nothing is read from or written to SAP until the Mid Office OData service exists (Open question 2).
- Each screen keeps its own copy of the sample data: an action on one screen (for example "Send to 360T", or a settlement on MO005) does not show on the next screen until SAP is connected.
- MO001 "Send to 360T" only changes the status: the 360T call is a stub on SAP too (Open question 8).
- MO002 MT300 text download is not built; the bank reply and comparison are simulated on sample data (the SAP writer of bank replies is unknown).
- MO004 MO Monitor shows SAP's Overview / Queue / All / Lifecycle / Compare tabs as selection fields and layouts of one report; per-deal message history opens on MO002. It has no actions (Open question 6).
- MO006 "Approve selected" / "Reject selected" for single linked deals is not built: Approve and Reject act on the whole consumption.
- MO005: per-1000 rate units (IDR, KWA, VND) are not applied; Cash Settlement gain / loss uses the entered all-in rate (netting rates stored for reference).
- The FX 40A transaction pop-up (deal number links) shows only what the template's transaction source covers.
- No role guards (Open question 9).

## Status history

<!-- fs-sprint:begin status-history -->
| Date | Status | What happened | Evidence |
|---|---|---|---|
| 2026-12-16 | Started | Copied from the template @ f36965f | `records/worklog/2026-12/2026-12-16-1216-fx-structure-build.md` |
<!-- fs-sprint:end status-history -->

Stand-alone, every line here is also added to the template's `docs/application-log.md` (row and status history).

## Handover

- **Run:** `npm run install:all` · `npm run dev` · `npm run verify` · `npm run e2e` · `npm run test:live` (through the relay) · structure and stack: `docs/stack-and-structure.md`
- **Secrets:** come from the process environment (FS Sprint supplies them) or, when run stand-alone, from `.env.local`. Never write secrets into any other file.
- **Mid Office code:** `FrontEnd/src/modules/mo001` … `mo006` (one module per screen), shared code in `FrontEnd/src/modules/mid-office/`, unit tests in `FrontEnd/tests/unit/mid-office.test.ts`. To connect SAP: publish the read-only service, generate each contract from `$metadata`, add the services.json entry and set `source: 'sap'` per module in `server-registry.ts`.
- **Known limits:**
  - The SAP HTML page layouts (SMW0 objects `ZFS_ST_M003/M005/M007/M016/M017/M031`), Dynpro 9000 and GUI status 111
    cannot be read through ADT. Fields and actions come from the ABAP; the web layout follows the FX Structure design.
  - MO001 "Send to 360T" can only change the status: the 360T call in `ZFS_ST_M003` is a test-mode stub.
  - The writer of bank MT300 replies (`ZFS_ST_T005`) was not found.
  - All Mid Office screens run on sample data until the Mid Office OData service exists (see Pending above).
