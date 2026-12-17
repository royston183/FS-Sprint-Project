# Live read of FO001 and FO002 (2026-12-17)

Request: "can you add real data to the - BU Request Screen - Deal Approver screens instead of dummy data".

- Route: the existing OData V2 service `ZFS_ST_BU_REQ_SRV` (entity set HEDGESet over ZFS_ST_T001), read only, service key `fx-bu-request` in `FrontEnd/src/config/services.json`. FS Sprint's data profile read all 31 rows on 2026-12-17 (statuses 03: 13, 01: 11, 02: 7), so the earlier HTTP 500 above 1 row no longer shows.
- Built: `FrontEnd/src/fx/sap/bu-request-sap.ts` (read adapter, date and time conversion, lookups) and `sap-services.ts` (read services; Submit, Resubmit, Approve and Send for correction refused with a clear message, nothing sent to SAP). `buRequestService` and `dealApproverService` now point to them. Both screens show "Live SAP data (read only)" and a read error as an alert; the request display says documents are not read from SAP.
- Tests: unit `bu-request-sap.test.ts`; e2e `fx-bu-request.spec.ts` and `fx-deal-approver.spec.ts` on the V2 stand-in `tests/e2e/fx-sap-stub.ts` (registered in `tests/e2e/support.ts`). The rule tests of the mock moved to import the mock directly.
- Not proven here: the real relay passing the V2 path through; the first run in Run locally shows it.
- Still open: V4 RAP service for writes and documents (needs VS Code ADT); writes only after UI approval and the person's SAP write approval; status 03 label ("Rejected" in SAP, "Sent For correction" in the app).
- Item 10b is therefore done for the read side through V2; the V4 RAP service stays open for the write side.
