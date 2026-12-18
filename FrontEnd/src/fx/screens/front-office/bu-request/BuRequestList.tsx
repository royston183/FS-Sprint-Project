import { useMemo, useState } from 'react';
import { ArrowLeft, Plus, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { useRouter } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { BU_LIMITS, canEdit } from '@/fx/hedge/bu-request-rules';
import type { BuRequest, BuStatusCode } from '@/fx/hedge/types';
import { BU_ROUTE, useBuLookups, useBuRequests } from './use-bu-data';

const TONE: Record<BuStatusCode, 'amber' | 'green' | 'red'> = { '01': 'amber', '02': 'green', '03': 'red' };

export function BuRequestList() {
  const router = useRouter();
  const lookups = useBuLookups();
  const [version, setVersion] = useState(0);
  const { rows, error } = useBuRequests(version);
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [bu, setBu] = useState('');
  const [side, setSide] = useState('');

  const count = (code: BuStatusCode) => rows?.filter(r => r.status === code).length ?? 0;
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows ?? []).filter(r =>
      (tab === 'all' || r.status === tab) && (!bu || r.bu === bu) && (!side || r.buySell === side)
      && (!q || [r.id, r.bu, r.currency1, r.currency2, r.rfha, r.createdBy].some(v => v.toLowerCase().includes(q))));
  }, [rows, tab, search, bu, side]);

  const open = (r: BuRequest) => router.push(`${BU_ROUTE}?open=${encodeURIComponent(r.id)}`);
  const statuses = lookups?.statuses ?? [];

  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Front Office</span>
          <div className="fx-title-row"><h1>BU Request Screen</h1><span className="fx-id">FO001</span><span className="fx-role-tag">SAP program ZFS_ST_M001</span></div>
          <p>Raise a business unit hedge request and follow it until the approver confirms it.</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
          <button className="button" onClick={() => router.push(`${BU_ROUTE}?new=1`)}><Plus size={16} />New BU Request</button>
        </div>
      </div>

      {lookups?.source === 'mock' && <p className="fx-mock-note" role="note"><b>Mock data.</b> The requests and lists on this screen are samples held in this browser session; nothing is read from or sent to SAP yet.</p>}
      {lookups?.source === 'sap' && <p className="fx-mock-note" role="note"><b>Live SAP data.</b> The requests are read from SAP, and a new or corrected request is saved in SAP and appears here once SAP confirms it. Documents are not shown yet.</p>}
      {error && <p className="fx-form-error" role="alert">{error}</p>}

      <div className="fx-kpis" aria-label="Requests by status">
        <div className="fx-kpi"><span>Requests</span><b>{rows?.length ?? 0}</b><small>last {BU_LIMITS.recentRows}, newest first</small></div>
        {statuses.map(s => <div className="fx-kpi" key={s.code}><span>{s.text}</span><b>{count(s.code)}</b><small>status {s.code}</small></div>)}
      </div>

      <section className="panel fx-list" aria-label="Recent requests">
        <Tabs label="Request status" current={tab} onSelect={setTab}
          tabs={[{ id: 'all', label: `All (${rows?.length ?? 0})` }, ...statuses.map(s => ({ id: s.code, label: `${s.text} (${count(s.code)})` }))]}>
          <div className="fx-toolbar">
            <label className="field fx-search"><span>Search</span><input type="search" placeholder="Request ID, business unit, currency" value={search} onChange={e => setSearch(e.target.value)} /></label>
            <label className="field"><span>Business Unit</span>
              <select value={bu} onChange={e => setBu(e.target.value)}><option value="">All</option>{lookups?.businessUnits.map(b => <option key={b.code} value={b.code}>{b.name}</option>)}</select>
            </label>
            <label className="field"><span>Buy / Sell</span>
              <select value={side} onChange={e => setSide(e.target.value)}><option value="">All</option><option value="BUY">BUY</option><option value="SELL">SELL</option></select>
            </label>
            <button className="button secondary" onClick={() => setVersion(v => v + 1)}><RefreshCw size={16} />Refresh</button>
          </div>

          <div className="fx-table-wrap">
            <table className="fx-table">
              <thead>
                <tr>
                  <th>Request ID</th><th>Status</th><th>Business Unit</th><th>Company Code</th><th>Booking Date</th><th>Value Date</th>
                  <th>Curr1 / Curr2</th><th>Buy / Sell</th><th className="num">Trade Value</th><th>Financial Transaction</th><th className="num">Documents</th><th>Created</th><th><span className="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody>
                {rows === null && <tr><td colSpan={13} className="fx-empty">Loading requests…</td></tr>}
                {rows !== null && !shown.length && <tr><td colSpan={13} className="fx-empty">No BU requests match the selection.</td></tr>}
                {shown.map(r => (
                  <tr key={r.id}>
                    <td><button className="fx-link" onClick={() => open(r)} aria-label={`Open request ${r.id}`}>{r.id}</button></td>
                    <td><Badge tone={TONE[r.status]}>{r.statusText}</Badge></td>
                    <td>{r.bu}</td>
                    <td>{r.bukrs}</td>
                    <td>{formatDate(r.bookingDate)}</td>
                    <td>{formatDate(r.valueDate)}</td>
                    <td>{r.currency1} / {r.currency2}</td>
                    <td>{r.buySell}</td>
                    <td className="num">{formatAmount(r.amount)} {r.currency1}</td>
                    <td>{r.rfha || '–'}</td>
                    <td className="num">{r.documents.length}</td>
                    <td>{formatDate(r.createdOn)} {r.createdAt}<small className="fx-sub">{r.createdBy}</small></td>
                    <td><button className="button secondary fx-row-action" onClick={() => open(r)}>{canEdit(r) ? 'Correct' : 'Display'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Tabs>
      </section>
    </>
  );
}
