import { describe, expect, it } from 'vitest';
import { bundledCatalog } from '@/services/catalog/bundledCatalog';
import type { BundleConfiguration } from '@/services/catalog/schema';
import {
  changeLineQuantity,
  configurationsEqual,
  sanitizeConfiguration,
  setActiveVariant,
  setLineQuantity,
} from './configuration';

const catalog = bundledCatalog;
const base: BundleConfiguration = catalog.defaultConfiguration;

describe('setLineQuantity', () => {
  it('sets, clamps to a non-negative integer and removes the key at zero', () => {
    expect(setLineQuantity(catalog, base, 'wyze-cam-v4:black', 3).items['wyze-cam-v4:black']).toBe(
      3,
    );
    expect(
      setLineQuantity(catalog, base, 'wyze-cam-v4:black', 2.7).items['wyze-cam-v4:black'],
    ).toBe(2);
    const removed = setLineQuantity(catalog, base, 'wyze-cam-v4:white', -4);
    expect(removed.items).not.toHaveProperty('wyze-cam-v4:white');
  });

  it('respects maxQuantity (Cam Unlimited is 0 or 1)', () => {
    expect(setLineQuantity(catalog, base, 'cam-unlimited', 5).items['cam-unlimited']).toBe(1);
  });

  it('returns the same object for no-ops and unknown keys', () => {
    expect(setLineQuantity(catalog, base, 'wyze-cam-v4:white', 1)).toBe(base);
    expect(setLineQuantity(catalog, base, 'not-a-product', 2)).toBe(base);
    expect(setLineQuantity(catalog, base, 'wyze-cam-v4:purple', 2)).toBe(base);
    expect(setLineQuantity(catalog, base, 'wyze-cam-v4:white', Number.NaN)).toBe(base);
  });

  it('never mutates its input', () => {
    const snapshot = structuredClone(base);
    changeLineQuantity(catalog, base, 'wyze-cam-v4:white', 1);
    setActiveVariant(catalog, base, 'wyze-cam-v4', 'black');
    expect(base).toEqual(snapshot);
  });
});

describe('changeLineQuantity', () => {
  it('increments from zero and never goes below zero', () => {
    const one = changeLineQuantity(catalog, base, 'wyze-cam-floodlight-v2:black', 1);
    expect(one.items['wyze-cam-floodlight-v2:black']).toBe(1);
    const none = changeLineQuantity(catalog, base, 'wyze-cam-floodlight-v2:black', -1);
    expect(none).toBe(base);
  });
});

describe('setActiveVariant', () => {
  it('switches the active variant without touching quantities', () => {
    const next = setActiveVariant(catalog, base, 'wyze-cam-v4', 'black');
    expect(next.activeVariant['wyze-cam-v4']).toBe('black');
    expect(next.items).toBe(base.items);
  });

  it('ignores unknown products and variants', () => {
    expect(setActiveVariant(catalog, base, 'wyze-cam-v4', 'purple')).toBe(base);
    expect(setActiveVariant(catalog, base, 'wyze-sense-hub', 'white')).toBe(base);
  });
});

describe('sanitizeConfiguration', () => {
  it('drops unknown references and invalid quantities, and clamps to maxQuantity', () => {
    const result = sanitizeConfiguration(catalog, {
      items: {
        'wyze-cam-v4:black': 2,
        'wyze-cam-v4:purple': 1,
        'retired-product': 1,
        'wyze-sense-hub:white': 1,
        'wyze-microsd-256gb': 1.5,
        'wyze-sense-motion-sensor': -1,
        'wyze-duo-cam-doorbell': '3',
        'cam-unlimited': 4,
      },
      activeVariant: { 'wyze-cam-v4': 'black', 'wyze-cam-pan-v3': 'purple', unknown: 'x' },
    });
    expect(result.items).toEqual({ 'wyze-cam-v4:black': 2, 'cam-unlimited': 1 });
    expect(result.activeVariant).toEqual({
      'wyze-cam-v4': 'black',
      'wyze-cam-pan-v3': 'white',
      'wyze-cam-floodlight-v2': 'white',
      'wyze-battery-cam-pro': 'white',
    });
  });

  it('keeps an intentionally empty configuration empty', () => {
    const result = sanitizeConfiguration(catalog, { items: {}, activeVariant: {} });
    expect(result.items).toEqual({});
    expect(result.version).toBe(1);
  });
});

describe('configurationsEqual', () => {
  const cam = catalog.products.find((p) => p.id === 'wyze-cam-v4');
  const [first, second] = cam?.variants ?? [];
  if (!cam || !first || !second) throw new Error('fixture: Wyze Cam v4 with two variants');

  it('compares quantities line by line', () => {
    expect(configurationsEqual(catalog, base, { ...base, items: { ...base.items } })).toBe(true);
    const key = Object.keys(base.items)[0] ?? '';
    const more = changeLineQuantity(catalog, base, key, 1);
    expect(configurationsEqual(catalog, base, more)).toBe(false);
    expect(configurationsEqual(catalog, base, changeLineQuantity(catalog, more, key, -1))).toBe(
      true,
    );
  });

  it('treats an omitted active variant as the first variant', () => {
    const omitted: BundleConfiguration = { ...base, activeVariant: {} };
    expect(
      configurationsEqual(catalog, omitted, { ...omitted, activeVariant: { [cam.id]: first.id } }),
    ).toBe(true);
    expect(
      configurationsEqual(catalog, omitted, { ...omitted, activeVariant: { [cam.id]: second.id } }),
    ).toBe(false);
  });

  it('distinguishes an empty system from the default', () => {
    const empty: BundleConfiguration = { ...base, items: {}, activeVariant: {} };
    expect(configurationsEqual(catalog, empty, base)).toBe(false);
    expect(configurationsEqual(catalog, empty, { ...empty })).toBe(true);
  });
});
