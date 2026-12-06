import { afterEach, describe, expect, it, vi } from 'vitest';
import { prefersReducedMotion, scrollBehavior } from './motion';

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: reduce && query.includes('reduce'), media: query })),
  );
}

describe('motion preferences', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('scrolls smoothly unless reduced motion is requested', () => {
    mockReducedMotion(false);
    expect(prefersReducedMotion()).toBe(false);
    expect(scrollBehavior()).toBe('smooth');

    mockReducedMotion(true);
    expect(prefersReducedMotion()).toBe(true);
    expect(scrollBehavior()).toBe('auto');
  });

  it('treats a missing matchMedia as reduced motion', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(scrollBehavior()).toBe('auto');
  });
});
