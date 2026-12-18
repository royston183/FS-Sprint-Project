import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setPlatform } from '@core/platform';
import type { MoHedge } from '@/fx/hedge/mid-office-rules';
import { Send360tBar, SEND_TEST_ONLY, SendOutcomeNote, sendHedge } from '@/fx/screens/mid-office/send-request-360t/Send360tBar';

// SAP is answered by a stand-in fetch: the real relay client runs (CSRF token fetch, then the POST), nothing leaves
// the test, and the SAP account is an obvious test value.
const RELAY = 'http://relay.test/sap/opu/odata/sap/ZFS_ST_MO_SEND_SRV/';
vi.mock('@core/sap/config', async original => ({ ...(await original<typeof import('@core/sap/config')>()), sapServiceOf: (_config: unknown, key: string) => ({ key, base: RELAY }) }));
vi.mock('@/lib/client/sap-account', async original => ({
  ...(await original<typeof import('@/lib/client/sap-account')>()),
  buildConfig: () => ({}),
  sapSettings: () => ({ client: '100', timeoutMs: 5000 }),
  sapConnection: () => ({ username: 'TESTER', authorization: 'Basic dGVzdA==', services: new Map() })
}));

// MO001's Send to 360T (Test) as first drawn: nothing is sent here (no click, no SAP call).
const hedge = (over: Partial<MoHedge>): MoHedge => ({
  id: '0000000101', status: '02', statusText: 'Request Confirmed', bu: 'TEST-BU', bukrs: '9990', bookingDate: '2026-12-01',
  valueDate: '2027-01-15', currency1: 'USD', currency2: 'INR', buySell: 'BUY', amount: '1000000.00', spotRate: '84.1', swapRate: '',
  fwdRate: '', rfha: '', partner: '', partnerName: 'Test Bank', remark: '', createdBy: 'TESTER', createdOn: '2026-12-01',
  createdAt: '10:00:00', changedBy: '', changedOn: '', changedAt: '', ...over
});
const done = () => undefined;
const button = (html: string) => /<button[^>]*>.*?Send to 360T \(Test\)<\/button>/.exec(html)?.[0] ?? '';

describe('Send to 360T (Test)', () => {
  it('stays switched off until the SAP write is approved, even with a request selected', () => {
    const html = renderToStaticMarkup(<Send360tBar selected={hedge({})} done={done} />);
    expect(button(html)).toContain('disabled=""');
    expect(html).toContain('Switched off until the screens are approved and you approve the SAP write');
    expect(html).toContain('Selected: hedge 0000000101');
  });

  it('once approved, asks for a selection and refuses a request that already has a deal', () => {
    const none = renderToStaticMarkup(<Send360tBar selected={null} done={done} writeApproved />);
    expect(button(none)).toContain('disabled=""');
    expect(none).toContain('Select a request first.');
    const withDeal = renderToStaticMarkup(<Send360tBar selected={hedge({ rfha: '100000020' })} done={done} writeApproved />);
    expect(button(withDeal)).toContain('disabled=""');
    expect(withDeal).toContain('already has deal 100000020');
  });

  it('once approved, offers the send for a confirmed request without a deal', () => {
    const html = renderToStaticMarkup(<Send360tBar selected={hedge({})} done={done} writeApproved />);
    expect(button(html)).not.toContain('disabled');
    expect(html).not.toContain('fx-action-reason');
  });
});

describe('Send to 360T (Test) against mocked SAP answers', () => {
  type Call = { url: URL; method: string; headers: Record<string, string> };
  let calls: Call[];
  const stubSap = (post: () => Response) => {
    calls = [];
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL, init?: RequestInit) => {
      const call = { url: new URL(String(input)), method: init?.method ?? 'GET', headers: (init?.headers ?? {}) as Record<string, string> };
      calls.push(call);
      if (call.headers['x-csrf-token'] === 'Fetch') return new Response('', { status: 200, headers: { 'x-csrf-token': 'test-token' } });
      return post();
    }));
  };
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

  beforeEach(() => setPlatform({ env: () => ({}), backend: () => { throw new Error('not used'); }, layouts: () => { throw new Error('not used'); } }));
  afterEach(() => vi.unstubAllGlobals());

  it('posts MarkAsSent with HedgeId through the relay after a CSRF token, then refreshes and says it was a test', async () => {
    stubSap(() => json(200, { d: { ZhedgeId: '0000000101', Zstatus: '05', Zbukrs: '9990', Zrfha: '', Zupuser: 'TESTER' } }));
    const refreshed = vi.fn();
    const outcome = await sendHedge('0000000101', refreshed);

    expect(calls.map(c => c.method)).toEqual(['GET', 'POST']);
    const post = calls[1];
    expect(post.url.pathname).toBe('/sap/opu/odata/sap/ZFS_ST_MO_SEND_SRV/MarkAsSent');
    expect(post.url.searchParams.get('HedgeId')).toBe("'0000000101'");
    expect(post.url.searchParams.get('sap-client')).toBe('100');
    expect(post.headers['x-csrf-token']).toBe('test-token');
    expect(refreshed).toHaveBeenCalledExactlyOnceWith('0000000101');
    expect(outcome).toMatchObject({ ok: true, id: '0000000101' });

    const html = renderToStaticMarkup(<SendOutcomeNote outcome={outcome} />);
    expect(html).toContain('role="status"');
    expect(html).toContain('Hedge 0000000101 is now 05 Sent to 360T in SAP.');
    expect(html).toContain(SEND_TEST_ONLY);
    expect(SEND_TEST_ONLY).toBe('Test only. No request was transmitted to 360T.');
  });

  it("keeps the row and shows SAP's error when SAP refuses the hedge", async () => {
    stubSap(() => json(400, { error: { code: 'ZFS/001', message: { lang: 'en', value: 'Request changed or already has a deal; refresh and review' } } }));
    const refreshed = vi.fn();
    const outcome = await sendHedge('0000000101', refreshed);

    expect(refreshed).not.toHaveBeenCalled();
    expect(outcome).toEqual({ ok: false, message: 'Hedge 0000000101 was not marked as sent. Request changed or already has a deal; refresh and review' });
    const html = renderToStaticMarkup(<SendOutcomeNote outcome={outcome} />);
    expect(html).toContain('role="alert"');
    expect(html).toContain('Request changed or already has a deal; refresh and review');
    expect(html).not.toContain(SEND_TEST_ONLY);
  });

  it('keeps the row when SAP answers without confirming status 05', async () => {
    stubSap(() => json(200, { d: { ZhedgeId: '0000000101', Zstatus: '02' } }));
    const refreshed = vi.fn();
    const outcome = await sendHedge('0000000101', refreshed);
    expect(refreshed).not.toHaveBeenCalled();
    expect(outcome.ok).toBe(false);
    expect(outcome.message).toContain('SAP did not confirm status 05');
  });

  it('keeps the row and names the cause when SAP refuses the CSRF handshake', async () => {
    calls = [];
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 403 })));
    const refreshed = vi.fn();
    const outcome = await sendHedge('0000000101', refreshed);
    expect(refreshed).not.toHaveBeenCalled();
    expect(outcome).toEqual({ ok: false, message: 'SAP rejected the CSRF handshake (HTTP 403). Check the service authorization.' });
  });
});
