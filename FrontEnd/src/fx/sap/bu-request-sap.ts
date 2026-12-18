// SAP adapter of the BU Request screens: reads the requests of ZFS_ST_T001 through the existing OData V2 service
// ZFS_ST_BU_REQ_SRV (entity set HEDGESet), through the SAP relay with the tab's SAP account. The service lists the
// requests in status 01, 02 and 03, newest first. Creating and resubmitting a request is in bu-request-write.ts; a
// Deal Approver decision is refused until its SAP write is built. A write calls SAP's own logic and never writes
// ZFS_ST_T001 itself.
import { newSapConnection, sapRequest } from '@core/sap/client';
import { sapServiceOf } from '@core/sap/config';
import { sapErrorMessage } from '@core/sap/odata';
import { buildConfig, sapConnection, sapSettings } from '@/lib/client/sap-account';
import { BU_LIMITS } from '../hedge/bu-request-rules';
import { DECISION_LIMITS } from '../hedge/deal-approver-rules';
import type { BuLookups, BuRequest, BuStatusCode } from '../hedge/types';
import { mockBuRequestService } from '../mock/bu-request-mock';

/** The key of the V2 service in src/config/services.json. */
export const BU_REQUEST_SERVICE = 'fx-bu-request';
const ENTITY_SET = 'HEDGESet';

export const WRITE_NOT_ON = 'Saving to SAP is not switched on yet. It is switched on after the screens are approved and you approve the SAP write; nothing was sent to SAP.';

const STATUS_TEXT: Record<BuStatusCode, string> = { '01': 'Request Created', '02': 'Request Confirmed', '03': 'Sent For correction' };
const STATUSES = (['01', '02', '03'] as const).map(code => ({ code, text: STATUS_TEXT[code] }));
// The business units of the SAP program (TVARVC ZFS_ST_BU_MASTER holds no entries), plus any unit found on a request.
const BASE_UNITS = ['STE-CA', 'STE-DPS', 'STE-USS', 'STE-MAR', 'STE-LAND', 'STE-TRE'];
const BASE_COMPANIES = ['9990', '9600'];

type Row = Record<string, unknown>;
const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());
const pad2 = (n: number) => String(n).padStart(2, '0');

/** `/Date(1760000000000)/` (Edm.DateTime, midnight UTC) → YYYY-MM-DD; '' when empty or not a date. */
export function sapDate(v: unknown): string {
  const m = /^\/Date\((-?\d+)/.exec(text(v));
  if (!m) return /^\d{4}-\d{2}-\d{2}/.test(text(v)) ? text(v).slice(0, 10) : '';
  const d = new Date(Number(m[1]));
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** `PT10H05M33S` (Edm.Time) → HH:MM:SS; '' when empty. */
export function sapTime(v: unknown): string {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(text(v));
  return m ? `${pad2(Number(m[1] ?? 0))}:${pad2(Number(m[2] ?? 0))}:${pad2(Number(m[3] ?? 0))}` : '';
}

const statusOf = (v: unknown): BuStatusCode => (text(v) === '02' ? '02' : text(v) === '03' ? '03' : '01');

/** One HEDGESet row as the screens see a request. Documents are not in this service. */
export function toRequest(row: Row): BuRequest {
  const status = statusOf(row.Zstatus);
  return {
    id: text(row.ZhedgeId),
    status,
    statusText: STATUS_TEXT[status],
    bu: text(row.Zbu),
    bukrs: text(row.Zbukrs),
    bookingDate: sapDate(row.ZbookingDate),
    valueDate: sapDate(row.ZvalueDate),
    currency1: text(row.Zcurrency1),
    currency2: text(row.Zcurrency2),
    buySell: text(row.ZbuySell).toUpperCase() === 'SELL' ? 'SELL' : 'BUY',
    amount: text(row.Zamount),
    rfha: text(row.Zrfha),
    remark: text(row.Zremark),
    createdBy: text(row.Zcruser),
    createdOn: sapDate(row.Zdcrdat),
    createdAt: sapTime(row.Ztcrtim),
    changedBy: text(row.Zupuser),
    changedOn: sapDate(row.Zdupdat),
    changedAt: sapTime(row.Ztuptim),
    documents: [],
    flag: row.Zflag === true || text(row.Zflag).toUpperCase() === 'X' || text(row.Zflag).toLowerCase() === 'true'
  };
}

const newest = (a: BuRequest, b: BuRequest) =>
  `${b.createdOn} ${b.createdAt} ${b.id}`.localeCompare(`${a.createdOn} ${a.createdAt} ${a.id}`);

async function read(query: Record<string, string>): Promise<BuRequest[]> {
  const cfg = buildConfig();
  const service = sapServiceOf(cfg, BU_REQUEST_SERVICE);
  const conn = sapConnection() ?? newSapConnection('', '');
  const params = new URLSearchParams({ $format: 'json', ...query });
  const r = await sapRequest(sapSettings(), conn, service, { path: ENTITY_SET, query: params.toString() });
  if (r.status >= 400) throw new Error(`BU requests could not be read from SAP. ${sapErrorMessage(r.status, r.text)}`);
  let rows: unknown;
  try {
    const data = JSON.parse(r.text) as { d?: { results?: unknown } };
    rows = data.d?.results;
  } catch {
    throw new Error('BU requests could not be read from SAP: the answer was not JSON. Check the SAP connection in Settings.');
  }
  if (!Array.isArray(rows)) throw new Error('BU requests could not be read from SAP: the answer had no rows.');
  return (rows as Row[]).map(toRequest).sort(newest);
}

/** The newest requests (status 01 to 03, as the service lists them). */
export const readRequests = (top: number = BU_LIMITS.recentRows): Promise<BuRequest[]> => read({ $top: String(top) });

/** One request by its ID, or null when SAP has none (or it is outside status 01 to 03). */
export async function readRequest(id: string): Promise<BuRequest | null> {
  const key = id.trim().replace(/'/g, "''");
  const rows = await read({ $filter: `ZhedgeId eq '${key}'`, $top: '1' });
  return rows[0] ?? null;
}

/** The lists of the screens: fixed texts and currencies, with the business units and company codes seen on the requests. */
export async function sapLookups(): Promise<BuLookups> {
  const base = await mockBuRequestService.lookups();
  let seen: BuRequest[] = [];
  try { seen = await readRequests(DECISION_LIMITS.listRows); } catch { /* the lists still work without the requests */ }
  const units = [...new Set([...BASE_UNITS, ...seen.map(r => r.bu).filter(Boolean)])].sort();
  const companies = [...new Set([...BASE_COMPANIES, ...seen.map(r => r.bukrs).filter(Boolean)])].sort();
  const currencies = [...base.currencies];
  for (const code of new Set(seen.flatMap(r => [r.currency1, r.currency2]).filter(Boolean))) {
    if (!currencies.some(c => c.code === code)) currencies.push({ code, name: code, decimals: 2 });
  }
  return {
    source: 'sap',
    defaultBukrs: base.defaultBukrs,
    statuses: STATUSES,
    businessUnits: units.map(code => ({ code, name: code })),
    companies: companies.map(code => ({ code, name: `Company code ${code}` })),
    currencies,
    docCategories: base.docCategories
  };
}
