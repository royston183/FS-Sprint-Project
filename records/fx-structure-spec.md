# FX Structure: functional spec

Rebuilt 2026-12-17. The first version of this file was overwritten by mistake while adding the RP001 section. It is
restored here from APPLICATION.md, the registry (`FrontEnd/src/fx/registry.ts`) and the screens' code. The original
reference file and line citations for FO001 to FO003 (SAP programs ZFS_ST_M001, M027, M002) were lost and are not
repeated here; where a SAP program is named, its code is the authority. Read the screen's own code for exact detail.

## Screens and routes

Source of truth: `FrontEnd/src/fx/registry.ts`. Reporting screens are open to all three roles; an office screen only to
its own office. The three role users log in with password `demo`.

| ID | Name | Section | Route | Roles | State |
|---|---|---|---|---|---|
| FO001 | BU Request Screen | Front Office | `/front-office/bu-request` | Front Office | live read |
| FO002 | Deal Approver | Front Office | `/front-office/deal-approver` | Front Office | live read |
| FO003 | BU Request Confirmation | Front Office | `/front-office/bu-request-confirmation` | Front Office | live read |
| MO001 | Send Request to 360T | Mid Office | `/mid-office/send-request-360t` | Mid Office | live read |
| MO002 | Forward Deal Confirmation | Mid Office | `/mid-office/forward-deal-confirmation` | Mid Office | live read |
| MO003 | Termination Confirmation | Mid Office | `/mid-office/termination-confirmation` | Mid Office | live read |
| MO004 | MO Monitor | Mid Office | `/mid-office/mo-monitor` | Mid Office | live read |
| MO005 | Forward Settlement | Mid Office | `/mid-office/forward-settlement` | Mid Office | blocked (no SAP read service) |
| MO006 | Forward Settlement Confirmation | Mid Office | `/mid-office/forward-settlement-confirmation` | Mid Office | blocked (no SAP read service) |
| BO001 | Bank Settlement | Back Office | `/back-office/bank-settlement` | Back Office | placeholder |
| BO002 | Deal Creation | Back Office | `/back-office/deal-creation` | Back Office | placeholder |
| BO003 | Forward Error Correction | Back Office | `/back-office/forward-error-correction` | Back Office | placeholder |
| BO004 | Termination | Back Office | `/back-office/termination` | Back Office | placeholder |
| BO005 | MTM | Back Office | `/back-office/mtm` | Back Office | placeholder |
| BO006 | Payment Monitor | Back Office | `/back-office/payment-monitor` | Back Office | placeholder |
| RP001 | Open Forwards | Reporting | `/reporting/open-forwards` | all | live read |
| RP002 | Open Hedge Requests | Reporting | `/reporting/open-hedge-requests` | all | live read |
| RP003 | Forward Dashboard | Reporting | `/reporting/forward-dashboard` | all | live read |
| RP004 | Bankwise Settlement | Reporting | `/reporting/bankwise-settlement` | all | live read |
| RP005 | NOP (Net Open Position) | Reporting | `/reporting/nop` | all | live read |
| RP006 | Front Office Dashboard | Reporting | `/reporting/front-office-dashboard` | all | live read |

## SAP source and status notes

- Hedge requests live in ZFS_ST_T001; status texts in ZFS_ST_T002; documents in ZFS_ST_T003.
- ZFS_ST_T002 texts: 01 Request Created, 02 Request Confirmed, 03 Rejected, 05 Sent to 360T, 06 Sent for Deal Creation,
  07 Forward Deal Created, 08 MT300 Sent to bank, 09 MT300 Recieved From Bank, 10 Deal Confirmed, 11 Sent For correction,
  12 MT300 Incorrect, 13 MT300 Sent to bank (CNC), 14 Deal Terminated, 15 Deal Termination Confirmed, 16 Deal Netting.
  There is no 04. The app's FO screens call status 03 "Sent for correction" in their flow; SAP's table says "Rejected"
  (open question 15 in APPLICATION.md).
- Services read (all OData V2, read only):
  - `ZFS_ST_BU_REQ_SRV` (key `fx-bu-request`), set HEDGESet, statuses 01 to 03, 31 rows on 2026-12-17.
  - `ZFS_ST_SRV` (keys `fx-forwards` for the Reporting screens and `fx-mid-office` for the Mid Office screens, same service), set ZFS_ST_360TSet, 212 rows, statuses 01 to 16.
  - `ZFS_ST_NEW_SRV` (key `fx-banks`), set ZFS_BANKSet, 4 banks.
- Not usable: `ZFS_ST_FWD_PCR_SRV` (HTTP 501), `ZFS_ST_SETTLE_SRV` (HTTP 500, SYNTAX_ERROR), `ZFS_SB_FXDEAL_O4_API` (0 rows).
  No published service exposes the forward deal itself (VTBFHA, CDS `ZFS_ST_FWD_CDS`).
- Writes: Submit and Resubmit of FO001 go to SAP (see FO001); Approve, Send for correction and the Mid Office actions are refused or shown unavailable until UI approval and the SAP write approval.

## How records open

| Module | opens | Reason |
|---|---|---|
| `fx-bu-request` | create: page, open: page | many fields and documents |
| `fx-deal-approver` | open: popup | a quick look at one request, few fields; the decision is a second pop-up |
| `fx-bu-request-confirmation` | open: popup | same as the Deal Approver |
| `fx-mid-office` (MO001 to MO004) | open: popup | a quick look at one hedge, about 15 read-only fields; see the Mid Office chapter |
| `fx-open-forwards` | none | a report; no record opens, no drill yet (Termination and Settlement are later screens) |
| RP003 to RP006 | none | reports and dashboards (custom pages); no record view, buttons go to other report pages |

## FO001 BU Request Screen (ZFS_ST_M001)

- Write (2026-12-17): Submit is a POST of HEDGESet and Resubmit a PUT of HEDGESet('<id>') on `ZFS_ST_BU_REQ_SRV`
  (`FrontEnd/src/fx/sap/bu-request-write.ts`); SAP's DPC_EXT validates, numbers, saves, commits and mails the approver
  (`ZCL_FS_TRM_BU_MAIL`). Fields: Zbu, Zbukrs, ZbookingDate, ZvalueDate, Zcurrency1, Zcurrency2, ZbuySell, Zamount, Zrfha
  (ZhedgeId only on a change). The result panel shows SAP's request number and messages; an error shows on the field SAP
  names. Documents are not sent yet (DMS action pending). Opens: page (many fields, documents).

- `ZFS_ST_M001` (INCLUDE TOP, F01), `ZFS_ST_M001_TOP` (constants, types), `ZFS_ST_M001_F01` (forms). UI is an HTML viewer fed by JSON, SAPEVENT actions BU_SUBMIT, BU_REFRESH, BU_BACK, BU_DMS_VIEW, BU_DMS_DOWNLOAD (the SMW0 HTML template `ZFS_ST_BU_REQUEST` is not readable through ADT, so the layout follows the supplied FD Requests design `.fs-sprint/inputs/reference.html`).
- Web API twin of the same data: OData V2 service `ZFS_ST_BU_REQ_SRV` (class `ZCL_ZFS_ST_BU_REQ_DPC_EXT`): HEDGESet create/update with the same validations, function import SendTo360t. The app reads HEDGESet (FO001, FO002); MO001 no longer uses SendTo360t (it calls MarkAsSent of ZFS_ST_SRV, see the MO001 section); its validation texts are the reference for the app's checks.

- List (`/front-office/bu-request`): KPI row by status, status tabs, search, Business Unit and Buy / Sell filters, the
  last 100 requests newest first, per row "Correct" (status 03) or "Display".
- Request page: Business Unit (mandatory), Company Code, Booking Date, Value Date, Curr1, Curr2, Buy / Sell, Trade Value,
  Remark, documents.
- Rules (same texts as the SAP program):
  - only statuses 01 to 03 are listed; only status 03 can be edited; resubmitting returns the request to 01 under the same ID;
  - empty Business Unit: "Unable to create request. Business Unit is mandatory.";
  - Value Date before Booking Date: "Value Date cannot be before the Booking Date.";
  - Curr1 equal Curr2: "Curr1 and Curr2 must be different.";
  - Trade Value always in Curr1, at most 2 decimals, up to 15 digits, above 0;
  - documents PDF only, 5 MB each, 10 per submission, type Internal Documents (D02), none mandatory
    ("<name> is not a PDF document.").
- Data: HEDGESet fields ZhedgeId, Zstatus, Zbu, Zbukrs, ZbookingDate, ZvalueDate, Zamount, Zcurrency1, Zcurrency2,
  ZbuySell, Zrfha, Zremark, Zcruser, Zdcrdat, Ztcrtim, Zupuser, Zdupdat, Ztuptim.
- Code: `FrontEnd/src/fx/screens/front-office/bu-request/`, rules `fx/hedge/bu-request-rules.ts`, adapter `fx/sap/bu-request-sap.ts`.

## FO002 Deal Approver (ZFS_ST_M027)

- List (`/front-office/deal-approver`): status tabs, search, Business Unit and Buy / Sell filters, row checkboxes, the
  newest 500 requests of all statuses; buttons "Approve selected" and "Send selected for correction".
- Display pop-up: request details, documents, correction remark; Approve and Send for correction when the request is pending.
- Decision pop-up: requests chosen, optional comment (text area, 255 characters), "Approve requests" or "Send for correction".
- Rules (`fx/hedge/deal-approver-rules.ts`, same texts as SAP):
  - only status 01 can be decided; Approve gives 02, Send for correction gives 03 and stores the comment as the remark;
  - comment optional, cut to 255 characters;
  - no selection: "Select at least one request."; a request no longer pending is skipped ("Not changed (no longer pending): ...");
  - nothing changed: "None of the selected requests is pending approval any more.";
  - Trade Value shown in Curr1 for BUY and Curr2 for SELL.
- SAP: the program lists ZFS_ST_T001 with zflag X. The live screen shows all requests (flag not applied yet); the live
  decision must call the program's own logic (status change, e-mail through ZFS_NY_TRMT010), never write ZFS_ST_T001 directly.
- Code: `FrontEnd/src/fx/screens/front-office/deal-approver/`.

## FO003 BU Request Confirmation (ZFS_ST_M002)

- Same layout, pop-ups and rules as FO002, listing only requests not flagged in SAP (Zflag blank); the browser keeps
  the rows whose Zflag is false (profile 2026-12-17: 18 false, 13 true of 31). Same V2 service, newest 500 rows.
- Approve and Send for correction answer "Saving to SAP is not switched on yet" and change nothing.
- Open point: M002 is text "BU Request Approval" and M027 "BU Confirmation" in SAP; the app's names may be swapped
  (open question 23).
- Code: `FrontEnd/src/fx/screens/front-office/bu-request-confirmation/index.tsx`, reusing the Deal Approver list.

## RP001 Open Forwards

Purpose: the forwards that are open now, and when they fall due. Read only, no write, no drill yet.

- Route `/reporting/open-forwards`; open to all three roles; opens no records.
- Page: heading "Open Forwards" with ID RP001, live-data note "Live SAP data (read only).", error line when SAP cannot be read.
- KPI row (grain: one row of ZFS_ST_360TSet is one request or deal, after the filters):
  - Open forwards (count, "of N open in SAP");
  - Value date within 30 days (value date from today to today + 30);
  - Past value date (value date before today, still open);
  - Banks (distinct bank partners).
- Toolbar, in order: Search (deal number, request ID, business unit, currencies, bank, status text), Business Unit,
  Company Code, Bank (name), Currency 1, Buy / Sell, Refresh. Back to Home in the heading.
- Open amount line: Trade Value added per Currency 1 only, never across currencies, with the count of deals,
  e.g. "USD 2,500,000.00 (2) · JPY 90,000,000.00 (1)"; "–" when nothing is listed.
- Table columns, in order: Deal Number, Request ID, Status (badge), Business Unit, Company Code, Bank, Curr1 / Curr2,
  Buy / Sell, Trade Value, Spot Rate, Swap Rate, Forward Rate, Booking Date, Value Date, Days to Value Date.
  Amounts and rates right aligned. Sorted by Value Date, then Deal Number.
- Status badge: red when the value date is past, green for status 10 (Deal Confirmed), otherwise amber.
- Empty text: "No open forwards match the selection."; loading text "Loading forwards...".
- Rule (assumption, to be confirmed at UI approval): a forward is open when its deal number Zrfha is filled and its status
  is not 14 or 15. Status 16 (Deal Netting) stays open. Rows without a deal number (statuses 01 to 06) are hedge
  requests and belong to RP002.
- Limit: leg amounts, product type, counterparty and lifecycle dates of the deal are not available (no published service
  exposes VTBFHA); the amount is the request's Trade Value in Currency 1.
- Code: `FrontEnd/src/fx/screens/reporting/open-forwards/index.tsx`, adapter `fx/sap/forwards-sap.ts`, hook
  `fx/screens/reporting/use-forward-requests.ts`. Tests: unit `tests/unit/forwards-sap.test.ts`, e2e
  `tests/e2e/fx-open-forwards.spec.ts` (stand-in in `tests/e2e/fx-sap-stub.ts`).

## RP002 Open Hedge Requests

Purpose: the business unit hedge requests that wait for their deal, and at which step. Read only, no drill yet.

- Route `/reporting/open-hedge-requests`; open to all three roles; opens no records.
- Page: heading "Open Hedge Requests" with ID RP002, live-data note "Live SAP data (read only).", error line when SAP cannot be read.
- Rule (assumption, to be confirmed at UI approval): open = deal number Zrfha blank and status 01, 02, 05 or 06. Status 03
  (Rejected in SAP) and other statuses without a deal are not listed; rows with a deal belong to RP001.
- KPI row (grain: one row of ZFS_ST_360TSet is one request, after the filters): Open requests ("of N open in SAP"),
  Request Created (01), Request Confirmed (02), At 360T or deal creation (05 + 06), Past value date (value date before
  today, with "n within 30 days" beside it).
- Toolbar, in order: Search (request ID, business unit, currencies, status text, created by), Status (the four open
  statuses), Business Unit, Company Code, Currency 1, Buy / Sell, Refresh. Back to Home in the heading.
- Open amount line: Trade Value added per Currency 1 only, with the count, "–" when nothing is listed.
- Table columns, in order: Request ID, Status (badge, red when the value date is past, otherwise amber), Business Unit,
  Company Code, Curr1 / Curr2, Buy / Sell, Trade Value, Booking Date, Value Date, Days to Value Date, Created By,
  Created On, Days Open (days from creation to today). Sorted by Value Date, then Request ID.
- Empty text: "No open hedge requests match the selection."; loading text "Loading hedge requests...".
- Data: ZFS_ST_360TSet as in the data structure below (service `ZFS_ST_SRV`).
- Code: `FrontEnd/src/fx/screens/reporting/open-hedge-requests/index.tsx`, rule `isOpenRequest` in `fx/sap/forwards-sap.ts`.
  Tests: unit `tests/unit/forwards-sap.test.ts`, e2e `tests/e2e/fx-open-hedge-requests.spec.ts`.

## RP003 Forward Dashboard

Purpose: where the open forward book stands, when it falls due and with which bank. Read only; one drill (button to RP001).

- Route `/reporting/forward-dashboard`; open to all three roles. Opens no records (`opens` not applicable: a dashboard).
- Page: heading "Forward Dashboard" with ID RP003, live-data note "Live SAP data (read only).", error line when SAP cannot be read.
- Selection (panel): Business Unit, Company Code, Bank (name), key date (today, local date, shown not editable), Refresh.
- Population: the open forwards of RP001 (deal number Zrfha filled, status not 14 or 15; 16 stays open), after the selection.
  One row of ZFS_ST_360TSet is one deal.
- KPI row: Open forwards ("of N open in SAP"); Value date within 30 days; Past value date; Confirmed by the bank (status 10);
  To correct (status 11 or 12); Banks (distinct bank partners).
- Panels (horizontal bars: length is the number of deals, the amount per Currency 1 is written beside it, never added
  across currencies):
  - Maturity ladder: Past value date (red), 0 to 30, 31 to 90, 91 to 180, Over 180 days, from the key date; the five ranges
    always show, "No value date" only when a deal has none;
  - By status: each status present, in the status-code order;
  - By bank: bank name, most deals first;
  - By currency: Currency 1 with the amount, and "Buy n · Sell m".
- Table "Next to fall due": the five open forwards with the nearest value date from today (Deal Number, Status badge,
  Business Unit, Bank, Curr1 / Curr2, Buy / Sell, Trade Value, Value Date, Days to Value Date); empty text "No open forward
  falls due from today."; button "Open Forwards" to `/reporting/open-forwards`.
- Loading text "Loading forwards...". Back to Home in the heading.
- Limit: leg amounts, product type, counterparty, MTM and the rates of the deal are not available (no published service
  exposes VTBFHA), so no exposure in a common currency and no valuation is shown. A drill from a bar to a filtered Open
  Forwards list is not built (RP001 does not read filters from the address yet).
- Code: `FrontEnd/src/fx/screens/reporting/forward-dashboard/index.tsx`, helpers `maturityKey`, `maturityLadder`,
  `groupRows` in `fx/sap/forwards-sap.ts`, styles `.fx-dash-*`, `.fx-bar-*` in `fx/layout/fx.css`. Tests: unit
  `tests/unit/forwards-sap.test.ts`, e2e `tests/e2e/fx-forward-dashboard.spec.ts`.

## Data structure used by the Reporting screens

ZFS_ST_360TSet (service `ZFS_ST_SRV`, 212 rows, key ZhedgeId):

| Field | Meaning | Note |
|---|---|---|
| ZhedgeId | request ID | |
| Zstatus | status 01 to 16 | texts from ZFS_ST_T002 |
| Zbu, Zbukrs | business unit, company code | |
| ZbookingDate, ZvalueDate | Edm.DateTime, `/Date(ms)/` | read as the calendar day |
| Zamount, Zcurrency1, Zcurrency2 | Trade Value in Currency 1 | |
| ZspotRate, ZswapRate, ZfwdRate | rates | |
| ZbuySell | BUY or SELL | |
| Zrfha | forward deal number | filled on 72% of the rows |
| Zbp, ZbpName | bank partner | Zbp filled on 57%; ZbpName always empty |
| Zremark | remark | |
| Zcruser, Zdcrdat, Ztcrtim | created by, on, at | Ztcrtim is Edm.Time `PTxxHxxMxxS` |
| Zupuser, Zdupdat, Ztuptim | changed by, on, at | Zdupdat stays initial until the first correction: the SAP model sends it as null (nullable in ZCL_ZFS_ST_BU_REQ_MPC_EXT), so the screens treat an empty change date as "never changed" |

ZFS_BANKSet (service `ZFS_ST_NEW_SRV`, 4 rows, key Zbp): Zbp, ZbpName, ZbpText. Banks: 400000000 HSBC,
400000002 Citi Bank, 400000003 MUFG Bank Ltd, 400000006 Standard chartered.

Bank number: ZFS_ST_T001 holds `0400000000` while the bank list holds `400000000`; `normBank` strips the leading zeros before
the two are matched.

## RP004 Bankwise Settlement

Purpose: which open forwards settle with which bank, and when. Read only; one drill (button to RP001).

- Route `/reporting/bankwise-settlement`; open to all roles. Opens no records (a report).
- Page: heading "Bankwise Settlement" with ID RP004, "Live SAP data (read only).", error line when SAP cannot be read.
- Selection: Business Unit, Company Code, key date (today, local date), Refresh.
- Population: the open forwards of RP001, after the selection.
- KPI row: Banks; Open forwards; Settling in 7 days; Settling in 8 to 30 days; Past value date; To correct (status 11 or 12).
- Table "Settlement by bank": Bank (name, "No bank" when blank), Open forwards, Past value date, Next 7 days, 8 to 30 days,
  Over 30 days, Confirmed (status 10), To correct, Amount per currency (Trade Value in Currency 1, never added across
  currencies). Most deals first.
- Table "Next settlements": open forwards falling due in the next 7 and 8 to 30 days, nearest first, 8 rows; button
  "Open Forwards" to `/reporting/open-forwards`.
- Limit: no paid or unpaid status. `ZFS_ST_SETTLE_SRV` (HTTP 500) and `ZFS_ST_FWD_PCR_SRV` (HTTP 501) do not answer and no
  service exposes VTBFHA; a past value date only means the deal is still open.
- Code: `FrontEnd/src/fx/screens/reporting/bankwise-settlement/index.tsx`, helpers `settlementWindow`, `bankSettlement`,
  `toCents`, `centsText` in `fx/sap/forwards-sap.ts`. Tests: unit `tests/unit/forwards-sap.test.ts`, e2e
  `tests/e2e/fx-bankwise-settlement.spec.ts`.

## RP005 NOP (Net Open Position)

Purpose: the position per currency that the open forwards leave. Read only; one drill (button to RP001).

- Route `/reporting/nop`; open to all roles. Opens no records (a report).
- Page: heading "NOP (Net Open Position)" with ID RP005, live-data note, error line.
- Selection: Business Unit, Company Code, Value Date (All, Within 30 / 90 / 180 days), Refresh.
- Population: the open forwards of RP001, after the selection.
- KPI row: Currencies; Open forwards; Long; Short.
- Table "Net open position by currency": Currency, Buy deals, Sell deals, Bought, Sold, Net (bought minus sold) and a badge
  Long (green), Short (red) or Flat (amber). Largest absolute net first. Never added across currencies.
- Limit: only Currency 1 of each forward is counted (Buy adds, Sell subtracts). The Currency 2 leg and a valuation are not
  available, so the position is incomplete as a currency exposure.
- Code: `FrontEnd/src/fx/screens/reporting/nop/index.tsx`, helper `netOpenPosition` in `fx/sap/forwards-sap.ts`. Tests: unit
  `tests/unit/forwards-sap.test.ts`, e2e `tests/e2e/fx-nop.spec.ts`.

## RP006 Front Office Dashboard

Purpose: the front office's view of the hedge requests and the forward book. Read only; buttons to RP002 and RP003.

- Route `/reporting/front-office-dashboard`; open to all roles. Opens no records (a dashboard).
- Page: heading "Front Office Dashboard" with ID RP006, live-data note, error line.
- Selection: Business Unit, Company Code.
- KPI row: Open hedge requests (no deal, status 01, 02, 05, 06); Waiting for approval (status 01); Raised in the last 7 days;
  Rejected (status 03); Open forwards; Value date within 30 days; To correct (status 11 or 12).
- Panels (horizontal bars, amounts per Currency 1 beside the count): "Request pipeline" (stage of the open requests),
  "Open requests by business unit", "Open forwards by value date" (maturity ladder as RP003).
- Table "Latest hedge requests": the 5 newest requests (Request ID, Status badge, Business Unit, Curr1 / Curr2, Buy / Sell,
  Trade Value, Created On); buttons "Open Hedge Requests" (`/reporting/open-hedge-requests`) and "Forward Dashboard"
  (`/reporting/forward-dashboard`).
- Code: `FrontEnd/src/fx/screens/reporting/front-office-dashboard/index.tsx`, shared bars `reporting/Bars.tsx`. Tests: e2e
  `tests/e2e/fx-front-office-dashboard.spec.ts`.

## FO002 Deal Approver: SAP source read and data source (detail)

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
