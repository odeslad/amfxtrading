import { Prisma } from '@prisma/client';
import { db } from '../db/client';
import {
  composeAccountSettings, pairsOf, stopPlacementOf, STRATEGY_DEFAULTS,
  type AccountSettingsValue, type ExecutionSettings, type StrategySettingsValue,
} from './account-settings';
import { CROSSES, DAY_TRADING, SWING } from './catalog';
import { periodsOf } from '../watchlist/periods';

// Spec 092: strategy settings, variants and the engine accounts that point to them.

export const SWING_DEFAULTS: StrategySettingsValue = { ...STRATEGY_DEFAULTS, h1Fast: 20, h1Slow: 50 };

// Spec 099: the swing settings row and a default variant with every cross, when missing.
export async function ensureSwing(): Promise<void> {
  await db.strategySettings.upsert({ where: { strategy: SWING }, create: { strategy: SWING, ...SWING_DEFAULTS }, update: {} });
  if ((await db.strategyVariant.count({ where: { strategy: SWING } })) === 0) {
    await db.strategyVariant.create({ data: { strategy: SWING, name: 'Default', fromHour: 0, pairs: CROSSES } });
  }
}

export async function getStrategySettings(strategy: string): Promise<StrategySettingsValue> {
  const row = await db.strategySettings.findUnique({ where: { strategy } });
  if (!row) return STRATEGY_DEFAULTS;
  return {
    pauseFrom: row.pauseFrom, pauseTo: row.pauseTo, spreadRatio: row.spreadRatio, spreadWindow: row.spreadWindow,
    tpWithStrong: row.tpWithStrong, tpWithNormal: row.tpWithNormal, tpCounterNormal: row.tpCounterNormal, tpCounterStrong: row.tpCounterStrong,
    ...periodsOf(row),
    stopPlacement: stopPlacementOf(row.stopPlacement),
    emaGapMin: row.emaGapMin,
    emaGapMax: row.emaGapMax,
  };
}

export async function getAccountsSettings(brokers: string[]): Promise<Map<string, AccountSettingsValue>> {
  const [rows, strategy] = await Promise.all([
    db.engineAccountSettings.findMany({ where: { broker: { in: brokers } }, include: { variant: true } }),
    getStrategySettings(DAY_TRADING),
  ]);
  const byBroker = new Map(rows.map(row => [row.broker, row]));
  return new Map(brokers.map(broker => {
    const row = byBroker.get(broker);
    return [broker, composeAccountSettings(row ?? null, row?.variant ?? null, strategy)];
  }));
}

export async function getAccountSettings(broker: string): Promise<AccountSettingsValue> {
  return (await getAccountsSettings([broker])).get(broker)!;
}

export interface VariantRow {
  id: number;
  name: string;
  fromHour: number;
  pairs: string[];
  accounts: string[];
}

export interface VariantInput {
  name: string;
  fromHour: number;
  pairs: string[];
}

export async function listVariants(strategy: string): Promise<VariantRow[]> {
  const rows = await db.strategyVariant.findMany({
    where: { strategy },
    include: { accounts: { select: { broker: true } } },
    orderBy: { name: 'asc' },
  });
  return rows.map(r => ({
    id: r.id, name: r.name, fromHour: r.fromHour,
    pairs: pairsOf(r.pairs),
    accounts: r.accounts.map(a => a.broker).sort((a, b) => a.localeCompare(b)),
  }));
}

export async function saveStrategySettings(strategy: string, value: StrategySettingsValue): Promise<void> {
  await db.strategySettings.upsert({ where: { strategy }, create: { strategy, ...value }, update: value });
}

const isUniqueViolation = (err: unknown): boolean =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';

// Returns null when the name is already taken in the strategy.
export async function createVariant(strategy: string, input: VariantInput): Promise<number | null> {
  try {
    const row = await db.strategyVariant.create({ data: { strategy, ...input } });
    return row.id;
  } catch (err) {
    if (isUniqueViolation(err)) return null;
    throw err;
  }
}

export type VariantChange = 'ok' | 'missing' | 'taken';

export async function updateVariant(strategy: string, id: number, input: VariantInput): Promise<VariantChange> {
  const found = await db.strategyVariant.findFirst({ where: { id, strategy } });
  if (!found) return 'missing';
  try {
    await db.strategyVariant.update({ where: { id }, data: input });
    return 'ok';
  } catch (err) {
    if (isUniqueViolation(err)) return 'taken';
    throw err;
  }
}

export type VariantRemoval = 'ok' | 'missing' | 'in use';

export async function deleteVariant(strategy: string, id: number): Promise<VariantRemoval> {
  const found = await db.strategyVariant.findFirst({ where: { id, strategy }, include: { accounts: { select: { broker: true } } } });
  if (!found) return 'missing';
  if (found.accounts.length > 0) return 'in use';
  await db.strategyVariant.delete({ where: { id } });
  return 'ok';
}

// The strategy a variant belongs to, null when there is no such variant.
export async function variantStrategy(id: number): Promise<string | null> {
  return (await db.strategyVariant.findUnique({ where: { id }, select: { strategy: true } }))?.strategy ?? null;
}

export async function saveAccountExecution(broker: string, execution: ExecutionSettings & { variantId: number }): Promise<void> {
  await db.engineAccountSettings.upsert({ where: { broker }, create: { broker, ...execution }, update: execution });
}
