import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useRouter } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { localToday } from '@/fx/hedge/dates';
import { CORRECTION_STATUSES, daysBetween, FORWARD_STATUS_TEXT, groupRows, isOpenForward, isOpenRequest, maturityLadder, STATUS_ORDER } from '@/fx/sap/forwards-sap';
import { Bars } from '../Bars';
import { useForwardRequests } from '../use-forward-requests';

const RECENT_DAYS = 7;
const SOON_DAYS = 30;
const LATEST = 5;
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort();

/** RP006 Front Office Dashboard: the hedge requests on their way to a deal and the forward book they end in. */
export default function FrontOfficeDashboard() {
  const router = useRouter();
  const [version, setVersion] = useState(0);
  const { rows, error } = useForwardRequests(version);
  const [bu, setBu] = useState('');
  const [bukrs, setBukrs] = useState('');
  const today = localToday();

  const scoped = useMemo(() => (rows ?? []).filter(r => (!bu || r.bu === bu) && (!bukrs || r.bukrs === bukrs)), [rows, bu, bukrs]);
  const requests = useMemo(() => scoped.filter(isOpenRequest), [scoped]);
  const forwards = useMemo(() => scoped.filter(isOpenForward), [scoped]);

  const waiting = requests.filter(r => r.status === '01').length;
  const recent = scoped.filter(r => { const d = daysBetween(r.createdOn, today); return d !== null && d >= 0 && d < RECENT_DAYS; }).length;
  const rejected = scoped.filter(r => r.status === '03').length;
  const soon = forwards.filter(r => { const d = daysBetween(today, r.valueDate); return d !== null && d >= 0 && d <= SOON_DAYS; }).length;
  const toCorrect = forwards.filter(r => (CORRECTION_STATUSES as readonly string[]).includes(r.status)).length;

  const pipeline = groupRows(requests, r => r.status, key => FORWARD_STATUS_TEXT[key] ?? `Status ${key}`, STATUS_ORDER);
  const byBu = groupRows(requests, r => r.bu, key => key || 'No business unit');
  const ladder = maturityLadder(forwards, today);
  const latest = [...scoped].sort((a, b) => `${b.createdOn} ${b.createdAt} ${b.id}`.localeCompare(`${a.createdOn} ${a.createdAt} ${a.id}`)).slice(0, LATEST);

  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Reporting</span>
          <div className="fx-title-row"><h1>Front Office Dashboard</h1><span className="fx-id">RP006</span></div>
          <p>The hedge requests of the business units on their way to a deal, and the forward book they end in.</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>

      <p className="fx-mock-note" role="note"><b>Live SAP data (read only).</b> A request is open while it has no deal number yet and is Request Created, Request Confirmed, Sent to 360T or Sent for Deal Creation; a forward is open once its deal exists and is not terminated. Amounts are the Trade Value in Currency 1 and are never added across currencies.</p>
      {error && <p className="fx-form-error" role="alert">{error}</p>}

      <section className="panel fx-list" aria-label="Dashboard selection">
        <div className="fx-toolbar">
          <label className="field"><span>Business Unit</span>
            <select value={bu} onChange={e => setBu(e.target.value)}><option value="">All</option>{unique((rows ?? []).map(r => r.bu)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Company Code</span>
            <select value={bukrs} onChange={e => setBukrs(e.target.value)}><option value="">All</option>{unique((rows ?? []).map(r => r.bukrs)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <span className="fx-keydate">Key date: <b>{formatDate(today)}</b></span>
          <button className="button secondary" onClick={() => setVersion(v => v + 1)}><RefreshCw size={16} />Refresh</button>
        </div>
      </section>

      <div className="fx-kpis" aria-label="Front office">
        <div className="fx-kpi"><span>Open hedge requests</span><b>{requests.length}</b><small>waiting for their deal</small></div>
        <div className="fx-kpi"><span>Waiting for approval</span><b>{waiting}</b><small>Request Created</small></div>
        <div className="fx-kpi"><span>Raised in the last {RECENT_DAYS} days</span><b>{recent}</b><small>all statuses</small></div>
        <div className="fx-kpi"><span>Rejected</span><b>{rejected}</b><small>requests not taken forward</small></div>
        <div className="fx-kpi"><span>Open forwards</span><b>{forwards.length}</b><small>deal created, not terminated</small></div>
        <div className="fx-kpi"><span>Value date within {SOON_DAYS} days</span><b>{soon}</b><small>open forwards</small></div>
        <div className="fx-kpi"><span>To correct</span><b>{toCorrect}</b><small>forwards sent for correction or MT300 incorrect</small></div>
      </div>

      {rows === null ? <p className="fx-loading">Loading requests…</p> : (
        <>
          <div className="fx-dash-grid">
            <Bars title="Request pipeline" slices={pipeline} empty="No open hedge request in the selection." />
            <Bars title="Open requests by business unit" slices={byBu} empty="No open hedge request in the selection." />
            <Bars title="Open forwards by value date" slices={ladder} tone={key => (key === 'past' ? 'red' : undefined)} />
          </div>

          <section className="panel fx-list" aria-label="Latest hedge requests">
            <div className="fx-panel-head">
              <h2>Latest hedge requests</h2>
              <div className="fx-actions">
                <button className="button secondary" onClick={() => router.push('/reporting/open-hedge-requests')}>Open Hedge Requests<ArrowRight size={16} /></button>
                <button className="button secondary" onClick={() => router.push('/reporting/forward-dashboard')}>Forward Dashboard<ArrowRight size={16} /></button>
              </div>
            </div>
            <div className="fx-table-wrap">
              <table className="fx-table">
                <thead>
                  <tr><th>Request Number</th><th>Status</th><th>Business Unit</th><th>Curr1 / Curr2</th><th>Buy / Sell</th><th className="num">Trade Value</th><th>Value Date</th><th>Created</th></tr>
                </thead>
                <tbody>
                  {!latest.length && <tr><td colSpan={8} className="fx-empty">No hedge request in the selection.</td></tr>}
                  {latest.map(r => (
                    <tr key={r.id}>
                      <td>{r.id}</td>
                      <td><Badge tone={r.status === '03' ? 'red' : r.deal ? 'green' : 'amber'}>{r.statusText}</Badge></td>
                      <td>{r.bu}</td>
                      <td>{r.currency1} / {r.currency2}</td>
                      <td>{r.buySell}</td>
                      <td className="num">{formatAmount(r.amount)} {r.currency1}</td>
                      <td>{formatDate(r.valueDate)}</td>
                      <td>{formatDate(r.createdOn)}</td>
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
