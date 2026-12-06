import { describe, expect, it } from 'vitest';
import { bundledCatalog } from '@/services/catalog/bundledCatalog';
import { quantityOf, selectedProductCount } from '../model/selection';
import { createBundleStore } from './store';

const catalog = bundledCatalog;
const newStore = () => createBundleStore(catalog, catalog.defaultConfiguration);

describe('bundle store', () => {
  it('tracks every variant quantity independently and preserves them across switches', () => {
    const store = newStore();
    const { increment, setActiveVariant } = store.getState();
    setActiveVariant('wyze-cam-v4', 'black');
    increment('wyze-cam-v4:black');
    increment('wyze-cam-v4:black');
    setActiveVariant('wyze-cam-v4', 'white');

    const config = store.getState().configuration;
    expect(config.activeVariant['wyze-cam-v4']).toBe('white');
    expect(quantityOf(config, 'wyze-cam-v4:white')).toBe(1);
    expect(quantityOf(config, 'wyze-cam-v4:black')).toBe(2);
    // Still one distinct camera product selected from Wyze Cam v4.
    expect(selectedProductCount(catalog, config, 'cameras')).toBe(2);
  });

  it('removes a line at zero and never goes negative', () => {
    const store = newStore();
    const { decrement } = store.getState();
    decrement('wyze-cam-v4:white');
    decrement('wyze-cam-v4:white');
    expect(store.getState().configuration.items).not.toHaveProperty('wyze-cam-v4:white');
    expect(selectedProductCount(catalog, store.getState().configuration, 'cameras')).toBe(1);
  });

  it('limits the subscription to a single optional plan', () => {
    const store = newStore();
    const { increment, decrement } = store.getState();
    increment('cam-unlimited');
    expect(quantityOf(store.getState().configuration, 'cam-unlimited')).toBe(1);
    decrement('cam-unlimited');
    expect(quantityOf(store.getState().configuration, 'cam-unlimited')).toBe(0);
  });

  it('does not notify subscribers for no-op updates', () => {
    const store = newStore();
    let notifications = 0;
    store.subscribe(() => notifications++);
    store.getState().increment('cam-unlimited');
    store.getState().setActiveVariant('wyze-cam-v4', 'white');
    store.getState().decrement('wyze-cam-floodlight-v2:white');
    expect(notifications).toBe(0);
    store.getState().increment('wyze-microsd-256gb');
    expect(notifications).toBe(1);
  });
});
