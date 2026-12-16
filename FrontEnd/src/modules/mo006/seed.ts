// SAMPLE consumptions for MO006: the MO005 forwards with a settlement status (05, 06, 07, 17) and their linked deals.
import type { ModuleSeed } from '@/modules/types';
import { forwardSample, linkedOf } from '../mid-office/sample';

export function mo006Seed(): ModuleSeed {
  const sample = forwardSample();
  const settlements = sample.forwards.filter(f => ['05', '06', '07', '17'].includes(f.settlementStatus));
  return { tables: { settlements, linked: settlements.flatMap(f => linkedOf(f, sample)) } };
}
