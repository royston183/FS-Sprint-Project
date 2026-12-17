# TC-002 · Mid Office: six screens on the hedges read from SAP (ZFS_ST_SRV, read only)

- **Case id:** TC-002
- **Lane:** unit + e2e (SAP stand-in)
- **Module / screen:** MO001 `/mid-office/send-request-360t`, MO002 `/mid-office/forward-deal-confirmation`, MO003 `/mid-office/termination-confirmation`, MO004 `/mid-office/mo-monitor`, MO005 `/mid-office/forward-settlement`, MO006 `/mid-office/forward-settlement-confirmation`
- **Spec file:** `FrontEnd/tests/e2e/fx-mid-office.spec.ts`; unit: `FrontEnd/tests/unit/mid-office.test.ts`
- **System:** stand-in of `ZFS_ST_SRV` (`FrontEnd/tests/e2e/fx-sap-stub.ts`, `MO_HEDGE_ROWS`); live comparison with DS4_100_NIIF pending
- **Type:** functional
- **Author:** FS Sprint agent
- **Created:** 2026-12-17
- **Status:** draft
- **Writes to SAP:** no

## Purpose

A Mid Office user opens all six Mid Office screens; each worklist shows the hedges its SAP program selects, read only; SAP actions show as unavailable with the missing operation; MO005 and MO006 name the missing SAP service and show no sample rows.

## Preconditions

| # | Condition | How to check |
|---|---|---|
| 1 | Demo user Mid Office User, password `demo` | `FrontEnd/src/fx/auth/provider.ts` |
| 2 | The stand-in answers `ZFS_ST_SRV` reads only (any other method gets 405) | `stubMidOfficeService` |

## Test data

| Hedge ID | Status | Deal | Expected screen |
|---|---|---|---|
| 0000000101 | 02 | none | MO001 |
| 0000000102 | 02 (EUR / USD, value date passed) | none | MO001 |
| 0000000103 | 07 | 100000101 | MO002, MO004 |
| 0000000104 | 09 | 100000102 | MO002, MO004 |
| 0000000105 | 10 | 100000103 | MO002, MO004 |
| 0000000106 | 14 | 100000104 | MO003, MO004 |
| 0000000107 | 01 | none | none |

## Steps

| # | Action | Element / argument |
|---|---|---|
| 1 | Sign in as Mid Office User, open each Mid Office screen from the sidebar | sidebar section "Mid Office" |
| 2 | MO001: read KPIs, filter Currency EUR, Value Date from after to, Clear, open 0000000101, Close | toolbar, "Open hedge 0000000101" |
| 3 | MO001, MO002, MO003: read the SAP action buttons; watch for non-GET SAP calls | "SAP actions" group |
| 4 | MO004: tab Terminated, tab All, open 0000000103, follow "Forward Deal Confirmation" | tabs, pop-up link |
| 5 | MO005, MO006: read the page | `.fx-form-error`, "What SAP must offer first" |

## Assertions

| # | Field / source | Expected | Read with |
|---|---|---|---|
| 1 | Each screen | heading, screen ID, no placeholder, no "Mock data" | heading, `.fx-id` |
| 2 | MO001 rows | 2, 0000000102 first (earlier value date); Ready to send 2, Value date passed 1 | table, `.fx-kpi` |
| 3 | MO001 filters | EUR → 1 row; From after To → "Value Date from must not be after Value Date to." | table, `.fx-inline-error` |
| 4 | Display pop-up | "Hedge 0000000101", Request Confirmed, no Send button; Close returns to the list URL | dialog |
| 5 | SAP actions | Send to 360T, Generate MT300, Confirm deal, Reject to Front Office, Confirm termination disabled; reason says "Missing:"; no non-GET SAP request | buttons, request log |
| 6 | MO002 rows | Deal created tab 1 (0000000103); All 3 | table |
| 7 | MO004 | 4 rows, no SAP actions group; Terminated 1 (0000000106); link opens MO002 `?open=0000000103` with its pop-up | table, URL |
| 8 | MO005 / MO006 | "SAP has no read service", no table | page |
| 9 | Unit | mapping of ZFS_ST_360TSet rows, scope per program, tabs, filters, SAP errors (500 with message, error page, not JSON, no rows, relay failure) | vitest |

## Writes

None. The stand-in refuses any write; no 360T request, confirmation or settlement is sent.

## Cleanup

None.

## Known deviations

Live comparison with SAP Quality (row count and a sample per screen) is pending: it needs a run against the relay.

## Run history

| Date | Result | Result file | Notes |
|---|---|---|---|
