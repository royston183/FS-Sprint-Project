// MOCK adapter of the BU Request service. It stands in for SAP (ZFS_ST_M001 and the RAP read service that is still to
// be published) so the screen can be built and approved first. Nothing here reaches SAP; the data lives in this
// module's memory and is gone on reload. Lists and rows are sample values, labelled "Mock data" on the screen:
//   - statuses: ZFS_ST_T002 as read from DS4 on 2026-12-16;
//   - business units: the fallback list of the SAP program (TVARVC ZFS_ST_BU_MASTER holds no entries);
//   - company code 9990: the only code enabled in ZFS_DEMO_T123; document type D02 Internal Documents (C64);
//   - currencies: a small subset of TCURC / TCURX;
//   - requests: made-up examples.
import { BU_LIMITS, canEdit, summarise, validateBuRequest, validateFiles } from '../hedge/bu-request-rules';
import { localTime, localToday } from '../hedge/dates';
import type { BuRequestService } from '../hedge/service';
import type { BuLookups, BuPendingFile, BuRequest, BuRequestInput, BuStatusCode, BuSubmitResult } from '../hedge/types';

const LOOKUPS: BuLookups = {
  source: 'mock',
  defaultBukrs: '9990',
  statuses: [
    { code: '01', text: 'Request Created' },
    { code: '02', text: 'Request Confirmed' },
    { code: '03', text: 'Sent For correction' }
  ],
  businessUnits: ['STE-CA', 'STE-DPS', 'STE-USS', 'STE-MAR', 'STE-LAND', 'STE-TRE'].map(code => ({ code, name: code })),
  companies: [{ code: '9990', name: 'Company code 9990' }],
  currencies: [
    { code: 'AUD', name: 'Australian Dollar', decimals: 2 },
    { code: 'CHF', name: 'Swiss Franc', decimals: 2 },
    { code: 'CNY', name: 'Chinese Yuan', decimals: 2 },
    { code: 'EUR', name: 'Euro', decimals: 2 },
    { code: 'GBP', name: 'Pound Sterling', decimals: 2 },
    { code: 'HKD', name: 'Hong Kong Dollar', decimals: 2 },
    { code: 'INR', name: 'Indian Rupee', decimals: 2 },
    { code: 'JPY', name: 'Japanese Yen', decimals: 0 },
    { code: 'SGD', name: 'Singapore Dollar', decimals: 2 },
    { code: 'USD', name: 'US Dollar', decimals: 2 }
  ],
  docCategories: [{ code: 'D02', name: 'Internal Documents', required: false }]
};

const statusText = (code: BuStatusCode): string => LOOKUPS.statuses.find(s => s.code === code)?.text ?? code;

function seed(): BuRequest[] {
  const base = { bukrs: '9990', rfha: '', remark: '', changedBy: '', changedOn: '', changedAt: '' };
  return [
    {
      ...base, id: '0000000003', status: '03', statusText: statusText('03'), bu: 'STE-CA', bookingDate: '2026-12-10', valueDate: '2027-03-10',
      currency1: 'USD', currency2: 'SGD', buySell: 'BUY', amount: '2500000.00', createdBy: 'Front Office User', createdOn: '2026-12-10', createdAt: '09:42:10',
      changedBy: 'Deal Approver', changedOn: '2026-12-11', changedAt: '11:05:31', remark: 'Mock remark: please check the Value Date against the exposure.', documents: []
    },
    {
      ...base, id: '0000000002', status: '02', statusText: statusText('02'), bu: 'STE-DPS', bookingDate: '2026-12-08', valueDate: '2027-01-08',
      currency1: 'EUR', currency2: 'USD', buySell: 'SELL', amount: '1000000.00', createdBy: 'Front Office User', createdOn: '2026-12-08', createdAt: '14:20:03',
      documents: [{ code: 'MOCK-0002-1', name: 'exposure-note.pdf', date: '2026-12-08', typeCode: 'D02', typeText: 'Internal Documents' }]
    },
    {
      ...base, id: '0000000001', status: '01', statusText: statusText('01'), bu: 'STE-MAR', bookingDate: '2026-12-07', valueDate: '2027-02-05',
      currency1: 'USD', currency2: 'JPY', buySell: 'BUY', amount: '500000', createdBy: 'Front Office User', createdOn: '2026-12-07', createdAt: '16:48:55', documents: []
    }
  ];
}

let store: BuRequest[] = seed();

/** Back to the three sample requests (tests). */
export function resetBuRequestMock(): void { store = seed(); }

/** The requests of this session, shared with the Deal Approver mock so a request raised in FO001 can be decided in FO002. */
export function requestStore(): BuRequest[] { return store; }

function nextId(): string {
  const max = store.reduce((m, r) => Math.max(m, Number(r.id)), 0);
  return String(max + 1).padStart(10, '0');
}

const newest = (a: BuRequest, b: BuRequest) =>
  `${b.createdOn} ${b.createdAt} ${b.id}`.localeCompare(`${a.createdOn} ${a.createdAt} ${a.id}`);

const MAIL = 'E-mail to the approver is not sent from the web app yet (mock).';

function documentsOf(id: string, files: BuPendingFile[]) {
  return files.map((f, i) => ({
    code: `MOCK-${id}-${Date.now()}-${i + 1}`,
    name: f.name,
    date: f.date || localToday(),
    typeCode: f.typeCode,
    typeText: LOOKUPS.docCategories.find(c => c.code === f.typeCode)?.name ?? f.typeCode
  }));
}

function failure(errors: ReturnType<typeof validateBuRequest>['errors']): BuSubmitResult {
  return { ok: false, message: summarise(errors), errors };
}

export const mockBuRequestService: BuRequestService = {
  source: 'mock',
  lookups: async () => LOOKUPS,
  list: async () => store.filter(r => ['01', '02', '03'].includes(r.status)).sort(newest).slice(0, BU_LIMITS.recentRows).map(r => ({ ...r })),
  get: async id => { const r = store.find(x => x.id === id); return r ? { ...r } : null; },

  submit: async (input: BuRequestInput, files: BuPendingFile[], user: string) => {
    const checked = validateBuRequest(input, LOOKUPS);
    if (checked.errors.length) return failure(checked.errors);
    const fileErrors = validateFiles(files, LOOKUPS);
    if (fileErrors.length) return { ok: false, message: fileErrors[0].message, errors: fileErrors };
    const id = nextId();
    const c = checked.clean;
    store.push({
      id, status: '01', statusText: statusText('01'), bu: c.bu, bukrs: c.bukrs, bookingDate: c.bookingDate, valueDate: c.valueDate,
      currency1: c.currency1, currency2: c.currency2, buySell: c.buySell as BuRequest['buySell'], amount: c.amount, rfha: c.rfha, remark: '',
      createdBy: user, createdOn: localToday(), createdAt: localTime(), changedBy: '', changedOn: '', changedAt: '', documents: documentsOf(id, files)
    });
    return { ok: true, id, message: `BU Request ${id} created successfully.`, documentsMessage: files.length ? `${files.length} document(s) stored (mock).` : '', mailMessage: MAIL };
  },

  resubmit: async (id: string, input: BuRequestInput, files: BuPendingFile[], user: string) => {
    const current = store.find(r => r.id === id);
    if (!current) return { ok: false, message: `BU Request ${id} does not exist.`, errors: [] };
    if (!canEdit(current)) return { ok: false, message: `BU Request ${id} is not in status 03 and cannot be edited.`, errors: [] };
    const checked = validateBuRequest(input, LOOKUPS);
    if (checked.errors.length) return failure(checked.errors);
    const fileErrors = validateFiles(files, LOOKUPS, current.documents.map(d => d.typeCode));
    if (fileErrors.length) return { ok: false, message: fileErrors[0].message, errors: fileErrors };
    const c = checked.clean;
    // As in SAP's update_bu_request: the business fields change and the status goes back to 01; remark, rates and partner stay.
    Object.assign(current, {
      status: '01', statusText: statusText('01'), bu: c.bu, bukrs: c.bukrs, bookingDate: c.bookingDate, valueDate: c.valueDate,
      currency1: c.currency1, currency2: c.currency2, buySell: c.buySell, amount: c.amount, rfha: c.rfha,
      changedBy: user, changedOn: localToday(), changedAt: localTime(), documents: [...current.documents, ...documentsOf(id, files)]
    });
    return { ok: true, id, message: `BU Request ${id} corrected and resubmitted for approval.`, documentsMessage: files.length ? `${files.length} document(s) stored (mock).` : '', mailMessage: MAIL };
  }
};
