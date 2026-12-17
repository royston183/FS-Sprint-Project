// The SAP-backed services of the BU Request Screen and the Deal Approver: reads go to SAP (read only), writes are
// refused until the screens are approved and the SAP write is approved.
import { checkDecision, DECISION_LIMITS } from '../hedge/deal-approver-rules';
import type { DealApproverService } from '../hedge/deal-approver-service';
import type { BuRequestService } from '../hedge/service';
import { readRequest, readRequests, sapLookups, WRITE_NOT_ON } from './bu-request-sap';

export const sapBuRequestService: BuRequestService = {
  source: 'sap',
  lookups: sapLookups,
  list: () => readRequests(),
  get: readRequest,
  submit: async () => ({ ok: false, message: WRITE_NOT_ON, errors: [] }),
  resubmit: async () => ({ ok: false, message: WRITE_NOT_ON, errors: [] })
};

export const sapDealApproverService: DealApproverService = {
  source: 'sap',
  lookups: sapLookups,
  list: () => readRequests(DECISION_LIMITS.listRows),
  decide: async (action, ids) => {
    const problem = checkDecision(action, ids);
    return { kind: 'error', message: problem || WRITE_NOT_ON, changed: [], skipped: [], mailMessage: '' };
  }
};
