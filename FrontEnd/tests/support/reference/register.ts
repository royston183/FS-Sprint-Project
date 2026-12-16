// FS Sprint moved the template's example pages here when it created this application: Master Data → Time Buckets, the
// Samples page and the home page's sample Overview. The application has none of them. They are reference patterns: copy
// one into src/modules/ as a new module with its own name, route, entry and tests; never register or link these. The
// template's own tests import this file, which puts them back for that test file only.
import { applications, pages, type CatalogNode, type CatalogPage } from '@/config/catalog';
import { SERVICES } from '@/config/services';
import { MODULES } from '@/modules/registry';
import { SERVER_MODULES } from '@/modules/server-registry';
import { portfolio } from './samples/portfolio/definition';
import { deals } from './samples/deals/definition';
import { monthly } from './samples/monthly/definition';
import { budget } from './samples/budget/definition';
import { liquidity } from './samples/liquidity/definition';
import { cashflow } from './samples/cashflow/definition';
import { treasury } from './samples/treasury/definition';
import { timeBuckets } from './time-buckets/definition';
import { contract as portfolioContract } from './samples/portfolio/contract';
import { portfolioServer } from './samples/portfolio/dashboard.server';
import { portfolioSeed } from './samples/portfolio/seed';
import { contract as timeBucketsContract } from './time-buckets/contract';
import timeBucketsSeed from './time-buckets/seed.json';
import { contract as dealsContract } from './samples/deals/contract';
import { dealsSeed } from './samples/deals/seed';
import { contract as monthlyContract } from './samples/monthly/contract';
import { monthlySeed } from './samples/monthly/seed';
import { contract as budgetContract } from './samples/budget/contract';
import { budgetSeed } from './samples/budget/seed';
import { contract as liquidityContract } from './samples/liquidity/contract';
import { liquiditySeed } from './samples/liquidity/seed';
import { contract as cashflowContract } from './samples/cashflow/contract';
import { cashflowSeed } from './samples/cashflow/seed';
import { contract as treasuryContract } from './samples/treasury/contract';
import { treasuryServer } from './samples/treasury/dashboard.server';
import { treasurySeed } from './samples/treasury/seed';

MODULES['sample-portfolio'] = portfolio;
MODULES.timebuckets = timeBuckets;
MODULES['sample-deals'] = deals;
MODULES['sample-monthly'] = monthly;
MODULES['sample-budget'] = budget;
MODULES['sample-liquidity'] = liquidity;
MODULES['sample-cashflow'] = cashflow;
MODULES['sample-treasury'] = treasury;
SERVER_MODULES['sample-portfolio'] = { def: MODULES['sample-portfolio'], contract: portfolioContract, seed: () => portfolioSeed(), dashboard: portfolioServer, reference: true };
SERVER_MODULES.timebuckets = { def: MODULES.timebuckets, contract: timeBucketsContract, seed: timeBucketsSeed, source: 'sap', reference: true };
SERVER_MODULES['sample-deals'] = { def: MODULES['sample-deals'], contract: dealsContract, seed: () => dealsSeed(), source: 'app', reference: true };
SERVER_MODULES['sample-monthly'] = { def: MODULES['sample-monthly'], contract: monthlyContract, seed: monthlySeed, reference: true };
SERVER_MODULES['sample-budget'] = { def: MODULES['sample-budget'], contract: budgetContract, seed: budgetSeed, reference: true };
SERVER_MODULES['sample-liquidity'] = { def: MODULES['sample-liquidity'], contract: liquidityContract, seed: () => liquiditySeed(), reference: true };
SERVER_MODULES['sample-cashflow'] = { def: MODULES['sample-cashflow'], contract: cashflowContract, seed: () => cashflowSeed(), reference: true };
SERVER_MODULES['sample-treasury'] = { def: MODULES['sample-treasury'], contract: treasuryContract, seed: treasurySeed, dashboard: treasuryServer, reference: true };
if (!SERVICES.some(s => s.key === 'timebuckets')) SERVICES.splice(0, 0, {"key":"timebuckets","title":"Time Buckets","binding":"ZFS_SB_ALMTIMEBKT_O4_API","path":"/sap/opu/odata4/sap/zfs_sb_almtimebkt_o4_api/srvd_a2x/sap/zfs_sd_almtimebkt/0001/"});
const REMOVED: [number, CatalogPage][] = [
  [1, {
    id: 'master-data', title: 'Master Data', short: 'Master Data', icon: 'database', type: 'folder', code: 'FOUNDATION',
    description: 'Maintain the foundations of your SAP applications.',
    children: [
      { id: 'time-buckets', title: 'Time Buckets', type: 'application', icon: 'schedule', module: 'timebuckets', service: 'timebuckets', description: 'Maintain the ALM 1 and ALM 2/3 maturity and repricing time buckets.' }
    ]
  }],
  [2, {
    id: 'samples', title: 'Samples', short: 'Samples', icon: 'samples', type: 'folder', code: 'DEVELOPER', devOnly: true,
    description: 'The data-entry templates on sample data (developers only, never SAP).',
    children: [
      { id: 'deals', title: 'Deals', type: 'application', icon: 'deals', module: 'sample-deals', devOnly: true, description: 'T-large-list and T-object: a paged list whose rows open as a pop-up.' },
      { id: 'monthly-amounts', title: 'Monthly Amounts', type: 'application', icon: 'entries', module: 'sample-monthly', devOnly: true, description: 'T-items: a selection bar, an editable grid and totals per currency.' },
      { id: 'budget-upload', title: 'Budget Upload', type: 'application', icon: 'upload', module: 'sample-budget', devOnly: true, description: 'T-upload: a spreadsheet checked row by row, then posted at once.' },
      { id: 'liquidity-statement', title: 'Liquidity Statement', type: 'application', icon: 'reports', module: 'sample-liquidity', devOnly: true, description: 'T-report: a formatted SAP report with breakdowns and drill to Deals.' },
      { id: 'cash-flow-lines', title: 'Cash Flow Lines', type: 'application', icon: 'cashflow', module: 'sample-cashflow', devOnly: true, description: 'T-line-report: line items arranged by ALV layouts, subtotals per currency.' },
      { id: 'treasury-overview', title: 'Treasury Overview', type: 'application', icon: 'dashboard', module: 'sample-treasury', devOnly: true, description: 'T-dashboard: key figures, trends and a summary with drill-down.' }
    ]
  }]
];
for (const [at, page] of REMOVED) { const same = pages.find(p => p.id === page.id); if (!same) { const ids = ["overview","master-data","samples","settings"]; const next = pages.findIndex(p => ids.indexOf(p.id) > at); pages.splice(next < 0 ? pages.length : next, 0, page); continue; } const kids = same.children ?? (same.children = []); for (const c of page.children ?? []) if (!kids.some(x => x.id === c.id)) kids.push(c); }
const home = pages.find(p => p.type === 'overview'); if (home && !home.module) home.module = 'sample-portfolio'; else if (home?.module !== 'sample-portfolio') { const samples = pages.find(p => p.id === 'samples'); const taken = new Set((samples?.children ?? []).map(c => c.icon)); const icon = (['analytics', 'trends', 'reports'] as const).find(i => !taken.has(i)) ?? 'analytics'; const entry = { id: 'sample-portfolio', title: 'Sample Overview', short: 'Sample Overview', icon, code: 'DEVELOPER', type: 'application' as const, module: 'sample-portfolio', devOnly: true, description: 'The template sample Overview: every dashboard part on sample data.' }; if (samples) (samples.children ?? (samples.children = [])).push(entry); else pages.push(entry); }
const collect = (nodes: CatalogNode[], parents: string[]): typeof applications =>
  nodes.filter(n => !n.devOnly).flatMap(n => (n.type === 'application' ? [{ ...n, href: `/${[...parents, n.id].join('/')}` }] : collect(n.children ?? [], [...parents, n.id])));
applications.splice(0, applications.length, ...collect(pages, []));
