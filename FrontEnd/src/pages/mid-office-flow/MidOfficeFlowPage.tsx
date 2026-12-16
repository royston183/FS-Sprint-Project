// How Mid Office works: the four phases as a flow chart (every box opens its screen) and the status terms they use.
import { FlowChart } from '@/components/dashboard/FlowChart';
import { targetHref } from '@/lib/drill/target';
import { usePathname, useRouter } from '@/lib/client/nav';
import { DEAL_STATUSES, SETTLEMENT_STATUSES } from '@/modules/mid-office/lookups';
import { MID_OFFICE_FLOW } from './flow';

export default function MidOfficeFlowPage() {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <div className="settings-layout">
      <section className="panel">
        <h2>Forward deal lifecycle</h2>
        <p className="muted">Click a step or an action to open its screen. Steps 1 to 3 show the deal status; step 4 shows the settlement status. The screens run on sample data until the Mid Office OData service exists.</p>
        <FlowChart
          label="Mid Office process"
          root={{ label: 'Mid Office', title: 'Forward deal', note: 'From hedge request to settled forward' }}
          steps={MID_OFFICE_FLOW}
          format={v => v}
          expanded
          onOpen={t => { const href = targetHref(t, pathname); if (href) router.push(href); }}
        />
      </section>
      <section className="panel">
        <h2>Deal statuses</h2>
        <ul>{DEAL_STATUSES.map(s => <li key={s.value}>{s.label}</li>)}</ul>
      </section>
      <section className="panel">
        <h2>Settlement statuses</h2>
        <ul>{SETTLEMENT_STATUSES.map(s => <li key={s.value}>{s.label}</li>)}</ul>
      </section>
    </div>
  );
}
