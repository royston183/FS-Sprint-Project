// The central registry of FX Structure: every section and every screen is listed here once. The sidebar, the home
// tiles, the search, the route guard and the catalogue read this file; nothing else lists screens.
// To add a screen: add one entry to FX_APPS and one screen component (docs/fx-adding-a-screen.md).
import type { IconName } from '@/config/catalog';

export type FxRole = 'front-office' | 'mid-office' | 'back-office';
export type FxSectionId = FxRole | 'reporting';

export interface FxSection {
  id: FxSectionId;
  title: string;
  description: string;
  icon: IconName;
  /** Heading of its tiles on the home page. */
  tilesLabel: string;
}

export interface FxApp {
  /** Screen ID, e.g. FO001. */
  id: string;
  name: string;
  section: FxSectionId;
  description: string;
  icon: IconName;
  /** URL path: /<section id>/<screen slug>. */
  route: string;
  /** Roles that may open it. */
  roles: readonly FxRole[];
  /** Position inside its section (1-based). */
  sequence: number;
  /** An inactive screen is hidden everywhere and its route is refused. */
  active: boolean;
}

export const FX_ROLES: readonly { id: FxRole; title: string }[] = [
  { id: 'front-office', title: 'Front Office' },
  { id: 'mid-office', title: 'Mid Office' },
  { id: 'back-office', title: 'Back Office' }
];

/** In sidebar and home order: the three offices, then the common Reporting section. */
export const FX_SECTIONS: readonly FxSection[] = [
  { id: 'front-office', title: 'Front Office', icon: 'customers', tilesLabel: 'Operational applications', description: 'Raise, approve and confirm business unit hedge requests.' },
  { id: 'mid-office', title: 'Mid Office', icon: 'integrations', tilesLabel: 'Operational applications', description: 'Coordinate trade execution, deal verification, confirmations and settlements.' },
  { id: 'back-office', title: 'Back Office', icon: 'accounting', tilesLabel: 'Operational applications', description: 'Create deals, settle with banks, correct entries, value and pay.' },
  { id: 'reporting', title: 'Reporting', icon: 'reports', tilesLabel: 'Reporting applications', description: 'Positions, hedge requests and settlements across the offices.' }
];

const ALL_ROLES: readonly FxRole[] = FX_ROLES.map(r => r.id);

function define(id: string, section: FxSectionId, slug: string, sequence: number, name: string, icon: IconName, description: string): FxApp {
  return { id, name, section, description, icon, route: `/${section}/${slug}`, roles: section === 'reporting' ? ALL_ROLES : [section], sequence, active: true };
}

export const FX_APPS: readonly FxApp[] = [
  define('FO001', 'front-office', 'bu-request', 1, 'BU Request Screen', 'entries', 'Raise a business unit hedge request for a foreign exchange exposure.'),
  define('FO002', 'front-office', 'deal-approver', 2, 'Deal Approver', 'approvals', 'Review business unit hedge requests and approve or reject them.'),
  define('FO003', 'front-office', 'bu-request-confirmation', 3, 'BU Request Confirmation', 'verified', 'Confirm a business unit hedge request once its deal is done.'),

  define('MO001', 'mid-office', 'send-request-360t', 1, 'Send Request to 360T', 'upload', 'Send approved hedge requests to 360T for trade execution.'),
  define('MO002', 'mid-office', 'forward-deal-confirmation', 2, 'Forward Deal Confirmation', 'deals', 'Review and confirm foreign exchange forward deals.'),
  define('MO003', 'mid-office', 'termination-confirmation', 3, 'Termination Confirmation', 'documents', 'Confirm the termination of forward deals.'),
  define('MO004', 'mid-office', 'mo-monitor', 4, 'MO Monitor', 'dashboard', 'Follow requests and deals through the mid office.'),
  define('MO005', 'mid-office', 'forward-settlement', 5, 'Forward Settlement', 'schedule', 'Prepare the settlement of forward deals on their due date.'),
  define('MO006', 'mid-office', 'forward-settlement-confirmation', 6, 'Forward Settlement Confirmation', 'verified', 'Confirm the settlement of forward deals.'),

  define('BO001', 'back-office', 'bank-settlement', 1, 'Bank Settlement', 'counterparties', 'Record the settlement of forward deals with the bank.'),
  define('BO002', 'back-office', 'deal-creation', 2, 'Deal Creation', 'drawdowns', 'Create the confirmed foreign exchange deals in the treasury system.'),
  define('BO003', 'back-office', 'forward-error-correction', 3, 'Forward Error Correction', 'journal', 'Correct forward deals that were booked with errors.'),
  define('BO004', 'back-office', 'termination', 4, 'Termination', 'collateral', 'Terminate forward deals before their maturity.'),
  define('BO005', 'back-office', 'mtm', 5, 'MTM', 'trends', 'Review the mark-to-market valuation of open forward deals.'),
  define('BO006', 'back-office', 'payment-monitor', 6, 'Payment Monitor', 'payments', 'Track the payments raised for settled forward deals.'),

  define('RP001', 'reporting', 'open-forwards', 1, 'Open Forwards', 'cashflow', 'See the forward deals that are still open.'),
  define('RP002', 'reporting', 'open-hedge-requests', 2, 'Open Hedge Requests', 'collections', 'See the hedge requests that are still open.'),
  define('RP003', 'reporting', 'forward-dashboard', 3, 'Forward Dashboard', 'dashboard', 'Forward deals across the offices at a glance.'),
  define('RP004', 'reporting', 'bankwise-settlement', 4, 'Bankwise Settlement', 'database', 'Settlements grouped by bank.'),
  define('RP005', 'reporting', 'nop', 5, 'NOP (Net Open Position)', 'analytics', 'The net open position by currency.'),
  define('RP006', 'reporting', 'front-office-dashboard', 6, 'Front Office Dashboard', 'treasury', 'Hedge requests and approvals at a glance for the front office.')
];

/** The last part of a screen's route: its catalogue id inside its section. */
export const slugOf = (app: FxApp): string => app.route.split('/').pop()!;
/** The key of a screen's component in the custom pages registry (src/pages/registry.ts). */
export const pageKeyOf = (app: FxApp): string => `fx-${app.id.toLowerCase()}`;

export const sectionById =(id: string): FxSection | undefined => FX_SECTIONS.find(s => s.id === id);
export const appById = (id: string): FxApp | undefined => FX_APPS.find(a => a.id === id);
export const roleTitle = (role: FxRole): string => FX_ROLES.find(r => r.id === role)!.title;
export const isRole = (value: unknown): value is FxRole => FX_ROLES.some(r => r.id === value);

/** The one rule behind the sidebar, the tiles, the search and the route guard. */
export const canOpen = (role: FxRole | null | undefined, app: FxApp): boolean => Boolean(role) && app.active && app.roles.includes(role!);

/** The screens a role may open, in sidebar order, optionally of one section. */
export function appsFor(role: FxRole | null | undefined, section?: FxSectionId): FxApp[] {
  return FX_APPS.filter(a => canOpen(role, a) && (!section || a.section === section))
    .sort((a, b) => FX_SECTIONS.findIndex(s => s.id === a.section) - FX_SECTIONS.findIndex(s => s.id === b.section) || a.sequence - b.sequence);
}

/** The sections a role sees: its own office and Reporting. */
export const sectionsFor = (role: FxRole | null | undefined): FxSection[] => FX_SECTIONS.filter(s => appsFor(role, s.id).length > 0);

/** The screen at a URL path (ignoring a trailing slash), or undefined. */
export const appByRoute = (path: string): FxApp | undefined => FX_APPS.find(a => a.route === path.replace(/\/+$/, ''));
