// SAMPLE 40A forwards for MO005 with their premature settlement, cash settlement and rollover history.
import type { ModuleSeed } from '@/modules/types';
import { forwardSample } from '../mid-office/sample';

export function mo005Seed(): ModuleSeed {
  const { forwards, utilisations, cancellations, rollovers } = forwardSample();
  return { tables: { forwards, utilisations, cancellations, rollovers } };
}
