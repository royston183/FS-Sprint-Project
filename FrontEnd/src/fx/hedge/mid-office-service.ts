// The one door of the Mid Office screens to their data. Today it is the SAP adapter in ../sap: the hedges are read from
// SAP (OData V2 service ZFS_ST_SRV). There is no mock: the tests answer SAP with a stand-in. The one write is MO001's
// Send to 360T (Test) through ZFS_ST_MO_SEND_SRV (see MO_SEND); MO_ACTIONS in ./mid-office-rules.ts names the
// operations that are still missing.
import { markAsSent, readHedges } from '../sap/mid-office-sap';
import type { MoHedge } from './mid-office-rules';

export interface MidOfficeService {
  readonly source: 'sap';
  /** Every hedge of ZFS_ST_T001; the screens select their own. */
  list(): Promise<MoHedge[]>;
  /** Moves one hedge from 02 to 05 in SAP; resolves only when SAP returns the same hedge with status 05. */
  markAsSent(id: string): Promise<{ id: string; status: string }>;
}

export const midOfficeService: MidOfficeService = { source: 'sap', list: readHedges, markAsSent };
