// Spec 080: the values each tunable rule may take, as the backend checks them. Pause hours in minutes of the Madrid clock.

const quarterHours = (from: number, to: number): number[] =>
  Array.from({ length: (to - from) / 15 + 1 }, (_, i) => from + i * 15);

export const RISK_OPTIONS = [0.25, 0.5, 0.75, 1, 1.5, 2];
export const PAUSE_FROM_OPTIONS = quarterHours(20 * 60, 22 * 60 + 45);
export const PAUSE_TO_OPTIONS = quarterHours(0, 6 * 60);
export const SPREAD_RATIO_OPTIONS = [0, 1.5, 2, 3];
export const SPREAD_WINDOW_OPTIONS = [5, 10, 15, 30];

export const clockLabel = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export const ratioLabel = (ratio: number): string => (ratio === 0 ? 'Off' : `${ratio}×`);

export const targetLabel = (target: number): string => (target === 0 ? 'Off' : `${target}R`);

export const pauseLabel = (pauseFrom: number, pauseTo: number): string => `${clockLabel(pauseFrom)}–${clockLabel(pauseTo)}`;

export const spreadLabel = (ratio: number, windowMin: number): string => (ratio === 0 ? 'Off' : `${ratio}× / ${windowMin}m`);

export const pairsOnCount = (pairs: string[], pairsOff: string[]): number => pairs.filter(p => !pairsOff.includes(p)).length;
