// The decision rules of the Deal Approver, with the same texts as SAP program ZFS_ST_M027 (form process_decision).
// The screen runs them before it asks the service; the service runs them again and stays the authority.
import type { BuRequest, BuStatusCode } from './types';

export type DecisionAction = 'APPROVE' | 'CORRECT';

export const DECISION_LIMITS = {
  /** gc_comment_max: the comment is cut to 255 characters. */
  commentMax: 255,
  /** gc_list_rows: the list shows the last 500 requests of every status. */
  listRows: 500,
  /** A request ID is at most 10 characters. */
  idMax: 10
} as const;

/** Only a request in status 01 (Request Created) waits for a decision. */
export const PENDING_STATUS: BuStatusCode = '01';
export const isPending = (request: Pick<BuRequest, 'status'>): boolean => request.status === PENDING_STATUS;

/** What each decision does: the new status (ZFS_ST_T002) and the mail code of ZFS_NY_TRMT010. */
export const DECISIONS: Record<DecisionAction, { status: BuStatusCode; mailCode: 'E071' | 'E072'; label: string; done: string }> = {
  APPROVE: { status: '02', mailCode: 'E071', label: 'Approve', done: 'approved' },
  CORRECT: { status: '03', mailCode: 'E072', label: 'Send for correction', done: 'sent for correction' }
};

export const NONE_SELECTED = 'Select at least one request.';
export const NONE_PENDING = 'None of the selected requests is pending approval any more.';

/** The action as SAP reads it: trimmed and upper case; anything else is not a decision. */
export function readAction(raw: string): DecisionAction | null {
  const action = raw.trim().toUpperCase();
  return action === 'APPROVE' || action === 'CORRECT' ? action : null;
}

/** The comment is optional; SAP cuts it to 255 characters. */
export const cleanComment = (comment: string): string => comment.trim().slice(0, DECISION_LIMITS.commentMax);

/** Ids that are empty or longer than 10 characters are skipped, as SAP does; the rest keep their order, once each. */
export function cleanIds(ids: string[]): string[] {
  return [...new Set(ids.map(i => i.trim()).filter(i => i && i.length <= DECISION_LIMITS.idMax))];
}

/** The problem SAP would report before it changes anything, or '' when the decision can go on. */
export function checkDecision(rawAction: string, ids: string[]): string {
  if (!readAction(rawAction)) return `Unknown decision ${rawAction.trim()}.`;
  if (!cleanIds(ids).length) return NONE_SELECTED;
  return '';
}

/** "3 request(s) approved." and, when some were no longer pending, SAP's warning with their IDs. */
export function decisionMessage(action: DecisionAction, changed: number, skipped: string[]): { kind: 'success' | 'warning'; text: string } {
  const text = `${changed} request(s) ${DECISIONS[action].done}.`;
  return skipped.length
    ? { kind: 'warning', text: `${text} Not changed (no longer pending): ${skipped.join(', ')}.` }
    : { kind: 'success', text };
}

/** The currency the list shows the Trade Value in: Curr1 for BUY, Curr2 for SELL (SAP's get_requests, field amt_curr). */
export const amountCurrency = (r: Pick<BuRequest, 'buySell' | 'currency1' | 'currency2'>): string =>
  r.buySell === 'SELL' ? r.currency2 : r.currency1;

/** Rows of the list that match a search text (ID, business unit, currencies, financial transaction, requester). */
export function matchesSearch(r: BuRequest, text: string): boolean {
  const q = text.trim().toLowerCase();
  return !q || [r.id, r.bu, r.currency1, r.currency2, r.rfha, r.createdBy].some(v => v.toLowerCase().includes(q));
}
