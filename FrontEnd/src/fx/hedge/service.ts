// The one door of the BU Request Screen to its data. The screen calls `buRequestService`; which adapter answers is
// decided here. Today it is the SAP adapter in ../sap: the requests are read from SAP (OData V2 service
// ZFS_ST_BU_REQ_SRV, read only) and saving is refused until the screens are approved and the SAP write is approved.
// The labelled mock in ../mock stays for the tests of the rules. The SAP write must call SAP's own logic (number range
// ZFS_ST/01, DMS upload, mail E070); it must never write ZFS_ST_T001 itself.
import { sapBuRequestService } from '../sap/sap-services';
import type { BuLookups, BuPendingFile, BuRequest, BuRequestInput, BuSubmitResult } from './types';

export interface BuRequestService {
  readonly source: 'mock' | 'sap';
  lookups(): Promise<BuLookups>;
  /** The last 100 requests in status 01, 02 or 03, newest first. */
  list(): Promise<BuRequest[]>;
  get(id: string): Promise<BuRequest | null>;
  /** A new request: status 01. */
  submit(input: BuRequestInput, files: BuPendingFile[], user: string): Promise<BuSubmitResult>;
  /** A corrected request (status 03 only): same ID, back to status 01. */
  resubmit(id: string, input: BuRequestInput, files: BuPendingFile[], user: string): Promise<BuSubmitResult>;
}

export const buRequestService: BuRequestService = sapBuRequestService;
