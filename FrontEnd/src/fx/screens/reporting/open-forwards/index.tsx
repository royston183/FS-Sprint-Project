import { useMemo, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useRouter } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { localToday } from '@/fx/hedge/dates';
import { amountByCurrency, daysBetween, isOpenForward, type ForwardRequest } from '@/fx/sap/forwards-sap';
import { useForwardRequests } from '../use-forward-requests';

const SOON_DAYS = 30;
const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort();
const bankLabel = (r: ForwardRequest) => r.bankName || r.bank || '–';

function toneOf(r: ForwardRequest, today: string): 'green' | 'amber' | 'red' {
  const days = daysBetween(today, r.valueDate);
  if (days !== null && days < 0) return 'red';
  return r.status === '10' ? 'green' : 'amber';
}

function matches(r: ForwardRequest, search: string): boolean {
  const q = search.trim().toLowerCase();
  return !q || [r.deal, r.id, r.bu, r.currency1, r.currency2, r.bankName, r.bank, r.statusText].some(v => v.toLowerCase().includes(q));
}

/** RP001 Open Forwards: the forward deals SAP has created from hedge requests and that are not terminated yet. */
export default function OpenForwards() {
  const router = useRouter();
  const [version, setVersion] = useState(0);
  const { rows, error } = useForwardRequests(version);
  const [search, setSearch] = useState('');
  const [bu, setBu] = useState('');
  const [bukrs, setBukrs] = useState('');
  const [bank, setBank] = useState('');
  const [currency, setCurrency] = useState('');
  const [side, setSide] = useState('');
  const today = localToday();

  const open = useMemo(() => (rows ?? []).filter(isOpenForward).sort((a, b) => a.valueDate.localeCompare(b.valueDate) || a.deal.localeCompare(b.deal)), [rows]);
  const shown = useMemo(() => open.filter(r =>
    (!bu || r.bu === bu) && (!bukrs || r.bukrs === bukrs) && (!bank || r.bank === bank) && (!currency || r.currency1 === currency) && (!side || r.buySell === side) && matches(r, search)
  ), [open, bu, bukrs, bank, currency, side, search]);

  const pastDue = shown.filter(r => (daysBetween(today, r.valueDate) ?? 0) < 0).length;
  const soon = shown.filter(r => { const d = daysBetween(today, r.valueDate); return d !== null && d >= 0 && d <= SOON_DAYS; }).length;
  const totals = amountByCurrency(shown);
  const banks = unique(open.map(r => r.bank)).map(code => ({ code, name: bankLabel(open.find(r => r.bank === code)!) }));

  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Reporting</span>
          <div className="fx-title-row"><h1>Open Forwards</h1><span className="fx-id">RP001</span></div>
          <p>The forward deals that SAP has created from hedge requests and that are not terminated yet, nearest value date first.</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>

      <p className="fx-mock-note" role="note"><b>Live SAP data (read only).</b> A forward is open when its deal number is filled and its status is not Deal Terminated or Deal Termination Confirmed. Amounts are in Currency 1 and are never added across currencies. The leg amounts, product type and counterparty of the deal are not available yet.</p>
      {error && <p className="fx-form-error" role="alert">{error}</p>}

      <div className="fx-kpis" aria-label="Open forwards">
        <div className="fx-kpi"><span>Open forwards</span><b>{shown.length}</b><small>of {open.length} open in SAP</small></div>
        <div className="fx-kpi"><span>Value date within {SOON_DAYS} days</span><b>{soon}</b><small>from today</small></div>
        <div className="fx-kpi"><span>Past value date</span><b>{pastDue}</b><small>still open</small></div>
        <div className="fx-kpi"><span>Banks</span><b>{unique(shown.map(r => r.bank)).length}</b><small>holding the deals</small></div>
      </div>

      <section className="panel fx-list" aria-label="Open forward deals">
        <div className="fx-toolbar">
          <label className="field fx-search"><span>Search</span><input type="search" placeholder="Deal number, request ID, business unit, currency, bank" value={search} onChange={e => setSearch(e.target.value)} /></label>
          <label className="field"><span>Business Unit</span>
            <select value={bu} onChange={e => setBu(e.target.value)}><option value="">All</option>{unique(open.map(r => r.bu)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Company Code</span>
            <select value={bukrs} onChange={e => setBukrs(e.target.value)}><option value="">All</option>{unique(open.map(r => r.bukrs)).map(v => <option key={v} value={v}>{v}</option>)}</select>
          </label>
          <label className="field"><span>Bank</span>
            <select value={bank} onChange={e => setBank(e.target.value)}><option value="">All</option>{banks.map(b => <option key={b.code} value={b.code}>{b.name}</option>)}</select>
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
                <th>Deal Number</th><th>Request ID</th><th>Status</th><th>Business Unit</th><th>Company Code</th><th>Bank</th><th>Curr1 / Curr2</th><th>Buy / Sell</th>
                <th className="num">Trade Value</th><th className="num">Spot Rate</th><th className="num">Swap Rate</th><th className="num">Forward Rate</th>
                <th>Booking Date</th><th>Value Date</th><th className="num">Days to Value Date</th>
              </tr>
            </thead>
            <tbody>
              {rows === null && <tr><td colSpan={15} className="fx-empty">Loading forwards…</td></tr>}
              {rows !== null && !shown.length && <tr><td colSpan={15} className="fx-empty">No open forwards match the selection.</td></tr>}
              {shown.map(r => (
                <tr key={r.id}>
                  <td>{r.deal}</td>
                  <td>{r.id}</td>
                  <td><Badge tone={toneOf(r, today)}>{r.statusText}</Badge></td>
                  <td>{r.bu}</td>
                  <td>{r.bukrs}</td>
                  <td>{bankLabel(r)}</td>
                  <td>{r.currency1} / {r.currency2}</td>
                  <td>{r.buySell}</td>
                  <td className="num">{formatAmount(r.amount)} {r.currency1}</td>
                  <td className="num">{r.spotRate}</td>
                  <td className="num">{r.swapRate}</td>
                  <td className="num">{r.forwardRate}</td>
                  <td>{formatDate(r.bookingDate)}</td>
                  <td>{formatDate(r.valueDate)}</td>
                  <td className="num">{daysBetween(today, r.valueDate) ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
