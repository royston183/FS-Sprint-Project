import { useEffect, useState } from 'react';
import { midOfficeService } from '@/fx/hedge/mid-office-service';
import type { MoHedge } from '@/fx/hedge/mid-office-rules';
import type { MarkAsSentSupport } from '@/fx/sap/mid-office-sap';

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

/** What the $metadata of ZFS_ST_SRV declares for MarkAsSent, read once. `support` null: still reading. */
export function useMarkAsSentSupport(): { support: MarkAsSentSupport | null; error: string } {
  const [state, setState] = useState<{ support: MarkAsSentSupport | null; error: string }>({ support: null, error: '' });
  useEffect(() => {
    let live = true;
    midOfficeService.markAsSentSupport()
      .then(support => { if (live) setState({ support, error: '' }); })
      .catch((e: unknown) => { if (live) setState({ support: null, error: e instanceof Error && e.message ? e.message : 'The $metadata of ZFS_ST_SRV could not be read.' }); });
    return () => { live = false; };
  }, []);
  return state;
}
