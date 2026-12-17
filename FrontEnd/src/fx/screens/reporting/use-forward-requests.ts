import { useEffect, useState } from 'react';
import { readAllRequests, type ForwardRequest } from '@/fx/sap/forwards-sap';

/** Every hedge request of SAP, read again whenever `version` changes. `error` is SAP's reason when they could not be read. */
export function useForwardRequests(version: number): { rows: ForwardRequest[] | null; error: string } {
  const [state, setState] = useState<{ rows: ForwardRequest[] | null; error: string } | null>(null);
  useEffect(() => {
    let live = true;
    readAllRequests()
      .then(rows => { if (live) setState({ rows, error: '' }); })
      .catch((e: unknown) => { if (live) setState({ rows: [], error: e instanceof Error && e.message ? e.message : 'SAP could not be read.' }); });
    return () => { live = false; };
  }, [version]);
  // While a refresh runs, the rows of the last read stay on screen.
  return state ?? { rows: null, error: '' };
}
