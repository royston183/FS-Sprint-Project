import { beforeEach, describe, expect, it } from 'vitest';
import { amountScale, canEdit, summarise, validateBuRequest, validateFiles } from '@/fx/hedge/bu-request-rules';
import type { BuLookups, BuRequestInput } from '@/fx/hedge/types';
// The rules and the sample data are tested on the mock service; the SAP service is tested in bu-request-sap.test.ts.
import { mockBuRequestService as buRequestService, resetBuRequestMock } from '@/fx/mock/bu-request-mock';

const valid: BuRequestInput = {
  bu: 'STE-CA', bukrs: '9990', bookingDate: '2026-12-10', valueDate: '2027-03-10',
  amount: '2,500,000.50', currency1: 'usd', currency2: 'SGD', buySell: 'buy', rfha: ''
};

let lookups: BuLookups;
beforeEach(async () => {
  resetBuRequestMock();
  lookups = await buRequestService.lookups();
});

describe('BU Request rules (ZFS_ST_M001)', () => {
  it('accepts a complete request and cleans it as SAP saves it', () => {
    const { errors, clean } = validateBuRequest(valid, lookups);
    expect(errors).toEqual([]);
    expect(clean).toMatchObject({ currency1: 'USD', buySell: 'BUY', amount: '2500000.50' });
  });

  it("uses SAP's texts, in the order of the program, for an empty request", () => {
    const { errors } = validateBuRequest({ bu: '', bukrs: '', bookingDate: '', valueDate: '', amount: '', currency1: '', currency2: '', buySell: '', rfha: '' }, lookups);
    expect(errors.map(e => e.message)).toEqual([
      'Business Unit is mandatory.', 'Company Code is mandatory.', 'Booking Date is mandatory.', 'Value Date is mandatory.',
      'Curr1 is mandatory.', 'Curr2 is mandatory.', 'Buy / Sell must be BUY or SELL.', 'Trade Value is mandatory.'
    ]);
    expect(summarise(errors)).toBe('Unable to create request. Business Unit is mandatory. (7 more)');
  });

  it('refuses a Value Date before the Booking Date, equal currencies and a Trade Value of zero', () => {
    const { errors } = validateBuRequest({ ...valid, valueDate: '2026-12-01', currency2: 'USD', amount: '0' }, lookups);
    const texts = errors.map(e => e.message);
    expect(texts).toContain('Value Date cannot be before the Booking Date.');
    expect(texts).toContain('Curr1 and Curr2 must be different.');
    expect(texts).toContain('Trade Value must be greater than zero.');
  });

  it('allows the decimals of Curr1 only (JPY has none, at most 2 otherwise)', () => {
    expect(amountScale(lookups, 'JPY')).toBe(0);
    expect(amountScale(lookups, 'USD')).toBe(2);
    expect(validateBuRequest({ ...valid, currency1: 'JPY', currency2: 'USD', amount: '100.5' }, lookups).errors.map(e => e.message))
      .toContain('Trade Value must be numeric with at most 0 decimal places.');
    expect(validateBuRequest({ ...valid, amount: '1.234' }, lookups).errors.map(e => e.message))
      .toContain('Trade Value must be numeric with at most 2 decimal places.');
  });

  it('refuses an unknown business unit and a company code that is not enabled', () => {
    const { errors } = validateBuRequest({ ...valid, bu: 'NOPE', bukrs: '1000' }, lookups);
    expect(errors.map(e => e.message)).toEqual(['Business Unit NOPE is not permitted.', 'No authorization for company code 1000.']);
  });

  it('accepts PDF files only, up to 5 MB and 10 per submission', () => {
    const pdf = { name: 'a.pdf', size: 1000, signature: '%PDF', date: '2026-12-16', typeCode: 'D02' };
    expect(validateFiles([pdf], lookups)).toEqual([]);
    expect(validateFiles([{ ...pdf, name: 'a.txt' }], lookups)[0].message).toBe('a.txt is not a PDF document.');
    expect(validateFiles([{ ...pdf, signature: 'PK\u0003\u0004' }], lookups)[0].message).toBe('a.pdf is not a PDF document.');
    expect(validateFiles([{ ...pdf, size: 6 * 1024 * 1024 }], lookups)[0].message).toBe('a.pdf was empty or too large.');
    expect(validateFiles(Array.from({ length: 11 }, () => pdf), lookups)[0].message).toBe('Attach at most 10 PDF documents per submission.');
  });

  it('lets only status 03 be edited', () => {
    expect(canEdit({ status: '03' })).toBe(true);
    expect(canEdit({ status: '01' })).toBe(false);
    expect(canEdit({ status: '02' })).toBe(false);
  });
});

describe('BU Request mock service', () => {
  it("lists the newest first and shows statuses 01 to 03 only", async () => {
    const rows = await buRequestService.list();
    expect(rows.map(r => r.id)).toEqual(['0000000003', '0000000002', '0000000001']);
    expect(rows.every(r => ['01', '02', '03'].includes(r.status))).toBe(true);
  });

  it('submits a request as status 01 with the next ID', async () => {
    const result = await buRequestService.submit(valid, [], 'Front Office User');
    expect(result).toMatchObject({ ok: true, id: '0000000004' });
    const stored = await buRequestService.get('0000000004');
    expect(stored).toMatchObject({ status: '01', createdBy: 'Front Office User', amount: '2500000.50' });
  });

  it('returns the field errors and stores nothing when a rule fails', async () => {
    const result = await buRequestService.submit({ ...valid, amount: '' }, [], 'Front Office User');
    expect(result.ok).toBe(false);
    expect(await buRequestService.list()).toHaveLength(3);
  });

  it('resubmits a status 03 request under the same ID, back to status 01', async () => {
    const result = await buRequestService.resubmit('0000000003', { ...valid, amount: '3000000' }, [], 'Front Office User');
    expect(result).toMatchObject({ ok: true, id: '0000000003' });
    expect(await buRequestService.get('0000000003')).toMatchObject({ status: '01', amount: '3000000', changedBy: 'Front Office User' });
  });

  it('refuses to change a request that is not in status 03', async () => {
    const result = await buRequestService.resubmit('0000000002', valid, [], 'Front Office User');
    expect(result).toMatchObject({ ok: false, message: 'BU Request 0000000002 is not in status 03 and cannot be edited.' });
  });
});
