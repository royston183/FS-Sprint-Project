import { Children, isValidElement, useLayoutEffect, useRef, type TableHTMLAttributes } from 'react';
import { fitTableColumns, type MeasuredColumn, type TableColumn, type TableKind } from '@/lib/grid/table-layout';

export type { TableColumn } from '@/lib/grid/table-layout';
export { columnsFor } from '@/lib/grid/table-layout';

/** Shared native table: one column plan governs headers, values, totals, sorting and editable cells. */
export function DataTable({ columns, children, className = '', ...props }: TableHTMLAttributes<HTMLTableElement> & { columns?: TableColumn[] }) {
  const ref = useRef<HTMLTableElement>(null);
  const cols = useRef<HTMLTableColElement>(null);
  useLayoutEffect(() => {
    const table = ref.current, group = cols.current;
    if (!table || !group) return;
    let live = true;
    let frame = 0, observedWidth = -1;
    const fit = () => {
      if (!live) return;
      const rows = [...table.rows];
      const count = Math.max(0, ...rows.map(r => [...r.cells].reduce((n, c) => n + c.colSpan, 0)));
      if (!count) return;
      const buckets: HTMLTableCellElement[][] = Array.from({ length: count }, () => []);
      for (const row of rows) {
        let i = 0;
        for (const cell of row.cells) { if (cell.colSpan === 1) buckets[i]?.push(cell); i += cell.colSpan; }
      }
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      const textWidth = (text: string, cell: Element) => {
        if (!context) return text.length * 7;
        const style = getComputedStyle(cell);
        context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        return context.measureText(text).width;
      };
      const measured: MeasuredColumn[] = buckets.map((cells, i) => {
        const head = cells.find(c => c.tagName === 'TH');
        const body = cells.filter(c => c.closest('tbody')).slice(0, 60);
        const control = body.find(c => c.querySelector('input,select'))?.querySelector<HTMLInputElement>('input,select');
        const numeric = cells.some(c => c.matches('.md-amt,.kit-num,.num')) || control?.inputMode === 'decimal' || control?.inputMode === 'numeric';
        const kind: TableKind = columns?.[i]?.kind ?? (cells.some(c => c.matches('.ds-cb,.ds-flag') || c.querySelector('input[type=checkbox]')) ? 'flag'
          : cells.some(c => c.matches('.ds-rm-col')) ? 'actions'
          : control?.type === 'date' || body.some(c => /^\d{2}[-/.]\d{2}[-/.]\d{4}$/.test(c.textContent?.trim() ?? '')) ? 'date'
          : cells.some(c => c.querySelector('.kit-status')) ? 'status'
          : cells.some(c => c.querySelector('.kit-amount')) ? 'amount'
          : numeric ? 'number'
          : cells.some(c => c.matches('.ds-code,.md-id') || c.querySelector('input.mono')) ? 'code' : 'text');
        const header = head?.textContent?.trim() ?? '';
        const headerWidth = (head ? textWidth(header, head) : 0) + 24 + (head?.querySelectorAll('button svg').length ?? 0) * 17;
        const contentWidth = Math.max(headerWidth, ...body.map(cell => {
          const input = cell.querySelector<HTMLInputElement | HTMLSelectElement>('input:not([type=checkbox]),select');
          const text = input instanceof HTMLSelectElement ? input.selectedOptions[0]?.text ?? '' : input?.value ?? cell.textContent?.trim() ?? '';
          const controlWidth = input ? (kind === 'date' ? 166 : kind === 'amount' ? 192 : 120) : 0;
          const badge = cell.querySelector<HTMLElement>('.kit-status');
          const display = input ?? badge ?? cell.querySelector('a,button,strong,b') ?? cell;
          let extra = 0;
          if (badge) {
            const style = getComputedStyle(badge);
            const icons = [...badge.querySelectorAll<HTMLElement>('.kit-status-dot,svg')];
            extra = [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth].reduce((sum, v) => sum + (parseFloat(v) || 0), 0)
              + icons.reduce((sum, icon) => sum + icon.getBoundingClientRect().width + (parseFloat(style.columnGap) || 0), 0);
          }
          return Math.max(controlWidth, textWidth(text, display) + 26 + extra);
        }));
        const composite = body.some(c => c.querySelectorAll('.kit-range input[type=date]').length === 2) ? 326
          : body.some(c => c.querySelector('.kit-range select')) ? 238 : 0;
        const minWidth = columns?.[i]?.minWidth ?? (control ? Math.max(composite, kind === 'date' ? 166 : kind === 'amount' ? 192 : 120) : undefined);
        return { kind, contentWidth, headerWidth, minWidth, align: columns?.[i]?.align, width: columns?.[i]?.width };
      });
      const plan = fitTableColumns(measured, table.parentElement?.clientWidth ?? 0);
      const elements = plan.map((c, i) => {
        const col = document.createElement('col'); col.style.width = `${c.width}px`;
        for (const cell of buckets[i]) { cell.dataset.tableAlign = c.align; cell.dataset.tableKind = c.kind; }
        return col;
      });
      // This otherwise empty colgroup is owned by the sizing effect, so React never reconciles its children.
      group.replaceChildren(...elements);
      table.style.setProperty('--kit-table-width', `${plan.reduce((sum, c) => sum + c.width, 0)}px`);
    };
    fit();
    // Row wrapping changes height. Only a container width change needs another fit, outside the observer delivery.
    const resize = new ResizeObserver(entries => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (!live || Math.abs(width - observedWidth) < 0.5) return;
      observedWidth = width;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    });
    if (table.parentElement) resize.observe(table.parentElement);
    void document.fonts.ready.then(() => { if (live) { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit); } });
    return () => { live = false; cancelAnimationFrame(frame); resize.disconnect(); };
  }, [children, columns]);
  const parts = Children.toArray(children);
  const caption = parts.filter(child => isValidElement(child) && child.type === 'caption');
  const body = parts.filter(child => !isValidElement(child) || child.type !== 'caption');
  return <table {...props} ref={ref} className={`${className} kit-data-table`.trim()}>{caption}<colgroup ref={cols} />{body}</table>;
}
