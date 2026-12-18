import { describe, expect, it } from 'vitest';
import {
  amountByCurrency, bankSettlement, centsText, daysBetween, FORWARD_STATUS_TEXT, groupRows, STATUS_ORDER, isOpenForward, isOpenRequest, maturityKey, maturityLadder,
  netOpenPosition, normBank, settlementWindow, toCents, toForward
} from '@/fx/sap/forwards-sap';

const day = (iso: string) => `/Date(${Date.parse(`${iso}T00:00:00Z`)})/`;
const row = (fields: Record<string, unknown>) => toForward({
  ZhedgeId: '1000000001', Zstatus: '10', Zrfha: '40000001', Zbu: 'STE-CA', Zbukrs: '9990', Zamount: '2000000', Zcurrency1: 'USD', Zcurrency2: 'SGD',
  ZbuySell: 'BUY', ZvalueDate: day('2027-01-15'), ZbookingDate: day('2026-12-01'), Zbp: '400000000', ...fields
});

describe('hedge requests and forwards of ZFS_ST_SRV', () => {
  it('maps a ZFS_ST_360TSet row with the status text of ZFS_ST_T002', () => {
    expect(row({})).toMatchObject({
      id: '1000000001', status: '10', statusText: 'Deal Confirmed', deal: '40000001', bu: 'STE-CA', valueDate: '2027-01-15', bookingDate: '2026-12-01',
      amount: '2000000', buySell: 'BUY', bank: '400000000', bankName: ''
    });
    expect(row({ ZbuySell: 'sell' }).buySell).toBe('SELL');
    expect(row({ Zstatus: '99' }).statusText).toBe('Status 99');
    expect(Object.keys(FORWARD_STATUS_TEXT)).toHaveLength(15);
  });

  it('calls a forward open when its deal number is filled and the deal is not terminated', () => {
    expect(isOpenForward(row({}))).toBe(true);
    expect(isOpenForward(row({ Zstatus: '16' }))).toBe(true);
    expect(isOpenForward(row({ Zrfha: '' }))).toBe(false);
    expect(isOpenForward(row({ Zstatus: '14' }))).toBe(false);
    expect(isOpenForward(row({ Zstatus: '15' }))).toBe(false);
  });

  it('calls a hedge request open while it has no deal and is on its way to one', () => {
    for (const status of ['01', '02', '05', '06']) expect(isOpenRequest(row({ Zrfha: '', Zstatus: status }))).toBe(true);
    expect(isOpenRequest(row({ Zrfha: '', Zstatus: '03' }))).toBe(false);
    expect(isOpenRequest(row({ Zrfha: '', Zstatus: '14' }))).toBe(false);
    expect(isOpenRequest(row({ Zstatus: '05' }))).toBe(false);
  });

  it('counts the days between two calendar days, negative when the value date has passed', () => {
    expect(daysBetween('2026-12-17', '2026-12-27')).toBe(10);
    expect(daysBetween('2026-12-17', '2026-12-12')).toBe(-5);
    expect(daysBetween('2026-12-17', '2026-12-17')).toBe(0);
    expect(daysBetween('2026-12-17', '')).toBeNull();
  });

  it('adds the amounts per currency and never across currencies', () => {
    const totals = amountByCurrency([row({}), row({ Zamount: '500000.50' }), row({ Zcurrency1: 'JPY', Zamount: '90000000' }), row({ Zamount: '' })]);
    expect(totals).toEqual([
      { currency: 'USD', total: '2500000.50', count: 2 },
      { currency: 'JPY', total: '90000000.00', count: 1 }
    ]);
  });

  it("puts a value date in the dashboard's maturity range, counted from the key date", () => {
    const key = (valueDate: string) => maturityKey('2026-12-17', valueDate);
    expect(key('2026-12-16')).toBe('past');
    expect(key('2026-12-17')).toBe('0-30');
    expect(key('2027-01-16')).toBe('0-30');
    expect(key('2027-01-17')).toBe('31-90');
    expect(key('2027-03-17')).toBe('31-90');
    expect(key('2027-03-18')).toBe('91-180');
    expect(key('2027-06-15')).toBe('91-180');
    expect(key('2027-06-16')).toBe('181+');
    expect(key('')).toBe('none');
  });

  it('builds the maturity ladder with every range, the amounts per currency and no empty "No value date"', () => {
    const rows = [
      row({ ZvalueDate: day('2026-12-10') }),
      row({ ZvalueDate: day('2026-12-20'), Zcurrency1: 'JPY', Zamount: '1000' }),
      row({ ZvalueDate: day('2027-12-20'), Zamount: '300' })
    ];
    const ladder = maturityLadder(rows, '2026-12-17');
    expect(ladder.map(s => [s.key, s.count])).toEqual([['past', 1], ['0-30', 1], ['31-90', 0], ['91-180', 0], ['181+', 1]]);
    expect(ladder[1].amounts).toEqual([{ currency: 'JPY', total: '1000.00', count: 1 }]);
    expect(maturityLadder([row({ ZvalueDate: null })], '2026-12-17').at(-1)).toMatchObject({ key: 'none', count: 1 });
  });

  it('keeps the bank number without its leading zeros so ZFS_ST_T001 and the bank list match', () => {
    expect(normBank('0400000000')).toBe('400000000');
    expect(normBank('400000000')).toBe('400000000');
    expect(normBank('')).toBe('');
    expect(row({ Zbp: '0400000000' }).bank).toBe('400000000');
  });

  it('counts amounts in cents and writes them back with two decimals, also when negative', () => {
    expect(toCents('1234.5')).toBe(123450);
    expect(toCents('90000000')).toBe(9000000000);
    expect(toCents('')).toBeNull();
    expect(toCents('-5')).toBeNull();
    expect(centsText(123450)).toBe('1234.50');
    expect(centsText(-5)).toBe('-0.05');
    expect(centsText(-50000000)).toBe('-500000.00');
  });

  it("puts a value date in Bankwise Settlement's window, counted from the key date", () => {
    const key = (valueDate: string) => settlementWindow('2026-12-17', valueDate);
    expect(key('2026-12-16')).toBe('past');
    expect(key('2026-12-17')).toBe('week');
    expect(key('2026-12-24')).toBe('week');
    expect(key('2026-12-25')).toBe('month');
    expect(key('2027-01-16')).toBe('month');
    expect(key('2027-01-17')).toBe('later');
    expect(key('')).toBe('none');
  });

  it('settles the open forwards per bank, most deals first, with the amount per currency', () => {
    const rows = [
      row({ Zbp: '0400000000', ZvalueDate: day('2026-12-20') }),
      row({ Zbp: '400000000', Zstatus: '11', ZvalueDate: day('2026-12-10'), Zamount: '1000.50' }),
      row({ Zbp: '400000002', ZvalueDate: day('2027-03-01'), Zcurrency1: 'JPY', Zamount: '900' })
    ];
    const [first, second] = bankSettlement(rows, '2026-12-17');
    expect(first).toMatchObject({ bank: '400000000', count: 2, confirmed: 1, toCorrect: 1, windows: { past: 1, week: 1, month: 0, later: 0, none: 0 } });
    expect(first.amounts).toEqual([{ currency: 'USD', total: '2001000.50', count: 2 }]);
    expect(second).toMatchObject({ bank: '400000002', count: 1, windows: { later: 1 } });
    expect(bankSettlement([row({ Zbp: '' })], '2026-12-17')[0].name).toBe('No bank');
  });

  it('gives the net open position per currency: bought minus sold, never across currencies', () => {
    const rows = [
      row({ Zamount: '2000000' }),
      row({ ZbuySell: 'SELL', Zamount: '500000.25' }),
      row({ Zcurrency1: 'EUR', ZbuySell: 'SELL', Zamount: '3000000' }),
      row({ Zcurrency1: 'JPY', ZbuySell: 'SELL', Zamount: '100' }),
      row({ Zcurrency1: 'JPY', Zamount: '100' })
    ];
    expect(netOpenPosition(rows)).toEqual([
      { currency: 'EUR', buyCount: 0, sellCount: 1, buy: '0.00', sell: '3000000.00', net: '-3000000.00', side: 'Short' },
      { currency: 'USD', buyCount: 1, sellCount: 1, buy: '2000000.00', sell: '500000.25', net: '1499999.75', side: 'Long' },
      { currency: 'JPY', buyCount: 1, sellCount: 1, buy: '100.00', sell: '100.00', net: '0.00', side: 'Flat' }
    ]);
    expect(netOpenPosition([])).toEqual([]);
  });

  it('groups rows in the given order, then by count', () => {
    const rows = [row({ Zstatus: '10' }), row({ Zstatus: '07' }), row({ Zstatus: '10' }), row({ Zstatus: '09' })];
    const slices = groupRows(rows, r => r.status, key => FORWARD_STATUS_TEXT[key], STATUS_ORDER);
    expect(slices.map(s => [s.key, s.count])).toEqual([['07', 1], ['09', 1], ['10', 2]]);
    const byBank = groupRows(rows, r => r.status, key => key);
    expect(byBank[0]).toMatchObject({ key: '10', count: 2 });
  });
});
