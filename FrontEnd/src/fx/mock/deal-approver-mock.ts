// MOCK adapter of the Deal Approver service. It stands in for SAP (ZFS_ST_M027) so the screen can be built and
// approved first. It decides on the same sample requests as the BU Request mock (one browser session, gone on
// reload) and nothing here reaches SAP. It follows SAP's process_decision: only requests still in status 01 change,
// the others are reported as "no longer pending", and the change log is set.
import {
  DECISIONS, DECISION_LIMITS, NONE_PENDING, checkDecision, cleanComment, cleanIds, decisionMessage, isPending, readAction
} from '../hedge/deal-approver-rules';
import type { DealApproverService, DecisionResult } from '../hedge/deal-approver-service';
import { localTime, localToday } from '../hedge/dates';
import { mockBuRequestService, requestStore } from './bu-request-mock';
import type { BuRequest } from '../hedge/types';

const MAIL = 'E-mail to the requester is not sent from the web app yet (mock).';

const newest = (a: BuRequest, b: BuRequest) =>
  `${b.createdOn} ${b.createdAt} ${b.id}`.localeCompare(`${a.createdOn} ${a.createdAt} ${a.id}`);

const refused = (message: string): DecisionResult => ({ kind: 'error', message, changed: [], skipped: [], mailMessage: '' });

export const mockDealApproverService: DealApproverService = {
  source: 'mock',
  lookups: () => mockBuRequestService.lookups(),
  list: async () => [...requestStore()].sort(newest).slice(0, DECISION_LIMITS.listRows).map(r => ({ ...r, documents: [...r.documents] })),

  decide: async (rawAction, ids, comment, user) => {
    const problem = checkDecision(rawAction, ids);
    if (problem) return refused(problem);
    const action = readAction(rawAction)!;
    const target = DECISIONS[action];
    const text = cleanComment(comment);
    const changed: string[] = [];
    const skipped: string[] = [];
    for (const id of cleanIds(ids)) {
      const row = requestStore().find(r => r.id === id);
      if (!row || !isPending(row)) { skipped.push(id); continue; }
      row.status = target.status;
      row.statusText = (await mockBuRequestService.lookups()).statuses.find(s => s.code === target.status)?.text ?? target.status;
      // A correction stores the comment as the remark; an approval keeps the earlier remark.
      if (action === 'CORRECT') row.remark = text;
      row.changedBy = user;
      row.changedOn = localToday();
      row.changedAt = localTime();
      changed.push(id);
    }
    if (!changed.length) return refused(NONE_PENDING);
    const done = decisionMessage(action, changed.length, skipped);
    return { kind: done.kind, message: done.text, changed, skipped, mailMessage: MAIL };
  }
};
