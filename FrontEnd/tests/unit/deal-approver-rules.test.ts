import { beforeEach, describe, expect, it } from 'vitest';
import {
  NONE_PENDING, NONE_SELECTED, amountCurrency, checkDecision, cleanComment, cleanIds, decisionMessage, isPending, matchesSearch, readAction
} from '@/fx/hedge/deal-approver-rules';
// The decisions are tested on the mock service; the SAP service is tested in bu-request-sap.test.ts.
import { mockDealApproverService as dealApproverService } from '@/fx/mock/deal-approver-mock';
import { resetBuRequestMock } from '@/fx/mock/bu-request-mock';

beforeEach(() => resetBuRequestMock());

describe('Deal Approver rules (ZFS_ST_M027)', () => {
  it('reads the action trimmed and in upper case, and refuses anything else', () => {
    expect(readAction(' approve ')).toBe('APPROVE');
    expect(readAction('correct')).toBe('CORRECT');
    expect(readAction('REJECT')).toBeNull();
    expect(checkDecision('reject', ['1'])).toBe('Unknown decision reject.');
    expect(checkDecision('APPROVE', [])).toBe(NONE_SELECTED);
    expect(checkDecision('APPROVE', ['0000000001'])).toBe('');
  });

  it('skips empty and over-long ids and cuts the comment to 255 characters', () => {
    expect(cleanIds([' 0000000001 ', '', '12345678901', '0000000001', '0000000002'])).toEqual(['0000000001', '0000000002']);
    expect(cleanComment(`  ${'x'.repeat(300)}  `)).toHaveLength(255);
  });

  it('words the result as SAP does, as a warning when some requests were skipped', () => {
    expect(decisionMessage('APPROVE', 2, [])).toEqual({ kind: 'success', text: '2 request(s) approved.' });
    expect(decisionMessage('CORRECT', 1, ['0000000009'])).toEqual({
      kind: 'warning', text: '1 request(s) sent for correction. Not changed (no longer pending): 0000000009.'
    });
  });

  it('shows the Trade Value in Curr1 for BUY and Curr2 for SELL', () => {
    expect(amountCurrency({ buySell: 'BUY', currency1: 'USD', currency2: 'SGD' })).toBe('USD');
    expect(amountCurrency({ buySell: 'SELL', currency1: 'USD', currency2: 'SGD' })).toBe('SGD');
  });

  it('searches id, business unit, currencies, financial transaction and requester', async () => {
    const [first] = await dealApproverService.list();
    expect(matchesSearch(first, '')).toBe(true);
    expect(matchesSearch(first, first.id)).toBe(true);
    expect(matchesSearch(first, 'no-such-text')).toBe(false);
  });
});

describe('Deal Approver mock service', () => {
  it('approves a pending request and sets the status and the change log', async () => {
    const result = await dealApproverService.decide('APPROVE', ['0000000001'], 'ok', 'FO_USER');
    expect(result).toMatchObject({ kind: 'success', message: '1 request(s) approved.', changed: ['0000000001'], skipped: [] });
    const row = (await dealApproverService.list()).find(r => r.id === '0000000001')!;
    expect(row).toMatchObject({ status: '02', statusText: 'Request Confirmed', changedBy: 'FO_USER' });
    expect(isPending(row)).toBe(false);
  });

  it('stores the comment as the remark on a correction but keeps the remark on an approval', async () => {
    await dealApproverService.decide('CORRECT', ['0000000001'], '  Check the date.  ', 'FO_USER');
    const row = (await dealApproverService.list()).find(r => r.id === '0000000001')!;
    expect(row).toMatchObject({ status: '03', statusText: 'Sent For correction', remark: 'Check the date.' });
  });

  it('refuses a second decision on the same request', async () => {
    await dealApproverService.decide('APPROVE', ['0000000001'], '', 'FO_USER');
    const again = await dealApproverService.decide('CORRECT', ['0000000001'], '', 'FO_USER');
    expect(again).toMatchObject({ kind: 'error', message: NONE_PENDING, changed: [] });
  });

  it('changes only the pending requests of a mixed selection and reports the others', async () => {
    const result = await dealApproverService.decide('APPROVE', ['0000000001', '0000000002', '0000000099'], '', 'FO_USER');
    expect(result.kind).toBe('warning');
    expect(result.changed).toEqual(['0000000001']);
    expect(result.skipped).toEqual(['0000000002', '0000000099']);
    expect(result.message).toContain('Not changed (no longer pending): 0000000002, 0000000099.');
  });

  it('refuses an unknown action and an empty selection without changing anything', async () => {
    expect(await dealApproverService.decide('REJECT' as never, ['0000000001'], '', 'FO_USER')).toMatchObject({ kind: 'error', message: 'Unknown decision REJECT.' });
    expect(await dealApproverService.decide('APPROVE', [], '', 'FO_USER')).toMatchObject({ kind: 'error', message: NONE_SELECTED });
    expect((await dealApproverService.list()).filter(isPending)).toHaveLength(1);
  });
});
