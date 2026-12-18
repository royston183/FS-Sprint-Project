import { useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { ArrowLeft, Lock, RefreshCw, X } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Tabs } from '@/components/ui/Tabs';
import { TransactionLink } from '@/components/trm/TransactionLink';
import { TransactionProvider } from '@/components/trm/TransactionProvider';
import { usePathname, useRouter, useSearchParams } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { localToday } from '@/fx/hedge/dates';
import {
  checkFilter, distinct, hedgesFor, inTab, matchesFilter, MO_ACTIONS, MO_SCOPE, MO_TABS, moTone,
  type MoFilter, type MoHedge, type MoScreen
} from '@/fx/hedge/mid-office-rules';
import { HedgeDisplay } from './HedgeDisplay';
import { useMidOfficeHedges } from './use-mid-office-data';

export type MoColumn = 'status' | 'bukrs' | 'rfha' | 'bu' | 'partner' | 'booking' | 'value' | 'pair' | 'buySell' | 'amount' | 'spot' | 'fwd' | 'created' | 'changed';
export type MoFilterKey = 'bukrs' | 'bu' | 'currency' | 'booking' | 'value';
export interface MoKpi { label: string; note: string; count: (rows: MoHedge[], today: string) => number }

const deal = (h: MoHedge) => (h.rfha ? <TransactionLink target={{ kind: 'deal', bukrs: h.bukrs, deal: h.rfha }}>{h.rfha}</TransactionLink> : '–');

const COLUMNS: Record<MoColumn, { head: string; num?: boolean; cell: (h: MoHedge) => ReactNode }> = {
  status: { head: 'Status', cell: h => <Badge tone={moTone(h.status)}>{h.statusText}</Badge> },
  bukrs: { head: 'Company Code', cell: h => h.bukrs },
  rfha: { head: 'Financial Transaction', cell: deal },
  bu: { head: 'Business Unit', cell: h => h.bu },
  partner: { head: 'Counterparty', cell: h => h.partnerName || h.partner || '–' },
  booking: { head: 'Booking Date', cell: h => formatDate(h.bookingDate) },
  value: { head: 'Value Date', cell: h => formatDate(h.valueDate) },
  pair: { head: 'Curr1 / Curr2', cell: h => `${h.currency1} / ${h.currency2}` },
  buySell: { head: 'Buy / Sell', cell: h => h.buySell || '–' },
  amount: { head: 'Trade Value', num: true, cell: h => `${formatAmount(h.amount)} ${h.currency1}` },
  spot: { head: 'Spot Rate', num: true, cell: h => h.spotRate || '–' },
  fwd: { head: 'Forward Rate', num: true, cell: h => h.fwdRate || '–' },
  created: { head: 'Created', cell: h => <>{formatDate(h.createdOn)} {h.createdAt}<small className="fx-sub">{h.createdBy}</small></> },
  changed: { head: 'Last changed', cell: h => (h.changedBy ? <>{formatDate(h.changedOn)} {h.changedAt}<small className="fx-sub">{h.changedBy}</small></> : '–') }
};

/** What a screen's own action bar gets: the selected hedge and `done(id)`, which drops that row and reads SAP again. */
export interface MoActionBar { selected: MoHedge | null; done: (id: string) => void }

/**
 * The worklist of a Mid Office screen: the hedges its SAP program selects, read live from SAP, with KPIs, status tabs,
 * filters, a display pop-up (?open=<hedge id>) and the SAP actions shown as not available, with the reason. A screen
 * with its own SAP action passes `actionBar`: the list then offers a single selection, and `writeNote` replaces the
 * read-only note.
 */
export function HedgeWorklist({ screen, title, intro, scopeNote, kpis, columns, filters, actionBar, writeNote }: {
  screen: MoScreen; title: string; intro: string; scopeNote: string; kpis: MoKpi[]; columns: MoColumn[]; filters: MoFilterKey[];
  actionBar?: (bar: MoActionBar) => ReactNode; writeNote?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [today] = useState(localToday);
  const [version, setVersion] = useState(0);
  const { rows: all, error } = useMidOfficeHedges(version);
  // Hedges SAP confirmed as done by this screen's action: gone from the list at once, before the next read.
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set());
  const [selectedId, setSelectedId] = useState('');
  const rows = useMemo(() => (all === null ? null : hedgesFor(screen, all).filter(h => !done.has(h.id))), [all, screen, done]);
  const tabs = MO_TABS[screen];
  const [tab, setTab] = useState(tabs[0]?.id ?? '');
  const [filter, setFilter] = useState<MoFilter>({});
  const problem = checkFilter(filter);
  const filtered = useMemo(() => (problem ? [] : (rows ?? []).filter(h => matchesFilter(h, filter))), [rows, filter, problem]);
  const statuses = tabs.find(t => t.id === tab)?.statuses ?? null;
  const shown = filtered.filter(h => inTab(statuses, h));
  const actions = MO_ACTIONS[screen];
  const reasons = [...new Set(actions.map(a => a.reason))];
  const openId = params.get('open');
  const displayed = openId && rows ? rows.find(h => h.id === openId) ?? null : null;
  const filtering = Object.values(filter).some(Boolean);
  const selected = shown.find(h => h.id === selectedId) ?? null;
  const finish = (id: string) => {
    setDone(d => new Set(d).add(id));
    setSelectedId('');
    setVersion(v => v + 1);
  };
  const span = columns.length + (actionBar ? 3 : 2);

  const set = (key: keyof MoFilter) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setFilter(f => ({ ...f, [key]: e.target.value }));
  const open = (id: string) => router.replace(`${pathname}?open=${encodeURIComponent(id)}`);
  const close = () => router.replace(pathname);
  const options = (values: string[]) => <><option value="">All</option>{values.map(v => <option key={v} value={v}>{v}</option>)}</>;
  const list = rows ?? [];

  const table = (
    <>
      <div className="fx-toolbar">
        <label className="field fx-search"><span>Search</span><input type="search" placeholder="Hedge ID, deal, business unit, counterparty, currency" value={filter.search ?? ''} onChange={set('search')} /></label>
        {filters.includes('bukrs') && <label className="field"><span>Company Code</span><select value={filter.bukrs ?? ''} onChange={set('bukrs')}>{options(distinct(list, h => [h.bukrs]))}</select></label>}
        {filters.includes('bu') && <label className="field"><span>Business Unit</span><select value={filter.bu ?? ''} onChange={set('bu')}>{options(distinct(list, h => [h.bu]))}</select></label>}
        {filters.includes('currency') && <label className="field"><span>Currency</span><select value={filter.currency ?? ''} onChange={set('currency')}>{options(distinct(list, h => [h.currency1, h.currency2]))}</select></label>}
        {filters.includes('booking') && <>
          <label className="field"><span>Booking Date from</span><input type="date" value={filter.bookingFrom ?? ''} onChange={set('bookingFrom')} /></label>
          <label className="field"><span>Booking Date to</span><input type="date" value={filter.bookingTo ?? ''} onChange={set('bookingTo')} /></label>
        </>}
        {filters.includes('value') && <>
          <label className="field"><span>Value Date from</span><input type="date" value={filter.valueFrom ?? ''} onChange={set('valueFrom')} /></label>
          <label className="field"><span>Value Date to</span><input type="date" value={filter.valueTo ?? ''} onChange={set('valueTo')} /></label>
        </>}
        <button className="button secondary" disabled={!filtering} onClick={() => setFilter({})}><X size={16} />Clear</button>
        <button className="button secondary" onClick={() => setVersion(v => v + 1)}><RefreshCw size={16} />Refresh</button>
      </div>
      {problem && <p className="fx-form-error fx-inline-error" role="alert">{problem}</p>}

      {actions.length > 0 && <>
        <div className="fx-bulkbar" role="group" aria-label="SAP actions">
          <span className="fx-bulk-count"><Lock size={13} aria-hidden="true" /> SAP actions are not available yet</span>
          {actions.map(a => <button key={a.label} className="button secondary" disabled title={a.reason}>{a.label}</button>)}
        </div>
        {reasons.map(r => <p key={r} className="fx-hint fx-action-reason">{r}</p>)}
      </>}
      {actionBar?.({ selected, done: finish })}

      <div className="fx-table-wrap">
        <table className="fx-table">
          <thead>
            <tr>
              {actionBar && <th className="fx-check"><span className="sr-only">Select</span></th>}
              <th>Hedge ID</th>
              {columns.map(c => <th key={c} className={COLUMNS[c].num ? 'num' : undefined}>{COLUMNS[c].head}</th>)}
              <th><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody>
            {rows === null && <tr><td colSpan={span} className="fx-empty">Loading hedges from SAP…</td></tr>}
            {rows !== null && !shown.length && <tr><td colSpan={span} className="fx-empty">{error ? 'The hedges could not be read from SAP.' : filtering || statuses ? 'No hedges match the selection.' : 'SAP has no hedge for this screen.'}</td></tr>}
            {shown.map(h => (
              <tr key={h.id} className={h.id === selectedId ? 'fx-row-selected' : undefined}>
                {actionBar && <td className="fx-check"><input type="radio" name={`${screen}-hedge`} checked={h.id === selectedId} onChange={() => setSelectedId(h.id)} aria-label={`Select hedge ${h.id}`} /></td>}
                <td><button className="fx-link" onClick={() => open(h.id)} aria-label={`Open hedge ${h.id}`}>{h.id}</button></td>
                {columns.map(c => <td key={c} className={COLUMNS[c].num ? 'num' : undefined}>{COLUMNS[c].cell(h)}</td>)}
                <td><button className="button secondary fx-row-action" onClick={() => open(h.id)}>Display</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows !== null && <p className="fx-hint fx-count">Showing {shown.length} of {rows.length} hedges.</p>}
    </>
  );

  return (
    <TransactionProvider>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Mid Office</span>
          <div className="fx-title-row"><h1>{title}</h1><span className="fx-id">{screen}</span><span className="fx-role-tag">SAP program {MO_SCOPE[screen].program}</span></div>
          <p>{intro}</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>

      {writeNote
        ? <p className="fx-mock-note" role="note"><b>Live SAP data.</b> {scopeNote} Read from SAP service ZFS_ST_SRV. {writeNote}</p>
        : <p className="fx-mock-note" role="note"><b>Live SAP data (read only).</b> {scopeNote} Read from SAP service ZFS_ST_SRV; nothing on this screen changes SAP.</p>}
      {error && <p className="fx-form-error" role="alert">{error}</p>}
      {openId && rows !== null && !displayed && !error && <p className="fx-form-error" role="alert">Hedge {openId} is not in this list: SAP has no such hedge, or its status has moved on.</p>}

      {kpis.length > 0 && <div className="fx-kpis" aria-label={`${title} figures`}>
        {kpis.map(k => <div key={k.label} className="fx-kpi"><span>{k.label}</span><b>{rows === null ? '…' : k.count(list, today)}</b><small>{k.note}</small></div>)}
      </div>}

      <section className="panel fx-list" aria-label={`${title} list`}>
        {tabs.length > 0
          ? <Tabs label="Hedge status" current={tab} onSelect={setTab} tabs={tabs.map(t => ({ id: t.id, label: `${t.label} (${filtered.filter(h => inTab(t.statuses, h)).length})` }))}>{table}</Tabs>
          : table}
      </section>

      {displayed && <HedgeDisplay hedge={displayed} from={screen} onClose={close} />}
    </TransactionProvider>
  );
}
