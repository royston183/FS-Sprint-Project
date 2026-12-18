import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useRouter } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { localToday } from '@/fx/hedge/dates';
import { daysBetween, FORWARD_STATUS_TEXT, groupRows, isOpenForward, maturityLadder, STATUS_ORDER, type ForwardRequest, type Slice } from '@/fx/sap/forwards-sap';
import { Bars } from '../Bars';
import { useForwardRequests } from '../use-forward-requests';

const SOON_DAYS = 30;
const NEXT_DUE = 5;
/** Status 11 Sent For correction and 12 MT300 Incorrect: the deals that need a correction. */
const CORRECTION = ['11', '12'];
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort();
const bankLabel = (r: ForwardRequest) => r.bankName || r.bank || 'No bank';

/** RP003 Forward Dashboard: where the open forward book stands, when it falls due and with which bank. */
export default function ForwardDashboard() {
  const router = useRouter();
  const [version, setVersion] = useState(0);
  const { rows, error } = useForwardRequests(version);
  const [bu, setBu] = useState('');
  const [bukrs, setBukrs] = useState('');
  const [bank, setBank] = useState('');
  const today = localToday();

  const open = useMemo(() => (rows ?? []).filter(isOpenForward), [rows]);
  const shown = useMemo(() => open.filter(r => (!bu || r.bu === bu) && (!bukrs || r.bukrs === bukrs) && (!bank || r.bank === bank)), [open, bu, bukrs, bank]);
  const banks = unique(open.map(r => r.bank)).map(code => ({ code, name: bankLabel(open.find(r => r.bank === code)!) }));

  const pastDue = shown.filter(r => (daysBetween(today, r.valueDate) ?? 0) < 0).length;
  const soon = shown.filter(r => { const d = daysBetween(today, r.valueDate); return d !== null && d >= 0 && d <= SOON_DAYS; }).length;
  const confirmed = shown.filter(r => r.status === '10').length;
  const toCorrect = shown.filter(r => CORRECTION.includes(r.status)).length;

  const ladder = maturityLadder(shown, today);
  const byStatus = groupRows(shown, r => r.status, key => FORWARD_STATUS_TEXT[key] ?? `Status ${key}`, STATUS_ORDER);
  const byBank = groupRows(shown, r => r.bank, (_key, sample) => bankLabel(sample));
  const byCurrency = groupRows(shown, r => r.currency1, key => key || 'No currency');
  const sideNote = (s: Slice) => {
    const own = shown.filter(r => r.currency1 === s.key);
    return `Buy ${own.filter(r => r.buySell === 'BUY').length} · Sell ${own.filter(r => r.buySell === 'SELL').length}`;
  };
  const nextDue = shown.filter(r => (daysBetween(today, r.valueDate) ?? -1) >= 0).sort((a, b) => a.valueDate.localeCompare(b.valueDate) || a.deal.localeCompare(b.deal)).slice(0, NEXT_DUE);

  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Reporting</span>
          <div className="fx-title-row"><h1>Forward Dashboard</h1><span className="fx-id">RP003</span></div>
          <p>Where the open forward deals stand, when they fall due and with which bank.</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>

      <p className="fx-mock-note" role="note"><b>Live SAP data (read only).</b> The dashboard counts the forwards that are open today: deal number filled and not Deal Terminated or Deal Termination Confirmed. Amounts are the Trade Value in Currency 1 and are never added across currencies. The leg amounts, product type and counterparty of the deal are not available yet.</p>
      {error && <p className="fx-form-error" role="alert">{error}</p>}

      <section className="panel fx-list" aria-label="Dashboard selection">
        <div className="fx-toolbar">
          <label className="field"><span>Business Unit</span>
            <select value={bu} onChange={e => setBu(e.target.value)}><option value="">All</option>{unique(open.map(r => r.bu)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Company Code</span>
            <select value={bukrs} onChange={e => setBukrs(e.target.value)}><option value="">All</option>{unique(open.map(r => r.bukrs)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Bank</span>
            <select value={bank} onChange={e => setBank(e.target.value)}><option value="">All</option>{banks.map(b => <option key={b.code} value={b.code}>{b.name}</option>)}</select>
          </label>
          <span className="fx-keydate">Key date: <b>{formatDate(today)}</b></span>
          <button className="button secondary" onClick={() => setVersion(v => v + 1)}><RefreshCw size={16} />Refresh</button>
        </div>
      </section>

      <div className="fx-kpis" aria-label="Open forwards">
        <div className="fx-kpi"><span>Open forwards</span><b>{shown.length}</b><small>of {open.length} open in SAP</small></div>
        <div className="fx-kpi"><span>Value date within {SOON_DAYS} days</span><b>{soon}</b><small>from today</small></div>
        <div className="fx-kpi"><span>Past value date</span><b>{pastDue}</b><small>still open</small></div>
        <div className="fx-kpi"><span>Confirmed by the bank</span><b>{confirmed}</b><small>Deal Confirmed</small></div>
        <div className="fx-kpi"><span>To correct</span><b>{toCorrect}</b><small>sent for correction or MT300 incorrect</small></div>
        <div className="fx-kpi"><span>Banks</span><b>{unique(shown.map(r => r.bank)).length}</b><small>holding the deals</small></div>
      </div>

      {rows === null ? <p className="fx-loading">Loading forwards…</p> : (
        <>
          <div className="fx-dash-grid">
            <Bars title="Maturity ladder" slices={ladder} tone={key => (key === 'past' ? 'red' : undefined)} />
            <Bars title="By status" slices={byStatus} />
            <Bars title="By bank" slices={byBank} />
            <Bars title="By currency" slices={byCurrency} note={sideNote} />
          </div>

          <section className="panel fx-list" aria-label="Next forwards to fall due">
            <div className="fx-panel-head">
              <h2>Next to fall due</h2>
              <button className="button secondary" onClick={() => router.push('/reporting/open-forwards')}>Open Forwards<ArrowRight size={16} /></button>
            </div>
            <div className="fx-table-wrap">
              <table className="fx-table">
                <thead>
                  <tr><th>Deal Number</th><th>Status</th><th>Business Unit</th><th>Bank</th><th>Curr1 / Curr2</th><th>Buy / Sell</th><th className="num">Trade Value</th><th>Value Date</th><th className="num">Days to Value Date</th></tr>
                </thead>
                <tbody>
                  {!nextDue.length && <tr><td colSpan={9} className="fx-empty">No open forward falls due from today.</td></tr>}
                  {nextDue.map(r => (
                    <tr key={r.id}>
                      <td>{r.deal}</td>
                      <td><Badge tone={r.status === '10' ? 'green' : 'amber'}>{r.statusText}</Badge></td>
                      <td>{r.bu}</td>
                      <td>{bankLabel(r)}</td>
                      <td>{r.currency1} / {r.currency2}</td>
                      <td>{r.buySell}</td>
                      <td className="num">{formatAmount(r.amount)} {r.currency1}</td>
                      <td>{formatDate(r.valueDate)}</td>
                      <td className="num">{daysBetween(today, r.valueDate) ?? '–'}</td>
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
