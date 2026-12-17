import { describe, expect, it } from 'vitest';
import { sapDate, sapTime, toRequest, WRITE_NOT_ON } from '@/fx/sap/bu-request-sap';
import { sapBuRequestService, sapDealApproverService } from '@/fx/sap/sap-services';
import type { BuRequestInput } from '@/fx/hedge/types';

const input: BuRequestInput = {
  bu: 'STE-CA', bukrs: '9990', bookingDate: '2026-12-10', valueDate: '2027-03-10',
  amount: '2,500,000.00', currency1: 'USD', currency2: 'SGD', buySell: 'BUY', rfha: ''
};

describe('SAP values of the BU request service (ZFS_ST_BU_REQ_SRV)', () => {
  it('reads an Edm.DateTime as the calendar day SAP means (midnight UTC)', () => {
    expect(sapDate(`/Date(${Date.parse('2026-12-10T00:00:00Z')})/`)).toBe('2026-12-10');
    expect(sapDate('2026-12-10T00:00:00')).toBe('2026-12-10');
    expect(sapDate(null)).toBe('');
    expect(sapDate('not a date')).toBe('');
  });

  it('reads an Edm.Time as HH:MM:SS', () => {
    expect(sapTime('PT09H42M10S')).toBe('09:42:10');
    expect(sapTime('PT00H00M00S')).toBe('00:00:00');
    expect(sapTime('PT5M')).toBe('00:05:00');
    expect(sapTime('')).toBe('');
  });

  it('maps a HEDGESet row to a request with the status text of the screens', () => {
    const request = toRequest({
      ZhedgeId: '0000000003', Zstatus: '03', Zbu: 'STE-CA', Zbukrs: '9990', ZbookingDate: '/Date(1796860800000)/', ZvalueDate: null,
      Zamount: '2500000.00', Zcurrency1: 'USD', Zcurrency2: 'SGD', ZbuySell: 'sell', Zrfha: '', Zremark: 'Check the Value Date.',
      Zcruser: 'FS_DEV', Zdcrdat: '/Date(1796860800000)/', Ztcrtim: 'PT09H42M10S', Zupuser: '', Zdupdat: null, Ztuptim: 'PT00H00M00S'
    });
    expect(request).toMatchObject({
      id: '0000000003', status: '03', statusText: 'Sent For correction', bu: 'STE-CA', bukrs: '9990', valueDate: '',
      amount: '2500000.00', buySell: 'SELL', remark: 'Check the Value Date.', createdBy: 'FS_DEV', createdAt: '09:42:10', changedOn: '', documents: []
    });
  });

  it('shows a status SAP does not list as waiting for approval', () => {
    expect(toRequest({ ZhedgeId: '1', Zstatus: '' }).status).toBe('01');
    expect(toRequest({ ZhedgeId: '1', Zstatus: '02' }).statusText).toBe('Request Confirmed');
  });
});

describe('writes stay off until the SAP write is approved', () => {
  it('refuses a new request and a resubmission, sending nothing', async () => {
    const created = await sapBuRequestService.submit(input, [], 'FS_DEV');
    expect(created).toMatchObject({ ok: false, message: WRITE_NOT_ON });
    const resubmitted = await sapBuRequestService.resubmit('0000000003', input, [], 'FS_DEV');
    expect(resubmitted).toMatchObject({ ok: false, message: WRITE_NOT_ON });
  });

  it("refuses a decision, after SAP's own checks of the action and the selection", async () => {
    const refused = await sapDealApproverService.decide('APPROVE', ['0000000001'], 'ok', 'FS_DEV');
    expect(refused).toMatchObject({ kind: 'error', message: WRITE_NOT_ON, changed: [], skipped: [] });
    const unknown = await sapDealApproverService.decide('DELETE' as never, ['0000000001'], '', 'FS_DEV');
    expect(unknown.kind).toBe('error');
    expect(unknown.message).toContain('Unknown decision');
    const none = await sapDealApproverService.decide('APPROVE', [], '', 'FS_DEV');
    expect(none.kind).toBe('error');
    expect(none.message).not.toBe(WRITE_NOT_ON);
  });
});
