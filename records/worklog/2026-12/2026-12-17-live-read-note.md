# Live read of FO001 and FO002 (2026-12-17)

Request: "can you add real data to the - BU Request Screen - Deal Approver screens instead of dummy data".

- Route: the existing OData V2 service `ZFS_ST_BU_REQ_SRV` (entity set HEDGESet over ZFS_ST_T001), read only, service key `fx-bu-request` in `FrontEnd/src/config/services.json`. FS Sprint's data profile read all 31 rows on 2026-12-17 (statuses 03: 13, 01: 11, 02: 7), so the earlier HTTP 500 above 1 row no longer shows.
- Built: `FrontEnd/src/fx/sap/bu-request-sap.ts` (read adapter, date and time conversion, lookups) and `sap-services.ts` (read services; Submit, Resubmit, Approve and Send for correction refused with a clear message, nothing sent to SAP). `buRequestService` and `dealApproverService` now point to them. Both screens show "Live SAP data (read only)" and a read error as an alert; the request display says documents are not read from SAP.
- Tests: unit `bu-request-sap.test.ts`; e2e `fx-bu-request.spec.ts` and `fx-deal-approver.spec.ts` on the V2 stand-in `tests/e2e/fx-sap-stub.ts` (registered in `tests/e2e/support.ts`). The rule tests of the mock moved to import the mock directly.
- Not proven here: the real relay passing the V2 path through; the first run in Run locally shows it.
- Still open: V4 RAP service for writes and documents (needs VS Code ADT); writes only after UI approval and the person's SAP write approval; status 03 label ("Rejected" in SAP, "Sent For correction" in the app).
- Item 10b is therefore done for the read side through V2; the V4 RAP service stays open for the write side.

## OData API test

<!-- fs-sprint:odata-test -->
FS Sprint calls every published service before the work counts as done.
<!-- /fs-sprint:odata-test -->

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
**ZFS_ST_MT300_NEW_SRV: FAIL**. Tested by FS Sprint on 17-12-2026 12:54: `/sap/opu/odata/sap/ZFS_ST_MT300_NEW_SRV/`

- $metadata: HTTP 200, entity sets DealSet, FieldSet, IssueSet, CompareFieldSet, MessageSet
- DealSet?$top=1: HTTP 200, 1 row read
- FieldSet?$top=1: HTTP 400: Filter HedgeId eq '<id>' is required.
- IssueSet?$top=1: HTTP 400: Filter HedgeId eq '<id>' is required.
- CompareFieldSet?$top=1: HTTP 400: Filter HedgeId eq '<id>' is required.
- MessageSet?$top=1: HTTP 400: Filter HedgeId eq '<id>' is required.
<!-- /fs-sprint:odata-test ZFS_ST_MT300_NEW_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_HEDGE_SRV -->
**ZFS_ST_HEDGE_SRV: FAIL**. Tested by FS Sprint on 17-12-2026 12:54: `/sap/opu/odata/sap/ZFS_ST_HEDGE_SRV/`

- $metadata: HTTP 200, entity sets HedgeDecisionSet
- HedgeDecisionSet?$top=1: HTTP 501: Method 'HEDGEDECISIONSET_GET_ENTITYSET' not implemented in data provider class
<!-- /fs-sprint:odata-test ZFS_ST_HEDGE_SRV -->

<!-- fs-sprint:odata-test ZFS_ST_SRV -->
**ZFS_ST_SRV: PASS**. Tested by FS Sprint on 17-12-2026 12:55: `/sap/opu/odata/sap/ZFS_ST_SRV/`

- $metadata: HTTP 200, entity sets ZFS_ST_360TSet
- ZFS_ST_360TSet?$top=1: HTTP 200, 212 rows read
<!-- /fs-sprint:odata-test ZFS_ST_SRV -->
