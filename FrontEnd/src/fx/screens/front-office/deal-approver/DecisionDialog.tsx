import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Notice } from '@/components/ui/Notice';
import { DECISIONS, DECISION_LIMITS, type DecisionAction } from '@/fx/hedge/deal-approver-rules';

/**
 * The decision on one or several selected requests: Approve or Send for correction, with an optional comment
 * (SAP cuts it to 255 characters). A correction stores the comment as the remark the requester sees.
 */
export function DecisionDialog({ action, ids, busy, error, onConfirm, onClose }: {
  action: DecisionAction; ids: string[]; busy: boolean; error: string;
  onConfirm: (comment: string) => void; onClose: () => void;
}) {
  const [comment, setComment] = useState('');
  const approve = action === 'APPROVE';
  const title = approve ? `Approve ${ids.length} request(s)` : `Send ${ids.length} request(s) for correction`;
  const confirm = () => onConfirm(comment);
  return (
    <Modal title={title} eyebrow="Deal Approver" size="small" busy={busy} onClose={onClose} onPrimary={confirm} footer={<>
      <button className="button secondary" disabled={busy} onClick={onClose}>Cancel</button>
      <button className="button" disabled={busy} onClick={confirm}>{busy ? 'Saving…' : approve ? 'Approve requests' : 'Send for correction'}</button>
    </>}>
      {error && <Notice error><AlertCircle size={16} />{error}</Notice>}
      <div className="fx-decision">
        <p className="fx-hint">{approve
          ? 'The requests become Request Confirmed (02) and the requester is told by e-mail.'
          : 'The requests become Sent For correction (03). The requester sees your comment as the correction remark.'}</p>
        <p><b>Requests:</b> <span className="fx-ids">{ids.join(', ')}</span></p>
        <label className="field fx-field">
          <span>{approve ? 'Comment' : 'Correction remark'} (optional)</span>
          <textarea className="kit-textarea" rows={4} maxLength={DECISION_LIMITS.commentMax} value={comment} onChange={e => setComment(e.target.value)} />
          <small className="fx-hint">{comment.length} / {DECISION_LIMITS.commentMax} characters</small>
        </label>
        <p className="fx-hint">{DECISIONS[action].label}: only requests still waiting for approval are changed.</p>
      </div>
    </Modal>
  );
}
