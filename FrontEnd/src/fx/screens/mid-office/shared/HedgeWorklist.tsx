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
  bankOf, checkFilter, distinct, hedgesFor, inTab, matchesFilter, MO_ACTIONS, MO_SCOPE, MO_TABS, moTone,
  type MoFilter, type MoHedge, type MoScreen
} from '@/fx/hedge/mid-office-rules';
import { HedgeDisplay } from './HedgeDisplay';
import { useMidOfficeHedges } from './use-mid-office-data';

export type MoColumn = 'status' | 'bukrs' | 'rfha' | 'bu' | 'partner' | 'bank' | 'booking' | 'value' | 'pair' | 'buySell' | 'amount' | 'spot' | 'fwd' | 'created' | 'changed';
export type MoFilterKey = 'bukrs' | 'bu' | 'bank' | 'currency' | 'booking' | 'value';
export interface MoKpi { label: string; note: string; count: (rows: MoHedge[], today: string) => number }
/** One-hedge selection for a screen action: a radio per row and the screen's own action bar above the list. */
export interface MoSelection {
  /** Why the hedge cannot be selected, '' when it can. */
  problem: (h: MoHedge) => string;
  /** `remove` takes a hedge off the list at once (SAP confirmed it moved on); `refresh` reads the list again. */
  bar: (ctx: { selected: MoHedge | null; remove: (id: string) => void; refresh: () => void }) => ReactNode;
}

const deal = (h: MoHedge) => (h.rfha ? <TransactionLink target={{ kind: 'deal', bukrs: h.bukrs, deal: h.rfha }}>{h.rfha}</TransactionLink> : '–');

const COLUMNS: Record<MoColumn, { head: string; num?: boolean; cell: (h: MoHedge) => ReactNode }> = {
  status: { head: 'Status', cell: h => <Badge tone={moTone(h.status)}>{h.statusText}</Badge> },
  bukrs: { head: 'Company Code', cell: h => h.bukrs },
  rfha: { head: 'Financial Transaction', cell: deal },
  bu: { head: 'Business Unit', cell: h => h.bu },
  partner: { head: 'Counterparty', cell: h => h.partnerName || h.partner || '–' },
  bank: { head: 'Bank', cell: h => bankOf(h) || '–' },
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

/**
 * The read-only worklist of a Mid Office screen: the hedges its SAP program selects, read live from SAP, with KPIs,
 * status tabs, filters, a display pop-up (?open=<hedge id>) and the SAP actions shown as not available, with the reason.
 * A screen with its own action passes `selection` (MO001's Send to 360T (Test)) and `sourceNote`.
 */
export function HedgeWorklist({ screen, office = 'Mid Office', title, intro, scopeNote, kpis, columns, filters, selection, sourceNote, writes = false }: {
  screen: MoScreen; office?: 'Mid Office' | 'Back Office'; title: string; intro: string; scopeNote: string; kpis: MoKpi[]; columns: MoColumn[]; filters: MoFilterKey[];
  selection?: MoSelection; sourceNote?: string; writes?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [today] = useState(localToday);
  const [version, setVersion] = useState(0);
  const { rows: all, error } = useMidOfficeHedges(version);
  // Hedges SAP confirmed as moved on in this visit stay off the list, also if a read in between still lists them.
  const [removed, setRemoved] = useState<ReadonlySet<string>>(() => new Set());
  const rows = useMemo(() => (all === null ? null : hedgesFor(screen, all).filter(h => !removed.has(h.id))), [all, screen, removed]);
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
  const [selectedId, setSelectedId] = useState('');
  // A hedge that left the list (sent, or moved on in SAP) is no longer selected.
  const selected = selectedId && rows ? rows.find(h => h.id === selectedId) ?? null : null;
  const extra = selection ? 1 : 0;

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
        {filters.includes('bank') && <label className="field"><span>Bank</span><select value={filter.bank ?? ''} onChange={set('bank')}>{options(distinct(list, h => [bankOf(h)]))}</select></label>}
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
      {selection?.bar({
        selected,
        remove: id => { setRemoved(s => new Set(s).add(id)); setSelectedId(''); },
        refresh: () => setVersion(v => v + 1)
      })}

      <div className="fx-table-wrap">
        <table className="fx-table">
          <thead>
            <tr>
              {selection && <th><span className="sr-only">Select</span></th>}
              <th>Hedge ID</th>
              {columns.map(c => <th key={c} className={COLUMNS[c].num ? 'num' : undefined}>{COLUMNS[c].head}</th>)}
              <th><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody>
            {rows === null && <tr><td colSpan={columns.length + 2 + extra} className="fx-empty">Loading hedges from SAP…</td></tr>}
            {rows !== null && !shown.length && <tr><td colSpan={columns.length + 2 + extra} className="fx-empty">{error ? 'The hedges could not be read from SAP.' : filtering || statuses ? 'No hedges match the selection.' : 'SAP has no hedge for this screen.'}</td></tr>}
            {shown.map(h => {
              const why = selection?.problem(h) ?? '';
              return (
                <tr key={h.id}>
                  {selection && <td><input type="radio" name={`${screen}-select`} aria-label={`Select hedge ${h.id}`} title={why || undefined}
                    disabled={why !== ''} checked={selected?.id === h.id} onChange={() => setSelectedId(h.id)} /></td>}
                  <td><button className="fx-link" onClick={() => open(h.id)} aria-label={`Open hedge ${h.id}`}>{h.id}</button></td>
                  {columns.map(c => <td key={c} className={COLUMNS[c].num ? 'num' : undefined}>{COLUMNS[c].cell(h)}</td>)}
                  <td><button className="button secondary fx-row-action" onClick={() => open(h.id)}>Display</button></td>
                </tr>
              );
            })}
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
          <span className="eyebrow">{office}</span>
          <div className="fx-title-row"><h1>{title}</h1><span className="fx-id">{screen}</span><span className="fx-role-tag">SAP program {MO_SCOPE[screen].program}</span></div>
          <p>{intro}</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>

      <p className="fx-mock-note" role="note"><b>{writes ? 'Live SAP data.' : 'Live SAP data (read only).'}</b> {scopeNote} {sourceNote ?? 'Read from SAP service ZFS_ST_SRV; nothing on this screen changes SAP.'}</p>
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
