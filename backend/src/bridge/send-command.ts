import path from 'path';
import { writeCommand, waitForResult, discardStaleResult, type CommandResult } from './command-io';

// One command at a time per broker (a single command.json): the trader's orders and the
// engine's (spec 077) share this queue.

export type SendOutcome =
  | { kind: 'result'; result: CommandResult }
  | { kind: 'write_error' }
  | { kind: 'timeout'; cancelled: boolean; late: Promise<CommandResult | null> };

const brokerQueues = new Map<string, Promise<void>>();

export function sendCommand(broker: string, bridgePath: string, command: { id: string } & Record<string, unknown>): Promise<SendOutcome> {
  return new Promise<SendOutcome>(resolve => {
    const task = async (): Promise<void> => {
      discardStaleResult(path.join(bridgePath, 'result.json'), msg => console.warn(`[CMD:${broker}] ${msg}`));
      try {
        writeCommand(bridgePath, command);
      } catch (err) {
        console.error(`[CMD:${broker}] Failed to write command.json`, err);
        resolve({ kind: 'write_error' });
        return;
      }
      const outcome = await waitForResult({ bridgePath, id: command.id });
      resolve(outcome);
    };
    const prev = brokerQueues.get(broker) ?? Promise.resolve();
    const next = prev.then(task).catch(() => resolve({ kind: 'write_error' }));
    brokerQueues.set(broker, next);
  });
}
