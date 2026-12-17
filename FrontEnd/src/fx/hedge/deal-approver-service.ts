// The one door of the Deal Approver to its data. The screen calls `dealApproverService`; which adapter answers is
// decided here. Today it is the SAP adapter in ../sap: the requests are read from SAP (OData V2 service
// ZFS_ST_BU_REQ_SRV, read only) and a decision is refused until the screens are approved and the SAP write is approved.
// The labelled mock in ../mock stays for the tests of the rules. The SAP write must call SAP's own decision logic
// (status change, remark, change log and mail E071 / E072); it must never write ZFS_ST_T001 itself.
import { sapDealApproverService } from '../sap/sap-services';
import type { DecisionAction } from './deal-approver-rules';
import type { BuLookups, BuRequest } from './types';

export interface DecisionResult {
  /** `error`: nothing was changed. `warning`: some requests were changed, others were no longer pending. */
  kind: 'success' | 'warning' | 'error';
  message: string;
  changed: string[];
  skipped: string[];
  /** What happened to the e-mail of the decision. */
  mailMessage: string;
}

export interface DealApproverService {
  readonly source: 'mock' | 'sap';
  lookups(): Promise<BuLookups>;
  /** The last 500 requests of every status, newest first. */
  list(): Promise<BuRequest[]>;
  /** Approve or send for correction the requests still in status 01. */
  decide(action: DecisionAction, ids: string[], comment: string, user: string): Promise<DecisionResult>;
}

export const dealApproverService: DealApproverService = sapDealApproverService;
