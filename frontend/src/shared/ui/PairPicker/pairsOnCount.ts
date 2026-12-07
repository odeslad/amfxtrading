export const pairsOnCount = (pairs: string[], pairsOff: string[]): number => pairs.filter(p => !pairsOff.includes(p)).length;
