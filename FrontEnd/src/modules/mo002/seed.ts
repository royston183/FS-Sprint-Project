// SAMPLE forward deals for MO002: every hedge with a deal (statuses 07–16), so the MO Monitor can open any of its lines,
// with the MT300 archive and the SAP-against-bank comparison of each.
import type { ModuleSeed } from '@/modules/types';
import { compareOf, compareResultOf, hedgeSample, messagesOf } from '../mid-office/sample';

export function mo002Seed(): ModuleSeed {
  const hedges = hedgeSample().filter(r => r.dealNumber);
  const compare = hedges.flatMap(r => compareOf(r));
  const deals = hedges.map(r => ({ ...r, compareResult: compareResultOf(compareOf(r)) }));
  return { tables: { deals, messages: hedges.flatMap(messagesOf), compare } };
}
