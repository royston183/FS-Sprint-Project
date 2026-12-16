// SAMPLE terminated deals for MO003: the hedges at 14 Deal Terminated and 15 Deal Termination Confirmed.
import type { ModuleSeed } from '@/modules/types';
import { hedgeSample } from '../mid-office/sample';

export function mo003Seed(): ModuleSeed {
  const terminations = hedgeSample().filter(r => r.status === '14' || r.status === '15')
    .map(({ hedgeId, dealNumber, status, companyCode, bookingDate, valueDate, amount1, currency1, amount2, currency2, buySell, counterparty, cpName, updatedBy, remarks }) =>
      ({ hedgeId, dealNumber, status, companyCode, bookingDate, valueDate, amount1, currency1, amount2, currency2, buySell, counterparty, cpName, updatedBy, remarks }));
  return { tables: { terminations } };
}
