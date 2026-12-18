import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useRouter } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { localToday } from '@/fx/hedge/dates';
import { daysBetween, isOpenForward, netOpenPosition } from '@/fx/sap/forwards-sap';
import { useForwardRequests } from '../use-forward-requests';

/** The value date horizons of the selection: only forwards falling due within the days chosen count. */
const HORIZONS = [
  { value: '', label: 'All open forwards' },
  { value: '30', label: 'Within 30 days' },
  { value: '90', label: 'Within 90 days' },
  { value: '180', label: 'Within 180 days' }
];
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort();
const TONE = { Long: 'green', Short: 'red', Flat: 'amber' } as const;

/** RP005 NOP (Net Open Position): bought minus sold per currency over the open forward deals. */
export default function NetOpenPosition() {
  const router = useRouter();
  const [version, setVersion] = useState(0);
  const { rows, error } = useForwardRequests(version);
  const [bu, setBu] = useState('');
  const [bukrs, setBukrs] = useState('');
  const [horizon, setHorizon] = useState('');
  const today = localToday();

  const open = useMemo(() => (rows ?? []).filter(isOpenForward), [rows]);
  const shown = useMemo(() => open.filter(r => {
    if (bu && r.bu !== bu) return false;
    if (bukrs && r.bukrs !== bukrs) return false;
    if (!horizon) return true;
    const days = daysBetween(today, r.valueDate);
    return days !== null && days <= Number(horizon);
  }), [open, bu, bukrs, horizon, today]);
  const positions = useMemo(() => netOpenPosition(shown), [shown]);

  const long = positions.filter(p => p.side === 'Long').length;
  const short = positions.filter(p => p.side === 'Short').length;

  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Reporting</span>
          <div className="fx-title-row"><h1>NOP (Net Open Position)</h1><span className="fx-id">RP005</span></div>
          <p>The amount bought minus the amount sold in each currency, over the open forward deals.</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>

      <p className="fx-mock-note" role="note"><b>Live SAP data (read only).</b> The position is counted in Currency 1 of each open forward: Buy adds the Trade Value, Sell takes it away. The amount in Currency 2 and the valuation in a home currency are not available yet, so the other side of a deal is not counted and positions are never added across currencies. A position that is Long means more bought than sold.</p>
      {error && <p className="fx-form-error" role="alert">{error}</p>}

      <section className="panel fx-list" aria-label="Position selection">
        <div className="fx-toolbar">
          <label className="field"><span>Business Unit</span>
            <select value={bu} onChange={e => setBu(e.target.value)}><option value="">All</option>{unique(open.map(r => r.bu)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Company Code</span>
            <select value={bukrs} onChange={e => setBukrs(e.target.value)}><option value="">All</option>{unique(open.map(r => r.bukrs)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Value Date</span>
            <select value={horizon} onChange={e => setHorizon(e.target.value)}>{HORIZONS.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}</select>
          </label>
          <span className="fx-keydate">Key date: <b>{formatDate(today)}</b></span>
          <button className="button secondary" onClick={() => setVersion(v => v + 1)}><RefreshCw size={16} />Refresh</button>
        </div>
      </section>

      <div className="fx-kpis" aria-label="Positions">
        <div className="fx-kpi"><span>Currencies</span><b>{positions.length}</b><small>with an open position</small></div>
        <div className="fx-kpi"><span>Open forwards</span><b>{shown.length}</b><small>of {open.length} open in SAP</small></div>
        <div className="fx-kpi"><span>Long</span><b>{long}</b><small>currencies bought more than sold</small></div>
        <div className="fx-kpi"><span>Short</span><b>{short}</b><small>currencies sold more than bought</small></div>
      </div>

      {rows === null ? <p className="fx-loading">Loading forwards…</p> : (
        <section className="panel fx-list" aria-label="Net open position by currency">
          <div className="fx-panel-head">
            <h2>Net open position by currency</h2>
            <button className="button secondary" onClick={() => router.push('/reporting/open-forwards')}>Open Forwards<ArrowRight size={16} /></button>
          </div>
          <div className="fx-table-wrap">
            <table className="fx-table">
              <thead>
                <tr><th>Currency</th><th className="num">Buy deals</th><th className="num">Bought</th><th className="num">Sell deals</th><th className="num">Sold</th><th className="num">Net position</th><th>Position</th></tr>
              </thead>
              <tbody>
                {!positions.length && <tr><td colSpan={7} className="fx-empty">No open forward in the selection.</td></tr>}
                {positions.map(p => (
                  <tr key={p.currency}>
                    <td>{p.currency || 'No currency'}</td>
                    <td className="num">{p.buyCount}</td>
                    <td className="num">{formatAmount(p.buy)}</td>
                    <td className="num">{p.sellCount}</td>
                    <td className="num">{formatAmount(p.sell)}</td>
                    <td className="num"><b>{formatAmount(p.net)}</b></td>
                    <td><Badge tone={TONE[p.side]}>{p.side}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
