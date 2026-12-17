import { useEffect, useState } from 'react';
import { buRequestService } from '@/fx/hedge/service';
import type { BuLookups, BuRequest } from '@/fx/hedge/types';

export const BU_ROUTE = '/front-office/bu-request';

const messageOf = (e: unknown): string => (e instanceof Error && e.message ? e.message : 'SAP could not be read.');

/** The drop-down lists and limits of the screen, loaded once from the service. */
export function useBuLookups(): BuLookups | null {
  const [lookups, setLookups] = useState<BuLookups | null>(null);
  useEffect(() => {
    let live = true;
    void buRequestService.lookups().then(l => { if (live) setLookups(l); });
    return () => { live = false; };
  }, []);
  return lookups;
}

/** The recent requests, read again whenever `version` changes. `error` is SAP's reason when they could not be read. */
export function useBuRequests(version: number): { rows: BuRequest[] | null; error: string } {
  const [state, setState] = useState<{ version: number; rows: BuRequest[] | null; error: string } | null>(null);
  useEffect(() => {
    let live = true;
    buRequestService.list()
      .then(rows => { if (live) setState({ version, rows, error: '' }); })
      .catch((e: unknown) => { if (live) setState({ version, rows: [], error: messageOf(e) }); });
    return () => { live = false; };
  }, [version]);
  // While a refresh runs, the rows of the last read stay on screen.
  return state ? { rows: state.rows, error: state.error } : { rows: null, error: '' };
}

/** One request by its ID: `request` is `undefined` while loading, `null` when SAP has none; `error` when SAP could not be read. */
export function useBuRequest(id: string): { request: BuRequest | null | undefined; error: string } {
  const [found, setFound] = useState<{ id: string; request: BuRequest | null; error: string } | null>(null);
  useEffect(() => {
    let live = true;
    buRequestService.get(id)
      .then(request => { if (live) setFound({ id, request, error: '' }); })
      .catch((e: unknown) => { if (live) setFound({ id, request: null, error: messageOf(e) }); });
    return () => { live = false; };
  }, [id]);
  return found && found.id === id ? { request: found.request, error: found.error } : { request: undefined, error: '' };
}
