import { describe, expect, it } from 'vitest';
import { parsePinnedAccounts, toggledPins } from './pinnedAccounts';

describe('parsePinnedAccounts', () => {
  it('reads a stored list of brokers', () => {
    expect(parsePinnedAccounts('["darwinex","demo"]')).toEqual(['darwinex', 'demo']);
  });

  it('gives an empty list for nothing, bad JSON or a non-list', () => {
    expect(parsePinnedAccounts(null)).toEqual([]);
    expect(parsePinnedAccounts('{')).toEqual([]);
    expect(parsePinnedAccounts('{"a":1}')).toEqual([]);
  });

  it('drops entries that are not names', () => {
    expect(parsePinnedAccounts('["demo",3,null]')).toEqual(['demo']);
  });
});

describe('toggledPins', () => {
  it('adds a broker at the end, keeping the pin order', () => {
    expect(toggledPins(['demo'], 'darwinex')).toEqual(['demo', 'darwinex']);
  });

  it('removes a pinned broker', () => {
    expect(toggledPins(['demo', 'darwinex'], 'demo')).toEqual(['darwinex']);
  });
});
