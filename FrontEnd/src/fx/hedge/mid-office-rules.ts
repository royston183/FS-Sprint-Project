// The rules of the Mid Office screens: which hedges each screen lists (the record selection of its SAP program), the
// status texts of ZFS_ST_T002, the list filters and why each SAP action is not available yet. No SAP and no React here.

/**
 * A screen that lists hedges of ZFS_ST_T001: the Mid Office MO001 to MO004 and the Back Office BO001 to BO004, which list
 * the open forwards, the hedges waiting for their deal, the deals to correct and the terminated deals from the same
 * service. MO005 and MO006 read other SAP sources (see MO_MISSING).
 */
export type MoScreen = 'MO001' | 'MO002' | 'MO003' | 'MO004' | 'BO001' | 'BO002' | 'BO003' | 'BO004';

/** One hedge of ZFS_ST_T001 as the Mid Office screens see it. Amounts and rates are plain numbers with a dot. */
export interface MoHedge {
  id: string;
  /** Two-digit status of ZFS_ST_T002. */
  status: string;
  statusText: string;
  bu: string;
  bukrs: string;
  /** YYYY-MM-DD. */
  bookingDate: string;
  valueDate: string;
  currency1: string;
  currency2: string;
  /** BUY or SELL as SAP holds it, upper case. */
  buySell: string;
  /** Trade Value in Currency 1. */
  amount: string;
  spotRate: string;
  swapRate: string;
  fwdRate: string;
  /** The financial transaction (deal number) of SAP TRM; '' until the deal exists. */
  rfha: string;
  partner: string;
  partnerName: string;
  remark: string;
  createdBy: string;
  createdOn: string;
  createdAt: string;
  changedBy: string;
  changedOn: string;
  changedAt: string;
}

/** ZFS_ST_T002, as SAP spells it. 03 is shown as on the Front Office screens. */
export const MO_STATUS_TEXT: Readonly<Record<string, string>> = {
  '01': 'Request Created',
  '02': 'Request Confirmed',
  '03': 'Sent For correction',
  '05': 'Sent to 360T',
  '06': 'Sent for Deal Creation',
  '07': 'Forward Deal Created',
  '08': 'MT300 Sent to bank',
  '09': 'MT300 Recieved From Bank',
  '10': 'Deal Confirmed',
  '11': 'Sent For correction',
  '12': 'MT300 Incorrect',
  '13': 'MT300 Sent to bank (CNC)',
  '14': 'Deal Terminated',
  '15': 'Deal Termination Confirmed',
  '16': 'Deal Netting'
};

export const moStatusText = (code: string): string => MO_STATUS_TEXT[code] ?? (code ? `Status ${code}` : 'No status');

export type MoTone = 'neutral' | 'green' | 'amber' | 'red';
const GREEN = new Set(['02', '10', '15']);
const RED = new Set(['03', '11', '12']);
const NEUTRAL = new Set(['16']);
/** Green: done; red: needs a correction; amber: still moving; neutral: netted. */
export const moTone = (code: string): MoTone => (GREEN.has(code) ? 'green' : RED.has(code) ? 'red' : NEUTRAL.has(code) ? 'neutral' : 'amber');

/** The records each screen lists, as its SAP program selects them from ZFS_ST_T001. `statuses` null: every status. */
export const MO_SCOPE: Readonly<Record<MoScreen, { statuses: readonly string[] | null; needsDeal: boolean; program: string }>> = {
  // ZFS_ST_M003: ZSTATUS = '02'.
  MO001: { statuses: ['02'], needsDeal: false, program: 'ZFS_ST_M003' },
  // ZFS_ST_M005: ZSTATUS 07 to 12 and a deal number.
  MO002: { statuses: ['07', '08', '09', '10', '11', '12'], needsDeal: true, program: 'ZFS_ST_M005' },
  // ZFS_ST_M017: ZSTATUS = '14'.
  MO003: { statuses: ['14'], needsDeal: false, program: 'ZFS_ST_M017' },
  // ZFS_ST_M016: every hedge with a deal number.
  MO004: { statuses: null, needsDeal: true, program: 'ZFS_ST_M016' },
  // BO001 lists the forwards still open, as Open Forwards counts them: a deal number and not terminated (14, 15), the
  // forward settlement worklist the person chose. Note: ZFS_ST_M018 itself posts spot cash flows and netting (TBB1), and
  // never selects FEC status 11 or 12 forwards; the difference is recorded in APPLICATION.md.
  BO001: { statuses: ['07', '08', '09', '10', '11', '12', '13', '16'], needsDeal: true, program: 'ZFS_ST_M018' },
  // ZFS_ST_M004 (Back Office): the hedges in status 05 Sent to 360T and 06 Sent for Deal Creation, still without a deal.
  BO002: { statuses: ['05', '06'], needsDeal: false, program: 'ZFS_ST_M004' },
  // ZFS_ST_M011 (Back Office), read from its source: the deals in status 11 Sent For correction only (status 12 MT300
  // Incorrect is not selected), from ZFS_ST_FWD_CDS joined to the business partner, with a deal number.
  BO003: { statuses: ['11'], needsDeal: true, program: 'ZFS_ST_M011' },
  // ZFS_ST_M015 (Back Office), read from its source (load_list): every hedge with a deal number in status 07 to 14, joined to
  // ZFS_ST_FWD_CDS. Status 15 is not selected. The program lists the deals it can terminate and those already terminated.
  BO004: { statuses: ['07', '08', '09', '10', '11', '12', '13', '14'], needsDeal: true, program: 'ZFS_ST_M015' }
};

export function inScope(screen: MoScreen, h: MoHedge): boolean {
  const scope = MO_SCOPE[screen];
  return (!scope.needsDeal || h.rfha !== '') && (scope.statuses === null || scope.statuses.includes(h.status));
}

/** The Mid Office work screen (MO001 to MO003) that lists the hedge now, or null when none does. */
export const screenOf = (h: MoHedge): MoScreen | null => (['MO001', 'MO002', 'MO003'] as const).find(s => inScope(s, h)) ?? null;

const byValueDate = (a: MoHedge, b: MoHedge) => a.valueDate.localeCompare(b.valueDate) || a.id.localeCompare(b.id);
const byDeal = (a: MoHedge, b: MoHedge) => a.bukrs.localeCompare(b.bukrs) || a.rfha.localeCompare(b.rfha, undefined, { numeric: true }) || a.id.localeCompare(b.id);

/** The hedges of one screen, in its SAP program's order (MO001, BO001 and BO002 by value date, the others by company code and deal). */
export function hedgesFor(screen: MoScreen, rows: readonly MoHedge[]): MoHedge[] {
  return rows.filter(h => inScope(screen, h)).sort(screen === 'MO001' || screen === 'BO001' || screen === 'BO002' || screen === 'BO003' ? byValueDate : byDeal);
}

/** The status tabs of each screen; `statuses` null is every hedge of the screen. */
export const MO_TABS: Readonly<Record<MoScreen, readonly { id: string; label: string; statuses: readonly string[] | null }[]>> = {
  MO001: [],
  MO002: [
    { id: 'created', label: 'Deal created', statuses: ['07'] },
    { id: 'sent', label: 'MT300 sent', statuses: ['08'] },
    { id: 'received', label: 'MT300 received', statuses: ['09'] },
    { id: 'confirmed', label: 'Confirmed', statuses: ['10'] },
    { id: 'correction', label: 'Correction', statuses: ['11', '12'] },
    { id: 'all', label: 'All', statuses: null }
  ],
  MO003: [],
  MO004: [
    { id: 'all', label: 'All', statuses: null },
    { id: 'execution', label: 'In execution', statuses: ['05', '06'] },
    { id: 'confirmation', label: 'In confirmation', statuses: ['07', '08', '09', '13'] },
    { id: 'confirmed', label: 'Confirmed', statuses: ['10'] },
    { id: 'exceptions', label: 'Exceptions', statuses: ['03', '11', '12'] },
    { id: 'terminated', label: 'Terminated', statuses: ['14', '15'] },
    { id: 'other', label: 'Other', statuses: ['01', '02', '16'] }
  ],
  BO001: [
    { id: 'all', label: 'All', statuses: null },
    { id: 'awaiting', label: 'Awaiting confirmation', statuses: ['07', '08', '09', '13'] },
    { id: 'confirmed', label: 'Confirmed', statuses: ['10'] },
    { id: 'correction', label: 'To correct', statuses: ['11', '12'] },
    { id: 'netting', label: 'Netting', statuses: ['16'] }
  ],
  BO002: [
    { id: 'all', label: 'All', statuses: null },
    { id: 'sent', label: 'Sent to 360T', statuses: ['05'] },
    { id: 'creation', label: 'Sent for Deal Creation', statuses: ['06'] }
  ],
  BO003: [
    { id: 'all', label: 'All', statuses: null },
    { id: 'correction', label: 'Sent for correction', statuses: ['11'] }
  ],
  BO004: [
    { id: 'all', label: 'All', statuses: null },
    { id: 'open', label: 'Open deals', statuses: ['07', '08', '09', '10', '11', '12'] },
    { id: 'canc', label: 'CANC sent to bank', statuses: ['13'] },
    { id: 'terminated', label: 'Terminated', statuses: ['14'] }
  ]
};

export const inTab = (statuses: readonly string[] | null, h: MoHedge): boolean => statuses === null || statuses.includes(h.status);

/** The selection of a list. Every field is optional text; dates are YYYY-MM-DD. */
export interface MoFilter {
  search?: string;
  bukrs?: string;
  bu?: string;
  /** The bank (counterparty) name, or its number when SAP has no name. */
  bank?: string;
  /** Matches Currency 1 or Currency 2 (as ZFS_ST_M003 does). */
  currency?: string;
  bookingFrom?: string;
  bookingTo?: string;
  valueFrom?: string;
  valueTo?: string;
}

/** The bank of a hedge as the lists show it: the name SAP holds for the counterparty, else its number, else ''. */
export const bankOf = (h: MoHedge): string => h.partnerName || h.partner;

const within = (day: string, from = '', to = '') => (!from || (day !== '' && day >= from)) && (!to || (day !== '' && day <= to));

export function matchesFilter(h: MoHedge, f: MoFilter): boolean {
  const q = (f.search ?? '').trim().toLowerCase();
  const text = [h.id, h.rfha, h.bu, h.bukrs, h.partnerName, h.currency1, h.currency2, h.statusText].join(' ').toLowerCase();
  return (!q || text.includes(q))
    && (!f.bukrs || h.bukrs === f.bukrs)
    && (!f.bu || h.bu === f.bu)
    && (!f.bank || bankOf(h) === f.bank)
    && (!f.currency || h.currency1 === f.currency || h.currency2 === f.currency)
    && within(h.bookingDate, f.bookingFrom, f.bookingTo)
    && within(h.valueDate, f.valueFrom, f.valueTo);
}

/** A problem with the selection, or '' when it can be applied. */
export function checkFilter(f: MoFilter): string {
  if (f.bookingFrom && f.bookingTo && f.bookingFrom > f.bookingTo) return 'Booking Date from must not be after Booking Date to.';
  if (f.valueFrom && f.valueTo && f.valueFrom > f.valueTo) return 'Value Date from must not be after Value Date to.';
  return '';
}

/** The distinct, sorted values of one field over the rows, for a filter list. */
export const distinct = (rows: readonly MoHedge[], pick: (h: MoHedge) => string[]): string[] =>
  [...new Set(rows.flatMap(pick).filter(Boolean))].sort();

/** True when the value date is before today (YYYY-MM-DD, the local date). */
export const valueDatePassed = (h: MoHedge, today: string): boolean => h.valueDate !== '' && h.valueDate < today;

/** An action of the SAP program that this application cannot run yet, and the SAP operation that is missing. */
export interface MoUnavailableAction { label: string; reason: string }

const AFTER_APPROVAL = 'Even with that operation, SAP writes are switched on only after the screens are approved and you approve the SAP write.';
const unavailable = (labels: string[], reason: string): MoUnavailableAction[] => labels.map(label => ({ label, reason }));

/** MO001 has its own action, Send to 360T (Test) (see SEND_360T_LABEL below), so it lists none here. */
export const MO_ACTIONS: Readonly<Record<MoScreen, readonly MoUnavailableAction[]>> = {
  MO001: [],
  MO002: unavailable(['Generate MT300', 'Check bank status', 'Confirm deal', 'Reject to Front Office', 'Send back to bank'],
    `SAP offers these only as function imports of the OData V2 service ZFS_ST_MT300_NEW_SRV, which this application may only read. Missing: an OData V4 (RAP) write service with these actions. ${AFTER_APPROVAL}`),
  MO003: unavailable(['Confirm termination', 'Reject termination'],
    `ZFS_ST_M017 runs these in the SAP GUI only (Confirm settles the deal with BAPI_FTR_FXT_SETTLE); no OData service offers them. Missing: a write service for termination confirm and reject. ${AFTER_APPROVAL}`),
  MO004: [],
  BO001: unavailable(['Settle forward'],
    'ZFS_ST_M018 posts spot cash flows and netting (it submits RFTBBB00, at most 40 flows per run), not forward settlement, and no OData operation runs it. The forward settlement of ZCL_ZFS_ST_SETTLE_DPC_EXT (BAPI_FTR_FXT_SETTLE) sits behind ZFS_ST_SETTLE_SRV, whose reads end in HTTP 500 SYNTAX_ERROR. Missing: a working settlement operation; the wrapper is in records/back-office-wrappers.md. '
    + AFTER_APPROVAL),
  // BO002 has its own action, Create deal (see back-office-rules.ts).
  BO002: [],
  BO003: unavailable(['Correct deal'],
    'ZFS_ST_M011 corrects a deal in status 11 with BAPI_FTR_FXT_CHANGE (dates, amounts and rates; an updated remark is required), sets the hedge back to status 07, commits and sends a mail. No OData operation runs this. Missing: the correction operation of records/back-office-wrappers.md. '
    + AFTER_APPROVAL),
  BO004: unavailable(['Post termination'],
    'ZFS_ST_M015 sends the MT300 CANC, compares the bank answer and terminates the deal (status 13, then 14). No OData operation runs these steps. Missing: the termination operations of records/back-office-wrappers.md. '
    + AFTER_APPROVAL)
};

// MO001 Send to 360T (Test): the MarkAsSent function import of ZFS_ST_SRV, ZFS_ST_M003's send in its test mode. SAP
// checks the hedge again (lock, status 02 without a deal, company code authorization, details) and moves only that
// hedge to status 05; nothing is transmitted to 360T.
export const SEND_360T_LABEL = 'Send to 360T (Test)';
/**
 * The SAP Quality write is switched on only after you approve it separately; until then the button stays disabled and
 * no POST is sent. Change this only with that approval.
 */
export const SEND_360T_WRITE_APPROVED: boolean = true; // approved for MO001 Send to 360T (Test) only, 2026-12-18. Set false to stop.
export const SEND_360T_DONE = 'Test only. No request was transmitted to 360T.';
export const SEND_360T_WRITE_OFF = 'SAP writes are not switched on yet: Send to 360T (Test) is enabled only after you approve the SAP Quality write. Nothing is sent to SAP.';
export const SEND_360T_NOT_EXPOSED = 'SAP does not declare MarkAsSent with its input parameter HedgeId in the $metadata of ZFS_ST_SRV, so the hedge cannot be passed yet.';

/** Why one hedge cannot be sent, '' when it can: the checks of the ABAP handler that the list can show beforehand. */
export function send360tProblem(h: MoHedge): string {
  if (h.status !== '02') return `Hedge ${h.id} is not in status 02 Request Confirmed.`;
  if (h.rfha) return `Hedge ${h.id} already has deal number ${h.rfha}.`;
  if (!h.bukrs) return `Hedge ${h.id} has no company code.`;
  if (!(Number(h.amount) > 0)) return `Hedge ${h.id} has no trade value.`;
  if (!h.currency1 || !h.currency2 || h.currency1 === h.currency2) return `Hedge ${h.id} needs two different currencies.`;
  if (h.buySell !== 'BUY' && h.buySell !== 'SELL') return `Hedge ${h.id} is neither BUY nor SELL.`;
  if (!h.bookingDate || !h.valueDate) return `Hedge ${h.id} needs a booking date and a value date.`;
  return '';
}

/** The state of Send to 360T (Test) on the screen. `exposed` null: the $metadata is still being read. */
export interface Send360tState { approved: boolean; exposed: boolean | null; metadataError: string; selected: MoHedge | null; pending: boolean }

/** Why Send to 360T (Test) is disabled now, '' when it can be pressed. */
export function send360tBlocker(s: Send360tState): string {
  if (s.pending) return 'Sending the hedge to SAP…';
  if (!s.approved) return SEND_360T_WRITE_OFF;
  if (s.metadataError) return s.metadataError;
  if (s.exposed === null) return 'Checking the $metadata of ZFS_ST_SRV…';
  if (!s.exposed) return SEND_360T_NOT_EXPOSED;
  if (!s.selected) return 'Select one hedge to send.';
  return send360tProblem(s.selected);
}

/** Why MO005, MO006 and BO005 show no records yet: the SAP source their programs read has no working OData read service. */
export const MO_MISSING: Readonly<Record<'MO005' | 'MO006' | 'BO005', { program: string; source: string; needed: string[] }>> = {
  BO005: {
    program: 'ZFS_ST_M010',
    source: 'forward deals of product type 40A and transaction type 400 (deal data of VTBFHA and VTBFHAPO, cash flows of TRLV_TRANS_POS), valued at a month-end MTM date with the spot rate (rate type M of TCURR) and the swap points curve (rate type MTM of AT15), giving the valuation rate, the amount and the gain or loss in local and foreign currency, per company code (the program starts with 9600) and bank, with the FI documents already posted and their reversals',
    needed: [
      'A read service over these forward deals with their valuation: the deal and its cash flows, the spot rate and swap curve points for the MTM date, the valuation amounts, the gain or loss, and the posted and reversal FI documents. No published service exposes them (a search for MTM, FWD, VALUATION and FXT found none that fits), and the deal tables VTBFHA and VTBFHAPO have no OData view yet.',
      'For Test and Post of the MTM entries: ZFS_ST_M010 runs the valuation in SAP (fetch_report_data), and a test run only simulates while Post books the FI documents. A write service must call that same logic with a test-run flag, keep the two apart and return the SAP messages and document numbers; no OData operation does yet (records/back-office-wrappers.md). The valuation formulas stay in SAP, never in this application. It comes after the screens and the SAP write are approved.'
    ]
  },
  MO005: {
    program: 'ZFS_ST_M031 (class ZCL_FS_ST_FWD_SETTLE)',
    source: 'forward deals of ZFS_ST_FWD_CDS (product type 40A, transaction types 400, 500 and 700, statuses 03, 05, 06, 07, 09 and 10) with the available balance after utilisation (ZFS_TRMT007), cancellation (ZFS_TRMT008) and rollover (ZFS_TRMT010)',
    needed: [
      'A read service over ZFS_ST_FWD_CDS with the utilisation, cancellation and rollover sums per deal (ZFS_ST_FWD_PCR_SRV can only create: reading it answers HTTP 501).',
      'For Early Delivery, Premature Cash Settlement and Rollover: a write service that creates the deals as the program does (BAPI_FTR_FXT_CREATE), after the screens and the SAP write are approved.'
    ]
  },
  MO006: {
    program: 'ZFS_ST_M007',
    source: 'forward deals of ZFS_ST_FWD_CDS (product type 40A, transaction types 400, 500 and 700, statuses 03, 05, 06, 07, 09, 10 and 17) with their linked utilisation, cancellation and rollover deals and the approval status of ZFS_NY_TRMT006',
    needed: [
      'A read service over ZFS_ST_FWD_CDS with the linked deals, their amounts and the approval status of ZFS_NY_TRMT006. ZFS_ST_SETTLE_SRV cannot be used: reading it ends in an SAP runtime error (HTTP 500, SYNTAX_ERROR).',
      'For Approve and Reject: a write service that settles the linked deals as the program does (BAPI_FTR_SETTLE), after the screens and the SAP write are approved.',
      'Open point in SAP: ZFS_ST_M007 shows amounts from ZFS_TRMT007, 008 and 010 but writes new ones to ZFS_VISTA_T008, T009 and T010; which tables hold the truth must be confirmed first.'
    ]
  }
};
