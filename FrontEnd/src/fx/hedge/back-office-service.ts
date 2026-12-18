// The one door of the Back Office screens to their data. Today it is the SAP adapter in ../sap: BO002 reads the hedges
// from SAP (OData V2 ZFS_ST_SRV) and the banks from ZFS_ST_NEW_SRV. There is no mock: the tests answer SAP with a
// stand-in. The one write is BO002's Create deal (a PUT to ZFS_ST_360TSet of ZFS_ST_SRV), switched on only with
// DEAL_CREATE_WRITE_APPROVED in ./back-office-rules.ts.
import { createDeal, readBanks, readSettlements, type BankChoice } from '../sap/back-office-sap';
import { readHedges } from '../sap/mid-office-sap';
import type { DealInput } from './back-office-rules';
import type { MoHedge } from './mid-office-rules';
import type { Settlement } from './payment-monitor-rules';

export interface BackOfficeService {
  readonly source: 'sap';
  /** The forward deals with their settlement status (FwdSettleSet of ZFS_ST_SRV, read only), for BO006. */
  settlements(): Promise<Settlement[]>;
  /** Every hedge of ZFS_ST_T001; BO002 selects its own. */
  hedges(): Promise<MoHedge[]>;
  /** The banks a deal can be booked with (ZFS_BANKSet). */
  banks(): Promise<BankChoice[]>;
  /** Books the forward deal of one hedge in SAP and returns the hedge as SAP then holds it. */
  createDeal(hedge: MoHedge, input: DealInput): Promise<{ hedge: MoHedge; message: string }>;
}

export const backOfficeService: BackOfficeService = { source: 'sap', settlements: readSettlements, hedges: readHedges, banks: readBanks, createDeal };
