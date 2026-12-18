import { ApproverList, type ApproverScreen } from '../deal-approver/ApproverList';

// FO003 BU Request Confirmation (SAP program ZFS_ST_M002): the same decision as the Deal Approver (approve, or send for
// correction with a remark) over the requests SAP has not flagged yet (ZFLAG blank). Reads are live and read only.
const SCREEN: ApproverScreen = {
  id: 'FO003', title: 'BU Request Confirmation', program: 'ZFS_ST_M002',
  intro: 'Confirm BU hedge requests that are not flagged yet, or send them back to the requester for correction.',
  scope: 'The requests are read from SAP (statuses 01 to 03) and only those not flagged in SAP are listed.',
  unflaggedOnly: true
};

export default function BuRequestConfirmation() {
  return <ApproverList screen={SCREEN} />;
}
