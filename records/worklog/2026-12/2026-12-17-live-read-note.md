# Live read of FO001 and FO002 (2026-12-17)

Request: "can you add real data to the - BU Request Screen - Deal Approver screens instead of dummy data".

- Route: the existing OData V2 service `ZFS_ST_BU_REQ_SRV` (entity set HEDGESet over ZFS_ST_T001), read only, service key `fx-bu-request` in `FrontEnd/src/config/services.json`. FS Sprint's data profile read all 31 rows on 2026-12-17 (statuses 03: 13, 01: 11, 02: 7), so the earlier HTTP 500 above 1 row no longer shows.
- Built: `FrontEnd/src/fx/sap/bu-request-sap.ts` (read adapter, date and time conversion, lookups) and `sap-services.ts` (read services; Submit, Resubmit, Approve and Send for correction refused with a clear message, nothing sent to SAP). `buRequestService` and `dealApproverService` now point to them. Both screens show "Live SAP data (read only)" and a read error as an alert; the request display says documents are not read from SAP.
- Tests: unit `bu-request-sap.test.ts`; e2e `fx-bu-request.spec.ts` and `fx-deal-approver.spec.ts` on the V2 stand-in `tests/e2e/fx-sap-stub.ts` (registered in `tests/e2e/support.ts`). The rule tests of the mock moved to import the mock directly.
- Not proven here: the real relay passing the V2 path through; the first run in Run locally shows it.
- Still open: V4 RAP service for writes and documents (needs VS Code ADT); writes only after UI approval and the person's SAP write approval; status 03 label ("Rejected" in SAP, "Sent For correction" in the app).
- Item 10b is therefore done for the read side through V2; the V4 RAP service stays open for the write side.

## SAP write integration, FO001 stage 1 (2026-12-17)

Request: "Enable SAP Write Integration". Answers: extend the existing V2 service; PDFs to SAP DMS (stage 2); build now, test after UI approval.

- Analysis: submit was refused in `sap-services.ts` (`WRITE_NOT_ON`) and nothing else blocked it; the V2 service already had `hedgeset_create_entity` and `hedgeset_update_entity` (validation, number range ZFS_ST/01, insert into ZFS_ST_T001, status 01; update only in status 03, back to 01). It lacked a duplicate guard, an explicit commit with a result message, and the approver mail the program M001 sends.
- Object list:
  | Type | Name | Package | Transport | Change |
  |---|---|---|---|---|
  | CLAS | ZCL_FS_TRM_BU_MAIL | ZFS_ST | DS4K907708 | new: approver mail (HTML, Approve/Reject links, T010 token), notify( ) never raises; activated |
  | CLAS | ZCL_ZFS_ST_BU_REQ_DPC_EXT | ZFS_ST | DS4K907546 | changed: duplicate guard (120 s), COMMIT WORK AND WAIT, S/W messages, mail call; activated. DS4K907708 was refused: the object is locked in DS4K907546 (FS_DEV). |
- Naming: `ZCL_FS_TRM_BU_MAIL` follows ZCL_FS_<AREA>_<NAME> with area TRM. Messages: 218 to 220 of ZFS_TRM_MSG reserved, not created (ADT cannot edit a message class); text-only messages in use.
- Checks: ATC (variant DEFAULT) 2026-12-17: ZCL_FS_TRM_BU_MAIL 0 errors, 0 warnings; ZCL_ZFS_ST_BU_REQ_DPC_EXT 0 errors, 2 priority 2 findings in existing code (buffered table T001 in a JOIN; SELECT * with 11% of fields used), not chased. No ABAP Unit class. adt-mcp was down (invalid bearer token); built-in connector and sap-adt tools used.
- Web app: new `FrontEnd/src/fx/sap/bu-request-write.ts` (POST and PUT through the relay, never $batch; field targets mapped to form fields; SAP's message and the mail line shown; identical open calls sent once; success only when SAP returns the entity). `sap-services.ts` uses it; the Deal Approver decision is still refused. Screen notes changed from "read only".
- Tests: unit `bu-request-write.test.ts`; `bu-request-sap.test.ts` keeps the decision refusal; e2e `fx-bu-request.spec.ts` (create, refused field, resubmit) on the POST and PUT stand-in in `fx-sap-stub.ts`. Typecheck passed.
- No SAP data write has been run. Next: DMS upload action, then M027, M002, M018, M004, M011, M015, M010, each analysed on its own.
- Lessons: L-999, L-1000.

## OData API test

<!-- fs-sprint:odata-test -->
FS Sprint calls every published service before the work counts as done.
<!-- /fs-sprint:odata-test -->

<!-- fs-sprint:odata-test ZFS_ST_BU_REQ_SRV -->
**ZFS_ST_BU_REQ_SRV: PASS**. Tested by FS Sprint on 17-12-2026 12:24: `/sap/opu/odata/sap/ZFS_ST_BU_REQ_SRV/`

- $metadata: HTTP 200, entity sets HEDGESet
- HEDGESet?$top=1: HTTP 200, 1 row read
<!-- /fs-sprint:odata-test ZFS_ST_BU_REQ_SRV -->
<!-- fs-sprint:odata-test ZFS_ST_SETTLE_SRV -->
**ZFS_ST_SETTLE_SRV: FAIL**. Tested by FS Sprint on 17-12-2026 12:54: `/sap/opu/odata/sap/ZFS_ST_SETTLE_SRV/`

- $metadata: HTTP 200, entity sets ZFS_ST_SETTLECollection
- ZFS_ST_SETTLECollection?$top=1: HTTP 500: Runtime Error: 'SYNTAX_ERROR'. The OData request processing has been abnormally terminated. If you use SAP S/4HANA Cloud, please create an incident. Otherwise, if "Runtime Error" is not initial, launch ADT feed "Runtime Errors" or transaction ST22 / SM21 (system log analysis) for details and analysi
<!-- /fs-sprint:odata-test ZFS_ST_SETTLE_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_FWD_PCR_SRV -->
**ZFS_ST_FWD_PCR_SRV: FAIL**. Tested by FS Sprint on 17-12-2026 12:54: `/sap/opu/odata/sap/ZFS_ST_FWD_PCR_SRV/`

- $metadata: HTTP 200, entity sets ZFS_ST_SETREQSet
- ZFS_ST_SETREQSet?$top=1: HTTP 501: Method 'ZFS_ST_SETREQSET_GET_ENTITYSET' not implemented in data provider class
<!-- /fs-sprint:odata-test ZFS_ST_FWD_PCR_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_MT300_NEW_SRV -->
**ZFS_ST_MT300_NEW_SRV: FAIL**. Tested by FS Sprint on 17-12-2026 18:43: `/sap/opu/odata/sap/ZFS_ST_MT300_NEW_SRV/`

- $metadata: HTTP 200, entity sets DealSet, FieldSet, IssueSet, CompareFieldSet, MessageSet
- DealSet?$top=1: HTTP 200, 1 row read
- FieldSet?$top=1: HTTP 400: Filter HedgeId eq '<id>' is required.
- IssueSet?$top=1: HTTP 400: Filter HedgeId eq '<id>' is required.
- CompareFieldSet?$top=1: HTTP 400: Filter HedgeId eq '<id>' is required.
- MessageSet?$top=1: HTTP 400: Filter HedgeId eq '<id>' is required.
<!-- /fs-sprint:odata-test ZFS_ST_MT300_NEW_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_HEDGE_SRV -->
**ZFS_ST_HEDGE_SRV: FAIL**. Tested by FS Sprint on 17-12-2026 18:43: `/sap/opu/odata/sap/ZFS_ST_HEDGE_SRV/`

- $metadata: HTTP 200, entity sets HedgeDecisionSet
- HedgeDecisionSet?$top=1: HTTP 501: Method 'HEDGEDECISIONSET_GET_ENTITYSET' not implemented in data provider class
<!-- /fs-sprint:odata-test ZFS_ST_HEDGE_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_SRV -->
**ZFS_ST_SRV: PASS**. Tested by FS Sprint on 17-12-2026 18:43: `/sap/opu/odata/sap/ZFS_ST_SRV/`

- $metadata: HTTP 200, entity sets ZFS_ST_360TSet, FwdSettleSet, FwdSettleLinkSet
- ZFS_ST_360TSet?$top=1: HTTP 200, 215 rows read
- FwdSettleSet?$top=1: HTTP 200, 1 row read
- FwdSettleLinkSet?$top=1: HTTP 200, 0 rows read
<!-- /fs-sprint:odata-test ZFS_ST_SRV -->
