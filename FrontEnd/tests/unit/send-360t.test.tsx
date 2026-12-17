// MO001's Send to 360T (Test) in a fake DOM, with SAP answered by mocks: the button stays off while the SAP write is not
// approved or the $metadata of ZFS_ST_SRV lacks MarkAsSent with HedgeId; once both hold it marks the one selected hedge
// once, shows the test-only notice, takes the hedge off the list and reads the list again; a refusal shows SAP's reason
// and keeps the hedge. Nothing leaves the test.
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MoHedge } from '@/fx/hedge/mid-office-rules';
import { Send360tBar } from '@/fx/screens/mid-office/send-request-360t/Send360tBar';
import { miniDom, type FakeElement, type MiniDom } from '../support/mini-dom';

const svc = vi.hoisted(() => ({ support: vi.fn(), send: vi.fn(), approved: true }));
vi.mock('@/fx/hedge/mid-office-service', () => ({
  midOfficeService: { source: 'sap', list: async () => [], markAsSentSupport: svc.support, markAsSent: svc.send }
}));
// The approval of the SAP write is a constant (false); these tests switch it on to check the wiring behind it.
vi.mock('@/fx/hedge/mid-office-rules', async original => ({
  ...(await original<typeof import('@/fx/hedge/mid-office-rules')>()),
  get SEND_360T_WRITE_APPROVED() { return svc.approved; }
}));

const hedge = (over: Partial<MoHedge> = {}): MoHedge => ({
  id: '0000000101', status: '02', statusText: 'Request Confirmed', bu: 'TEST-BU', bukrs: '9990', bookingDate: '2026-12-01', valueDate: '2027-01-29',
  currency1: 'USD', currency2: 'INR', buySell: 'BUY', amount: '1000000.00', spotRate: '84.1', swapRate: '', fwdRate: '', rfha: '',
  partner: '', partnerName: '', remark: '', createdBy: 'TESTER', createdOn: '2026-12-01', createdAt: '10:00:00',
  changedBy: '', changedOn: '', changedAt: '', ...over
});
const EXPOSED = { operation: true, hedgeId: true, maxLength: '10' };

let dom: MiniDom | null = null;
const remove = vi.fn();
const refresh = vi.fn();
afterEach(() => {
  dom?.unmount(); dom = null; vi.unstubAllGlobals();
  svc.support.mockReset(); svc.send.mockReset(); svc.approved = true; remove.mockReset(); refresh.mockReset();
});
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });
const button = () => dom!.find('button');
const text = (el: FakeElement) => el.textContent;
const all = () => text(dom!.document.body);

async function bar(selected: MoHedge | null = hedge()) {
  dom = miniDom('/mid-office/send-request-360t');
  dom.render(<Send360tBar selected={selected} remove={remove} refresh={refresh} />);
  await flush();
}

describe('Send to 360T (Test) stays off', () => {
  it('while the SAP write is not approved, and sends nothing', async () => {
    svc.approved = false;
    svc.support.mockResolvedValue(EXPOSED);
    await bar();
    expect(text(button())).toBe('Send to 360T (Test)');
    expect(button().hasAttribute('disabled')).toBe(true);
    expect(all()).toContain('enabled only after you approve the SAP Quality write');
    dom!.click(button());
    await flush();
    expect(svc.send).not.toHaveBeenCalled();
  });

  it('while $metadata does not declare MarkAsSent with HedgeId', async () => {
    svc.support.mockResolvedValue({ operation: true, hedgeId: false, maxLength: '' });
    await bar();
    expect(button().hasAttribute('disabled')).toBe(true);
    expect(all()).toContain('does not declare MarkAsSent with its input parameter HedgeId');
    expect(all()).toContain('declares MarkAsSent without HedgeId');
    dom!.unmount();
    svc.support.mockResolvedValue({ operation: false, hedgeId: false, maxLength: '' });
    await bar();
    expect(button().hasAttribute('disabled')).toBe(true);
    expect(all()).toContain('The $metadata of ZFS_ST_SRV does not declare MarkAsSent.');
  });

  it('while $metadata cannot be read, with no hedge selected, or for a hedge SAP would refuse', async () => {
    svc.support.mockRejectedValue(new Error('The $metadata of ZFS_ST_SRV could not be read. SAP returned HTTP 503.'));
    await bar();
    expect(button().hasAttribute('disabled')).toBe(true);
    expect(all()).toContain('SAP returned HTTP 503.');
    dom!.unmount();
    svc.support.mockResolvedValue(EXPOSED);
    await bar(null);
    expect(all()).toContain('Select one hedge to send.');
    dom!.unmount();
    await bar(hedge({ rfha: '100000001' }));
    expect(button().hasAttribute('disabled')).toBe(true);
    expect(all()).toContain('already has deal number 100000001');
  });
});

describe('Send to 360T (Test) with the write approved and MarkAsSent declared', () => {
  it('marks the selected hedge once, shows the test-only notice, takes it off the list and reads the list again', async () => {
    svc.support.mockResolvedValue(EXPOSED);
    let answer: (v: unknown) => void = () => {};
    svc.send.mockReturnValue(new Promise(resolve => { answer = resolve; }));
    await bar();
    expect(all()).toContain('declares MarkAsSent with HedgeId (Edm.String, MaxLength 10)');
    expect(all()).toContain('transmits nothing to 360T');
    expect(button().hasAttribute('disabled')).toBe(false);
    dom!.click(button());
    dom!.click(button());
    expect(text(button())).toBe('Sending…');
    expect(button().hasAttribute('disabled')).toBe(true);
    expect(svc.send).toHaveBeenCalledTimes(1);
    expect(svc.send).toHaveBeenCalledWith('0000000101');
    // Nothing leaves the list before SAP answers.
    expect(remove).not.toHaveBeenCalled();
    await act(async () => {
      answer({ hedge: hedge({ status: '05', statusText: 'Sent to 360T' }), message: 'Hedge 0000000101: status 02 to 05. Nothing was transmitted to 360T.' });
      await Promise.resolve();
    });
    await flush();
    const done = text(dom!.find('p.fx-send-done'));
    expect(done).toContain('Hedge 0000000101 moved to status 05 Sent to 360T.');
    expect(done).toContain('Test only. No request was transmitted to 360T.');
    expect(done).toContain('SAP: Hedge 0000000101: status 02 to 05.');
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith('0000000101');
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(dom!.findAll('p[role=alert]')).toHaveLength(0);
  });

  it("shows SAP's refusal and keeps the hedge in the list", async () => {
    svc.support.mockResolvedValue(EXPOSED);
    svc.send.mockRejectedValue(new Error('SAP did not mark hedge 0000000101 as sent. Hedge 0000000101 is locked or the lock could not be obtained'));
    await bar();
    dom!.click(button());
    await flush();
    expect(text(dom!.find('p[role=alert]'))).toBe('SAP did not mark hedge 0000000101 as sent. Hedge 0000000101 is locked or the lock could not be obtained');
    expect(dom!.findAll('p.fx-send-done')).toHaveLength(0);
    expect(remove).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
    expect(button().hasAttribute('disabled')).toBe(false);
  });
});
