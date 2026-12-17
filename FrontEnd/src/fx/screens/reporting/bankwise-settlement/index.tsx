import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useRouter } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { localToday } from '@/fx/hedge/dates';
import { bankSettlement, daysBetween, isOpenForward, SETTLEMENT_WINDOWS, settlementWindow } from '@/fx/sap/forwards-sap';
import { useForwardRequests } from '../use-forward-requests';

const NEXT_SETTLEMENTS = 8;
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort();

/** RP004 Bankwise Settlement: for each bank, the open forwards and when they settle (value date). */
export default function BankwiseSettlement() {
  const router = useRouter();
  const [version, setVersion] = useState(0);
  const { rows, error } = useForwardRequests(version);
  const [bu, setBu] = useState('');
  const [bukrs, setBukrs] = useState('');
  const today = localToday();

  const open = useMemo(() => (rows ?? []).filter(isOpenForward), [rows]);
  const shown = useMemo(() => open.filter(r => (!bu || r.bu === bu) && (!bukrs || r.bukrs === bukrs)), [open, bu, bukrs]);
  const banks = useMemo(() => bankSettlement(shown, today), [shown, today]);

  const inWindow = (key: string) => banks.reduce((n, b) => n + b.windows[key as 'past'], 0);
  const toCorrect = banks.reduce((n, b) => n + b.toCorrect, 0);
  const next = shown
    .filter(r => { const w = settlementWindow(today, r.valueDate); return w === 'week' || w === 'month'; })
    .sort((a, b) => a.valueDate.localeCompare(b.valueDate) || a.deal.localeCompare(b.deal))
    .slice(0, NEXT_SETTLEMENTS);

  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Reporting</span>
          <div className="fx-title-row"><h1>Bankwise Settlement</h1><span className="fx-id">RP004</span></div>
          <p>For each bank, the open forward deals and when they settle.</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>

      <p className="fx-mock-note" role="note"><b>Live SAP data (read only).</b> A deal settles on its value date. The screen counts the forwards that are open today per bank. Whether the payment has already been made is not available yet: the settlement service of SAP does not answer, so a past value date means the deal is still open, not that the payment is late. Amounts are the Trade Value in Currency 1 and are never added across currencies.</p>
      {error && <p className="fx-form-error" role="alert">{error}</p>}

      <section className="panel fx-list" aria-label="Settlement selection">
        <div className="fx-toolbar">
          <label className="field"><span>Business Unit</span>
            <select value={bu} onChange={e => setBu(e.target.value)}><option value="">All</option>{unique(open.map(r => r.bu)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Company Code</span>
            <select value={bukrs} onChange={e => setBukrs(e.target.value)}><option value="">All</option>{unique(open.map(r => r.bukrs)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <span className="fx-keydate">Key date: <b>{formatDate(today)}</b></span>
          <button className="button secondary" onClick={() => setVersion(v => v + 1)}><RefreshCw size={16} />Refresh</button>
        </div>
      </section>

      <div className="fx-kpis" aria-label="Settlement">
        <div className="fx-kpi"><span>Banks</span><b>{banks.length}</b><small>holding open forwards</small></div>
        <div className="fx-kpi"><span>Open forwards</span><b>{shown.length}</b><small>of {open.length} open in SAP</small></div>
        <div className="fx-kpi"><span>Settling in 7 days</span><b>{inWindow('week')}</b><small>from today</small></div>
        <div className="fx-kpi"><span>Settling in 8 to 30 days</span><b>{inWindow('month')}</b><small>from today</small></div>
        <div className="fx-kpi"><span>Past value date</span><b>{inWindow('past')}</b><small>still open</small></div>
        <div className="fx-kpi"><span>To correct</span><b>{toCorrect}</b><small>sent for correction or MT300 incorrect</small></div>
      </div>

      {rows === null ? <p className="fx-loading">Loading forwards…</p> : (
        <>
          <section className="panel fx-list" aria-label="Settlement by bank">
            <div className="fx-panel-head"><h2>Settlement by bank</h2></div>
            <div className="fx-table-wrap">
              <table className="fx-table">
                <thead>
                  <tr>
                    <th>Bank</th><th className="num">Open forwards</th>
                    {SETTLEMENT_WINDOWS.map(w => <th key={w.key} className="num">{w.label}</th>)}
                    <th className="num">Confirmed</th><th className="num">To correct</th><th className="num">Trade Value</th>
                  </tr>
                </thead>
                <tbody>
                  {!banks.length && <tr><td colSpan={9} className="fx-empty">No open forward in the selection.</td></tr>}
                  {banks.map(b => (
                    <tr key={b.bank || 'none'}>
                      <td>{b.name}</td>
                      <td className="num">{b.count}</td>
                      {SETTLEMENT_WINDOWS.map(w => <td key={w.key} className="num">{b.windows[w.key]}</td>)}
                      <td className="num">{b.confirmed}</td>
                      <td className="num">{b.toCorrect}</td>
                      <td className="num">{b.amounts.map(a => <div key={a.currency}>{formatAmount(a.total)} {a.currency}</div>)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel fx-list" aria-label="Next settlements">
            <div className="fx-panel-head">
              <h2>Settling in the next 30 days</h2>
              <button className="button secondary" onClick={() => router.push('/reporting/open-forwards')}>Open Forwards<ArrowRight size={16} /></button>
            </div>
            <div className="fx-table-wrap">
              <table className="fx-table">
                <thead>
                  <tr><th>Value Date</th><th className="num">Days</th><th>Bank</th><th>Deal Number</th><th>Status</th><th>Buy / Sell</th><th className="num">Trade Value</th></tr>
                </thead>
                <tbody>
                  {!next.length && <tr><td colSpan={7} className="fx-empty">No open forward settles in the next 30 days.</td></tr>}
                  {next.map(r => (
                    <tr key={r.id}>
                      <td>{formatDate(r.valueDate)}</td>
                      <td className="num">{daysBetween(today, r.valueDate) ?? '–'}</td>
                      <td>{r.bankName || r.bank || 'No bank'}</td>
                      <td>{r.deal}</td>
                      <td><Badge tone={r.status === '10' ? 'green' : 'amber'}>{r.statusText}</Badge></td>
                      <td>{r.buySell}</td>
                      <td className="num">{formatAmount(r.amount)} {r.currency1}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
