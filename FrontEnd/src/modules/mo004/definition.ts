// MO004 MO Monitor (SAP ZFS_ST_M016): every forward deal with its lifecycle status, MT300 counts and the SAP-against-bank
// comparison. SAP's tabs (all deals, MT300 sent, received, differences, cancellations) are the selection's Status and
// Comparison fields here; a line opens the deal in Forward Deal Confirmation (MO002). Sample data until the Mid Office
// OData service exists (APPLICATION.md Open question 2).
import type { ReportColumn } from '@/lib/report/types';
import type { ReportModuleDef } from '@/modules/types';
import { COMPARE_RESULTS, DEAL_STATUSES, dealStatusTone, MO_SERVICE_KEY, moLookups, type MoLookups } from '../mid-office/lookups';

const columns: ReportColumn[] = [
  { id: 'companyCode', label: 'Company Code', type: 'code' },
  { id: 'dealNumber', label: 'Deal Number', type: 'code', transaction: { companyField: 'companyCode' } },
  { id: 'hedgeId', label: 'Hedge ID', type: 'code' },
  { id: 'businessUnit', label: 'Business Unit', type: 'code' },
  { id: 'status', label: 'Status', type: 'code', textField: 'statusText', statusTone: r => dealStatusTone(r.status) },
  { id: 'counterparty', label: 'Counterparty', type: 'code', textField: 'cpName' },
  { id: 'pair', label: 'Currency Pair', type: 'text' },
  { id: 'buySell', label: 'Buy / Sell', type: 'text' },
  { id: 'amount1', label: 'Leading Amount', type: 'amount', currencyField: 'currency1' },
  { id: 'currency1', label: 'Currency', type: 'code' },
  { id: 'bookingDate', label: 'Trade Date', type: 'date' },
  { id: 'valueDate', label: 'Value Date', type: 'date' },
  { id: 'sapMessages', label: 'MT300 Sent', type: 'integer' },
  { id: 'bankMessages', label: 'MT300 Received', type: 'integer' },
  { id: 'lastVersion', label: 'Last Version', type: 'code' },
  { id: 'lastSentAt', label: 'Last Sent On', type: 'date' },
  { id: 'lastSentBy', label: 'Last Sent By', type: 'text' },
  {
    id: 'compareResult', label: 'Comparison', type: 'text',
    statusTone: r => (r.compareResult === 'DIFF' ? 'red' : r.compareResult === 'MATCH' ? 'green' : 'amber')
  },
  { id: 'differences', label: 'Differences', type: 'integer' },
  { id: 'canc', label: 'Cancellation Sent', type: 'text' }
];

export const mo004: ReportModuleDef<MoLookups> = {
  kind: 'report', id: 'mo004', title: 'MO Monitor', serviceKey: MO_SERVICE_KEY, storageKey: 'fxs-mo004',
  // A line opens its deal page (MO002); a subtotal breakdown is a quick look: a pop-up.
  breakdownOpens: 'popup',
  selection: [
    { field: 'companyCode', label: 'Company Code', type: 'suggest', lookup: lk => lk.companies, valueHelp: true, max: 4 },
    { field: 'status', label: 'Status', type: 'select', options: DEAL_STATUSES },
    { field: 'valueDate', label: 'Value Date', type: 'dateRange', toField: 'valueDateTo' },
    { field: 'compareResult', label: 'Comparison', type: 'select', options: COMPARE_RESULTS }
  ],
  report: {
    variant: 'lineItems', entity: 'deals', columns,
    standard: {
      columns: ['companyCode', 'dealNumber', 'hedgeId', 'status', 'counterparty', 'pair', 'buySell', 'amount1', 'currency1', 'valueDate', 'sapMessages', 'bankMessages', 'compareResult', 'differences'],
      sort: [{ col: 'valueDate', desc: false }], subtotals: [], unit: null, subtotalsOnly: false
    },
    open: 'mo002', layouts: {}, fields: ['statusText', 'cpName']
  },
  autoRun: true,
  lookups: moLookups
};
