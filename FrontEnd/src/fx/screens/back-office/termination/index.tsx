import { valueDatePassed } from '@/fx/hedge/mid-office-rules';
import { HedgeWorklist } from '@/fx/screens/mid-office/shared/HedgeWorklist';

/**
 * BO004 Termination: the forward deals ZFS_ST_M015 lists (a deal number and status 07 to 14), read live from SAP by company
 * code and deal. Read only: SAP has no termination operation this application can call yet (see MO_ACTIONS.BO004).
 */
export default function Termination() {
  return (
    <HedgeWorklist
      screen="BO004"
      office="Back Office"
      title="Termination"
      intro="The forward deals that can be terminated before their value date, and those already terminated, with the status of the bank cancellation."
      scopeNote="Hedges with a deal number in status 07 to 14, by company code and deal, as ZFS_ST_M015 lists them."
      kpis={[
        { label: 'Deals', note: 'Deal number, status 07 to 14', count: rows => rows.length },
        { label: 'Open deals', note: 'Status 07 to 12', count: rows => rows.filter(h => Number(h.status) <= 12).length },
        { label: 'CANC sent to bank', note: 'Status 13', count: rows => rows.filter(h => h.status === '13').length },
        { label: 'Terminated', note: 'Status 14', count: rows => rows.filter(h => h.status === '14').length },
        { label: 'Value date passed', note: 'Value date before today', count: (rows, today) => rows.filter(h => valueDatePassed(h, today)).length }
      ]}
      columns={['status', 'bukrs', 'rfha', 'bu', 'bank', 'value', 'pair', 'buySell', 'amount', 'fwd', 'changed']}
      filters={['bukrs', 'bu', 'bank', 'currency', 'value']}
    />
  );
}
