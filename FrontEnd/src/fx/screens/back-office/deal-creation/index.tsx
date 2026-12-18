import { createDealProblem, DEAL_CREATE_WRITE_APPROVED } from '@/fx/hedge/back-office-rules';
import { valueDatePassed } from '@/fx/hedge/mid-office-rules';
import { HedgeWorklist } from '@/fx/screens/mid-office/shared/HedgeWorklist';
import { CreateDealBar } from './CreateDealBar';

/**
 * BO002 Deal Creation: the hedges ZFS_ST_M004 lists for their forward deal (status 05 Sent to 360T and 06 Sent for Deal
 * Creation), read live from SAP, and its Create deal for one selected hedge (CreateDealBar).
 */
export default function DealCreation() {
  return (
    <HedgeWorklist
      screen="BO002"
      office="Back Office"
      title="Deal Creation"
      intro="Hedges executed with the bank, waiting for their forward deal to be created in the treasury system."
      scopeNote="Hedges in status 05 Sent to 360T and 06 Sent for Deal Creation, by value date, as ZFS_ST_M004 lists them."
      writes={DEAL_CREATE_WRITE_APPROVED}
      sourceNote={DEAL_CREATE_WRITE_APPROVED
        ? 'Read from SAP service ZFS_ST_SRV and the banks from ZFS_ST_NEW_SRV. Create deal changes the selected hedge in ZFS_ST_SRV, and SAP books the deal.'
        : 'Read from SAP service ZFS_ST_SRV and the banks from ZFS_ST_NEW_SRV; nothing on this screen changes SAP until you approve the SAP write for Create deal.'}
      kpis={[
        { label: 'Waiting for a deal', note: 'No deal number yet', count: rows => rows.filter(h => !h.rfha).length },
        { label: 'Sent to 360T', note: 'Status 05, SAP can create the deal', count: rows => rows.filter(h => h.status === '05' && !h.rfha).length },
        { label: 'Sent for Deal Creation', note: 'Status 06, SAP service creates from 05 only', count: rows => rows.filter(h => h.status === '06').length },
        { label: 'Value date passed', note: 'Value date before today', count: (rows, today) => rows.filter(h => valueDatePassed(h, today)).length }
      ]}
      columns={['status', 'bukrs', 'bu', 'booking', 'value', 'pair', 'buySell', 'amount', 'spot', 'created']}
      filters={['bukrs', 'bu', 'currency', 'booking', 'value']}
      selection={{ problem: createDealProblem, bar: ctx => <CreateDealBar {...ctx} /> }}
    />
  );
}
