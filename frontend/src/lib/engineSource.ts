// Spec 077: the engine's orders carry its magic number (the backend's ENGINE_MAGIC).
export const ENGINE_MAGIC = 770077;

export type TradeSource = '' | 'manual' | 'engine';

export const isEngineMagic = (magic: number | undefined): boolean => magic === ENGINE_MAGIC;

export const matchesSource = (source: string | undefined, magic: number | undefined): boolean =>
  !source || (source === 'engine') === isEngineMagic(magic);
