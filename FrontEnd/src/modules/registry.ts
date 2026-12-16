import type { AnyModuleDef, ModuleDef, ModuleKind } from './types';

// Definitions differ only in their lookup type; the Workbench and planner are generic over it.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- heterogeneous lookup types in one registry
export type AnyModule = ModuleDef<any>;

export const kindOf = (def: AnyModuleDef): ModuleKind => def.kind ?? 'table';
export const isTableModule = (def: AnyModuleDef): def is AnyModule => kindOf(def) === 'table';

/** Module id (catalog `module`) → definition. Register every new application here. */
export const MODULES: Record<string, AnyModuleDef> = {
};
