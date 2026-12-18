# FX Structure

- **Project name:** FX Structure
- **Slug:** fx-structure
- **Target folder:** C:\Users\FSL072 ROYSTON DSOUZ\Desktop\FS Sprint Project\fx-structure
- **Reference project:** C:\Users\FSL072 ROYSTON DSOUZ\Desktop\FS Sprint Project
- **Application type:** FE + SAP (Front end only; the BU Request Screen runs on a labelled mock service until its SAP read service is published, later screens follow)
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

Demonstration logins checked in the browser; not production security. Enterprise, SAP or SSO sign-in later replaces `FrontEnd/src/fx/auth/provider.ts` only.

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

Phase 1 builds the framework only. Phase 2 replaces the placeholders of eight screens with the functional screens of their SAP programs, one per turn (FO001 first). The screen table and routes are in `records/fx-structure-spec.md`. How to add a screen: `docs/fx-adding-a-screen.md`.

## Modules

| Module id | Kind | Title | Gallery items | Source | Service key | Status |
|---|---|---|---|---|---|---|
| `fx-bu-request` | custom page (list + record page), service layer `FrontEnd/src/fx/hedge/service.ts` | BU Request Screen (FO001, ZFS_ST_M001) | Tabs, FormGrid, AmountInput, Badge, Toast | SAP read and write (OData V2 `ZFS_ST_BU_REQ_SRV`, live requests); Submit (POST) and Resubmit (PUT) call SAP's own handler through `FrontEnd/src/fx/sap/bu-request-write.ts`; success is shown only when SAP answers; no SAP write has been run yet (waits for UI approval and the SAP write approval); the mock stays in `fx/mock/` for the unit tests | `fx-bu-request` | live read and write built, awaiting UI approval |
| `fx-deal-approver` | custom page (list, display pop-up, decision pop-up), service layer `FrontEnd/src/fx/hedge/deal-approver-service.ts` | Deal Approver (FO002, ZFS_ST_M027) | Tabs, Badge, Modal, Notice | SAP read only (same V2 service, live requests); Approve and Send for correction refused until the SAP write is approved | `fx-bu-request` | live read built, awaiting UI approval |
| `fx-bu-request-confirmation` | custom page, the Deal Approver list, pop-ups and service layer reused with its own screen settings (`FrontEnd/src/fx/screens/front-office/bu-request-confirmation/index.tsx`) | BU Request Confirmation (FO003, ZFS_ST_M002) | Tabs, Badge, Modal, Notice | SAP read only (same V2 service, requests with ZFLAG blank); Approve and Send for correction refused until the SAP write is approved | `fx-bu-request` | live read built, awaiting UI approval |
| `fx-open-forwards` | custom page (KPI row, filters, report table), adapter `FrontEnd/src/fx/sap/forwards-sap.ts`, data hook `FrontEnd/src/fx/screens/reporting/use-forward-requests.ts` | Open Forwards (RP001, SAP program to be confirmed) | Badge | SAP read only (OData V2 `ZFS_ST_SRV` set ZFS_ST_360TSet for the requests and deals, `ZFS_ST_NEW_SRV` set ZFS_BANKSet for the bank names); a report, nothing is written | `fx-forwards`, `fx-banks` | live read built, awaiting UI approval |
| `fx-open-hedge-requests` | custom page (KPI row, filters, report table), shares the adapter `forwards-sap.ts` and the data hook of RP001 | Open Hedge Requests (RP002, SAP program to be confirmed) | Badge | SAP read only (OData V2 `ZFS_ST_SRV` set ZFS_ST_360TSet); a report, nothing is written | `fx-forwards` | live read built, awaiting UI approval |
| `fx-forward-dashboard` | custom page (selection, KPI row, four bar panels, next-to-fall-due table), shares the adapter `forwards-sap.ts` (maturity ladder and grouping helpers) and the data hook of RP001 | Forward Dashboard (RP003, SAP program to be confirmed) | Badge | SAP read only (OData V2 `ZFS_ST_SRV` set ZFS_ST_360TSet, `ZFS_ST_NEW_SRV` set ZFS_BANKSet for the bank names); a dashboard, nothing is written | `fx-forwards`, `fx-banks` | live read built, awaiting UI approval |
| `fx-bankwise-settlement` | custom page (selection, KPI row, table per bank with settlement windows, next-settlements table), shares the adapter `forwards-sap.ts` (`bankSettlement`, `settlementWindow`) and the data hook of RP001 | Bankwise Settlement (RP004, SAP program to be confirmed) | Badge | SAP read only (OData V2 `ZFS_ST_SRV` set ZFS_ST_360TSet, `ZFS_ST_NEW_SRV` set ZFS_BANKSet); a report, nothing is written; settlement status not available | `fx-forwards`, `fx-banks` | live read built, awaiting UI approval |
| `fx-nop` | custom page (selection, KPI row, position table per currency), shares the adapter `forwards-sap.ts` (`netOpenPosition`) and the data hook of RP001 | NOP (Net Open Position) (RP005, SAP program to be confirmed) | Badge | SAP read only (OData V2 `ZFS_ST_SRV` set ZFS_ST_360TSet); a report, nothing is written | `fx-forwards` | live read built, awaiting UI approval |
| `fx-front-office-dashboard` | custom page (selection, KPI row, three bar panels, latest requests table), shared bar list `FrontEnd/src/fx/screens/reporting/Bars.tsx`, adapter and data hook of RP001 | Front Office Dashboard (RP006, SAP program to be confirmed) | Badge | SAP read only (OData V2 `ZFS_ST_SRV` set ZFS_ST_360TSet); a dashboard, nothing is written | `fx-forwards` | live read built, awaiting UI approval |
| `fx-mid-office` | six custom pages on one shared worklist (`FrontEnd/src/fx/screens/mid-office/shared/`), service layer `FrontEnd/src/fx/hedge/mid-office-service.ts` | Send Request to 360T (MO001, ZFS_ST_M003), Forward Deal Confirmation (MO002, ZFS_ST_M005), Termination Confirmation (MO003, ZFS_ST_M017), MO Monitor (MO004, ZFS_ST_M016), Forward Settlement (MO005, ZFS_ST_M031), Forward Settlement Confirmation (MO006, ZFS_ST_M007) | Tabs, Badge, Modal | SAP read only (OData V2 `ZFS_ST_SRV`, set `ZFS_ST_360TSet`, all hedges, selected per program in the browser); every SAP action shown unavailable with the missing operation; MO005 and MO006 have no SAP read service and show none | `fx-mid-office` | MO001 to MO004 live read built, MO005 and MO006 blocked on SAP; awaiting UI approval |
| `fx-back-office` | custom page on the shared hedge worklist (`FrontEnd/src/fx/screens/back-office/deal-creation/`, action bar `CreateDealBar.tsx`), rules `FrontEnd/src/fx/hedge/back-office-rules.ts`, SAP adapter `FrontEnd/src/fx/sap/back-office-sap.ts`, service layer `FrontEnd/src/fx/hedge/back-office-service.ts` | Deal Creation (BO002, ZFS_ST_M004) | Tabs, Badge, Modal | SAP read (OData V2 `ZFS_ST_SRV` set `ZFS_ST_360TSet`, hedges in status 05 and 06; `ZFS_ST_NEW_SRV` set `ZFS_BANKSet` for the banks). Create deal is a PUT of the rates and the bank to the hedge: SAP's handler books the deal and sets status 07. Built and switched off (`DEAL_CREATE_WRITE_APPROVED` false); not run in SAP | `fx-mid-office`, `fx-banks` | live read built, write built and disabled, awaiting UI approval |
| (other 5 screens) | custom placeholder pages, each in its own folder under `FrontEnd/src/fx/screens/`, listed once in `FrontEnd/src/fx/registry.ts` | | | | | placeholder |

## Screens

| # | Screen | Gallery items | Fields (type) | Screenshots (light / dark) |
|---|---|---|---|---|
| 1 | Login (`/login`): user dropdown, password with Show/Hide, captcha, Login | F-select | user (select), password, captcha | pending |
| 2 | Home (Overview, `/`): welcome, office role, Operational and Reporting tiles, search | Tile | search (text) | pending |
| 3 | How it works (`/how-it-works`): four phases, the 21 screens as planned steps | custom | none | pending |
| 4 | Main layout: header (user, office role, Day/Night, profile menu, sign-out, breadcrumbs) and collapsible sidebar with expandable office sections | custom | none | pending |
| 5 | Office folders (`/front-office`, `/mid-office`, `/back-office`, `/reporting`): tiles of that section | Tile | none | pending |
| 6 | 5 screen placeholders (the Back Office screens still to build): name, ID, section, description, later-phase note | B-empty | none | pending |
| 7 | Not available for your role (any other office's address) | B-empty | none | pending |
| 8 | Page not found (any address not in the registry) | B-empty | none | pending |
| 9 | BU Request Screen, list (`/front-office/bu-request`): KPI row by status, status tabs, search, Business Unit and Buy / Sell filters, last 100 requests, "Correct" or "Display" per row | Tabs, Badge | search (text), Business Unit (select), Buy / Sell (select) | pending |
| 10 | BU Request Screen, request page (`?new=1` and `?open=<id>`): Business Unit, Company Code, Booking Date, Value Date, Curr1, Curr2, Buy / Sell, Trade Value, Financial Transaction, PDF documents; Submit / Resubmit, result panel | FormGrid, AmountInput, Toast | bu (select), bukrs (select), bookingDate (date), valueDate (date), currency1, currency2 (select), buySell (select), amount (amount, scale of Curr1), rfha (text, 13), documents (PDF files) | pending |
| 11 | Deal Approver, list (`/front-office/deal-approver`): KPI row (waiting, approved, sent for correction, selected), status tabs opening on Request Created, search, Business Unit and Buy / Sell filters, checkbox on pending rows only, "Approve selected" and "Send selected for correction", "Display" per row | Tabs, Badge, Notice | search (text), Business Unit (select), Buy / Sell (select), row selection (checkbox) | pending |
| 12 | Deal Approver, decision pop-up: requests chosen, optional comment (255 characters), Approve requests / Send for correction | Modal, Notice | comment (text area, 255) | pending |
| 13 | Deal Approver, display pop-up: request details, documents, correction remark; Approve / Send for correction when pending | Modal, Badge | none | pending |
| 14 | BU Request Confirmation, list (`/front-office/bu-request-confirmation`): same layout as the Deal Approver, listing only requests not flagged in SAP (ZFLAG blank), with its display and decision pop-ups | Tabs, Badge, Modal, Notice | search (text), Business Unit (select), Buy / Sell (select), row selection (checkbox), comment (text area, 255) | pending |
| 15 | Open Forwards (`/reporting/open-forwards`): live-data note, KPI row (open forwards, value date within 30 days, past value date, banks), filters (search, Business Unit, Company Code, Bank, Currency 1, Buy / Sell, Refresh), open amount per currency line, table of the open forwards with deal number, request ID, status, bank, currencies, trade value, spot, swap and forward rate, dates and days to the value date | Badge | search (text), Business Unit, Company Code, Bank, Currency 1, Buy / Sell (selects) | pending |
| 16 | Open Hedge Requests (`/reporting/open-hedge-requests`): live-data note, KPI row (open requests, Request Created, Request Confirmed, at 360T or deal creation, past value date), filters (search, Status, Business Unit, Company Code, Currency 1, Buy / Sell, Refresh), open amount per currency line, table of the open requests with request ID, status, business unit, company code, currencies, buy / sell, trade value, booking and value date, days to value date, created by and on, days open | Badge | search (text), Status, Business Unit, Company Code, Currency 1, Buy / Sell (selects) | pending |
| 17 | Forward Dashboard (`/reporting/forward-dashboard`): live-data note, selection (Business Unit, Company Code, Bank, key date today, Refresh), KPI row (open forwards, value date within 30 days, past value date, confirmed by the bank, to correct, banks), four bar panels (maturity ladder, by status, by bank, by currency with Buy / Sell counts), table of the next five forwards to fall due with a button to Open Forwards | Badge | Business Unit, Company Code, Bank (selects) | pending |
| 18 | Bankwise Settlement (`/reporting/bankwise-settlement`): live-data note with the settlement limit, selection (Business Unit, Company Code, key date today, Refresh), KPI row (banks, open forwards, settling in 7 days, in 8 to 30 days, past value date, to correct), table per bank (open forwards, past value date, next 7 days, 8 to 30 days, over 30 days, confirmed, to correct, Trade Value per currency), table of the forwards settling in the next 30 days with a button to Open Forwards | Badge | Business Unit, Company Code (selects) | pending |
| 19 | NOP (Net Open Position) (`/reporting/nop`): live-data note with the Currency 1 limit, selection (Business Unit, Company Code, Value Date horizon, key date today, Refresh), KPI row (currencies, open forwards, long, short), table per currency (buy deals, bought, sell deals, sold, net position, Long / Short / Flat) with a button to Open Forwards | Badge | Business Unit, Company Code, Value Date (selects) | pending |
| 20 | Front Office Dashboard (`/reporting/front-office-dashboard`): live-data note, selection (Business Unit, Company Code, key date today, Refresh), KPI row (open hedge requests, waiting for approval, raised in the last 7 days, rejected, open forwards, value date within 30 days, to correct), bar panels (request pipeline, open requests by business unit, open forwards by value date), table of the latest five requests with buttons to Open Hedge Requests and Forward Dashboard | Badge | Business Unit, Company Code (selects) | pending |
| 21 | Send Request to 360T (MO001, `/mid-office/send-request-360t`): live note, KPIs (ready to send, already has a deal number, value date passed), search, Company Code, Business Unit, Currency, Booking Date and Value Date ranges, Clear, Refresh; hedges in status 02, earliest value date first; one hedge selected by a radio per row; "Send to 360T (Test)" with its reason line and the $metadata check of HedgeId, disabled until the SAP write is approved | Tabs, Badge | search (text), Company Code, Business Unit, Currency (select), Booking Date from / to, Value Date from / to (date), row selection (radio) | pending |
| 22 | Forward Deal Confirmation (MO002, `/mid-office/forward-deal-confirmation`): KPIs (waiting for MT300, with the bank, confirmed, needs correction), status tabs 07 to 12 and All, filters; "Generate MT300", "Check bank status", "Confirm deal", "Reject to Front Office", "Send back to bank" shown unavailable | Tabs, Badge | search, Company Code, Business Unit, Currency, Value Date from / to | pending |
| 23 | Termination Confirmation (MO003, `/mid-office/termination-confirmation`): KPIs (waiting for confirmation, value date passed), hedges in status 14, filters; "Confirm termination", "Reject termination" shown unavailable | Badge | search, Company Code, Business Unit, Currency, Value Date from / to | pending |
| 24 | MO Monitor (MO004, `/mid-office/mo-monitor`): KPIs (deals, in confirmation, confirmed, exceptions), lifecycle tabs and All, all filters; read only, no SAP actions | Tabs, Badge | search, Company Code, Business Unit, Currency, Booking Date and Value Date ranges | pending |
| 25 | Mid Office hedge display pop-up (`?open=<id>` on MO001 to MO004): hedge, status, request and deal details, remark, link to the screen that works on it now; Close | Modal, Badge | none | pending |
| 26 | Forward Settlement (MO005) and Forward Settlement Confirmation (MO006): the message that SAP has no read service for them, what the SAP program lists, what SAP must offer first; no rows | B-empty | none | pending |
| 27 | Deal Creation (BO002, `/back-office/deal-creation`): live-data note, KPIs (waiting for a deal, Sent to 360T, Sent for Deal Creation, value date passed), status tabs (All, Sent to 360T, Sent for Deal Creation), filters, hedge table with a select button per row (disabled with the reason when SAP cannot create its deal), action bar with Spot rate, Swap rate, Forward rate, Bank and "Create deal" (disabled until the SAP write is approved) | Tabs, Badge, Modal | search, Company Code, Business Unit, Currency, Booking Date and Value Date ranges; spot rate, swap rate, forward rate (decimal with a dot), bank (select from SAP) | pending |
| 28 | Bank Settlement (BO001, `/back-office/bank-settlement`): live-data note, KPIs (open forwards, past value date, due in 7 days, confirmed), status tabs (All, Awaiting confirmation, Confirmed, To correct, Netting), filters, table of the open forwards with bank and a Display button; "Settle forward" shown disabled with its reason | Tabs, Badge, Modal | search, Company Code, Business Unit, Bank, Currency, Value Date range | pending |
| 29 | Forward Error Correction (BO003, `/back-office/forward-error-correction`): live-data note, KPIs (deals to correct, past value date), status tabs (All, Sent for correction), filters, table of the deals in status 11 (as ZFS_ST_M011 selects) with bank and a Display button; "Correct deal" shown disabled with its reason | Tabs, Badge, Modal | search, Company Code, Business Unit, Bank, Currency, Value Date range | pending |
| 30 | Termination (BO004, `/back-office/termination`): live-data note, KPIs (deals, open deals, CANC sent to bank, terminated, value date passed), status tabs (All, Open deals, CANC sent to bank, Terminated), filters, table of the deals in status 07 to 14 (as ZFS_ST_M015 selects) with bank and a Display button; "Post termination" shown disabled with its reason | Tabs, Badge, Modal | search, Company Code, Business Unit, Bank, Currency, Value Date range | pending |
| 31 | MTM (BO005, `/back-office/mtm`): shows no records; an error line "This screen cannot show SAP records yet", the program ZFS_ST_M010 and two panels: what the SAP program lists, and what SAP must offer first (a read service for the valued forward deals; a write service for the MTM entries). No sample data | none | none | pending |
| 32 | Payment Monitor (BO006, `/back-office/payment-monitor`): live-data note and a note that SAP has no payment documents, KPIs (deals, open, partly processed, fully processed, value date passed), status tabs (All, Open, Partly processed, Fully processed), filters, table of the forward deals with bank, value date, deal amount, processed (used, cancelled, rolled over) and still open. Read only, no action | Tabs, Badge, TransactionModal link | search, Company Code, Bank, Currency pair, Value Date range | pending |

## Navigation plan

The sidebar lists Home, How it works, and the user's office and Reporting as expandable sections; the header shows breadcrumbs, the user, the office role, the Day/Night switch, a profile menu and sign-out.

- From `/`: tile "BU Request Screen" → `/front-office/bu-request` (page, a task screen; Back `/`)
- From `/`: tile "Deal Approver" → `/front-office/deal-approver` (page, a task screen; Back `/`)
- From `/`: tile "BU Request Confirmation" → `/front-office/bu-request-confirmation` (page, a task screen; Back `/`)
- From `/`: tile "Send Request to 360T" → `/mid-office/send-request-360t` (page, a task screen; Back `/`)
- From `/`: tile "Forward Deal Confirmation" → `/mid-office/forward-deal-confirmation` (page, a task screen; Back `/`)
- From `/`: tile "Termination Confirmation" → `/mid-office/termination-confirmation` (page, a task screen; Back `/`)
- From `/`: tile "MO Monitor" → `/mid-office/mo-monitor` (page, a monitor; Back `/`)
- From `/`: tile "Forward Settlement" → `/mid-office/forward-settlement` (page, a task screen; Back `/`)
- From `/`: tile "Forward Settlement Confirmation" → `/mid-office/forward-settlement-confirmation` (page, a task screen; Back `/`)
- From `/`: tile "Bank Settlement" → `/back-office/bank-settlement` (page, a task screen; Back `/`)
- From `/`: tile "Deal Creation" → `/back-office/deal-creation` (page, a task screen; Back `/`)
- From `/back-office/bank-settlement`: "Display" (or the hedge ID) on a row → `/back-office/bank-settlement?open=<id>` (pop-up, a quick look at one hedge; Back `/back-office/bank-settlement`); "Settle forward" (after UI approval, disabled until SAP offers a settlement service)
- From `/`: tile "Forward Error Correction" → `/back-office/forward-error-correction` (page, a task screen; Back `/`)
- From `/back-office/forward-error-correction`: "Display" (or the hedge ID) on a row → `/back-office/forward-error-correction?open=<id>` (pop-up, a quick look at one hedge; Back `/back-office/forward-error-correction`); "Correct deal" (after UI approval, disabled until SAP offers a correction service)
- From `/`: tile "Termination" → `/back-office/termination` (page, a task screen; Back `/`)
- From `/back-office/termination`: "Display" (or the hedge ID) on a row → `/back-office/termination?open=<id>` (pop-up, a quick look at one hedge; Back `/back-office/termination`); "Post termination" (after UI approval, disabled until SAP offers a termination service)
- From `/`: tile "MTM" → `/back-office/mtm` (page, a report that names the missing SAP source; Back `/`)
- From `/`: tile "Payment Monitor" → `/back-office/payment-monitor` (page, a list of the forward deals with their settlement status; Back `/`)
- From `/back-office/payment-monitor`: row link "40000011" (the deal number of the first row) → the TransactionModal of the deal (pop-up, a quick look at one deal; closes back to `/back-office/payment-monitor`)
- From `/`: tile "Payment Monitor" → `/back-office/payment-monitor` (page, a monitor; Back `/`)
- From `/`: tile "Open Forwards" → `/reporting/open-forwards` (page, a report; Back `/`)
- From `/`: tile "Open Hedge Requests" → `/reporting/open-hedge-requests` (page, a report; Back `/`)
- From `/`: tile "Forward Dashboard" → `/reporting/forward-dashboard` (page, a report; Back `/`)
- From `/`: tile "Bankwise Settlement" → `/reporting/bankwise-settlement` (page, a report; Back `/`)
- From `/`: tile "NOP (Net Open Position)" → `/reporting/nop` (page, a report; Back `/`)
- From `/`: tile "Front Office Dashboard" → `/reporting/front-office-dashboard` (page, a report; Back `/`)
- From `/reporting/forward-dashboard`: button "Open Forwards" → `/reporting/open-forwards` (page, the list behind the dashboard; Back `/`)
- From `/reporting/bankwise-settlement`: button "Open Forwards" → `/reporting/open-forwards` (page, the list behind the settlement figures; Back `/`)
- From `/reporting/nop`: button "Open Forwards" → `/reporting/open-forwards` (page, the deals behind the positions; Back `/`)
- From `/reporting/front-office-dashboard`: button "Open Hedge Requests" → `/reporting/open-hedge-requests` (page, the list of requests behind the pipeline; Back `/`)
- From `/reporting/front-office-dashboard`: button "Forward Dashboard" → `/reporting/forward-dashboard` (page, the forward book; Back `/`)
- From any screen: sidebar "How it works" → `/how-it-works` (page, a task screen; Back `/`)
- From any screen: sidebar "Home" → `/` (page; Back `/`)
- From any screen: breadcrumb "Home" → `/` (page; Back `/`)
- From `/front-office/bu-request`: breadcrumb "Front Office" → `/front-office` (page, a list of the office's screens; Back `/`)
- From `/front-office`: tile "BU Request Screen" → `/front-office/bu-request` (page, a task screen; Back `/front-office`)
- From a screen placeholder: "Back to Home" → `/` (page; Back `/`)
- From the unauthorised page and the not-found page: "Go to Home" → `/` (page; Back `/`)
- From any screen: "Sign out" → `/login` (page; ends the session)
- From any screen: profile menu item "Sign out of FX Structure" → `/login` (page; ends the session)
- From `/front-office/bu-request`: "Back to Home" → `/` (page; Back `/`)
- From `/front-office/bu-request`: "New BU Request" → `/front-office/bu-request?new=1` (page, a record with many fields and documents; Back `/front-office/bu-request`)
- From `/front-office/bu-request`: row link "Open request <id>" → `/front-office/bu-request?open=<id>` (page, one request; Back `/front-office/bu-request`)
- From `/front-office/bu-request`: row button "Correct" (status 03) or "Display" → `/front-office/bu-request?open=<id>` (page, one request; Back `/front-office/bu-request`)
- From `/front-office/bu-request?new=1` and `?open=<id>`: "Back to requests" and "Cancel" → `/front-office/bu-request` (page, the list; Back `/front-office/bu-request`)
- From `/front-office/bu-request?new=1` and `?open=<id>`: "Submit request" and "Resubmit for approval" → result panel on the same page (write control, runs on the mock until the SAP write is approved) (after UI approval)
- From the result panel: "Open request" → `/front-office/bu-request?open=<id>` (page, the request just saved; Back `/front-office/bu-request`)
- From the result panel: "Back to requests" → `/front-office/bu-request` (page, the list; Back `/`)
- From `/front-office/deal-approver`: "Back to Home" → `/` (page; Back `/`)
- From `/front-office/deal-approver`: row link "Open request <id>" and row button "Display" → display pop-up of that request (pop-up, a quick look at one record; closes on the same list `/front-office/deal-approver`)
- From `/front-office/deal-approver`: "Approve selected" and "Send selected for correction" → decision pop-up for the ticked requests (pop-up, few fields; closes on `/front-office/deal-approver`) (write control, runs on the mock until the SAP write is approved) (after UI approval)
- From the display pop-up of a pending request: "Approve" and "Send for correction" → decision pop-up for that request (pop-up; closes on `/front-office/deal-approver`) (write control) (after UI approval)
- From any screen (Mid Office User): sidebar section "Mid Office" → links "Send Request to 360T", "Forward Deal Confirmation", "Termination Confirmation", "MO Monitor", "Forward Settlement", "Forward Settlement Confirmation" → their `/mid-office/...` routes (page, a task screen or monitor; Back `/`)
- From `/mid-office/send-request-360t`, `/mid-office/forward-deal-confirmation`, `/mid-office/termination-confirmation`, `/mid-office/mo-monitor`: row link "Open hedge <id>" and row button "Display" → `?open=<id>` on the same route (pop-up, a quick look at one hedge; closes on the same list)
- From the Mid Office hedge display pop-up: "Worked on now in <screen>" link → `/mid-office/forward-deal-confirmation?open=<id>`, `/mid-office/termination-confirmation?open=<id>` or `/mid-office/send-request-360t?open=<id>` as the hedge status says (page with its pop-up; Back the list it came from)
- From each Mid Office screen: "Back to Home" → `/` (page; Back `/`)
- From `/mid-office/send-request-360t`: "Send to 360T (Test)" → inline result on the same list `/mid-office/send-request-360t`: once SAP confirms status 05 the hedge leaves the list and the list is read again; on an error the hedge stays and the error shows (write control, POST `ZFS_ST_SRV/MarkAsSent` with HedgeId, status 02 to 05 only, nothing goes to 360T; disabled until the person approves the SAP write) (after UI approval)
- From `/mid-office/forward-deal-confirmation`: "Generate MT300", "Check bank status", "Confirm deal", "Reject to Front Office", "Send back to bank" (write controls, shown unavailable: no SAP write service) (after UI approval)
- From `/mid-office/termination-confirmation`: "Confirm termination", "Reject termination" (write controls, shown unavailable: no SAP write service) (after UI approval)
- From `/front-office/bu-request-confirmation`: "Back to Home" → `/` (page; Back `/`)
- From `/front-office/bu-request-confirmation`: row link "Open request <id>" and row button "Display" → display pop-up of that request (pop-up, a quick look at one record; closes on the same list `/front-office/bu-request-confirmation`)
- From `/front-office/bu-request-confirmation`: "Approve selected" and "Send selected for correction" → decision pop-up for the ticked requests (pop-up, few fields; closes on `/front-office/bu-request-confirmation`) (write control, refused until the SAP write is approved) (after UI approval)
- From the display pop-up of a pending request on `/front-office/bu-request-confirmation`: "Approve" and "Send for correction" → decision pop-up for that request (pop-up; closes on `/front-office/bu-request-confirmation`) (write control) (after UI approval)
- From `/reporting/open-forwards`: "Back to Home" → `/` (page; Back `/`)
- From `/reporting/open-forwards`: "Refresh" → the same page, read again from SAP (page; Back `/`)
- From `/reporting/open-hedge-requests`: "Back to Home" → `/` (page; Back `/`)
- From `/reporting/open-hedge-requests`: "Refresh" → the same page, read again from SAP (page; Back `/`)
- From `/back-office/deal-creation`: row link "Open hedge <id>" and row button "Display" → `/back-office/deal-creation?open=<id>` (pop-up, a quick look at one hedge; closes on `/back-office/deal-creation`)
- From `/back-office/deal-creation`: "Back to Home" → `/` (page; Back `/`)
- From `/back-office/deal-creation`: "Create deal" → inline result on the same list: once SAP confirms status 07 with a deal number the hedge leaves the list and the list is read again; on an error the hedge stays and SAP's reason shows (write control, PUT `ZFS_ST_SRV/ZFS_ST_360TSet('<id>')`, status 05 only; disabled until the person approves the SAP write) (after UI approval)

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
(paths only); the browser calls them through the SAP relay. The BU Request Screen and the Deal Approver read the existing OData V2
service `ZFS_ST_BU_REQ_SRV` (key `fx-bu-request`, entity set `HEDGESet` over ZFS_ST_T001, read only, statuses 01 to 03, newest first;
31 rows read by FS Sprint on 2026-12-17). The V4 RAP service `ZFS_SD_FXBUREQUEST` / `ZFS_SB_FXBUREQUEST_O4_API` (for writes and
documents) is not created: VS Code ADT is not connected.

The Reporting screens read the existing OData V2 services `ZFS_ST_SRV` (key `fx-forwards`, entity set `ZFS_ST_360TSet`, 212 hedge requests of every status 01 to 16 with deal number Zrfha, rates, bank partner Zbp; FS Sprint test_api PASS 2026-12-17) and `ZFS_ST_NEW_SRV` (key `fx-banks`, entity set `ZFS_BANKSet`, 4 banks with name; read by FS Sprint 2026-12-17), both read only. Services tried and not usable: `ZFS_ST_FWD_PCR_SRV` (HTTP 501, GET_ENTITYSET not implemented), `ZFS_ST_SETTLE_SRV` (HTTP 500, runtime error SYNTAX_ERROR in the service), `ZFS_SB_FXDEAL_O4_API` (0 rows). No published service exposes the forward deal itself (VTBFHA and the CDS view `ZFS_ST_FWD_CDS`): a RAP read service over it needs VS Code ADT.

The Mid Office screens read the existing OData V2 service `ZFS_ST_SRV` (key `fx-mid-office`, path `/sap/opu/odata/sap/ZFS_ST_SRV/`,
entity set `ZFS_ST_360TSet` over ZFS_ST_T001; 212 rows read by FS Sprint on 2026-12-17, PASS). It ignores `$top`, `$filter`
and `$orderby`, so each screen reads it once and selects its rows in the browser. On 2026-12-17 the POST function import `MarkAsSent`
(input `HedgeId`, Edm.String, MaxLength 10; returns the hedge) was added to it for MO001 (`ZCL_ZFS_ST_MPC_EXT` DEFINE and
`ZCL_ZFS_ST_DPC_EXT` execute_action, transport DS4K907546). It moves only the given hedge from status 02 to 05 after the lock,
status, company code authorization (F_BKPF_BUK, 02) and detail checks, and transmits nothing to 360T. The app does not call it yet:
the SAP write is not approved, and no live POST has been run. Tested and not usable for the screens on 2026-12-17:
`ZFS_ST_MT300_NEW_SRV` (DealSet reads; its other sets need a HedgeId filter; writes are V2 function imports), `ZFS_ST_FWD_PCR_SRV` (501,
create only), `ZFS_ST_SETTLE_SRV` (500 SYNTAX_ERROR), `ZFS_ST_HEDGE_SRV` (501).

## Solution design

- **Data sources:** `fx-bu-request` and `fx-deal-approver` — live requests read from SAP through the V2 service `ZFS_ST_BU_REQ_SRV` (read only, `FrontEnd/src/fx/sap/`); `fx-mid-office` — live hedges read through the V2 service `ZFS_ST_SRV` (MO001's MarkAsSent off until the SAP write is approved); writes refused until UI approval and SAP write approval; the other screens are placeholders; SAP S/4HANA, SAP TRM, 360T and bank connections are later phases.
- **UI:** one central registry (`FrontEnd/src/fx/registry.ts`) drives the sidebar, Home tiles, search, route guard, breadcrumbs and catalogue. Login with user dropdown; role Home with tiles; collapsible sidebar with expandable office sections; breadcrumb `Home / <section> / <screen>`. The BU Request Screen is a list with status tabs and a request page; it shows counts per status only, no charts. The template Settings pages are not in the navigation.
- **Volumes and performance:** the BU list holds the last 100 requests; the Mid Office screens read all hedges of ZFS_ST_T001 once (212 on 2026-12-17) and filter in the browser; the other screens read nothing.
- **Services:** `ZFS_ST_BU_REQ_SRV` (V2, read only, set HEDGESet, key `fx-bu-request`): used fields ZhedgeId, Zstatus, Zbu, Zbukrs, ZbookingDate, ZvalueDate, Zamount, Zcurrency1, Zcurrency2, ZbuySell, Zrfha, Zremark, Zcruser, Zdcrdat, Ztcrtim, Zupuser, Zdupdat, Ztuptim; missing: documents, status texts, value lists (the app keeps fixed texts and the lists seen on the requests). Planned for writes: `ZFS_SB_FXBUREQUEST_O4_API` (V4). `ZFS_ST_SRV` (V2, set ZFS_ST_360TSet, key `fx-mid-office`): the hedge fields of ZFS_ST_T001 with spot and forward rates and partner; POST function import `MarkAsSent` (HedgeId) for MO001.
- **App tables:** none (Front end only).
- **Acceptance checks:**
  - `shared` — wrong password or no user selected → a message, no sign-in
  - `shared` — a user opens a screen of another office by URL → "You do not have access to this page", not the screen
  - `shared` — unknown route → "Page not found" with a way back to Home
  - `shared` — reload keeps the session; sign-out returns to `/login`
  - `fx-registry` — 21 screens, unique IDs and routes, requested sequence per section
  - `home` — each role sees only the tiles of its office and Reporting; search narrows them
- **SAP write integration, FO001 BU Request (stage 1, built 2026-12-17, not yet run against SAP):**
  - Write path: the existing V2 service `ZFS_ST_BU_REQ_SRV`, extended (the person chose this over a new RAP service). The web app sends one plain POST (create) or PUT (resubmit, status 03 only) of HEDGESet; SAP's DPC_EXT `ZCL_ZFS_ST_BU_REQ_DPC_EXT` validates (the program's rules), numbers the request (number range ZFS_ST/01), inserts or updates ZFS_ST_T001 (status 01), commits, and calls `ZCL_FS_TRM_BU_MAIL` for the approver notification (Approve and Reject links with a 7-day token in ZFS_ST_T010, CC without buttons). The web app never writes a table.
  - Duplicate guard: SAP returns the existing request with a warning when the same user sent the same fields in status 01 within 120 seconds; the web app also sends an identical open call once.
  - Result shown: the request number from SAP's answer, SAP's message (`sap-message` header) and the mail line; an error shows SAP's text on the field it names (target property). Nothing is shown as saved unless SAP returns the entity.
  - Objects: `ZCL_FS_TRM_BU_MAIL` (new, ZFS_ST, DS4K907708) and `ZCL_ZFS_ST_BU_REQ_DPC_EXT` (changed, DS4K907546, the request that already locks it). ATC 2026-12-17: 0 errors; 2 priority 2 findings in the existing code (buffered table T001 in a JOIN, SELECT * on 11% of fields), not chased. No ABAP Unit class exists yet.
  - Not built yet: document upload to SAP DMS (the person chose ZFS_DMS_UPLOAD plus a ZFS_ST_T003 link; needs a new action on the service), the Deal Approver and BU Request Confirmation decisions (M027, M002), and Bank Settlement, Deal Creation, Forward Error Correction, Termination and MTM (each to be analysed on its own).
  - Test gate: no SAP data write and no write test until Status is "UI approved" and the person approves the SAP call. Test steps: create a request on FO001 with a Dev/Quality business unit and a small amount, check the number in the result panel, read it back in the list, open it in ZFS_ST_M027 (it shows in Deal Approver once SAP lists it), check the mail in SOST; repeat the same submit within 2 minutes and expect the "already created" warning; correct a status 03 request and expect status 01 under the same ID.
- **Phase 2, FO001 BU Request Screen (ZFS_ST_M001):**
  - Data sources: `fx-bu-request` — new RAP (read, V4) over ZFS_ST_T001 (requests), T002 (status texts), T003 (documents), ZFS_DEMO_T123 with T001 (enabled company codes), TVARVC `ZFS_ST_BU_MASTER` (business units), TCURC/TCURT/TCURX (currencies); Submit, Resubmit, upload: labelled mock layer, SAP write only after UI approval and SAP write approval. The live write must call the SAP program's own logic (number range ZFS_ST/01, document service, e-mail), never write ZFS_ST_T001 directly.
  - Standard checked: find_services could not search the Gateway catalogue (HTTP 500); the existing V2 `ZFS_ST_BU_REQ_SRV` lists no status texts, documents or value lists and its list read fails above 1 row; V2 is read only in the template.
  - CDS: six interface views `ZFS_I_FxBuRequest` (association `_Status`), `ZFS_I_FxStatus`, `ZFS_I_FxBuDocument`, `ZFS_I_FxCompanyCode`, `ZFS_I_FxBusinessUnit`, `ZFS_I_FxCurrency` (all active, package ZFS_ST, transport DS4K907708). Service definition `ZFS_SD_FXBUREQUEST` and binding `ZFS_SB_FXBUREQUEST_O4_API` pending.
  - Authorization: views read customizing and request data with `authorizationCheck: #NOT_REQUIRED`; the company authority (F_BKPF_BUK) belongs to the SAP write and is checked by SAP on it.
  - Volumes: the list reads the last 100 requests, server paged; value lists are small.
  - Rules in the web app (`FrontEnd/src/fx/hedge/bu-request-rules.ts`, same texts as the SAP program): list shows statuses 01 to 03 only, newest first; only status 03 can be edited; resubmitting returns the request to 01 under the same ID; Trade Value is always in Curr1 with the decimals of Curr1 (at most 2, up to 15 digits, above 0); documents are PDF only, 5 MB each, 10 per submission, type Internal Documents (D02), none mandatory.
  - Acceptance: `fx-bu-request` — a request with an empty Business Unit → "Unable to create request. Business Unit is mandatory." and no submit; Value Date before Booking Date → "Value Date cannot be before the Booking Date."; Curr1 equal Curr2 → "Curr1 and Curr2 must be different."; a request in status 01 or 02 opens read only; status 03 opens editable and, once resubmitted, is back in status 01 under the same ID; a non-PDF file → "<name> is not a PDF document."
  - Spec: `records/fx-structure-spec.md` section FO001.
- **Phase 2, FO002 Deal Approver (ZFS_ST_M027):**
  - Data sources: `fx-deal-approver` — labelled mock now, sharing the BU Request mock requests (one browser session); the SAP side is the program's `get_requests` (ZFS_ST_T001 with zflag X, all statuses, newest first, 500 rows) for the list and its `process_decision` for Approve and Send for correction. A SAP read service for the list is pending together with the FO001 one; the live decision must call SAP's own logic (status change, e-mail E071 and E072 through ZFS_NY_TRMT010), never write ZFS_ST_T001 directly.
  - Rules in the web app (`FrontEnd/src/fx/hedge/deal-approver-rules.ts`, same texts as SAP): only status 01 can be decided; Approve gives 02, Send for correction gives 03 and stores the comment as the remark; comment optional, cut to 255 characters; no selection → "Select at least one request."; a request no longer pending is skipped and reported ("Not changed (no longer pending): …"); nothing changed → "None of the selected requests is pending approval any more."; Trade Value is shown in Curr1 for BUY and Curr2 for SELL.
  - Volumes: list reads the last 500 requests of all statuses.
  - Acceptance: `fx-deal-approver` — the list opens on Request Created; approving a selected request → "1 request(s) approved." and it moves to Request Confirmed; sending for correction with a comment → the comment shows as the correction remark; a request already decided cannot be decided again; a Mid Office user is refused.
  - Spec: `records/fx-structure-spec.md` section FO002.
- **Phase 2, FO003 BU Request Confirmation (ZFS_ST_M002):**
  - Data sources: `fx-bu-request-confirmation` — the same live V2 service `ZFS_ST_BU_REQ_SRV` (HEDGESet, read only). The SAP program lists ZFS_ST_T001 with zflag blank (all statuses); the screen keeps the rows whose Zflag is false in the browser (live profile 2026-12-17: 18 false, 13 true of 31). The service itself returns statuses 01 to 03 only. Approve and Send for correction are refused until UI approval and SAP write approval; the live decision must call the program's own logic.
  - Rules: same as FO002 (`deal-approver-rules.ts`).
  - Volumes: the list reads the newest 500 requests, then filters on Zflag.
  - Acceptance: `fx-bu-request-confirmation` — the list opens on Request Created; a request flagged in SAP is not listed; approving answers "Saving to SAP is not switched on yet" and changes nothing; a request opens as a display pop-up.
  - Spec: `records/fx-structure-spec.md` section FO003.
- **Phase 3, RP001 Open Forwards (Reporting):**
  - Data sources: `fx-open-forwards` — live V2 `ZFS_ST_SRV` / ZFS_ST_360TSet (all 212 requests read in one call, no paging needed at this volume) and `ZFS_ST_NEW_SRV` / ZFS_BANKSet for bank names; read only, nothing written. Status texts are the 15 rows of ZFS_ST_T002.
  - Decision and next action: which forwards are still open, which fall due soon or are past their value date; the next action is outside this screen (Termination, Settlement), so it has no drill yet.
  - Definition (assumption, to be confirmed at UI approval): a forward is open when its deal number Zrfha is filled and its status is not 14 (Deal Terminated) or 15 (Deal Termination Confirmed); status 16 (Deal Netting) stays open. Requests without a deal number (statuses 01 to 06) are hedge requests, not forwards, and belong to RP002.
  - KPI grain: one row of ZFS_ST_360TSet is one request or deal. Open forwards = count of open rows after the filters; "within 30 days" = value date from today to today + 30; "past value date" = value date before today (local date), still open; Banks = distinct bank partners. The open amount is Zamount in Currency 1, added per Currency 1 only, never across currencies.
  - Volumes: 212 rows in SAP, 152 with a deal number; the screen filters in the browser.
  - Acceptance: `fx-open-forwards` — only rows with a deal number and not status 14 or 15 are listed, nearest value date first; the bank shows its name; the open amount is shown per currency; Buy / Sell, Bank and search filters narrow the list and the amounts; no match → "No open forwards match the selection."
  - Spec: `records/fx-structure-spec.md` section RP001.
- **Phase 3, RP002 Open Hedge Requests (Reporting):**
  - Data sources: `fx-open-hedge-requests` — the same live V2 `ZFS_ST_SRV` / ZFS_ST_360TSet read as RP001 (all 212 rows, filtered in the browser); read only, nothing written.
  - Decision and next action: which business unit requests still wait for their deal, at which step, and which are late; the next action (approve, send to 360T, create the deal) belongs to other screens, so there is no drill yet.
  - Definition (assumption, to be confirmed at UI approval): a hedge request is open when its deal number Zrfha is blank and its status is 01 Request Created, 02 Request Confirmed, 05 Sent to 360T or 06 Sent for Deal Creation. Status 03 (Rejected in SAP) and rows without a deal in any other status are not listed.
  - KPI grain: one row of ZFS_ST_360TSet is one request. Open requests = count after the filters; Request Created, Request Confirmed and At 360T or deal creation (05 + 06) = count per status; Past value date = value date before today (local date), with "within 30 days" shown beside it. The open amount is Zamount in Currency 1, added per Currency 1 only.
  - Volumes: 212 rows in SAP; the screen filters in the browser.
  - Acceptance: `fx-open-hedge-requests` — only rows without a deal number in status 01, 02, 05 or 06 are listed, nearest value date first; a rejected request (03) and every row with a deal is not; counts per status and the amount per currency agree with the list; Status, Buy / Sell and search narrow the list; no match → "No open hedge requests match the selection."
  - Spec: `records/fx-structure-spec.md` section RP002.
- **Phase 3, RP003 Forward Dashboard (Reporting):**
  - Data sources: `fx-forward-dashboard` — the same live V2 `ZFS_ST_SRV` / ZFS_ST_360TSet and `ZFS_ST_NEW_SRV` / ZFS_BANKSet reads as RP001 (all rows, grouped in the browser); read only, nothing written.
  - Decision and next action: where the open forward book stands, what falls due soon or is late, which bank holds it and what needs a correction; the next action is the list of deals in Open Forwards (button), the deal actions (Termination, Settlement) belong to later screens.
  - Definition (assumption, to be confirmed at UI approval): the forwards are the open forwards of RP001 (deal number filled, status not 14 or 15; 16 stays open). Confirmed by the bank = status 10; To correct = status 11 or 12.
  - KPI and chart grain: one row of ZFS_ST_360TSet is one deal, after the selection. Maturity ladder = value date counted from the key date (today, local date): past, 0 to 30, 31 to 90, 91 to 180, over 180 days. Bars show the number of deals; the amount (Zamount in Currency 1) is written beside each bar per currency and never added across currencies.
  - Volumes: 212 rows in SAP, 152 with a deal number; the screen groups in the browser.
  - Acceptance: `fx-forward-dashboard` — the KPIs count only open forwards; the ladder, status, bank and currency panels agree with the list of RP001; amounts stay per currency; the bank selection narrows every part; the next-to-fall-due table lists the nearest future value dates and its button opens Open Forwards.
  - Spec: `records/fx-structure-spec.md` section RP003.
- **Phase 3, RP004 Bankwise Settlement (Reporting):**
  - Data sources: `fx-bankwise-settlement` — the same live V2 `ZFS_ST_SRV` / ZFS_ST_360TSet and `ZFS_ST_NEW_SRV` / ZFS_BANKSet reads as RP001; read only. The settlement services are not usable (`ZFS_ST_SETTLE_SRV` HTTP 500 SYNTAX_ERROR, `ZFS_ST_FWD_PCR_SRV` HTTP 501, tested again 17-12-2026), so there is no paid or unpaid status.
  - Decision and next action: which bank settles how many open forwards in the coming days, and where a deal is still open past its value date; the next action is the deal list in Open Forwards (button).
  - Definition (assumption, to be confirmed at UI approval): the forwards are the open forwards of RP001; a deal settles on its value date. Windows counted from today: past value date, next 7 days, 8 to 30 days, over 30 days. Confirmed = status 10; To correct = status 11 or 12. Bank numbers are compared without leading zeros (ZFS_ST_T001 holds 0400000000, the bank list 400000000).
  - KPI grain: one row of ZFS_ST_360TSet is one deal, after the selection; amounts are Zamount in Currency 1, added per Currency 1 only.
  - Acceptance: `fx-bankwise-settlement` — one row per bank with the count per window, confirmed and to correct and the amount per currency; the KPIs agree with the table; the "next 30 days" table lists only deals in the 7-day and 8-to-30-day windows, nearest first; Company Code narrows every part.
  - Spec: `records/fx-structure-spec.md` section RP004.
- **Phase 3, RP005 NOP (Net Open Position) (Reporting):**
  - Data sources: `fx-nop` — the same live V2 `ZFS_ST_SRV` / ZFS_ST_360TSet read as RP001; read only.
  - Decision and next action: in which currency the open forwards leave the company long or short; the next action (hedge more or less) is a front office decision outside this screen, the button opens the deal list.
  - Definition (assumption, to be confirmed at UI approval): net position of a currency = Zamount of the open forwards in Buy minus Zamount in Sell, counted in Currency 1 only; Long above zero, Short below, Flat at zero. The Currency 2 leg and a valuation in a home currency are not available, so positions are never added across currencies. The Value Date selection keeps the forwards due within 30, 90 or 180 days (past-due forwards stay in).
  - Acceptance: `fx-nop` — per currency the bought, sold and net amounts agree with the open forwards of RP001; Sell lowers the net; Business Unit, Company Code and the horizon narrow the table and the KPIs.
  - Spec: `records/fx-structure-spec.md` section RP005.
- **Phase 3, RP006 Front Office Dashboard (Reporting):**
  - Data sources: `fx-front-office-dashboard` — the same live V2 `ZFS_ST_SRV` / ZFS_ST_360TSet read as RP001; read only.
  - Decision and next action: what the front office still has to bring to a deal and how large the forward book is; the next actions are the lists in Open Hedge Requests and Forward Dashboard (buttons).
  - Definition (assumption, to be confirmed at UI approval): open requests as in RP002 (no deal, status 01, 02, 05 or 06); open forwards as in RP001; Rejected = status 03; raised in the last 7 days = created date within the last 7 days, any status; To correct = open forwards in status 11 or 12.
  - Acceptance: `fx-front-office-dashboard` — the KPIs agree with RP001 and RP002; the pipeline shows only open requests per status with the amount per currency; the latest table lists the five newest requests of any status, newest first; Business Unit and Company Code narrow every part.
  - Spec: `records/fx-structure-spec.md` section RP006.
- **Mid Office, MO001 to MO006 (ZFS_ST_M003, M005, M017, M016, M031, M007):**
  - Data sources: `fx-mid-office` — all hedges from `ZFS_ST_SRV` / `ZFS_ST_360TSet`, read once per screen; each program's selection applied in the browser (`FrontEnd/src/fx/hedge/mid-office-rules.ts`, `MO_SCOPE`): MO001 status 02; MO002 statuses 07 to 12 with a deal number; MO003 status 14; MO004 every hedge with a deal number. MO005 needs ZFS_ST_FWD_CDS with utilisation, cancellation and rollover sums; MO006 needs linked deals and the approval status of ZFS_NY_TRMT006: neither has a SAP read service, so both show the missing service and no rows.
  - Code: SAP call `FrontEnd/src/fx/sap/mid-office-sap.ts`; rules and service `FrontEnd/src/fx/hedge/mid-office-rules.ts`, `mid-office-service.ts`; screens `FrontEnd/src/fx/screens/mid-office/<screen>/` on the shared `HedgeWorklist`, `HedgeDisplay`, `MissingSource`.
  - Actions: MO001 "Send to 360T (Test)" is wired to the V2 POST function import `ZFS_ST_SRV/MarkAsSent` (HedgeId; SAP moves only that hedge from status 02 to 05, nothing transmitted to 360T; on confirmed status 05 the row leaves the list, on an error it stays with the error shown), and stays disabled while `SEND_360T_WRITE_APPROVED` is false; the person's explicit request for this V2 POST overrides the template's "V2 is read only" default. The other actions are shown disabled with the missing SAP operation; nothing simulates a 360T submission, confirmation or settlement.
  - Acceptance: `fx-mid-office` — a Mid Office user opens all six screens from the sidebar; MO001 lists only status 02 hedges, earliest value date first; Value Date from after to → "Value Date from must not be after Value Date to."; a SAP failure shows the SAP message and no rows; the MO Monitor has no SAP actions; Front and Back Office users cannot open the Mid Office screens.
  - Spec: `records/fx-structure-spec.md` section "Mid Office (MO001 to MO006)".
- **Screen contracts:**
  - `fx-front-office-dashboard` — first read: how many requests wait for a deal and how large the forward book is; action: narrow by business unit or company code, then open the request or forward report; view: KPI row, bar panels and a short table, density compact; avoid: summing amounts across currencies, pie or donut charts, any write
  - `fx-nop` — first read: in which currencies the open forwards are long or short; action: narrow by business unit, company code or value date horizon, then open the deal list; view: KPI row and one table per currency, density compact; avoid: adding positions across currencies, a valuation we cannot read, charts, any write
  - `fx-bankwise-settlement` — first read: which bank settles how many open forwards soon; action: narrow by business unit or company code, then open the deal list; view: KPI row and a table per bank with settlement windows, density compact; avoid: a paid or unpaid status we cannot read, summing amounts across currencies, any write
  - `fx-forward-dashboard` — first read: how many forwards are open, when they fall due and with which bank; action: narrow by business unit, company code or bank, then open the Open Forwards list; view: KPI row, bar panels and a short table, density compact; avoid: summing amounts across currencies, pie or donut charts, any write
  - `fx-open-hedge-requests` — first read: the requests waiting for a deal and at which step; action: filter and find a request; view: report table with a KPI row per step, density compact; avoid: summing amounts across currencies, charts, any write
  - `fx-open-forwards` — first read: the forwards that are open now and when they fall due; action: filter and find a deal; view: report table with a KPI row, density compact; avoid: summing amounts across currencies, charts, any write
  - `fx-bu-request-confirmation` — first read: requests not flagged yet that wait for a decision; action: approve or send for correction one or several; view: list with status tabs and checkboxes, display and decision pop-ups; avoid: any decision stored in SAP before approval, charts
  - `fx-deal-approver` — first read: requests waiting for my decision; action: approve or send for correction one or several; view: list with status tabs and checkboxes, display and decision pop-ups; avoid: any decision stored in SAP before approval, charts
  - `fx-bu-request` — first read: my recent hedge requests and their status; action: raise a new request, or correct a request sent for correction; view: list with status tabs and KPI row, then a request page with documents; avoid: any write to SAP before approval
  - `fx-mid-office` — first read: the hedges my Mid Office step works on now; action: find and display a hedge, follow it to the screen that works on it; view: KPI row, status tabs, filters, table, display pop-up; avoid: any simulated SAP action, sample rows on screens without a SAP read
  - `home` — first read: which applications my office can open; action: open a tile or search; view: tiles by section; avoid: KPIs, charts, dummy numbers
  - `placeholder` — first read: screen name, ID, section, description; action: back to Home; view: header and a "later phase" note; avoid: forms, tables, workflows

## Open questions

| # | Question | Answer | Answered on |
|---|---|---|---|
| 1 | What does this application need to be built? | Front end only | 2026-12-16 |
| 2 | Home (Overview) plan: welcome with office role, Operational tiles for the user's office, Reporting tiles, search; no KPIs or charts | Build as planned (Recommended) | 2026-12-16 |
| 3 | How it works page: four phases (Front, Mid, Back Office, Reporting) with the 21 screens as steps, labelled as planned | Build as planned (Recommended) | 2026-12-16 |
| 4 | The template requires a captcha on the login page; keep it? | Keep the captcha (Recommended) | 2026-12-16 |
| 5 | Keep the template Settings pages in the navigation? | Remove them for now (Recommended) | 2026-12-16 |
| 6 | Agreed Overview plan | Home is a custom page `home`: (1) welcome with user and office role from the session; (2) Operational tiles of the user's office in registry sequence, each opens its route; (3) Reporting tiles, all roles; (4) search over name and description of the user's authorized tiles. No KPIs, amounts or charts. | 2026-12-16 |
| 7 | Phase 2, BU Request Screen (ZFS_ST_M001): where does its data come from, and how does Submit work? | New RAP read service + labelled mock for Submit (Recommended) | 2026-12-16 |
| 8 | The existing V2 service ZFS_ST_BU_REQ_SRV fails above 1 row (HTTP 500). Keep the new RAP read service? | Keep the new RAP read service (Recommended) | 2026-12-16 |
| 9 | Area code for the new RAP objects | TRM (Recommended) | 2026-12-16 |
| 10 | Package and transport | Package ZFS_ST, new transport (Recommended) | 2026-12-16 |
| 11 | Why are the screens still placeholders? Build them like in SAP, with their program names. | "Why have the screens not added yet in the FX Structure application / i want you to make the screens in the tiles instead of just placeholders in them, the screen should be made how it is in SAP with their respective TCodes/Program name shared earlier. please do it" — FO001 built first on the labelled mock; the other seven screens follow one per turn in the agreed order. | 2026-12-16 |
| 12 | "can you add real data in the BU Request Screen" — VS Code ADT is still not connected, so `ZFS_SD_FXBUREQUEST` and `ZFS_SB_FXBUREQUEST_O4_API` cannot be created. How to continue? | Connect VS Code ADT, then re-send (Recommended) | 2026-12-16 |
| 13 | "leave FO001 on the mock and build FO002 Deal Approver next." | FO001 stays on the labelled mock (live read parked); FO002 built on the labelled mock, sharing its requests. | 2026-12-16 |
| 14 | "can you add real data to the - BU Request Screen - Deal Approver screens instead of dummy data" | Both screens now read the live requests (read only) through the existing V2 service `ZFS_ST_BU_REQ_SRV`, which FS Sprint read with 31 rows on 2026-12-17 (the earlier failure above 1 row no longer shows). Submit, Resubmit, Approve and Send for correction are refused with a message until UI approval and SAP write approval. Documents are not in this service, so none are listed. | 2026-12-17 |
| 15 | Status 03 is "Rejected" in SAP's ZFS_ST_T002 but "Sent For correction" in the app (the SAP program's wording). | Kept as "Sent For correction"; to be confirmed by the person at UI approval. | 2026-12-17 |
| 16 | "Implement the FS Sprint Mid Office with live SAP data" (MO001 to MO006, SAP programs as the reference, no simulated confirmation, settlement or 360T submission, changes left uncommitted on `fsprint-jg`) | MO001 to MO004 read the live hedges of `ZFS_ST_SRV` (read only) and select them per program; every SAP action is shown unavailable with the missing operation; MO005 and MO006 show the missing SAP read service and no rows. Live row comparison with SAP pending the first relay run. | 2026-12-17 |
| 17 | How it works still labels every step "Planned", including the four Mid Office screens now reading SAP. | Left as is this turn; to update with the person once the screens are approved. | 2026-12-17 |
| 18 | SAP-side security found while reading the Mid Office programs: `ZCL_FS_ST_FWD_SETTLE` `check_auth` is hard-coded to one user; no AUTHORITY-CHECK in the M005, M007, M016, M017, SETTLE, 360T and MT300_NEW actions; four-eyes approval is off. | Open: for the SAP owners before any Mid Office write is wired. | 2026-12-17 |
| 19 | MO005 and MO006 have no SAP read service (searched again 2026-12-17: no candidate). How to unblock them? | "Leave them blocked for now" (the other options were a new read-only RAP service, or the person supplies a service). | 2026-12-17 |
| 20 | "Do it for only these 3 screens first": Send Request to 360T, Forward Deal Confirmation, Termination Confirmation | Scope of the first review is MO001, MO002 and MO003 (live read only, actions unavailable until SAP offers a verified write). MO004 (MO Monitor) is already built read only and left as is; MO005 and MO006 stay blocked. No further Mid Office work is started until these three are checked. | 2026-12-17 |
| 21 | "Update the existing Send to 360T button on MO001 to match the test-mode Send behavior in SAP GUI program ZFS_ST_M003" (POST `ZFS_ST_BU_REQ_SRV/SendTo360t` with HedgeId, label "Send to 360T (Test)", "only for the sent to 360 t") | Wired and disabled: HedgeId (Edm.String, MaxLength 10) added to the function import in `ZCL_ZFS_ST_BU_REQ_MPC_EXT` (transport DS4K907546, active); the screen checks `$metadata` for it at run time. Still open: HedgeId seen in the active `$metadata` XML; the handler has no return entity set, so the live answer may not confirm status 05; the relay must pass the HedgeId query; retitle `fx-bu-request` in services.json when the write is approved. | 2026-12-17 |
| 22 | "can you create the further screens as well now, and do not use dummy data but use real SAP data ... create Front Office and Back Office Screens as well." | Built one screen per turn on the live SAP read, in the order FO003, BO002, BO001, BO003, BO004, BO005. FO003 BU Request Confirmation is built on the live V2 service. | 2026-12-17 |
| 23 | FO002 and FO003 are near copies in SAP: M027 (text "BU Confirmation") lists requests with zflag X, M002 (text "BU Request Approval") lists zflag blank. The app's names (FO002 Deal Approver = M027, FO003 BU Request Confirmation = M002) may be swapped. | Kept as agreed in the brief; FO003 lists the unflagged requests as M002 does. FO002 still shows all requests (flag not applied yet); to be confirmed by the person at UI approval. | 2026-12-17 |
| 24 | "Yes this is perfect now please do the same for the REPORTING APPLICATIONS: Open Forwards, Open Hedge Requests, Forward Dashboard, Bankwise Settlement, NOP (Net Open Position), Front Office Dashboard" | Built one screen per turn on live SAP data, read only, in that order. RP001 Open Forwards is built on `ZFS_ST_SRV` and `ZFS_ST_NEW_SRV`. The earlier Back Office screens (BO002, BO001, BO003, BO004, BO005) wait until the six Reporting screens are done. | 2026-12-17 |
| 25 | "the data FO001 live read part is done but it still is under "Build Steps" can you check what is the issue and if it is actually done then mark it is as done and then move forward with the other reporting screens then continue with step 17,18,19 and 20." | The FO001 read side is done through the V2 service `ZFS_ST_BU_REQ_SRV`: the worklog item 10b was never ticked, now marked done (the V4 RAP write side stays open and is not part of it); the duplicate RP003 line removed. RP004 Bankwise Settlement, RP005 NOP and RP006 Front Office Dashboard built on the live read, all in this turn, so all six Reporting screens are live. | 2026-12-17 |
| 26 | "# Enable SAP Write Integration" (BU Request first, then M027, M002, M018, M004, M011, M015, M010): which write path? | "Extend existing V2 service (Recommended)" | 2026-12-17 |
| 27 | Attachments of a BU request: where do they go? | "Send PDFs to SAP DMS (Recommended)" | 2026-12-17 |
| 28 | When may the first SAP write run? | "Build now, test after approval (Recommended)": build the write path now, run no SAP data write or write test until Status is "UI approved" and the person approves the SAP call | 2026-12-17 |
| 29 | "can you continue and start building the Back Office screens with read and write SAP as you have done for the Front Office screens." | Built one screen per turn, BO002 Deal Creation first (live read, Create deal built and switched off); then BO001, BO003, BO004, BO005, BO006. | 2026-12-18 |
| 30 | BO001 Bank Settlement: what does it show? | "Forward settlement worklist (Recommended)" | 2026-12-18 |
| 31 | BO006 Payment Monitor: what does it show? | "Settlement and payment status (Recommended)" | 2026-12-18 |
| 32 | SAP writes in this round: which services? | "Existing services only (Recommended)": no new RAP service, no change of the SAP classes | 2026-12-18 |
| 33 | When may the Back Office writes run? | "Build now, test after approval (Recommended)": same as row 28 | 2026-12-18 |

Standing instruction (2026-12-17): "Wait for my separate approval before enabling SAP writes or running a live POST." `SEND_360T_WRITE_APPROVED` stays false until then.


Area code: TRM (agreed 2026-12-16). Transport DS4K907708, package ZFS_ST.

Write integration notes (2026-12-17): messages 218 to 220 of ZFS_TRM_MSG are reserved (duplicate, mail sent, mail failed) but not created, because the ADT tool cannot edit a message class and a whole-class upload of the shared class is too risky; the handler uses text-only messages meanwhile. ZCL_ZFS_ST_BU_REQ_DPC_EXT is changed in transport DS4K907546 (FS_DEV's open request that already locks it), not DS4K907708. VS Code ADT (adt-mcp) was not connected (invalid bearer token); the built-in connector was used.

Pending (shown at UI approval): the demonstration logins and browser-side route protection are not production security.

Pending (shown at UI approval): the BU Request Screen (FO001) lists the live requests of SAP (statuses 01 to 03). Submit and Resubmit are built to call SAP (POST and PUT of the V2 service; SAP numbers, saves and mails), but have not been run against SAP: the first run waits for UI approval and the person's SAP write approval. PDF documents are checked in the browser but not sent to SAP yet (the DMS upload is the next stage), and the screen says so after a submit. The approver mail is sent by SAP; its text is not shown if SAP does not report it. Documents of a request are not read from SAP (the V2 service has none), the Business Unit list is the program's units plus those found on requests, and status 03 is shown as "Sent For correction" although SAP's status table says "Rejected". Viewing a stored PDF and the approver e-mail links are not available.

Pending (shown at UI approval): the Deal Approver (FO002) lists the same live requests (read only). Approve and Send for correction answer "Saving to SAP is not switched on yet" and change nothing, no e-mail goes to the requester; the live decision must call the SAP program's own logic after the SAP write approval. No documents are listed or opened.

Pending (shown at UI approval): the BU Request Confirmation (FO003) lists the live requests that SAP has not flagged (read only, statuses 01 to 03 as the service returns them). Approve and Send for correction answer "Saving to SAP is not switched on yet" and change nothing. It is nearly the same screen as the Deal Approver; whether the two names are swapped in SAP (M002 "BU Request Approval", M027 "BU Confirmation") is to be confirmed.

Pending (shown at UI approval): Open Forwards (RP001) lists the live hedge requests of SAP that have a deal number and are not terminated (read only). It shows what the request holds: the deal's leg amounts, product type, counterparty and lifecycle dates are not available because no published service exposes the forward deal (VTBFHA); the amount is the request's Trade Value in Currency 1. "Open" is an assumption (deal number filled, status not 14 or 15) to be confirmed. Status 03 reads "Rejected" in SAP's own table.

Pending (shown at UI approval): the Forward Dashboard (RP003) counts the open forwards of SAP's request table (read only) by value date, status, bank and currency. "Open" and "to correct" (status 11 and 12) are assumptions to be confirmed; the leg amounts, product type, counterparty, MTM and rates of the deal itself are not available (no published service exposes the deal), so no exposure or valuation is shown; the SAP program behind this report is not confirmed.

Pending (shown at UI approval): Open Hedge Requests (RP002) lists the live requests of SAP that have no deal number yet and are in status 01, 02, 05 or 06 (read only). "Open" is an assumption to be confirmed; status 03 reads "Rejected" in SAP's own table and is not listed; the SAP program behind this report is not confirmed.

Pending (shown at UI approval): Bankwise Settlement (RP004) cannot show whether a deal was paid: the settlement services of SAP do not answer (HTTP 500 and 501), so it counts the open forwards per bank by value date and a past value date only means the deal is still open. NOP (RP005) counts only Currency 1 of each forward (Buy adds, Sell subtracts); the Currency 2 leg and a valuation are not available, so the position is incomplete as a currency exposure. The Front Office Dashboard (RP006) uses the same "open" definitions as RP001 and RP002 (assumptions). The SAP programs behind the three reports are not confirmed.

Pending (shown at UI approval): Send Request to 360T (MO001) lists the live hedges, but "Send to 360T (Test)" stays disabled until the person approves the SAP Quality write. Even then it only calls `MarkAsSent` of ZFS_ST_SRV (status 02 to 05 in SAP); nothing is transmitted to 360T, because SAP has no real 360T connection. `MarkAsSent` raises literal texts, not ZFS_TRM_MSG messages.

Pending (shown at UI approval): Forward Deal Confirmation (MO002) lists the live deals but cannot generate or match the MT300, confirm a deal or reject it to the Front Office: SAP offers these only as V2 function imports (`ZFS_ST_MT300_NEW_SRV`), not as a write service the app may call. The MT300 message itself is not compared on the screen.

Pending (shown at UI approval): Termination Confirmation (MO003) lists the live terminated hedges but cannot confirm or reject a termination: SAP has no write service for it (the program uses SAP GUI and BAPI_FTR_FXT_SETTLE).

Pending (shown at UI approval): Forward Settlement (MO005) and Forward Settlement Confirmation (MO006) show no records: SAP has no read service for the forward settlement data (ZFS_ST_FWD_CDS with utilisation, cancellation and rollover sums; linked deals and approval status), nor a create or settle service.

Pending (shown at UI approval): the Mid Office screens have not yet been compared with SAP row by row; the first run through the relay checks the count and a sample per screen.

Pending (shown at UI approval): Deal Creation (BO002) lists the live hedges in status 05 Sent to 360T and 06 Sent for Deal Creation, as ZFS_ST_M004 does, but "Create deal" stays disabled until the person approves the SAP Quality write, and it has not been run in SAP. SAP's service creates a deal only from status 05, so a status 06 hedge is listed but cannot be selected. The service books a simplified deal (product type 40A, transaction type 400, bank 400000000 when none is given) and sets status 07; M004's valuation class, dealer, notification mail and stored documents are not done from this screen. The bank list comes from ZFS_ST_NEW_SRV (ZFS_BANKSet).

Pending (shown at UI approval): the Send Request to 360T function import `MarkAsSent` is described in the earlier worklog but is not in the active source of ZCL_ZFS_ST_DPC_EXT / ZCL_ZFS_ST_MPC_EXT of ZFS_ST_SRV (read again on 2026-12-18; probably overwritten when the settlement work changed the classes). MO001's "Send to 360T (Test)" may therefore find that SAP does not declare it; the person is told, and no SAP object was changed. Whether to restore it is the person's decision.

Pending (shown at UI approval): Bank Settlement (BO001) is a read-only worklist: the open forwards (deal number, not terminated) with their bank by value date. It cannot settle: "Settle forward" is disabled. Discrepancy found by reading ZFS_ST_M018 (2026-12-18): that program posts spot cash flows and netting (RFTBBB00 / TBB1, at most 40 flows per run) and does not select forward settlement or FEC (status 11) deals, so BO001 as built follows the person's choice "Forward settlement worklist", not M018. The forward settlement of ZCL_ZFS_ST_SETTLE_DPC_EXT (BAPI_FTR_FXT_SETTLE) sits behind ZFS_ST_SETTLE_SRV, whose reads end in HTTP 500. FEC records do not belong in Bank Settlement (M018 never uses status 11). Decision for the person: keep the forward worklist or change BO001 to M018's spot posting.

Pending (shown at UI approval): Forward Error Correction (BO003) is a read-only worklist of the deals with a deal number in status 11 Sent For correction, by value date, as ZFS_ST_M011 selects them (status 12 was removed: M011 does not use it). It cannot correct: "Correct deal" is disabled because no OData operation runs M011's correction (BAPI_FTR_FXT_CHANGE, status 11 to 07, commit, mail). The booked values of the deal (ZFS_ST_FWD_CDS, BUT000) are not in the hedge service, so the correction form is not built. See records/back-office-wrappers.md.

Pending (shown at UI approval): Termination (BO004) is a read-only worklist of the deals with a deal number in status 07 to 14, by company code and deal, as ZFS_ST_M015 selects them (status 15 is not selected by M015). It cannot terminate: "Post termination" is disabled because no OData operation sends the CANC, compares the bank answer or terminates (status 13, 14). TPI, 360T and MT300 handling (ZCL_ZFS_ST_MT300_LOGIC) are still to be analysed.

Pending (shown at UI approval): MTM (BO005) shows no valuations. The program ZFS_ST_M010 values forward deals of product type 40A (transaction type 400) at a month-end date in SAP (fetch_report_data) and posts FI documents; a test run only simulates. No published SAP service exposes that data or the test and post steps, so the screen names what SAP must offer first and shows no sample rows. Test and Post are not offered; when built they stay separate and the valuation stays in SAP.

Pending (shown at UI approval): Back Office writes (2026-12-18). Every Back Office write is off and nothing was sent to SAP: the application is not UI approved and the person chose "Existing services only". The ABAP wrappers needed (CorrectDeal, SendCancel, CheckBankCancel, TerminateDeal, MtmRun, deal creation from status 06) are designed as full code with their steps in records/back-office-wrappers.md and are not created in SAP. Status meanings differ per program: ZFS_ST_T002 says 08 MT300 Sent to bank, 09 MT300 Received, 10 Deal Confirmed, while M015 and the SETTLE service use 10 as Deal Settled (08 to 09 by BAPI_FTR_FXT_SETTLE); the app shows the T002 text and invents no status. The earlier ADT HTTP 400 on ZFS_ST_M011, M015 and M018 no longer occurs; the programs were read. ZCL_ZFS_ST_MT300_LOGIC, the M011 and M004 `_9000` includes and the M010 valuation were not read in full.
Pending (shown at UI approval): Payment Monitor (BO006) shows the settlement status of the forward deals (open, partly processed, fully processed, from SAP's FwdSettleSet), not payments. SAP offers no payment documents, so there is no payment status, date or document; the screen says so. It is read only.

Pending (shown at UI approval): 1 of the 21 screens is still a placeholder (name, ID, section and a note that the functionality comes in a later phase): the Back Office screen Payment Monitor, which follows next. The BU Request Screen, the Deal Approver, the BU Request Confirmation, the six Mid Office screens (MO005 and MO006 show what SAP lacks), Bank Settlement, Deal Creation, Forward Error Correction, Termination, MTM (shows what SAP lacks) and the six Reporting screens are functional.

Fixed 2026-12-16: the console error "generated SAP stand-in failed: Module services.json needs an import attribute" is addressed in `FrontEnd/src/config/services.ts` (`with { type: 'json' }`); the next screen check confirms it.

Standing instruction (2026-12-16): after every change to this app, the work is to be pushed to https://github.com/royston183/FS-Sprint-Project.git. The agent cannot run Git; the person pushes with FS Sprint's Push action or their own terminal. Collaborator to invite on GitHub: jenitagabriel (the invite is sent from the repo's Settings).

Standing instruction (2026-12-17): Mid Office changes stay uncommitted and unpushed on branch `fsprint-jg` until the person commits them.

## Status history

<!-- fs-sprint:begin status-history -->
| Date | Status | What happened | Evidence |
|---|---|---|---|
| 2026-12-16 | Started | Copied from the template @ f36965f | `records/worklog/2026-12/2026-12-16-1216-fx-structure-build.md` |
<!-- fs-sprint:end status-history -->

Stand-alone, every line here is also added to the template's `docs/application-log.md` (row and status history).

## Handover

- **Run:** `npm run install:all` · `npm run dev` · `npm run verify` · `npm run e2e` · structure and stack: `docs/stack-and-structure.md` · adding a screen: `docs/fx-adding-a-screen.md`
- **Secrets:** come from the process environment (FS Sprint supplies them) or, when run stand-alone, from `.env.local`. Never write secrets into any other file.
- **BU Request Screen code:** screen `FrontEnd/src/fx/screens/front-office/bu-request/`, rules and types `FrontEnd/src/fx/hedge/`, mock `FrontEnd/src/fx/mock/bu-request-mock.ts`. The SAP adapter replaces `buRequestService` in `fx/hedge/service.ts` once the service is published; the screen does not change. The live read is `FrontEnd/src/fx/sap/` (V2 adapter `bu-request-sap.ts`, services `sap-services.ts`); the unit tests use the mock directly; the e2e stand-in of the V2 service is `FrontEnd/tests/e2e/fx-sap-stub.ts`.
- **Deal Approver code:** screen `FrontEnd/src/fx/screens/front-office/deal-approver/`, rules `fx/hedge/deal-approver-rules.ts`, service interface `fx/hedge/deal-approver-service.ts`, mock `fx/mock/deal-approver-mock.ts`. A SAP adapter replaces `dealApproverService` and must call the program's decision logic.
- **Open Forwards code:** screen `FrontEnd/src/fx/screens/reporting/open-forwards/index.tsx`, adapter and rules `FrontEnd/src/fx/sap/forwards-sap.ts` (reused by the other Reporting screens), data hook `fx/screens/reporting/use-forward-requests.ts`; e2e stand-ins of `ZFS_ST_SRV` and `ZFS_ST_NEW_SRV` in `FrontEnd/tests/e2e/fx-sap-stub.ts`.
- **Open Hedge Requests code:** screen `FrontEnd/src/fx/screens/reporting/open-hedge-requests/index.tsx`; the open rule `isOpenRequest` is in `FrontEnd/src/fx/sap/forwards-sap.ts`; the e2e stand-in rows 1000000005 to 1000000008 are in `FrontEnd/tests/e2e/fx-sap-stub.ts`.
- **Mid Office code:** screens `FrontEnd/src/fx/screens/mid-office/<screen>/` on `shared/` (`HedgeWorklist.tsx`, `HedgeDisplay.tsx`, `MissingSource.tsx`, `use-mid-office-data.ts`); rules `fx/hedge/mid-office-rules.ts` (scope per program, tabs, filters, unavailable actions, missing sources); service `fx/hedge/mid-office-service.ts`; SAP read `fx/sap/mid-office-sap.ts`. Tests: `tests/unit/mid-office.test.ts`, `tests/e2e/fx-mid-office.spec.ts`, stand-in `stubMidOfficeService` in `tests/e2e/fx-sap-stub.ts`. A SAP action is wired by replacing its entry in `MO_ACTIONS` once SAP offers a write service and the person approves the SAP write.
- **Back Office code:** screens `FrontEnd/src/fx/screens/back-office/<screen>/`; scopes, tabs and unavailable-action reasons in `fx/hedge/mid-office-rules.ts` (BO003 status 11, BO004 status 07 to 14); Create deal rules `fx/hedge/back-office-rules.ts`, adapter `fx/sap/back-office-sap.ts`, service `fx/hedge/back-office-service.ts`. The ABAP wrapper designs, operation contracts, integration steps and the test report are in `records/back-office-wrappers.md`. No Back Office write has been run.
- **Known limits:** 1 of 21 screens may still be a placeholder (see Pending above); Bankwise Settlement has no paid or unpaid status and NOP counts only Currency 1 (see Pending above); the BU Request Screen and the Deal Approver read live SAP requests but cannot save or decide yet (see Pending above); MO001 to MO004 read live SAP hedges but no SAP action works (MO001's "Send to 360T (Test)" is wired, test mode only, and off until the SAP write is approved); MO005 and MO006 have no SAP read service and show no records; sign-in is a demonstration (user dropdown, password `demo`) checked in the browser, not production security; the route guard runs in the browser only.
