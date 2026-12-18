// The BU hedge request as the Front Office screens see it. Field meaning follows ZFS_ST_T001 (SAP program ZFS_ST_M001);
// the screens never touch SAP or a mock directly, only the service in ./service.ts.

/** ZFS_ST_T002: 01 Request Created, 02 Request Confirmed, 03 Sent For correction. */
export type BuStatusCode = '01' | '02' | '03';
export type BuySell = 'BUY' | 'SELL';

export interface BuStatus { code: BuStatusCode; text: string }
export interface BuOption { code: string; name: string }
export interface BuCompany { code: string; name: string }
export interface BuCurrency { code: string; name: string; decimals: number }
/** A document type of the request (ZFS_NY_TRMT003, category C64). `required` is ZDOC_REQ. */
export interface BuDocCategory { code: string; name: string; required: boolean }

export interface BuDocument {
  code: string;
  name: string;
  /** Document date, YYYY-MM-DD. */
  date: string;
  typeCode: string;
  typeText: string;
}

export interface BuRequest {
  id: string;
  status: BuStatusCode;
  statusText: string;
  bu: string;
  bukrs: string;
  bookingDate: string;
  valueDate: string;
  currency1: string;
  currency2: string;
  buySell: BuySell;
  /** Trade Value as a plain number with a dot, in Currency 1. */
  amount: string;
  rfha: string;
  /** Correction remark of the approver (ZREMARK). */
  remark: string;
  createdBy: string;
  /** YYYY-MM-DD and HH:MM:SS. */
  createdOn: string;
  createdAt: string;
  changedBy: string;
  changedOn: string;
  changedAt: string;
  documents: BuDocument[];
  /** ZFLAG of ZFS_ST_T001, read from SAP only: the BU Request Confirmation lists the requests where it is blank. */
  flag?: boolean;
}

/** What the person enters. Every value is text; the rules convert and check it. */
export interface BuRequestInput {
  bu: string;
  bukrs: string;
  bookingDate: string;
  valueDate: string;
  amount: string;
  currency1: string;
  currency2: string;
  buySell: string;
  rfha: string;
}

/** A PDF chosen in the form, before it is stored. */
export interface BuPendingFile {
  name: string;
  size: number;
  /** First four bytes read as text, "%PDF" for a real PDF. */
  signature: string;
  date: string;
  typeCode: string;
}

export interface BuLookups {
  statuses: BuStatus[];
  businessUnits: BuOption[];
  companies: BuCompany[];
  currencies: BuCurrency[];
  docCategories: BuDocCategory[];
  defaultBukrs: string;
  /** Where the lists come from: shown on the screen so nothing looks like live SAP data by accident. */
  source: 'mock' | 'sap';
}

export interface BuFieldError { field: keyof BuRequestInput | 'documents'; message: string }

export type BuSubmitResult =
  | { ok: true; id: string; message: string; documentsMessage: string; mailMessage: string }
  | { ok: false; message: string; errors: BuFieldError[] };
