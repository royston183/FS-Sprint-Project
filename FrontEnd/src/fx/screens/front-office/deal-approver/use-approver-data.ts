import { useEffect, useState } from 'react';
import { dealApproverService } from '@/fx/hedge/deal-approver-service';
import type { BuLookups, BuRequest } from '@/fx/hedge/types';

export const APPROVER_ROUTE = '/front-office/deal-approver';

/** The drop-down lists of the screen, loaded once from the service. */
export function useApproverLookups(): BuLookups | null {
  const [lookups, setLookups] = useState<BuLookups | null>(null);
  useEffect(() => {
    let live = true;
    void dealApproverService.lookups().then(l => { if (live) setLookups(l); });
    return () => { live = false; };
  }, []);
  return lookups;
}

/** The requests of every status, read again whenever `version` changes. `error` is SAP's reason when they could not be read. */
export function useApproverRequests(version: number): { rows: BuRequest[] | null; error: string } {
  const [state, setState] = useState<{ rows: BuRequest[] | null; error: string } | null>(null);
  useEffect(() => {
    let live = true;
    dealApproverService.list()
      .then(rows => { if (live) setState({ rows, error: '' }); })
      .catch((e: unknown) => { if (live) setState({ rows: [], error: e instanceof Error && e.message ? e.message : 'SAP could not be read.' }); });
    return () => { live = false; };
  }, [version]);
  // While a refresh runs, the rows of the last read stay on screen.
  return state ?? { rows: null, error: '' };
}
