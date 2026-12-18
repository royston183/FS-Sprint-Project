import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Lock, Landmark } from 'lucide-react';
import { backOfficeService } from '@/fx/hedge/back-office-service';
import {
  createDealBlocker, DEAL_CREATE_LABEL, DEAL_CREATE_NOTE, DEAL_CREATE_WRITE_APPROVED, EMPTY_DEAL_INPUT, type DealInput
} from '@/fx/hedge/back-office-rules';
import type { MoHedge } from '@/fx/hedge/mid-office-rules';
import type { BankChoice } from '@/fx/sap/back-office-sap';

const nonZero = (v: string) => (Number(v) ? v : '');
/** What SAP already holds on the hedge, offered as the starting values. */
const startOf = (h: MoHedge | null): DealInput => (h ? { spotRate: nonZero(h.spotRate), swapRate: nonZero(h.swapRate), forwardRate: nonZero(h.fwdRate), bank: h.partner } : EMPTY_DEAL_INPUT);

/**
 * BO002's action bar: Create deal for the one selected hedge, with the rates and the bank it is booked with. Enabled only
 * when the SAP write is approved, the bank list was read and the hedge and the typed values pass the checks. One request
 * at a time; once SAP confirms status 07 with a deal number the hedge leaves the list at once and the list is read again;
 * on a refusal SAP's reason shows and the hedge stays.
 */
export function CreateDealBar({ selected, remove, refresh }: { selected: MoHedge | null; remove: (id: string) => void; refresh: () => void }) {
  const [banks, setBanks] = useState<{ rows: BankChoice[] | null; error: string }>({ rows: null, error: '' });
  // The typed values belong to one hedge; another selection starts again from what SAP holds on that hedge.
  const [typed, setTyped] = useState<{ id: string; input: DealInput } | null>(null);
  const [pending, setPending] = useState(false);
  const [outcome, setOutcome] = useState<{ ok: boolean; text: string; sap: string } | null>(null);
  // Set before the first await, so a second click in the same moment cannot book the deal twice.
  const busy = useRef(false);

  useEffect(() => {
    let live = true;
    backOfficeService.banks()
      .then(rows => { if (live) setBanks({ rows, error: '' }); })
      .catch((e: unknown) => { if (live) setBanks({ rows: [], error: e instanceof Error && e.message ? e.message : 'The bank list could not be read from SAP.' }); });
    return () => { live = false; };
  }, []);

  const input = selected && typed?.id === selected.id ? typed.input : startOf(selected);
  const blocker = createDealBlocker({ approved: DEAL_CREATE_WRITE_APPROVED, selected, input, banksReady: banks.rows !== null, banksError: banks.error, pending });
  const edit = (key: keyof DealInput) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    if (selected) setTyped({ id: selected.id, input: { ...input, [key]: e.target.value } });
  };

  const create = async () => {
    if (busy.current || !selected || blocker) return;
    busy.current = true;
    setPending(true);
    setOutcome(null);
    try {
      const { hedge, message } = await backOfficeService.createDeal(selected, input);
      setOutcome({ ok: true, text: `Deal ${hedge.rfha} was created for hedge ${hedge.id}; the hedge is now in status ${hedge.status} ${hedge.statusText}.`, sap: message });
      remove(hedge.id);
      refresh();
    } catch (e) {
      setOutcome({ ok: false, text: e instanceof Error && e.message ? e.message : 'SAP did not create the deal.', sap: '' });
    } finally {
      busy.current = false;
      setPending(false);
    }
  };

  return (
    <>
      <div className="fx-bulkbar" role="group" aria-label="SAP actions">
        <span className="fx-bulk-count">
          {!DEAL_CREATE_WRITE_APPROVED && <Lock size={13} aria-hidden="true" />} {selected ? `Selected: hedge ${selected.id}` : 'No hedge selected'}
        </span>
        <label className="field"><span>Spot rate</span><input inputMode="decimal" value={input.spotRate} onChange={edit('spotRate')} disabled={!selected} /></label>
        <label className="field"><span>Swap rate</span><input inputMode="decimal" value={input.swapRate} onChange={edit('swapRate')} disabled={!selected} /></label>
        <label className="field"><span>Forward rate</span><input inputMode="decimal" value={input.forwardRate} onChange={edit('forwardRate')} disabled={!selected} /></label>
        <label className="field"><span>Bank</span>
          <select value={input.bank} onChange={edit('bank')} disabled={!selected || !banks.rows?.length}>
            <option value="">{banks.rows === null ? 'Reading banks…' : 'Choose a bank'}</option>
            {banks.rows?.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>
        <button className="button" disabled={blocker !== ''} aria-busy={pending} title={blocker || undefined} onClick={create}>
          <Landmark size={16} />{pending ? 'Creating…' : DEAL_CREATE_LABEL}
        </button>
      </div>
      {blocker && <p className="fx-hint fx-action-reason">{blocker}</p>}
      <p className="fx-hint fx-action-reason">{DEAL_CREATE_NOTE}</p>
      {outcome?.ok && <p className="fx-send-done" role="status">{outcome.text}{outcome.sap && <small className="fx-sub">SAP: {outcome.sap}</small>}</p>}
      {outcome && !outcome.ok && <p className="fx-form-error fx-send-error" role="alert">{outcome.text}</p>}
    </>
  );
}
