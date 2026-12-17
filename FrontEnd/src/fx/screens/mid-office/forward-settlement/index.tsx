import { MissingSource } from '../shared/MissingSource';

/** MO005 Forward Settlement: ZFS_ST_M031 reads a source with no OData read service yet, so the screen names what is missing. */
export default function ForwardSettlement() {
  return <MissingSource screen="MO005" title="Forward Settlement" intro="Prepare the settlement of forward deals on their due date: early delivery, premature cash settlement and rollover." />;
}
