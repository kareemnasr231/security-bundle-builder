import { describe, expect, it } from 'vitest';
import { parseLineKey, toLineKey } from './lineKey';

describe('line keys', () => {
  it('uses the bare product id for products without variants', () => {
    expect(toLineKey('wyze-sense-hub')).toBe('wyze-sense-hub');
  });

  it('joins product and variant ids', () => {
    expect(toLineKey('wyze-cam-v4', 'white')).toBe('wyze-cam-v4:white');
  });

  it('round-trips through parseLineKey', () => {
    expect(parseLineKey(toLineKey('wyze-cam-v4', 'black'))).toEqual({
      productId: 'wyze-cam-v4',
      variantId: 'black',
    });
    expect(parseLineKey('wyze-sense-hub')).toEqual({
      productId: 'wyze-sense-hub',
      variantId: undefined,
    });
  });

  it.each(['', 'a:b:c', 'Upper', 'wyze-cam-v4:', ':white', 'bad id'])(
    'rejects malformed key %j',
    (key) => {
      expect(parseLineKey(key)).toBeNull();
    },
  );
});
