import { ArrowLeft } from 'lucide-react';
import { useRouter } from '@/lib/client/nav';
import { MO_MISSING } from '@/fx/hedge/mid-office-rules';

/**
 * A Mid Office or Back Office screen whose SAP program reads a source that has no working OData read service yet. It
 * shows no records (never sample rows) and names what SAP must offer first.
 */
export function MissingSource({ screen, title, intro }: { screen: 'MO005' | 'MO006' | 'BO005'; title: string; intro: string }) {
  const router = useRouter();
  const m = MO_MISSING[screen];
  const office = screen.startsWith('BO') ? 'Back Office' : 'Mid Office';
  return (
    <>
      <div className="fx-heading">
        <div>
          <span className="eyebrow">{office}</span>
          <div className="fx-title-row"><h1>{title}</h1><span className="fx-id">{screen}</span><span className="fx-role-tag">SAP program {m.program}</span></div>
          <p>{intro}</p>
        </div>
        <div className="fx-actions">
          <button className="button secondary" onClick={() => router.push('/')}><ArrowLeft size={16} />Back to Home</button>
        </div>
      </div>
      <p className="fx-form-error" role="alert">This screen cannot show SAP records yet: SAP has no read service for the data its program uses. No sample data is shown in its place.</p>
      <section className="panel fx-missing" aria-label={`${title}: missing SAP service`}>
        <h2>What the SAP program lists</h2>
        <p>{m.source}.</p>
        <h2>What SAP must offer first</h2>
        <ul>{m.needed.map(n => <li key={n}>{n}</li>)}</ul>
      </section>
    </>
  );
}
