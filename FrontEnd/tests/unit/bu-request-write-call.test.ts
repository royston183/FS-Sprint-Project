import { beforeEach, describe, expect, it, vi } from 'vitest';

const sapRequest = vi.fn();
vi.mock('@core/sap/client', () => ({ sapRequest: (...args: unknown[]) => sapRequest(...args), newSapConnection: () => ({}) }));
vi.mock('@core/sap/config', () => ({ sapServiceOf: () => ({ key: 'fx-bu-request', base: '/sap/opu/odata/sap/ZFS_ST_BU_REQ_SRV' }) }));
vi.mock('@/lib/client/sap-account', () => ({ buildConfig: () => ({}), sapConnection: () => ({}), sapSettings: () => ({}) }));

import { resubmitRequest, submitRequest } from '@/fx/sap/bu-request-write';
import type { BuLookups, BuRequestInput } from '@/fx/hedge/types';

const input: BuRequestInput = {
  bu: 'STE-CA', bukrs: '9990', bookingDate: '2026-12-10', valueDate: '2027-03-10',
  amount: '2500000.00', currency1: 'USD', currency2: 'SGD', buySell: 'BUY', rfha: ''
};
const lookups: BuLookups = {
  statuses: [],
  businessUnits: [{ code: 'STE-CA', name: 'STE-CA' }],
  companies: [{ code: '9990', name: 'Company 9990' }],
  currencies: [{ code: 'USD', name: 'US Dollar', decimals: 2 }, { code: 'SGD', name: 'Singapore Dollar', decimals: 2 }],
  docCategories: [],
  defaultBukrs: '9990',
  source: 'sap'
};

describe('the call a BU Request write makes to SAP', () => {
  beforeEach(() => {
    sapRequest.mockReset();
    sapRequest.mockResolvedValue({ status: 400, headers: new Headers(), text: '{}' });
  });

  it('sends a create without system query options such as $format', async () => {
    await submitRequest(input, [], lookups);
    expect(sapRequest).toHaveBeenCalledTimes(1);
    const req = sapRequest.mock.calls[0][3] as { method: string; path: string; query?: string; accept: string };
    expect(req.method).toBe('POST');
    expect(req.path).toBe('HEDGESet');
    expect(req.query).toBeUndefined();
    expect(req.accept).toBe('application/json');
  });

  it('sends a change without system query options too', async () => {
    await resubmitRequest('0000000003', input, [], lookups);
    expect(sapRequest).toHaveBeenCalledTimes(1);
    const req = sapRequest.mock.calls[0][3] as { method: string; path: string; query?: string };
    expect(req.method).toBe('PUT');
    expect(req.path).toBe("HEDGESet('0000000003')");
    expect(req.query).toBeUndefined();
  });
});
