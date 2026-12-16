import type { DashboardServer } from '@core/server/dashboard-types';
import type { AnyModuleDef, ModuleSeed, ODataContract } from './types';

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
export const SERVER_MODULES: Record<string, ModuleData> = {
};
