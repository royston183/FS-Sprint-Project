// SAMPLE hedge requests for MO001: the requests before a deal exists (statuses 01–06), from the shared Mid Office sample.
import type { ModuleSeed } from '@/modules/types';
import { hedgeSample } from '../mid-office/sample';

export function mo001Seed(): ModuleSeed {
  const requests = hedgeSample().filter(r => !r.dealNumber)
    .map(({ hedgeId, status, companyCode, businessUnit, bookingDate, valueDate, amount1, currency1, currency2, buySell, createdBy, updatedBy }) =>
      ({ hedgeId, status, companyCode, businessUnit, bookingDate, valueDate, amount1, currency1, currency2, buySell, createdBy, updatedBy }));
  return { tables: { requests } };
}
