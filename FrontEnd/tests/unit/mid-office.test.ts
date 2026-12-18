import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkFilter, distinct, hedgesFor, inScope, inTab, matchesFilter, MO_ACTIONS, MO_MISSING, MO_SEND, MO_TABS, moStatusText, moTone,
  screenOf, sendBlocker, valueDatePassed, type MoHedge
} from '@/fx/hedge/mid-office-rules';
import { markAsSent, readHedges, toHedge } from '@/fx/sap/mid-office-sap';

// SAP is answered by a stand-in: no relay, no SAP account, nothing leaves the test.
const sap = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('@core/sap/client', async original => ({ ...(await original<typeof import('@core/sap/client')>()), sapRequest: sap.request }));
vi.mock('@core/sap/config', async original => ({ ...(await original<typeof import('@core/sap/config')>()), sapServiceOf: (_config: unknown, key: string) => ({ key }) }));
vi.mock('@/lib/client/sap-account', async original => ({
  ...(await original<typeof import('@/lib/client/sap-account')>()),
  buildConfig: () => ({}), sapSettings: () => ({}), sapConnection: () => null
}));

const hedge = (over: Partial<MoHedge>): MoHedge => ({
  id: '0000000100', status: '02', statusText: '', bu: 'TEST-BU', bukrs: '9990', bookingDate: '2026-12-01', valueDate: '2027-01-15',
  currency1: 'USD', currency2: 'INR', buySell: 'BUY', amount: '1000000.00', spotRate: '84.1', swapRate: '', fwdRate: '', rfha: '',
  partner: '', partnerName: 'Test Bank', remark: '', createdBy: 'TESTER', createdOn: '2026-12-01', createdAt: '10:00:00',
  changedBy: '', changedOn: '', changedAt: '', ...over
});

describe('ZFS_ST_360TSet rows as Mid Office hedges', () => {
  it('maps a row, its dates, times, status text and trimmed values', () => {
    const h = toHedge({
      ZhedgeId: '0000000101', Zstatus: '09', Zbu: 'TEST-BU', Zbukrs: '9990', ZbookingDate: `/Date(${Date.parse('2026-12-10T00:00:00Z')})/`,
      ZvalueDate: '/Date(1799020800000)/', Zamount: '2500000.00', Zcurrency1: 'USD', Zcurrency2: 'INR', ZspotRate: '84.25',
      ZbuySell: 'sell', Zrfha: ' 100000123 ', ZswapRate: '0.12', ZfwdRate: '84.37', Zbp: 'BP-TEST', ZbpName: 'Test Bank',
      Zremark: '', Zcruser: 'TESTER', Zdcrdat: null, Ztcrtim: 'PT09H42M10S', Zupuser: 'TESTER2', Zdupdat: null, Ztuptim: 'PT00H05M00S'
    });
    expect(h).toMatchObject({
      id: '0000000101', status: '09', statusText: 'MT300 Recieved From Bank', bookingDate: '2026-12-10', buySell: 'SELL',
      rfha: '100000123', fwdRate: '84.37', partnerName: 'Test Bank', createdOn: '', createdAt: '09:42:10', changedAt: '00:05:00'
    });
  });

  it('names a status SAP does not list instead of hiding it', () => {
    expect(moStatusText('04')).toBe('Status 04');
    expect(moStatusText('')).toBe('No status');
    expect(moTone('10')).toBe('green');
    expect(moTone('12')).toBe('red');
    expect(moTone('05')).toBe('amber');
  });
});

describe('the selection of each SAP program', () => {
  const rows = [
    hedge({ id: 'A', status: '02', valueDate: '2027-02-01' }),
    hedge({ id: 'B', status: '02', valueDate: '2027-01-01' }),
    hedge({ id: 'C', status: '07', rfha: '100000020' }),
    hedge({ id: 'D', status: '09', rfha: '100000003' }),
    hedge({ id: 'E', status: '09', rfha: '' }),
    hedge({ id: 'F', status: '14', rfha: '100000030' }),
    hedge({ id: 'G', status: '15', rfha: '100000040' }),
    hedge({ id: 'H', status: '01' })
  ];

  it('MO001 lists status 02 by value date, MO002 statuses 07 to 12 with a deal, MO003 status 14', () => {
    expect(hedgesFor('MO001', rows).map(h => h.id)).toEqual(['B', 'A']);
    expect(hedgesFor('MO002', rows).map(h => h.id)).toEqual(['D', 'C']);
    expect(hedgesFor('MO003', rows).map(h => h.id)).toEqual(['F']);
  });

  it('the MO Monitor lists every hedge with a deal number, in any status', () => {
    expect(hedgesFor('MO004', rows).map(h => h.id)).toEqual(['D', 'C', 'F', 'G']);
    expect(inScope('MO004', rows[7])).toBe(false);
  });

  it('names the screen that works on a hedge now', () => {
    expect(screenOf(rows[0])).toBe('MO001');
    expect(screenOf(rows[2])).toBe('MO002');
    expect(screenOf(rows[4])).toBeNull();
    expect(screenOf(rows[5])).toBe('MO003');
    expect(screenOf(rows[6])).toBeNull();
  });

  it('splits the lists into status tabs', () => {
    const correction = MO_TABS.MO002.find(t => t.id === 'correction')!;
    expect(inTab(correction.statuses, hedge({ status: '12' }))).toBe(true);
    expect(inTab(correction.statuses, hedge({ status: '10' }))).toBe(false);
    expect(inTab(null, hedge({ status: '10' }))).toBe(true);
    const monitored = MO_TABS.MO004.flatMap(t => t.statuses ?? []);
    expect(new Set(monitored).size).toBe(monitored.length);
  });
});

describe('filters', () => {
  const h = hedge({ id: '0000000200', rfha: '100000050', bu: 'TEST-BU', currency1: 'EUR', currency2: 'INR', bookingDate: '2026-12-05', valueDate: '2027-03-31' });

  it('searches across hedge, deal, business unit, counterparty and currency', () => {
    expect(matchesFilter(h, { search: '100000050' })).toBe(true);
    expect(matchesFilter(h, { search: 'test bank' })).toBe(true);
    expect(matchesFilter(h, { search: 'GBP' })).toBe(false);
  });

  it('matches a currency in either leg and dates within their range', () => {
    expect(matchesFilter(h, { currency: 'INR' })).toBe(true);
    expect(matchesFilter(h, { currency: 'USD' })).toBe(false);
    expect(matchesFilter(h, { bookingFrom: '2026-12-01', bookingTo: '2026-12-05' })).toBe(true);
    expect(matchesFilter(h, { valueTo: '2027-03-30' })).toBe(false);
    expect(matchesFilter(hedge({ valueDate: '' }), { valueFrom: '2027-01-01' })).toBe(false);
  });

  it('refuses a from date after its to date', () => {
    expect(checkFilter({ bookingFrom: '2026-12-10', bookingTo: '2026-12-01' })).toContain('Booking Date');
    expect(checkFilter({ valueFrom: '2027-01-10', valueTo: '2027-01-01' })).toContain('Value Date');
    expect(checkFilter({ valueFrom: '2027-01-01', valueTo: '2027-01-01' })).toBe('');
  });

  it('offers each value once, sorted, and flags a passed value date', () => {
    expect(distinct([h, hedge({ currency1: 'USD', currency2: 'INR' })], r => [r.currency1, r.currency2])).toEqual(['EUR', 'INR', 'USD']);
    expect(valueDatePassed(hedge({ valueDate: '2026-12-16' }), '2026-12-17')).toBe(true);
    expect(valueDatePassed(hedge({ valueDate: '2026-12-17' }), '2026-12-17')).toBe(false);
  });
});

describe('SAP actions and missing sources', () => {
  it('names the missing SAP operation for each unavailable action; MO001 has its own Send to 360T (Test)', () => {
    expect(MO_ACTIONS.MO001).toEqual([]);
    expect(MO_ACTIONS.MO004).toEqual([]);
    for (const a of [...MO_ACTIONS.MO002, ...MO_ACTIONS.MO003]) expect(a.reason).toContain('Missing:');
    expect(MO_MISSING.MO005.needed.length).toBeGreaterThan(0);
    expect(MO_MISSING.MO006.needed.length).toBeGreaterThan(0);
  });

  it('keeps Send to 360T (Test) switched off until the SAP write is approved, and says nothing goes to 360T', () => {
    expect(MO_SEND).toMatchObject({ label: 'Send to 360T (Test)', service: 'ZFS_ST_MO_SEND_SRV', writeApproved: true });
    expect(MO_SEND.note).toContain('Nothing is transmitted to 360T.');
  });

  it('sends only a selected request in status 02 without a deal number, as ZFS_ST_M003 does', () => {
    expect(sendBlocker(null)).toBe('Select a request first.');
    expect(sendBlocker(hedge({ id: 'A', status: '05' }))).toContain('not in status 02');
    expect(sendBlocker(hedge({ id: 'A', rfha: '100000020' }))).toContain('already has deal 100000020');
    expect(sendBlocker(hedge({ id: 'A' }))).toBe('');
  });
});

describe('marking a hedge as sent in SAP (MarkAsSent)', () => {
  beforeEach(() => sap.request.mockReset());
  const answer = (d: unknown) => ({ status: 200, text: JSON.stringify({ d }) });

  it('posts MarkAsSent with the hedge ID to ZFS_ST_MO_SEND_SRV (fx-mo-send) and returns the saved status', async () => {
    sap.request.mockResolvedValue(answer({ ZhedgeId: '0000000101', Zstatus: '05', Zupuser: 'TESTER' }));
    await expect(markAsSent('0000000101')).resolves.toEqual({ id: '0000000101', status: '05' });
    expect(sap.request).toHaveBeenCalledTimes(1);
    expect(sap.request.mock.calls[0][2]).toEqual({ key: 'fx-mo-send' });
    expect(sap.request.mock.calls[0][3]).toEqual({ method: 'POST', path: 'MarkAsSent?HedgeId=%270000000101%27', accept: 'application/json' });
  });

  it('also reads the row from a results list or a MarkAsSent wrapper', async () => {
    sap.request.mockResolvedValue(answer({ results: [{ ZhedgeId: '0000000101', Zstatus: '05' }] }));
    await expect(markAsSent('0000000101')).resolves.toEqual({ id: '0000000101', status: '05' });
    sap.request.mockResolvedValue(answer({ MarkAsSent: { ZhedgeId: '0000000101', Zstatus: '05' } }));
    await expect(markAsSent('0000000101')).resolves.toEqual({ id: '0000000101', status: '05' });
  });

  it('fails unless SAP returns the same hedge ID with status 05', async () => {
    sap.request.mockResolvedValue(answer({ ZhedgeId: '0000000101', Zstatus: '02' }));
    await expect(markAsSent('0000000101')).rejects.toThrow('SAP did not confirm status 05');
    sap.request.mockResolvedValue(answer({ ZhedgeId: '0000000102', Zstatus: '05' }));
    await expect(markAsSent('0000000101')).rejects.toThrow('SAP did not confirm status 05');
    sap.request.mockResolvedValue(answer({}));
    await expect(markAsSent('0000000101')).rejects.toThrow('SAP did not confirm status 05');
    sap.request.mockResolvedValue({ status: 200, text: '<html>Logon</html>' });
    await expect(markAsSent('0000000101')).rejects.toThrow('was not JSON');
  });

  it("passes SAP's refusal on, such as a hedge that changed or has a deal", async () => {
    sap.request.mockResolvedValue({ status: 400, text: JSON.stringify({ error: { message: { value: 'Request changed or already has a deal; refresh and review' } } }) });
    await expect(markAsSent('0000000101')).rejects.toThrow('Hedge 0000000101 was not marked as sent. Request changed or already has a deal; refresh and review');
  });

  it('calls SAP only with a valid hedge ID', async () => {
    for (const id of ['', '00000001011', "01'", '01 02']) await expect(markAsSent(id)).rejects.toThrow('valid Hedge ID');
    expect(sap.request).not.toHaveBeenCalled();
  });
});

describe('reading the hedges from SAP', () => {
  beforeEach(() => sap.request.mockReset());

  it('reads every row of ZFS_ST_360TSet (fx-mid-office) as JSON and drops rows without a hedge ID', async () => {
    sap.request.mockResolvedValue({ status: 200, text: JSON.stringify({ d: { results: [{ ZhedgeId: '0000000300', Zstatus: '02' }, { ZhedgeId: '' }] } }) });
    const rows = await readHedges();
    expect(rows.map(r => r.id)).toEqual(['0000000300']);
    expect(sap.request.mock.calls[0][2]).toEqual({ key: 'fx-mid-office' });
    expect(sap.request.mock.calls[0][3]).toMatchObject({ path: 'ZFS_ST_360TSet', query: '%24format=json' });
  });

  it("passes SAP's error message on", async () => {
    sap.request.mockResolvedValue({ status: 500, text: JSON.stringify({ error: { message: { value: 'Runtime error in the service' } } }) });
    await expect(readHedges()).rejects.toThrow('Mid Office hedges could not be read from SAP. Runtime error in the service');
  });

  it('names the HTTP status when SAP answers an error page', async () => {
    sap.request.mockResolvedValue({ status: 503, text: '<html>Service unavailable</html>' });
    await expect(readHedges()).rejects.toThrow('SAP returned HTTP 503.');
  });

  it('refuses an answer that is not JSON or has no rows', async () => {
    sap.request.mockResolvedValue({ status: 200, text: '<html>Logon</html>' });
    await expect(readHedges()).rejects.toThrow('the answer was not JSON');
    sap.request.mockResolvedValue({ status: 200, text: JSON.stringify({ d: {} }) });
    await expect(readHedges()).rejects.toThrow('the answer had no rows');
  });

  it('passes a failed relay call on', async () => {
    sap.request.mockRejectedValue(new Error('The SAP relay could not be reached.'));
    await expect(readHedges()).rejects.toThrow('The SAP relay could not be reached.');
  });
});
