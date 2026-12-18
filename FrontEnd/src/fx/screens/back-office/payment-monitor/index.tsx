import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { ArrowLeft, RefreshCw, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { TransactionLink } from '@/components/trm/TransactionLink';
import { TransactionProvider } from '@/components/trm/TransactionProvider';
import { useRouter } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { localToday } from '@/fx/hedge/dates';
import { backOfficeService } from '@/fx/hedge/back-office-service';
import {
  checkSettlementFilter, distinctText, inSettlementTab, matchesSettlement, overdue, PAYMENT_MISSING, SETTLEMENT_TABS, settlementBank, settlementText, settlementTone,
  type Settlement, type SettlementFilter
} from '@/fx/hedge/payment-monitor-rules';

/** Every settlement read from SAP, read again whenever `version` changes. `error` is SAP's reason when they could not be read. */
function useSettlements(version: number): { rows: Settlement[] | null; error: string } {
  const [state, setState] = useState<{ rows: Settlement[] | null; error: string } | null>(null);
  useEffect(() => {
    let live = true;
    backOfficeService.settlements()
      .then(rows => { if (live) setState({ rows, error: '' }); })
      .catch((e: unknown) => { if (live) setState({ rows: [], error: e instanceof Error && e.message ? e.message : 'SAP could not be read.' }); });
    return () => { live = false; };
  }, [version]);
  return state ?? { rows: null, error: '' };
}

/**
 * BO006 Payment Monitor: the forward deals with how far each is settled, read live from SAP (FwdSettleSet of ZFS_ST_SRV):
 * the amount used, cancelled and rolled over, and what is still open. Read only. SAP has no service for the payments
 * themselves, so there is no payment status (see PAYMENT_MISSING).
 */
export default function PaymentMonitor() {
  const router = useRouter();
  const [today] = useState(localToday);
  const [version, setVersion] = useState(0);
  const { rows, error } = useSettlements(version);
  const [tab, setTab] = useState(SETTLEMENT_TABS[0].id);
  const [filter, setFilter] = useState<SettlementFilter>({});
  const problem = checkSettlementFilter(filter);
  const list = useMemo(() => rows ?? [], [rows]);
  const filtered = useMemo(() => (problem ? [] : list.filter(s => matchesSettlement(s, filter))), [list, filter, problem]);
  const statuses = SETTLEMENT_TABS.find(t => t.id === tab)?.statuses ?? null;
  const shown = filtered.filter(s => inSettlementTab(statuses, s));
  const filtering = Object.values(filter).some(Boolean);
  const set = (key: keyof SettlementFilter) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFilter(f => ({ ...f, [key]: e.target.value }));
  const options = (values: string[]) => <><option value="">All</option>{values.map(v => <option key={v} value={v}>{v}</option>)}</>;
  const count = (fn: (s: Settlement) => boolean) => (rows === null ? '…' : list.filter(fn).length);

  const table = (
    <>
      <div className="fx-toolbar">
        <label className="field fx-search"><span>Search</span><input type="search" placeholder="Deal, bank, currency" value={filter.search ?? ''} onChange={set('search')} /></label>
        <label className="field"><span>Company Code</span><select value={filter.bukrs ?? ''} onChange={set('bukrs')}>{options(distinctText(list.map(s => s.bukrs)))}</select></label>
        <label className="field"><span>Bank</span><select value={filter.bank ?? ''} onChange={set('bank')}>{options(distinctText(list.map(settlementBank)))}</select></label>
        <label className="field"><span>Currency pair</span><select value={filter.pair ?? ''} onChange={set('pair')}>{options(distinctText(list.map(s => `${s.currency1}/${s.currency2}`)))}</select></label>
        <label className="field"><span>Value Date from</span><input type="date" value={filter.valueFrom ?? ''} onChange={set('valueFrom')} /></label>
        <label className="field"><span>Value Date to</span><input type="date" value={filter.valueTo ?? ''} onChange={set('valueTo')} /></label>
        <button className="button secondary" disabled={!filtering} onClick={() => setFilter({})}><X size={16} />Clear</button>
        <button className="button secondary" onClick={() => setVersion(v => v + 1)}><RefreshCw size={16} />Refresh</button>
      </div>
      {problem && <p className="fx-form-error fx-inline-error" role="alert">{problem}</p>}

      <div className="fx-table-wrap">
        <table className="fx-table">
          <thead>
            <tr>
              <th>Status</th><th>Company Code</th><th>Financial Transaction</th><th>Bank</th><th>Value Date</th><th>Curr1 / Curr2</th><th>Buy / Sell</th>
              <th className="num">Deal amount</th><th className="num">Processed</th><th className="num">Still open</th>
            </tr>
          </thead>
          <tbody>
            {rows === null && <tr><td colSpan={10} className="fx-empty">Loading forward settlements from SAP…</td></tr>}
            {rows !== null && !shown.length && <tr><td colSpan={10} className="fx-empty">{error ? 'The forward settlements could not be read from SAP.' : filtering || statuses ? 'No deals match the selection.' : 'SAP has no forward settlement to show.'}</td></tr>}
            {shown.map(s => (
              <tr key={`${s.bukrs}-${s.rfha}`}>
                <td><Badge tone={settlementTone(s.uiStatus)}>{settlementText(s.uiStatus)}</Badge></td>
                <td>{s.bukrs}</td>
                <td><TransactionLink target={{ kind: 'deal', bukrs: s.bukrs, deal: s.rfha }}>{s.rfha}</TransactionLink></td>
                <td>{settlementBank(s) || '–'}</td>
                <td>{formatDate(s.valueDate)}{overdue(s, today) && <small className="fx-sub">Value date passed</small>}</td>
                <td>{s.currency1} / {s.currency2}</td>
                <td>{s.buySell || '–'}</td>
                <td className="num">{formatAmount(s.amount)} {s.currency1}</td>
                <td className="num">{formatAmount(s.processed)} {s.leadCurrency}<small className="fx-sub">Used {formatAmount(s.utilization)} · Cancelled {formatAmount(s.cancellation)} · Rolled over {formatAmount(s.rollover)}</small></td>
                <td className="num">{formatAmount(s.available)} {s.leadCurrency}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows !== null && <p className="fx-hint fx-count">Showing {shown.length} of {rows.length} deals.</p>}
    </>
  );

  return (
    <TransactionProvider>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Back Office</span>
          <div className="fx-title-row"><h1>Payment Monitor</h1><span className="fx-id">BO006</span><span className="fx-role-tag">SAP service ZFS_ST_SRV</span></div>
          <p>Follow how far each forward deal is settled: the amount processed, the amount still open and the deals past their value date.</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>

      <p className="fx-mock-note" role="note"><b>Live SAP data (read only).</b> Forward deals with their utilisation, cancellation and rollover, from FwdSettleSet of ZFS_ST_SRV; nothing on this screen changes SAP.</p>
      <p className="fx-hint" role="note">{PAYMENT_MISSING}</p>
      {error && <p className="fx-form-error" role="alert">{error}</p>}

      <div className="fx-kpis" aria-label="Payment Monitor figures">
        <div className="fx-kpi"><span>Deals</span><b>{count(() => true)}</b><small>Forward deals in SAP</small></div>
        <div className="fx-kpi"><span>Open</span><b>{count(s => s.uiStatus === 'OPEN')}</b><small>Nothing processed yet</small></div>
        <div className="fx-kpi"><span>Partly processed</span><b>{count(s => s.uiStatus === 'PARTIAL')}</b><small>A balance is left</small></div>
        <div className="fx-kpi"><span>Fully processed</span><b>{count(s => s.uiStatus === 'CONSUMED')}</b><small>No balance left</small></div>
        <div className="fx-kpi"><span>Value date passed</span><b>{rows === null ? '…' : list.filter(s => overdue(s, today)).length}</b><small>Value date before today, balance open</small></div>
      </div>

      <section className="panel fx-list" aria-label="Payment Monitor list">
        <Tabs label="Settlement status" current={tab} onSelect={setTab} tabs={SETTLEMENT_TABS.map(t => ({ id: t.id, label: `${t.label} (${filtered.filter(s => inSettlementTab(t.statuses, s)).length})` }))}>{table}</Tabs>
      </section>
    </TransactionProvider>
  );
}
