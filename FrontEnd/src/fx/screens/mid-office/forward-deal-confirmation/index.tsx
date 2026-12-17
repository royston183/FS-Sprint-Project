import { HedgeWorklist } from '../shared/HedgeWorklist';

/** MO002 Forward Deal Confirmation: the forward deals (statuses 07 to 12) that ZFS_ST_M005 lists for MT300 confirmation. */
export default function ForwardDealConfirmation() {
  return (
    <HedgeWorklist
      screen="MO002"
      title="Forward Deal Confirmation"
      intro="Forward deals created in SAP, followed through the MT300 confirmation with the bank."
      scopeNote="Hedges with a deal number in statuses 07 to 12, by company code and deal, as ZFS_ST_M005 lists them."
      kpis={[
        { label: 'Waiting for MT300', note: 'Deal created, MT300 not sent', count: rows => rows.filter(h => h.status === '07').length },
        { label: 'With the bank', note: 'MT300 sent or received', count: rows => rows.filter(h => h.status === '08' || h.status === '09').length },
        { label: 'Confirmed', note: 'Status 10 Deal Confirmed', count: rows => rows.filter(h => h.status === '10').length },
        { label: 'Needs correction', note: 'Statuses 11 and 12', count: rows => rows.filter(h => h.status === '11' || h.status === '12').length }
      ]}
      columns={['status', 'bukrs', 'rfha', 'bu', 'partner', 'value', 'pair', 'buySell', 'amount', 'fwd', 'changed']}
      filters={['bukrs', 'bu', 'currency', 'value']}
    />
  );
}
