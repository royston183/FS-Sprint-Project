import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { TransactionLink } from '@/components/trm/TransactionLink';
import { Link } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { appById } from '@/fx/registry';
import { moTone, screenOf, type MoHedge, type MoScreen } from '@/fx/hedge/mid-office-rules';

/** A quick look at one hedge as SAP holds it, read only, with a link to the Mid Office screen that works on it now. */
export function HedgeDisplay({ hedge, from, onClose }: { hedge: MoHedge; from: MoScreen; onClose: () => void }) {
  const h = hedge;
  const next = screenOf(h);
  const nextApp = next && next !== from ? appById(next) : undefined;
  return (
    <Modal title={`Hedge ${h.id}`} eyebrow="Hedge request" size="wide" status={<Badge tone={moTone(h.status)}>{h.statusText}</Badge>} onClose={onClose}
      footer={<button className="button secondary" onClick={onClose}>Close</button>}>
      {h.remark && <p className="fx-remark"><b>Remark:</b> {h.remark}</p>}
      <dl className="fx-facts">
        <dt>Status</dt><dd>{h.status} {h.statusText}</dd>
        <dt>Company Code</dt><dd>{h.bukrs}</dd>
        <dt>Financial Transaction</dt><dd>{h.rfha ? <TransactionLink target={{ kind: 'deal', bukrs: h.bukrs, deal: h.rfha }}>{h.rfha}</TransactionLink> : '–'}</dd>
        <dt>Business Unit</dt><dd>{h.bu}</dd>
        <dt>Booking Date</dt><dd>{formatDate(h.bookingDate)}</dd>
        <dt>Value Date</dt><dd>{formatDate(h.valueDate)}</dd>
        <dt>Curr1 / Curr2</dt><dd>{h.currency1} / {h.currency2}</dd>
        <dt>Buy / Sell</dt><dd>{h.buySell || '–'}</dd>
        <dt>Trade Value</dt><dd>{formatAmount(h.amount)} {h.currency1}</dd>
        <dt>Spot Rate</dt><dd>{h.spotRate || '–'}</dd>
        <dt>Swap Rate</dt><dd>{h.swapRate || '–'}</dd>
        <dt>Forward Rate</dt><dd>{h.fwdRate || '–'}</dd>
        <dt>Counterparty</dt><dd>{h.partnerName || h.partner || '–'}</dd>
        <dt>Created by</dt><dd>{h.createdBy}, {formatDate(h.createdOn)} {h.createdAt}</dd>
        {h.changedBy && <><dt>Last changed by</dt><dd>{h.changedBy}, {formatDate(h.changedOn)} {h.changedAt}</dd></>}
      </dl>
      {nextApp && <p className="fx-hint fx-next">Worked on now in <Link href={`${nextApp.route}?open=${encodeURIComponent(h.id)}`}>{nextApp.id} {nextApp.name}</Link>.</p>}
    </Modal>
  );
}
