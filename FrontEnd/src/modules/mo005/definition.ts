// MO005 Forward Settlement (SAP ZFS_ST_M031): a 40A forward's premature settlement, premature cash settlement and rollover,
// each checked against the available balance and dates, its gain / loss worked out and its history row added; the forward
// goes to 05 Deal Consumed for MO006 to approve. Sample data until the Mid Office OData service exists (Open question 2).
import { col } from '@/lib/grid/grid';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import type { FieldDef } from '@/lib/fields/types';
import type { Column } from '@/lib/grid/types';
import type { ObjectAction, ObjectModuleDef } from '@/modules/types';
import { BUY_SELL, buySellText, codeAndText, COMPANIES, MO_SERVICE_KEY, moLookups, pairOf, SETTLEMENT_STATUSES, TRANSACTION_TYPES, type MoLookups } from '../mid-office/lookups';
import { applyOperation, availableOf, checkOperation, historyRow, OPERATION_LABEL, OPERATION_TAB, stateOf, stateTone, type Operation } from '../mid-office/settlement';

const settlementTone = (code: string | undefined): 'green' | 'amber' | 'red' => (code === '07' ? 'red' : code === '06' || code === '17' ? 'green' : 'amber');
const settlementText = (code: string | undefined): string => SETTLEMENT_STATUSES.find(s => s.value === code)?.label.slice(3) ?? (code ? code : 'Not settled');

const dealNumber: FieldDef<MoLookups> = { field: 'dealNumber', label: 'Deal Number', type: 'code', max: 13, key: true, mono: true, transaction: { companyField: 'companyCode' } };
const companyCode: FieldDef<MoLookups> = { field: 'companyCode', label: 'Company Code', type: 'suggest', key: true, lookup: lk => lk.companies, valueHelp: true, max: 4 };
const settlementStatus: FieldDef<MoLookups> = {
  field: 'settlementStatus', label: 'Settlement Status', type: 'select', options: SETTLEMENT_STATUSES,
  shown: r => settlementText(r.settlementStatus), statusTone: r => settlementTone(r.settlementStatus)
};
const state: FieldDef<MoLookups> = { field: 'state', label: 'Balance', type: 'display', computed: r => stateOf(r), statusTone: stateTone };
const product: FieldDef<MoLookups> = { field: 'product', label: 'Product Type', type: 'code', max: 3 };
const transType: FieldDef<MoLookups> = { field: 'transType', label: 'Transaction Type', type: 'select', options: TRANSACTION_TYPES };
const buySell: FieldDef<MoLookups> = { field: 'buySell', label: 'Buy / Sell', type: 'select', options: BUY_SELL };
const tradeDate: FieldDef<MoLookups> = { field: 'tradeDate', label: 'Trade Date', type: 'date' };
const valueDate: FieldDef<MoLookups> = { field: 'valueDate', label: 'Maturity Date', type: 'date' };
const counterparty: FieldDef<MoLookups> = { field: 'counterparty', label: 'Counterparty', type: 'suggest', lookup: lk => lk.banks, valueHelp: true, max: 10 };
const cpName: FieldDef<MoLookups> = { field: 'cpName', label: 'Counterparty Name', type: 'text', max: 40 };
const rateField = (field: string, label: string): FieldDef<MoLookups> => ({ field, label, type: 'decimal', scale: 5, precision: 12 });
const spotRate = rateField('spotRate', 'Spot Rate'), swapPoints = rateField('swapPoints', 'Swap Points'), forwardRate = rateField('forwardRate', 'Forward Rate');
const leadCurrency: FieldDef<MoLookups> = { field: 'leadCurrency', label: 'Leading Currency', type: 'suggest', lookup: lk => lk.currencies, valueHelp: true, max: 3 };
const currency1: FieldDef<MoLookups> = { field: 'currency1', label: 'Currency 1', type: 'suggest', lookup: lk => lk.currencies, valueHelp: true, max: 3 };
const currency2: FieldDef<MoLookups> = { field: 'currency2', label: 'Currency 2', type: 'suggest', lookup: lk => lk.currencies, valueHelp: true, max: 3 };
const amountField = (field: string, label: string, currencyField = 'currency1'): FieldDef<MoLookups> => ({ field, label, type: 'amount', currencyField, precision: 15 });
const amount1 = amountField('amount1', 'Amount 1'), amount2 = amountField('amount2', 'Amount 2', 'currency2');
const utilised = amountField('utilised', 'Settled (Premature)'), cancelled = amountField('cancelled', 'Cash Settled'), rolled = amountField('rolled', 'Rolled Over');
const available: FieldDef<MoLookups> = { field: 'available', label: 'Available', type: 'display', computed: r => `${formatAmount(availableOf(r).toFixed(2))} ${r.currency1 ?? ''}`.trim() };
const reason: FieldDef<MoLookups> = { field: 'reason', label: 'Rejection Reason', type: 'textarea', max: 255, formSize: 'full' };

// The history tabs (ZFS_TRMT007 premature settlement, 008 cash settlement, 010 rollover), read-only: only actions add rows.
const historyGrid = (op: Operation): FieldDef<MoLookups>[] => [
  { field: 'companyCode', label: 'Company Code', type: 'code', max: 4 },
  { field: 'dealNumber', label: 'Deal Number', type: 'code', max: 13 },
  { field: 'seq', label: 'No.', type: 'integer', max: 4 },
  { field: 'actionDate', label: op === 'ROLL' ? 'Rollover Date' : 'Settlement Date', type: 'date' },
  amountField('amount', 'Amount'), currency1,
  ...(op === 'ROLL' ? [] : [rateField('spotRate', 'Spot Rate')]),
  rateField('allInRate', 'All-in Rate'),
  ...(op === 'CANC' ? [rateField('nettingSpot', 'Netting Spot Rate'), rateField('nettingAllIn', 'Netting All-in Rate')] : []),
  ...(op === 'ROLL' ? [{ field: 'newMaturity', label: 'New Maturity', type: 'date' } as FieldDef<MoLookups>] : []),
  amountField('gainLoss', 'Gain / Loss', 'currency2'), currency2,
  { field: 'settlementDeal', label: 'Settlement Deal', type: 'code', max: 13, transaction: { companyField: 'companyCode' } },
  { field: 'createdBy', label: 'Created By', type: 'text', max: 12 }
];
const historyColumns = (op: Operation): Column[] => [
  col('seq', 'No.'), col('actionDate', op === 'ROLL' ? 'Rollover Date' : 'Settlement Date', { text: r => formatDate(r.actionDate) }),
  col('amount', 'Amount', { text: r => formatAmount(r.amount), align: 'right' }), col('currency1', 'Currency'),
  ...(op === 'ROLL' ? [] : [col('spotRate', 'Spot Rate', { align: 'right' })]), col('allInRate', 'All-in Rate', { align: 'right' }),
  ...(op === 'CANC' ? [col('nettingSpot', 'Netting Spot', { align: 'right' }), col('nettingAllIn', 'Netting All-in', { align: 'right' })] : []),
  ...(op === 'ROLL' ? [col('newMaturity', 'New Maturity', { text: r => formatDate(r.newMaturity) })] : []),
  col('gainLoss', 'Gain / Loss', { text: r => formatAmount(r.gainLoss), align: 'right' }), col('currency2', 'Currency'),
  col('settlementDeal', 'Settlement Deal', { code: true, transaction: { companyField: 'companyCode' } }), col('createdBy', 'Created By')
];
const historyTab = (op: Operation, label: string) =>
  ({ kind: 'items' as const, id: OPERATION_TAB[op], label, table: OPERATION_TAB[op], keys: ['companyCode', 'dealNumber', 'seq'], grid: historyGrid(op), columns: historyColumns(op) });

// The inputs of each operation (SAP's pop-up), checked by checkOperation in the form and again on the server.
const rateInput = (field: string, label: string): FieldDef => ({ field, label, type: 'decimal', scale: 5, precision: 12, required: true });
const INPUTS: Record<Operation, FieldDef[]> = {
  UTIL: [
    { field: 'actionDate', label: 'Settlement Date *', type: 'date', required: true }, { field: 'amount', label: 'Amount *', type: 'amount', precision: 15, required: true },
    rateInput('spotRate', 'Spot Rate *'), rateInput('allInRate', 'All-in Rate *')
  ],
  CANC: [
    { field: 'actionDate', label: 'Settlement Date *', type: 'date', required: true }, { field: 'amount', label: 'Amount *', type: 'amount', precision: 15, required: true },
    rateInput('spotRate', 'Spot Rate *'), rateInput('allInRate', 'All-in Rate *'), rateInput('nettingSpot', 'Netting Spot Rate *'), rateInput('nettingAllIn', 'Netting All-in Rate *')
  ],
  ROLL: [
    { field: 'actionDate', label: 'Rollover Date *', type: 'date', required: true }, { field: 'amount', label: 'Amount *', type: 'amount', precision: 15, required: true },
    rateInput('allInRate', 'All-in Rate *'), { field: 'newMaturity', label: 'New Maturity *', type: 'date', required: true }
  ]
};
const SAP_ACTION: Record<Operation, string> = { UTIL: 'PrematureSettlement', CANC: 'PrematureCashSettlement', ROLL: 'Rollover' };
const operation = (op: Operation, id: string): ObjectAction => ({
  id, label: OPERATION_LABEL[op], sapAction: SAP_ACTION[op],
  confirm: `${OPERATION_LABEL[op]}: the amount is taken from the available balance and the forward goes to 05 Deal Consumed for approval.`,
  when: h => availableOf(h) > 0.005 && h.settlementStatus !== '17' && (op !== 'ROLL' || h.product === '40A'),
  inputs: INPUTS[op],
  check: (h, v) => checkOperation(op, h, v),
  apply: (h, v) => applyOperation(op, h, v),
  applyItems: (h, items, v, user) => {
    const rows = items[OPERATION_TAB[op]] ?? [];
    return { [OPERATION_TAB[op]]: [...rows, historyRow(op, h, rows, v, user || 'MO_SAMPLE')] };
  }
});

export const mo005: ObjectModuleDef<MoLookups> = {
  kind: 'object', id: 'mo005', title: 'Forward Settlement', noun: ['Forward', 'Forwards'], serviceKey: MO_SERVICE_KEY, storageKey: 'fxs-mo005',
  // About 25 fields in four groups plus three history tabs: a page.
  opens: { create: 'page', open: 'page' },
  canCreate: false, canEdit: false, canDelete: false,
  list: {
    entity: 'forwards', keys: ['companyCode', 'dealNumber'],
    columns: [
      col('companyCode', 'Company Code', { text: r => codeAndText(COMPANIES, r.companyCode) }),
      col('dealNumber', 'Deal Number', { code: true, transaction: { companyField: 'companyCode' } }),
      col('transType', 'Transaction Type', { code: true }), col('pair', 'Currency Pair', { text: r => pairOf(r) }),
      col('buySell', 'Buy / Sell', { text: r => buySellText(r.buySell) }),
      col('amount1', 'Amount 1', { text: r => formatAmount(r.amount1), align: 'right' }), col('currency1', 'Currency'),
      col('available', 'Available', { text: r => formatAmount(availableOf(r).toFixed(2)), align: 'right', sort: r => availableOf(r) }),
      col('state', 'Balance', { text: r => stateOf(r), statusTone: stateTone }),
      col('forwardRate', 'Forward Rate', { align: 'right' }), col('tradeDate', 'Trade Date', { text: r => formatDate(r.tradeDate) }),
      col('valueDate', 'Maturity Date', { text: r => formatDate(r.valueDate) }), col('cpName', 'Counterparty'),
      col('settlementStatus', 'Settlement Status', { text: r => settlementText(r.settlementStatus), statusTone: r => settlementTone(r.settlementStatus) })
    ],
    fields: [companyCode, dealNumber, transType, buySell, amount1, currency1, forwardRate, tradeDate, valueDate, counterparty, cpName, settlementStatus],
    search: ['dealNumber', 'cpName'], filters: ['companyCode', 'transType', 'currency1', 'valueDate', 'counterparty', 'settlementStatus'],
    sort: ['dealNumber', 'tradeDate', 'valueDate', 'amount1'],
    defaultSort: { field: 'valueDate', dir: 1 }, pageSizes: [50, 100, 200], layouts: {}
  },
  header: [dealNumber, companyCode, settlementStatus, state],
  subtitle: h => [pairOf(h), buySellText(h.buySell), h.cpName].filter(Boolean).join(' · '),
  tabs: [
    { kind: 'fields', id: 'forward', label: 'Forward', groups: [
      { title: 'Deal', columns: 2, fields: [product, transType, buySell, tradeDate, valueDate, counterparty, cpName] },
      { title: 'Rates', columns: 2, fields: [spotRate, swapPoints, forwardRate, leadCurrency] },
      { title: 'Amounts', columns: 2, fields: [amount1, currency1, amount2, currency2] },
      { title: 'Settlement', columns: 2, fields: [utilised, cancelled, rolled, available, reason] }
    ] },
    historyTab('UTIL', 'Premature Settlements'),
    historyTab('CANC', 'Cash Settlements'),
    historyTab('ROLL', 'Rollovers')
  ],
  actions: [operation('UTIL', 'settle'), operation('CANC', 'cashSettle'), operation('ROLL', 'rollover')],
  lookups: moLookups
};
