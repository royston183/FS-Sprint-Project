import { formatAmount } from '@/lib/fields/parse';
import type { Slice } from '@/fx/sap/forwards-sap';

const amountText = (s: Slice) => s.amounts.map(a => `${a.currency} ${formatAmount(a.total)}`).join(' · ');

/** A list of horizontal bars: the length is the number of rows, the amount per currency is written beside it. */
export function Bars({ title, slices, tone, note, empty = 'No open forwards in the selection.' }: {
  title: string;
  slices: Slice[];
  tone?: (key: string) => 'red' | undefined;
  note?: (s: Slice) => string;
  empty?: string;
}) {
  const max = Math.max(1, ...slices.map(s => s.count));
  return (
    <section className="panel fx-dash-panel" aria-label={title}>
      <h2>{title}</h2>
      {!slices.length && <p className="fx-empty">{empty}</p>}
      <ul className="fx-bars">
        {slices.map(s => (
          <li key={s.key} className="fx-bar-row" data-tone={tone?.(s.key)}>
            <span className="fx-bar-label">{s.label}</span>
            <span className="fx-bar-track" aria-hidden="true"><span className="fx-bar-fill" style={{ width: `${(s.count / max) * 100}%` }} /></span>
            <b className="fx-bar-count">{s.count}</b>
            <small className="fx-bar-amounts">{[amountText(s), note?.(s)].filter(Boolean).join(' · ') || '–'}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
