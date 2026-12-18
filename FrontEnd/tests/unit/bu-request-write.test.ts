import { describe, expect, it } from 'vitest';
import { buPayload, fieldOfTarget, parseSapError, parseSapMessages } from '@/fx/sap/bu-request-write';
import type { BuRequestInput } from '@/fx/hedge/types';

const clean: BuRequestInput = {
  bu: 'STE-CA', bukrs: '9990', bookingDate: '2026-12-10', valueDate: '2027-03-10',
  amount: '2500000.00', currency1: 'USD', currency2: 'SGD', buySell: 'BUY', rfha: ''
};

describe('what the BU Request write sends to ZFS_ST_BU_REQ_SRV', () => {
  it("sends SAP's property names with Edm.DateTime dates and the amount as decimal text, without an ID on a create", () => {
    expect(buPayload(clean)).toEqual({
      Zbu: 'STE-CA', Zbukrs: '9990', ZbookingDate: '2026-12-10T00:00:00', ZvalueDate: '2027-03-10T00:00:00',
      Zcurrency1: 'USD', Zcurrency2: 'SGD', ZbuySell: 'BUY', Zamount: '2500000.00', Zrfha: ''
    });
  });

  it('names the request on a change', () => {
    expect(buPayload(clean, '0000000003')).toMatchObject({ ZhedgeId: '0000000003' });
  });
});

describe('what SAP answers', () => {
  it('reads the leading message and its details from the sap-message header', () => {
    const header = JSON.stringify({
      code: 'ZFS_TRM_MSG/000', message: 'BU Request 0000000004 created with status 01.', severity: 'success', target: '',
      details: [{ message: 'E-mail notification for BU Request 0000000004 sent to 2 recipient(s).', severity: 'success', target: '' }]
    });
    const messages = parseSapMessages(header);
    expect(messages).toHaveLength(2);
    expect(messages[0]).toMatchObject({ text: 'BU Request 0000000004 created with status 01.', severity: 'success' });
    expect(messages[1].text).toContain('E-mail notification');
  });

  it('has no messages without a usable header', () => {
    expect(parseSapMessages(null)).toEqual([]);
    expect(parseSapMessages('not json')).toEqual([]);
  });

  it('matches a SAP message target to the form field', () => {
    expect(fieldOfTarget('ZbookingDate')).toBe('bookingDate');
    expect(fieldOfTarget('Zamount')).toBe('amount');
    expect(fieldOfTarget('')).toBe('');
    expect(fieldOfTarget('Unknown')).toBe('');
  });

  it('turns a SAP error into one line and the fields it belongs to', () => {
    const body = JSON.stringify({
      error: {
        message: { lang: 'en', value: 'Booking Date cannot be in the past.' },
        innererror: { errordetails: [
          { message: 'Booking Date cannot be in the past.', severity: 'error', target: 'ZbookingDate' },
          { message: 'Created', severity: 'success', target: '' }
        ] }
      }
    });
    const error = parseSapError(400, body);
    expect(error.message).toBe('SAP did not save the request. Booking Date cannot be in the past.');
    expect(error.errors).toEqual([{ field: 'bookingDate', message: 'Booking Date cannot be in the past.' }]);
  });

  it('still says that SAP refused when the answer is not JSON', () => {
    const error = parseSapError(500, 'boom');
    expect(error.message).toContain('SAP did not save the request.');
    expect(error.errors).toEqual([]);
  });
});
