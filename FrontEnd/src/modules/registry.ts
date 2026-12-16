import type { AnyModuleDef, ModuleDef, ModuleKind } from './types';
import { mo001 } from './mo001/definition';
import { mo002 } from './mo002/definition';
import { mo003 } from './mo003/definition';
import { mo004 } from './mo004/definition';
import { mo005 } from './mo005/definition';
import { mo006 } from './mo006/definition';

// Definitions differ only in their lookup type; the Workbench and planner are generic over it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- heterogeneous lookup types in one registry
export type AnyModule = ModuleDef<any>;

export const kindOf = (def: AnyModuleDef): ModuleKind => def.kind ?? 'table';
export const isTableModule = (def: AnyModuleDef): def is AnyModule => kindOf(def) === 'table';

/** Module id (catalog `module`) → definition. Register every new application here. */
export const MODULES: Record<string, AnyModuleDef> = {
  mo001, mo002, mo003, mo004, mo005, mo006
};
