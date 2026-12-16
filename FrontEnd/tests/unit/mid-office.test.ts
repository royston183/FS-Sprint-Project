// Mid Office (MO001–MO006): catalogue routes, the ZFS_ST_M031 settlement rules, the sample-data actions and the seeds.
// Everything here runs on SAMPLE data: nothing is checked against SAP until the Mid Office OData service exists.
import { describe, expect, it } from 'vitest';
import { hrefOfModule, pages } from '@/config/catalog';
import { MODULES } from '@/modules/registry';
import type { ObjectModuleDef } from '@/modules/types';
import { mo001Seed } from '@/modules/mo001/seed';
import { mo002Seed } from '@/modules/mo002/seed';
import { mo003Seed } from '@/modules/mo003/seed';
import { mo004Seed } from '@/modules/mo004/seed';
import { mo005Seed } from '@/modules/mo005/seed';
import { mo006Seed } from '@/modules/mo006/seed';
import { applyOperation, availableOf, checkOperation, gainLossOf, historyRow, stateOf } from '@/modules/mid-office/settlement';

const ROUTES: [string, string][] = [
  ['mo001', '/mid-office/send-request-360t'], ['mo002', '/mid-office/forward-deal-confirmation'], ['mo003', '/mid-office/termination-confirmation'],
  ['mo004', '/mid-office/mo-monitor'], ['mo005', '/mid-office/forward-settlement'], ['mo006', '/mid-office/forward-settlement-confirmation']
];
const object = (id: string) => MODULES[id] as ObjectModuleDef<unknown>;
const action = (id: string, actionId: string) => {
  const a = object(id).actions?.find(x => x.id === actionId);
  if (!a) throw new Error(`${id} has no action ${actionId}`);
  return a;
};

describe('Mid Office catalogue', () => {
  it('opens each screen at its own URL, in the agreed order', () => {
    for (const [module, href] of ROUTES) expect(hrefOfModule(module), module).toBe(href);
    const page = pages.find(p => p.id === 'mid-office');
    expect(page?.children?.filter(c => c.module).map(c => c.module)).toEqual(ROUTES.map(([m]) => m));
    expect(page?.children?.[0].page).toBe('mid-office-flow');
    expect(pages[0].id).toBe('overview');
    expect(pages.findIndex(p => p.id === 'mid-office')).toBeLessThan(pages.findIndex(p => p.id === 'settings'));
  });
  it('gives every Mid Office entry its own icon', () => {
    const icons = pages.find(p => p.id === 'mid-office')?.children?.map(c => c.icon) ?? [];
    expect(icons).toHaveLength(7);
    expect(new Set(icons).size).toBe(7);
  });
});

describe('forward settlement rules (ZFS_ST_M031)', () => {
  const forward = {
    companyCode: '1000', dealNumber: '1100000001', product: '40A', currency1: 'USD', currency2: 'INR', leadCurrency: 'USD', buySell: 'B',
    forwardRate: '85.00000', amount1: '100000.00', utilised: '40000.00', cancelled: '0.00', rolled: '0.00', tradeDate: '2026-07-01', valueDate: '2026-12-31'
  };
  it('works out the available balance and the balance state', () => {
    expect(availableOf(forward)).toBe(60000);
    expect(stateOf(forward)).toBe('PARTIAL');
    expect(stateOf({ ...forward, utilised: '0.00' })).toBe('OPEN');
    expect(stateOf({ ...forward, utilised: '100000.00' })).toBe('CONSUMED');
  });
  it("refuses what SAP refuses, with SAP's messages", () => {
    const p = checkOperation('UTIL', forward, { amount: '70000', spotRate: '', allInRate: '84', actionDate: '2026-06-30' });
    expect(p.amount).toMatch(/^Premature Settlement amount .* exceeds the current available balance .* USD\.$/);
    expect(p.spotRate).toBe('Enter a valid spot rate.');
    expect(p.actionDate).toBe('Action date must be between trade date and maturity date.');
    expect(checkOperation('UTIL', forward, { amount: '0', spotRate: '84', allInRate: '84', actionDate: '2026-08-01' }).amount).toBe('Enter an amount greater than zero.');
    const canc = checkOperation('CANC', forward, { amount: '1000', spotRate: '84', allInRate: '84', actionDate: '2026-08-01' });
    expect(canc.nettingSpot).toBe('Enter a valid netting spot rate.');
    expect(canc.nettingAllIn).toBe('Enter a valid netting all-in rate.');
    expect(checkOperation('ROLL', { ...forward, product: '50A' }, { amount: '1000', allInRate: '84', actionDate: '2026-08-01' }).amount)
      .toBe('Rollover is permitted only for product type 40A.');
    expect(checkOperation('ROLL', forward, { amount: '1000', allInRate: '84', actionDate: '2026-08-01', newMaturity: '2026-08-01' }).newMaturity)
      .toBe('New maturity must be after the rollover date.');
    expect(checkOperation('UTIL', forward, { amount: '1000', spotRate: '84', allInRate: '84', actionDate: '2026-08-01' })).toEqual({});
  });
  it('signs the gain or loss by direction and operation', () => {
    expect(gainLossOf('UTIL', forward, 1000, 84)).toBe(1000);
    expect(gainLossOf('CANC', forward, 1000, 84)).toBe(-1000);
    expect(gainLossOf('UTIL', { ...forward, buySell: 'S' }, 1000, 84)).toBe(-1000);
  });
  it('adds to the running total, marks the forward consumed and writes the next history row', () => {
    expect(applyOperation('UTIL', forward, { amount: '1000' })).toEqual({ utilised: '41000.00', settlementStatus: '05' });
    const row = historyRow('CANC', forward, [{ seq: '1' }, { seq: '3' }], { amount: '1000', actionDate: '2026-08-01', spotRate: '84', allInRate: '84', nettingSpot: '84.1', nettingAllIn: '85.1' }, 'MO_SAMPLE');
    expect(row).toMatchObject({ seq: '4', amount: '1000.00', gainLoss: '-1000.00', nettingSpot: '84.1', nettingAllIn: '85.1', createdBy: 'MO_SAMPLE' });
  });
  it('runs the same rules in the MO005 actions', () => {
    const settle = action('mo005', 'settle');
    expect(settle.check?.(forward, { amount: '70000', spotRate: '84', allInRate: '84', actionDate: '2026-08-01' }).amount).toBeTruthy();
    expect(settle.apply?.(forward, { amount: '1000' })).toEqual({ utilised: '41000.00', settlementStatus: '05' });
    const items = settle.applyItems?.(forward, { utilisations: [] }, { amount: '1000', actionDate: '2026-08-01', spotRate: '84', allInRate: '84' }, 'MO_SAMPLE');
    expect(items?.utilisations).toHaveLength(1);
    expect(action('mo005', 'rollover').when?.({ ...forward, product: '50A' })).toBe(false);
  });
});

describe('Mid Office actions on sample data', () => {
  it('MO001 sends a confirmed request to 360T', () => {
    const send = action('mo001', 'send360t');
    expect(send.when?.({ status: '02' })).toBe(true);
    expect(send.when?.({ status: '05' })).toBe(false);
    expect(send.mock?.({ hedgeId: '5000000001', status: '02' }, {}).status).toBe('05');
  });
  it('MO002 generates a NEWT MT300, then an AMND after a correction', () => {
    const generate = action('mo002', 'generate');
    const deal = { hedgeId: '5000000004', status: '07', bookingDate: '2026-09-09' };
    expect(generate.apply?.(deal, {})).toMatchObject({ status: '08' });
    const first = generate.applyItems?.(deal, { messages: [] }, {}, 'MO_SAMPLE')?.messages ?? [];
    expect(first).toMatchObject([{ source: 'SAP', version: '001', msgType: 'NEWT' }]);
    const second = generate.applyItems?.(deal, { messages: first }, {}, 'MO_SAMPLE')?.messages ?? [];
    expect(second[1]).toMatchObject({ source: 'SAP', version: '002', msgType: 'AMND' });
  });
  it('MO002 reads the bank reply into the comparison, then confirms or sends back', () => {
    const deal = { hedgeId: '5000000007', status: '08', bookingDate: '2026-09-15', valueDate: '2026-10-15', rate: '84.50000', currency1: 'USD', currency2: 'INR', amount1: '100000.00', amount2: '8450000.00', ownBic: 'SAMPLEOWNCO', bankBic: 'SAMPLEBANK2', buySell: 'B' };
    const check = action('mo002', 'checkReply');
    expect(check.apply?.(deal, {})).toMatchObject({ status: '09', compareResult: 'MATCH' });
    const items = check.applyItems?.(deal, { messages: [] }, {}, 'MO_SAMPLE');
    expect(items?.messages?.[0]).toMatchObject({ source: 'BANK', version: '001' });
    expect(items?.compare).toHaveLength(8);
    expect(items?.compare?.every(c => c.result === 'MATCH')).toBe(true);
    expect(action('mo002', 'confirm').mock?.({ ...deal, status: '09' }, {}).status).toBe('10');
    expect(action('mo002', 'correction').mock?.({ ...deal, status: '09' }, { reason: 'Wrong rate' })).toMatchObject({ status: '11', remarks: 'Wrong rate' });
    expect(action('mo002', 'backToBank').mock?.({ ...deal, status: '09' }, { reason: 'Rate differs' }).status).toBe('12');
  });
  it('MO003 confirms or rejects a termination', () => {
    expect(action('mo003', 'confirmTermination').mock?.({ status: '14' }, {}).status).toBe('15');
    expect(action('mo003', 'rejectTermination').mock?.({ status: '14' }, { reason: 'Not agreed' }).status).toBe('10');
  });
  it('MO006 approves the linked deals, or rejects and clears them', () => {
    const approve = action('mo006', 'approve');
    expect(approve.apply?.({ settlementStatus: '05' }, {})).toMatchObject({ settlementStatus: '06' });
    expect(approve.applyItems?.({}, { linked: [{ seq: '1', linkStatus: '' }] }, {}, 'MO_SAMPLE')?.linked).toEqual([{ seq: '1', linkStatus: '06' }]);
    const reject = action('mo006', 'reject');
    expect(reject.apply?.({ settlementStatus: '05' }, { reason: 'Rate not agreed' })).toMatchObject({ settlementStatus: '07', reason: 'Rate not agreed', utilised: '0.00' });
    expect(reject.applyItems?.({}, { linked: [{ seq: '1' }] }, {}, 'MO_SAMPLE')).toEqual({ linked: [] });
  });
});

describe('Mid Office sample data', () => {
  it('is the same on every run', () => {
    expect(mo002Seed()).toEqual(mo002Seed());
    expect(mo005Seed()).toEqual(mo005Seed());
  });
  it('gives each screen the rows of its lifecycle step', () => {
    expect(new Set(mo001Seed().tables.requests.map(r => r.status))).toEqual(new Set(['02', '05']));
    expect(mo003Seed().tables.terminations.every(r => r.status === '14' || r.status === '15')).toBe(true);
    expect(mo006Seed().tables.settlements.every(r => ['05', '06', '07', '17'].includes(r.settlementStatus))).toBe(true);
  });
  it('keeps hedge IDs and deal numbers the same across screens', () => {
    const deals = mo002Seed().tables.deals.map(r => `${r.hedgeId}~${r.dealNumber}`);
    expect(mo004Seed().tables.deals.map(r => `${r.hedgeId}~${r.dealNumber}`)).toEqual(deals);
    const keys = new Set(mo005Seed().tables.forwards.map(r => `${r.companyCode}~${r.dealNumber}`));
    expect(mo006Seed().tables.settlements.every(r => keys.has(`${r.companyCode}~${r.dealNumber}`))).toBe(true);
  });
});
