import { beforeEach, describe, expect, it, vi } from 'vitest';

const io = vi.hoisted(() => ({
  writeCommand: vi.fn(),
  waitForResult: vi.fn(),
  discardStaleResult: vi.fn(),
}));
vi.mock('./command-io', () => io);

import { sendCommand } from './send-command';

beforeEach(() => vi.clearAllMocks());

describe('sendCommand', () => {
  it('resolves with the EA result', async () => {
    io.waitForResult.mockResolvedValue({ kind: 'result', result: { id: 'a', status: 'ok', ticket: 7 } });
    await expect(sendCommand('demo', '/bridge', { id: 'a', action: 'buy' })).resolves.toEqual({ kind: 'result', result: { id: 'a', status: 'ok', ticket: 7 } });
    expect(io.writeCommand).toHaveBeenCalledWith('/bridge', { id: 'a', action: 'buy' });
  });

  it('resolves with the timeout, cancelled or not', async () => {
    const late = Promise.resolve(null);
    io.waitForResult.mockResolvedValue({ kind: 'timeout', cancelled: true, late });
    await expect(sendCommand('demo', '/bridge', { id: 'b' })).resolves.toEqual({ kind: 'timeout', cancelled: true, late });
  });

  it('resolves write_error when command.json cannot be written', async () => {
    io.writeCommand.mockImplementationOnce(() => { throw new Error('locked'); });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await expect(sendCommand('demo', '/bridge', { id: 'c' })).resolves.toEqual({ kind: 'write_error' });
    expect(io.waitForResult).not.toHaveBeenCalled();
  });

  it('runs one command at a time per broker', async () => {
    let finishFirst: (v: unknown) => void = () => {};
    io.waitForResult
      .mockImplementationOnce(() => new Promise(r => { finishFirst = r; }))
      .mockResolvedValueOnce({ kind: 'result', result: { id: 'e', status: 'ok' } });
    const first = sendCommand('ftmo', '/b', { id: 'd' });
    const second = sendCommand('ftmo', '/b', { id: 'e' });
    await new Promise(r => setTimeout(r, 0));
    expect(io.writeCommand).toHaveBeenCalledTimes(1);
    finishFirst({ kind: 'result', result: { id: 'd', status: 'ok' } });
    await first;
    await second;
    expect(io.writeCommand).toHaveBeenCalledTimes(2);
    expect(io.writeCommand.mock.calls[1][1]).toEqual({ id: 'e' });
  });
});
