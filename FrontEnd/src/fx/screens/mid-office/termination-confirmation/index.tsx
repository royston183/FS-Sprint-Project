import { valueDatePassed } from '@/fx/hedge/mid-office-rules';
import { HedgeWorklist } from '../shared/HedgeWorklist';

/** MO003 Termination Confirmation: the terminated deals (status 14) that ZFS_ST_M017 lists for confirmation. */
export default function TerminationConfirmation() {
  return (
    <HedgeWorklist
      screen="MO003"
      title="Termination Confirmation"
      intro="Forward deals terminated by the Front Office, waiting for the Mid Office to confirm the termination."
      scopeNote="Hedges in status 14 Deal Terminated, by company code and deal, as ZFS_ST_M017 lists them."
      kpis={[
        { label: 'Waiting for confirmation', note: 'Status 14 Deal Terminated', count: rows => rows.length },
        { label: 'Value date passed', note: 'Value date before today', count: (rows, today) => rows.filter(h => valueDatePassed(h, today)).length }
      ]}
      columns={['bukrs', 'rfha', 'bu', 'partner', 'value', 'pair', 'buySell', 'amount', 'fwd', 'changed']}
      filters={['bukrs', 'bu', 'currency', 'value']}
    />
  );
}
