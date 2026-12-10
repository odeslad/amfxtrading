import { beforeEach, describe, expect, it } from 'vitest';
import { notePipe, noteWsDrop, resetLoadMeter, takeMinute } from './load-meter';

const T = 1_000_000;

beforeEach(() => resetLoadMeter());

describe('load meter (spec 101)', () => {
  it('counts each broker\'s pipe messages by kind and its longest gap', () => {
    notePipe('demo', 'ticks', T);
    notePipe('demo', 'ticks', T + 100);
    notePipe('demo', 'positions', T + 2_600);
    notePipe('demo', 'account', T + 2_700);
    expect(takeMinute(T + 3_000).pipes).toEqual([{ broker: 'demo', ticks: 2, positions: 1, account: 1, maxGapS: 2.5 }]);
  });

  it('counts from zero after each minute, the gap carried across it', () => {
    notePipe('demo', 'ticks', T);
    takeMinute(T + 100);
    notePipe('demo', 'ticks', T + 4_100);
    expect(takeMinute(T + 4_200).pipes[0]).toMatchObject({ ticks: 1, maxGapS: 4.1 });
  });

  it('reports a broker that sent nothing all minute with its silence so far', () => {
    notePipe('darwinex', 'ticks', T);
    takeMinute(T + 1_000);
    expect(takeMinute(T + 61_000).pipes).toEqual([{ broker: 'darwinex', ticks: 0, positions: 0, account: 0, maxGapS: 61 }]);
  });

  it('counts the WebSocket drops and cuts, then from zero', () => {
    noteWsDrop('skip');
    noteWsDrop('skip');
    noteWsDrop('cut');
    expect(takeMinute(T)).toMatchObject({ wsSkipped: 2, wsCut: 1 });
    expect(takeMinute(T)).toMatchObject({ wsSkipped: 0, wsCut: 0 });
  });
});
