// Code lists shared by the Mid Office screens (MO001–MO006). Status codes and texts are SAP's (ZFS_ST_T002 and domain
// ZFS_TRMM_STATUS, read on DS4/100); companies, business units and banks are sample values until the SAP service exists.
import type { LookupItem, Option, Row } from '@/lib/grid/types';

/** Key of the Mid Office SAP service in services.json: none yet (APPLICATION.md Open question 2). */
export const MO_SERVICE_KEY = 'mid-office';
/** The OData service the contracts will name once the read-only RAP service is published (Open question 2). */
export const MO_PENDING_SERVICE = 'PENDING_MID_OFFICE_SERVICE';

/** Hedge request / deal lifecycle (ZFS_ST_T001-ZSTATUS, texts from ZFS_ST_T002; SAP's "Recieved" spelt correctly). */
export const DEAL_STATUSES: Option[] = [
  { value: '01', label: '01 Request Created' }, { value: '02', label: '02 Request Confirmed' }, { value: '03', label: '03 Rejected' },
  { value: '05', label: '05 Sent to 360T' }, { value: '06', label: '06 Sent for Deal Creation' }, { value: '07', label: '07 Forward Deal Created' },
  { value: '08', label: '08 MT300 Sent to Bank' }, { value: '09', label: '09 MT300 Received from Bank' }, { value: '10', label: '10 Deal Confirmed' },
  { value: '11', label: '11 Sent for Correction' }, { value: '12', label: '12 MT300 Incorrect' }, { value: '13', label: '13 MT300 Sent to Bank (CNC)' },
  { value: '14', label: '14 Deal Terminated' }, { value: '15', label: '15 Deal Termination Confirmed' }, { value: '16', label: '16 Deal Netting' }
];
export const dealStatusText = (code: string | undefined): string => DEAL_STATUSES.find(s => s.value === code)?.label.slice(3) ?? (code ?? '');
/** Done (green), waiting on someone (amber), needs correction or rejected (red). */
export function dealStatusTone(code: string | undefined): 'green' | 'amber' | 'red' {
  if (code === '03' || code === '11' || code === '12') return 'red';
  if (code === '10' || code === '15' || code === '16') return 'green';
  return 'amber';
}

/** Consumption / settlement status (ZFS_NY_TRMT006-ZSTATUS, domain ZFS_TRMM_STATUS); 17 has no text in SAP (Open question 5). */
export const SETTLEMENT_STATUSES: Option[] = [
  { value: '05', label: '05 Deal Consumed' }, { value: '06', label: '06 Consumption Approved' }, { value: '07', label: '07 Consumption Rejected' },
  { value: '17', label: '17 Sent to Back Office' }
];
/** MO006's approval column: 06 or 17 → Approved; 07 → Rejected; anything else → Awaiting approval. */
export const approvalOf = (code: string | undefined): 'Approved' | 'Rejected' | 'Awaiting approval' =>
  code === '06' || code === '17' ? 'Approved' : code === '07' ? 'Rejected' : 'Awaiting approval';
export const approvalTone = (code: string | undefined): 'green' | 'amber' | 'red' =>
  approvalOf(code) === 'Approved' ? 'green' : approvalOf(code) === 'Rejected' ? 'red' : 'amber';

export const BUY_SELL: Option[] = [{ value: 'B', label: 'Buy' }, { value: 'S', label: 'Sell' }];
export const buySellText = (v: string | undefined): string => (v === 'S' ? 'Sell' : v === 'B' ? 'Buy' : '');
export const COMPARE_RESULTS: Option[] = [{ value: 'MATCH', label: 'Match' }, { value: 'DIFF', label: 'Difference' }];
export const MESSAGE_SOURCES: Option[] = [{ value: 'SAP', label: 'SAP (sent)' }, { value: 'BANK', label: 'Bank (received)' }];
export const MESSAGE_TYPES: Option[] = [{ value: 'NEWT', label: 'NEWT New' }, { value: 'AMND', label: 'AMND Amend' }, { value: 'CANC', label: 'CANC Cancel' }];
/** FX transaction types of the settlement worklist (ZFS_ST_FWD_CDS sfhaart); SAP's texts are not read yet. */
export const TRANSACTION_TYPES: Option[] = [{ value: '400', label: '400' }, { value: '500', label: '500' }, { value: '700', label: '700' }];
export const OPERATIONS: Option[] = [
  { value: 'UTIL', label: 'Premature Settlement' }, { value: 'CANC', label: 'Premature Cash Settlement' }, { value: 'ROLL', label: 'Rollover' }
];

export const COMPANIES: LookupItem[] = [{ CODE: '1000', TEXT: 'Sample Company India' }, { CODE: '2000', TEXT: 'Sample Company Treasury' }];
export const BUSINESS_UNITS: LookupItem[] = [
  { CODE: 'BU01', TEXT: 'Sample BU Steel' }, { CODE: 'BU02', TEXT: 'Sample BU Power' }, { CODE: 'BU03', TEXT: 'Sample BU Textiles' }, { CODE: 'BU04', TEXT: 'Sample BU Logistics' }
];
export const BANKS: LookupItem[] = [
  { CODE: 'BANK01', TEXT: 'Sample Bank A' }, { CODE: 'BANK02', TEXT: 'Sample Bank B' }, { CODE: 'BANK03', TEXT: 'Sample Bank C' },
  { CODE: 'BANK04', TEXT: 'Sample Bank D' }, { CODE: 'BANK05', TEXT: 'Sample Bank E' }
];
export const CURRENCIES: LookupItem[] = [
  { CODE: 'INR', TEXT: 'Indian Rupee' }, { CODE: 'USD', TEXT: 'US Dollar' }, { CODE: 'EUR', TEXT: 'Euro' }, { CODE: 'GBP', TEXT: 'British Pound' }
];
export const textOf = (items: LookupItem[], code: string | undefined): string => items.find(i => i.CODE === code)?.TEXT ?? '';
export const codeAndText = (items: LookupItem[], code: string | undefined): string => (code ? `${code} - ${textOf(items, code)}`.replace(/ - $/, '') : '');

export interface MoLookups { companies: LookupItem[]; units: LookupItem[]; banks: LookupItem[]; currencies: LookupItem[] }
export const moLookups = (): MoLookups => ({ companies: COMPANIES, units: BUSINESS_UNITS, banks: BANKS, currencies: CURRENCIES });

/** "USD/INR" from a row's two currencies. */
export const pairOf = (r: Row): string => (r.currency1 && r.currency2 ? `${r.currency1}/${r.currency2}` : '');
