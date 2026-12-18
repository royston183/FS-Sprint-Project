// SAP adapter of the Reporting screens: reads the hedge requests of ZFS_ST_T001 in every status through the existing
// OData V2 service ZFS_ST_SRV (entity set ZFS_ST_360TSet) and the bank names through ZFS_ST_NEW_SRV (ZFS_BANKSet).
// READ ONLY: the Reporting screens change nothing in SAP. A request that SAP has turned into a forward deal carries its
// deal number (Zrfha); the leg amounts, product type and counterparty of the deal itself live in the treasury tables,
// which no published service exposes, so the screens show what the request holds.
import { newSapConnection, sapRequest } from '@core/sap/client';
import { sapServiceOf } from '@core/sap/config';
import { sapErrorMessage } from '@core/sap/odata';
import { buildConfig, sapConnection, sapSettings } from '@/lib/client/sap-account';
import { sapDate, sapTime } from './bu-request-sap';

export const FORWARDS_SERVICE = 'fx-forwards';
export const BANKS_SERVICE = 'fx-banks';

/** ZFS_ST_T002: the status texts of a hedge request and of the forward deal made from it. */
export const FORWARD_STATUS_TEXT: Record<string, string> = {
  '01': 'Request Created', '02': 'Request Confirmed', '03': 'Rejected', '05': 'Sent to 360T', '06': 'Sent for Deal Creation',
  '07': 'Forward Deal Created', '08': 'MT300 Sent to bank', '09': 'MT300 Recieved From Bank', '10': 'Deal Confirmed',
  '11': 'Sent For correction', '12': 'MT300 Incorrect', '13': 'MT300 Sent to bank (CNC)', '14': 'Deal Terminated',
  '15': 'Deal Termination Confirmed', '16': 'Deal Netting'
};

/** The status codes in code order (the object's own key order puts 10 to 16 before 01 to 09). */
export const STATUS_ORDER: readonly string[] = Object.keys(FORWARD_STATUS_TEXT).sort();

/** The status codes of a forward deal that has ended. */
const ENDED = new Set(['14', '15']);

export interface ForwardRequest {
  /** ZHEDGE_ID, the BU request number. */
  id: string;
  status: string;
  statusText: string;
  bu: string;
  bukrs: string;
  bookingDate: string;
  valueDate: string;
  currency1: string;
  currency2: string;
  buySell: 'BUY' | 'SELL';
  /** Trade Value as a plain number with a dot, in Currency 1. */
  amount: string;
  /** The forward deal number (ZRFHA); blank until SAP has created the deal. */
  deal: string;
  spotRate: string;
  swapRate: string;
  forwardRate: string;
  /** Business partner number of the bank (ZBP). */
  bank: string;
  bankName: string;
  remark: string;
  createdBy: string;
  createdOn: string;
  createdAt: string;
  changedOn: string;
}

type Row = Record<string, unknown>;
const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());

/** A bank partner number without its leading zeros: ZFS_ST_T001 keeps "0400000000" where the bank list has "400000000". */
export const normBank = (v: string): string => v.replace(/^0+/, '');

/** One ZFS_ST_360TSet row as a request or deal. The bank name is filled from the bank list afterwards. */
export function toForward(row: Row): ForwardRequest {
  const status = text(row.Zstatus);
  return {
    id: text(row.ZhedgeId),
    status,
    statusText: FORWARD_STATUS_TEXT[status] ?? (status ? `Status ${status}` : ''),
    bu: text(row.Zbu),
    bukrs: text(row.Zbukrs),
    bookingDate: sapDate(row.ZbookingDate),
    valueDate: sapDate(row.ZvalueDate),
    currency1: text(row.Zcurrency1),
    currency2: text(row.Zcurrency2),
    buySell: text(row.ZbuySell).toUpperCase() === 'SELL' ? 'SELL' : 'BUY',
    amount: text(row.Zamount),
    deal: text(row.Zrfha),
    spotRate: text(row.ZspotRate),
    swapRate: text(row.ZswapRate),
    forwardRate: text(row.ZfwdRate),
    bank: normBank(text(row.Zbp)),
    bankName: text(row.ZbpName),
    remark: text(row.Zremark),
    createdBy: text(row.Zcruser),
    createdOn: sapDate(row.Zdcrdat),
    createdAt: sapTime(row.Ztcrtim),
    changedOn: sapDate(row.Zdupdat)
  };
}

/** A forward is open when SAP has created its deal (deal number filled) and the deal is not terminated. */
export const isOpenForward = (r: ForwardRequest): boolean => r.deal !== '' && !ENDED.has(r.status);

/** The statuses of a hedge request on its way to a deal: created, confirmed, sent to 360T, sent for deal creation. */
export const OPEN_REQUEST_STATUSES = ['01', '02', '05', '06'] as const;

/** A hedge request is open while it waits for its deal: no deal number yet and a status on the way to one (not Rejected). */
export const isOpenRequest = (r: ForwardRequest): boolean => r.deal === '' && (OPEN_REQUEST_STATUSES as readonly string[]).includes(r.status);

const DAY = 86_400_000;
const utcDay = (iso: string) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };

/** Whole days from `from` to `to` (both YYYY-MM-DD); negative when `to` is before `from`; null when either is blank. */
export function daysBetween(from: string, to: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) return null;
  return Math.round((utcDay(to) - utcDay(from)) / DAY);
}

/** A plain amount ("1234.5") in cents (123450); null when it is not a plain number. Cents keep the sums exact. */
export function toCents(amount: string): number | null {
  if (!/^\d+(\.\d+)?$/.test(amount)) return null;
  const [whole, fraction = ''] = amount.split('.');
  return Number(whole) * 100 + Number(`${fraction}00`.slice(0, 2));
}

/** Cents as a plain amount with two decimals ("-123.40"). */
export function centsText(cents: number): string {
  const abs = Math.abs(cents);
  return `${cents < 0 ? '-' : ''}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

/** The open amount per Currency 1, never added across currencies. Amounts are summed in cents to keep decimals exact. */
export function amountByCurrency(rows: ForwardRequest[]): { currency: string; total: string; count: number }[] {
  const sums = new Map<string, { cents: number; count: number }>();
  for (const r of rows) {
    const cents = toCents(r.amount);
    if (cents === null) continue;
    const cur = sums.get(r.currency1) ?? { cents: 0, count: 0 };
    sums.set(r.currency1, { cents: cur.cents + cents, count: cur.count + 1 });
  }
  return [...sums.entries()].map(([currency, s]) => ({ currency, count: s.count, total: centsText(s.cents) }))
    .sort((a, b) => b.count - a.count || a.currency.localeCompare(b.currency));
}

/** The value date ranges of the Forward Dashboard's maturity ladder, in the order they are shown. */
export const MATURITY_BUCKETS = [
  { key: 'past', label: 'Past value date' },
  { key: '0-30', label: '0 to 30 days' },
  { key: '31-90', label: '31 to 90 days' },
  { key: '91-180', label: '91 to 180 days' },
  { key: '181+', label: 'Over 180 days' },
  { key: 'none', label: 'No value date' }
] as const;

export type MaturityKey = typeof MATURITY_BUCKETS[number]['key'];

/** The ladder range of a value date, counted from `today` (both YYYY-MM-DD). */
export function maturityKey(today: string, valueDate: string): MaturityKey {
  const days = daysBetween(today, valueDate);
  if (days === null) return 'none';
  if (days < 0) return 'past';
  if (days <= 30) return '0-30';
  if (days <= 90) return '31-90';
  if (days <= 180) return '91-180';
  return '181+';
}

export interface Slice {
  key: string;
  label: string;
  count: number;
  /** The amount of these rows per Currency 1, never added across currencies. */
  amounts: { currency: string; total: string; count: number }[];
}

/** Rows grouped by `keyOf`, in the order of `order` (then by count); a group with no rows is dropped unless `keepEmpty`. */
export function groupRows(rows: ForwardRequest[], keyOf: (r: ForwardRequest) => string, labelOf: (key: string, sample: ForwardRequest) => string, order: readonly string[] = [], keepEmpty = false): Slice[] {
  const groups = new Map<string, ForwardRequest[]>();
  for (const r of rows) groups.set(keyOf(r), [...(groups.get(keyOf(r)) ?? []), r]);
  for (const key of keepEmpty ? order : []) if (!groups.has(key)) groups.set(key, []);
  const rank = (key: string) => { const i = order.indexOf(key); return i < 0 ? order.length : i; };
  return [...groups.entries()]
    .map(([key, list]) => ({ key, label: labelOf(key, list[0]), count: list.length, amounts: amountByCurrency(list) }))
    .sort((a, b) => rank(a.key) - rank(b.key) || b.count - a.count || a.label.localeCompare(b.label));
}

/** The open forwards by value date range from `today`; the five ranges always show, "No value date" only when a row has none. */
export function maturityLadder(rows: ForwardRequest[], today: string): Slice[] {
  const order = MATURITY_BUCKETS.map(b => b.key);
  const labels = new Map<string, string>(MATURITY_BUCKETS.map(b => [b.key, b.label]));
  return groupRows(rows, r => maturityKey(today, r.valueDate), key => labels.get(key) ?? key, order, true).filter(s => s.key !== 'none' || s.count > 0);
}

/** The settlement windows of Bankwise Settlement, counted from `today` to the value date. */
export const SETTLEMENT_WINDOWS = [
  { key: 'past', label: 'Past value date' },
  { key: 'week', label: 'Next 7 days' },
  { key: 'month', label: '8 to 30 days' },
  { key: 'later', label: 'Over 30 days' }
] as const;

export type SettlementWindow = typeof SETTLEMENT_WINDOWS[number]['key'] | 'none';

export function settlementWindow(today: string, valueDate: string): SettlementWindow {
  const days = daysBetween(today, valueDate);
  if (days === null) return 'none';
  if (days < 0) return 'past';
  if (days <= 7) return 'week';
  if (days <= 30) return 'month';
  return 'later';
}

export interface BankSettlement {
  bank: string;
  name: string;
  count: number;
  /** Forwards per settlement window. */
  windows: Record<SettlementWindow, number>;
  confirmed: number;
  toCorrect: number;
  amounts: Slice['amounts'];
}

/** Status 11 Sent For correction and 12 MT300 Incorrect: the deals that need a correction. */
export const CORRECTION_STATUSES = ['11', '12'] as const;

/** The open forwards per bank: how many settle in each window, how many the bank confirmed and the amount per currency. Most deals first. */
export function bankSettlement(rows: ForwardRequest[], today: string): BankSettlement[] {
  const groups = new Map<string, ForwardRequest[]>();
  for (const r of rows) groups.set(r.bank, [...(groups.get(r.bank) ?? []), r]);
  return [...groups.entries()].map(([bank, list]) => {
    const windows: Record<SettlementWindow, number> = { past: 0, week: 0, month: 0, later: 0, none: 0 };
    for (const r of list) windows[settlementWindow(today, r.valueDate)] += 1;
    return {
      bank, name: list[0].bankName || bank || 'No bank', count: list.length, windows,
      confirmed: list.filter(r => r.status === '10').length,
      toCorrect: list.filter(r => (CORRECTION_STATUSES as readonly string[]).includes(r.status)).length,
      amounts: amountByCurrency(list)
    };
  }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export interface CurrencyPosition {
  currency: string;
  buyCount: number;
  sellCount: number;
  /** Plain amounts in this currency; net = buy minus sell (positive: long, negative: short). */
  buy: string;
  sell: string;
  net: string;
  side: 'Long' | 'Short' | 'Flat';
}

/** The net open position per Currency 1 of the open forwards: bought minus sold, never added across currencies. Largest position first. */
export function netOpenPosition(rows: ForwardRequest[]): CurrencyPosition[] {
  const sums = new Map<string, { buy: number; sell: number; buyCount: number; sellCount: number }>();
  for (const r of rows) {
    const cents = toCents(r.amount);
    if (cents === null) continue;
    const cur = sums.get(r.currency1) ?? { buy: 0, sell: 0, buyCount: 0, sellCount: 0 };
    if (r.buySell === 'SELL') { cur.sell += cents; cur.sellCount += 1; } else { cur.buy += cents; cur.buyCount += 1; }
    sums.set(r.currency1, cur);
  }
  return [...sums.entries()].map(([currency, s]) => {
    const net = s.buy - s.sell;
    return {
      currency, buyCount: s.buyCount, sellCount: s.sellCount, buy: centsText(s.buy), sell: centsText(s.sell), net: centsText(net),
      side: net > 0 ? 'Long' as const : net < 0 ? 'Short' as const : 'Flat' as const
    };
  }).sort((a, b) => Math.abs(Number(b.net)) - Math.abs(Number(a.net)) || a.currency.localeCompare(b.currency));
}

async function readSet<T>(serviceKey: string, path: string, query: Record<string, string>, what: string): Promise<T[]> {
  const cfg = buildConfig();
  const service = sapServiceOf(cfg, serviceKey);
  const conn = sapConnection() ?? newSapConnection('', '');
  const params = new URLSearchParams({ $format: 'json', ...query });
  const r = await sapRequest(sapSettings(), conn, service, { path, query: params.toString() });
  if (r.status >= 400) throw new Error(`${what} could not be read from SAP. ${sapErrorMessage(r.status, r.text)}`);
  let rows: unknown;
  try {
    rows = (JSON.parse(r.text) as { d?: { results?: unknown } }).d?.results;
  } catch {
    throw new Error(`${what} could not be read from SAP: the answer was not JSON. Check the SAP connection in Settings.`);
  }
  if (!Array.isArray(rows)) throw new Error(`${what} could not be read from SAP: the answer had no rows.`);
  return rows as T[];
}

/** Bank partner number → bank name (ZFS_BANKSet); empty when the bank list cannot be read, the screens then show the number. */
async function readBankNames(): Promise<Map<string, string>> {
  try {
    const rows = await readSet<Row>(BANKS_SERVICE, 'ZFS_BANKSet', {}, 'The bank list');
    return new Map(rows.map(r => [normBank(text(r.Zbp)), text(r.ZbpName) || text(r.ZbpText)] as const).filter(([bp, name]) => bp && name));
  } catch {
    return new Map();
  }
}

const newest = (a: ForwardRequest, b: ForwardRequest) => `${b.createdOn} ${b.createdAt} ${b.id}`.localeCompare(`${a.createdOn} ${a.createdAt} ${a.id}`);

/** Every hedge request of SAP, newest first, with the bank name. */
export async function readAllRequests(): Promise<ForwardRequest[]> {
  const [rows, banks] = await Promise.all([readSet<Row>(FORWARDS_SERVICE, 'ZFS_ST_360TSet', {}, 'The hedge requests'), readBankNames()]);
  return rows.map(toForward).map(r => ({ ...r, bankName: banks.get(r.bank) ?? r.bankName })).sort(newest);
}
