import type { DashboardServer } from '@core/server/dashboard-types';
import type { AnyModuleDef, ModuleSeed, ODataContract } from './types';
import { MODULES } from './registry';
import { contract as mo001Contract } from './mo001/contract';
import { mo001Seed } from './mo001/seed';
import { contract as mo002Contract } from './mo002/contract';
import { mo002Seed } from './mo002/seed';
import { contract as mo003Contract } from './mo003/contract';
import { mo003Seed } from './mo003/seed';
import { contract as mo004Contract } from './mo004/contract';
import { mo004Seed } from './mo004/seed';
import { contract as mo005Contract } from './mo005/contract';
import { mo005Seed } from './mo005/seed';
import { contract as mo006Contract } from './mo006/contract';
import { mo006Seed } from './mo006/seed';

/** Where a module's data lives: inside SAP (`sap`, through its OData service) or the application's own data (`app`). */
export type DataSource = 'sap' | 'app';

export interface ModuleData {
  def: AnyModuleDef;
  /** Every module has one, except a report over another module (`source`), which reads that module's. */
  contract?: ODataContract;
  /** Every module has one, except a report over another module (`source`). */
  seed?: ModuleSeed | (() => ModuleSeed);
  /** Dashboard modules: their server part (section loaders). */
  dashboard?: DashboardServer;
  /**
   * Where its data lives; absent while the module still runs on the sample data in `seed` (kept in memory). A report over
   * another module (`def.source`) leaves it out: its data source is that module's (see sourceOf; a value here is ignored).
   */
  source?: DataSource;
  /**
   * A template example registered back only for the template's own tests (FS Sprint moves the examples of a new application
   * to FrontEnd/tests/support/reference/): never one of the application's modules, so never in its generated schema.
   */
  reference?: true;
}

/**
 * Where a module's data lives, as every reader of a source asks it: its own `source`, or for a report over another
 * module (`def.source`) that module's source, so the report always runs and reads where that data lives.
 */
export function sourceOf(entry: ModuleData): DataSource | undefined {
  const from = entry.def.kind === 'report' ? entry.def.source?.module : undefined;
  if (!from) return entry.source;
  return Object.hasOwn(SERVER_MODULES, from) ? SERVER_MODULES[from].source : undefined;
}

/** The data parts of each module: its source, its OData contract and its sample data. */
// The Mid Office screens run on sample data (no `source`) until their OData service exists (APPLICATION.md Open question 2).
export const SERVER_MODULES: Record<string, ModuleData> = {
  mo001: { def: MODULES.mo001, contract: mo001Contract, seed: mo001Seed },
  mo002: { def: MODULES.mo002, contract: mo002Contract, seed: mo002Seed },
  mo003: { def: MODULES.mo003, contract: mo003Contract, seed: mo003Seed },
  mo004: { def: MODULES.mo004, contract: mo004Contract, seed: mo004Seed },
  mo005: { def: MODULES.mo005, contract: mo005Contract, seed: mo005Seed },
  mo006: { def: MODULES.mo006, contract: mo006Contract, seed: mo006Seed }
};
