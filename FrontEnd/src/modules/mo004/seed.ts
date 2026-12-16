// SAMPLE monitor lines for MO004: one per hedge with a deal, the same deals MO002 holds (its lines open them there).
import type { ModuleSeed } from '@/modules/types';
import { hedgeSample, monitorRow } from '../mid-office/sample';

export function mo004Seed(): ModuleSeed {
  return { tables: { deals: hedgeSample().filter(r => r.dealNumber).map(monitorRow) } };
}
