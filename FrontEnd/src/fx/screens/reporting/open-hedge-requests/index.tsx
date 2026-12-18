import { useMemo, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useRouter } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { localToday } from '@/fx/hedge/dates';
import { amountByCurrency, daysBetween, FORWARD_STATUS_TEXT, isOpenRequest, OPEN_REQUEST_STATUSES, type ForwardRequest } from '@/fx/sap/forwards-sap';
import { useForwardRequests } from '../use-forward-requests';

const SOON_DAYS = 30;
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort();

function matches(r: ForwardRequest, search: string): boolean {
  const q = search.trim().toLowerCase();
  return !q || [r.id, r.bu, r.currency1, r.currency2, r.statusText, r.createdBy].some(v => v.toLowerCase().includes(q));
}

/** RP002 Open Hedge Requests: the business unit hedge requests that wait for their deal. */
export default function OpenHedgeRequests() {
  const router = useRouter();
  const [version, setVersion] = useState(0);
  const { rows, error } = useForwardRequests(version);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [bu, setBu] = useState('');
  const [bukrs, setBukrs] = useState('');
  const [currency, setCurrency] = useState('');
  const [side, setSide] = useState('');
  const today = localToday();

  const open = useMemo(() => (rows ?? []).filter(isOpenRequest).sort((a, b) => a.valueDate.localeCompare(b.valueDate) || a.id.localeCompare(b.id)), [rows]);
  const shown = useMemo(() => open.filter(r =>
    (!status || r.status === status) && (!bu || r.bu === bu) && (!bukrs || r.bukrs === bukrs) && (!currency || r.currency1 === currency) && (!side || r.buySell === side) && matches(r, search)
  ), [open, status, bu, bukrs, currency, side, search]);

  const count = (code: string) => shown.filter(r => r.status === code).length;
  const pastDue = shown.filter(r => (daysBetween(today, r.valueDate) ?? 0) < 0).length;
  const soon = shown.filter(r => { const d = daysBetween(today, r.valueDate); return d !== null && d >= 0 && d <= SOON_DAYS; }).length;
  const totals = amountByCurrency(shown);

  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Reporting</span>
          <div className="fx-title-row"><h1>Open Hedge Requests</h1><span className="fx-id">RP002</span></div>
          <p>The hedge requests of the business units that wait for their deal, nearest value date first.</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>

      <p className="fx-mock-note" role="note"><b>Live SAP data (read only).</b> A request is open while it has no deal number yet and is Request Created, Request Confirmed, Sent to 360T or Sent for Deal Creation. Amounts are the Trade Value in Currency 1 and are never added across currencies.</p>
      {error && <p className="fx-form-error" role="alert">{error}</p>}

      <div className="fx-kpis" aria-label="Open hedge requests">
        <div className="fx-kpi"><span>Open requests</span><b>{shown.length}</b><small>of {open.length} open in SAP</small></div>
        <div className="fx-kpi"><span>Request Created</span><b>{count('01')}</b><small>waiting for approval</small></div>
        <div className="fx-kpi"><span>Request Confirmed</span><b>{count('02')}</b><small>approved, not at 360T yet</small></div>
        <div className="fx-kpi"><span>At 360T or deal creation</span><b>{count('05') + count('06')}</b><small>sent, no deal yet</small></div>
        <div className="fx-kpi"><span>Past value date</span><b>{pastDue}</b><small>{soon} within {SOON_DAYS} days</small></div>
      </div>

      <section className="panel fx-list" aria-label="Open hedge request list">
        <div className="fx-toolbar">
          <label className="field fx-search"><span>Search</span><input type="search" placeholder="Request ID, business unit, currency, status, created by" value={search} onChange={e => setSearch(e.target.value)} /></label>
          <label className="field"><span>Status</span>
            <select value={status} onChange={e => setStatus(e.target.value)}><option value="">All</option>{OPEN_REQUEST_STATUSES.map(code => <option key={code} value={code}>{FORWARD_STATUS_TEXT[code]}</option>)}</select>
          </label>
          <label className="field"><span>Business Unit</span>
            <select value={bu} onChange={e => setBu(e.target.value)}><option value="">All</option>{unique(open.map(r => r.bu)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Company Code</span>
            <select value={bukrs} onChange={e => setBukrs(e.target.value)}><option value="">All</option>{unique(open.map(r => r.bukrs)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Currency 1</span>
            <select value={currency} onChange={e => setCurrency(e.target.value)}><option value="">All</option>{unique(open.map(r => r.currency1)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Buy / Sell</span>
            <select value={side} onChange={e => setSide(e.target.value)}><option value="">All</option><option value="BUY">BUY</option><option value="SELL">SELL</option></select>
          </label>
          <button className="button secondary" onClick={() => setVersion(v => v + 1)}><RefreshCw size={16} />Refresh</button>
        </div>

        <p className="fx-totals" aria-label="Open amount by currency">
          <b>Open amount:</b> {totals.length ? totals.map(t => `${t.currency} ${formatAmount(t.total)} (${t.count})`).join(' · ') : '–'}
        </p>

        <div className="fx-table-wrap">
          <table className="fx-table">
            <thead>
              <tr>
                <th>Request ID</th><th>Status</th><th>Business Unit</th><th>Company Code</th><th>Curr1 / Curr2</th><th>Buy / Sell</th>
                <th className="num">Trade Value</th><th>Booking Date</th><th>Value Date</th><th className="num">Days to Value Date</th>
                <th>Created By</th><th>Created On</th><th className="num">Days Open</th>
              </tr>
            </thead>
            <tbody>
              {rows === null && <tr><td colSpan={13} className="fx-empty">Loading hedge requests…</td></tr>}
              {rows !== null && !shown.length && <tr><td colSpan={13} className="fx-empty">No open hedge requests match the selection.</td></tr>}
              {shown.map(r => {
                const toValue = daysBetween(today, r.valueDate);
                return (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td><Badge tone={toValue !== null && toValue < 0 ? 'red' : 'amber'}>{r.statusText}</Badge></td>
                    <td>{r.bu}</td>
                    <td>{r.bukrs}</td>
                    <td>{r.currency1} / {r.currency2}</td>
                    <td>{r.buySell}</td>
                    <td className="num">{formatAmount(r.amount)} {r.currency1}</td>
                    <td>{formatDate(r.bookingDate)}</td>
                    <td>{formatDate(r.valueDate)}</td>
                    <td className="num">{toValue ?? '–'}</td>
                    <td>{r.createdBy}</td>
                    <td>{formatDate(r.createdOn)}</td>
                    <td className="num">{daysBetween(r.createdOn, today) ?? '–'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
