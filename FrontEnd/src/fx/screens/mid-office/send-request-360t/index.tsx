import { MO_SEND, valueDatePassed } from '@/fx/hedge/mid-office-rules';
import { HedgeWorklist } from '../shared/HedgeWorklist';
import { Send360tBar } from './Send360tBar';

/**
 * MO001 Send Request to 360T: the confirmed hedge requests (status 02) that ZFS_ST_M003 lists for sending to 360T, and
 * its Send to 360T (Test) for one selected request (02 to 05 in SAP; nothing is transmitted to 360T).
 */
export default function SendRequest360t() {
  return (
    <HedgeWorklist
      screen="MO001"
      title="Send Request to 360T"
      intro="Hedge requests confirmed by the approver, waiting to be sent to 360T for trade execution."
      scopeNote="Hedges in status 02 Request Confirmed, by value date, as ZFS_ST_M003 lists them."
      kpis={[
        { label: 'Ready to send', note: 'Confirmed, no deal number yet', count: rows => rows.filter(h => !h.rfha).length },
        { label: 'Already has a deal number', note: 'Check before sending again', count: rows => rows.filter(h => h.rfha).length },
        { label: 'Value date passed', note: 'Value date before today', count: (rows, today) => rows.filter(h => valueDatePassed(h, today)).length }
      ]}
      columns={['bukrs', 'bu', 'booking', 'value', 'pair', 'buySell', 'amount', 'spot', 'created']}
      filters={['bukrs', 'bu', 'currency', 'booking', 'value']}
      writeNote={`${MO_SEND.note} It runs through SAP service ${MO_SEND.service}.`}
      actionBar={bar => <Send360tBar {...bar} />}
    />
  );
}
