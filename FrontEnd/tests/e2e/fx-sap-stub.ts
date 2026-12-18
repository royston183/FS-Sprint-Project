import type { Page } from '@playwright/test';
import { RELAY_ORIGIN } from './relay-stub';

// A read-only stand-in for the OData V2 service ZFS_ST_BU_REQ_SRV (entity set HEDGESet) on the relay origin, in the shape
// SAP answers: {d:{results}}, dates as /Date(ms)/ and times as PTxxHxxMxxS. The three requests are examples, newest first.
const day = (iso: string) => `/Date(${Date.parse(`${iso}T00:00:00Z`)})/`;
const time = (hms: string) => { const [h, m, s] = hms.split(':'); return `PT${h}H${m}M${s}S`; };

function hedge(id: string, status: string, fields: Record<string, unknown>) {
  return {
    ZhedgeId: id, Zstatus: status, Zbukrs: '9990', Zrfha: '', Zremark: '', Zupuser: '', ZbuySell: 'BUY', Zcruser: 'FS_DEV', Zflag: false,
    Zdupdat: null, Ztuptim: 'PT00H00M00S', ...fields
  };
}

export const HEDGE_ROWS = [
  hedge('0000000003', '03', {
    Zbu: 'STE-CA', ZbookingDate: day('2026-12-10'), ZvalueDate: day('2027-03-10'), Zamount: '2500000.00', Zcurrency1: 'USD', Zcurrency2: 'SGD',
    Zdcrdat: day('2026-12-10'), Ztcrtim: time('09:42:10'), Zremark: 'Please check the Value Date against the exposure.', Zupuser: 'ALLOR', Zdupdat: day('2026-12-11'), Ztuptim: time('11:05:31')
  }),
  hedge('0000000002', '02', {
    Zflag: true, Zbu: 'STE-DPS', Zbukrs: '9600', ZbookingDate: day('2026-12-08'), ZvalueDate: day('2027-01-08'), Zamount: '1000000.00', Zcurrency1: 'EUR', Zcurrency2: 'USD', ZbuySell: 'SELL',
    Zdcrdat: day('2026-12-08'), Ztcrtim: time('14:20:03')
  }),
  hedge('0000000001', '01', {
    Zbu: 'STE-MAR', ZbookingDate: day('2026-12-07'), ZvalueDate: day('2027-02-05'), Zamount: '500000.00', Zcurrency1: 'USD', Zcurrency2: 'JPY',
    Zdcrdat: day('2026-12-07'), Ztcrtim: time('16:48:55')
  })
];

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };

/** A short $metadata of ZFS_ST_BU_REQ_SRV with its SendTo360t function import (MO001 no longer uses it: see MID_OFFICE_METADATA). */
export const BU_REQUEST_METADATA = `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx Version="1.0" xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx" xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata"><edmx:DataServices m:DataServiceVersion="2.0">
<Schema Namespace="ZFS_ST_BU_REQ_SRV" xmlns="http://schemas.microsoft.com/ado/2008/09/edm"><EntityContainer Name="ZFS_ST_BU_REQ_SRV_Entities" m:IsDefaultEntityContainer="true">
<EntitySet Name="HEDGESet" EntityType="ZFS_ST_BU_REQ_SRV.HEDGE"/>
<FunctionImport Name="SendTo360t" ReturnType="ZFS_ST_BU_REQ_SRV.HEDGE" m:HttpMethod="POST"><Parameter Name="HedgeId" Type="Edm.String" Mode="In" MaxLength="10"/></FunctionImport>
</EntityContainer></Schema></edmx:DataServices></edmx:Edmx>`;

// Stand-ins for ZFS_ST_SRV (entity set ZFS_ST_360TSet, every status) and ZFS_ST_NEW_SRV (ZFS_BANKSet) of the Reporting screens.
// Value dates are relative to the local day so the "past" and "within 30 days" counts never go stale.
const localDay = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

function request(id: string, status: string, deal: string, fields: Record<string, unknown>) {
  return {
    ZhedgeId: id, Zstatus: status, Zrfha: deal, Zbukrs: '9990', ZbuySell: 'BUY', ZspotRate: '1.3400', ZswapRate: '0.0100', ZfwdRate: '1.3500',
    Zbp: '', ZbpName: '', Zremark: '', Zcruser: 'FS_DEV', Zdcrdat: day('2026-12-01'), Ztcrtim: time('09:00:00'), Zupuser: '', Zdupdat: null, Ztuptim: 'PT00H00M00S',
    ZbookingDate: day('2026-12-01'), ...fields
  };
}

/** Three open forwards (status 10, 07 and 09), a terminated one, a request waiting at 360T and one without a deal: only the first three are open. */
export const FORWARD_ROWS = [
  request('1000000001', '10', '40000001', { Zbu: 'STE-CA', Zamount: '2000000', Zcurrency1: 'USD', Zcurrency2: 'SGD', ZvalueDate: day(localDay(10)), Zbp: '400000000', Zdcrdat: day('2026-12-05') }),
  request('1000000002', '07', '40000002', { Zbu: 'STE-DPS', Zbukrs: '9600', ZbuySell: 'SELL', Zamount: '500000', Zcurrency1: 'USD', Zcurrency2: 'INR', ZvalueDate: day(localDay(-5)), Zbp: '400000003', Zdcrdat: day('2026-12-04') }),
  request('1000000003', '09', '40000003', { Zbu: 'STE-MAR', Zamount: '90000000', Zcurrency1: 'JPY', Zcurrency2: 'USD', ZvalueDate: day(localDay(400)), Zbp: '400000002', Zdcrdat: day('2026-12-03') }),
  request('1000000004', '14', '40000004', { Zbu: 'STE-CA', Zamount: '700000', Zcurrency1: 'USD', Zcurrency2: 'SGD', ZvalueDate: day(localDay(20)), Zbp: '400000000', Zdcrdat: day('2026-12-02') }),
  request('1000000005', '05', '', { Zbu: 'STE-USS', Zamount: '300000', Zcurrency1: 'USD', Zcurrency2: 'INR', ZvalueDate: day(localDay(30)), Zdcrdat: day('2026-12-02') }),
  request('1000000006', '02', '', { Zbu: 'STE-LAND', Zamount: '100000', Zcurrency1: 'USD', Zcurrency2: 'AUD', ZvalueDate: day(localDay(40)), Zdcrdat: day('2026-12-01') }),
  // Open hedge requests (RP002) are the ones without a deal in status 01, 02, 05 or 06; status 03 is Rejected and not open.
  request('1000000007', '01', '', { Zbu: 'STE-CA', Zamount: '250000', Zcurrency1: 'EUR', Zcurrency2: 'USD', ZbuySell: 'SELL', ZvalueDate: day(localDay(15)), Zdcrdat: day('2026-12-06') }),
  request('1000000008', '03', '', { Zbu: 'STE-DPS', Zamount: '80000', Zcurrency1: 'USD', Zcurrency2: 'INR', ZvalueDate: day(localDay(25)), Zdcrdat: day('2026-12-06') })
];

export const BANK_ROWS = [
  { Zbp: '400000000', ZbpName: 'HSBC', ZbpText: 'HSBC' },
  { Zbp: '400000002', ZbpName: 'Citi Bank', ZbpText: 'CITI BANK' },
  { Zbp: '400000003', ZbpName: 'MUFG Bank Ltd', ZbpText: 'MUFG' }
];

/**
 * Answers the bank service of the Reporting screens (ZFS_ST_NEW_SRV). Their forward rows come from ZFS_ST_SRV, which
 * stubMidOfficeService answers, with FORWARD_ROWS on a /reporting page. Registered after the relay stub, so it wins for this path.
 */
export async function stubForwardServices(page: Page): Promise<void> {
  await page.route(`${RELAY_ORIGIN}/sap/opu/odata/sap/ZFS_ST_NEW_SRV/**`, route =>
    route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: cors })
      : route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ d: { results: BANK_ROWS } }) }));
}

/**
 * Answers the V2 service on the relay origin from HEDGE_ROWS, and its $metadata. Registered after the relay stub, so it
 * wins for this path. Reads, and the BU Request create (POST) and resubmit (PUT); the SendTo360t function import is
 * refused, so no test can send a hedge.
 */
export async function stubBuRequestService(page: Page): Promise<void> {
  const rows: Record<string, unknown>[] = [...HEDGE_ROWS];
  const json = { ...cors, 'content-type': 'application/json' };
  const message = (text: string, severity = 'success') => JSON.stringify({ code: 'ZFS_TRM_MSG/000', message: text, severity, target: '', details: [] });
  await page.route(`${RELAY_ORIGIN}/sap/opu/odata/sap/ZFS_ST_BU_REQ_SRV/**`, async route => {
    const call = route.request();
    if (call.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const url = new URL(call.url());
    if (call.method() === 'GET' && url.pathname.endsWith('/$metadata')) return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/xml' }, body: BU_REQUEST_METADATA });
    if (url.pathname.includes('SendTo360t')) return route.fulfill({ status: 405, headers: cors, body: 'The test stand-in of ZFS_ST_BU_REQ_SRV does not send a hedge to 360T.' });
    // The stand-in of SAP's own handler: a CSRF fetch, then POST (create) and PUT (resubmit) with the message in sap-message.
    if (call.method() === 'POST' || call.method() === 'PUT') {
      const body = JSON.parse(call.postData() ?? '{}') as Record<string, unknown>;
      if (body.Zrfha === 'REJECT') {
        const error = { error: { code: 'ZFS_TRM_MSG/000', message: { lang: 'en', value: 'Booking Date cannot be in the past.' }, innererror: { errordetails: [{ code: 'ZFS_TRM_MSG/000', message: 'Booking Date cannot be in the past.', severity: 'error', target: 'ZbookingDate' }] } } };
        return route.fulfill({ status: 400, headers: json, body: JSON.stringify(error) });
      }
      if (call.method() === 'POST') {
        const id = String(rows.length + 1).padStart(10, '0');
        const row = hedge(id, '01', { ...body, Zdcrdat: day('2026-12-17'), Ztcrtim: time('10:00:00'), ZbookingDate: day(String(body.ZbookingDate).slice(0, 10)), ZvalueDate: day(String(body.ZvalueDate).slice(0, 10)) });
        rows.unshift(row);
        return route.fulfill({ status: 201, headers: { ...json, 'sap-message': message(`BU Request ${id} created with status 01.`) }, body: JSON.stringify({ d: row }) });
      }
      const id = /'([^']*)'/.exec(url.pathname)?.[1] ?? '';
      const row = rows.find(r => r.ZhedgeId === id);
      if (row) Object.assign(row, body, { Zstatus: '01', ZbookingDate: day(String(body.ZbookingDate).slice(0, 10)), ZvalueDate: day(String(body.ZvalueDate).slice(0, 10)) });
      return route.fulfill({ status: 204, headers: { ...cors, 'sap-message': message(`BU Request ${id} corrected and resubmitted; status 01.`) } });
    }
    if (call.method() !== 'GET') return route.fulfill({ status: 405, headers: cors, body: 'The test stand-in of ZFS_ST_BU_REQ_SRV only reads, creates and resubmits.' });
    const key = /ZhedgeId eq '([^']*)'/.exec(url.searchParams.get('$filter') ?? '')?.[1];
    const results = key === undefined ? rows : rows.filter(r => r.ZhedgeId === key);
    return route.fulfill({ status: 200, headers: { ...json, 'x-csrf-token': 'stub-token' }, body: JSON.stringify({ d: { results } }) });
  });
}

// A read-only stand-in for the OData V2 service ZFS_ST_SRV (entity set ZFS_ST_360TSet), which the Mid Office screens read.
// Like SAP, it answers every row at once. The rows are examples: one per Mid Office worklist, plus a confirmed deal.
function moHedge(id: string, status: string, fields: Record<string, unknown>) {
  return {
    ZhedgeId: id, Zstatus: status, Zbukrs: '9990', Zbu: 'MO-TEST', Zrfha: '', ZbuySell: 'BUY', Zcurrency1: 'USD', Zcurrency2: 'INR',
    ZbookingDate: day('2026-12-01'), ZvalueDate: day('2027-02-26'), Zamount: '1000000.00', ZspotRate: '84.10', ZswapRate: '', ZfwdRate: '',
    Zbp: '', ZbpName: '', Zremark: '', Zcruser: 'FS_DEV', Zdcrdat: day('2026-12-01'), Ztcrtim: time('10:15:00'), Zupuser: '', Zdupdat: null,
    Ztuptim: 'PT00H00M00S', ...fields
  };
}

export const MO_HEDGE_ROWS = [
  moHedge('0000000101', '02', { ZvalueDate: day('2027-01-29') }),
  moHedge('0000000102', '02', { Zbukrs: '9600', Zbu: 'MO-TEST-B', Zcurrency1: 'EUR', Zcurrency2: 'USD', ZbuySell: 'SELL', ZvalueDate: day('2026-11-30'), Zamount: '750000.00' }),
  moHedge('0000000103', '07', { Zrfha: '100000101', ZfwdRate: '84.55', ZbpName: 'Test Bank One' }),
  moHedge('0000000104', '09', { Zrfha: '100000102', ZfwdRate: '84.60', ZbpName: 'Test Bank Two', Zupuser: 'FS_DEV', Zdupdat: day('2026-12-15'), Ztuptim: time('16:02:11') }),
  moHedge('0000000105', '10', { Zrfha: '100000103', ZfwdRate: '84.70', ZbpName: 'Test Bank One' }),
  moHedge('0000000106', '14', { Zrfha: '100000104', ZfwdRate: '84.80', ZbpName: 'Test Bank Two', Zremark: 'Terminated by the Front Office (example).' }),
  moHedge('0000000107', '01', {})
];

/** The rows the Back Office screens read from ZFS_ST_SRV: two hedges in status 05 and one in 06 wait for their deal (BO002); 0000000204 and 0000000205 do not. */
export const BO_HEDGE_ROWS = [
  moHedge('0000000201', '05', { ZvalueDate: day('2027-01-20'), ZspotRate: '84.1000' }),
  moHedge('0000000202', '05', { Zbukrs: '9600', Zbu: 'BO-TEST-B', Zcurrency1: 'EUR', Zcurrency2: 'USD', ZbuySell: 'SELL', ZvalueDate: day('2026-11-30'), Zamount: '750000.00', ZspotRate: '1.0800' }),
  moHedge('0000000203', '06', { ZvalueDate: day('2027-03-05') }),
  moHedge('0000000204', '07', { Zrfha: '100000201', ZfwdRate: '84.55', ZbpName: 'Test Bank One' }),
  moHedge('0000000205', '02', {}),
  // The open forwards of BO001 Bank Settlement are 0000000204 and 0000000206 (a confirmed deal past its value date); 0000000207 is terminated.
  moHedge('0000000206', '10', { Zrfha: '100000202', ZfwdRate: '84.70', ZbpName: 'Test Bank Two', ZvalueDate: day('2026-11-30') }),
  moHedge('0000000207', '14', { Zrfha: '100000203', ZfwdRate: '84.80', ZbpName: 'Test Bank Two' }),
  // BO003 Forward Error Correction lists only 0000000208 (status 11, as ZFS_ST_M011); 0000000209 (12) is not listed. BO001 lists both, with their banks.
  moHedge('0000000208', '11', { Zrfha: '100000204', ZfwdRate: '84.65', ZbpName: 'Test Bank Three', ZvalueDate: day('2027-01-10') }),
  moHedge('0000000209', '12', { Zrfha: '100000205', ZfwdRate: '84.75', ZbpName: 'Test Bank Four', ZvalueDate: day('2026-11-20') }),
  // BO004 Termination lists the deals in status 07 to 14 (as ZFS_ST_M015): 204, 206, 207, 208, 209. 0000000210 (15) is listed by none of the Back Office screens.
  moHedge('0000000210', '15', { Zrfha: '100000206', ZfwdRate: '84.90', ZbpName: 'Test Bank One', ZvalueDate: day('2026-11-25') })
];

function settle(rfha: string, uiStatus: string, fields: Record<string, unknown>) {
  return {
    Bukrs: '9990', Rfha: rfha, ProductType: '40A', TradeDate: day('2026-11-09'), Bank: '400000000', BankName: 'Test Bank One', BuySell1: 'Buy', Currency1: 'USD', Currency2: 'SGD',
    UtilizationAmount: '0', CancellationAmount: '0', RolloverAmount: '0', ProcessedAmount: '0', LeadCurrency: 'USD', UiStatus: uiStatus, ...fields
  };
}

/** FwdSettleSet rows for BO006 Payment Monitor: 40000011 is open and past its value date, 40000012 partly processed, 40000013 fully processed. */
export const SETTLE_ROWS = [
  settle('40000011', 'OPEN', { ValueDate: day('2026-11-30'), Amount1: '1000000', AvailableAmount: '1000000' }),
  settle('40000012', 'PARTIAL', { Bukrs: '9600', Bank: '400000003', BankName: 'Test Bank Two', ValueDate: day('2027-02-10'), Currency2: 'INR', Amount1: '2000000', UtilizationAmount: '500000', ProcessedAmount: '500000', AvailableAmount: '1500000' }),
  settle('40000013', 'CONSUMED', { ValueDate: day('2026-11-20'), Amount1: '300000', UtilizationAmount: '300000', ProcessedAmount: '300000', AvailableAmount: '0' })
];

/** The part of the $metadata of ZFS_ST_SRV that MO001 checks: MarkAsSent with its HedgeId parameter, as SAP declares it. */
export const MID_OFFICE_METADATA = `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx Version="1.0" xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx" xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata"><edmx:DataServices m:DataServiceVersion="2.0">
<Schema Namespace="ZFS_ST_SRV" xmlns="http://schemas.microsoft.com/ado/2008/09/edm"><EntityContainer Name="ZFS_ST_SRV_Entities" m:IsDefaultEntityContainer="true">
<EntitySet Name="ZFS_ST_360TSet" EntityType="ZFS_ST_SRV.ZFS_ST_360T"/>
<FunctionImport Name="MarkAsSent" ReturnType="ZFS_ST_SRV.ZFS_ST_360T" EntitySet="ZFS_ST_360TSet" m:HttpMethod="POST"><Parameter Name="HedgeId" Type="Edm.String" Mode="In" MaxLength="10"/></FunctionImport>
</EntityContainer></Schema></edmx:DataServices></edmx:Edmx>`;

/**
 * Answers ZFS_ST_SRV on the relay origin, and its $metadata: MO_HEDGE_ROWS for the Mid Office screens, FORWARD_ROWS for
 * the Reporting screens, BO_HEDGE_ROWS for the Back Office screens (all read the same service; the rows follow the page
 * that asks). Reads only: a POST (such as MarkAsSent) or a PUT (Create deal) is refused, so no test can change a hedge's
 * status or create a deal.
 */
export async function stubMidOfficeService(page: Page): Promise<void> {
  await page.route(`${RELAY_ORIGIN}/sap/opu/odata/sap/ZFS_ST_SRV/**`, async route => {
    const call = route.request();
    if (call.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (call.method() !== 'GET') return route.fulfill({ status: 405, headers: cors, body: 'The test stand-in of ZFS_ST_SRV only reads.' });
    if (new URL(call.url()).pathname.endsWith('/$metadata')) return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/xml' }, body: MID_OFFICE_METADATA });
    if (new URL(call.url()).pathname.includes('FwdSettleSet')) return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ d: { results: SETTLE_ROWS } }) });
    const path = new URL(page.url()).pathname;
    const results = path.startsWith('/reporting') ? FORWARD_ROWS : path.startsWith('/back-office') ? BO_HEDGE_ROWS : MO_HEDGE_ROWS;
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ d: { results } }) });
  });
}
