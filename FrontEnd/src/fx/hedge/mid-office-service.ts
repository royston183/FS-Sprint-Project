// The one door of the Mid Office screens to their data. Today it is the SAP adapter in ../sap: the hedges are read from
// SAP (OData V2 service ZFS_ST_SRV). There is no mock: the tests answer SAP with a stand-in. Nothing here writes to SAP;
// see MO_ACTIONS in ./mid-office-rules.ts for the operations that are missing.
import { readHedges } from '../sap/mid-office-sap';
import type { MoHedge } from './mid-office-rules';

export interface MidOfficeService {
  readonly source: 'sap';
  /** Every hedge of ZFS_ST_T001; the screens select their own. */
  list(): Promise<MoHedge[]>;
}

export const midOfficeService: MidOfficeService = { source: 'sap', list: readHedges };
