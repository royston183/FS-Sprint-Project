import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { amountCurrency, isPending, type DecisionAction } from '@/fx/hedge/deal-approver-rules';
import type { BuRequest, BuStatusCode } from '@/fx/hedge/types';

export const TONE: Record<BuStatusCode, 'amber' | 'green' | 'red'> = { '01': 'amber', '02': 'green', '03': 'red' };

/** A quick look at one request, with its documents and remark; a pending one can be decided from here. */
export function RequestDisplay({ request, documentsRead = true, onDecide, onClose }: {
  request: BuRequest; documentsRead?: boolean; onDecide: (action: DecisionAction) => void; onClose: () => void;
}) {
  const r = request;
  return (
    <Modal title={`BU Request ${r.id}`} eyebrow="Deal request" size="wide" status={<Badge tone={TONE[r.status]}>{r.statusText}</Badge>} onClose={onClose}
      footer={<>
        <button className="button secondary" onClick={onClose}>Close</button>
        {isPending(r) && <>
          <button className="button secondary" onClick={() => onDecide('CORRECT')}>Send for correction</button>
          <button className="button" onClick={() => onDecide('APPROVE')}>Approve</button>
        </>}
      </>}>
      {r.status === '03' && r.remark && <p className="fx-remark"><b>Correction remark:</b> {r.remark}</p>}
      <dl className="fx-facts">
        <dt>Business Unit</dt><dd>{r.bu}</dd>
        <dt>Company Code</dt><dd>{r.bukrs}</dd>
        <dt>Booking Date</dt><dd>{formatDate(r.bookingDate)}</dd>
        <dt>Value Date</dt><dd>{formatDate(r.valueDate)}</dd>
        <dt>Curr1 / Curr2</dt><dd>{r.currency1} / {r.currency2}</dd>
        <dt>Buy / Sell</dt><dd>{r.buySell}</dd>
        <dt>Trade Value</dt><dd>{formatAmount(r.amount)} {amountCurrency(r)}</dd>
        <dt>Financial Transaction</dt><dd>{r.rfha || '–'}</dd>
        <dt>Requested by</dt><dd>{r.createdBy}, {formatDate(r.createdOn)} {r.createdAt}</dd>
        {r.changedBy && <><dt>Last changed by</dt><dd>{r.changedBy}, {formatDate(r.changedOn)} {r.changedAt}</dd></>}
      </dl>
      {documentsRead ? <>
        <h3 className="fx-subhead">Documents ({r.documents.length})</h3>
        {r.documents.length === 0
          ? <p className="fx-hint">No document is attached to this request.</p>
          : <ul className="fx-docs">{r.documents.map(d => <li key={d.code}><span>{d.name}</span><small>{d.typeText} · {formatDate(d.date)}</small></li>)}</ul>}
        <p className="fx-hint">Viewing or downloading a PDF needs SAP's document store and is not available while the screen runs on mock data.</p>
      </> : <>
        <h3 className="fx-subhead">Documents</h3>
        <p className="fx-hint">The documents of a request are not read from SAP yet, so none are listed here.</p>
      </>}
    </Modal>
  );
}
