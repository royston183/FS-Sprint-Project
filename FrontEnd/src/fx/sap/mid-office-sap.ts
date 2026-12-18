// SAP adapter of the Mid Office screens: reads the hedges of ZFS_ST_T001 through the existing OData V2 service
// ZFS_ST_SRV (entity set ZFS_ST_360TSet), through the SAP relay with the tab's SAP account, the same way the BU Request
// screens read ZFS_ST_BU_REQ_SRV. The service returns every hedge at once (it does not page, filter or sort), so each
// screen applies its SAP program's selection in the browser (../hedge/mid-office-rules.ts).
// The one write is MO001's Send to 360T (Test): the POST function import MarkAsSent of the same service ZFS_ST_SRV,
// whose ABAP handler (ZCL_ZFS_ST_DPC_EXT) locks the hedge, checks it is still in status 02 without a deal, checks the
// company code authorization and the hedge's details, and moves only that hedge from status 02 to 05. Nothing is
// transmitted to 360T. The screen calls it only once the SAP write is approved.
import { newSapConnection, sapRequest } from '@core/sap/client';
import { sapServiceOf } from '@core/sap/config';
import { odataString, sapErrorMessage } from '@core/sap/odata';
import { buildConfig, sapConnection, sapSettings } from '@/lib/client/sap-account';
import { moStatusText, type MoHedge } from '../hedge/mid-office-rules';
import { sapDate, sapTime } from './bu-request-sap';

/** The key of the V2 service in src/config/services.json. */
export const MID_OFFICE_SERVICE = 'fx-mid-office';
const ENTITY_SET = 'ZFS_ST_360TSet';
/** The POST function import of ZFS_ST_SRV, spelled exactly as SAP exposes it. */
export const MARK_AS_SENT_OPERATION = 'MarkAsSent';
/** Its input parameter: the hedge ID (Edm.String, at most 10 characters). */
export const MARK_AS_SENT_PARAMETER = 'HedgeId';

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

/** What the active $metadata of ZFS_ST_SRV says about MarkAsSent and its HedgeId parameter. */
export interface MarkAsSentSupport {
  /** The function import is declared. */
  operation: boolean;
  /** It declares HedgeId as Edm.String. */
  hedgeId: boolean;
  /** HedgeId's MaxLength, '' when not declared. */
  maxLength: string;
}

const attr = (tag: string, name: string): string => new RegExp(`\\b${name}="([^"]*)"`).exec(tag)?.[1] ?? '';

/** Reads MarkAsSent and its parameters from the text of a V2 $metadata document. */
export function markAsSentSupportOf(xml: string): MarkAsSentSupport {
  const none: MarkAsSentSupport = { operation: false, hedgeId: false, maxLength: '' };
  for (const m of xml.matchAll(/<FunctionImport\b([^>]*?)(\/?)>/g)) {
    if (attr(m[1], 'Name') !== MARK_AS_SENT_OPERATION) continue;
    if (m[2] === '/') return { ...none, operation: true };
    const start = (m.index ?? 0) + m[0].length;
    const end = xml.indexOf('</FunctionImport>', start);
    const body = xml.slice(start, end < 0 ? undefined : end);
    const param = [...body.matchAll(/<Parameter\b[^>]*>/g)].map(p => p[0]).find(p => attr(p, 'Name') === MARK_AS_SENT_PARAMETER);
    return { operation: true, hedgeId: param !== undefined && attr(param, 'Type') === 'Edm.String', maxLength: param ? attr(param, 'MaxLength') : '' };
  }
  return none;
}

/** Reads the active $metadata of ZFS_ST_SRV (a GET; nothing changes in SAP). */
export async function readMarkAsSentSupport(): Promise<MarkAsSentSupport> {
  const { service, conn } = midOffice();
  const r = await sapRequest(sapSettings(), conn, service, { path: '$metadata' });
  if (r.status >= 400) throw new Error(`The $metadata of ZFS_ST_SRV could not be read. ${sapErrorMessage(r.status, r.text)}`);
  return markAsSentSupportOf(r.text);
}

/** The message SAP returns in its sap-message header (the success message of the handler), or ''. */
export function sapMessage(headers: Headers | undefined): string {
  const raw = headers?.get('sap-message');
  if (!raw) return '';
  try {
    const m = (JSON.parse(raw) as { message?: unknown }).message;
    return typeof m === 'string' ? m.trim() : '';
  } catch {
    return '';
  }
}

/**
 * Moves one hedge from status 02 to 05 through MarkAsSent (POST, with the session's CSRF token, as sapRequest handles
 * it) and returns the hedge as SAP answers it, with SAP's message. Throws with SAP's reason when SAP refuses it, and
 * when SAP's answer does not show the hedge in status 05. Nothing is transmitted to 360T.
 * The core client lets only OData system options through its query, so the parameter rides in the path's query part.
 */
export async function markAsSent(hedgeId: string): Promise<{ hedge: MoHedge; message: string }> {
  const id = hedgeId.trim();
  if (!id || id.length > 10) throw new Error('Send to 360T needs one hedge ID of at most 10 characters.');
  const { service, conn } = midOffice();
  const r = await sapRequest(sapSettings(), conn, service, {
    method: 'POST',
    path: `${MARK_AS_SENT_OPERATION}?${MARK_AS_SENT_PARAMETER}=${encodeURIComponent(odataString(id)).replace(/'/g, '%27')}`
  });
  if (r.status >= 400) throw new Error(`SAP did not mark hedge ${id} as sent. ${sapErrorMessage(r.status, r.text)}`);
  let row: unknown;
  try {
    row = (JSON.parse(r.text) as { d?: unknown }).d;
  } catch {
    throw new Error(`SAP answered for hedge ${id} without JSON. Refresh the list to see its current status.`);
  }
  const hedge = row && typeof row === 'object' ? toHedge(row as Row) : null;
  if (!hedge || hedge.id !== id || hedge.status !== '05') {
    throw new Error(`SAP did not confirm that hedge ${id} moved to status 05. Refresh the list to see its current status.`);
  }
  return { hedge, message: sapMessage(r.headers) };
}
