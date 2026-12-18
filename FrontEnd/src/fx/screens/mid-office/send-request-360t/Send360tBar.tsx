import { useState } from 'react';
import { Lock, Send } from 'lucide-react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { MO_SEND, moStatusText, sendBlocker } from '@/fx/hedge/mid-office-rules';
import { midOfficeService } from '@/fx/hedge/mid-office-service';
import type { MoActionBar } from '../shared/HedgeWorklist';

/** Said after every successful send: only the status changed in SAP. */
export const SEND_TEST_ONLY = 'Test only. No request was transmitted to 360T.';

export type SendOutcome = { ok: true; id: string; message: string } | { ok: false; message: string };

/**
 * Sends one hedge (MarkAsSent through the SAP relay, CSRF token included) and says what happened. `done(id)`, which
 * drops the row and reads SAP again, runs only once SAP returned the same hedge with status 05; on any failure the
 * row stays and SAP's reason is the message.
 */
export async function sendHedge(
  id: string, done: (id: string) => void, mark: (id: string) => Promise<{ id: string; status: string }> = midOfficeService.markAsSent
): Promise<SendOutcome> {
  let saved: { id: string; status: string };
  try {
    saved = await mark(id);
  } catch (e) {
    return { ok: false, message: e instanceof Error && e.message ? e.message : `Hedge ${id} was not marked as sent.` };
  }
  done(saved.id);
  return { ok: true, id: saved.id, message: `Hedge ${saved.id} is now ${saved.status} ${moStatusText(saved.status)} in SAP. ${SEND_TEST_ONLY}` };
}

/** The answer of the last send: SAP's error, or the confirmed status with the test-only note. */
export function SendOutcomeNote({ outcome }: { outcome: SendOutcome | null }) {
  if (!outcome) return null;
  return outcome.ok
    ? <p className="fx-send-done" role="status">{outcome.message}</p>
    : <p className="fx-form-error fx-inline-error" role="alert">{outcome.message}</p>;
}

/**
 * MO001's Send to 360T (Test) for the one selected hedge: after a confirmation, SAP (MarkAsSent of ZFS_ST_MO_SEND_SRV)
 * moves it from 02 to 05. The row leaves the list only when SAP returns the same hedge with status 05; on any other
 * answer it stays and SAP's reason is shown. Nothing is transmitted to 360T. Locked until the SAP write is approved.
 */
export function Send360tBar({ selected, done, writeApproved = MO_SEND.writeApproved }: MoActionBar & { writeApproved?: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<SendOutcome | null>(null);
  const reason = writeApproved ? sendBlocker(selected) : MO_SEND.locked;

  const send = async () => {
    if (!selected || busy) return;
    setBusy(true);
    setOutcome(null);
    setOutcome(await sendHedge(selected.id, done));
    setBusy(false);
    setConfirming(false);
  };

  return (
    <>
      <div className="fx-bulkbar" role="group" aria-label={MO_SEND.label}>
        <span className="fx-bulk-count">{selected ? `Selected: hedge ${selected.id}` : 'No request selected'}</span>
        <button className="button" disabled={Boolean(reason) || busy} title={reason || undefined} onClick={() => setConfirming(true)}>
          {writeApproved ? <Send size={16} /> : <Lock size={16} />}{MO_SEND.label}
        </button>
      </div>
      {reason && <p className="fx-hint fx-action-reason">{reason}</p>}
      <SendOutcomeNote outcome={outcome} />
      {confirming && selected && (
        <ConfirmDialog
          title={MO_SEND.label}
          message={`Mark hedge ${selected.id} as sent: ${selected.buySell} ${formatAmount(selected.amount)} ${selected.currency1} / ${selected.currency2}, value date ${formatDate(selected.valueDate)}, company code ${selected.bukrs}. SAP checks the hedge again, then sets status 05 Sent to 360T and records you as the last changer.`}
          warning="Test only. Nothing is transmitted to 360T."
          confirmLabel="Mark as sent"
          busy={busy}
          onConfirm={() => void send()}
          onClose={() => { if (!busy) setConfirming(false); }}
        />
      )}
    </>
  );
}
