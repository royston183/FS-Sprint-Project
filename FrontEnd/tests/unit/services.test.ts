import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SERVICES } from '@/config/services';

// FS Sprint reads this JSON file (never the TypeScript): it maps each service to a URL on the active SAP system.
const list = JSON.parse(readFileSync('src/config/services.json', 'utf8')) as Record<string, unknown>[];

describe('services.json', () => {
  it('lists each service with a key, title, binding and service root path', () => {
    expect(Array.isArray(list)).toBe(true);
    for (const s of list) {
      expect(Object.keys(s).sort()).toEqual(['binding', 'key', 'path', 'title']);
      expect(s.key).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(typeof s.title === 'string' && s.title.trim() !== '').toBe(true);
      expect(s.binding).toMatch(/^[A-Z][A-Z0-9_]*$/);
      // An OData V4 service root, or an OData V2 service root (read only: the template's writes are V4).
      expect(s.path).toMatch(/^\/sap\/opu\/odata(4)?\/[A-Za-z0-9_/]+\/$/);
    }
    expect(new Set(list.map(s => s.key)).size).toBe(list.length);
  });
  it('is the list the server reads', () => {
    expect(SERVICES).toEqual(list);
  });
});
