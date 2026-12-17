import { send360tProblem, SEND_360T_WRITE_APPROVED, valueDatePassed } from '@/fx/hedge/mid-office-rules';
import { HedgeWorklist } from '../shared/HedgeWorklist';
import { Send360tBar } from './Send360tBar';

/**
 * MO001 Send Request to 360T: the confirmed hedge requests (status 02) that ZFS_ST_M003 lists for sending to 360T, and
 * its Send in test mode for one selected hedge (Send360tBar).
 */
export default function SendRequest360t() {
  return (
    <HedgeWorklist
      screen="MO001"
      title="Send Request to 360T"
      intro="Hedge requests confirmed by the approver, waiting to be sent to 360T for trade execution."
      scopeNote="Hedges in status 02 Request Confirmed, by value date, as ZFS_ST_M003 lists them."
      writes={SEND_360T_WRITE_APPROVED}
      sourceNote={SEND_360T_WRITE_APPROVED
        ? 'Read from SAP service ZFS_ST_SRV. Send to 360T (Test) calls MarkAsSent of the same service: SAP moves the selected hedge from status 02 to 05 and transmits nothing to 360T.'
        : 'Read from SAP service ZFS_ST_SRV; nothing on this screen changes SAP until you approve the SAP write for Send to 360T (Test).'}
      kpis={[
        { label: 'Ready to send', note: 'Confirmed, no deal number yet', count: rows => rows.filter(h => !h.rfha).length },
        { label: 'Already has a deal number', note: 'Check before sending again', count: rows => rows.filter(h => h.rfha).length },
        { label: 'Value date passed', note: 'Value date before today', count: (rows, today) => rows.filter(h => valueDatePassed(h, today)).length }
      ]}
      columns={['bukrs', 'bu', 'booking', 'value', 'pair', 'buySell', 'amount', 'spot', 'created']}
      filters={['bukrs', 'bu', 'currency', 'booking', 'value']}
      selection={{ problem: send360tProblem, bar: ctx => <Send360tBar {...ctx} /> }}
    />
  );
}
