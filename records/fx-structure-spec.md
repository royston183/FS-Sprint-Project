# FX Structure: spec

Phase 1 is the application framework. The 21 screens are placeholders (screen name, ID, section, description, "detailed functionality in a later phase"). No SAP, 360T or bank connection, no sample amounts, no tables.

## Source of the design

- The person's brief (login, roles, navigation, Home, placeholders, registry, README).
- Reference application `C:\Users\FSL072 ROYSTON DSOUZ\Desktop\sod-mon`: the same template (Vite + React FrontEnd, Tile or Normal look, `FrontEnd/src/config/catalog.ts`, `components/shell`, `lib/client/nav.tsx`). This app uses the Tile theme and the same shared styles, tiles, buttons, theme switch.
- `.fs-sprint/inputs/reference.html` is an FD Requests page the person supplied; it is a design reference for a later phase (a list with status tabs, KPI row, filter toolbar, create drawer). It is not built in phase 1.

## Architecture

| Layer | Where | Rule |
|---|---|---|
| Registry | `FrontEnd/src/fx/registry.ts` | The only list of sections and screens: ID, name, section, description, icon, route, roles, sequence, active. Sidebar, Home tiles, search, route guard and catalogue read it. |
| Authentication | `FrontEnd/src/fx/auth/provider.ts` | `FxAuthProvider` (list users, authenticate, find). The demo provider is the only place that knows the three users. Replace it for enterprise sign-in, SAP authentication or SSO. |
| Session | `FrontEnd/src/fx/auth/session.ts` | `login`, `currentUser`, `logout`. Tab sessionStorage, role read again from the provider. Keeps the template workspace login in step. |
| Layout | `FrontEnd/src/fx/layout/` | `FxShell` (reads the session once, signs out when there is none), `FxSidebar` (Home, How it works, expandable office sections, active state), `FxTopbar` (breadcrumbs, Day/Night, profile menu, sign-out), `FxContent` (route guard), `PlaceholderScreen`. |
| Pages | `FrontEnd/src/fx/pages/` | Home (welcome, office role, tiles, search) and How it works. |
| Screens | `FrontEnd/src/fx/screens/<office>/<slug>/index.tsx` | One folder and one component per screen, found by `import.meta.glob` and registered lazily as `fx-<id lower case>`. |
| Catalogue | `FrontEnd/src/config/catalog.ts` | Generated from the registry: Home, How it works, one folder per section, Settings (`devOnly`, out of the navigation). |

The demonstration logins and the browser-side route guard are not production security.

## Screens (21)

| ID | Name | Section | Route | Roles |
|---|---|---|---|---|
| FO001 | BU Request Screen | Front Office | `/front-office/bu-request` | Front Office |
| FO002 | Deal Approver | Front Office | `/front-office/deal-approver` | Front Office |
| FO003 | BU Request Confirmation | Front Office | `/front-office/bu-request-confirmation` | Front Office |
| MO001 | Send Request to 360T | Mid Office | `/mid-office/send-request-360t` | Mid Office |
| MO002 | Forward Deal Confirmation | Mid Office | `/mid-office/forward-deal-confirmation` | Mid Office |
| MO003 | Termination Confirmation | Mid Office | `/mid-office/termination-confirmation` | Mid Office |
| MO004 | MO Monitor | Mid Office | `/mid-office/mo-monitor` | Mid Office |
| MO005 | Forward Settlement | Mid Office | `/mid-office/forward-settlement` | Mid Office |
| MO006 | Forward Settlement Confirmation | Mid Office | `/mid-office/forward-settlement-confirmation` | Mid Office |
| BO001 | Bank Settlement | Back Office | `/back-office/bank-settlement` | Back Office |
| BO002 | Deal Creation | Back Office | `/back-office/deal-creation` | Back Office |
| BO003 | Forward Error Correction | Back Office | `/back-office/forward-error-correction` | Back Office |
| BO004 | Termination | Back Office | `/back-office/termination` | Back Office |
| BO005 | MTM | Back Office | `/back-office/mtm` | Back Office |
| BO006 | Payment Monitor | Back Office | `/back-office/payment-monitor` | Back Office |
| RP001 | Open Forwards | Reporting | `/reporting/open-forwards` | all three |
| RP002 | Open Hedge Requests | Reporting | `/reporting/open-hedge-requests` | all three |
| RP003 | Forward Dashboard | Reporting | `/reporting/forward-dashboard` | all three |
| RP004 | Bankwise Settlement | Reporting | `/reporting/bankwise-settlement` | all three |
| RP005 | NOP (Net Open Position) | Reporting | `/reporting/nop` | all three |
| RP006 | Front Office Dashboard | Reporting | `/reporting/front-office-dashboard` | all three |

Opens (how records open): not applicable in phase 1, the placeholders hold no records. Each screen's own module gets `opens` when its business function is built.

## Other pages

- Login (`/login`): user dropdown (three users), password with Show/Hide, captcha (kept, the template requires it), Login button; messages for missing credentials and a wrong password.
- Home (`/`): the Overview, a custom page. Welcome with name and office role; Operational applications tiles of the user's office; Reporting applications tiles; search by name or description. No KPIs, amounts or charts. Agreed plan, see APPLICATION.md Open questions.
- How it works: phases Front Office, Mid Office, Back Office, Reporting; steps are the 21 screens in sequence; labelled as the planned flow, screens still placeholders.
- Unauthorised screen and unknown route: a message with a way back to Home.
- Settings pages of the template are removed from the navigation for now (agreed).

## Data structure

Phase 1: none. Phase 2 (functional screens) starts with FO001, see below.

# Phase 2: functional screens (order: M001, M027, M002, M004, M018, M011, M015, M010)

Each screen is analysed from its SAP program and dependent objects (read through ADT), mapped, built, validated, then the next. Never invent SAP fields, tables, rules or statuses. SAP business logic is not bypassed and no SAP table is written by the web app. Where live SAP is unavailable the screen uses a separate, labelled mock service layer (`FrontEnd/src/fx/mock/`), never data inside a component.

## FO001 BU Request Screen = ZFS_ST_M001 (route `/front-office/bu-request`)

### SAP source read (module pool, transaction ZFS_ST_M001, package ZFS_ST)

- `ZFS_ST_M001` (INCLUDE TOP, F01), `ZFS_ST_M001_TOP` (constants, types), `ZFS_ST_M001_F01` (forms). UI is an HTML viewer fed by JSON, SAPEVENT actions BU_SUBMIT, BU_REFRESH, BU_BACK, BU_DMS_VIEW, BU_DMS_DOWNLOAD (the SMW0 HTML template `ZFS_ST_BU_REQUEST` is not readable through ADT, so the layout follows the supplied FD Requests design `.fs-sprint/inputs/reference.html`).
- Web API twin of the same data: OData V2 service `ZFS_ST_BU_REQ_SRV` (class `ZCL_ZFS_ST_BU_REQ_DPC_EXT`): HEDGESet create/update with the same validations, function import SendTo360t. The app reads HEDGESet (FO001, FO002); MO001 no longer uses SendTo360t (it calls MarkAsSent of ZFS_ST_SRV, see the MO001 section); its validation texts are the reference for the app's checks.

### SAP-to-web mapping

| SAP | Web |
|---|---|
| Form `get_existing_requests` (last 100 requests of ZFS_ST_T001, newest first) | List "Recent requests", server read, `$top` 100, sorted by created date and time, then Hedge ID descending |
| Form `get_status_master` (ZFS_ST_T002) | Status text and the status filter tabs |
| Form `get_bu_master` (TVARVC `ZFS_ST_BU_MASTER`, type S, sign I; fallback STE-CA, STE-DPS, STE-USS, STE-MAR, STE-LAND, STE-TRE as in `ZCL_ZFS_ST_BU_REQ_DPC_EXT`) | Business Unit dropdown |
| Form `get_company_codes` (T001 joined to ZFS_DEMO_T123, default flag X = enabled; default company code 9990) | Company Code dropdown |
| Form `get_currencies` (TCURC, decimals TCURX) | Currency 1 and Currency 2 dropdowns, decimals rule |
| Form `validate_*` | `validateBuRequest()` and `validateFiles()` in `fx/hedge/bu-request-rules.ts` (shared by the screen and the service), same texts |
| Form `generate_hedge_id` (number range object ZFS_ST, interval 01, 10 digits) | Mock: next number in the mock store, labelled; live write later after UI approval and SAP write approval |
| Forms `save_bu_request`, `update_bu_request` | Mock Submit / Resubmit (status 01); edit only in status 03 |
| Forms `process_dms`, `upload_one_pdf`, `check_required_docs`, `view_dms`, `download_dms` | Documents section: only category D02 Internal Documents (C64) is offered, none required, PDF only (name ends .pdf and content starts "%PDF"), max 10 files, 5 MB each; mock store; viewing and downloading a stored PDF is not available in the web app |
| Form `send_email`, `bu_appr_buttons` (mail E070, Approve / Reject links) | Not sent. Shown as a "Mail to approver" note in the confirmation; documented as unavailable |

### Fields (ZFS_ST_T001, read through `ZFS_I_FxBuRequest`)

Hedge ID (key, 10 digits), Status (01 Request Created, 02 Request Confirmed, 03 Sent For correction; the list shows these three only), Business Unit (text 30), Booking Date, Value Date, Trade Value (amount in Currency 1 for BUY and SELL, up to 15 digits, decimals of Curr1 at most 2), Currency 1, Currency 2, Buy / Sell (BUY or SELL), Company Code, Financial Transaction (RFHA, 13 characters, optional, letters and digits), Spot / Swap / Forward rate, Business Partner and name, Remark, created by / on / at, changed by / on / at. Labels follow the SAP screen: Business Unit, Company Code, Booking Date, Value Date, Curr1, Curr2, Buy / Sell, Trade Value, Financial Transaction.

### Validations and messages (from `ZCL_ZFS_ST_BU_REQ_DPC_EXT` and the program forms)

- Business Unit mandatory, must be in the BU master: "Business Unit is mandatory." / "Business Unit X is not permitted."
- Company Code mandatory, existing, enabled in ZFS_DEMO_T123: "Company Code is mandatory." / "... does not exist in T001." / "... is not enabled." (authorisation F_BKPF_BUK activity 01 is checked by SAP on the live write only).
- Booking Date and Value Date mandatory and valid; Value Date not before Booking Date.
- Curr1 and Curr2 mandatory, exist in TCURC, different.
- Buy / Sell BUY or SELL.
- Trade Value greater than zero, at most the currency's decimals (JPY none; maximum 2).
- Financial Transaction optional, letters and digits only.
- New request status 01; hedge ID only after the data is valid. A request is editable only in status 03; saving it sets status 01 again; rates, business partner, remark and flag are not touched.
- Documents: PDF only, 5 MB per file, 10 files; `check_required_docs` finds no required category (D02 only, not required).

### Web build (2026-12-16, on the labelled mock)

Files: `fx/screens/front-office/bu-request/` (`index.tsx` routes `?new=1` and `?open=<id>`, `BuRequestList.tsx`, `BuRequestForm.tsx`, `use-bu-data.ts`), `fx/hedge/` (`types.ts`, `bu-request-rules.ts`, `dates.ts`, `service.ts` = the one place the screen reads and writes), `fx/mock/bu-request-mock.ts`. Tests: `tests/unit/bu-request-rules.test.ts`, `tests/e2e/fx-bu-request.spec.ts`. List: KPI row (total and per status), status tabs with counts, search, Business Unit and Buy / Sell filters, Refresh, columns Request ID, Status, Business Unit, Company Code, Booking Date, Value Date, Curr1 / Curr2, Buy / Sell, Trade Value (right aligned, in Curr1), Financial Transaction, Documents, Created, action "Correct" (03) or "Display". Request page: sections Request and Documents; a request in 01 or 02 is display only; one in 03 shows the correction remark and Resubmit; after Submit a result panel shows the new ID, documents and e-mail messages.

### Roles

Front Office user only (registry roles). SAP authority objects (F_BKPF_BUK) are enforced by SAP on the live call; the web app shows what SAP returns.

### How records open (reason)

Module `fx-bu-request`: `opens: { create: 'page', open: 'page' }`: the request has nine fields plus documents (attachments) and a status-dependent edit, so it opens as a page, not a pop-up.

### Data source

- Read: new RAP read service (V4), package ZFS_ST, transport DS4K907708, area TRM: views `ZFS_I_FxBuRequest` (ZFS_ST_T001 with status text), `ZFS_I_FxStatus` (T002), `ZFS_I_FxBuDocument` (T003), `ZFS_I_FxCompanyCode` (ZFS_DEMO_T123 and T001), `ZFS_I_FxBusinessUnit` (TVARVC), `ZFS_I_FxCurrency` (TCURC, TCURT, TCURX); service definition `ZFS_SD_FXBUREQUEST`; binding `ZFS_SB_FXBUREQUEST_O4_API`. Six views are active; the service definition and binding wait for VS Code ADT (see the worklog).
- Live read since 2026-12-17: the list and the request page read the existing V2 service `ZFS_ST_BU_REQ_SRV` (set HEDGESet, key `fx-bu-request`, `fx/sap/bu-request-sap.ts`); dates `/Date(ms)/` and times `PTxxHxxMxxS` are converted; statuses 01 to 03 only; documents are not in the service. Business Unit and company code lists are the program's values plus those seen on the requests.
- Write (Submit, Resubmit, document upload, mail): refused with "Saving to SAP is not switched on yet" (nothing sent), until UI approval and the person's SAP write approval; the live write must call SAP's own logic (number range ZFS_ST/01, DMS function `ZFS_DMS_UPLOAD`, mail E070), never write ZFS_ST_T001 directly.

### Unavailable SAP dependencies

SMW0 HTML template (layout), DMS upload function and CV API for PDF storage and viewing, mail E070 and the Approve / Reject token links (BSP application `ZFS_ST_APPR`), BU master entries in TVARVC (the live system may hold none: the SAP fallback list is used and labelled), the V2 service list read (HTTP 500).

## FO002 Deal Approver = ZFS_ST_M027 (route `/front-office/deal-approver`)

### SAP source read (program ZFS_ST_M027, form `process_decision`, `get_requests`)

- List: `get_requests` reads ZFS_ST_T001 (zflag X), all statuses, newest first, 500 rows. Trade Value is `amt_curr`: Curr1 for BUY, Curr2 for SELL.
- Decision: action APPROVE (status 02, mail E071) or CORRECT (status 03, mail E072); any other action → "Unknown decision X."; no ids → "Select at least one request."; comment optional, cut to 255 characters; CORRECT stores it as the remark, APPROVE keeps the earlier remark; only status 01 rows change (ids empty or over 10 characters are skipped); the changed-by user, date and time are set; nothing changed → "None of the selected requests is pending approval any more."; results "{n} request(s) approved." / "{n} request(s) sent for correction."; skipped ids make it a warning "Not changed (no longer pending): id1, id2.".

### Screen (web, `fx/screens/front-office/deal-approver/`)

- Header: Deal Approver, FO002, SAP program ZFS_ST_M027, Back to Home. A "Mock data" note.
- KPI row: Waiting for approval, Approved, Sent for correction, Selected.
- Tabs: Request Created (opens here), Request Confirmed, Sent For correction, All. Toolbar: Search (id, Business Unit, currencies, financial transaction, requester), Business Unit, Buy / Sell, Refresh.
- Bulk bar: "n selected", "Approve selected", "Send selected for correction" (disabled with nothing selected). Table: checkbox (pending rows only, header = select all pending), Request ID (link), Status, Business Unit, Company Code, Booking Date, Value Date, Curr1 / Curr2, Buy / Sell, Trade Value (right aligned), Financial Transaction, Documents, Created, "Display".
- Roles: Front Office only (registry); a Mid or Back Office user gets the unauthorised page.

### How records open (reason)

Module `fx-deal-approver` (custom page): the display and the decision are both pop-ups (`opens`: popup / popup). Few fields, no tabs or items and nothing is created: the approver takes a quick look at one request and decides; the list stays behind it.

### Data source

- Now (2026-12-17): the list reads the live requests through the existing V2 service `ZFS_ST_BU_REQ_SRV` (read only, `fx/sap/`), shared with FO001; the screen says "Live SAP data (read only)". Approve and Send for correction are refused with "Saving to SAP is not switched on yet" and change nothing. The mock (`fx/mock/`) stays only for the unit tests. No documents are listed (the service has none).
- Later: writes through SAP's own logic; V4 RAP read service (`ZFS_I_FxBuRequest`, needs the service definition and binding); the decision must call SAP's own logic (status change and mails E071 / E072), never write ZFS_ST_T001 directly, after UI approval and the person's SAP write approval.
- Not available in the mock: the e-mail to the requester (the screen says so), PDF view and download (SAP document store).

Tests: `tests/unit/deal-approver-rules.test.ts`, `tests/e2e/fx-deal-approver.spec.ts`.

# Mid Office (MO001 to MO006), live SAP read (2026-12-17)

Request: "Implement the FS Sprint Mid Office with live SAP data". The SAP ABAP programs decide which records show, which fields and which actions.

## Shared design (all Mid Office screens)

- Data: one read of the existing OData V2 service `ZFS_ST_SRV`, entity set `ZFS_ST_360TSet` (bound to ZFS_ST_T001), service key `fx-mid-office` in `FrontEnd/src/config/services.json`, through the same relay and SAP account as the BU Request Screen. The service ignores `$top`, `$filter` and `$orderby` and answers every hedge (212 rows read by FS Sprint on 2026-12-17), so each screen applies its program's selection in the browser (`fx/hedge/mid-office-rules.ts`, `MO_SCOPE`). V2 is read only: no screen writes.
- Code: SAP adapter `fx/sap/mid-office-sap.ts` (`toHedge`, `readHedges`); service door `fx/hedge/mid-office-service.ts` (SAP only, no mock); rules `fx/hedge/mid-office-rules.ts` (scope, tabs, filters, status texts and tones, unavailable actions, missing sources); screens `fx/screens/mid-office/<slug>/index.tsx` over the shared `fx/screens/mid-office/shared/` (`HedgeWorklist`, `HedgeDisplay`, `MissingSource`, `use-mid-office-data`).
- Records are matched across screens by hedge ID; a deal is identified by Company Code + Financial Transaction (Zrfha). Financial Transaction shows as the template's transaction link (TransactionModal) inside the worklists.
- Fields used from `ZFS_ST_360TSet`: ZhedgeId, Zstatus, Zbu, Zbukrs, ZbookingDate, ZvalueDate, Zamount, Zcurrency1, Zcurrency2, ZbuySell, ZspotRate, ZswapRate, ZfwdRate, Zrfha (ALPHA, trimmed), Zbp, ZbpName, Zremark, Zcruser, Zdcrdat, Ztcrtim, Zupuser, Zdupdat, Ztuptim.
- Status texts (ZFS_ST_T002, SAP's spelling): 01 Request Created, 02 Request Confirmed, 03 Sent For correction, 05 Sent to 360T, 06 Sent for Deal Creation, 07 Forward Deal Created, 08 MT300 Sent to bank, 09 MT300 Recieved From Bank, 10 Deal Confirmed, 11 Sent For correction, 12 MT300 Incorrect, 13 MT300 Sent to bank (CNC), 14 Deal Terminated, 15 Deal Termination Confirmed, 16 Deal Netting; an unlisted code shows as "Status <code>". Tones: green 02, 10, 15; red 03, 11, 12; neutral 16; amber otherwise.
- Every worklist: header (title, screen ID, SAP program, Back to Home), note "Live SAP data (read only).", read error as an alert, KPI row, status tabs where the program has them, toolbar (Search over hedge ID, deal, business unit, company code, counterparty, currencies and status; the screen's filters; Clear; Refresh), the program's SAP actions as disabled buttons with the missing operation written under them, table (Hedge ID link, the screen's columns, "Display"), loading, empty and "no match" rows, "Showing n of m hedges".
- Validation: a From date after its To date → "Booking Date from must not be after Booking Date to." / "Value Date from must not be after Value Date to." and no rows.
- Currency filter matches Curr1 or Curr2 (as ZFS_ST_M003). Trade Value is shown in Curr1 (Zamount is held in Curr1 on ZFS_ST_T001).

### How records open (reason)

All four worklists (MO001 to MO004): the hedge display is a pop-up (`?open=<hedge id>`, `opens`: open popup; no create). About 15 read-only fields, no tabs, items or attachments: a quick look at one hedge, the list stays behind it. The pop-up links to the Mid Office screen that works on the hedge now when that is another screen. Financial Transaction links open the template's TransactionModal.

## MO001 Send Request to 360T = ZFS_ST_M003 (route `/mid-office/send-request-360t`)

- Selection: ZSTATUS = 02, sorted by Value Date, then hedge ID.
- KPIs: Ready to send (no deal number), Already has a deal number, Value date passed (before the local date).
- Filters: Company Code, Business Unit, Currency (Curr1 or Curr2), Booking Date from/to, Value Date from/to.
- Columns: Company Code, Business Unit, Booking Date, Value Date, Curr1 / Curr2, Buy / Sell, Trade Value, Spot Rate, Created.
- Action "Send to 360T (Test)" (2026-12-17, only ZFS_ST_SRV): changes only the selected hedge's SAP status from 02 to 05; nothing is transmitted to 360T. The worklist read stays GET `ZFS_ST_SRV/ZFS_ST_360TSet`.
  - Call: OData V2 POST function import `ZFS_ST_SRV/MarkAsSent?HedgeId='<ZhedgeId>'&sap-client=100` (service key `fx-mid-office`) through the same relay, session and CSRF handling (`FrontEnd/src/fx/sap/mid-office-sap.ts` `markAsSent`). The parameter sits in the path's query part, because the core client's query options accept `$` options only.
  - SAP side: `ZCL_ZFS_ST_MPC_EXT` DEFINE declares MarkAsSent (POST, HedgeId Edm.String MaxLength 10, ABAP field ZHEDGE_ID, returns one ZFS_ST_360T of ZFS_ST_360TSet). `ZCL_ZFS_ST_DPC_EXT` execute_action → `mark_as_sent`, the same checks as `ZCL_ZFS_ST_BU_REQ_DPC_EXT`: ALPHA input, ENQUEUE_E_TABLE on ZFS_ST_T001, status 02 and no deal, AUTHORITY-CHECK F_BKPF_BUK (ACTVT 02), amount > 0, company code, two different currencies, BUY/SELL, booking and value dates; UPDATE status 05 with changed by/on/at, guarded on status 02 and no deal; COMMIT WORK AND WAIT; DEQUEUE; re-read; success message in `sap-message`. Transport DS4K907546. Its messages are literal texts, shown as SAP sends them ("Parameter HedgeId is required", "Hedge <id> is locked or the lock could not be obtained", "Hedge <id> does not exist", "Hedge <id> changed or already has a deal; refresh and review", "No change authorization for company code <bukrs>", "Required hedge details are missing or invalid", "Status update failed; refresh and review").
  - The screen reads the `$metadata` of ZFS_ST_SRV and shows whether SAP declares MarkAsSent with HedgeId.
  - Selection: one hedge, by a radio button per row. A row that SAP would refuse has its radio disabled, with the reason (`send360tProblem`): not status 02, has a deal number, no company code, Trade Value not above 0, Curr1 equal Curr2 or missing, Buy / Sell not BUY or SELL, Booking or Value Date missing.
  - Button rule (`send360tBlocker`, first reason wins, shown under the button): pending → SAP write not approved (`SEND_360T_WRITE_APPROVED`, false) → $metadata not readable → $metadata still loading → HedgeId not declared → no hedge selected → the hedge's own problem.
  - Pending: "Sending…", button disabled, a second click sends nothing.
  - Success: only when SAP returns the hedge with status 05. The screen shows "Hedge <id> moved to status 05 Sent to 360T. Test only. No request was transmitted to 360T." and SAP's message, removes that hedge from the list at once (and clears the selection), then reads the list again. Any other answer is an error ("SAP did not confirm that hedge <id> moved to status 05…").
  - Refusal: SAP's message in an alert; the hedge stays selected and in the list.
  - opens: the hedge display stays a pop-up (a quick look at one record); the Send is an inline action on the list, no pop-up.

## MO002 Forward Deal Confirmation = ZFS_ST_M005 (route `/mid-office/forward-deal-confirmation`)

- Selection: ZSTATUS 07 to 12 with a deal number, by Company Code and deal.
- Tabs: Deal created (07, opens here), MT300 sent (08), MT300 received (09), Confirmed (10), Correction (11, 12), All.
- KPIs: Waiting for MT300 (07), With the bank (08, 09), Confirmed (10), Needs correction (11, 12).
- Columns: Status, Company Code, Financial Transaction, Business Unit, Counterparty, Value Date, Curr1 / Curr2, Buy / Sell, Trade Value, Forward Rate, Last changed.
- Actions "Generate MT300", "Check bank status", "Confirm deal", "Reject to Front Office", "Send back to bank": unavailable. They exist only as function imports of the V2 service ZFS_ST_MT300_NEW_SRV. Missing: an OData V4 (RAP) write service with these actions. The MT300 field comparison (FieldSet, CompareFieldSet, IssueSet, filtered by HedgeId) is not shown yet.

## MO003 Termination Confirmation = ZFS_ST_M017 (route `/mid-office/termination-confirmation`)

- Selection: ZSTATUS = 14, by Company Code and deal.
- KPIs: Waiting for confirmation, Value date passed.
- Columns: Company Code, Financial Transaction, Business Unit, Counterparty, Value Date, Curr1 / Curr2, Buy / Sell, Trade Value, Forward Rate, Last changed.
- Actions "Confirm termination", "Reject termination": unavailable. SAP GUI only (Confirm settles with BAPI_FTR_FXT_SETTLE). Missing: a write service.

## MO004 MO Monitor = ZFS_ST_M016 (route `/mid-office/mo-monitor`)

- Selection: every hedge with a deal number, any status, by Company Code and deal. Read only: no actions.
- Tabs: All (opens here), In execution (05, 06), In confirmation (07, 08, 09, 13), Confirmed (10), Exceptions (03, 11, 12), Terminated (14, 15), Other (01, 02, 16).
- KPIs: Deals, In confirmation, Confirmed, Exceptions.
- Columns: Status, Company Code, Financial Transaction, Business Unit, Counterparty, Booking Date, Value Date, Curr1 / Curr2, Buy / Sell, Trade Value, Last changed.

## MO005 Forward Settlement = ZFS_ST_M031 (route `/mid-office/forward-settlement`), blocked

- The program (class ZCL_FS_ST_FWD_SETTLE) lists forward deals of ZFS_ST_FWD_CDS (product type 40A, transaction types 400, 500, 700; statuses 03, 05, 06, 07, 09, 10) with the available balance after utilisation (ZFS_TRMT007), cancellation (ZFS_TRMT008) and rollover (ZFS_TRMT010); actions Early Delivery, Premature Cash Settlement, Rollover create deals with BAPI_FTR_FXT_CREATE.
- No OData read exists: ZFS_ST_FWD_PCR_SRV only creates (reading answers HTTP 501). The screen names what is missing and shows no rows (no sample data).

## MO006 Forward Settlement Confirmation = ZFS_ST_M007 (route `/mid-office/forward-settlement-confirmation`), blocked

- The program lists forward deals of ZFS_ST_FWD_CDS (40A; 400, 500, 700; statuses 03, 05, 06, 07, 09, 10, 17) with linked utilisation, cancellation and rollover deals and the approval status of ZFS_NY_TRMT006; Approve / Approve linked settle with BAPI_FTR_SETTLE (→ 06), Reject / Reject linked delete the lifecycle rows (→ 07), Execute operation creates with BAPI_FTR_FXT_CREATE. HTML page with SAPEVENT handlers.
- No OData read works: ZFS_ST_SETTLE_SRV ends in HTTP 500 SYNTAX_ERROR. Open point: the program reads ZFS_TRMT007/008/010 but writes ZFS_VISTA_T008/9/10. The screen names what is missing and shows no rows.

## Roles

Mid Office only (registry `canOpen`); Front and Back Office users get the unauthorised page, unchanged.

## Security findings in the SAP programs (for the SAP owner)

- ZCL_FS_ST_FWD_SETTLE `check_auth` is hard-coded to one user.
- No AUTHORITY-CHECK in the actions of ZFS_ST_M005, M007, M016, M017, the SETTLE, 360T and MT300_NEW services.
- Four-eyes approval is switched off in the settlement flow.

Tests: `tests/unit/mid-office.test.ts`, `tests/e2e/fx-mid-office.spec.ts` (stand-in `stubMidOfficeService` in `tests/e2e/fx-sap-stub.ts`).
