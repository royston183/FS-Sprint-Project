import { useMemo, useState } from 'react';
import { ArrowLeft, Check, RefreshCw, Undo2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Notice } from '@/components/ui/Notice';
import { Tabs } from '@/components/ui/Tabs';
import { useRouter } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { dealApproverService } from '@/fx/hedge/deal-approver-service';
import { amountCurrency, isPending, matchesSearch, type DecisionAction } from '@/fx/hedge/deal-approver-rules';
import { useFxUser } from '@/fx/layout/session-context';
import type { BuStatusCode } from '@/fx/hedge/types';
import { DecisionDialog } from './DecisionDialog';
import { RequestDisplay, TONE } from './RequestDisplay';
import { useApproverLookups, useApproverRequests } from './use-approver-data';

type Outcome = { kind: 'info' | 'warn'; text: string };

/** What differs between the screens that approve BU requests: their name, SAP program and which requests they list. */
export interface ApproverScreen {
  id: string;
  title: string;
  program: string;
  intro: string;
  /** What the list is limited to, in business words, shown in the live data note. */
  scope: string;
  /** Keep only the requests whose ZFLAG is blank (as SAP program ZFS_ST_M002 selects them). */
  unflaggedOnly?: boolean;
}

export const DEAL_APPROVER_SCREEN: ApproverScreen = {
  id: 'FO002', title: 'Deal Approver', program: 'ZFS_ST_M027',
  intro: 'Approve BU hedge requests, or send them back to the requester for correction.',
  scope: 'The requests are read from SAP (statuses 01 to 03).'
};

export function ApproverList({ screen = DEAL_APPROVER_SCREEN }: { screen?: ApproverScreen }) {
  const router = useRouter();
  const user = useFxUser();
  const lookups = useApproverLookups();
  const [version, setVersion] = useState(0);
  const { rows: allRows, error: readError } = useApproverRequests(version);
  const rows = useMemo(() => (screen.unflaggedOnly ? allRows?.filter(r => !r.flag) ?? null : allRows), [allRows, screen.unflaggedOnly]);
  const [tab, setTab] = useState('01');
  const [search, setSearch] = useState('');
  const [bu, setBu] = useState('');
  const [side, setSide] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState<{ action: DecisionAction; ids: string[] } | null>(null);
  const [shownId, setShownId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const count = (code: BuStatusCode) => rows?.filter(r => r.status === code).length ?? 0;
  const shown = useMemo(() => (rows ?? []).filter(r =>
    (tab === 'all' || r.status === tab) && (!bu || r.bu === bu) && (!side || r.buySell === side) && matchesSearch(r, search)
  ), [rows, tab, search, bu, side]);
  const shownPending = shown.filter(isPending);
  // Only requests still waiting for a decision can stay selected, whatever the list shows after a refresh.
  const selected = (rows ?? []).filter(r => isPending(r) && picked.has(r.id)).map(r => r.id);
  const allPicked = shownPending.length > 0 && shownPending.every(r => picked.has(r.id));
  const statuses = lookups?.statuses ?? [];
  const displayed = shownId ? rows?.find(r => r.id === shownId) ?? null : null;

  const toggle = (id: string) => setPicked(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setPicked(p => {
    const n = new Set(p);
    if (allPicked) shownPending.forEach(r => n.delete(r.id)); else shownPending.forEach(r => n.add(r.id));
    return n;
  });
  const ask = (action: DecisionAction, ids: string[]) => { setError(''); setDialog({ action, ids }); };

  const confirm = async (comment: string) => {
    if (!dialog) return;
    setBusy(true);
    setError('');
    const result = await dealApproverService.decide(dialog.action, dialog.ids, comment, user.id);
    setBusy(false);
    if (result.kind === 'error') { setError(result.message); return; }
    setOutcome({ kind: result.kind === 'warning' ? 'warn' : 'info', text: [result.message, result.mailMessage].filter(Boolean).join(' ') });
    setDialog(null);
    setShownId(null);
    setPicked(new Set());
    setVersion(v => v + 1);
  };

  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Front Office</span>
          <div className="fx-title-row"><h1>{screen.title}</h1><span className="fx-id">{screen.id}</span><span className="fx-role-tag">SAP program {screen.program}</span></div>
          <p>{screen.intro}</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>

      {lookups?.source === 'mock' && <p className="fx-mock-note" role="note"><b>Mock data.</b> The requests on this screen are samples held in this browser session and shared with the BU Request Screen; nothing is read from or sent to SAP yet.</p>}
      {lookups?.source === 'sap' && <p className="fx-mock-note" role="note"><b>Live SAP data (read only).</b> {screen.scope} Approving or sending for correction is switched on after the screens are approved; documents are not shown yet.</p>}
      {readError && <p className="fx-form-error" role="alert">{readError}</p>}
      {outcome && <Notice kind={outcome.kind}>{outcome.text}</Notice>}

      <div className="fx-kpis" aria-label="Requests by status">
        <div className="fx-kpi"><span>Waiting for approval</span><b>{count('01')}</b><small>status 01</small></div>
        <div className="fx-kpi"><span>Approved</span><b>{count('02')}</b><small>status 02</small></div>
        <div className="fx-kpi"><span>Sent for correction</span><b>{count('03')}</b><small>status 03</small></div>
        <div className="fx-kpi"><span>Selected</span><b>{selected.length}</b><small>for a decision</small></div>
      </div>

      <section className="panel fx-list" aria-label="Requests for approval">
        <Tabs label="Request status" current={tab} onSelect={setTab}
          tabs={[
            ...statuses.map(s => ({ id: s.code, label: `${s.text} (${count(s.code)})` })),
            { id: 'all', label: `All (${rows?.length ?? 0})` }
          ]}>
          <div className="fx-toolbar">
            <label className="field fx-search"><span>Search</span><input type="search" placeholder="Request ID, business unit, currency, requester" value={search} onChange={e => setSearch(e.target.value)} /></label>
            <label className="field"><span>Business Unit</span>
              <select value={bu} onChange={e => setBu(e.target.value)}><option value="">All</option>{lookups?.businessUnits.map(b => <option key={b.code} value={b.code}>{b.name}</option>)}</select>
            </label>
            <label className="field"><span>Buy / Sell</span>
              <select value={side} onChange={e => setSide(e.target.value)}><option value="">All</option><option value="BUY">BUY</option><option value="SELL">SELL</option></select>
            </label>
            <button className="button secondary" onClick={() => setVersion(v => v + 1)}><RefreshCw size={16} />Refresh</button>
          </div>

          <div className="fx-bulkbar" role="group" aria-label="Decision on the selected requests">
            <span className="fx-bulk-count">{selected.length} selected</span>
            <button className="button" disabled={!selected.length} onClick={() => ask('APPROVE', selected)}><Check size={16} />Approve selected</button>
            <button className="button secondary" disabled={!selected.length} onClick={() => ask('CORRECT', selected)}><Undo2 size={16} />Send selected for correction</button>
          </div>

          <div className="fx-table-wrap">
            <table className="fx-table">
              <thead>
                <tr>
                  <th className="fx-check"><input type="checkbox" aria-label="Select all pending requests" checked={allPicked} disabled={!shownPending.length} onChange={toggleAll} /></th>
                  <th>Request ID</th><th>Status</th><th>Business Unit</th><th>Company Code</th><th>Booking Date</th><th>Value Date</th>
                  <th>Curr1 / Curr2</th><th>Buy / Sell</th><th className="num">Trade Value</th><th>Financial Transaction</th><th className="num">Documents</th><th>Requested by</th><th><span className="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody>
                {rows === null && <tr><td colSpan={14} className="fx-empty">Loading requests…</td></tr>}
                {rows !== null && !shown.length && <tr><td colSpan={14} className="fx-empty">No requests match the selection.</td></tr>}
                {shown.map(r => (
                  <tr key={r.id} className={picked.has(r.id) && isPending(r) ? 'fx-row-selected' : undefined}>
                    <td className="fx-check">{isPending(r) && <input type="checkbox" aria-label={`Select request ${r.id}`} checked={picked.has(r.id)} onChange={() => toggle(r.id)} />}</td>
                    <td><button className="fx-link" onClick={() => setShownId(r.id)} aria-label={`Open request ${r.id}`}>{r.id}</button></td>
                    <td><Badge tone={TONE[r.status]}>{r.statusText}</Badge></td>
                    <td>{r.bu}</td>
                    <td>{r.bukrs}</td>
                    <td>{formatDate(r.bookingDate)}</td>
                    <td>{formatDate(r.valueDate)}</td>
                    <td>{r.currency1} / {r.currency2}</td>
                    <td>{r.buySell}</td>
                    <td className="num">{formatAmount(r.amount)} {amountCurrency(r)}</td>
                    <td>{r.rfha || '–'}</td>
                    <td className="num">{r.documents.length}</td>
                    <td>{formatDate(r.createdOn)} {r.createdAt}<small className="fx-sub">{r.createdBy}</small></td>
                    <td><button className="button secondary fx-row-action" onClick={() => setShownId(r.id)}>Display</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Tabs>
      </section>

      {displayed && !dialog && <RequestDisplay request={displayed} documentsRead={lookups?.source !== 'sap'} onClose={() => setShownId(null)} onDecide={action => ask(action, [displayed.id])} />}
      {dialog && <DecisionDialog action={dialog.action} ids={dialog.ids} busy={busy} error={error} onConfirm={comment => void confirm(comment)} onClose={() => setDialog(null)} />}
    </>
  );
}
