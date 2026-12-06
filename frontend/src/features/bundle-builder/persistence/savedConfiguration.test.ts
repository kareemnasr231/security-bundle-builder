import { describe, expect, it, vi } from 'vitest';
import { bundledCatalog } from '@/services/catalog/bundledCatalog';
import type { BundleConfiguration } from '@/services/catalog/schema';
import { loadSavedConfiguration, saveConfiguration, STORAGE_KEY } from './savedConfiguration';

const catalog = bundledCatalog;

const configuration: BundleConfiguration = {
  version: 1,
  items: { 'wyze-cam-v4:black': 2, 'wyze-cam-v4:white': 1, 'cam-unlimited': 1 },
  activeVariant: {
    'wyze-cam-v4': 'black',
    'wyze-cam-pan-v3': 'black',
    'wyze-cam-floodlight-v2': 'white',
    'wyze-battery-cam-pro': 'white',
  },
};

describe('saved configuration', () => {
  it('round-trips quantities and active variants exactly', () => {
    expect(saveConfiguration(configuration)).toEqual({ ok: true });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '')).toEqual(configuration);
    expect(loadSavedConfiguration(catalog)).toEqual(configuration);
  });

  it('restores a saved empty configuration as empty', () => {
    saveConfiguration({ ...configuration, items: {} });
    expect(loadSavedConfiguration(catalog)?.items).toEqual({});
  });

  it('returns null when nothing is saved', () => {
    expect(loadSavedConfiguration(catalog)).toBeNull();
  });

  it.each([
    ['corrupted JSON', '{"version":1,'],
    ['an outdated version', JSON.stringify({ ...configuration, version: 0 })],
    ['a newer version', JSON.stringify({ ...configuration, version: 2 })],
    ['the wrong shape', JSON.stringify({ version: 1, items: [] })],
    ['a non-object', JSON.stringify('hello')],
  ])('ignores %s', (_label, value) => {
    localStorage.setItem(STORAGE_KEY, value);
    expect(loadSavedConfiguration(catalog)).toBeNull();
  });

  it('removes unknown products and variants but keeps the rest', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        items: { 'wyze-cam-v4:white': 2, 'discontinued-cam': 1, 'wyze-cam-v4:gold': 1 },
        activeVariant: { 'wyze-cam-v4': 'gold', 'discontinued-cam': 'white' },
      }),
    );
    const restored = loadSavedConfiguration(catalog);
    expect(restored?.items).toEqual({ 'wyze-cam-v4:white': 2 });
    expect(restored?.activeVariant['wyze-cam-v4']).toBe('white');
    expect(restored?.activeVariant).not.toHaveProperty('discontinued-cam');
  });

  it('reports storage failures instead of throwing', () => {
    const failing = {
      setItem: vi.fn(() => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      }),
      getItem: vi.fn(() => {
        throw new DOMException('Denied', 'SecurityError');
      }),
    } as unknown as Storage;
    expect(saveConfiguration(configuration, failing).ok).toBe(false);
    expect(saveConfiguration(configuration, null).ok).toBe(false);
    expect(loadSavedConfiguration(catalog, failing)).toBeNull();
    expect(loadSavedConfiguration(catalog, null)).toBeNull();
  });
});
