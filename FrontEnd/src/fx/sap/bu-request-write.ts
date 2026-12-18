// SAP write adapter of the BU Request Screen (FO001): creates and resubmits a request through the existing OData V2
// service ZFS_ST_BU_REQ_SRV (entity set HEDGESet). SAP's own handler (ZCL_ZFS_ST_BU_REQ_DPC_EXT) validates, numbers the
// request, saves it, commits and sends the approver mail; this file only sends the fields and shows what SAP answers.
// Success is shown only when SAP answers with the saved request. Each call is one plain POST or PUT (never a $batch
// changeset: the handler commits itself), and the same request sent twice while the first is open is sent once.
import { newSapConnection, sapRequest } from '@core/sap/client';
import { sapServiceOf } from '@core/sap/config';
import { sapErrorMessage } from '@core/sap/odata';
import { buildConfig, sapConnection, sapSettings } from '@/lib/client/sap-account';
import { validateBuRequest } from '../hedge/bu-request-rules';
import type { BuFieldError, BuLookups, BuPendingFile, BuRequestInput, BuSubmitResult } from '../hedge/types';

const SERVICE = 'fx-bu-request';
const ENTITY_SET = 'HEDGESet';

type Row = Record<string, unknown>;

/** A message SAP returned (the sap-message header, or an error detail). */
export interface SapMessage { text: string; severity: string; target: string }

const FIELD_OF_TARGET: Record<string, BuFieldError['field']> = {
  zbu: 'bu', zbukrs: 'bukrs', zbookingdate: 'bookingDate', zvaluedate: 'valueDate', zcurrency1: 'currency1',
  zcurrency2: 'currency2', zbuysell: 'buySell', zamount: 'amount', zrfha: 'rfha'
};

/** The form field a SAP message target (a property name such as ZbookingDate) belongs to, or '' when none. */
export function fieldOfTarget(target: string): BuFieldError['field'] | '' {
  const name = target.trim().replace(/^\/?(?:HEDGESet\/)?/i, '').toLowerCase();
  return FIELD_OF_TARGET[name] ?? '';
}

/** The properties SAP expects. Dates as Edm.DateTime, the amount as Edm.Decimal text; the ID only on a change. */
export function buPayload(clean: BuRequestInput, id?: string): Row {
  return {
    ...(id ? { ZhedgeId: id } : {}),
    Zbu: clean.bu,
    Zbukrs: clean.bukrs,
    ZbookingDate: `${clean.bookingDate}T00:00:00`,
    ZvalueDate: `${clean.valueDate}T00:00:00`,
    Zcurrency1: clean.currency1,
    Zcurrency2: clean.currency2,
    ZbuySell: clean.buySell,
    Zamount: clean.amount,
    Zrfha: clean.rfha
  };
}

const severityOf = (v: unknown): string => {
  const s = String(v ?? '').toLowerCase();
  return s === 'e' ? 'error' : s === 'w' ? 'warning' : s === 's' ? 'success' : s === 'i' ? 'info' : s;
};

/** The messages of the `sap-message` header: the leading message first, then its details. */
export function parseSapMessages(header: string | null): SapMessage[] {
  if (!header) return [];
  try {
    const m = JSON.parse(header) as { message?: string; severity?: string; target?: string; details?: { message?: string; severity?: string; target?: string }[] };
    const all = [{ message: m.message, severity: m.severity, target: m.target }, ...(m.details ?? [])];
    return all.filter(x => x.message).map(x => ({ text: String(x.message), severity: severityOf(x.severity), target: String(x.target ?? '') }));
  } catch {
    return [];
  }
}

/** The error SAP raised: its messages with the field each belongs to, and one line for the form. */
export function parseSapError(status: number, body: string): { message: string; errors: BuFieldError[] } {
  const errors: BuFieldError[] = [];
  let main = '';
  try {
    const e = (JSON.parse(body) as { error?: { message?: { value?: string }; innererror?: { errordetails?: { message?: string; severity?: string; target?: string }[] } } }).error;
    main = e?.message?.value ?? '';
    for (const d of e?.innererror?.errordetails ?? []) {
      if (!d.message || severityOf(d.severity) === 'success' || severityOf(d.severity) === 'info') continue;
      const field = fieldOfTarget(d.target ?? '');
      if (field && !errors.some(x => x.field === field && x.message === d.message)) errors.push({ field, message: d.message });
    }
  } catch { /* not JSON: the generic text below */ }
  const message = errors[0]?.message ?? (main || sapErrorMessage(status, body));
  return { message: `SAP did not save the request. ${message}`, errors };
}

const mailOf = (messages: SapMessage[]): string => messages.find(m => /e-?mail/i.test(m.text))?.text ?? '';

/** What SAP says about the documents: no upload path is connected yet, so nothing is claimed. */
function documentsNote(files: BuPendingFile[]): string {
  return files.length
    ? `${files.length} document(s) were checked but not sent to SAP: the document upload to SAP is not connected yet. Attach them in SAP (ZFS_ST_M001) for now.`
    : '';
}

const inFlight = new Map<string, Promise<BuSubmitResult>>();

/** Runs `send` once for the same key while an earlier call with that key is still open. */
function once(key: string, send: () => Promise<BuSubmitResult>): Promise<BuSubmitResult> {
  const open = inFlight.get(key);
  if (open) return open;
  const run = send().finally(() => { inFlight.delete(key); });
  inFlight.set(key, run);
  return run;
}

async function write(method: 'POST' | 'PUT', path: string, body: Row) {
  const service = sapServiceOf(buildConfig(), SERVICE);
  const conn = sapConnection() ?? newSapConnection('', '');
  // No query options on a write: SAP Gateway refuses system query options such as $format on a create or change. The
  // Accept header asks for JSON instead.
  return sapRequest(sapSettings(), conn, service, {
    method, path, body: JSON.stringify(body), contentType: 'application/json', accept: 'application/json'
  });
}

function failed(e: unknown): BuSubmitResult {
  const reason = e instanceof Error ? e.message : 'unknown error';
  return { ok: false, message: `The request could not be sent to SAP, nothing was saved. ${reason}`, errors: [] };
}

/** Create a request in SAP (status 01). */
export function submitRequest(input: BuRequestInput, files: BuPendingFile[], lookups: BuLookups): Promise<BuSubmitResult> {
  const checked = validateBuRequest(input, lookups);
  if (checked.errors.length) return Promise.resolve({ ok: false, message: checked.errors[0].message, errors: checked.errors });
  const payload = buPayload(checked.clean);
  return once(`new:${JSON.stringify(payload)}`, async () => {
    try {
      const r = await write('POST', ENTITY_SET, payload);
      if (r.status !== 201 && r.status !== 200) return { ok: false, ...parseSapError(r.status, r.text) };
      let id = '';
      try { id = String((JSON.parse(r.text) as { d?: { ZhedgeId?: string } }).d?.ZhedgeId ?? '').trim(); } catch { /* checked below */ }
      if (!id) return { ok: false, message: 'SAP answered without a request number, so nothing is shown as saved. Check the list in SAP.', errors: [] };
      const messages = parseSapMessages(r.headers.get('sap-message'));
      return { ok: true, id, message: messages[0]?.text ?? `BU Request ${id} created.`, documentsMessage: documentsNote(files), mailMessage: mailOf(messages) };
    } catch (e) {
      return failed(e);
    }
  });
}

/** Correct a request that SAP sent back (status 03); SAP returns it to status 01 under the same ID. */
export function resubmitRequest(id: string, input: BuRequestInput, files: BuPendingFile[], lookups: BuLookups): Promise<BuSubmitResult> {
  const checked = validateBuRequest(input, lookups);
  if (checked.errors.length) return Promise.resolve({ ok: false, message: checked.errors[0].message, errors: checked.errors });
  const payload = buPayload(checked.clean, id);
  return once(`change:${JSON.stringify(payload)}`, async () => {
    try {
      const r = await write('PUT', `${ENTITY_SET}('${id.replace(/'/g, "''")}')`, payload);
      if (r.status < 200 || r.status >= 300) return { ok: false, ...parseSapError(r.status, r.text) };
      const messages = parseSapMessages(r.headers.get('sap-message'));
      return { ok: true, id, message: messages[0]?.text ?? `BU Request ${id} corrected and resubmitted.`, documentsMessage: documentsNote(files), mailMessage: mailOf(messages) };
    } catch (e) {
      return failed(e);
    }
  });
}
