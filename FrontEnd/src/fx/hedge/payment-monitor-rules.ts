// The rules of BO006 Payment Monitor: the forward deals of FwdSettleSet (OData V2 ZFS_ST_SRV) with how much of each deal
// has been used, cancelled or rolled over, and what is still open. SAP exposes no payment documents, so the screen shows
// the settlement status only. No SAP and no React here.
import type { MoTone } from './mid-office-rules';

/** One FwdSettleSet row. Amounts are plain numbers with a dot, dates YYYY-MM-DD. */
export interface Settlement {
  bukrs: string;
  /** The financial transaction (deal number) of SAP TRM. */
  rfha: string;
  tradeDate: string;
  valueDate: string;
  bank: string;
  bankName: string;
  currency1: string;
  currency2: string;
  /** Buy or Sell of Currency 1, as SAP spells it. */
  buySell: string;
  /** The deal amount in Currency 1. */
  amount: string;
  utilization: string;
  cancellation: string;
  rollover: string;
  /** Utilisation, cancellation and rollover together. */
  processed: string;
  available: string;
  /** The currency the processed and available amounts are held in. */
  leadCurrency: string;
  /** OPEN, PARTIAL or CONSUMED, as SAP derives it. */
  uiStatus: string;
}

export const SETTLEMENT_TEXT: Readonly<Record<string, string>> = { OPEN: 'Open', PARTIAL: 'Partly processed', CONSUMED: 'Fully processed' };
export const settlementText = (code: string): string => SETTLEMENT_TEXT[code] ?? (code || 'No status');

/** Green: nothing left to process; amber: partly processed; neutral: still untouched. */
export const settlementTone = (code: string): MoTone => (code === 'CONSUMED' ? 'green' : code === 'PARTIAL' ? 'amber' : 'neutral');

/** The deal's bank as the list shows it: the name SAP holds, else the partner number. */
export const settlementBank = (s: Settlement): string => s.bankName || s.bank;

export const SETTLEMENT_TABS: readonly { id: string; label: string; statuses: readonly string[] | null }[] = [
  { id: 'all', label: 'All', statuses: null },
  { id: 'open', label: 'Open', statuses: ['OPEN'] },
  { id: 'partial', label: 'Partly processed', statuses: ['PARTIAL'] },
  { id: 'consumed', label: 'Fully processed', statuses: ['CONSUMED'] }
];

export const inSettlementTab = (statuses: readonly string[] | null, s: Settlement): boolean => statuses === null || statuses.includes(s.uiStatus);

/** An amount still open after the value date: the deal has passed its date with a balance left. */
export const overdue = (s: Settlement, today: string): boolean => s.valueDate !== '' && s.valueDate < today && Number(s.available) > 0;

/** The selection of the list. Every field is optional text; dates are YYYY-MM-DD. */
export interface SettlementFilter { search?: string; bukrs?: string; bank?: string; pair?: string; valueFrom?: string; valueTo?: string }

const within = (day: string, from = '', to = '') => (!from || (day !== '' && day >= from)) && (!to || (day !== '' && day <= to));

export function matchesSettlement(s: Settlement, f: SettlementFilter): boolean {
  const q = (f.search ?? '').trim().toLowerCase();
  const text = [s.rfha, s.bukrs, settlementBank(s), s.currency1, s.currency2, settlementText(s.uiStatus)].join(' ').toLowerCase();
  return (!q || text.includes(q))
    && (!f.bukrs || s.bukrs === f.bukrs)
    && (!f.bank || settlementBank(s) === f.bank)
    && (!f.pair || `${s.currency1}/${s.currency2}` === f.pair)
    && within(s.valueDate, f.valueFrom, f.valueTo);
}

/** A problem with the selection, or '' when it can be applied. */
export function checkSettlementFilter(f: SettlementFilter): string {
  return f.valueFrom && f.valueTo && f.valueFrom > f.valueTo ? 'Value Date from must not be after Value Date to.' : '';
}

/** The distinct, sorted, non-empty values, for a filter list. */
export const distinctText = (values: readonly string[]): string[] => [...new Set(values.filter(Boolean))].sort();

/** The deals in the order of the list: value date, then deal number. */
export const sortSettlements = (rows: readonly Settlement[]): Settlement[] =>
  [...rows].sort((a, b) => a.valueDate.localeCompare(b.valueDate) || a.rfha.localeCompare(b.rfha, undefined, { numeric: true }));

/** What SAP must offer before the screen can show the payments themselves. */
export const PAYMENT_MISSING = 'SAP exposes no payment documents for these deals: no service lists the payments raised, their value date or their status. The screen shows how far each deal is settled; the payment status needs a read service over the payments first.';
