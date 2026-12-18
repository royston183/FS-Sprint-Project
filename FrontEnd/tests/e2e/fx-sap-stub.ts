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
    Zbu: 'STE-DPS', Zbukrs: '9600', ZbookingDate: day('2026-12-08'), ZvalueDate: day('2027-01-08'), Zamount: '1000000.00', Zcurrency1: 'EUR', Zcurrency2: 'USD', ZbuySell: 'SELL',
    Zdcrdat: day('2026-12-08'), Ztcrtim: time('14:20:03')
  }),
  hedge('0000000001', '01', {
    Zbu: 'STE-MAR', ZbookingDate: day('2026-12-07'), ZvalueDate: day('2027-02-05'), Zamount: '500000.00', Zcurrency1: 'USD', Zcurrency2: 'JPY',
    Zdcrdat: day('2026-12-07'), Ztcrtim: time('16:48:55')
  })
];

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };

/** A short $metadata of ZFS_ST_BU_REQ_SRV: its entity set, as SAP declares it. */
export const BU_REQUEST_METADATA = `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx Version="1.0" xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx" xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata"><edmx:DataServices m:DataServiceVersion="2.0">
<Schema Namespace="ZFS_ST_BU_REQ_SRV" xmlns="http://schemas.microsoft.com/ado/2008/09/edm"><EntityContainer Name="ZFS_ST_BU_REQ_SRV_Entities" m:IsDefaultEntityContainer="true">
<EntitySet Name="HEDGESet" EntityType="ZFS_ST_BU_REQ_SRV.HEDGE"/>
</EntityContainer></Schema></edmx:DataServices></edmx:Edmx>`;

/**
 * Answers the V2 service on the relay origin from HEDGE_ROWS, and its $metadata. Registered after the relay stub, so it
 * wins for this path. Reads only: a POST is refused, so no test can send a hedge.
 */
export async function stubBuRequestService(page: Page): Promise<void> {
  await page.route(`${RELAY_ORIGIN}/sap/opu/odata/sap/ZFS_ST_BU_REQ_SRV/**`, async route => {
    const call = route.request();
    if (call.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (call.method() !== 'GET') return route.fulfill({ status: 405, headers: cors, body: 'The test stand-in of ZFS_ST_BU_REQ_SRV only reads.' });
    const url = new URL(call.url());
    if (url.pathname.endsWith('/$metadata')) return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/xml' }, body: BU_REQUEST_METADATA });
    const key = /ZhedgeId eq '([^']*)'/.exec(url.searchParams.get('$filter') ?? '')?.[1];
    const results = key === undefined ? HEDGE_ROWS : HEDGE_ROWS.filter(r => r.ZhedgeId === key);
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ d: { results } }) });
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

/** A short $metadata of ZFS_ST_SRV: the entity set the Mid Office screens read, as SAP declares it. */
export const MID_OFFICE_METADATA = `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx Version="1.0" xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx" xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata"><edmx:DataServices m:DataServiceVersion="2.0">
<Schema Namespace="ZFS_ST_SRV" xmlns="http://schemas.microsoft.com/ado/2008/09/edm"><EntityContainer Name="ZFS_ST_SRV_Entities" m:IsDefaultEntityContainer="true">
<EntitySet Name="ZFS_ST_360TSet" EntityType="ZFS_ST_SRV.ZFS_ST_360T"/>
</EntityContainer></Schema></edmx:DataServices></edmx:Edmx>`;

/** A short $metadata of ZFS_ST_MO_SEND_SRV: MO001's function import MarkAsSent, as SAP declares it. */
export const MO_SEND_METADATA = `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx Version="1.0" xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx" xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata"><edmx:DataServices m:DataServiceVersion="2.0">
<Schema Namespace="ZFS_ST_MO_SEND_SRV" xmlns="http://schemas.microsoft.com/ado/2008/09/edm"><EntityContainer Name="ZFS_ST_MO_SEND_SRV_Entities" m:IsDefaultEntityContainer="true">
<EntitySet Name="HedgeSendSet" EntityType="ZFS_ST_MO_SEND_SRV.HedgeSend"/>
<FunctionImport Name="MarkAsSent" ReturnType="ZFS_ST_MO_SEND_SRV.HedgeSend" EntitySet="HedgeSendSet" m:HttpMethod="POST"><Parameter Name="HedgeId" Type="Edm.String" Mode="In" MaxLength="10"/></FunctionImport>
</EntityContainer></Schema></edmx:DataServices></edmx:Edmx>`;

/**
 * Answers ZFS_ST_SRV on the relay origin from MO_HEDGE_ROWS, and its $metadata. Reads only: a POST is refused, so no
 * test can change a hedge's status or confirm a deal. ZFS_ST_MO_SEND_SRV answers its $metadata only: MarkAsSent is
 * refused, so no test marks a hedge as sent.
 */
export async function stubMidOfficeService(page: Page): Promise<void> {
  await page.route(`${RELAY_ORIGIN}/sap/opu/odata/sap/ZFS_ST_MO_SEND_SRV/**`, async route => {
    const call = route.request();
    if (call.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (call.method() === 'GET' && new URL(call.url()).pathname.endsWith('/$metadata')) {
      return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/xml' }, body: MO_SEND_METADATA });
    }
    return route.fulfill({ status: 405, headers: cors, body: 'The test stand-in of ZFS_ST_MO_SEND_SRV refuses MarkAsSent.' });
  });
  await page.route(`${RELAY_ORIGIN}/sap/opu/odata/sap/ZFS_ST_SRV/**`, async route => {
    const call = route.request();
    if (call.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (call.method() !== 'GET') return route.fulfill({ status: 405, headers: cors, body: 'The test stand-in of ZFS_ST_SRV only reads.' });
    if (new URL(call.url()).pathname.endsWith('/$metadata')) return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/xml' }, body: MID_OFFICE_METADATA });
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ d: { results: MO_HEDGE_ROWS } }) });
  });
}
