import { useState, type ChangeEvent, type ReactNode } from 'react';
import { ArrowLeft, FileText, Send, Trash2 } from 'lucide-react';
import { AmountInput } from '@/components/fields/AmountInput';
import { FieldGroup, FormGrid } from '@/components/fields/FormGrid';
import { Badge } from '@/components/ui/Badge';
import { Toast, useToast } from '@/components/ui/Toast';
import { useRouter } from '@/lib/client/nav';
import { formatAmount, formatDate } from '@/lib/fields/parse';
import { amountScale, BU_LIMITS, canEdit, summarise, validateBuRequest, validateFiles } from '@/fx/hedge/bu-request-rules';
import { localToday } from '@/fx/hedge/dates';
import { buRequestService } from '@/fx/hedge/service';
import type { BuFieldError, BuLookups, BuPendingFile, BuRequest, BuRequestInput, BuStatusCode, BuSubmitResult } from '@/fx/hedge/types';
import { useFxUser } from '@/fx/layout/session-context';
import { BU_ROUTE, useBuLookups, useBuRequest } from './use-bu-data';

const TONE: Record<BuStatusCode, 'amber' | 'green' | 'red'> = { '01': 'amber', '02': 'green', '03': 'red' };

const toInput = (r: BuRequest): BuRequestInput => ({
  bu: r.bu, bukrs: r.bukrs, bookingDate: r.bookingDate, valueDate: r.valueDate, amount: r.amount,
  currency1: r.currency1, currency2: r.currency2, buySell: r.buySell, rfha: r.rfha
});
const emptyInput = (lookups: BuLookups): BuRequestInput => ({
  bu: '', bukrs: lookups.defaultBukrs, bookingDate: localToday(), valueDate: '', amount: '', currency1: '', currency2: '', buySell: '', rfha: ''
});

/** A request opens as a page: new (no id) or one request (display, or correction in status 03). */
export function BuRequestForm({ id }: { id?: string }) {
  const lookups = useBuLookups();
  if (!lookups) return <p className="fx-loading">Loading…</p>;
  return id ? <ExistingRequest id={id} lookups={lookups} /> : <RequestEditor lookups={lookups} />;
}

function ExistingRequest({ id, lookups }: { id: string; lookups: BuLookups }) {
  const router = useRouter();
  const { request, error } = useBuRequest(id);
  if (request === undefined) return <p className="fx-loading">Loading request {id}…</p>;
  if (request === null) {
    return (
      <section className="panel fx-result" role="alert">
        <h2>{error ? `BU Request ${id} could not be read.` : `BU Request ${id} does not exist.`}</h2>
        {error && <p>{error}</p>}
        <button className="button secondary" onClick={() => router.push(BU_ROUTE)}><ArrowLeft size={16} />Back to requests</button>
      </section>
    );
  }
  return <RequestEditor lookups={lookups} request={request} />;
}

function FieldRow({ label, required, error, hint, children }: { label: string; required?: boolean; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="field fx-field" data-invalid={error ? 'true' : undefined}>
      <span>{label}{required && <i className="fx-req" aria-hidden="true"> *</i>}</span>
      {children}
      {hint && !error && <small className="fx-hint">{hint}</small>}
      {error && <small className="fx-error" role="alert">{error}</small>}
    </div>
  );
}

function RequestEditor({ lookups, request }: { lookups: BuLookups; request?: BuRequest }) {
  const router = useRouter();
  const user = useFxUser();
  const [toast, notify] = useToast();
  const editable = !request || canEdit(request);
  const [values, setValues] = useState<BuRequestInput>(() => (request ? toInput(request) : emptyInput(lookups)));
  const [files, setFiles] = useState<BuPendingFile[]>([]);
  const [errors, setErrors] = useState<BuFieldError[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Extract<BuSubmitResult, { ok: true }> | null>(null);

  const set = (key: keyof BuRequestInput) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setValues(v => ({ ...v, [key]: e.target.value }));
  const err = (field: BuFieldError['field']) => errors.find(e => e.field === field)?.message;
  const scale = amountScale(lookups, values.currency1);
  const category = lookups.docCategories[0];

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const chosen = Array.from(input.files ?? []);
    const read = await Promise.all(chosen.map(async f => ({
      name: f.name, size: f.size, signature: await f.slice(0, 4).text(), date: localToday(), typeCode: category?.code ?? ''
    })));
    setFiles(prev => [...prev, ...read]);
    input.value = '';
  };

  const submit = async () => {
    // The same checks SAP runs; the service runs them again and stays the authority.
    const checked = validateBuRequest(values, lookups);
    const stored = request?.documents.map(d => d.typeCode) ?? [];
    const found = [...checked.errors, ...validateFiles(files, lookups, stored)];
    if (found.length) { setErrors(found); setMessage(summarise(found, request ? 'resubmit request' : 'create request')); return; }
    setBusy(true);
    setErrors([]); setMessage('');
    const result = request
      ? await buRequestService.resubmit(request.id, values, files, user.id)
      : await buRequestService.submit(values, files, user.id);
    setBusy(false);
    if (result.ok) { setDone(result); notify(result.message, 'success'); } else { setErrors(result.errors); setMessage(result.message); }
  };

  if (done) {
    return (
      <>
        <section className="panel fx-result" aria-label="Result">
          <h2 role="status">{done.message}</h2>
          <dl>
            <dt>Request ID</dt><dd><span className="fx-id">{done.id}</span></dd>
            <dt>Status</dt><dd>Request Created (01), waiting for the approver</dd>
            {done.documentsMessage && <><dt>Documents</dt><dd>{done.documentsMessage}</dd></>}
            {done.mailMessage && <><dt>E-mail</dt><dd>{done.mailMessage}</dd></>}
          </dl>
          <div className="fx-actions">
            <button className="button secondary" onClick={() => router.push(BU_ROUTE)}><ArrowLeft size={16} />Back to requests</button>
            <button className="button" onClick={() => router.push(`${BU_ROUTE}?open=${encodeURIComponent(done.id)}`)}>Open request</button>
          </div>
        </section>
        <Toast toast={toast} />
      </>
    );
  }

  const title = request ? `BU Request ${request.id}` : 'New BU Request';
  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">Front Office · BU Request Screen</span>
          <div className="fx-title-row">
            <h1>{title}</h1>
            {request && <Badge tone={TONE[request.status]}>{request.statusText}</Badge>}
            <span className="fx-role-tag">{!request ? 'Create' : editable ? 'Correct and resubmit' : 'Display'}</span>
          </div>
          <p>{!request ? 'Enter the hedge request of your business unit. It goes to the approver as Request Created.' : editable ? 'This request was sent for correction. Change what is needed and resubmit it under the same ID.' : 'Only a request that was sent for correction (status 03) can be changed.'}</p>
        </div>
        <button className="button secondary" onClick={() => router.push(BU_ROUTE)}><ArrowLeft size={16} />Back to requests</button>
      </div>

      {lookups.source === 'mock' && <p className="fx-mock-note" role="note"><b>Mock data.</b> Submit stores the request in this browser session only; no request number is drawn in SAP, no document is stored and no e-mail is sent.</p>}
      {lookups.source === 'sap' && <p className="fx-mock-note" role="note"><b>Live SAP data.</b> Submitting sends the request to SAP, which checks it, gives it its number and notifies the approver. It shows as created only when SAP confirms it. Documents are checked here but not yet sent to SAP.</p>}
      {request?.status === '03' && request.remark && <p className="fx-remark" role="note"><b>Correction remark:</b> {request.remark}</p>}
      {message && <p className="fx-form-error" role="alert">{message}</p>}

      <form className="panel fx-form" noValidate onSubmit={e => { e.preventDefault(); if (editable && !busy) void submit(); }}>
        <FieldGroup title="Request">
          <FormGrid columns={2}>
            <FieldRow label="Business Unit" required error={err('bu')}>
              <select value={values.bu} onChange={set('bu')} disabled={!editable} aria-label="Business Unit" aria-invalid={!!err('bu')}>
                <option value="">Select…</option>
                {lookups.businessUnits.map(b => <option key={b.code} value={b.code}>{b.name}</option>)}
              </select>
            </FieldRow>
            <FieldRow label="Company Code" required error={err('bukrs')}>
              <select value={values.bukrs} onChange={set('bukrs')} disabled={!editable} aria-label="Company Code" aria-invalid={!!err('bukrs')}>
                <option value="">Select…</option>
                {lookups.companies.map(c => <option key={c.code} value={c.code}>{c.code} – {c.name}</option>)}
              </select>
            </FieldRow>
            <FieldRow label="Booking Date" required error={err('bookingDate')}>
              <input type="date" value={values.bookingDate} onChange={set('bookingDate')} disabled={!editable} aria-label="Booking Date" aria-invalid={!!err('bookingDate')} />
            </FieldRow>
            <FieldRow label="Value Date" required error={err('valueDate')}>
              <input type="date" value={values.valueDate} onChange={set('valueDate')} disabled={!editable} aria-label="Value Date" aria-invalid={!!err('valueDate')} />
            </FieldRow>
            <FieldRow label="Curr1" required error={err('currency1')}>
              <select value={values.currency1} onChange={set('currency1')} disabled={!editable} aria-label="Curr1" aria-invalid={!!err('currency1')}>
                <option value="">Select…</option>
                {lookups.currencies.map(c => <option key={c.code} value={c.code}>{c.code} – {c.name}</option>)}
              </select>
            </FieldRow>
            <FieldRow label="Curr2" required error={err('currency2')}>
              <select value={values.currency2} onChange={set('currency2')} disabled={!editable} aria-label="Curr2" aria-invalid={!!err('currency2')}>
                <option value="">Select…</option>
                {lookups.currencies.map(c => <option key={c.code} value={c.code}>{c.code} – {c.name}</option>)}
              </select>
            </FieldRow>
            <FieldRow label="Buy / Sell" required error={err('buySell')}>
              <select value={values.buySell} onChange={set('buySell')} disabled={!editable} aria-label="Buy / Sell" aria-invalid={!!err('buySell')}>
                <option value="">Select…</option>
                <option value="BUY">BUY</option>
                <option value="SELL">SELL</option>
              </select>
            </FieldRow>
            <FieldRow label={`Trade Value${values.currency1 ? ` (${values.currency1})` : ''}`} required error={err('amount')} hint="Always in Curr1, for Buy and for Sell. Type 1L, 2Cr, 500K, 1M or 1B and press Enter.">
              <AmountInput label="Trade Value" value={values.amount} scale={scale} readOnly={!editable} bare
                onValue={v => setValues(s => ({ ...s, amount: v }))} aria-invalid={!!err('amount')} />
            </FieldRow>
            <FieldRow label="Financial Transaction" error={err('rfha')} hint="Optional. Letters and digits, up to 13.">
              <input value={values.rfha} maxLength={BU_LIMITS.rfhaLength + 8} onChange={set('rfha')} disabled={!editable} aria-label="Financial Transaction" aria-invalid={!!err('rfha')} />
            </FieldRow>
          </FormGrid>
        </FieldGroup>

        <FieldGroup title="Documents">
          {request && request.documents.length > 0 && (
            <ul className="fx-docs" aria-label="Stored documents">
              {request.documents.map(d => <li key={d.code}><FileText size={14} /><span>{d.name}</span><small>{d.typeText} · {formatDate(d.date)}</small></li>)}
            </ul>
          )}
          {request && request.documents.length === 0 && <p className="fx-hint">No document is stored for this request.</p>}
          {editable && (
            <FieldRow label={category ? `${category.name} (PDF only)` : 'Documents (PDF only)'} error={err('documents')}
              hint={`PDF files only, up to ${BU_LIMITS.maxFileKb / 1024} MB each and ${BU_LIMITS.maxFiles} per submission.${category?.required ? '' : ' No document is mandatory.'}`}>
              <input type="file" accept="application/pdf,.pdf" multiple onChange={e => void pick(e)} aria-label="Attach PDF documents" />
            </FieldRow>
          )}
          {files.length > 0 && (
            <ul className="fx-docs" aria-label="Documents to attach">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`}>
                  <FileText size={14} /><span>{f.name}</span><small>{Math.max(1, Math.round(f.size / 1024))} KB</small>
                  <button type="button" className="button secondary fx-row-action" aria-label={`Remove ${f.name}`} onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
                </li>
              ))}
            </ul>
          )}
          <p className="fx-hint">Viewing or downloading a stored PDF needs SAP&apos;s document service and is not available in the web app yet.</p>
        </FieldGroup>

        {request && !editable && (
          <FieldGroup title="Request details">
            <dl className="fx-facts">
              <dt>Trade Value</dt><dd>{formatAmount(request.amount)} {request.currency1}</dd>
              <dt>Created</dt><dd>{formatDate(request.createdOn)} {request.createdAt} by {request.createdBy}</dd>
              {request.changedOn && <><dt>Last changed</dt><dd>{formatDate(request.changedOn)} {request.changedAt} by {request.changedBy}</dd></>}
            </dl>
          </FieldGroup>
        )}

        <div className="fx-actions fx-form-actions">
          <button type="button" className="button secondary" onClick={() => router.push(BU_ROUTE)}>{editable ? 'Cancel' : 'Close'}</button>
          {editable && <button type="submit" className="button" disabled={busy}><Send size={16} />{request ? 'Resubmit for approval' : 'Submit request'}</button>}
        </div>
      </form>
      <Toast toast={toast} />
    </>
  );
}
