// The rules of the Back Office screens that write to SAP. BO002 Deal Creation: the hedges ZFS_ST_M004 lists (status 05 Sent
// to 360T and 06 Sent for Deal Creation, see MO_SCOPE.BO002), and the checks of Create deal, which PUTs the rates and the
// bank to the hedge in the existing OData V2 service ZFS_ST_SRV: its handler books the forward deal (BAPI_FTR_FXT_CREATE,
// product type 40A, transaction type 400) and moves the hedge from status 05 to 07. No SAP and no React here.
import type { MoHedge } from './mid-office-rules';

export const DEAL_CREATE_LABEL = 'Create deal';
/**
 * The SAP Quality write is switched on only after the screens are approved and you approve the SAP write; until then the
 * button stays disabled and no PUT is sent. Change this only with that approval.
 */
export const DEAL_CREATE_WRITE_APPROVED: boolean = false;
export const DEAL_CREATE_WRITE_OFF = 'SAP writes are not switched on yet: Create deal is enabled only after you approve the SAP Quality write. Nothing is sent to SAP.';

/** What the person types: rates as plain decimals with a dot, and the bank partner number chosen from the bank list. */
export interface DealInput { spotRate: string; swapRate: string; forwardRate: string; bank: string }

export const EMPTY_DEAL_INPUT: DealInput = { spotRate: '', swapRate: '', forwardRate: '', bank: '' };

const DECIMAL = /^-?\d{1,9}([.]\d{1,6})?$/;

/** A rate as a number, or null when it is not a plain decimal with a dot (at most 9 digits before and 6 after it). */
export function parseRate(value: string): number | null {
  const v = value.trim();
  return DECIMAL.test(v) ? Number(v) : null;
}

/**
 * Why a hedge cannot get its deal now, '' when it can: the checks of SAP's handler that the list can show beforehand.
 * SAP's service creates the deal only from status 05; M004 also lists status 06, which the service does not accept.
 */
export function createDealProblem(h: MoHedge): string {
  if (h.rfha) return `Hedge ${h.id} already has deal number ${h.rfha}.`;
  if (h.status === '06') return `Hedge ${h.id} is in status 06 Sent for Deal Creation: ZFS_ST_M004 creates its deal, but SAP's OData service creates a deal only from status 05 Sent to 360T. The status 06 deal creation needs the wrapper in records/back-office-wrappers.md.`;
  if (h.status !== '05') return `Hedge ${h.id} is not in status 05 Sent to 360T.`;
  if (!h.bukrs || !h.bookingDate || !h.valueDate || !h.currency1 || !h.currency2 || !(Number(h.amount) > 0)) return `Hedge ${h.id} is incomplete: SAP needs its company code, dates, currencies and trade value.`;
  if (h.currency1 === h.currency2 || h.bookingDate > h.valueDate) return `Hedge ${h.id} has invalid dates or currencies.`;
  if (h.buySell !== 'BUY' && h.buySell !== 'SELL') return `Hedge ${h.id} is neither BUY nor SELL.`;
  return '';
}

/** Why the typed rates and bank cannot be sent, '' when they can. */
export function dealInputProblem(i: DealInput): string {
  const spot = parseRate(i.spotRate);
  if (spot === null || spot <= 0) return 'Enter the spot rate as a positive decimal with a dot, for example 84.1250.';
  if (i.swapRate.trim() && parseRate(i.swapRate) === null) return 'The swap rate must be a decimal with a dot, for example 0.1250.';
  const forward = i.forwardRate.trim() ? parseRate(i.forwardRate) : null;
  if (i.forwardRate.trim() && (forward === null || forward <= 0)) return 'The forward rate must be a positive decimal with a dot.';
  if (i.swapRate.trim() && !i.forwardRate.trim()) return 'Enter the forward rate too: without it SAP uses the spot rate and ignores the swap rate.';
  if (!i.bank) return 'Choose the bank the deal is booked with.';
  return '';
}

/** The properties sent to the hedge: SAP's names, rates as decimal text. With no forward rate SAP books at the spot rate and clears the swap rate. */
export function dealPayload(id: string, i: DealInput): Record<string, string> {
  const spot = i.spotRate.trim();
  const forward = i.forwardRate.trim() || spot;
  return { ZhedgeId: id, ZspotRate: spot, ZswapRate: i.forwardRate.trim() ? i.swapRate.trim() || '0' : '0', ZfwdRate: forward, Zbp: i.bank };
}

export interface DealCreateState { approved: boolean; selected: MoHedge | null; input: DealInput; banksReady: boolean; banksError: string; pending: boolean }

/** Why Create deal is disabled now, '' when it can be pressed. */
export function createDealBlocker(s: DealCreateState): string {
  if (s.pending) return 'Creating the deal in SAP…';
  if (!s.approved) return DEAL_CREATE_WRITE_OFF;
  if (s.banksError) return s.banksError;
  if (!s.banksReady) return 'Reading the bank list from SAP…';
  if (!s.selected) return 'Select one hedge to create its deal.';
  return createDealProblem(s.selected) || dealInputProblem(s.input);
}

/** What the SAP service does and does not do compared with ZFS_ST_M004, shown on the screen. */
export const DEAL_CREATE_NOTE = 'SAP books the deal as product type 40A, transaction type 400 and moves the hedge to status 07 Forward Deal Created. ZFS_ST_M004 also sets the valuation class and the dealer, sends the notification mail and stores the documents: those parts are not done from this screen.';
