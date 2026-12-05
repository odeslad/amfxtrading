import { db } from '../db/client';
import { BadRequest } from '../middleware/errors';
import { bodyRecord, nonEmptyString } from '../middleware/parse';

// Spec 076: the stored signals of a range of closed days, and the saved stats configs.

const DAY_MS = 86_400_000;
const MAX_RANGE_DAYS = 366;
const NAME_MAX = 40;
const MAX_CONFIGS = 20;
export const STATS_TARGETS = [0, 1, 1.5, 2, 3, 4, 5];

export interface StatsQuery {
  from: number;
  to: number;
  broker: string | null;
}

export interface StatsConfigInput {
  id?: number;
  name: string;
  broker: string | null;
  fromHour: number;
  target: number;
  rangeDays: number;
}

export function parseStatsQuery(query: Record<string, unknown>, parseDay: (day: unknown) => number | null): StatsQuery {
  const from = parseDay(query.from);
  const to = parseDay(query.to);
  if (from === null || to === null) throw new BadRequest('from and to (YYYY-MM-DD) are required');
  if (from > to) throw new BadRequest('from must not be after to');
  if ((to - from) / DAY_MS >= MAX_RANGE_DAYS) throw new BadRequest(`the range must be under ${MAX_RANGE_DAYS} days`);
  const { broker } = query;
  if (broker !== undefined && (typeof broker !== 'string' || !broker)) throw new BadRequest('broker must be a single value');
  return { from, to, broker: broker ?? null };
}

const isoDay = (date: Date): string => date.toISOString().slice(0, 10);

export async function getStats({ from, to, broker }: StatsQuery) {
  const range = { gte: new Date(from), lte: new Date(to) };
  const [days, signals] = await Promise.all([
    db.watchlistDay.findMany({ where: { day: range }, select: { day: true }, orderBy: { day: 'asc' } }),
    db.watchlistDaySignal.findMany({
      where: { day: range, ...(broker ? { broker } : {}) },
      select: { day: true, broker: true, symbol: true, crossAt: true, r: true, mfeR: true, riskPips: true },
      orderBy: [{ day: 'asc' }, { crossAt: 'asc' }],
    }),
  ]);
  return {
    days: days.map(d => isoDay(d.day)),
    signals: signals.map(s => ({ ...s, day: isoDay(s.day), crossAt: s.crossAt.toISOString() })),
  };
}

function intIn(value: unknown, key: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) throw new BadRequest(`${key} must be an integer from ${min} to ${max}`);
  return value;
}

export function parseConfigs(value: unknown, brokers: readonly string[]): StatsConfigInput[] {
  if (!Array.isArray(value)) throw new BadRequest('configs must be an array');
  if (value.length > MAX_CONFIGS) throw new BadRequest(`at most ${MAX_CONFIGS} configs`);
  const names = new Set<string>();
  return value.map((raw, i) => {
    const config = bodyRecord(raw);
    const key = `configs[${i}]`;
    const name = nonEmptyString(config['name'], `${key}.name`).trim();
    if (name.length === 0 || name.length > NAME_MAX) throw new BadRequest(`${key}.name must have 1 to ${NAME_MAX} characters`);
    if (names.has(name.toLowerCase())) throw new BadRequest(`${key}.name is repeated`);
    names.add(name.toLowerCase());
    const id = config['id'];
    if (id !== undefined && (typeof id !== 'number' || !Number.isInteger(id) || id < 1)) throw new BadRequest(`${key}.id must be a positive integer`);
    const broker = config['broker'] ?? null;
    if (broker !== null && (typeof broker !== 'string' || !brokers.includes(broker))) throw new BadRequest(`${key}.broker is not a known broker`);
    const target = config['target'];
    if (typeof target !== 'number' || !STATS_TARGETS.includes(target)) throw new BadRequest(`${key}.target must be one of ${STATS_TARGETS.join(', ')}`);
    return {
      ...(id !== undefined ? { id } : {}),
      name,
      broker,
      fromHour: intIn(config['fromHour'], `${key}.fromHour`, 0, 23),
      target,
      rangeDays: intIn(config['rangeDays'], `${key}.rangeDays`, 1, MAX_RANGE_DAYS),
    };
  });
}

const configColumns = { id: true, name: true, broker: true, fromHour: true, target: true, rangeDays: true } as const;

export const listConfigs = (userId: number) =>
  db.watchlistStatsConfig.findMany({ where: { userId }, orderBy: [{ position: 'asc' }, { id: 'asc' }], select: configColumns });

// Saved as a whole list (autosave): rows not sent are deleted.
export async function replaceConfigs(userId: number, configs: StatsConfigInput[]): Promise<void> {
  const keepIds = configs.flatMap(c => (c.id === undefined ? [] : [c.id]));
  await db.$transaction(async (tx) => {
    const owned = await tx.watchlistStatsConfig.findMany({ where: { userId }, select: { id: true } });
    const ownedIds = new Set(owned.map(o => o.id));
    if (keepIds.some(id => !ownedIds.has(id))) throw new BadRequest('configs contain an id that is not yours');
    await tx.watchlistStatsConfig.deleteMany({ where: { userId, id: { notIn: keepIds } } });
    // Names are unique per user: free them first so a swap of two names does not collide.
    for (const id of keepIds) await tx.watchlistStatsConfig.update({ where: { id }, data: { name: `__renaming_${id}` } });
    for (const [position, { id, ...columns }] of configs.entries()) {
      if (id !== undefined) await tx.watchlistStatsConfig.update({ where: { id }, data: { ...columns, position } });
      else await tx.watchlistStatsConfig.create({ data: { userId, ...columns, position } });
    }
  });
}
