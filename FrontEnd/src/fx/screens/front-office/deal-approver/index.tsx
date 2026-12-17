import { ApproverList } from './ApproverList';

/**
 * FO002 Deal Approver (SAP program ZFS_ST_M027). The list is the route itself; a request opens as a display
 * pop-up and the decision (approve or send for correction) is taken in a pop-up with an optional comment.
 */
export default function DealApprover() {
  return <ApproverList />;
}
