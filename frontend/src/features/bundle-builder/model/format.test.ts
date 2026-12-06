import { describe, expect, it } from 'vitest';
import { formatCents, formatLinePrice, formatPrice } from './format';

describe('formatCents', () => {
  it('formats integer cents as US dollars', () => {
    expect(formatCents(2798)).toBe('$27.98');
    expect(formatCents(0)).toBe('$0.00');
    expect(formatCents(20987)).toBe('$209.87');
    expect(formatCents(123456)).toBe('$1,234.56');
  });
});

describe('formatPrice', () => {
  it('appends the recurring interval suffix', () => {
    expect(formatPrice(999)).toBe('$9.99');
    expect(formatPrice(999, 'month')).toBe('$9.99/mo');
    expect(formatPrice(9999, 'year')).toBe('$99.99/yr');
  });
});

describe('formatLinePrice', () => {
  it('shows FREE when nothing is charged, otherwise the price', () => {
    expect(formatLinePrice(0)).toBe('FREE');
    expect(formatLinePrice(5998)).toBe('$59.98');
    expect(formatLinePrice(999, 'month')).toBe('$9.99/mo');
  });
});
