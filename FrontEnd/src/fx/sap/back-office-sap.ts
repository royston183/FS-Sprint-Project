// SAP adapter of the Back Office screens. BO002 Deal Creation reads the hedges through ZFS_ST_SRV (readHedges of
// mid-office-sap.ts, the same service and entity set) and the banks through ZFS_ST_NEW_SRV (entity set ZFS_BANKSet).
// The one write is Create deal: a PUT of the rates and the bank to the hedge, ZFS_ST_360TSet('<id>') of ZFS_ST_SRV, whose
// ABAP handler (ZCL_ZFS_ST_DPC_EXT, ZFS_ST_360TSET_UPDATE_ENTITY) checks the hedge is in status 05 without a deal, books
// the deal with BAPI_FTR_FXT_CREATE and sets the hedge to status 07. The screen calls it only once the SAP write is approved.
import { newSapConnection, sapRequest } from '@core/sap/client';
import { sapServiceOf } from '@core/sap/config';
import { odataString, sapErrorMessage } from '@core/sap/odata';
import { buildConfig, sapConnection, sapSettings } from '@/lib/client/sap-account';
import { dealInputProblem, dealPayload, createDealProblem, type DealInput } from '../hedge/back-office-rules';
import type { MoHedge } from '../hedge/mid-office-rules';
import { sortSettlements, type Settlement } from '../hedge/payment-monitor-rules';
import { sapDate } from './bu-request-sap';
import { MID_OFFICE_SERVICE, sapMessage, toHedge } from './mid-office-sap';

/** The key of the bank service in src/config/services.json. */
export const BANK_SERVICE = 'fx-banks';
const BANK_SET = 'ZFS_BANKSet';
/** The forward settlement balances of ZFS_ST_SRV, read by BO006 Payment Monitor (read only). */
const SETTLE_SET = 'FwdSettleSet';
const ENTITY_SET = 'ZFS_ST_360TSet';

type Row = Record<string, unknown>;
const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());

/** A bank the deal can be booked with: its business partner number and name. */
export interface BankChoice { id: string; name: string }

const connection = () => sapConnection() ?? newSapConnection('', '');

/** One ZFS_BANKSet row, or null when it has no partner number. */
export function toBank(row: Row): BankChoice | null {
  const id = text(row.Zbp);
  return id ? { id, name: text(row.ZbpName) || text(row.ZbpText) || id } : null;
}

/** The banks of ZFS_BANKSet, by name. Throws with SAP's reason when they cannot be read. */
export async function readBanks(): Promise<BankChoice[]> {
  const r = await sapRequest(sapSettings(), connection(), sapServiceOf(buildConfig(), BANK_SERVICE), { path: BANK_SET, query: new URLSearchParams({ $format: 'json' }).toString() });
  if (r.status >= 400) throw new Error(`The bank list could not be read from SAP. ${sapErrorMessage(r.status, r.text)}`);
  let rows: unknown;
  try {
    rows = (JSON.parse(r.text) as { d?: { results?: unknown } }).d?.results;
  } catch {
    throw new Error('The bank list could not be read from SAP: the answer was not JSON. Check the SAP connection in Settings.');
  }
  if (!Array.isArray(rows)) throw new Error('The bank list could not be read from SAP: the answer had no rows.');
  const banks = (rows as Row[]).map(toBank).filter((b): b is BankChoice => b !== null);
  return banks.sort((a, b) => a.name.localeCompare(b.name));
}

/** One FwdSettleSet row as BO006 sees a settlement. */
export function toSettlement(row: Row): Settlement {
  return {
    bukrs: text(row.Bukrs),
    rfha: text(row.Rfha),
    tradeDate: sapDate(row.TradeDate),
    valueDate: sapDate(row.ValueDate),
    bank: text(row.Bank),
    bankName: text(row.BankName),
    currency1: text(row.Currency1),
    currency2: text(row.Currency2),
    buySell: text(row.BuySell1),
    amount: text(row.Amount1),
    utilization: text(row.UtilizationAmount),
    cancellation: text(row.CancellationAmount),
    rollover: text(row.RolloverAmount),
    processed: text(row.ProcessedAmount),
    available: text(row.AvailableAmount),
    leadCurrency: text(row.LeadCurrency),
    uiStatus: text(row.UiStatus).toUpperCase()
  };
}

/** The forward deals of FwdSettleSet with their settlement status. Throws with SAP's reason when they cannot be read. */
export async function readSettlements(): Promise<Settlement[]> {
  const r = await sapRequest(sapSettings(), connection(), sapServiceOf(buildConfig(), MID_OFFICE_SERVICE), { path: SETTLE_SET, query: new URLSearchParams({ $format: 'json' }).toString() });
  if (r.status >= 400) throw new Error(`The forward settlements could not be read from SAP. ${sapErrorMessage(r.status, r.text)}`);
  let rows: unknown;
  try {
    rows = (JSON.parse(r.text) as { d?: { results?: unknown } }).d?.results;
  } catch {
    throw new Error('The forward settlements could not be read from SAP: the answer was not JSON. Check the SAP connection in Settings.');
  }
  if (!Array.isArray(rows)) throw new Error('The forward settlements could not be read from SAP: the answer had no rows.');
  return sortSettlements((rows as Row[]).map(toSettlement).filter(s => s.rfha !== ''));
}

const inFlight = new Map<string, Promise<{ hedge: MoHedge; message: string }>>();

/**
 * Books the forward deal of one hedge in SAP: PUTs the rates and the bank, then reads the hedge again, because SAP answers
 * a change without content. Throws with SAP's reason when SAP refuses it, and when the hedge read back is not in status 07
 * with a deal number. The same call made twice at once is sent once.
 */
export function createDeal(hedge: MoHedge, input: DealInput): Promise<{ hedge: MoHedge; message: string }> {
  const problem = createDealProblem(hedge) || dealInputProblem(input);
  if (problem) return Promise.reject(new Error(problem));
  const payload = dealPayload(hedge.id, input);
  const key = JSON.stringify(payload);
  const open = inFlight.get(key);
  if (open) return open;
  const run = send(hedge.id, payload).finally(() => { inFlight.delete(key); });
  inFlight.set(key, run);
  return run;
}

async function send(id: string, payload: Record<string, string>): Promise<{ hedge: MoHedge; message: string }> {
  const service = sapServiceOf(buildConfig(), MID_OFFICE_SERVICE);
  const conn = connection();
  const entity = `${ENTITY_SET}(${encodeURIComponent(odataString(id))})`;
  // No query options on a write: SAP Gateway refuses system query options such as $format on a change.
  const put = await sapRequest(sapSettings(), conn, service, { method: 'PUT', path: entity, body: JSON.stringify(payload), contentType: 'application/json', accept: 'application/json' });
  if (put.status < 200 || put.status >= 300) throw new Error(`SAP did not create the deal for hedge ${id}. ${sapErrorMessage(put.status, put.text)}`);
  const message = sapMessage(put.headers);
  const read = await sapRequest(sapSettings(), conn, service, { path: entity, query: new URLSearchParams({ $format: 'json' }).toString() });
  let row: unknown;
  try {
    row = (JSON.parse(read.text) as { d?: unknown }).d;
  } catch { /* checked below */ }
  const created = read.status < 400 && row && typeof row === 'object' ? toHedge(row as Row) : null;
  if (!created || created.id !== id || created.status !== '07' || !created.rfha) {
    throw new Error(`SAP did not confirm a deal for hedge ${id}. Refresh the list to see its current status.`);
  }
  return { hedge: created, message };
}
