// The checks of the BU Request Screen, with the same texts as SAP program ZFS_ST_M001 (forms validate_request,
// validate_bu, validate_company_code, validate_dates, validate_currency, validate_buy_sell, validate_amount,
// validate_rfha, check_required_docs, upload_one_pdf). The screen runs them before every Submit; SAP stays the
// authority once the live service is connected, so the text SAP returns is shown as it comes.
import { parseDate } from '@/lib/fields/parse';
import type { BuFieldError, BuLookups, BuPendingFile, BuRequest, BuRequestInput } from './types';

export const BU_LIMITS = {
  /** ZFS_ST_T001-ZBU, TEXT30. */
  buLength: 30,
  /** ZFS_ST_T001-ZRFHA, TB_RFHA, 13 characters. */
  rfhaLength: 13,
  /** ZAMOUNT is CURR 17,2: 15 digits before the decimals. */
  amountDigits: 15,
  /** gc_dms_max_kb: a PDF may be up to 5 MB. */
  maxFileKb: 5120,
  /** gc_dms_max_files: PDFs per submission. */
  maxFiles: 10,
  /** gc_recent_rows: the list shows the last 100 requests. */
  recentRows: 100
} as const;

/** Only a request that was sent for correction (status 03) can be changed. */
export const EDIT_STATUS = '03';
export const canEdit = (request: Pick<BuRequest, 'status'>): boolean => request.status === EDIT_STATUS;

const err = (field: BuFieldError['field'], message: string): BuFieldError => ({ field, message });

/** Decimals a Trade Value may carry: those of Currency 1 (TCURX), at most 2, as in the program. */
export function amountScale(lookups: Pick<BuLookups, 'currencies'>, currency1: string): number {
  const found = lookups.currencies.find(c => c.code === currency1.trim().toUpperCase());
  return Math.min(2, found ? found.decimals : 2);
}

function checkCurrency(value: string, field: 'currency1' | 'currency2', label: string, lookups: BuLookups, errors: BuFieldError[]): string {
  const text = value.replace(/\s/g, '').toUpperCase();
  if (!text) { errors.push(err(field, `${label} is mandatory.`)); return ''; }
  if (text.length > 5) { errors.push(err(field, `${label} ${text} is invalid.`)); return ''; }
  if (!lookups.currencies.some(c => c.code === text)) { errors.push(err(field, `${label} ${text} does not exist in TCURC.`)); return ''; }
  return text;
}

function checkDates(booking: string, value: string, errors: BuFieldError[]): void {
  const iso = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? parseDate(v) : null);
  let okBooking = false, okValue = false;
  if (!booking) errors.push(err('bookingDate', 'Booking Date is mandatory.'));
  else if (!iso(booking)) errors.push(err('bookingDate', 'Booking Date is not a valid date.'));
  else okBooking = true;
  if (!value) errors.push(err('valueDate', 'Value Date is mandatory.'));
  else if (!iso(value)) errors.push(err('valueDate', 'Value Date is not a valid date.'));
  else okValue = true;
  if (okBooking && okValue && value < booking) errors.push(err('valueDate', 'Value Date cannot be before the Booking Date.'));
}

function checkAmount(raw: string, scale: number, errors: BuFieldError[]): string {
  const text = raw.replace(/,/g, '').replace(/\s/g, '');
  if (!text) { errors.push(err('amount', 'Trade Value is mandatory.')); return ''; }
  const pattern = scale > 0 ? new RegExp(`^\\d{1,${BU_LIMITS.amountDigits}}(\\.\\d{1,${scale}})?$`) : new RegExp(`^\\d{1,${BU_LIMITS.amountDigits}}$`);
  if (!pattern.test(text)) { errors.push(err('amount', `Trade Value must be numeric with at most ${scale} decimal places.`)); return ''; }
  if (Number(text) <= 0) { errors.push(err('amount', 'Trade Value must be greater than zero.')); return ''; }
  return text;
}

export interface BuChecked { errors: BuFieldError[]; clean: BuRequestInput }

/**
 * validate_request: every field, in the order of the SAP program. `clean` holds the values as they are saved
 * (trimmed, upper case where SAP translates, Trade Value without grouping); it is only complete when `errors` is empty.
 */
export function validateBuRequest(input: BuRequestInput, lookups: BuLookups): BuChecked {
  const errors: BuFieldError[] = [];

  const bu = input.bu.trim().replace(/\s+/g, ' ');
  if (!bu) errors.push(err('bu', 'Business Unit is mandatory.'));
  else if (bu.length > BU_LIMITS.buLength) errors.push(err('bu', 'Business Unit is too long for ZBU.'));
  else if (!lookups.businessUnits.some(b => b.code === bu)) errors.push(err('bu', `Business Unit ${bu} is not permitted.`));

  const bukrs = input.bukrs.replace(/\s/g, '').toUpperCase();
  if (!bukrs) errors.push(err('bukrs', 'Company Code is mandatory.'));
  else if (bukrs.length > 4) errors.push(err('bukrs', `Company Code ${bukrs} is invalid.`));
  else if (!lookups.companies.some(c => c.code === bukrs)) errors.push(err('bukrs', `No authorization for company code ${bukrs}.`));

  checkDates(input.bookingDate.trim(), input.valueDate.trim(), errors);

  const currency1 = checkCurrency(input.currency1, 'currency1', 'Curr1', lookups, errors);
  const currency2 = checkCurrency(input.currency2, 'currency2', 'Curr2', lookups, errors);
  if (currency1 && currency1 === currency2) errors.push(err('currency2', 'Curr1 and Curr2 must be different.'));

  const buySell = input.buySell.replace(/\s/g, '').toUpperCase();
  if (buySell !== 'BUY' && buySell !== 'SELL') errors.push(err('buySell', 'Buy / Sell must be BUY or SELL.'));

  const amount = checkAmount(input.amount, amountScale(lookups, currency1 || input.currency1), errors);

  const rfha = input.rfha.replace(/\s/g, '').toUpperCase();
  if (rfha && !/^[A-Z0-9]+$/.test(rfha)) errors.push(err('rfha', 'Financial Transaction may contain letters and digits only.'));
  else if (rfha.length > BU_LIMITS.rfhaLength) errors.push(err('rfha', `Financial Transaction is longer than ${BU_LIMITS.rfhaLength} characters.`));

  return {
    errors,
    clean: { bu, bukrs, bookingDate: input.bookingDate.trim(), valueDate: input.valueDate.trim(), amount, currency1, currency2, buySell, rfha }
  };
}

/** The message SAP shows above the form: the first error and how many more there are. */
export function summarise(errors: BuFieldError[], action = 'create request'): string {
  if (!errors.length) return '';
  const more = errors.length - 1;
  return `Unable to ${action}. ${errors[0].message}${more > 0 ? ` (${more} more)` : ''}`;
}

/** upload_one_pdf and check_required_docs: PDF only, 5 MB, 10 files, every required type attached or already stored. */
export function validateFiles(files: BuPendingFile[], lookups: Pick<BuLookups, 'docCategories'>, storedTypes: readonly string[] = []): BuFieldError[] {
  const errors: BuFieldError[] = [];
  if (files.length > BU_LIMITS.maxFiles) errors.push(err('documents', `Attach at most ${BU_LIMITS.maxFiles} PDF documents per submission.`));
  for (const f of files) {
    if (f.size === 0 || f.size > BU_LIMITS.maxFileKb * 1024) errors.push(err('documents', `${f.name} was empty or too large.`));
    else if (!/.+\.pdf$/i.test(f.name) || f.signature !== '%PDF') errors.push(err('documents', `${f.name} is not a PDF document.`));
  }
  const missing = lookups.docCategories
    .filter(c => c.required && !files.some(f => f.typeCode === c.code) && !storedTypes.includes(c.code))
    .map(c => c.name);
  if (missing.length) errors.push(err('documents', `Please attach the mandatory document(s): ${missing.join(', ')}.`));
  return errors;
}
