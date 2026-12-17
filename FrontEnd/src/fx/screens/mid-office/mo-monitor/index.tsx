import { HedgeWorklist } from '../shared/HedgeWorklist';

/** MO004 MO Monitor: every hedge with a deal number, in every status, as ZFS_ST_M016 shows it. Read only. */
export default function MoMonitor() {
  return (
    <HedgeWorklist
      screen="MO004"
      title="MO Monitor"
      intro="Follow every hedge with a forward deal through the Mid Office, from execution to confirmation or termination."
      scopeNote="Every hedge with a deal number, in any status, by company code and deal, as ZFS_ST_M016 shows them. This monitor has no actions."
      kpis={[
        { label: 'Deals', note: 'Hedges with a deal number', count: rows => rows.length },
        { label: 'In confirmation', note: 'Statuses 07, 08, 09 and 13', count: rows => rows.filter(h => ['07', '08', '09', '13'].includes(h.status)).length },
        { label: 'Confirmed', note: 'Status 10 Deal Confirmed', count: rows => rows.filter(h => h.status === '10').length },
        { label: 'Exceptions', note: 'Statuses 03, 11 and 12', count: rows => rows.filter(h => ['03', '11', '12'].includes(h.status)).length }
      ]}
      columns={['status', 'bukrs', 'rfha', 'bu', 'partner', 'booking', 'value', 'pair', 'buySell', 'amount', 'changed']}
      filters={['bukrs', 'bu', 'currency', 'booking', 'value']}
    />
  );
}
