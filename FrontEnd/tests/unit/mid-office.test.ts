import { beforeEach, describe, expect, it, vi } from 'vitest';
import { serviceUrl } from '@core/sap/odata';
import {
  checkFilter, distinct, hedgesFor, inScope, inTab, matchesFilter, MO_ACTIONS, MO_MISSING, MO_TABS, moStatusText, moTone,
  screenOf, send360tBlocker, send360tProblem, SEND_360T_NOT_EXPOSED, SEND_360T_WRITE_APPROVED, SEND_360T_WRITE_OFF,
  valueDatePassed, type MoHedge
} from '@/fx/hedge/mid-office-rules';
import { MARK_AS_SENT_OPERATION, markAsSent, markAsSentSupportOf, readHedges, readMarkAsSentSupport, toHedge } from '@/fx/sap/mid-office-sap';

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
    expect(MO_MISSING.BO005.program).toBe('ZFS_ST_M010');
    expect(MO_MISSING.BO005.needed.length).toBeGreaterThan(0);
  });
});

describe('reading the hedges from SAP', () => {
  // Braces: a returned mock would be run by the test runner as the clean-up of the test, and throw its rejection.
  beforeEach(() => { sap.request.mockReset(); });

  it('reads every row of ZFS_ST_360TSet as JSON and drops rows without a hedge ID', async () => {
    sap.request.mockResolvedValue({ status: 200, text: JSON.stringify({ d: { results: [{ ZhedgeId: '0000000300', Zstatus: '02' }, { ZhedgeId: '' }] } }) });
    const rows = await readHedges();
    expect(rows.map(r => r.id)).toEqual(['0000000300']);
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

describe('Send to 360T (Test): who may be sent and when the button is enabled', () => {
  const ok = hedge({ id: '0000000101' });
  const state = { approved: true, exposed: true, metadataError: '', selected: ok, pending: false };

  it('the SAP write is off until it is approved', () => {
    expect(SEND_360T_WRITE_APPROVED).toBe(false);
    expect(send360tBlocker({ ...state, approved: false })).toBe(SEND_360T_WRITE_OFF);
  });

  it('mirrors the checks of the SAP handler for one hedge', () => {
    expect(send360tProblem(ok)).toBe('');
    expect(send360tProblem(hedge({ status: '05' }))).toContain('not in status 02');
    expect(send360tProblem(hedge({ rfha: '100000001' }))).toContain('already has deal number');
    expect(send360tProblem(hedge({ bukrs: '' }))).toContain('no company code');
    expect(send360tProblem(hedge({ amount: '0.00' }))).toContain('no trade value');
    expect(send360tProblem(hedge({ currency2: 'USD' }))).toContain('two different currencies');
    expect(send360tProblem(hedge({ buySell: '' }))).toContain('neither BUY nor SELL');
    expect(send360tProblem(hedge({ valueDate: '' }))).toContain('value date');
  });

  it('is enabled only for one eligible selected hedge, with HedgeId in $metadata and no request pending', () => {
    expect(send360tBlocker(state)).toBe('');
    expect(send360tBlocker({ ...state, pending: true })).toContain('Sending');
    expect(send360tBlocker({ ...state, exposed: null })).toContain('Checking the $metadata');
    expect(send360tBlocker({ ...state, exposed: false })).toBe(SEND_360T_NOT_EXPOSED);
    expect(send360tBlocker({ ...state, metadataError: 'The $metadata of ZFS_ST_SRV could not be read.' })).toContain('could not be read');
    expect(send360tBlocker({ ...state, selected: null })).toBe('Select one hedge to send.');
    expect(send360tBlocker({ ...state, selected: hedge({ rfha: '100000001' }) })).toContain('already has deal number');
  });
});

describe('Send to 360T (Test): the SAP request', () => {
  beforeEach(() => { sap.request.mockReset(); });
  const fi = (inner: string) => `<EntityContainer Name="ZFS_ST_SRV_Entities">${inner}<FunctionImport Name="Other" m:HttpMethod="GET"><Parameter Name="HedgeId" Type="Edm.String" Mode="In"/></FunctionImport></EntityContainer>`;

  it('reads MarkAsSent and its HedgeId parameter from $metadata', () => {
    expect(markAsSentSupportOf(fi('<FunctionImport Name="MarkAsSent" ReturnType="ZFS_ST_SRV.ZFS_ST_360T" EntitySet="ZFS_ST_360TSet" m:HttpMethod="POST"><Parameter Name="HedgeId" Type="Edm.String" Mode="In" MaxLength="10"/></FunctionImport>')))
      .toEqual({ operation: true, hedgeId: true, maxLength: '10' });
    // Without parameters: another function import's HedgeId does not count.
    expect(markAsSentSupportOf(fi('<FunctionImport Name="MarkAsSent" ReturnType="ZFS_ST_SRV.ZFS_ST_360T" m:HttpMethod="POST"/>')))
      .toEqual({ operation: true, hedgeId: false, maxLength: '' });
    // The old function import of ZFS_ST_BU_REQ_SRV is not MarkAsSent.
    expect(markAsSentSupportOf(fi('<FunctionImport Name="SendTo360t" m:HttpMethod="POST"><Parameter Name="HedgeId" Type="Edm.String" Mode="In"/></FunctionImport>')))
      .toEqual({ operation: false, hedgeId: false, maxLength: '' });
    expect(markAsSentSupportOf(fi(''))).toEqual({ operation: false, hedgeId: false, maxLength: '' });
  });

  it('reads the $metadata of ZFS_ST_SRV (fx-mid-office) with a GET', async () => {
    sap.request.mockResolvedValue({ status: 200, text: fi('') });
    await expect(readMarkAsSentSupport()).resolves.toEqual({ operation: false, hedgeId: false, maxLength: '' });
    expect(sap.request.mock.calls[0][2]).toEqual({ key: 'fx-mid-office' });
    expect(sap.request.mock.calls[0][3]).toEqual({ path: '$metadata' });
  });

  it('POSTs MarkAsSent with HedgeId to ZFS_ST_SRV and returns the hedge in status 05 with SAP’s message', async () => {
    sap.request.mockResolvedValue({
      status: 200,
      headers: new Headers({ 'sap-message': JSON.stringify({ message: 'Hedge 0000000101: status 02 to 05. Nothing was transmitted to 360T.' }) }),
      text: JSON.stringify({ d: { ZhedgeId: '0000000101', Zstatus: '05', Zbukrs: '9990' } })
    });
    const done = await markAsSent('0000000101');
    expect(done.hedge).toMatchObject({ id: '0000000101', status: '05', statusText: 'Sent to 360T' });
    expect(done.message).toContain('status 02 to 05');
    expect(sap.request).toHaveBeenCalledTimes(1);
    expect(sap.request.mock.calls[0][2]).toEqual({ key: 'fx-mid-office' });
    expect(sap.request.mock.calls[0][3]).toEqual({ method: 'POST', path: `${MARK_AS_SENT_OPERATION}?HedgeId=%270000000101%27` });
    expect(MARK_AS_SENT_OPERATION).toBe('MarkAsSent');
    // The core client keeps the parameter and adds sap-client.
    expect(serviceUrl('https://sap.test/sap/opu/odata/sap/ZFS_ST_SRV/', sap.request.mock.calls[0][3].path, undefined, '100').search)
      .toBe('?HedgeId=%270000000101%27&sap-client=100');
  });

  it("passes SAP's refusal on", async () => {
    sap.request.mockResolvedValue({ status: 400, headers: new Headers(), text: JSON.stringify({ error: { code: 'SY/530', message: { lang: 'en', value: 'No change authorization for company code 9990' } } }) });
    await expect(markAsSent('0000000101')).rejects.toThrow('SAP did not mark hedge 0000000101 as sent. No change authorization for company code 9990');
  });

  it('refuses an answer that does not show the hedge in status 05', async () => {
    sap.request.mockResolvedValue({ status: 200, headers: new Headers(), text: JSON.stringify({ d: { ZhedgeId: '0000000101', Zstatus: '02' } }) });
    await expect(markAsSent('0000000101')).rejects.toThrow('SAP did not confirm that hedge 0000000101 moved to status 05.');
    sap.request.mockResolvedValue({ status: 200, headers: new Headers(), text: JSON.stringify({ d: { ZhedgeId: '0000000102', Zstatus: '05' } }) });
    await expect(markAsSent('0000000101')).rejects.toThrow('SAP did not confirm that hedge 0000000101 moved to status 05.');
    sap.request.mockResolvedValue({ status: 204, headers: new Headers(), text: '' });
    await expect(markAsSent('0000000101')).rejects.toThrow('without JSON');
  });

  it('sends nothing for an empty or too long hedge ID', async () => {
    await expect(markAsSent(' ')).rejects.toThrow('at most 10 characters');
    await expect(markAsSent('00000001011')).rejects.toThrow('at most 10 characters');
    expect(sap.request).not.toHaveBeenCalled();
  });
});
