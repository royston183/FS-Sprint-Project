# FX Structure — Mid Office spec (SAP-to-web mapping)

Source: read-only analysis of the SAP programs on DS4 / client 100, package `ZFS_ST`, on 2026-12-16 (ADT source, DDIC and
table reads). Line numbers are approximate (`~`); routine names are exact. Nothing was changed on SAP.

Scope: the six Mid Office screens (owner: Jenita). Front Office, Back Office and Reporting are out of scope; their
hand-offs are listed where they touch Mid Office.

| Order | Screen ID | Screen | SAP program (transaction) | Planned `opens` | Why |
|---|---|---|---|---|---|
| 1 | MO001 | Send Request to 360T | `ZFS_ST_M003` ("Request Panel") | popup | A request has about 12 fields, no tabs, no items |
| 2 | MO002 | Forward Deal Confirmation | `ZFS_ST_M005` ("confirm and generate mt300") | page | Deal, legs, MT300 text, bank comparison and log: several sections |
| 3 | MO003 | Termination Confirmation | `ZFS_ST_M017` | popup | 13 read-only fields plus Confirm / Reject |
| 4 | MO004 | MO Monitor | `ZFS_ST_M016` ("Mo Dash") | page (custom monitor page) | Tabs Overview / Queue / All / Lifecycle / Compare and a per-deal message history |
| 5 | MO005 | Forward Settlement | `ZFS_ST_M031` ("Premature Settlement") | page | Forward detail, three history tables and an operation form with three modes |
| 6 | MO006 | Forward Settlement Confirmation | `ZFS_ST_M007` ("Settlement Confirmation") | page | Forward plus its linked deals with row selection and two decision levels |

## Shared facts (all six programs)

- **UI technology on SAP.** Every program is a module pool, screen 9000, PF-STATUS `111`, showing an SMW0 HTML page in
  `CL_GUI_HTML_VIEWER`. There is no classic selection screen and no ALV. Data goes to the page as JSON
  (`/ui2/cl_json=>serialize`); clicks come back as SAPEVENT actions (`on_sapevent`).
- **Not readable:** the SMW0 HTML pages (table `W3HTMLTAB` is not readable through ADT), Dynpro 9000 and GUI status 111.
  So the SAP page layouts, column order on screen and button labels are known only from the JSON structures and the
  ABAP event names below. The web layout follows the FX Structure design; the fields and actions follow the ABAP.
- **Claim step.** Every status change is a guarded `UPDATE ... WHERE zstatus = <old>`; `sy-dbcnt <> 1` → rollback and
  "refresh" message. Then the BAPI, then `COMMIT WORK AND WAIT` / `BAPI_TRANSACTION_COMMIT`, or rollback.
- **Mail.** Decisions send mail through `CL_BCS` after the business commit; recipients from `ZFS_NY_TRMT010`
  (category 01, event codes below). A mail failure never changes the business result.
- **Authorisation.** Only `ZFS_ST_M003` SEND has an `AUTHORITY-CHECK` (`F_BKPF_BUK` by company code). M005, M016, M017,
  M031 and M007 have none in the code read; class `ZCL_FS_ST_FWD_SETTLE` has a `check_auth` method (activities 03, 16)
  not used by the programs.
- **Deal display.** `TB_DEAL_DISPLAY` (M005, M016, M031, M007 "OPEN_DEAL") → on the web, the template's TransactionModal
  (transaction number link with company code).

### Data structure

| Object | Kind | Key | Fields used by Mid Office |
|---|---|---|---|
| `ZFS_ST_T001` | Z table: hedge request / deal lifecycle | `MANDT`, `ZHEDGE_ID` (only) | `ZSTATUS` CHAR2, `ZBUKRS`, `ZRFHA` (deal number), `ZBU`, booking date, `ZVALUE_DATE`, amounts, `ZCURR1`/`ZCURR2`, buy/sell, audit fields from `ZFS_ST_LOG` (cruser, dcrdat, tcrtim, upuser, dupdat, tuptim) |
| `ZFS_ST_T002` | Z table: status texts | `ZSTATUS_CODE` | `ZSTATUS_DESC` |
| `ZFS_ST_FWD_CDS` | CDS (SQL view `ZFS_ST_TRMV_TXN`) | — | Joins `VTBFHA` + `ZFS_NY_TRMT009` (allowed product/transaction type) + `ZFS_ST_T001`/`T002` (left) + `VTBFHAPO` legs 1000/2000/1800 + `VTBFHAZU`, `VTBFINKO`, `VTBAFINKO`, `BUT000`, `TZPAT`, `AT10T`. Gives bukrs, rfha, dblfz (book date), delfz (value date), zcurr1/2, zamount1/2, zbs1_text, name_org1, kontrh, sgsart, sfhaart, rates. No WHERE; `@AccessControl.authorizationCheck: #NOT_REQUIRED` |
| `ZFS_ST_T004` | Z table: outbound MT300 archive | `ZHEDGE_ID`, `VERSION` NUMC3, `ZCOMMON_REF` TEXT30, `ZNEW_REF` CHAR6 | `ZRFHA`, `MT300_TEXT` string, `ZOLD_REF`, `GENERATED_AT`, `GENERATED_BY`. Version 000 = CANC |
| `ZFS_ST_T005` | Z table: bank inbound MT300 | same as T004 | same as T004. Writer not identified |
| `ZFS_NY_TRMT006` | Z table: consumption / settlement status | `ZBUKRS`, `ZRFHA`, `ZPROD_TYPE`, `ZTXN_TYPE` | `ZSTATUS` CHAR2 (domain `ZFS_TRMM_STATUS`), `ZCONFIRM_FLAG`, `ZREASON`, `ZDEAL_REF`, `ZMO_REMARK`, others |
| `ZFS_TRMT007` / `008` / `010` | Z tables: premature settlement / cash settlement / rollover history | `ZRFHA_FWD`, `ZRFHA_SPOT_TXN`, `ZRFHA_NETTING`, `ZBUKRS`, `ZHEDGED_ID` | 007 `ZUTIL_AMT`, `ZGAIN_LOSS`, `ZDEAL_REF`; 008 `ZCAN_AMT`, `ZGAIN_LOSS`, `ZDEAL_REF`; 010 `ZROLL_CHECK`, `ZROLL_OVER_AMT`, `ZGAIN_LOSS` |
| `ZFS_NY_TRMT010` | Z table: mail recipients | `ZECAT`, `ZECODE` | `ZTO`, `ZCC`, `ZSUBJECT` |
| Number range `ZFS_REF_ST` | | interval 01 own refs, 02 QA bank refs | MT300 reference (CHAR6, padded to 16 in `:20:`) |

### Status values

`ZFS_ST_T001-ZSTATUS` (texts in `ZFS_ST_T002`, read on DS4): 01 Request Created · 02 Request Confirmed · 03 Rejected ·
05 Sent to 360T · 06 Sent for Deal Creation · 07 Forward Deal Created · 08 MT300 Sent to bank · 09 MT300 Recieved From
Bank (typo in SAP) · 10 Deal Confirmed · 11 Sent For correction · 12 MT300 Incorrect · 13 MT300 Sent to bank (CNC) ·
14 Deal Terminated · 15 Deal Termination Confirmed · 16 Deal Netting. No 04. No 17.

`ZFS_NY_TRMT006-ZSTATUS` (domain `ZFS_TRMM_STATUS`): 01 Created · 02 Sent For Approval · 03 Approved · 04 Rejected ·
05 Deal Consumed · 06 Consumption Approved · 07 Consumption Rejected. 17 is read by M007 ("sent to Back Office") but has
no text and no writer found.

### Lifecycle (T001) across screens

| From | To | By | Screen |
|---|---|---|---|
| 01 | 02 | `ZFS_ST_M001`/`M002` | Front Office (BU Request, Deal Approver) |
| 02 | 05 | `ZFS_ST_M003` SEND | **MO001** |
| 05 | 06 / 07 | `ZFS_ST_M004` deal creation | Back Office (Deal Creation) |
| 07 | 08 | `ZFS_ST_M005` generate / `ZFS_ST_M016` GEN_MT300 | **MO002**, **MO004** |
| 08 / 12 | 09 | bank reply in `ZFS_ST_T005` (writer not found) / M005 check status | **MO002** |
| 09 | 10 | `BAPI_FTR_SETTLE` (M005 confirm / M016 SETTLE_DEAL) | **MO002**, **MO004** |
| 09 | 11 | reject (M005 / M016) → Front Office correction | **MO002**, **MO004** |
| 09 | 12 | send back to bank (M005 / M016) | **MO002**, **MO004** |
| 07…10 | 13 → 14 | `ZFS_ST_M015` termination (CANC MT300, `BAPI_FTR_FXT_TERMINATE`) | Back Office (Termination) |
| 14 | 15 / 10 | `ZFS_ST_M017` confirm / reject | **MO003** |

Settlement (MO005 → MO006) runs on `ZFS_NY_TRMT006` and the history tables, not on T001: M031 writes history rows and
TRMT006 = 05; M007 approves (06, `BAPI_FTR_SETTLE` on the linked deals) or rejects (07, history rows deleted).

## MO001 — Send Request to 360T (`ZFS_ST_M003`)

Includes: `ZFS_ST_M003` (9 lines), `ZFS_ST_M003_TOP` (84), `ZFS_ST_M003_F01` (415). SMW0 `ZFS_ST_M003`.

| SAP source | Web field / action | Rule | Service operation | Result |
|---|---|---|---|---|
| `ty_filter` (TOP ~20-30), `parse_event` (F01) | Filters: Hedge ID, Company code, Business unit, Booking date from–to, Value date from–to, Currency | All optional strings; applied in ABAP after the read | list query | filtered list |
| `lcl_json_builder=>build_payload` (F01) | List | `ZFS_ST_T001 WHERE zstatus = '02'`, sort `zvalue_date`, `zhedge_id` | read requests (status 02) | eligible requests |
| T001 columns | Columns: Hedge ID, Status, Company code, Business unit, Booking date, Value date, Amount, Currency 1, Currency 2, Buy/Sell, Created by, Updated by | read-only | — | — |
| VIEW → `view_request` | Row click → request pop-up | — | read one request | detail |
| LOAD | Refresh | — | list query | reload |
| SEND → `send_request` | "Send to 360T" (row action) | lock table; re-read; status must be 02; `AUTHORITY-CHECK F_BKPF_BUK` (company code); validate; `send_to_360t`; `UPDATE zstatus='05', zupuser, zdupdat, ztuptim WHERE zhedge_id AND zstatus='02' AND zrfha = space` | write action (after UI approval) | status 05 "Sent to 360T"; downstream Back Office deal creation |

- **Repeat attempts:** the guarded UPDATE makes a second send fail (status no longer 02). **Partial failure:** one
  request per SEND; no batch path found.
- **Blocked:** `send_to_360t` is a stub (`gc_test_mode = abap_true`): nothing leaves SAP. The real 360T interface is not
  built; the package holds an OData project `ZFS_ST_360T` (not read). The web action can only reproduce the status
  change until 360T exists.

## MO002 — Forward Deal Confirmation (`ZFS_ST_M005`)

Includes: `ZFS_ST_M005` (12), `ZFS_ST_M005_TOP` (404), `ZFS_ST_M005_F01` (3776). SMW0 `ZFS_ST_M005`.

| SAP source | Web field / action | Rule | Service operation | Result |
|---|---|---|---|---|
| `load_ready_list` (F01 ~400-900) | Ready list | `ZFS_ST_FWD_CDS` deals with T001 status 07 | read deals | deals awaiting MT300 |
| `select_txn`, `retrieve` (~900-1400) | Deal page: header, buy leg (1000), sell leg (2000), BICs, SSI | `VTBFHA`, `VTBFHAPO`; `bic_own`, `bic_partner`, `pick_bic` | read deal detail | — |
| `check_warnings` | Warnings before generation | non-blocking | — | warning list |
| `generate`, `build_message` | "Generate MT300" | tags 15A, 20, 21, 22A (NEWT/AMND/CANC/DUPL), 22C, 82A, 87A, 15B, 30T, 30V, 36, 32B, 57J, 33B; version in `ZFS_ST_T005`/`T004` (see blocked) | write action | status 08 |
| `check_status`, `load_comparison`, `normalize_compare` | "Check status" + comparison table | field-by-field `ty_compare` | read MT300 pair | 09 on match, 12 on mismatch |
| `confirm` | "Confirm" | status 09; `BAPI_FTR_SETTLE` → commit / rollback | write action | status 10 "Deal Confirmed" |
| `reject` | "Send for correction" | status 09 | write action | status 11 → Front Office |
| `send_back_bank` | "Send back to bank" | status 09; mail to bank | write action | status 12 |
| `download` | Download MT300 text | — | browser download | .txt file |

- Account and IBAN-type values inside MT300 text are masked on the web.
- **Not carried over:** the QA bank-sample forms (`create_sample_bank_mt300*`, ~2051-3350) are test helpers.
- **Open:** which table is the archive and which the comparison (T004 vs T005) must be confirmed in `read_latest` /
  `load_comparison` before the write side. No `AUTHORITY-CHECK` found. M005 and M016 overlap (both generate MT300 and
  settle 09 → 10); see Open questions.

## MO003 — Termination Confirmation (`ZFS_ST_M017`)

Includes: `ZFS_ST_M017` (9), `ZFS_ST_M017_TOP` (74), `ZFS_ST_M017_F01` (583). SMW0 `ZFS_ST_M017` ("Confirm termination").

| SAP source | Web field / action | Rule | Service operation | Result |
|---|---|---|---|---|
| `lcl_app=>load_list` (F01 ~28-55) | List | `ZFS_ST_T001` LEFT OUTER JOIN `ZFS_ST_FWD_CDS` on bukrs/rfha, `zstatus = '14'`, sort bukrs, rfha, hedge_id, dedupe | read terminations | pending terminations |
| `ty_row` (TOP) | Columns: Company code, Transaction (rfha, link), Hedge ID, Status, Booking date, Value date, Currency pair, Leading amount, Following amount, Leading side, Counterparty name, Counterparty | read-only; amounts 2 decimals | — | — |
| REFRESH | Refresh | — | list query | reload |
| CONFIRM → `decide` (~57-135) | "Confirm termination" | keys present; `UPDATE zstatus='15' WHERE keys AND zstatus='14'` (dbcnt 1); `BAPI_FTR_FXT_SETTLE`; fail on A/E/X or other deal key → rollback; commit | write action | "Deal <rfha> confirmed; status 15."; mail E070 |
| REJECT → `decide` | "Reject termination" | same claim; no BAPI | write action | "Deal <rfha> rejected; status 10."; SAP termination **not** reversed |

- Messages (text, no message class): "Select a deal with valid keys.", "Deal is no longer pending or its keys are not
  unique. Refresh.", "Confirmation failed. Status remains 14.", "Commit error: <msg>. Verify SAP before retry.",
  "Decision email queued; check SOST for delivery."
- Relation to the original deal: same T001 row as the original request (same bukrs, rfha, hedge ID); `ZFS_ST_M015` sets
  13 → 14 after `BAPI_FTR_FXT_TERMINATE`.
- **Open:** REJECT writes 10, which T002 calls "Deal Confirmed" (also the settled state in M016). See Open questions.

## MO004 — MO Monitor (`ZFS_ST_M016`)

Includes: `ZFS_ST_M016_TOP` (466), `ZFS_ST_M016_F01` (~2655), `ZFS_ST_M016_9000` (comments only).

| SAP source | Web field / action | Rule | Service operation | Result |
|---|---|---|---|---|
| `lcl_dash=>load_list` | Deal list | `ZFS_ST_T001 WHERE zrfha IS NOT INITIAL` (all statuses), dedupe by hedge; texts T002; user name USR21/ADRP; T004/T005 counts; `ZFS_ST_FWD_CDS`; TCURX decimals | read monitor rows | — |
| `ty_deal` (TOP) | Columns: Company code, Transaction, Hedge ID, BU, Status (code + text), Counterparty, Pair, Buy/Sell, Currency, Amount, Booking date, Value date, SAP messages, Bank messages, Last version, Last sent at / by, Last bank at, Compare (MATCH / DIFF), Differences, CANC, CANC at, CANC bank count, CANC compare, CANC differences | read-only | — | — |
| `compare_diff` | Compare tab | 8 tags 22C, 30T, 30V, 36, 82A, 87A, 32B, 33B; Party A/B and legs swapped when the bank lists them the other way | read | MATCH / DIFF |
| SET_TAB `ovw/que/all/life/cmp` | Tabs Overview, Queue, All, Lifecycle, Compare | client-side | — | — |
| GET_HISTORY → `load_detail` | Deal history (T004 = SAP, T005 = BANK, by version) | — | read messages | message list with tags 20, 21, 22A |
| REFRESH | Refresh | — | list query | reload |
| DL_TEXT | Download MT300 text | — | browser download | `MT300_<txn>_v<ver>_<KIND>.txt` |
| FWD_HOTSPOT | Transaction link | — | TransactionModal | deal display |
| GEN_MT300 / SEND_BACK_BANK / REJECT_MT300 / SETTLE_DEAL | Same transitions as MO002 (07→08, 09→12, 09→11, 09→10) | as in M016 F01 | write actions (after UI approval) | see lifecycle |

- KPI tiles and per-status counts are not in ABAP (they live in the unreadable HTML): the web Overview tab counts by
  status from the list.
- **Not carried over:** hard-coded test BICs (`FSIGAEADXXX`, `TESTINBBXXX`) used as fallbacks.

## MO005 — Forward Settlement (`ZFS_ST_M031`)

Includes: `ZFS_ST_M031_TOP` (990), `ZFS_ST_M031_F01` (7873). SMW0 `ZFS_ST_M031`.

| SAP source | Web field / action | Rule | Service operation | Result |
|---|---|---|---|---|
| APPLY_FILTER | Company code (≤4, checked against T001, default `9600`, value help = distinct bukrs of the worklist); Bank (`BU_PARTNER` ≤10, ALPHA, checked against BUT000); Date from–to (default today / today + 365, from ≤ to) | date filter is commented out in SAP (not applied) | list query | — |
| `build_forward_data` (F01 ~5700-5740) | Worklist | `ZFS_ST_FWD_CDS`: `sgsart = '40A'`, `zstatus IN (03,05,06,07,09,10)`, `sfhaart IN (400,500,700)`; sort bukrs, rfha | read forwards | — |
| same | Columns: Company code, Deal, Product type, Currency pair, Trade date, Value date, Bank, Bank name, Buy/Sell, Spot, Swap, Forward rate, Transaction type, Currencies and amounts, Lead currency, Utilised, Cancelled, Rolled, Available, State | Utilised = Σ `ZFS_TRMT007-ZUTIL_AMT`; Cancelled = Σ `008-ZCAN_AMT`; Rolled = Σ `010-ZROLL_OVER_AMT`; Available = max(0, abs(amount 1) − processed); State CONSUMED / PARTIAL / OPEN | read | — |
| EXECUTE_OPERATION UTILIZATION | "Premature Settlement" | amount > 0 and ≤ available; spot rate valid; all-in rate valid; action date between trade and maturity; live re-check on the CDS | write action | `BAPI_FTR_FXT_CREATE` 40B / 411 + 441; gain/loss flow 1900; history `ZFS_TRMT007`; TRMT006 = 05; mail E061 |
| EXECUTE_OPERATION CANCELLATION | "Premature Cash Settlement" | as above plus netting spot and all-in rates | write action | deals 800 + 720 (40A); history `008`; TRMT006 = 05; mail E062 |
| EXECUTE_OPERATION ROLLOVER | "Rollover" | product 40A only; new maturity after rollover date; close-out date, amount, opposite amount | write action | new forward 500 + close-out 700; history `010`; mail E063 |
| OPEN_DEAL | Transaction link | — | TransactionModal | — |

- Calculation: direction +1 Buy / −1 Sell; opposite amount = amount × rate when currency 1 leads, else amount ÷ rate;
  IDR, KWA, VND rates per 1000; gain = (original opposite − dealt opposite) × direction (reverse sign for cancellation
  and rollover); net rate = spot + swap. No explicit rounding found (deal amount types).
- Full settlement on maturity date (within 0.01 of available): no new deals, one history row.
- Messages (text): "Enter an amount greater than zero.", "Enter a valid spot rate.", "Action date must be between trade
  date and maturity date.", "<op> amount X exceeds the current available balance Y CCY.", "Rollover is permitted only
  for product type 40A.", "Deal is no longer eligible in ST. Refresh the worklist.", "SAP did not return both required
  transaction numbers.", "Deals exist but lifecycle history is missing. Review the deals in SAP before retrying."
- **SAP defects found (not to be copied):** the TRMT006 update ignores `ZPROD_TYPE`/`ZTXN_TYPE` keys (can hit more than
  one row); `create_forward_cancel` checks `lt_return_fl`, which the BAPI never fills (a failed gain/loss flow is not
  detected).

## MO006 — Forward Settlement Confirmation (`ZFS_ST_M007`)

Includes: `ZFS_ST_M007_TOP` (962), `ZFS_ST_M007_F01` (8281), `ZFS_ST_M007_9000` (empty). SMW0 `ZFS_ST_M007`.

| SAP source | Web field / action | Rule | Service operation | Result |
|---|---|---|---|---|
| APPLY_FILTER | Same filters as MO005 (no company code default) | — | list query | — |
| `build_forward_data` (~5400-5430) | Worklist | as MO005 plus status 17 | read forwards | — |
| `ZFS_NY_TRMT006` | Approval column | 06 or 17 → Approved; 07 → Rejected; no row → Awaiting approval | read | — |
| history 007/008/010, `ZFS_VISTA_FWD_CDS` | Linked deals table (selectable): settlement deal (`ZRFHA_SPOT_TXN`), netting deal (reference only), amount, gain/loss, status | 17 > 06 > other | read | — |
| APPROVE / APPROVE_LINKED (~6000, ~7290) | "Approve" (forward) / "Approve selected" | forward in worklist; not already 06/17/07; `VTBFHA-RFHAZUL = '2'` → stamp 06 only; else `BAPI_FTR_SETTLE` per primary linked deal | write action | TRMT006 = 06; mail E066. Forward approve stops at first failure (earlier ones stay committed); linked approve skips and continues |
| REJECT / REJECT_LINKED (~7500, ~7650) | "Reject" / "Reject selected" | only pending; not if a linked deal is approved | write action | history rows deleted (balance restored on MO005); TRMT006 = 07; nothing reversed in SAP; mail E067 |
| OPEN_DEAL | Transaction link | — | TransactionModal | — |

- Hand-off from MO005 is confirmed: M007 reads the history rows M031 writes (by `ZBUKRS`, `ZRFHA_FWD`) and TRMT006 = 05.
- `EXECUTE_OPERATION` in M007 is an older copy of M031's path ("Early Delivery" wording): not carried over.

## Read model needed (proposal, pending the person's choice)

One read-only OData V4 service (RAP, area TRM) exposing: Mid Office deals (`ZFS_ST_T001` + `ZFS_ST_FWD_CDS` + `ZFS_ST_T002`),
MT300 messages (`ZFS_ST_T004` + `ZFS_ST_T005`), settlement history (`ZFS_TRMT007`/`008`/`010`) and consumption status
(`ZFS_NY_TRMT006`). The write actions (status changes, `BAPI_FTR_SETTLE`, `BAPI_FTR_FXT_SETTLE`, `BAPI_FTR_FXT_CREATE`)
come later as RAP actions, after UI approval and per-write approval.

## Web build (2026-12-16, sample data)

Built as six template modules (`FrontEnd/src/modules/mo001` … `mo006`) on deterministic SAMPLE data from
`modules/mid-office/sample.ts` (no real hedge IDs, deals, banks, BICs or users; no identity numbers; no credentials).
This table supersedes the "Planned `opens`" column above.

| Module | Kind | `opens` / `breakdownOpens` | Reason |
|---|---|---|---|
| mo001 | object | `{ create: 'popup', open: 'popup' }` | about 12 fields, no tabs, no items: a quick look and one action |
| mo002 | object | `{ create: 'page', open: 'page' }` | about 20 fields in four groups plus two item tabs (MT300 messages, SAP vs bank) |
| mo003 | object | `{ create: 'popup', open: 'popup' }` | 13 read-only fields, no tabs; Confirm / Reject |
| mo004 | report (line items) | `breakdownOpens: 'popup'`; a line opens MO002 as a page | SAP's monitor tabs are views of one deal list: a report gives layouts, subtotals and export; the deal's actions and history live on MO002 |
| mo005 | object | `{ create: 'page', open: 'page' }` | about 25 fields in four groups plus three history tabs and three operation forms |
| mo006 | object | `{ create: 'page', open: 'page' }` | about 20 fields plus the linked-deals tab |

Decisions:
- **Keys kept across screens.** MO001–MO004 key on Hedge ID (`ZFS_ST_T001-ZHEDGE_ID`); deal numbers are the same on
  MO002, MO003 and MO004. MO005 and MO006 key on company code + deal number (`ZFS_NY_TRMT006` / `ZFS_ST_FWD_CDS`), the
  same forwards on both. Unit tests check this.
- **Worklist defaults** follow SAP: MO001 status 02, MO002 status 07, MO003 status 14, MO006 settlement status 05 (the
  template allows one default value per filter). MO005 has no default (SAP's status set 03/05/06/07/09/10 is the
  worklist itself).
- **Status values** are SAP's (`ZFS_ST_T002`, domain `ZFS_TRMM_STATUS`); 17 is labelled "Sent to Back Office" (Open
  question 5). MO003 Reject writes 10 as SAP does (Open question 4).
- **MO002 / MO004 overlap** (Open question 6): the actions are on MO002 only; MO004 is read-only and its lines open MO002.
- **MO005 rules** are SAP's (`modules/mid-office/settlement.ts`): available balance, state, the input checks with SAP's
  message texts, gain / loss by direction and operation. Not built: per-1000 rate units (IDR, KWA, VND); the cash
  settlement gain / loss uses the entered all-in rate, the netting rates are stored for reference. The two SAP defects
  above are not copied.
- **MO006 Reject** clears the linked deals and the stored totals (SAP deletes the history rows, so the balance returns
  to MO005). "Approve / Reject selected" for single linked deals is not built.
- **Contracts** name placeholder entity sets and actions under service `PENDING_MID_OFFICE_SERVICE`; regenerate them with
  `generate_contract` from the real `$metadata` once the service is published.
- **Roles:** the folder has no role guards; none were added (shared code of the base app). See Open question 9.
