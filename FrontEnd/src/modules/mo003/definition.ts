// MO003 Termination Confirmation (SAP ZFS_ST_M017): deals terminated by Back Office (status 14) confirmed by Mid Office
// (→ 15) or rejected (→ 10). Sample data until the Mid Office OData service exists (APPLICATION.md Open question 2).
import { col } from '@/lib/grid/grid';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import type { FieldDef } from '@/lib/fields/types';
import type { ObjectModuleDef } from '@/modules/types';
import { BUY_SELL, buySellText, codeAndText, COMPANIES, DEAL_STATUSES, dealStatusText, dealStatusTone, MO_SERVICE_KEY, moLookups, pairOf, type MoLookups } from '../mid-office/lookups';

const hedgeId: FieldDef<MoLookups> = { field: 'hedgeId', label: 'Hedge ID', type: 'code', max: 10, key: true, mono: true };
const dealNumber: FieldDef<MoLookups> = { field: 'dealNumber', label: 'Deal Number', type: 'code', max: 13, mono: true, transaction: { companyField: 'companyCode' } };
const status: FieldDef<MoLookups> = { field: 'status', label: 'Status', type: 'select', options: DEAL_STATUSES, statusTone: r => dealStatusTone(r.status) };
const companyCode: FieldDef<MoLookups> = { field: 'companyCode', label: 'Company Code', type: 'suggest', lookup: lk => lk.companies, valueHelp: true, max: 4 };
const bookingDate: FieldDef<MoLookups> = { field: 'bookingDate', label: 'Booking Date', type: 'date' };
const valueDate: FieldDef<MoLookups> = { field: 'valueDate', label: 'Value Date', type: 'date' };
const pair: FieldDef<MoLookups> = { field: 'pair', label: 'Currency Pair', type: 'display', computed: r => pairOf(r) };
const currency1: FieldDef<MoLookups> = { field: 'currency1', label: 'Leading Currency', type: 'suggest', lookup: lk => lk.currencies, valueHelp: true, max: 3 };
const currency2: FieldDef<MoLookups> = { field: 'currency2', label: 'Following Currency', type: 'suggest', lookup: lk => lk.currencies, valueHelp: true, max: 3 };
const amount1: FieldDef<MoLookups> = { field: 'amount1', label: 'Leading Amount', type: 'amount', currencyField: 'currency1', precision: 15 };
const amount2: FieldDef<MoLookups> = { field: 'amount2', label: 'Following Amount', type: 'amount', currencyField: 'currency2', precision: 15 };
const buySell: FieldDef<MoLookups> = { field: 'buySell', label: 'Buy / Sell', type: 'select', options: BUY_SELL };
const counterparty: FieldDef<MoLookups> = { field: 'counterparty', label: 'Counterparty', type: 'suggest', lookup: lk => lk.banks, valueHelp: true, max: 10 };
const cpName: FieldDef<MoLookups> = { field: 'cpName', label: 'Counterparty Name', type: 'text', max: 40 };
const remarks: FieldDef<MoLookups> = { field: 'remarks', label: 'Remarks', type: 'textarea', max: 255, formSize: 'full' };
const updatedBy: FieldDef<MoLookups> = { field: 'updatedBy', label: 'Updated By', type: 'text', max: 12 };

export const mo003: ObjectModuleDef<MoLookups> = {
  kind: 'object', id: 'mo003', title: 'Termination Confirmation', noun: ['Terminated deal', 'Terminated deals'], serviceKey: MO_SERVICE_KEY, storageKey: 'fxs-mo003',
  // About 14 read-only fields, no items: a pop-up, as SAP's single ALV with Confirm / Reject.
  opens: { create: 'popup', open: 'popup' },
  canCreate: false, canEdit: false, canDelete: false,
  list: {
    entity: 'terminations', keys: ['hedgeId'],
    columns: [
      col('companyCode', 'Company Code', { text: r => codeAndText(COMPANIES, r.companyCode) }),
      col('dealNumber', 'Deal Number', { code: true, transaction: { companyField: 'companyCode' } }), col('hedgeId', 'Hedge ID', { code: true }),
      col('status', 'Status', { text: r => dealStatusText(r.status), statusTone: r => dealStatusTone(r.status) }),
      col('bookingDate', 'Booking Date', { text: r => formatDate(r.bookingDate) }), col('valueDate', 'Value Date', { text: r => formatDate(r.valueDate) }),
      col('pair', 'Currency Pair', { text: r => pairOf(r) }),
      col('amount1', 'Leading Amount', { text: r => formatAmount(r.amount1), align: 'right' }), col('currency1', 'Leading Currency'),
      col('amount2', 'Following Amount', { text: r => formatAmount(r.amount2), align: 'right' }), col('currency2', 'Following Currency'),
      col('buySell', 'Buy / Sell', { text: r => buySellText(r.buySell) }), col('cpName', 'Counterparty Name'), col('counterparty', 'Counterparty', { code: true })
    ],
    fields: [hedgeId, dealNumber, status, companyCode, bookingDate, valueDate, amount1, currency1, amount2, currency2, buySell, counterparty, cpName],
    search: ['hedgeId', 'dealNumber', 'cpName'], filters: ['companyCode', 'status', 'valueDate', 'counterparty'],
    sort: ['dealNumber', 'hedgeId', 'bookingDate', 'valueDate', 'amount1'],
    // SAP lists the terminated deals awaiting confirmation (status 14).
    defaultSort: { field: 'valueDate', dir: 1 }, defaultValues: { status: ['14'] }, pageSizes: [50, 100, 200], layouts: {}
  },
  header: [dealNumber, hedgeId, status, companyCode],
  subtitle: h => [pairOf(h), buySellText(h.buySell), h.cpName].filter(Boolean).join(' · '),
  tabs: [
    { kind: 'fields', id: 'deal', label: 'Deal', groups: [
      { title: 'Deal terms', columns: 2, fields: [bookingDate, valueDate, pair, buySell] },
      { title: 'Legs', columns: 2, fields: [amount1, currency1, amount2, currency2] },
      { title: 'Counterparty', columns: 2, fields: [counterparty, cpName] },
      { title: 'Confirmation', columns: 2, fields: [updatedBy, remarks] }
    ] }
  ],
  actions: [
    {
      id: 'confirmTermination', label: 'Confirm Termination', sapAction: 'ConfirmTermination',
      confirm: 'Confirm the termination of this deal? Its status changes to 15 Deal Termination Confirmed.',
      when: h => h.status === '14', mock: h => ({ ...h, status: '15', updatedBy: 'MO_SAMPLE' })
    },
    {
      id: 'rejectTermination', label: 'Reject Termination', sapAction: 'RejectTermination', danger: true,
      // As in ZFS_ST_M017, only the status goes back: the termination posted in SAP is not reversed (Open question 4).
      confirm: 'Reject the termination? The status goes back to 10 Deal Confirmed; the termination already posted in SAP is not reversed.',
      when: h => h.status === '14',
      inputs: [{ field: 'reason', label: 'Reason *', type: 'textarea', required: true, max: 255, formSize: 'full' }],
      mock: (h, v) => ({ ...h, status: '10', remarks: v.reason ?? '', updatedBy: 'MO_SAMPLE' })
    }
  ],
  lookups: moLookups
};
