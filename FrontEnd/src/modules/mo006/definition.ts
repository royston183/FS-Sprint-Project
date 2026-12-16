// MO006 Forward Settlement Confirmation (SAP ZFS_ST_M007): Mid Office approves (→ 06) or rejects (→ 07, history deleted)
// the consumption MO005 recorded (05 Deal Consumed), with the settlement and netting deals linked to the forward. Sample
// data until the Mid Office OData service exists (APPLICATION.md Open question 2).
import { col } from '@/lib/grid/grid';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import type { FieldDef } from '@/lib/fields/types';
import type { ObjectModuleDef } from '@/modules/types';
import {
  approvalOf, approvalTone, BUY_SELL, buySellText, codeAndText, COMPANIES, MO_SERVICE_KEY, moLookups, OPERATIONS, pairOf, SETTLEMENT_STATUSES, type MoLookups
} from '../mid-office/lookups';
import { availableOf, processedOf } from '../mid-office/settlement';

const settlementText = (code: string | undefined): string => SETTLEMENT_STATUSES.find(s => s.value === code)?.label.slice(3) ?? (code ?? '');
const operationText = (code: string | undefined): string => OPERATIONS.find(o => o.value === code)?.label ?? (code ?? '');

const dealNumber: FieldDef<MoLookups> = { field: 'dealNumber', label: 'Deal Number', type: 'code', max: 13, key: true, mono: true, transaction: { companyField: 'companyCode' } };
const companyCode: FieldDef<MoLookups> = { field: 'companyCode', label: 'Company Code', type: 'suggest', key: true, lookup: lk => lk.companies, valueHelp: true, max: 4 };
const settlementStatus: FieldDef<MoLookups> = { field: 'settlementStatus', label: 'Settlement Status', type: 'select', options: SETTLEMENT_STATUSES };
const approval: FieldDef<MoLookups> = { field: 'approval', label: 'Approval', type: 'display', computed: r => approvalOf(r.settlementStatus), statusTone: r => approvalTone(r.settlementStatus) };
const buySell: FieldDef<MoLookups> = { field: 'buySell', label: 'Buy / Sell', type: 'select', options: BUY_SELL };
const tradeDate: FieldDef<MoLookups> = { field: 'tradeDate', label: 'Trade Date', type: 'date' };
const valueDate: FieldDef<MoLookups> = { field: 'valueDate', label: 'Maturity Date', type: 'date' };
const counterparty: FieldDef<MoLookups> = { field: 'counterparty', label: 'Counterparty', type: 'suggest', lookup: lk => lk.banks, valueHelp: true, max: 10 };
const cpName: FieldDef<MoLookups> = { field: 'cpName', label: 'Counterparty Name', type: 'text', max: 40 };
const forwardRate: FieldDef<MoLookups> = { field: 'forwardRate', label: 'Forward Rate', type: 'decimal', scale: 5, precision: 12 };
const currency1: FieldDef<MoLookups> = { field: 'currency1', label: 'Currency 1', type: 'suggest', lookup: lk => lk.currencies, valueHelp: true, max: 3 };
const currency2: FieldDef<MoLookups> = { field: 'currency2', label: 'Currency 2', type: 'suggest', lookup: lk => lk.currencies, valueHelp: true, max: 3 };
const amount1: FieldDef<MoLookups> = { field: 'amount1', label: 'Amount 1', type: 'amount', currencyField: 'currency1', precision: 15 };
const amount2: FieldDef<MoLookups> = { field: 'amount2', label: 'Amount 2', type: 'amount', currencyField: 'currency2', precision: 15 };
const consumed: FieldDef<MoLookups> = { field: 'consumed', label: 'Consumed', type: 'display', computed: r => `${formatAmount(processedOf(r).toFixed(2))} ${r.currency1 ?? ''}`.trim() };
const available: FieldDef<MoLookups> = { field: 'available', label: 'Available', type: 'display', computed: r => `${formatAmount(availableOf(r).toFixed(2))} ${r.currency1 ?? ''}`.trim() };
const reason: FieldDef<MoLookups> = { field: 'reason', label: 'Rejection Reason', type: 'textarea', max: 255, formSize: 'full' };
// Stored consumption totals (kept so Available stays right; MO005 maintains them).
const total = (field: string, label: string): FieldDef<MoLookups> => ({ field, label, type: 'amount', currencyField: 'currency1', precision: 15 });

const LINKED_GRID: FieldDef<MoLookups>[] = [
  { field: 'companyCode', label: 'Company Code', type: 'code', max: 4 },
  { field: 'dealNumber', label: 'Deal Number', type: 'code', max: 13 },
  { field: 'seq', label: 'No.', type: 'integer', max: 4 },
  { field: 'operation', label: 'Operation', type: 'select', options: OPERATIONS },
  { field: 'settlementDeal', label: 'Settlement Deal', type: 'code', max: 13, transaction: { companyField: 'companyCode' } },
  { field: 'nettingDeal', label: 'Netting Deal', type: 'code', max: 13, transaction: { companyField: 'companyCode' } },
  { field: 'actionDate', label: 'Action Date', type: 'date' },
  { field: 'amount', label: 'Amount', type: 'amount', currencyField: 'currency1', precision: 15 }, currency1,
  { field: 'gainLoss', label: 'Gain / Loss', type: 'amount', currencyField: 'currency2', precision: 15 }, currency2,
  { field: 'linkStatus', label: 'Status', type: 'select', options: SETTLEMENT_STATUSES }
];

export const mo006: ObjectModuleDef<MoLookups> = {
  kind: 'object', id: 'mo006', title: 'Forward Settlement Confirmation', noun: ['Settlement', 'Settlements'], serviceKey: MO_SERVICE_KEY, storageKey: 'fxs-mo006',
  // About 20 fields plus the linked-deals items tab: a page.
  opens: { create: 'page', open: 'page' },
  canCreate: false, canEdit: false, canDelete: false,
  list: {
    entity: 'settlements', keys: ['companyCode', 'dealNumber'],
    columns: [
      col('companyCode', 'Company Code', { text: r => codeAndText(COMPANIES, r.companyCode) }),
      col('dealNumber', 'Deal Number', { code: true, transaction: { companyField: 'companyCode' } }),
      col('pair', 'Currency Pair', { text: r => pairOf(r) }), col('buySell', 'Buy / Sell', { text: r => buySellText(r.buySell) }),
      col('amount1', 'Amount 1', { text: r => formatAmount(r.amount1), align: 'right' }), col('currency1', 'Currency'),
      col('consumed', 'Consumed', { text: r => formatAmount(processedOf(r).toFixed(2)), align: 'right', sort: r => processedOf(r) }),
      col('valueDate', 'Maturity Date', { text: r => formatDate(r.valueDate) }), col('cpName', 'Counterparty'),
      col('settlementStatus', 'Settlement Status', { text: r => settlementText(r.settlementStatus) }),
      col('approval', 'Approval', { text: r => approvalOf(r.settlementStatus), statusTone: r => approvalTone(r.settlementStatus) })
    ],
    fields: [companyCode, dealNumber, buySell, amount1, currency1, valueDate, counterparty, cpName, settlementStatus],
    search: ['dealNumber', 'cpName'], filters: ['companyCode', 'settlementStatus', 'currency1', 'valueDate', 'counterparty'],
    sort: ['dealNumber', 'valueDate', 'amount1'],
    // SAP's worklist: consumptions awaiting approval (05).
    defaultSort: { field: 'valueDate', dir: 1 }, defaultValues: { settlementStatus: ['05'] }, pageSizes: [50, 100, 200], layouts: {}
  },
  header: [dealNumber, companyCode, settlementStatus, approval],
  subtitle: h => [pairOf(h), buySellText(h.buySell), h.cpName].filter(Boolean).join(' · '),
  tabs: [
    { kind: 'fields', id: 'forward', label: 'Forward', groups: [
      { title: 'Deal', columns: 2, fields: [buySell, tradeDate, valueDate, forwardRate, counterparty, cpName] },
      { title: 'Amounts', columns: 2, fields: [amount1, currency1, amount2, currency2] },
      { title: 'Consumption', columns: 2, fields: [total('utilised', 'Settled (Premature)'), total('cancelled', 'Cash Settled'), total('rolled', 'Rolled Over'), consumed, available, reason] }
    ] },
    {
      kind: 'items', id: 'linked', label: 'Linked Deals', table: 'linked', keys: ['companyCode', 'dealNumber', 'seq'], grid: LINKED_GRID,
      columns: [
        col('seq', 'No.'), col('operation', 'Operation', { text: r => operationText(r.operation) }),
        col('settlementDeal', 'Settlement Deal', { code: true, transaction: { companyField: 'companyCode' } }),
        col('nettingDeal', 'Netting Deal', { code: true, transaction: { companyField: 'companyCode' } }),
        col('actionDate', 'Action Date', { text: r => formatDate(r.actionDate) }),
        col('amount', 'Amount', { text: r => formatAmount(r.amount), align: 'right' }), col('currency1', 'Currency'),
        col('gainLoss', 'Gain / Loss', { text: r => formatAmount(r.gainLoss), align: 'right' }), col('currency2', 'Currency'),
        col('linkStatus', 'Status', { text: r => (r.linkStatus ? settlementText(r.linkStatus) : 'Awaiting approval'), statusTone: r => (r.linkStatus ? 'green' : 'amber') })
      ]
    }
  ],
  actions: [
    {
      id: 'approve', label: 'Approve', sapAction: 'ApproveConsumption',
      confirm: 'Approve this consumption and its linked deals? The settlement status changes to 06 Consumption Approved.',
      when: h => h.settlementStatus === '05',
      apply: () => ({ settlementStatus: '06', reason: '' }),
      applyItems: (_h, items) => ({ linked: (items.linked ?? []).map(r => ({ ...r, linkStatus: '06' })) })
    },
    {
      id: 'reject', label: 'Reject', sapAction: 'RejectConsumption', danger: true,
      // As in ZFS_ST_M007: a rejection deletes the operation history, so the balance returns to the forward.
      confirm: 'Reject this consumption? The settlement status changes to 07 Consumption Rejected and its operation history is deleted.',
      when: h => h.settlementStatus === '05',
      inputs: [{ field: 'reason', label: 'Reason *', type: 'textarea', required: true, max: 255, formSize: 'full' }],
      apply: (_h, v) => ({ settlementStatus: '07', reason: v.reason ?? '', utilised: '0.00', cancelled: '0.00', rolled: '0.00' }),
      applyItems: () => ({ linked: [] })
    }
  ],
  lookups: moLookups
};
