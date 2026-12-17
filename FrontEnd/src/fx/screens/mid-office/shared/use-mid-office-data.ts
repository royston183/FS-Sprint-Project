import { useEffect, useState } from 'react';
import { midOfficeService } from '@/fx/hedge/mid-office-service';
import type { MoHedge } from '@/fx/hedge/mid-office-rules';

/** Every hedge read from SAP, read again whenever `version` changes. `error` is SAP's reason when they could not be read. */
export function useMidOfficeHedges(version: number): { rows: MoHedge[] | null; error: string } {
  const [state, setState] = useState<{ rows: MoHedge[] | null; error: string } | null>(null);
  useEffect(() => {
    let live = true;
    midOfficeService.list()
      .then(rows => { if (live) setState({ rows, error: '' }); })
      .catch((e: unknown) => { if (live) setState({ rows: [], error: e instanceof Error && e.message ? e.message : 'SAP could not be read.' }); });
    return () => { live = false; };
  }, [version]);
  // While a refresh runs, the rows of the last read stay on screen.
  return state ?? { rows: null, error: '' };
}
