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

/** Answers the V2 service on the relay origin from HEDGE_ROWS. Registered after the relay stub, so it wins for this path. */
export async function stubBuRequestService(page: Page): Promise<void> {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };
  await page.route(`${RELAY_ORIGIN}/sap/opu/odata/sap/ZFS_ST_BU_REQ_SRV/**`, async route => {
    const call = route.request();
    if (call.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const url = new URL(call.url());
    const key = /ZhedgeId eq '([^']*)'/.exec(url.searchParams.get('$filter') ?? '')?.[1];
    const results = key === undefined ? HEDGE_ROWS : HEDGE_ROWS.filter(r => r.ZhedgeId === key);
    return route.fulfill({ status: 200, headers: { ...cors, 'content-type': 'application/json' }, body: JSON.stringify({ d: { results } }) });
  });
}
