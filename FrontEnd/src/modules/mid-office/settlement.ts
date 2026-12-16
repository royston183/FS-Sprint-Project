// Forward settlement rules of ZFS_ST_M031 (EXECUTE_OPERATION), shared by MO005 (operations) and MO006 (linked deals).
// Pure functions on rows: the browser's input checks, the server's re-check and the sample-data history use the same code.
import { formatAmount } from '@/lib/fields/parse';
import type { Row } from '@/lib/grid/types';

export type Operation = 'UTIL' | 'CANC' | 'ROLL';
export const OPERATION_LABEL: Record<Operation, string> = { UTIL: 'Premature Settlement', CANC: 'Premature Cash Settlement', ROLL: 'Rollover' };
/** The history tab (and its header total) each operation writes: ZFS_TRMT007, 008 and 010 on SAP. */
export const OPERATION_TAB: Record<Operation, string> = { UTIL: 'utilisations', CANC: 'cancellations', ROLL: 'rollovers' };
export const OPERATION_TOTAL: Record<Operation, string> = { UTIL: 'utilised', CANC: 'cancelled', ROLL: 'rolled' };

const num = (v: string | undefined): number => { const n = Number(v ?? ''); return Number.isFinite(n) ? n : 0; };
const round2 = (n: number): number => Math.round(n * 100) / 100;
const fixed2 = (n: number): string => round2(n).toFixed(2);

/** Settled so far: utilised + cancelled + rolled over. */
export const processedOf = (h: Row): number => num(h.utilised) + num(h.cancelled) + num(h.rolled);
/** Available = max(0, |amount 1| − processed). */
export const availableOf = (h: Row): number => Math.max(0, round2(Math.abs(num(h.amount1)) - processedOf(h)));
/** CONSUMED when nothing is left, PARTIAL once anything was settled, else OPEN. */
export function stateOf(h: Row): 'OPEN' | 'PARTIAL' | 'CONSUMED' {
  if (availableOf(h) <= 0.005) return 'CONSUMED';
  return processedOf(h) > 0 ? 'PARTIAL' : 'OPEN';
}
export const stateTone = (h: Row): 'green' | 'amber' | 'red' => (stateOf(h) === 'OPEN' ? 'green' : stateOf(h) === 'PARTIAL' ? 'amber' : 'red');

/** The opposite-currency amount: amount × rate when currency 1 leads, else amount ÷ rate. */
function oppositeOf(h: Row, amount: number, rate: number): number {
  const leads = !h.leadCurrency || h.leadCurrency === h.currency1;
  return leads ? amount * rate : rate ? amount / rate : 0;
}
/**
 * Gain / loss in currency 2: (original opposite − dealt opposite) × direction (+1 Buy, −1 Sell), sign reversed for
 * cancellation and rollover. The original opposite uses the forward rate, the dealt one the all-in rate entered.
 */
export function gainLossOf(op: Operation, h: Row, amount: number, allInRate: number): number {
  const direction = h.buySell === 'S' ? -1 : 1;
  const gain = (oppositeOf(h, amount, num(h.forwardRate)) - oppositeOf(h, amount, allInRate)) * direction;
  return round2(op === 'UTIL' ? gain : -gain);
}

/** The rules of an operation's inputs against the stored forward (field → message), with SAP's message texts. */
export function checkOperation(op: Operation, h: Row, v: Row): Record<string, string> {
  const problems: Record<string, string> = {};
  const amount = num(v.amount), available = availableOf(h);
  if (!(amount > 0)) problems.amount = 'Enter an amount greater than zero.';
  else if (amount > available + 0.005) {
    problems.amount = `${OPERATION_LABEL[op]} amount ${formatAmount(fixed2(amount))} exceeds the current available balance ${formatAmount(fixed2(available))} ${h.currency1 ?? ''}.`.trim();
  }
  if (op === 'ROLL' && h.product !== '40A') problems.amount = 'Rollover is permitted only for product type 40A.';
  if (op !== 'ROLL' && !(num(v.spotRate) > 0)) problems.spotRate = 'Enter a valid spot rate.';
  if (!(num(v.allInRate) > 0)) problems.allInRate = 'Enter a valid all-in rate.';
  if (op === 'CANC') {
    if (!(num(v.nettingSpot) > 0)) problems.nettingSpot = 'Enter a valid netting spot rate.';
    if (!(num(v.nettingAllIn) > 0)) problems.nettingAllIn = 'Enter a valid netting all-in rate.';
  }
  if (v.actionDate && ((h.tradeDate && v.actionDate < h.tradeDate) || (h.valueDate && v.actionDate > h.valueDate))) {
    problems.actionDate = 'Action date must be between trade date and maturity date.';
  }
  if (op === 'ROLL' && v.newMaturity && v.actionDate && v.newMaturity <= v.actionDate) problems.newMaturity = 'New maturity must be after the rollover date.';
  return problems;
}

/** The forward's changed header fields after an operation: its running total and TRMT006 = 05 (Deal Consumed). */
export function applyOperation(op: Operation, h: Row, v: Row): Row {
  const field = OPERATION_TOTAL[op];
  return { [field]: fixed2(num(h[field]) + num(v.amount)), settlementStatus: '05' };
}

/** The history row an operation adds (sample data only: SAP writes ZFS_TRMT007/008/010 itself). */
export function historyRow(op: Operation, h: Row, rows: Row[], v: Row, user: string): Row {
  const seq = String(rows.reduce((m, r) => Math.max(m, num(r.seq)), 0) + 1);
  const amount = num(v.amount);
  const row: Row = {
    companyCode: h.companyCode ?? '', dealNumber: h.dealNumber ?? '', seq, actionDate: v.actionDate ?? '', amount: fixed2(amount),
    currency1: h.currency1 ?? '', allInRate: v.allInRate ?? '', gainLoss: fixed2(gainLossOf(op, h, amount, num(v.allInRate))),
    currency2: h.currency2 ?? '', settlementDeal: '', createdBy: user
  };
  if (op !== 'ROLL') row.spotRate = v.spotRate ?? '';
  if (op === 'CANC') Object.assign(row, { nettingSpot: v.nettingSpot ?? '', nettingAllIn: v.nettingAllIn ?? '' });
  if (op === 'ROLL') row.newMaturity = v.newMaturity ?? '';
  return row;
}
