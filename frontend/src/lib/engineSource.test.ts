import { describe, expect, it } from 'vitest';
import { ENGINE_MAGIC, isEngineMagic, matchesSource } from './engineSource';

describe('engine source', () => {
  it('tells the engine orders apart', () => {
    expect(isEngineMagic(ENGINE_MAGIC)).toBe(true);
    expect(isEngineMagic(0)).toBe(false);
    expect(isEngineMagic(undefined)).toBe(false);
  });

  it('filters by source', () => {
    expect(matchesSource('', 0)).toBe(true);
    expect(matchesSource('engine', ENGINE_MAGIC)).toBe(true);
    expect(matchesSource('engine', 0)).toBe(false);
    expect(matchesSource('manual', 0)).toBe(true);
    expect(matchesSource('manual', ENGINE_MAGIC)).toBe(false);
  });
});
