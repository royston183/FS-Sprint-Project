import { valueDatePassed } from '@/fx/hedge/mid-office-rules';
import { HedgeWorklist } from '@/fx/screens/mid-office/shared/HedgeWorklist';

/**
 * BO003 Forward Error Correction: the booked forwards in status 11 Sent For correction, as ZFS_ST_M011 selects them, read
 * live from SAP, oldest value date first. Read only: SAP has no correction operation this application can call yet (see
 * MO_ACTIONS.BO003).
 */
export default function ForwardErrorCorrection() {
  return (
    <HedgeWorklist
      screen="BO003"
      office="Back Office"
      title="Forward Error Correction"
      intro="The booked forward deals that were sent back for correction, by value date, so the errors are fixed before they settle."
      scopeNote="Hedges with a deal number in status 11 Sent For correction, by value date, as ZFS_ST_M011 lists them."
      kpis={[
        { label: 'Deals to correct', note: 'Deal number, status 11', count: rows => rows.length },
        { label: 'Past value date', note: 'Value date before today', count: (rows, today) => rows.filter(h => valueDatePassed(h, today)).length }
      ]}
      columns={['status', 'bukrs', 'rfha', 'bu', 'bank', 'value', 'pair', 'buySell', 'amount', 'fwd', 'changed']}
      filters={['bukrs', 'bu', 'bank', 'currency', 'value']}
    />
  );
}
