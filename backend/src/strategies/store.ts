import { Prisma } from '@prisma/client';
import { db } from '../db/client';
import {
  composeAccountSettings, splitAccountSettings, STRATEGY_DEFAULTS,
  type AccountSettingsValue, type ExecutionSettings, type StrategySettingsValue,
} from './account-settings';
import { DAY_TRADING } from './catalog';

// Spec 092: strategy settings, variants and the engine accounts that point to them.

export async function getStrategySettings(strategy: string): Promise<StrategySettingsValue> {
  const row = await db.strategySettings.findUnique({ where: { strategy } });
  if (!row) return STRATEGY_DEFAULTS;
  return { pauseFrom: row.pauseFrom, pauseTo: row.pauseTo, spreadRatio: row.spreadRatio, spreadWindow: row.spreadWindow };
}

export async function getAccountsSettings(brokers: string[]): Promise<Map<string, AccountSettingsValue>> {
  const [rows, strategy] = await Promise.all([
    db.engineAccountSettings.findMany({ where: { broker: { in: brokers } }, include: { variant: true } }),
    getStrategySettings(DAY_TRADING),
  ]);
  const byBroker = new Map(rows.map(row => [row.broker, row]));
  return new Map(brokers.map(broker => {
    const row = byBroker.get(broker);
    return [broker, composeAccountSettings(broker, row ?? null, row?.variant ?? null, strategy)];
  }));
}

export async function getAccountSettings(broker: string): Promise<AccountSettingsValue> {
  return (await getAccountsSettings([broker])).get(broker)!;
}

// The old per-account save (spec 082), kept until the Desk moves to strategies (spec 094).
export async function saveAccountSettings(broker: string, value: AccountSettingsValue): Promise<void> {
  await db.$transaction(async (tx) => {
    const account = await tx.engineAccountSettings.findUnique({ where: { broker }, include: { variant: true } });
    const parts = splitAccountSettings(broker, value, account?.variant?.pairsOff);
    const variantData = { fromHour: parts.variant.fromHour, target: parts.variant.target, pairsOff: parts.variant.pairsOff as Prisma.InputJsonValue };
    const variantId = account?.variant
      ? (await tx.strategyVariant.update({ where: { id: account.variant.id }, data: variantData })).id
      : (await tx.strategyVariant.upsert({
        where: { strategy_name: { strategy: DAY_TRADING, name: broker } },
        create: { strategy: DAY_TRADING, name: broker, ...variantData },
        update: variantData,
      })).id;
    await tx.engineAccountSettings.upsert({
      where: { broker },
      create: { broker, ...parts.execution, variantId },
      update: { ...parts.execution, variantId },
    });
    await tx.strategySettings.upsert({
      where: { strategy: DAY_TRADING },
      create: { strategy: DAY_TRADING, ...parts.strategy },
      update: parts.strategy,
    });
  });
}

export interface VariantRow {
  id: number;
  name: string;
  fromHour: number;
  target: number;
  pairsOff: Record<string, string[]>;
  accounts: string[];
}

export interface VariantInput {
  name: string;
  fromHour: number;
  target: number;
  pairsOff: Record<string, string[]>;
}

export async function listVariants(strategy: string): Promise<VariantRow[]> {
  const rows = await db.strategyVariant.findMany({
    where: { strategy },
    include: { accounts: { select: { broker: true } } },
    orderBy: { name: 'asc' },
  });
  return rows.map(r => ({
    id: r.id, name: r.name, fromHour: r.fromHour, target: r.target,
    pairsOff: (typeof r.pairsOff === 'object' && r.pairsOff !== null ? r.pairsOff : {}) as Record<string, string[]>,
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
    const row = await db.strategyVariant.create({ data: { strategy, ...input, pairsOff: input.pairsOff as Prisma.InputJsonValue } });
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
    await db.strategyVariant.update({ where: { id }, data: { ...input, pairsOff: input.pairsOff as Prisma.InputJsonValue } });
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

export async function variantExists(id: number): Promise<boolean> {
  return (await db.strategyVariant.count({ where: { id } })) > 0;
}

export async function saveAccountExecution(broker: string, execution: ExecutionSettings & { variantId: number }): Promise<void> {
  await db.engineAccountSettings.upsert({ where: { broker }, create: { broker, ...execution }, update: execution });
}
