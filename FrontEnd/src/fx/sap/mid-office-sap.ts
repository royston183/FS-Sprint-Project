// SAP adapter of the Mid Office screens: reads the hedges of ZFS_ST_T001 through the existing OData V2 service
// ZFS_ST_SRV (entity set ZFS_ST_360TSet), through the SAP relay with the tab's SAP account, the same way the BU Request
// screens read ZFS_ST_BU_REQ_SRV. The service returns every hedge at once (it does not page, filter or sort), so each
// screen applies its SAP program's selection in the browser (../hedge/mid-office-rules.ts). Read only: nothing here
// changes SAP.
import { newSapConnection, sapRequest } from '@core/sap/client';
import { sapServiceOf } from '@core/sap/config';
import { sapErrorMessage } from '@core/sap/odata';
import { buildConfig, sapConnection, sapSettings } from '@/lib/client/sap-account';
import { moStatusText, type MoHedge } from '../hedge/mid-office-rules';
import { sapDate, sapTime } from './bu-request-sap';

/** The key of the V2 service in src/config/services.json. */
export const MID_OFFICE_SERVICE = 'fx-mid-office';
const ENTITY_SET = 'ZFS_ST_360TSet';

type Row = Record<string, unknown>;
const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());

/** One ZFS_ST_360TSet row as the Mid Office screens see a hedge. */
export function toHedge(row: Row): MoHedge {
  const status = text(row.Zstatus);
  return {
    id: text(row.ZhedgeId),
    status,
    statusText: moStatusText(status),
    bu: text(row.Zbu),
    bukrs: text(row.Zbukrs),
    bookingDate: sapDate(row.ZbookingDate),
    valueDate: sapDate(row.ZvalueDate),
    currency1: text(row.Zcurrency1),
    currency2: text(row.Zcurrency2),
    buySell: text(row.ZbuySell).toUpperCase(),
    amount: text(row.Zamount),
    spotRate: text(row.ZspotRate),
    swapRate: text(row.ZswapRate),
    fwdRate: text(row.ZfwdRate),
    rfha: text(row.Zrfha),
    partner: text(row.Zbp),
    partnerName: text(row.ZbpName),
    remark: text(row.Zremark),
    createdBy: text(row.Zcruser),
    createdOn: sapDate(row.Zdcrdat),
    createdAt: sapTime(row.Ztcrtim),
    changedBy: text(row.Zupuser),
    changedOn: sapDate(row.Zdupdat),
    changedAt: sapTime(row.Ztuptim)
  };
}

const midOffice = () => ({
  service: sapServiceOf(buildConfig(), MID_OFFICE_SERVICE),
  conn: sapConnection() ?? newSapConnection('', '')
});

/** Every hedge of ZFS_ST_T001. Throws with SAP's reason when it cannot be read. */
export async function readHedges(): Promise<MoHedge[]> {
  const { service, conn } = midOffice();
  const r = await sapRequest(sapSettings(), conn, service, { path: ENTITY_SET, query: new URLSearchParams({ $format: 'json' }).toString() });
  if (r.status >= 400) throw new Error(`Mid Office hedges could not be read from SAP. ${sapErrorMessage(r.status, r.text)}`);
  let rows: unknown;
  try {
    rows = (JSON.parse(r.text) as { d?: { results?: unknown } }).d?.results;
  } catch {
    throw new Error('Mid Office hedges could not be read from SAP: the answer was not JSON. Check the SAP connection in Settings.');
  }
  if (!Array.isArray(rows)) throw new Error('Mid Office hedges could not be read from SAP: the answer had no rows.');
  return (rows as Row[]).map(toHedge).filter(h => h.id !== '');
}
