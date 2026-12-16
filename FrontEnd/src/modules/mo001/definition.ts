// MO001 Send Request to 360T (SAP ZFS_ST_M003 "Request Panel"): confirmed hedge requests (status 02) sent to 360T (→ 05).
// Sample data until the Mid Office OData service exists (APPLICATION.md Open question 2); the 360T call is a stub in SAP.
import { col } from '@/lib/grid/grid';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import type { FieldDef } from '@/lib/fields/types';
import type { ObjectModuleDef } from '@/modules/types';
import { BUSINESS_UNITS, BUY_SELL, buySellText, codeAndText, COMPANIES, DEAL_STATUSES, dealStatusText, dealStatusTone, MO_SERVICE_KEY, moLookups, type MoLookups } from '../mid-office/lookups';

const hedgeId: FieldDef<MoLookups> = { field: 'hedgeId', label: 'Hedge ID', type: 'code', max: 10, key: true, mono: true };
const status: FieldDef<MoLookups> = { field: 'status', label: 'Status', type: 'select', options: DEAL_STATUSES, statusTone: r => dealStatusTone(r.status) };
const companyCode: FieldDef<MoLookups> = { field: 'companyCode', label: 'Company Code', type: 'suggest', lookup: lk => lk.companies, valueHelp: true, max: 4 };
const businessUnit: FieldDef<MoLookups> = { field: 'businessUnit', label: 'Business Unit', type: 'suggest', lookup: lk => lk.units, valueHelp: true, max: 10 };
const bookingDate: FieldDef<MoLookups> = { field: 'bookingDate', label: 'Booking Date', type: 'date' };
const valueDate: FieldDef<MoLookups> = { field: 'valueDate', label: 'Value Date', type: 'date' };
const amount1: FieldDef<MoLookups> = { field: 'amount1', label: 'Amount', type: 'amount', currencyField: 'currency1', precision: 15 };
const currency1: FieldDef<MoLookups> = { field: 'currency1', label: 'Currency 1', type: 'suggest', lookup: lk => lk.currencies, valueHelp: true, max: 3 };
const currency2: FieldDef<MoLookups> = { field: 'currency2', label: 'Currency 2', type: 'suggest', lookup: lk => lk.currencies, valueHelp: true, max: 3 };
const buySell: FieldDef<MoLookups> = { field: 'buySell', label: 'Buy / Sell', type: 'select', options: BUY_SELL };
const createdBy: FieldDef<MoLookups> = { field: 'createdBy', label: 'Created By', type: 'text', max: 12 };
const updatedBy: FieldDef<MoLookups> = { field: 'updatedBy', label: 'Updated By', type: 'text', max: 12 };

export const mo001: ObjectModuleDef<MoLookups> = {
  kind: 'object', id: 'mo001', title: 'Send Request to 360T', noun: ['Hedge request', 'Hedge requests'], serviceKey: MO_SERVICE_KEY, storageKey: 'fxs-mo001',
  // About 12 read-only fields, no tabs of items: a pop-up.
  opens: { create: 'popup', open: 'popup' },
  canCreate: false, canEdit: false, canDelete: false,
  list: {
    entity: 'requests', keys: ['hedgeId'],
    columns: [
      col('hedgeId', 'Hedge ID', { code: true }),
      col('status', 'Status', { text: r => dealStatusText(r.status), statusTone: r => dealStatusTone(r.status) }),
      col('companyCode', 'Company Code', { text: r => codeAndText(COMPANIES, r.companyCode) }),
      col('businessUnit', 'Business Unit', { text: r => codeAndText(BUSINESS_UNITS, r.businessUnit) }),
      col('bookingDate', 'Booking Date', { text: r => formatDate(r.bookingDate) }), col('valueDate', 'Value Date', { text: r => formatDate(r.valueDate) }),
      col('amount1', 'Amount', { text: r => formatAmount(r.amount1), align: 'right' }), col('currency1', 'Currency 1'), col('currency2', 'Currency 2'),
      col('buySell', 'Buy / Sell', { text: r => buySellText(r.buySell) }), col('createdBy', 'Created By'), col('updatedBy', 'Updated By')
    ],
    fields: [hedgeId, status, companyCode, businessUnit, bookingDate, valueDate, amount1, currency1, currency2, buySell, createdBy, updatedBy],
    search: ['hedgeId'], filters: ['companyCode', 'businessUnit', 'bookingDate', 'valueDate', 'currency1', 'status'],
    sort: ['hedgeId', 'bookingDate', 'valueDate', 'amount1'],
    // SAP lists status 02 only, sorted by value date then hedge ID.
    defaultSort: { field: 'valueDate', dir: 1 }, defaultValues: { status: ['02'] }, pageSizes: [50, 100, 200], layouts: {}
  },
  header: [hedgeId, status, companyCode, businessUnit],
  tabs: [
    { kind: 'fields', id: 'request', label: 'Request', groups: [
      { title: 'Deal terms', columns: 2, fields: [bookingDate, valueDate, buySell, amount1, currency1, currency2] },
      { title: 'Audit', columns: 2, fields: [createdBy, updatedBy] }
    ] }
  ],
  actions: [{
    id: 'send360t', label: 'Send to 360T', sapAction: 'SendTo360T',
    confirm: 'Send this hedge request to 360T? Its status changes to 05 Sent to 360T.',
    when: h => h.status === '02', mock: h => ({ ...h, status: '05', updatedBy: 'MO_SAMPLE' })
  }],
  lookups: moLookups
};
