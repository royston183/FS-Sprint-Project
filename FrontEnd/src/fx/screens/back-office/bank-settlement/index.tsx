import { valueDatePassed } from '@/fx/hedge/mid-office-rules';
import { settlementWindow } from '@/fx/sap/forwards-sap';
import { HedgeWorklist } from '@/fx/screens/mid-office/shared/HedgeWorklist';

/**
 * BO001 Bank Settlement: the forwards still open with their bank, by value date, read live from SAP, so the Back Office
 * sees which settle next. Read only: SAP has no settlement service this application can call yet (see MO_ACTIONS.BO001).
 */
export default function BankSettlement() {
  return (
    <HedgeWorklist
      screen="BO001"
      office="Back Office"
      title="Bank Settlement"
      intro="The forward deals still open with each bank, in value date order, to see what settles next."
      scopeNote="Hedges with a deal number that are not terminated (statuses 07 to 13 and 16), as Open Forwards counts them, by value date."
      kpis={[
        { label: 'Open forwards', note: 'Deal number, not terminated', count: rows => rows.length },
        { label: 'Past value date', note: 'Value date before today, still open', count: (rows, today) => rows.filter(h => valueDatePassed(h, today)).length },
        { label: 'Due in 7 days', note: 'Value date today to 7 days ahead', count: (rows, today) => rows.filter(h => settlementWindow(today, h.valueDate) === 'week').length },
        { label: 'Confirmed', note: 'Status 10 Deal Confirmed', count: rows => rows.filter(h => h.status === '10').length }
      ]}
      columns={['status', 'bukrs', 'rfha', 'bu', 'bank', 'value', 'pair', 'buySell', 'amount', 'fwd']}
      filters={['bukrs', 'bu', 'bank', 'currency', 'value']}
    />
  );
}
