import { useRef, useState } from 'react';
import { Lock, Send } from 'lucide-react';
import { midOfficeService } from '@/fx/hedge/mid-office-service';
import {
  send360tBlocker, SEND_360T_DONE, SEND_360T_LABEL, SEND_360T_WRITE_APPROVED, type MoHedge
} from '@/fx/hedge/mid-office-rules';
import { useMarkAsSentSupport } from '../shared/use-mid-office-data';

/**
 * MO001's action bar: Send to 360T (Test) for the one selected hedge, through MarkAsSent of ZFS_ST_SRV. Enabled only
 * when the SAP write is approved, the $metadata declares HedgeId and the hedge passes the list's checks. One request at
 * a time; once SAP confirms status 05 the hedge leaves the list at once and the list is read again; on a refusal SAP's
 * reason shows and the hedge stays.
 */
export function Send360tBar({ selected, remove, refresh }: { selected: MoHedge | null; remove: (id: string) => void; refresh: () => void }) {
  const { support, error: metadataError } = useMarkAsSentSupport();
  const [pending, setPending] = useState(false);
  const [outcome, setOutcome] = useState<{ ok: boolean; text: string; sap: string } | null>(null);
  // Set before the first await, so a second click in the same moment cannot send the hedge twice.
  const busy = useRef(false);
  const exposed = support === null ? null : support.operation && support.hedgeId;
  const blocker = send360tBlocker({ approved: SEND_360T_WRITE_APPROVED, exposed, metadataError, selected, pending });

  const send = async () => {
    if (busy.current || !selected || blocker) return;
    busy.current = true;
    setPending(true);
    setOutcome(null);
    try {
      const { hedge, message } = await midOfficeService.markAsSent(selected.id);
      setOutcome({ ok: true, text: `Hedge ${hedge.id} moved to status 05 ${hedge.statusText}. ${SEND_360T_DONE}`, sap: message });
      remove(hedge.id);
      refresh();
    } catch (e) {
      setOutcome({ ok: false, text: e instanceof Error && e.message ? e.message : 'SAP did not mark the hedge as sent.', sap: '' });
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  const metadata = metadataError
    ? metadataError
    : support === null
      ? 'Checking the $metadata of ZFS_ST_SRV…'
      : !support.operation
        ? 'The $metadata of ZFS_ST_SRV does not declare MarkAsSent.'
        : support.hedgeId
          ? `The $metadata of ZFS_ST_SRV declares MarkAsSent with HedgeId (Edm.String${support.maxLength ? `, MaxLength ${support.maxLength}` : ''}).`
          : 'The $metadata of ZFS_ST_SRV declares MarkAsSent without HedgeId.';

  return (
    <>
      <div className="fx-bulkbar" role="group" aria-label="SAP actions">
        <span className="fx-bulk-count">
          {!SEND_360T_WRITE_APPROVED && <Lock size={13} aria-hidden="true" />} {selected ? `Selected: hedge ${selected.id}` : 'No hedge selected'}
        </span>
        <button className="button" disabled={blocker !== ''} aria-busy={pending} title={blocker || undefined} onClick={send}>
          <Send size={16} />{pending ? 'Sending…' : SEND_360T_LABEL}
        </button>
      </div>
      {blocker && <p className="fx-hint fx-action-reason">{blocker}</p>}
      <p className="fx-hint fx-action-reason">{metadata} It changes only the hedge's status in SAP from 02 to 05 and transmits nothing to 360T.</p>
      {outcome?.ok && <p className="fx-send-done" role="status">{outcome.text}{outcome.sap && <small className="fx-sub">SAP: {outcome.sap}</small>}</p>}
      {outcome && !outcome.ok && <p className="fx-form-error fx-send-error" role="alert">{outcome.text}</p>}
    </>
  );
}
