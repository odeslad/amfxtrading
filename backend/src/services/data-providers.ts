// Spec 112: brokers that are only a source of candles for Backtest (no terminal, no account).
// Any code that lists brokers from `candles` must leave them out.
export const DATA_PROVIDERS: readonly string[] = ['forextester'];

export const isDataProvider = (broker: string): boolean => DATA_PROVIDERS.includes(broker);
