import { describe, expect, it } from 'vitest';
import { DATA_PROVIDERS, isDataProvider } from './data-providers';

describe('isDataProvider', () => {
  it('knows forextester and no real broker', () => {
    expect(DATA_PROVIDERS).toEqual(['forextester']);
    expect(isDataProvider('forextester')).toBe(true);
    expect(isDataProvider('FTMO')).toBe(false);
    expect(isDataProvider('')).toBe(false);
  });
});
