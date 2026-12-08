import { Prisma } from '@prisma/client';
import { db } from '../db/client';
import {
  composeAccountSettings, splitAccountSettings, STRATEGY_DEFAULTS,
  type AccountSettingsValue, type StrategySettingsValue,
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
