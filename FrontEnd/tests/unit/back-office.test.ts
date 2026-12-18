import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createDealBlocker, createDealProblem, dealInputProblem, dealPayload, DEAL_CREATE_WRITE_APPROVED, DEAL_CREATE_WRITE_OFF, EMPTY_DEAL_INPUT,
  parseRate, type DealInput
} from '@/fx/hedge/back-office-rules';
import { bankOf, hedgesFor, inTab, matchesFilter, MO_ACTIONS, MO_TABS, type MoHedge } from '@/fx/hedge/mid-office-rules';
import {
  checkSettlementFilter, matchesSettlement, overdue, SETTLEMENT_TABS, settlementText, settlementTone, type Settlement
} from '@/fx/hedge/payment-monitor-rules';
import { createDeal, readBanks, readSettlements, toBank } from '@/fx/sap/back-office-sap';

// SAP is answered by a stand-in: no relay, no SAP account, nothing leaves the test.
const sap = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('@core/sap/client', async original => ({ ...(await original<typeof import('@core/sap/client')>()), sapRequest: sap.request }));
vi.mock('@core/sap/config', async original => ({ ...(await original<typeof import('@core/sap/config')>()), sapServiceOf: (_config: unknown, key: string) => ({ key }) }));
vi.mock('@/lib/client/sap-account', async original => ({
  ...(await original<typeof import('@/lib/client/sap-account')>()),
  buildConfig: () => ({}), sapSettings: () => ({}), sapConnection: () => null
}));

const hedge = (over: Partial<MoHedge>): MoHedge => ({
  id: '0000000201', status: '05', statusText: 'Sent to 360T', bu: 'TEST-BU', bukrs: '9990', bookingDate: '2026-12-01', valueDate: '2027-01-15',
  currency1: 'USD', currency2: 'INR', buySell: 'BUY', amount: '1000000.00', spotRate: '84.1', swapRate: '', fwdRate: '', rfha: '',
  partner: '', partnerName: '', remark: '', createdBy: 'TESTER', createdOn: '2026-12-01', createdAt: '10:00:00',
  changedBy: '', changedOn: '', changedAt: '', ...over
});
const input: DealInput = { spotRate: '84.1250', swapRate: '0.4250', forwardRate: '84.5500', bank: '0400000000' };
const answer = (status: number, body: unknown = '', headers: Record<string, string> = {}) => ({ status, text: typeof body === 'string' ? body : JSON.stringify(body), headers: new Headers(headers) });
const row = (over: Record<string, unknown>) => ({ ZhedgeId: '0000000201', Zstatus: '07', Zrfha: '100000500', Zbukrs: '9990', ZbuySell: 'BUY', Zcurrency1: 'USD', Zcurrency2: 'INR', Zamount: '1000000.00', ...over });

describe('which hedges BO002 lists', () => {
  const rows = [
    hedge({ id: 'A', status: '05', valueDate: '2027-02-01' }),
    hedge({ id: 'B', status: '06', valueDate: '2027-01-01' }),
    hedge({ id: 'C', status: '07', rfha: '100000020' }),
    hedge({ id: 'D', status: '02' })
  ];
  it("takes status 05 and 06 in value date order, as ZFS_ST_M004's selection", () => {
    expect(hedgesFor('BO002', rows).map(h => h.id)).toEqual(['B', 'A']);
  });
  it('has a tab for each status and one for all', () => {
    expect(MO_TABS.BO002.map(t => t.label)).toEqual(['All', 'Sent to 360T', 'Sent for Deal Creation']);
    expect(hedgesFor('BO002', rows).filter(h => inTab(MO_TABS.BO002[1].statuses, h)).map(h => h.id)).toEqual(['A']);
  });
});

describe('which forwards BO001 lists', () => {
  const rows = [
    hedge({ id: 'A', status: '10', rfha: '100000001', valueDate: '2027-02-01', partnerName: 'Bank B' }),
    hedge({ id: 'B', status: '07', rfha: '100000002', valueDate: '2027-01-01', partner: '0400000000' }),
    hedge({ id: 'C', status: '14', rfha: '100000003' }),
    hedge({ id: 'D', status: '15', rfha: '100000004' }),
    hedge({ id: 'E', status: '05' }),
    hedge({ id: 'F', status: '10', rfha: '' })
  ];
  it('takes the hedges with a deal that are not terminated, in value date order', () => {
    expect(hedgesFor('BO001', rows).map(h => h.id)).toEqual(['B', 'A']);
  });
  it('has tabs by status and one for all', () => {
    expect(MO_TABS.BO001.map(t => t.label)).toEqual(['All', 'Awaiting confirmation', 'Confirmed', 'To correct', 'Netting']);
    expect(hedgesFor('BO001', rows).filter(h => inTab(MO_TABS.BO001[2].statuses, h)).map(h => h.id)).toEqual(['A']);
  });
  it('names the bank by its SAP name, else its number, and filters by it', () => {
    expect(bankOf(rows[0])).toBe('Bank B');
    expect(bankOf(rows[1])).toBe('0400000000');
    expect(hedgesFor('BO001', rows).filter(h => matchesFilter(h, { bank: 'Bank B' })).map(h => h.id)).toEqual(['A']);
  });
  it('offers no settlement action SAP cannot run: the Settle forward action is listed as not available', () => {
    expect(MO_ACTIONS.BO001.map(a => a.label)).toEqual(['Settle forward']);
  });
});

describe('which deals BO003 lists', () => {
  const rows = [
    hedge({ id: 'A', status: '12', rfha: '100000001', valueDate: '2027-02-01' }),
    hedge({ id: 'B', status: '11', rfha: '100000002', valueDate: '2027-01-01' }),
    hedge({ id: 'C', status: '11', rfha: '' }),
    hedge({ id: 'D', status: '10', rfha: '100000004' }),
    hedge({ id: 'E', status: '03', rfha: '' })
  ];
  it('takes only the deals in status 11, as ZFS_ST_M011 does, not status 12', () => {
    expect(hedgesFor('BO003', rows).map(h => h.id)).toEqual(['B']);
  });
  it('has a tab for the status and one for all', () => {
    expect(MO_TABS.BO003.map(t => t.label)).toEqual(['All', 'Sent for correction']);
    expect(hedgesFor('BO003', rows).filter(h => inTab(MO_TABS.BO003[1].statuses, h)).map(h => h.id)).toEqual(['B']);
  });
  it('lists the correction as not available and says what SAP does', () => {
    expect(MO_ACTIONS.BO003.map(a => a.label)).toEqual(['Correct deal']);
    expect(MO_ACTIONS.BO003[0].reason).toContain('BAPI_FTR_FXT_CHANGE');
  });
});

describe('which deals BO004 lists', () => {
  const rows = [
    hedge({ id: 'A', status: '15', rfha: '100000001' }),
    hedge({ id: 'B', status: '14', rfha: '100000002' }),
    hedge({ id: 'C', status: '14', rfha: '' }),
    hedge({ id: 'D', status: '10', rfha: '100000004' })
  ];
  it('takes the deals with a deal number in status 07 to 14, as ZFS_ST_M015 does, not status 15', () => {
    expect(hedgesFor('BO004', rows).map(h => h.id)).toEqual(['B', 'D']);
  });
  it('has tabs for open, CANC sent and terminated deals and one for all', () => {
    expect(MO_TABS.BO004.map(t => t.label)).toEqual(['All', 'Open deals', 'CANC sent to bank', 'Terminated']);
    expect(hedgesFor('BO004', rows).filter(h => inTab(MO_TABS.BO004[3].statuses, h)).map(h => h.id)).toEqual(['B']);
    expect(hedgesFor('BO004', rows).filter(h => inTab(MO_TABS.BO004[1].statuses, h)).map(h => h.id)).toEqual(['D']);
  });
  it('lists posting the termination as not available', () => {
    expect(MO_ACTIONS.BO004.map(a => a.label)).toEqual(['Post termination']);
  });
});

describe('the checks of Create deal', () => {
  it('reads a rate as a plain decimal with a dot', () => {
    expect(parseRate('84.1250')).toBe(84.125);
    expect(parseRate(' 0.4 ')).toBe(0.4);
    expect(parseRate('84,12')).toBeNull();
    expect(parseRate('1e3')).toBeNull();
    expect(parseRate('')).toBeNull();
  });

  it('lets only a complete hedge in status 05 without a deal get its deal', () => {
    expect(createDealProblem(hedge({}))).toBe('');
    expect(createDealProblem(hedge({ status: '06' }))).toContain('only from status 05');
    expect(createDealProblem(hedge({ status: '06' }))).toContain('back-office-wrappers.md');
    expect(createDealProblem(hedge({ status: '02' }))).toContain('not in status 05');
    expect(createDealProblem(hedge({ rfha: '100000020' }))).toContain('already has deal number 100000020');
    expect(createDealProblem(hedge({ amount: '0.00' }))).toContain('incomplete');
    expect(createDealProblem(hedge({ currency2: 'USD' }))).toContain('invalid dates or currencies');
    expect(createDealProblem(hedge({ buySell: '' }))).toContain('neither BUY nor SELL');
  });

  it('asks for a spot rate, well formed swap and forward rates and a bank', () => {
    expect(dealInputProblem(EMPTY_DEAL_INPUT)).toContain('spot rate');
    expect(dealInputProblem({ ...input, spotRate: '0' })).toContain('spot rate');
    expect(dealInputProblem({ ...input, swapRate: 'x' })).toContain('swap rate');
    expect(dealInputProblem({ ...input, forwardRate: '-1' })).toContain('forward rate');
    expect(dealInputProblem({ ...input, forwardRate: '' })).toContain('forward rate too');
    expect(dealInputProblem({ ...input, bank: '' })).toContain('bank');
    expect(dealInputProblem(input)).toBe('');
    expect(dealInputProblem({ ...input, swapRate: '', forwardRate: '' })).toBe('');
  });

  it("sends SAP's property names and books at the spot rate when no forward rate is given, as SAP does", () => {
    expect(dealPayload('0000000201', input)).toEqual({ ZhedgeId: '0000000201', ZspotRate: '84.1250', ZswapRate: '0.4250', ZfwdRate: '84.5500', Zbp: '0400000000' });
    expect(dealPayload('0000000201', { ...input, swapRate: '', forwardRate: '' })).toEqual({ ZhedgeId: '0000000201', ZspotRate: '84.1250', ZswapRate: '0', ZfwdRate: '84.1250', Zbp: '0400000000' });
  });

  it('keeps Create deal off until the SAP write is approved, then names what is missing', () => {
    expect(DEAL_CREATE_WRITE_APPROVED).toBe(false);
    const ready = { approved: true, selected: hedge({}), input, banksReady: true, banksError: '', pending: false };
    expect(createDealBlocker({ ...ready, approved: false })).toBe(DEAL_CREATE_WRITE_OFF);
    expect(createDealBlocker({ ...ready, pending: true })).toContain('Creating the deal');
    expect(createDealBlocker({ ...ready, banksError: 'The bank list could not be read from SAP.' })).toContain('bank list');
    expect(createDealBlocker({ ...ready, banksReady: false })).toContain('Reading the bank list');
    expect(createDealBlocker({ ...ready, selected: null })).toContain('Select one hedge');
    expect(createDealBlocker({ ...ready, selected: hedge({ status: '06' }) })).toContain('status 06');
    expect(createDealBlocker({ ...ready, input: EMPTY_DEAL_INPUT })).toContain('spot rate');
    expect(createDealBlocker(ready)).toBe('');
  });
});

describe('the banks of ZFS_BANKSet', () => {
  beforeEach(() => { sap.request.mockReset(); });

  it('maps a row and drops one without a partner number', () => {
    expect(toBank({ Zbp: ' 0400000002 ', ZbpName: 'Citi Bank' })).toEqual({ id: '0400000002', name: 'Citi Bank' });
    expect(toBank({ Zbp: '0400000003', ZbpText: 'MUFG' })).toEqual({ id: '0400000003', name: 'MUFG' });
    expect(toBank({ Zbp: '', ZbpName: 'x' })).toBeNull();
  });

  it('reads the banks by name and says why when SAP cannot answer', async () => {
    sap.request.mockResolvedValueOnce(answer(200, { d: { results: [{ Zbp: '2', ZbpName: 'Zeta' }, { Zbp: '1', ZbpName: 'Alpha' }, { Zbp: '' }] } }));
    expect((await readBanks()).map(b => b.name)).toEqual(['Alpha', 'Zeta']);
    sap.request.mockResolvedValueOnce(answer(500, 'boom'));
    await expect(readBanks()).rejects.toThrow('The bank list could not be read from SAP.');
  });
});

describe('BO006 Payment Monitor', () => {
  beforeEach(() => { sap.request.mockReset(); });
  const settlement = (over: Partial<Settlement>): Settlement => ({
    bukrs: '9990', rfha: '40000001', tradeDate: '2026-11-09', valueDate: '2027-01-10', bank: '400000000', bankName: 'HSBC', currency1: 'USD', currency2: 'SGD', buySell: 'Buy',
    amount: '1000000', utilization: '0', cancellation: '0', rollover: '0', processed: '0', available: '1000000', leadCurrency: 'USD', uiStatus: 'OPEN', ...over
  });

  it('maps a FwdSettleSet row and reads the deals by value date, dropping one without a deal number', async () => {
    const later = { Bukrs: '9600', Rfha: '40000002', ValueDate: '2027-03-01', UiStatus: 'partial', BankName: '', Bank: '400000003', Amount1: '5', AvailableAmount: '3', LeadCurrency: 'USD' };
    const sooner = { Bukrs: '9990', Rfha: '40000001', ValueDate: '2027-01-10', UiStatus: 'OPEN', BankName: 'HSBC', Bank: '400000000', Amount1: '9' };
    sap.request.mockResolvedValueOnce(answer(200, { d: { results: [later, { Rfha: '' }, sooner] } }));
    const rows = await readSettlements();
    expect(rows.map(s => s.rfha)).toEqual(['40000001', '40000002']);
    expect(rows[1]).toMatchObject({ uiStatus: 'PARTIAL', bank: '400000003', available: '3' });
    const [, , service, call] = sap.request.mock.calls[0];
    expect(service).toEqual({ key: 'fx-mid-office' });
    expect(call).toMatchObject({ path: 'FwdSettleSet' });
    expect(call.method).toBeUndefined();
  });

  it('says why SAP cannot be read', async () => {
    sap.request.mockResolvedValueOnce(answer(500, 'boom'));
    await expect(readSettlements()).rejects.toThrow('The forward settlements could not be read from SAP.');
  });

  it('names the status and its tone, and has a tab for each status', () => {
    expect(settlementText('PARTIAL')).toBe('Partly processed');
    expect(settlementTone('CONSUMED')).toBe('green');
    expect(settlementTone('PARTIAL')).toBe('amber');
    expect(settlementTone('OPEN')).toBe('neutral');
    expect(SETTLEMENT_TABS.map(t => t.label)).toEqual(['All', 'Open', 'Partly processed', 'Fully processed']);
  });

  it('calls a deal past its value date only while a balance is open', () => {
    expect(overdue(settlement({ valueDate: '2026-11-30' }), '2026-12-18')).toBe(true);
    expect(overdue(settlement({ valueDate: '2026-11-30', available: '0', uiStatus: 'CONSUMED' }), '2026-12-18')).toBe(false);
    expect(overdue(settlement({ valueDate: '2026-12-18' }), '2026-12-18')).toBe(false);
  });

  it('filters by company code, bank name or number, currency pair and value date range', () => {
    const s = settlement({});
    expect(matchesSettlement(s, { bukrs: '9600' })).toBe(false);
    expect(matchesSettlement(s, { bank: 'HSBC', pair: 'USD/SGD' })).toBe(true);
    expect(matchesSettlement(settlement({ bankName: '' }), { bank: '400000000' })).toBe(true);
    expect(matchesSettlement(s, { valueFrom: '2027-02-01' })).toBe(false);
    expect(matchesSettlement(s, { search: 'hsbc' })).toBe(true);
    expect(checkSettlementFilter({ valueFrom: '2027-02-01', valueTo: '2027-01-01' })).toContain('must not be after');
  });
});

describe('Create deal', () => {
  beforeEach(() => { sap.request.mockReset(); });

  it('refuses a hedge or a value SAP would refuse, without calling SAP', async () => {
    await expect(createDeal(hedge({ status: '06' }), input)).rejects.toThrow('only from status 05');
    await expect(createDeal(hedge({}), { ...input, bank: '' })).rejects.toThrow('bank');
    expect(sap.request).not.toHaveBeenCalled();
  });

  it('PUTs the rates and the bank, reads the hedge again and returns it with its deal and SAP message', async () => {
    sap.request
      .mockResolvedValueOnce(answer(204, '', { 'sap-message': JSON.stringify({ message: 'Deal 100000500 created.' }) }))
      .mockResolvedValueOnce(answer(200, { d: row({}) }));
    const done = await createDeal(hedge({}), input);
    expect(done.hedge).toMatchObject({ id: '0000000201', status: '07', rfha: '100000500' });
    expect(done.message).toBe('Deal 100000500 created.');
    const [, , service, put] = sap.request.mock.calls[0];
    expect(service).toEqual({ key: 'fx-mid-office' });
    expect(put).toMatchObject({ method: 'PUT', path: "ZFS_ST_360TSet('0000000201')", contentType: 'application/json' });
    expect(put.query).toBeUndefined();
    expect(JSON.parse(put.body)).toEqual(dealPayload('0000000201', input));
  });

  it("shows SAP's reason when it refuses, and never claims a deal SAP did not confirm", async () => {
    sap.request.mockResolvedValueOnce(answer(400, { error: { message: { value: 'Hedge 0000000201 is in status 02, expected 05' } } }));
    await expect(createDeal(hedge({}), input)).rejects.toThrow('Hedge 0000000201 is in status 02, expected 05');
    sap.request.mockResolvedValueOnce(answer(204)).mockResolvedValueOnce(answer(200, { d: row({ Zstatus: '05', Zrfha: '' }) }));
    await expect(createDeal(hedge({}), input)).rejects.toThrow('SAP did not confirm a deal for hedge 0000000201');
  });
});
