// Deterministic SAMPLE data for the Mid Office screens: the same rows on every machine (Park–Miller generator, no
// Math.random). Nothing here comes from SAP: hedge IDs, deal numbers, banks, BICs and users are made-up placeholders.
import type { Row } from '@/lib/grid/types';
import { BANKS, BUSINESS_UNITS, dealStatusText, textOf } from './lookups';
import { gainLossOf, type Operation } from './settlement';

function generator(seed: number) {
  let s = seed;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}
/** A calendar date n days after an ISO date (date arithmetic only, never "today"). */
export function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
const ymd = (iso: string) => iso.replace(/-/g, '');
const RATES: Record<string, number> = { USD: 84.2, EUR: 91.5, GBP: 106.8 };
const FOREIGN = ['USD', 'USD', 'EUR', 'GBP'];
/** Lifecycle spread of the sample hedge requests (ZFS_ST_T001 statuses). */
const STATUS_CYCLE = ['02', '02', '02', '05', '07', '07', '08', '09', '09', '10', '11', '12', '14', '14', '15', '16', '13', '10'];
export const SAMPLE_OWN_BIC = 'SAMPLEOWNCO';
export const sampleBankBic = (bank: string): string => `SAMPLEBANK${bank.slice(-1) || 'X'}`;
const hasDeal = (status: string) => Number(status) >= 7;

/** Every sample hedge request / deal (one ZFS_ST_T001 row each), from which each screen takes its own rows. */
export function hedgeSample(count = 72): Row[] {
  const next = generator(20261216);
  const rows: Row[] = [];
  for (let i = 1; i <= count; i++) {
    const status = STATUS_CYCLE[i % STATUS_CYCLE.length];
    const currency1 = FOREIGN[i % FOREIGN.length];
    const rate = RATES[currency1] + Math.floor(next() * 120) / 100;
    const amount1 = (Math.floor(next() * 90) + 10) * 10000;
    const bookingDate = addDays('2026-09-01', i * 2);
    const bank = hasDeal(status) ? BANKS[i % BANKS.length].CODE : '';
    rows.push({
      hedgeId: String(5000000000 + i), dealNumber: hasDeal(status) ? String(1000000000 + i) : '',
      companyCode: i % 4 === 0 ? '2000' : '1000', businessUnit: BUSINESS_UNITS[i % BUSINESS_UNITS.length].CODE, status,
      bookingDate, valueDate: addDays(bookingDate, 30 + (i % 6) * 30), currency1, currency2: 'INR',
      amount1: amount1.toFixed(2), amount2: (amount1 * rate).toFixed(2), rate: rate.toFixed(5), buySell: i % 3 === 0 ? 'S' : 'B',
      counterparty: bank, cpName: textOf(BANKS, bank), product: '40A',
      ownBic: hasDeal(status) ? SAMPLE_OWN_BIC : '', bankBic: bank ? sampleBankBic(bank) : '',
      createdBy: 'FO_SAMPLE', updatedBy: status === '02' ? 'FO_SAMPLE' : 'MO_SAMPLE', remarks: ''
    });
  }
  return rows;
}

/** A deal's bank reply differs from SAP's MT300 when it is marked incorrect, sent for correction, or one in four at 09. */
const differs = (r: Row) => r.status === '11' || r.status === '12' || (r.status === '09' && Number(r.hedgeId.slice(-1)) % 4 === 0);
const hasBankReply = (r: Row) => ['09', '10', '11', '12', '13', '14', '15', '16'].includes(r.status);

/** The MT300 archive of a deal (ZFS_ST_T004 = SAP, ZFS_ST_T005 = bank); version 000 is the CANC message. */
export function messagesOf(r: Row): Row[] {
  if (r.status !== '08' && !hasBankReply(r)) return [];
  const ref = `FXS${r.hedgeId.slice(-6)}`;
  const at = addDays(r.bookingDate, 2);
  const msg = (source: string, version: string, msgType: string, generatedAt: string, generatedBy: string): Row =>
    ({ hedgeId: r.hedgeId, source, version, msgType, reference: `${ref}${version}`, generatedAt, generatedBy });
  const out = [msg('SAP', '001', 'NEWT', at, 'MO_SAMPLE')];
  if (hasBankReply(r)) out.push(msg('BANK', '001', 'NEWT', addDays(at, 1), 'BANK_INBOUND'));
  if (r.status === '12') out.push(msg('SAP', '002', 'AMND', addDays(at, 2), 'MO_SAMPLE'));
  if (['13', '14', '15'].includes(r.status)) out.push(msg('SAP', '000', 'CANC', addDays(at, 20), 'BO_SAMPLE'));
  return out;
}

/** The eight compared MT300 tags of ZFS_ST_M016 compare_diff (SAP's message against the bank's). */
export function compareOf(r: Row, bankRate?: string): Row[] {
  if (!hasBankReply(r)) return [];
  const diff = bankRate === undefined ? differs(r) : bankRate !== r.rate;
  const rateBank = bankRate ?? (diff ? (Number(r.rate) + 0.05).toFixed(5) : r.rate);
  const pairs: [string, string, string, string][] = [
    ['22C', 'Common reference', `FXS${r.hedgeId.slice(-6)}`, `FXS${r.hedgeId.slice(-6)}`],
    ['30T', 'Trade date', ymd(r.bookingDate), ymd(r.bookingDate)],
    ['30V', 'Value date', ymd(r.valueDate), ymd(r.valueDate)],
    ['36', 'Exchange rate', r.rate, rateBank],
    ['82A', 'Party A', r.ownBic, r.ownBic],
    ['87A', 'Party B', r.bankBic, r.bankBic],
    ['32B', r.buySell === 'S' ? 'Currency and amount sold' : 'Currency and amount bought', `${r.currency1}${r.amount1}`, `${r.currency1}${r.amount1}`],
    ['33B', r.buySell === 'S' ? 'Currency and amount bought' : 'Currency and amount sold', `${r.currency2}${r.amount2}`, `${r.currency2}${r.amount2}`]
  ];
  return pairs.map(([tag, label, sapValue, bankValue]) => ({ hedgeId: r.hedgeId, tag, label, sapValue, bankValue, result: sapValue === bankValue ? 'MATCH' : 'DIFF' }));
}
export const compareResultOf = (rows: Row[]): string => (!rows.length ? '' : rows.some(c => c.result === 'DIFF') ? 'DIFF' : 'MATCH');

/** One MO Monitor line per deal (ZFS_ST_M016 ty_deal), with its MT300 counts and comparison. */
export function monitorRow(r: Row): Row {
  const msgs = messagesOf(r), cmp = compareOf(r);
  const sap = msgs.filter(m => m.source === 'SAP' && m.version !== '000');
  const last = sap[sap.length - 1];
  return {
    companyCode: r.companyCode, dealNumber: r.dealNumber, hedgeId: r.hedgeId, businessUnit: r.businessUnit, status: r.status,
    statusText: dealStatusText(r.status), counterparty: r.counterparty, cpName: r.cpName, pair: `${r.currency1}/${r.currency2}`,
    buySell: r.buySell === 'S' ? 'Sell' : 'Buy', currency1: r.currency1, amount1: r.amount1, bookingDate: r.bookingDate, valueDate: r.valueDate,
    sapMessages: String(sap.length), bankMessages: String(msgs.filter(m => m.source === 'BANK').length), lastVersion: last?.version ?? '',
    lastSentAt: last?.generatedAt ?? '', lastSentBy: last?.generatedBy ?? '', compareResult: compareResultOf(cmp),
    differences: String(cmp.filter(c => c.result === 'DIFF').length), canc: msgs.some(m => m.msgType === 'CANC') ? 'Yes' : ''
  };
}

/** Sample forwards (ZFS_ST_FWD_CDS, product 40A) with their settlement history (ZFS_TRMT007/008/010) and TRMT006 status. */
export function forwardSample(count = 36): { forwards: Row[]; utilisations: Row[]; cancellations: Row[]; rollovers: Row[] } {
  const next = generator(20261217);
  const forwards: Row[] = [], utilisations: Row[] = [], cancellations: Row[] = [], rollovers: Row[] = [];
  for (let i = 1; i <= count; i++) {
    const currency1 = FOREIGN[i % FOREIGN.length];
    const spot = RATES[currency1] + Math.floor(next() * 100) / 100;
    const swap = 0.4 + (i % 5) * 0.15;
    const forwardRate = spot + swap;
    const amount1 = (Math.floor(next() * 80) + 20) * 10000;
    const tradeDate = addDays('2026-07-01', i * 3);
    const valueDate = addDays(tradeDate, 120 + (i % 4) * 60);
    const bank = BANKS[i % BANKS.length].CODE;
    const h: Row = {
      companyCode: i % 4 === 0 ? '2000' : '1000', dealNumber: String(1100000000 + i), product: '40A', transType: ['400', '400', '500', '700'][i % 4],
      currency1, currency2: 'INR', tradeDate, valueDate, counterparty: bank, cpName: textOf(BANKS, bank), buySell: i % 3 === 0 ? 'S' : 'B',
      spotRate: spot.toFixed(5), swapPoints: swap.toFixed(5), forwardRate: forwardRate.toFixed(5), amount1: amount1.toFixed(2),
      amount2: (amount1 * forwardRate).toFixed(2), leadCurrency: currency1, utilised: '0.00', cancelled: '0.00', rolled: '0.00', settlementStatus: '', reason: ''
    };
    // History pattern by position: none, a partial settlement, a cash settlement, an approved rollover, a full
    // settlement sent to Back Office, a rejected consumption (its history deleted).
    const kind = i % 6;
    const add = (op: Operation, share: number, extra: Row): void => {
      const amount = Math.round(amount1 * share);
      const allIn = (forwardRate + (i % 2 ? 0.35 : -0.25)).toFixed(5);
      const row: Row = {
        companyCode: h.companyCode, dealNumber: h.dealNumber, seq: '1', actionDate: addDays(tradeDate, 45), amount: amount.toFixed(2), currency1,
        allInRate: allIn, gainLoss: gainLossOf(op, h, amount, Number(allIn)).toFixed(2), currency2: 'INR', settlementDeal: String(1200000000 + i * 10), createdBy: 'MO_SAMPLE', ...extra
      };
      if (op === 'UTIL') { utilisations.push(row); h.utilised = amount.toFixed(2); }
      if (op === 'CANC') { cancellations.push(row); h.cancelled = amount.toFixed(2); }
      if (op === 'ROLL') { rollovers.push(row); h.rolled = amount.toFixed(2); }
    };
    if (kind === 1) { add('UTIL', 0.4, { spotRate: h.spotRate }); h.settlementStatus = '05'; }
    if (kind === 2) { add('CANC', 0.5, { spotRate: h.spotRate, nettingSpot: (spot + 0.1).toFixed(5), nettingAllIn: (forwardRate + 0.1).toFixed(5) }); h.settlementStatus = '05'; }
    if (kind === 3) { add('ROLL', 0.3, { newMaturity: addDays(valueDate, 90) }); h.settlementStatus = '06'; }
    if (kind === 4) { add('UTIL', 1, { spotRate: h.spotRate }); h.settlementStatus = '17'; }
    if (kind === 5) { h.settlementStatus = '07'; h.reason = 'Sample: rate not agreed with the business unit.'; }
    forwards.push(h);
  }
  return { forwards, utilisations, cancellations, rollovers };
}

/** MO006's linked deals of a forward: every history row of MO005, one list (approved rows marked 06). */
export function linkedOf(f: Row, s: ReturnType<typeof forwardSample>): Row[] {
  const mine = (rows: Row[]) => rows.filter(r => r.companyCode === f.companyCode && r.dealNumber === f.dealNumber);
  const approved = f.settlementStatus === '06' || f.settlementStatus === '17';
  const tagged: [string, Row][] = [
    ...mine(s.utilisations).map((r): [string, Row] => ['UTIL', r]),
    ...mine(s.cancellations).map((r): [string, Row] => ['CANC', r]),
    ...mine(s.rollovers).map((r): [string, Row] => ['ROLL', r])
  ];
  return tagged.map(([operation, r], n) => ({
    companyCode: r.companyCode, dealNumber: r.dealNumber, seq: String(n + 1), operation, settlementDeal: r.settlementDeal,
    nettingDeal: operation === 'CANC' ? String(Number(r.settlementDeal) + 1) : '', actionDate: r.actionDate, amount: r.amount, currency1: r.currency1,
    gainLoss: r.gainLoss, currency2: r.currency2, linkStatus: approved ? '06' : ''
  }));
}
