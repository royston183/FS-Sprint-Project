// The SAP-backed services of the BU Request Screen and the Deal Approver: reads and the BU Request create and
// resubmit go to SAP (bu-request-write.ts); the Deal Approver decision is refused until its SAP write is built.
import { checkDecision, DECISION_LIMITS } from '../hedge/deal-approver-rules';
import type { DealApproverService } from '../hedge/deal-approver-service';
import type { BuRequestService } from '../hedge/service';
import { readRequest, readRequests, sapLookups, WRITE_NOT_ON } from './bu-request-sap';
import { resubmitRequest, submitRequest } from './bu-request-write';

export const sapBuRequestService: BuRequestService = {
  source: 'sap',
  lookups: sapLookups,
  list: () => readRequests(),
  get: readRequest,
  submit: async (input, files) => submitRequest(input, files, await sapLookups()),
  resubmit: async (id, input, files) => resubmitRequest(id, input, files, await sapLookups())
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
