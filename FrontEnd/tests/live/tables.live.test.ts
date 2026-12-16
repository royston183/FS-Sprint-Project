import { describe, expect, it } from 'vitest';
import { loadConfig } from '@core/server/config';
import { moduleService } from '@core/server/module-service';
import { pageSizesOf } from '@/lib/list/types';
import { isTableModule } from '@/modules/registry';
import { SERVER_MODULES, sourceOf } from '@/modules/server-registry';
import { liveSap } from './live';

const live = await liveSap();
const modules = Object.entries(SERVER_MODULES).filter(([, entry]) => {
  const kind = entry.def.kind ?? 'table';
  return (kind === 'table' || kind === 'object') && !entry.reference && sourceOf(entry) === 'sap';
});

describe(`live SAP table and object modules (${live.sap.systemId}, read-only)`, () => {
  if (!live.ready || !modules.length) {
    if (live.ready) console.warn('Live SAP check skipped: no table or object module reads SAP.');
    it.skip('has a SAP account, a reachable relay, and live modules', () => {});
    return;
  }
  for (const [id, entry] of modules) {
    it(`${id} reads from SAP`, async () => {
      const service = moduleService(loadConfig({}), id);
      expect(service.mode).toBe('odata');
      if (entry.def.kind === 'object') {
        const { list } = entry.def;
        const page = await service.query(live.actor, list.entity, { page: 1, pageSize: pageSizesOf(list)[0] });
        expect(Array.isArray(page.rows)).toBe(true);
        console.info(`${id}: ${page.rows.length} rows on the first page`);
        return;
      }
      if (!isTableModule(entry.def)) throw new Error(`Unexpected module kind for ${id}`);
      const tabs = entry.def.tabs;
      expect(tabs.length).toBeGreaterThan(0);
      const view = tabs.some(tab => !tab.large) ? await service.view(live.actor) : undefined;
      for (const tab of tabs) {
        const rows = tab.large && tab.list
          ? (await service.query(live.actor, tab.id, { page: 1, pageSize: pageSizesOf(tab.list)[0] })).rows
          : view?.tables[tab.id];
        expect(Array.isArray(rows), tab.id).toBe(true);
        console.info(`${id}/${tab.id}: ${rows?.length} rows`);
      }
    });
  }
});
