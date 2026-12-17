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
| `fx-bu-request` | custom page (list + record page), service layer `FrontEnd/src/fx/hedge/service.ts` | BU Request Screen (FO001, ZFS_ST_M001) | Tabs, FormGrid, AmountInput, Badge, Toast | SAP read only (OData V2 `ZFS_ST_BU_REQ_SRV`, live requests); Submit and Resubmit refused until the SAP write is approved; the mock stays in `fx/mock/` for the unit tests | `fx-bu-request` | live read built, awaiting UI approval |
| `fx-deal-approver` | custom page (list, display pop-up, decision pop-up), service layer `FrontEnd/src/fx/hedge/deal-approver-service.ts` | Deal Approver (FO002, ZFS_ST_M027) | Tabs, Badge, Modal, Notice | SAP read only (same V2 service, live requests); Approve and Send for correction refused until the SAP write is approved | `fx-bu-request` | live read built, awaiting UI approval |
| (other 19 screens) | custom placeholder pages, each in its own folder under `FrontEnd/src/fx/screens/`, listed once in `FrontEnd/src/fx/registry.ts` | | | | | placeholder |

## Screens

| # | Screen | Gallery items | Fields (type) | Screenshots (light / dark) |
|---|---|---|---|---|
| 1 | Login (`/login`): user dropdown, password with Show/Hide, captcha, Login | F-select | user (select), password, captcha | pending |
| 2 | Home (Overview, `/`): welcome, office role, Operational and Reporting tiles, search | Tile | search (text) | pending |
| 3 | How it works (`/how-it-works`): four phases, the 21 screens as planned steps | custom | none | pending |
| 4 | Main layout: header (user, office role, Day/Night, profile menu, sign-out, breadcrumbs) and collapsible sidebar with expandable office sections | custom | none | pending |
| 5 | Office folders (`/front-office`, `/mid-office`, `/back-office`, `/reporting`): tiles of that section | Tile | none | pending |
| 6 | 19 screen placeholders (FO003 to RP006): name, ID, section, description, later-phase note | B-empty | none | pending |
| 7 | Not available for your role (any other office's address) | B-empty | none | pending |
| 8 | Page not found (any address not in the registry) | B-empty | none | pending |
| 9 | BU Request Screen, list (`/front-office/bu-request`): KPI row by status, status tabs, search, Business Unit and Buy / Sell filters, last 100 requests, "Correct" or "Display" per row | Tabs, Badge | search (text), Business Unit (select), Buy / Sell (select) | pending |
| 10 | BU Request Screen, request page (`?new=1` and `?open=<id>`): Business Unit, Company Code, Booking Date, Value Date, Curr1, Curr2, Buy / Sell, Trade Value, Financial Transaction, PDF documents; Submit / Resubmit, result panel | FormGrid, AmountInput, Toast | bu (select), bukrs (select), bookingDate (date), valueDate (date), currency1, currency2 (select), buySell (select), amount (amount, scale of Curr1), rfha (text, 13), documents (PDF files) | pending |
| 11 | Deal Approver, list (`/front-office/deal-approver`): KPI row (waiting, approved, sent for correction, selected), status tabs opening on Request Created, search, Business Unit and Buy / Sell filters, checkbox on pending rows only, "Approve selected" and "Send selected for correction", "Display" per row | Tabs, Badge, Notice | search (text), Business Unit (select), Buy / Sell (select), row selection (checkbox) | pending |
| 12 | Deal Approver, decision pop-up: requests chosen, optional comment (255 characters), Approve requests / Send for correction | Modal, Notice | comment (text area, 255) | pending |
| 13 | Deal Approver, display pop-up: request details, documents, correction remark; Approve / Send for correction when pending | Modal, Badge | none | pending |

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
- From `/`: tile "Forward Error Correction" → `/back-office/forward-error-correction` (page, a task screen; Back `/`)
- From `/`: tile "Termination" → `/back-office/termination` (page, a task screen; Back `/`)
- From `/`: tile "MTM" → `/back-office/mtm` (page, a report; Back `/`)
- From `/`: tile "Payment Monitor" → `/back-office/payment-monitor` (page, a monitor; Back `/`)
- From `/`: tile "Open Forwards" → `/reporting/open-forwards` (page, a report; Back `/`)
- From `/`: tile "Open Hedge Requests" → `/reporting/open-hedge-requests` (page, a report; Back `/`)
- From `/`: tile "Forward Dashboard" → `/reporting/forward-dashboard` (page, a report; Back `/`)
- From `/`: tile "Bankwise Settlement" → `/reporting/bankwise-settlement` (page, a report; Back `/`)
- From `/`: tile "NOP (Net Open Position)" → `/reporting/nop` (page, a report; Back `/`)
- From `/`: tile "Front Office Dashboard" → `/reporting/front-office-dashboard` (page, a report; Back `/`)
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

## Solution design

- **Data sources:** `fx-bu-request` and `fx-deal-approver` — live requests read from SAP through the V2 service `ZFS_ST_BU_REQ_SRV` (read only, `FrontEnd/src/fx/sap/`); writes refused until UI approval and SAP write approval; the other screens are placeholders; SAP S/4HANA, SAP TRM, 360T and bank connections are later phases.
- **UI:** one central registry (`FrontEnd/src/fx/registry.ts`) drives the sidebar, Home tiles, search, route guard, breadcrumbs and catalogue. Login with user dropdown; role Home with tiles; collapsible sidebar with expandable office sections; breadcrumb `Home / <section> / <screen>`. The BU Request Screen is a list with status tabs and a request page; it shows counts per status only, no charts. The template Settings pages are not in the navigation.
- **Volumes and performance:** the BU list holds the last 100 requests; the other screens read nothing.
- **Services:** `ZFS_ST_BU_REQ_SRV` (V2, read only, set HEDGESet, key `fx-bu-request`): used fields ZhedgeId, Zstatus, Zbu, Zbukrs, ZbookingDate, ZvalueDate, Zamount, Zcurrency1, Zcurrency2, ZbuySell, Zrfha, Zremark, Zcruser, Zdcrdat, Ztcrtim, Zupuser, Zdupdat, Ztuptim; missing: documents, status texts, value lists (the app keeps fixed texts and the lists seen on the requests). Planned for writes: `ZFS_SB_FXBUREQUEST_O4_API` (V4).
- **App tables:** none (Front end only).
- **Acceptance checks:**
  - `shared` — wrong password or no user selected → a message, no sign-in
  - `shared` — a user opens a screen of another office by URL → "You do not have access to this page", not the screen
  - `shared` — unknown route → "Page not found" with a way back to Home
  - `shared` — reload keeps the session; sign-out returns to `/login`
  - `fx-registry` — 21 screens, unique IDs and routes, requested sequence per section
  - `home` — each role sees only the tiles of its office and Reporting; search narrows them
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
- **Screen contracts:**
  - `fx-deal-approver` — first read: requests waiting for my decision; action: approve or send for correction one or several; view: list with status tabs and checkboxes, display and decision pop-ups; avoid: any decision stored in SAP before approval, charts
  - `fx-bu-request` — first read: my recent hedge requests and their status; action: raise a new request, or correct a request sent for correction; view: list with status tabs and KPI row, then a request page with documents; avoid: any write to SAP before approval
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

Area code: TRM (agreed 2026-12-16). Transport DS4K907708, package ZFS_ST.

Pending (shown at UI approval): the demonstration logins and browser-side route protection are not production security.

Pending (shown at UI approval): the BU Request Screen (FO001) lists the live requests of SAP (read only, statuses 01 to 03). Submit, Resubmit and document upload do not work yet: they answer "Saving to SAP is not switched on yet" and send nothing, until UI approval and the person's SAP write approval; the V4 RAP service for writes is not created (VS Code ADT is not connected). Documents of a request are not read from SAP (the V2 service has none), the Business Unit list is the program's units plus those found on requests, and status 03 is shown as "Sent For correction" although SAP's status table says "Rejected". Viewing a stored PDF and the approver e-mail links are not available.

Pending (shown at UI approval): the Deal Approver (FO002) lists the same live requests (read only). Approve and Send for correction answer "Saving to SAP is not switched on yet" and change nothing, no e-mail goes to the requester; the live decision must call the SAP program's own logic after the SAP write approval. No documents are listed or opened.

Pending (shown at UI approval): 19 of the 21 screens are still placeholders (name, ID, section and a note that the functionality comes in a later phase); only the BU Request Screen and the Deal Approver are functional. BU Request Confirmation, Deal Creation, Bank Settlement, Forward Error Correction, Termination and MTM follow in later turns; Mid Office and Reporting screens are outside this phase.

Fixed 2026-12-16: the console error "generated SAP stand-in failed: Module services.json needs an import attribute" is addressed in `FrontEnd/src/config/services.ts` (`with { type: 'json' }`); the next screen check confirms it.

Standing instruction (2026-12-16): after every change to this app, the work is to be pushed to https://github.com/royston183/FS-Sprint-Project.git. The agent cannot run Git; the person pushes with FS Sprint's Push action or their own terminal. Collaborator to invite on GitHub: jenitagabriel (the invite is sent from the repo's Settings).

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
- **Known limits:** 19 of 21 screens are placeholders; the BU Request Screen and the Deal Approver read live SAP requests but cannot save or decide yet (see Pending above); sign-in is a demonstration (user dropdown, password `demo`) checked in the browser, not production security; the route guard runs in the browser only.
