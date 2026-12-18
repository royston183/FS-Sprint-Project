# Back Office SAP wrappers: analysis, contracts and ABAP drafts

Date: 2026-12-18. System DS4_100_NIIF (client 100), user FS_DEV. Application status when written: Started (screens not yet approved).

**State of these objects: designed, not created in SAP, not tested.** No ABAP object was created or changed and no SAP write was sent, because the application is not UI approved, the person chose "Existing services only" for SAP writes this round, and a new OData operation also needs a SEGW model change. Every write in the web application stays disabled until the operations below exist, were tested in Development or Quality, and the person approves the SAP write. Production writes stay off.

The ABAP below is a draft. Lines marked `LIFT` must be copied from the named program include, not rewritten, so the web operation runs the program's own logic. Nothing here updates a SAP table directly except where the program itself does (ZFS_ST_T001 status in M011, which the program does after the BAPI).

## 1. What the SAP programs do (read from source)

| Screen | Program | What it selects | What its actions do |
|---|---|---|---|
| BO001 Bank Settlement | ZFS_ST_M018 | Cash flows for company code 9600, product 40A, transaction 400, settled status 00002 | Spot posting: `SUBMIT rftbbb00` (TBB1), at most 40 flows per run, `COMMIT WORK AND WAIT`, then re-reads `tracv_accitem` (5 retries) and treats booking state 2 as posted. Netting through `TB_REF_COMPENSATION_*` after `TB_DEAL_AUTHORITY_CHECK`. It does not select FEC (status 11) forwards. |
| BO002 Deal Creation | ZFS_ST_M004 | Hedges in status 05 and 06 without a deal (ZRFHA empty) | Creates the deal from status 06, stores deal metadata in ZFS_NY_TRMT006 (status 01, reference DDMMYY/NNN/NF), checks that the request was not changed meanwhile (request stamp), sends a mail (ZFS_NY_TRMT010 category 01, E070). |
| BO003 Forward Error Correction | ZFS_ST_M011 | Status **11 only**, ZFS_ST_FWD_CDS joined to BUT000 | Correct Deal: `BAPI_FTR_FXT_CHANGE` (trade date, maturity date, amounts, spot, swap and forward rate; Updated Remark mandatory), then `UPDATE zfs_st_t001 SET zstatus = '07'`, `BAPI_TRANSACTION_COMMIT` with wait, mail (ZFS_T_031 category 01, error code E034). On any error: rollback. |
| BO004 Termination | ZFS_ST_M015 | Deals with a deal number in status 07 to 14, ZFS_ST_FWD_CDS inner join (confirmed from `load_list`) | Send MT300 CANC (version 000), compare the bank answer, terminate: 13 CANC sent, 14 terminated. |
| BO005 MTM | ZFS_ST_M010 | Forward deals, product 40A, transaction 400, valued at a month-end date | Valuation runs in SAP (`fetch_report_data`). Test run simulates; Post books FI documents. |
| BO006 Payment Monitor | none (read only) | FwdSettleSet of ZFS_ST_SRV | none |

### Status texts differ per program (documented inconsistency)
ZFS_ST_T002 says 08 MT300 Sent to bank, 09 MT300 Received, 10 Deal Confirmed, 14 Deal Terminated, 15 Deal Termination Confirmed. The programs use their own constants: M015 calls 10 "Deal Settled", 11 "Sent For Correction", 12 "MT300 Incorrect", 13 "MT300 Sent to Bank (CNC)", 14 "Deal Terminated"; the SETTLE service (ZCL_ZFS_ST_SETTLE_DPC_EXT) moves 08 to 09 through `BAPI_FTR_FXT_SETTLE` and otherwise to 10. The application shows the T002 text and never invents a status. Which program's meaning is right for 08 to 10 needs the business owner's answer; until then no write that depends on it is enabled.

## 2. Corrections already made to the application (reads)

- BO003 lists status 11 only (was 11 and 12). Tab "MT300 incorrect" removed.
- BO004 lists status 07 to 14 with a deal number (was 14 and 15); tabs Open deals, CANC sent to bank, Terminated.
- BO001 keeps the forward settlement worklist the person chose; the difference to M018 (spot posting) is recorded in APPLICATION.md.
- BO002: the hedges in status 06 are listed as M004 lists them, but Create deal stays blocked for them with the reason below.
- The earlier note "ADT answered HTTP 400" is obsolete: ZFS_ST_M011 and ZFS_ST_M015 are readable now.

BO003 gap: M011 reads amounts and partner from ZFS_ST_FWD_CDS and BUT000. ZFS_ST_360TSet has the amount, rates and dates of the hedge but not the TRM deal's own correctable values (as booked). Until a read entity over ZFS_ST_FWD_CDS exists, the correction form cannot show the booked values, so it would not be built on the web.

## 3. Existing interfaces and why they are not enough

| Need | Existing interface | Verdict |
|---|---|---|
| Create deal from status 05 | `ZFS_ST_360TSet` PUT, `ZFS_ST_360TSET_UPDATE_ENTITY` (BAPI_FTR_FXT_CREATE, needs spot rate > 0 and Buy/Sell, partner defaults to 400000000) | Wired in the application (`createDeal`), switched off by `DEAL_CREATE_WRITE_APPROVED = false`. It does not do the M004 status 06 path, the valuation class, the dealer, the mail or the document storage. |
| Create deal from status 06 | none | Wrapper A below. |
| Correct deal | none | Wrapper B below. |
| Settle forward (08 to 09) | `ZFS_ST_SETTLE_SRV` | Reads end in HTTP 500 SYNTAX_ERROR; unusable until fixed. Wrapper D. |
| Send CANC, compare bank, terminate | none | Wrapper C below. |
| MTM test run and post | none | Wrapper E below. |
| Spot posting and netting (M018) | none | Not requested for the web yet; same pattern as E. |

## 4. Proposed operations (one OData V2 function import each, in ZFS_ST_SRV)

All operations: POST, parameters as listed, return the entity or a message structure; the web application shows success only after it reads the record back from SAP and sees the new status. SAP messages travel in the `sap-message` header and in the error body; the application shows them as they are.

| Function import | Parameters (all `Edm.String` unless noted) | Returns | Wrapper method |
|---|---|---|---|
| `CreateDealFromRequest` | HedgeId, SpotRate, SwapRate, FwdRate, Zbp (bank) | ZFS_ST_360T | `create_deal` |
| `CorrectDeal` | HedgeId, TradeDate, MaturityDate, Amount1, Amount2, SpotRate, SwapRate, FwdRate, Remark | ZFS_ST_360T | `correct_deal` |
| `SendCancel` | HedgeId | ZFS_ST_360T | `send_canc` |
| `CheckBankCancel` | HedgeId | ZFS_ST_360T | `check_canc` |
| `TerminateDeal` | HedgeId | ZFS_ST_360T | `terminate` |
| `MtmRun` | CompanyCode, MtmDate, TestRun (`Edm.Boolean`) | collection of messages and documents | `mtm_run` |

## 5. ABAP drafts

Class: `ZCL_FS_ST_BO_ACTIONS` (naming gate not yet run: ZCL_FS_ST_* follows ZCL_FS_ST_DPC_EXT and ZCL_FS_ST_MT300_LOGIC, still to be checked against `dev:docs/naming-conventions.md` with area code TRM before the first create). Package ZFS_ST, transport DS4K907708 (DS4K907546 for the existing service classes). Messages only from `ZFS_TRM_MSG`, each reserved first with `catalog_reserve_message`.

Common rules for every method:
1. Authority check first (`AUTHORITY-CHECK` as the program does, plus `TB_DEAL_AUTHORITY_CHECK` for deals). A failed check raises the SAP message; nothing is changed.
2. Lock the hedge (the program's own lock object; `LIFT` the enqueue call from the program) so two users cannot process the same hedge.
3. Re-read the hedge and check the status the program requires. A different status raises a message and changes nothing (duplicate prevention).
4. Call the program's logic. `LIFT` means the logic sits in a local FORM or local class of the program include; move it unchanged into a method of the global class and let the program call that method, so the GUI program and the web run the same code. Do not copy the logic twice.
5. On success `BAPI_TRANSACTION_COMMIT` with `wait = abap_true`; on any error `BAPI_TRANSACTION_ROLLBACK`, release the lock, raise `/iwbep/cx_mgw_busi_exception` with the BAPI messages (message class, number, text).
6. Log each call (user, hedge, deal number, messages) to the application log; the application also keeps the SAP answer in the audit trail of the screen.

```abap
CLASS zcl_fs_st_bo_actions DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    TYPES: BEGIN OF ty_message,
             type   TYPE bapi_mtype,
             id     TYPE symsgid,
             number TYPE symsgno,
             text   TYPE string,
           END OF ty_message,
           tt_message TYPE STANDARD TABLE OF ty_message WITH EMPTY KEY.

    METHODS correct_deal
      IMPORTING iv_hedge    TYPE zfs_st_t001-zhedge_id
                is_values   TYPE any   " LIFT: the structure M011 passes to BAPI_FTR_FXT_CHANGE
                iv_remark   TYPE string
      EXPORTING et_messages TYPE tt_message
      RAISING   /iwbep/cx_mgw_busi_exception.

    METHODS create_deal
      IMPORTING iv_hedge  TYPE zfs_st_t001-zhedge_id
                iv_spot   TYPE p
                iv_swap   TYPE p
                iv_fwd    TYPE p
                iv_bank   TYPE bu_partner
      EXPORTING et_messages TYPE tt_message
      RAISING   /iwbep/cx_mgw_busi_exception.

    METHODS send_canc  IMPORTING iv_hedge TYPE zfs_st_t001-zhedge_id EXPORTING et_messages TYPE tt_message RAISING /iwbep/cx_mgw_busi_exception.
    METHODS check_canc IMPORTING iv_hedge TYPE zfs_st_t001-zhedge_id EXPORTING et_messages TYPE tt_message RAISING /iwbep/cx_mgw_busi_exception.
    METHODS terminate  IMPORTING iv_hedge TYPE zfs_st_t001-zhedge_id EXPORTING et_messages TYPE tt_message RAISING /iwbep/cx_mgw_busi_exception.
ENDCLASS.

CLASS zcl_fs_st_bo_actions IMPLEMENTATION.
  METHOD correct_deal.
    " 1 authority check (LIFT from ZFS_ST_M011)
    " 2 lock the hedge (LIFT the enqueue of ZFS_ST_M011)
    SELECT SINGLE zstatus, zrfha, zbukrs FROM zfs_st_t001
      WHERE zhedge_id = @iv_hedge INTO @DATA(ls_hedge).
    IF sy-subrc <> 0 OR ls_hedge-zstatus <> '11' OR ls_hedge-zrfha IS INITIAL.
      " raise ZFS_TRM_MSG: hedge not in status 11 with a deal (message reserved first)
      RETURN.
    ENDIF.
    IF iv_remark IS INITIAL.
      " raise ZFS_TRM_MSG: Updated Remark is mandatory, as in ZFS_ST_M011
      RETURN.
    ENDIF.
    " 3 CALL FUNCTION 'BAPI_FTR_FXT_CHANGE' with the same parameters as ZFS_ST_M011 (LIFT)
    "   on RETURN type E or A: BAPI_TRANSACTION_ROLLBACK, collect messages, raise
    " 4 UPDATE zfs_st_t001 SET zstatus = '07' WHERE zhedge_id = iv_hedge  (the program does exactly this)
    " 5 CALL FUNCTION 'BAPI_TRANSACTION_COMMIT' EXPORTING wait = abap_true
    " 6 the mail of ZFS_ST_M011 (ZFS_T_031 category 01, E034) as the program sends it (LIFT)
  ENDMETHOD.

  METHOD create_deal.
    " Same frame. LIFT from ZFS_ST_M004: the status 06 and ZRFHA-empty check, the request stamp check (assemble_forward,
    " check_request), BAPI_FTR_FXT_CREATE, the ZFS_NY_TRMT006 row, the mail (ZFS_NY_TRMT010 category 01, E070).
    " Rates and amounts come from the request, not from the caller, except spot, swap and forward rate.
  ENDMETHOD.

  METHOD send_canc.  ENDMETHOD.   " LIFT from ZFS_ST_M015: CANC version 000 of ZFS_ST_T004, status 13
  METHOD check_canc. ENDMETHOD.   " LIFT: the bank answer comparison
  METHOD terminate.  ENDMETHOD.   " LIFT: the termination step, status 14
ENDCLASS.
```

Integration steps (each needs the person's go-ahead, because it creates repository objects and changes the Gateway model):
1. Naming gate for `ZCL_FS_ST_BO_ACTIONS` and each reserved ZFS_TRM_MSG message; create the class through VS Code ADT (abap_object_create), package ZFS_ST, transport DS4K907708.
2. Move the program logic into the class (the programs then call it), syntax check, activate, ATC run, ABAP Unit with mocked BAPIs.
3. SEGW project of ZFS_ST_SRV: import the function imports of section 4, regenerate, then redefine `/IWBEP/IF_MGW_APPL_SRV_RUNTIME~EXECUTE_ACTION` in `ZCL_ZFS_ST_DPC_EXT` to call the class. Activate the service in /IWFND/MAINT_SERVICE.
4. Test with `mcp__sap-odata__run_test` in Development or Quality only, after UI approval and the person's SAP write approval for each write test.
5. Add the adapters to `FrontEnd/src/fx/sap/back-office-sap.ts` and a guarded flag per action next to `DEAL_CREATE_WRITE_APPROVED`; then replace the matching entry of `MO_ACTIONS` with the real button.

### MTM (BO005)
`MtmRun` calls the valuation of ZFS_ST_M010 with `TestRun = true` (no FI documents, messages only) or `false` (posts and returns the document numbers). The two stay separate buttons with their own confirmation. The valuation, rates and gain or loss are computed in SAP; the web application only shows the returned result. A read entity over the valuation output is also needed to list the deals (`MO_MISSING.BO005`).

### TPI, 360T and bank interfaces
MT300 and CANC messages are built and sent by SAP (ZCL_ZFS_ST_MT300_LOGIC and the programs); the web shows the status SAP holds (08 to 13) and never sends to the bank or 360T itself. A pending, processing, success or failed state is only shown when SAP holds it in a status or message; nothing is derived in the browser. ZCL_ZFS_ST_MT300_LOGIC and the TPI call were not read in this round and remain to be analysed before BO004 writes.

## 6. Test report

| Group | Result |
|---|---|
| Unit tests (`tests/unit/back-office.test.ts`) | Updated for the new BO003 and BO004 scopes; run by FS Sprint verify, result in the worklog |
| Playwright (`tests/e2e/fx-back-office.spec.ts`) | Updated for BO003 and BO004; run by FS Sprint, result in the worklog |
| SAP writes (any) | **Not executed**: status Started, writes off |
| Comparison with SAP GUI | **Not executed** in this round; the program sources were compared by reading |
| SAP dependencies unavailable | CorrectDeal, SendCancel, CheckBankCancel, TerminateDeal, MtmRun, CreateDealFromRequest (status 06), a working ZFS_ST_SETTLE_SRV, a read entity over ZFS_ST_FWD_CDS |
| Functional discrepancies | M018 is spot posting, not the forward settlement worklist; M004 creates from 06 while the 360T service creates from 05; status 08 to 10 mean different things per program |
| Pending integration | The objects and steps above; the owner's answer on the 08 to 10 meaning |
