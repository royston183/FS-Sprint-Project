import { MissingSource } from '@/fx/screens/mid-office/shared/MissingSource';

/** BO005 MTM: ZFS_ST_M010 reads deal, rate and valuation sources with no OData read service yet, so the screen names what is missing. */
export default function Mtm() {
  return <MissingSource screen="BO005" title="MTM" intro="Review the mark-to-market valuation of the open forward deals at the month end, with the gain or loss and the entries posted." />;
}
