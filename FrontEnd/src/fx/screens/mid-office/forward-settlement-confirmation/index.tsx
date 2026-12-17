import { MissingSource } from '../shared/MissingSource';

/** MO006 Forward Settlement Confirmation: ZFS_ST_M007 reads a source with no OData read service yet, so the screen names what is missing. */
export default function ForwardSettlementConfirmation() {
  return <MissingSource screen="MO006" title="Forward Settlement Confirmation" intro="Approve or reject the settlement of forward deals and their linked utilisation, cancellation and rollover deals." />;
}
