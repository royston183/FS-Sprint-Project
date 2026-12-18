// The one door of the Mid Office screens to their data. Today it is the SAP adapter in ../sap: the hedges are read from
// SAP (OData V2 service ZFS_ST_SRV). There is no mock: the tests answer SAP with a stand-in. The one write is MO001's
// Send to 360T (Test) (MarkAsSent of the same ZFS_ST_SRV), switched on only with SEND_360T_WRITE_APPROVED; see
// MO_ACTIONS in ./mid-office-rules.ts for the operations that are missing.
import { markAsSent, readHedges, readMarkAsSentSupport, type MarkAsSentSupport } from '../sap/mid-office-sap';
import type { MoHedge } from './mid-office-rules';

export interface MidOfficeService {
  readonly source: 'sap';
  /** Every hedge of ZFS_ST_T001; the screens select their own. */
  list(): Promise<MoHedge[]>;
  /** What the $metadata of ZFS_ST_SRV declares for MarkAsSent (a read). */
  markAsSentSupport(): Promise<MarkAsSentSupport>;
  /** Moves one hedge from status 02 to 05 in SAP; nothing is transmitted to 360T. */
  markAsSent(hedgeId: string): Promise<{ hedge: MoHedge; message: string }>;
}

export const midOfficeService: MidOfficeService = { source: 'sap', list: readHedges, markAsSentSupport: readMarkAsSentSupport, markAsSent };
